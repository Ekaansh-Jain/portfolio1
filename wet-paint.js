/* ---------- wet paint (2026-12-10) ----------
   Drag the cursor across a painting and its brushstrokes smear like wet oil,
   then slowly settle back. Prototyped in woah-lab.html, picked by the user.

   HOW IT STAYS CHEAP, given everything scroll-perf-budget learned:
   - Nothing runs until the pointer moves over a visible painting, and the loop
     PARKS once the paint has settled (~2s after the last move). No idle rAF.
   - One canvas for the whole page. It is moved INTO whichever .art-plate is
     showing, after its two image layers and before its ::after veil, so it
     inherits the plate's opacity, parallax, scale and veil for free and needs
     no positioning of its own.
   - At rest its picture IS the plate's picture (same file, same cover maths),
     so showing or hiding it is invisible; the fade only hides colour-management
     differences between CSS and WebGL.
   - The physics is a 256x160 half-float field (displacement that diffuses and
     decays). The full-size pass is one quad with six texture taps.
   - Desktop only: fine pointer, no reduced motion, tier mid or better. */
(() => {
  const cap = window.__cap || {};
  const mm = (q) => !!(window.matchMedia && window.matchMedia(q).matches);
  if (cap.reduce || cap.coarse || !mm('(hover: hover) and (pointer: fine)')) return;
  if (cap.tier !== undefined && cap.tier < (cap.MID || 2)) return;
  const plates = Array.prototype.slice.call(document.querySelectorAll('.art-plate'));
  if (!plates.length) return;

  const cv = document.createElement('canvas');
  cv.className = 'art-wet';
  cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) return;
  let dead = false;
  if (cap.guardGL) cap.guardGL(cv, { name: 'wet-paint', onLost: () => { dead = true; cv.classList.remove('live'); } });
  if (cap.onTier) cap.onTier((t) => { if (t < (cap.MID || 2)) { dead = true; cv.classList.remove('live'); } });

  const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p * .5 + .5; gl_Position = vec4(p, 0, 1); }`;
  // the field: diffuse a little, decay toward rest, add the cursor's push
  const SIM = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D F; uniform vec2 px, a, b, dm; uniform float asp;
void main(){
  vec2 c = texture(F, uv).xy;
  vec2 n = texture(F, uv + vec2(px.x, 0)).xy + texture(F, uv - vec2(px.x, 0)).xy
         + texture(F, uv + vec2(0, px.y)).xy + texture(F, uv - vec2(0, px.y)).xy;
  vec2 f = mix(c, n * .25, .35) * .962;
  // distance to the SEGMENT the pointer travelled this frame: a fast flick is
  // one continuous stroke instead of a row of separate blobs
  vec2 p = uv * vec2(asp, 1.), pa = a * vec2(asp, 1.), ba = (b - a) * vec2(asp, 1.);
  float h = clamp(dot(p - pa, ba) / max(dot(ba, ba), 1e-6), 0., 1.);
  vec2 d = p - pa - ba * h;
  f += dm * exp(-dot(d, d) / .0028) * .8;
  o = vec4(clamp(f, -.12, .12), 0, 1);
}`;
  // the painting, pulled back along the field like a brush through wet paint
  const SHOW = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D F, P; uniform vec2 sc, off; uniform float sheen;
