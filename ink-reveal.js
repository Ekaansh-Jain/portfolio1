/* Ink into water, as a window: Hero -> Experience (round 15).

   The name breaks into ink. Where the ink has passed, the hero's paper is
   gone and the Experience page shows through, already in place under it:
   copy, window and the quiet Magpie, exactly as they rest. Only a thin
   threaded rim of ink (and tendrils reaching ahead of it) marks the front, so
   the page is uncovered by the ink, not painted over and then faded in.

   HOW. This canvas is the hero's PAPER. It sits in .hero-fixed, under the
   name, and the whole hero is lifted above the sheet while it runs
   (html.ink-window). It paints the page colour everywhere the ink has not
   opened yet and nothing where it has, so the real DOM underneath is the
   reveal: no copy of the page, no mask, no extra layer.

   The name itself breaks in hero-bulge.js (window.__heroBreak), eroding into
   the dense ink this draws under the letters.

   SMOOTH. The scroll only sets a target; the drawn progress chases it with a
   short exponential glide, so a wheel tick or a trackpad flick pours rather
   than steps. Every pixel is still a pure function of that progress, so it
   plays backward as cleanly, the ink drawing back into the letters.

   CHEAP. A distance field from the letters is baked once (lazily, after
   hero-bulge.js has auto-fitted the name); per frame the GPU warps its lookup
   with a few octaves of noise. Nothing renders unless the progress moves, and
   at rest it is a plain clear. Skipped without WebGL or under reduced motion:
   script.js then keeps the old cross-fade (no html.ink-window). */
(() => {
  const hero = document.querySelector('.hero-fixed');
  if (!hero) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  /* ---------- tier gate (2026-12-09) ----------
     This is a full-screen fbm shader over the hero->Experience transition —
     the single most fill-rate-hungry thing on the page, and it runs in the
     first viewport of scroll, which is where a phone is least able to spare
     anything. On `low` it does not boot at all, and script.js keeps the
     cross-fade it already falls back to whenever html.ink-window is absent
     (the same path `prefers-reduced-motion` has always taken). */
  const CAP = window.__cap || { tier: 3, LOW: 1, guardGL: function () {}, onViewport: function () {} };
  if (CAP.tier <= CAP.LOW) return;

  const cv = document.createElement('canvas');
  cv.className = 'ink-cover';
  cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return;
  hero.insertBefore(cv, hero.firstChild);
  /* A lost context here would freeze the ink mid-wipe, leaving the hero
     half-dissolved over Experience for the rest of the session. Dropping the
     flag hands the boundary back to script.js's cross-fade. */
  CAP.guardGL(cv, {
    name: 'ink-reveal',
    onLost: () => {
      document.documentElement.classList.remove('ink-window');
      cv.style.display = 'none';
      hero.classList.remove('inking');
    }
  });

  const TEXT = 'Ekaansh Jain', WEIGHT = 600, FAMILY = '"Instrument Sans",Helvetica,Arial,sans-serif', LS = -0.07;
  const DMAX = 1.6;                 // distance encoding range, in viewport heights

  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;
uniform sampler2D uDist;
uniform float uP, uRmax, uInkA, uDy, uS;
uniform vec2 uVP;
uniform vec3 uInk, uPaper;

float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p){
  float s = 0.0, a = 0.5;
  for (int k = 0; k < 4; k++) { s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
  return s;
}
float dist(vec2 q){
  // the field was baked with the hero untransformed; follow the hero's
  // scroll dolly (translateY + scale about the centre) back into it
  vec2 u = vec2(0.5) + (q - vec2(0.5, 0.5 + uDy)) / uS;
  float e = texture2D(uDist, u).r;
  return e * e * ${DMAX.toFixed(2)};
}
void main(){
  vec2 sv = vec2(v.x, 1.0 - v.y);                         // viewport uv, top-down
  float asp = uVP.x / uVP.y;
  vec2 nq = vec2(sv.x * asp, sv.y);                       // square noise space
  float P = uP;

  // how far the ink has got, in viewport heights from the nearest glyph
  float R = uRmax * pow(P, 2.7);
  float settle = smoothstep(0.6, 1.0, P);

  // the water: two layers of domain warp whose reach grows WITH the cloud, so
  // the letters only wobble at first and the outer plumes curl hard
  float amp = 0.015 + 0.17 * min(R, 1.0);
  vec2 w1 = vec2(fbm(nq * 2.0 + vec2(0.0, P * 1.2)), fbm(nq * 2.0 + vec2(5.2, 1.3 - P * 0.9))) - 0.5;
  vec2 w2 = vec2(fbm(nq * 4.6 + w1 * 2.5 + P * 0.7), fbm(nq * 4.6 + w1 * 2.5 + 3.1 - P * 0.7)) - 0.5;
  vec2 q = sv + (w1 + w2 * 0.6) * amp * vec2(1.0 / asp, 1.0);

  float d = dist(q);
  // lobes: some places throw long plumes, some barely move; ink is heavier
  // than water, so once it has left the letters it reaches downward, in drips
  // (alone, the field below the flat baseline gives a ruler-straight front)
  float lobes = fbm(nq * 1.7 + vec2(7.0, 2.0));
  float sink = smoothstep(0.18, 0.5, P);
  float below = clamp((q.y - 0.5) * 2.2, -0.55, 1.0);
  float drip = fbm(vec2(nq.x * 6.5, 3.0 + P * 0.6) + w1 * 1.5);
  drip = drip * drip * 2.4;
  float shape = (0.3 + 1.45 * lobes) * (1.0 + sink * (0.9 * below + drip * max(below, 0.0) * 0.8));
  float f = d - R * mix(shape, 1.0, settle);
  // a soft front while the cloud is small, crisp plume edges as it grows
  float fe = mix(0.02, 0.006, smoothstep(0.02, 0.25, R));
  float reached = 1.0 - smoothstep(-fe, fe, f);

  // THE WINDOW trails the ink front by a rim. The rim is thicker where the
  // water has bunched the ink and thin where it has stretched, and it thins
  // overall as the cloud grows, so the reveal ends as a fine edge
  float threads = fbm(nq * vec2(5.0, 8.0) + w1 * 6.0 + w2 * 4.0 - P * 0.3);
  float bunch = fbm(nq * 3.3 + w1 * 2.0 + vec2(11.0, 4.0));
  float rimW = mix(0.026, 0.01, smoothstep(0.0, 0.5, R)) * (0.4 + 1.2 * bunch);
  // the letters turn to ink before anything opens: early on the rim is wider
  // than the whole cloud, so the window can only begin once the ink has
  // spread. Never a fade of the paper: a half-open cover reads as milk
  rimW += 0.05 * (1.0 - smoothstep(0.06, 0.2, P));
  // the last pockets of paper are swept, not faded: near the end the window
  // races ahead of the slowest lobes (the ink front goes with it)
  float sweep = smoothstep(0.74, 1.0, P);
  sweep *= sweep * 0.9;
  f -= sweep;
  reached = 1.0 - smoothstep(-fe, fe, f);
  float g = f + rimW;
  // the window's own edge is always crisp (a few pixels): a soft edge of
  // PAPER is a half-transparent cover, and that reads as milk, not ink
  float oe = 0.0035;
  float open = 1.0 - smoothstep(-oe, oe, g);
  open = max(open, smoothstep(0.97, 1.0, P));

  // ink: the threaded band between the front and the window, a stain just
  // inside the window that clears as the front moves on, tendrils ahead
  // threaded, never a flat grey wash, and never a solid copy of the letters:
  // the distance field is far softer than the real glyphs, so a solid core
  // reads as a blurred shadow of the name (seen, rejected)
  // darker threads too (same request): a tighter, higher band of the thread
  // noise, so the rim is dark strands with less grey wash between them
  float dens = 0.02 + 1.3 * smoothstep(0.5, 0.68, threads);
  float rim = clamp(reached - open, 0.0, 1.0) * dens;
  float age = clamp(-g / 0.05, 0.0, 6.0);
  float stain = open * exp(-age * 2.4) * 0.14 * dens;
  /* DARKER TENDRILS (user, 2026-12-10: "let's see darker ones"). Finer
     (a narrower band of the filament noise), reaching a little further ahead
     of the front, and close to full ink strength instead of 0.45, so they
     read as threads of real ink in water rather than grey haze. Same cost. */
  float fil = smoothstep(0.58, 0.74, fbm(nq * 10.0 + w1 * 7.0 + P * 0.3));
  float tend = (1.0 - reached) * smoothstep(0.075, 0.0, f) * fil * 0.95 * (1.0 - settle);
  float ink = (rim + stain + tend)
            * smoothstep(0.02, 0.14, P)                // builds as the letters break over it
            * (1.0 - smoothstep(0.84, 1.0, P)) * uInkA;
  // NO INK INSIDE THE LETTERS while they are still on screen. The field is
  // far softer than the real glyphs, so ink there is a blurred second copy of
  // the name under the crisp one (the user saw it as a double, in both
  // themes). The smoke only leaves the letters' edges; the letters' own break
  // (hero-bulge.js) is what turns them to ink
  ink *= mix(smoothstep(0.006, 0.045, d), 1.0, smoothstep(0.16, 0.3, P));
  ink = clamp(ink, 0.0, 1.0);

  float cover = 1.0 - open;
  vec3 rgb = uInk * ink + uPaper * cover * (1.0 - ink);
  gl_FragColor = vec4(rgb, ink + cover * (1.0 - ink));
}`;

  function shader(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
    return s;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { cv.remove(); return; }
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(prog, n);
  const u = {};
  ['uP', 'uRmax', 'uInkA', 'uDy', 'uS', 'uVP', 'uInk', 'uPaper'].forEach(k => { u[k] = U(k); });
  gl.uniform1i(U('uDist'), 0);

  const distTex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, distTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  let distReady = false;

  /* ---------- the distance field from the letters ---------- */
  const measureEl = document.getElementById('hero-name-measure');
  const innerEl = document.getElementById('hero-inner');
  function bakeDistance() {
    if (!measureEl || !innerEl) return;
    const vw = window.innerWidth, vh = window.innerHeight;
    const W = 560, H = Math.max(160, Math.round(W * vh / vw));
    const k = W / vw;
    // undo whatever dolly the hero has right now (a resize mid-page)
    const y = window.scrollY || 0;
    const e = Math.min(1, y / vh), s = 1 - e * e * 0.12;
    const r = measureEl.getBoundingClientRect(), ir = innerEl.getBoundingClientRect();
    const fontSize = parseFloat(getComputedStyle(measureEl).fontSize) || 200;
    const left = (r.left - ir.left) / s, midY = (r.top - ir.top + r.height * s / 2) / s;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff';
    g.font = WEIGHT + ' ' + (fontSize * k) + 'px ' + FAMILY;
    g.textBaseline = 'middle';
    let x = left * k;
    const chars = Array.from(TEXT), sp = fontSize * LS * k;
    for (let i = 0; i < chars.length; i++) {
      g.fillText(chars[i], x, midY * k);
      x += g.measureText(chars[i]).width + (i < chars.length - 1 ? sp : 0);
    }
    const px = g.getImageData(0, 0, W, H).data;
    // two-pass chamfer distance (1, sqrt 2): close enough to Euclidean once
    // the shader has warped it through noise
    const D = new Float32Array(W * H), INF = 1e9, SQ = Math.SQRT2;
    for (let i = 0; i < W * H; i++) D[i] = px[i * 4] > 110 ? 0 : INF;
    for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) {
      const i = yy * W + xx; let m = D[i];
      if (xx > 0) m = Math.min(m, D[i - 1] + 1);
      if (yy > 0) {
        m = Math.min(m, D[i - W] + 1);
        if (xx > 0) m = Math.min(m, D[i - W - 1] + SQ);
        if (xx < W - 1) m = Math.min(m, D[i - W + 1] + SQ);
      }
      D[i] = m;
    }
    let maxd = 0;
    for (let yy = H - 1; yy >= 0; yy--) for (let xx = W - 1; xx >= 0; xx--) {
      const i = yy * W + xx; let m = D[i];
      if (xx < W - 1) m = Math.min(m, D[i + 1] + 1);
      if (yy < H - 1) {
        m = Math.min(m, D[i + W] + 1);
        if (xx < W - 1) m = Math.min(m, D[i + W + 1] + SQ);
        if (xx > 0) m = Math.min(m, D[i + W - 1] + SQ);
      }
      D[i] = m; if (m < INF && m > maxd) maxd = m;
    }
    // stored as sqrt(d / DMAX): fine steps near the letters, coarse far away
    const out = new Uint8Array(W * H * 4);
    for (let i = 0; i < W * H; i++) {
      const dv = Math.min(1, (D[i] >= INF ? DMAX * H : D[i]) / H / DMAX);
      const b = Math.round(Math.sqrt(dv) * 255);
      out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = b; out[i * 4 + 3] = 255;
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, distTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, out);
    // far enough that the slowest, roughest lobe still clears every corner
    rmax = (maxd / H) * 1.25 + 0.45;
    distReady = true; dirty = true;
  }

  /* ---------- theme ---------- */
  let paper = [1, 1, 1], inkCol = [0.05, 0.075, 0.14], inkA = 0.92;
  function readTheme() {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    // the cover IS the page: it has to be the body's exact colour
    const t = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim().split(/[\s,]+/).map(Number);
    paper = t.length === 3 && t.every(x => !isNaN(x)) ? t.map(x => x / 255) : (dark ? [14 / 255, 13 / 255, 11 / 255] : [1, 1, 1]);
    // blue-black ink on paper; on the dark page the same gesture in milk
    inkCol = dark ? [0.86, 0.82, 0.75] : [0.05, 0.075, 0.14];
    inkA = dark ? 0.62 : 0.92;
    dirty = true;
  }

  let cw = 0, ch = 0, rmax = 1.2;
  function fit() {
    const w = window.innerWidth, h = window.innerHeight;
    // ink edges want resolution: 0.85 of CSS pixels, dpr capped at 1.5
    const k = Math.min(window.devicePixelRatio || 1, 1.5) * 0.85;
    cw = Math.round(w * k); ch = Math.round(h * k);
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    gl.viewport(0, 0, cw, ch);
    gl.uniform2f(u.uVP, w, h);
    dirty = true;
  }

  /* ---------- progress: a target from the scroll, a glide toward it ---------- */
  const TAU = 0.11;                 // seconds; the glide's time constant
  let target = 0, progress = 0, lastT = 0, booted = false;
  let drawn = -1, drawnY = -1, dirty = true, raf = 0;
  const brk = p => { const t = Math.min(1, Math.max(0, (p - 0.015) / 0.16)); return t * t * (3 - 2 * t); };

  function draw() {
    const y = window.scrollY || 0, vh = window.innerHeight || 1;
    if (!dirty && Math.abs(progress - drawn) < 0.0005 && Math.abs(y - drawnY) < 1) return;
    // at rest at either end it is a flat colour: no field, no noise
    if (progress <= 0.0005 || progress >= 0.9995) {
      dirty = false; drawn = progress; drawnY = y;
      const a = progress <= 0.0005 ? 1 : 0;
      gl.clearColor(paper[0] * a, paper[1] * a, paper[2] * a, a);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return;
    }
    // baked lazily, at the first frame that needs it: by then hero-bulge.js
    // has auto-fitted the name, and the field must match the FITTED size
    if (!distReady) { bakeDistance(); if (!distReady) return; }
    dirty = false; drawn = progress; drawnY = y;
    // the hero's own scroll dolly (script.js): translateY(-.24y) scale(1 - .12e^2)
    const e = Math.min(1, y / vh);
    gl.uniform1f(u.uDy, -0.24 * Math.min(y, vh) / vh);
    gl.uniform1f(u.uS, 1 - e * e * 0.12);
    gl.uniform1f(u.uP, progress);
    gl.uniform1f(u.uRmax, rmax);
    gl.uniform1f(u.uInkA, inkA);
    gl.uniform3f(u.uInk, inkCol[0], inkCol[1], inkCol[2]);
    gl.uniform3f(u.uPaper, paper[0], paper[1], paper[2]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  const tagEl = document.querySelector('.hero-tag');
  let sentBreak = -1, inking = null;
  function publish() {
    // the name erodes into the ink (hero-bulge.js); its tag goes with it
    const b = brk(progress);
    if (Math.abs(b - sentBreak) > 0.002 || (b === 0) !== (sentBreak === 0) || (b === 1) !== (sentBreak === 1)) {
      sentBreak = b;
      if (window.__heroBreak) window.__heroBreak(b);
      if (tagEl) tagEl.style.opacity = b > 0 ? String(1 - b) : '';
    }
    // keeps the hero on screen past y = 1vh while the glide is still landing
    const on = progress > 0.0005 && progress < 0.9995;
    if (on !== inking) { inking = on; hero.classList.toggle('inking', on); }
  }

  function step(now) {
    raf = 0;
    const dt = lastT ? Math.min(0.25, (now - lastT) / 1000) : 1 / 60;
    lastT = now;
    const d = target - progress;
    progress = Math.abs(d) < 0.0008 ? target : progress + d * (1 - Math.exp(-dt / TAU));
    draw();
    publish();
    if (progress !== target) raf = requestAnimationFrame(step);
    else lastT = 0;
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(step); }

  window.__brush = {
    windowed: true,
    // p: 0 (only the name) .. 1 (the page, the ink gone). From script.js's
    // write phase. The glide takes it from there. One immediate draw keeps
    // the ink on the letters this frame (the hero's dolly moves NOW; ink
    // drawn a frame late trails the letters)
    set(p) {
      /* THE FIRST VALUE IS LANDED, NOT GLIDED TO (2026-12-06). progress
         starts at 0, so a reload in the middle of the transition used to
         play the ink from the beginning up to where the page actually was:
         half a second of the name smearing apart on every refresh, on top
         of the boot. The glide is for a scroll; a page load is not one. */
      if (!booted) { booted = true; this.jump(p); return; }
      target = Math.max(0, Math.min(1, p));
      if (target !== progress) {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        step(performance.now());
      } else draw();
    },
    get value() { return progress; },
    // the break last published: hero-bulge.js boots after the first publish
    // (it waits for fonts and three.js), so on a reload mid-page it asks
    get brk() { return sentBreak < 0 ? 0 : sentBreak; },
    // inspection: land on p at once, no glide
    jump(p) { target = progress = Math.max(0, Math.min(1, p)); dirty = true; draw(); publish(); }
  };

  /* Only a resize that changed the layout — not a phone address bar, which
     used to force a full-viewport canvas realloc and a redraw of the whole
     distance field in the middle of a scroll. The 180ms lets hero-bulge
     refit the name to the new width first. */
  let rT = 0;
  CAP.onViewport(() => {
    clearTimeout(rT);
    rT = setTimeout(() => { fit(); distReady = false; dirty = true; draw(); }, 180);
  });
  document.addEventListener('themechange', () => { readTheme(); draw(); });
  fit();
  readTheme();
  // the cover is down before anything is shown through it
  draw();
  document.documentElement.classList.add('ink-window');
})();