vec3 at(vec2 q){ vec2 t = vec2(q.x, 1. - q.y) * sc + off; return texture(P, t).rgb; }
void main(){
  vec2 f = texture(F, uv).xy;
  vec3 c = vec3(0);
  for (int i = 0; i < 6; i++) c += at(uv - f * (.3 + float(i) * .11));
  c /= 6.;
  c += vec3(.035, .032, .03) * sheen * smoothstep(0., .5, length(f) * 3.2);
  o = vec4(c, 1);
}`;
  function program(fs) {
    const pr = gl.createProgram();
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]].forEach(([t, src]) => {
      const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s);
    });
    gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    const u = {}; const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(pr, i); u[a.name] = gl.getUniformLocation(pr, a.name); }
    return { pr, u };
  }
  const sim = program(SIM), show = program(SHOW);
  if (!sim || !show) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const SW = 256, SH = 160;
  function field() {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, SW, SH, 0, gl.RG, gl.HALF_FLOAT, null);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, fb };
  }
  let A = field(), B = field();
  function clearField() {
    gl.clearColor(0, 0, 0, 1);
    [A, B].forEach((x) => { gl.bindFramebuffer(gl.FRAMEBUFFER, x.fb); gl.clear(gl.COLOR_BUFFER_BIT); });
  }
  clearField();

  /* ---------- which painting, and where it sits ---------- */
  const texCache = new Map();   // url -> { tex, w, h } | 'loading'
  let plate = null, pic = null, picUrl = '';
  let posX = 0.5, posY = 0.5;
  function urlOf(el) {
    const v = getComputedStyle(el).getPropertyValue('--img');
    const m = v && v.match(/url\(\s*['"]?([^'")]+)['"]?\s*\)/);
    return m ? m[1] : '';
  }
  function load(url) {
    const hit = texCache.get(url);
    if (hit && hit !== 'loading') return hit;
    if (!hit) {
      texCache.set(url, 'loading');
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (dead) return;
        const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
        texCache.set(url, { tex, w: img.naturalWidth, h: img.naturalHeight });
        if (url === picUrl) pic = texCache.get(url);
      };
      img.onerror = () => texCache.delete(url);
      img.src = url;
    }
    return null;
  }
  function adopt(el) {
    if (plate === el) return;
    plate = el;
    el.appendChild(cv);   // after ::before and .art-soft, before the ::after veil
    const pos = (getComputedStyle(el).getPropertyValue('--pos') || '50% 50%').trim().split(/\s+/);
    posX = (parseFloat(pos[0]) || 50) / 100; posY = (parseFloat(pos[1] || pos[0]) || 50) / 100;
    picUrl = urlOf(el); pic = picUrl ? load(picUrl) : null;
    clearField();
    size();
  }
  // the plate with the most ink on screen, read from its inline --p (no layout)
  function visiblePlate() {
    let best = null, bp = 0.06;
    for (const el of plates) { const p = parseFloat(el.style.getPropertyValue('--p')) || 0; if (p > bp) { bp = p; best = el; } }
    return best;
  }

  let cw = 0, ch = 0;
  function size() {
    // the plate's layers overhang the viewport by 60px a side (style.css)
    const w = window.innerWidth + 120, h = window.innerHeight + 120;
    const r = Math.min(window.devicePixelRatio || 1, 2);
    cw = Math.round(w * r); ch = Math.round(h * r);
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
  }
  if (cap.onViewport) cap.onViewport(size); else window.addEventListener('resize', size);

  /* ---------- the loop: only while the paint is still moving ---------- */
  let segA = [0.5, 0.5], segB = [0.5, 0.5], last = null, dm = [0, 0], energy = 0, raf = 0;
  const sheenFor = () => (document.documentElement.getAttribute('data-theme') === 'dark' ? 0.55 : 1);
  function frame() {
    raf = 0;
    if (dead || !plate) return;
    if (!pic) { pic = load(picUrl); if (!pic) { raf = requestAnimationFrame(frame); return; } }
    gl.useProgram(sim.pr); gl.bindFramebuffer(gl.FRAMEBUFFER, B.fb); gl.viewport(0, 0, SW, SH);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.t); gl.uniform1i(sim.u.F, 0);
    gl.uniform2f(sim.u.px, 1 / SW, 1 / SH); gl.uniform2f(sim.u.a, segA[0], segA[1]); gl.uniform2f(sim.u.b, segB[0], segB[1]); gl.uniform2f(sim.u.dm, dm[0], dm[1]);
    gl.uniform1f(sim.u.asp, cw / ch);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const t = A; A = B; B = t; dm = [0, 0]; segA = segB.slice();

    gl.useProgram(show.pr); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cw, ch);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.t); gl.uniform1i(show.u.F, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, pic.tex); gl.uniform1i(show.u.P, 1);
    // background-size: cover + background-position, in the image's own uv
    const s = Math.max(cw / pic.w, ch / pic.h), dw = pic.w * s, dh = pic.h * s;
    gl.uniform2f(show.u.sc, cw / dw, ch / dh);
    gl.uniform2f(show.u.off, -((cw - dw) * posX) / dw, -((ch - dh) * posY) / dh);
    gl.uniform1f(show.u.sheen, sheenFor());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    cv.classList.add('live');

    energy *= 0.965;
    if (energy > 0.008) raf = requestAnimationFrame(frame);
    else cv.classList.remove('live');   // settled: hand the picture back to CSS
  }

  window.addEventListener('pointermove', (e) => {
    if (dead || e.pointerType === 'touch' || document.hidden) return;
    const el = visiblePlate();
    if (!el) { last = null; return; }
    if (el !== plate) { adopt(el); last = null; }
    const x = (e.clientX + 60) / (window.innerWidth + 120);
    const y = 1 - (e.clientY + 60) / (window.innerHeight + 120);
    if (last) {
      dm[0] += x - last[0]; dm[1] += y - last[1];
      // cap one frame's kick: a jump (alt-tab back, a fast fling) must not tear the picture
      const L = Math.hypot(dm[0], dm[1]), MAX = 0.05;
      if (L > MAX) { dm[0] *= MAX / L; dm[1] *= MAX / L; }
    } else segA = [x, y];
    last = [x, y]; segB = [x, y]; energy = 1;
    if (!raf) raf = requestAnimationFrame(frame);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { last = null; });
  // the other theme hangs a different file on the same plate
  document.addEventListener('themechange', () => {
    cv.classList.remove('live');
    if (plate) { picUrl = urlOf(plate); pic = load(picUrl); clearField(); }
  });
})();
