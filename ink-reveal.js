/* Ink into water: Hero -> Experience.

   As the sheet rises over the hero, the black letters of the name turn to ink
   and bleed. The ink billows outward through the page the way a drop spreads
   in still water: lobed fronts, thin tendrils reaching ahead of them, and a
   slow sink downward. Behind each front the Magpie blooms out of the ink, so
   the painting is uncovered by the name dissolving, not faded up on its own.

   Scroll-scrubbed: every pixel is a pure function of the progress, so it plays
   backward as cleanly as forward, and the ink pulls back into the letters.

   HOW IT STAYS CHEAP. At boot (and on resize) a 2D canvas rasterises the name
   exactly where the hero draws it and bakes a DISTANCE FIELD from the letters:
   one small texture where every pixel holds how far it is from the nearest
   glyph. Per frame the GPU warps its lookup into that field with a few octaves
   of noise and compares against a growing radius. Nothing moves on the CPU, and
   it renders only when the progress changes.

   It draws ABOVE the plate's paper veil (the veil band is reproduced in the
   shader for the painting only), so the ink reads at full strength through the
   middle of the screen while the painting stays as quiet as before.

   Falls back to the ordinary CSS cross-fade if WebGL is missing, and is skipped
   under reduced motion. Replaces brush-reveal.js (same window.__brush API). */
(() => {
  const plate = document.querySelector('.art-plate[data-art-for="experience"]');
  if (!plate) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const cv = document.createElement('canvas');
  cv.className = 'art-brush art-ink';
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return;
  plate.appendChild(cv);

  const SRC = { light: 'uploads/monet-the-magpie-graded.jpg', dark: 'uploads/monet-the-magpie-graded-dark.jpg' };
  const POS = [0.5, 0.44];          // the plate's --pos
  const OVER = 60;                  // the plate's layers overhang the viewport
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
uniform sampler2D uImg, uDist;
uniform float uP, uRmax, uPeak, uInkA, uDy, uS, uPS, uPDy;
uniform vec2 uScale, uOff, uView, uVP;
uniform vec3 uInk;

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
// the plate's paper veil band, as in .art-plate::after
float veil(float y){
  if (y < 0.12) return mix(0.0, 0.55, y / 0.12);
  if (y < 0.26) return mix(0.55, 0.8, (y - 0.12) / 0.14);
  if (y < 0.76) return 0.8;
  if (y < 0.90) return mix(0.8, 0.45, (y - 0.76) / 0.14);
  return mix(0.45, 0.0, (y - 0.90) / 0.10);
}
void main(){
  vec2 cuv = vec2(v.x, 1.0 - v.y);
  vec2 vuv = (cuv * uView - ${OVER.toFixed(1)}) / uVP;   // viewport uv, top-down
  // the plate drifts and breathes (its own translate + scale); the ink is
  // tied to the NAME, so it is worked out in true screen space
  vec2 sv = vec2(0.5) + (vuv - vec2(0.5)) * uPS + vec2(0.0, uPDy);
  float asp = uVP.x / uVP.y;
  vec2 nq = vec2(sv.x * asp, sv.y);                       // square noise space
  float P = uP;

  // how far the ink has got, in viewport heights from the nearest glyph
  float R = uRmax * pow(P, 2.1);
  float settle = smoothstep(0.55, 1.0, P);

  // the water: two layers of domain warp whose reach grows WITH the cloud, so
  // the letters only wobble at first and the outer plumes curl hard
  float amp = 0.015 + 0.17 * min(R, 1.0);
  vec2 w1 = vec2(fbm(nq * 2.0 + vec2(0.0, P * 1.2)), fbm(nq * 2.0 + vec2(5.2, 1.3 - P * 0.9))) - 0.5;
  vec2 w2 = vec2(fbm(nq * 4.6 + w1 * 2.5 + P * 0.7), fbm(nq * 4.6 + w1 * 2.5 + 3.1 - P * 0.7)) - 0.5;
  vec2 q = sv + (w1 + w2 * 0.6) * amp * vec2(1.0 / asp, 1.0);

  float d = dist(q);
  // ink does not dilate evenly: some places throw long plumes, some barely
  // move, and it is heavier than water so it reaches downward first
  float lobes = fbm(nq * 1.7 + vec2(7.0, 2.0));
  float sink = smoothstep(0.18, 0.5, P);   // the letters bleed in place first, THEN it sinks
  // below the letters the field's contours run parallel to the flat baseline,
  // so on its own the front would come down as a ruler-straight line. Drips
  // break it up: each column of the water lets the ink fall a different way
  float below = clamp((q.y - 0.5) * 2.2, -0.55, 1.0);
  float drip = fbm(vec2(nq.x * 6.5, 3.0 + P * 0.6) + w1 * 1.5);
  drip = drip * drip * 2.4;
  float shape = (0.3 + 1.45 * lobes) * (1.0 + sink * (0.9 * below + drip * max(below, 0.0) * 1.6));
  float f = d - R * mix(shape, 1.0, settle);
  // a wide, soft front while the cloud is small (a halo seeping off the
  // letters), tightening into crisp plume edges as it grows
  float fe = mix(0.05, 0.014, smoothstep(0.02, 0.25, R));
  float reached = 1.0 - smoothstep(-fe, fe, f);
  float age = clamp(-f / 0.3, 0.0, 4.0);

  // inside the cloud: filaments, not a flat grey. Dense where the water has
  // folded the ink into threads, thin between them, thinning with age
  float threads = fbm(nq * vec2(5.0, 8.0) + w1 * 6.0 + w2 * 4.0 - P * 0.3);
  float dens = 0.18 + 0.95 * smoothstep(0.38, 0.72, threads);
  float ink = reached * exp(-age * 1.9) * dens;
  // fine tendrils reaching out ahead of the front
  float fil = smoothstep(0.52, 0.8, fbm(nq * 10.0 + w1 * 7.0 + P * 0.3));
  ink += (1.0 - reached) * smoothstep(0.1, 0.0, f) * fil * 0.7 * (1.0 - settle);
  // the real name is still on screen above this: the ink starts faint and
  // only gathers weight as it leaves the letters behind
  ink *= smoothstep(0.0, 0.22, P);
  ink = clamp(ink, 0.0, 1.0) * (1.0 - smoothstep(0.78, 1.0, P)) * uInkA;

  // the painting blooms out of the ink: it arrives stained by it and clears.
  // Mid-transition it shows at nearly full strength, then settles back behind
  // the reading veil the Experience copy needs.
  float bloom = max(reached * smoothstep(0.0, 0.6, age), smoothstep(0.9, 1.0, P));
  vec3 c0 = texture2D(uImg, cuv * uScale + uOff).rgb;
  vec3 c = mix(mix(uInk, c0, 0.4), c0, max(smoothstep(0.0, 1.4, age), settle));
  float vivid = smoothstep(0.12, 0.45, P) * (1.0 - smoothstep(0.62, 0.98, P));
  float strength = mix(uPeak * (1.0 - veil(clamp(vuv.y, 0.0, 1.0))), 0.78, vivid);
  float pa = bloom * strength;

  vec3 rgb = c * pa;
  rgb = uInk * ink + rgb * (1.0 - ink);
  float a = ink + pa * (1.0 - ink);
  gl_FragColor = vec4(rgb, a);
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
  ['uPS', 'uPDy', 'uP', 'uRmax', 'uPeak', 'uInkA', 'uDy', 'uS', 'uScale', 'uOff', 'uView', 'uVP', 'uInk'].forEach(k => { u[k] = U(k); });
  gl.uniform1i(U('uImg'), 0);
  gl.uniform1i(U('uDist'), 1);

  function tex(unit) {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  const imgTex = tex(0), distTex = tex(1);
  let imgW = 0, imgH = 0, imgReady = false, distReady = false;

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
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, distTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, out);
    // far enough that the slowest, roughest lobe still clears every corner
    rmax = (maxd / H) * 1.25 + 0.45;
    distReady = true; dirty = true;
  }

  /* ---------- theme ---------- */
  let theme = '', peak = 0.46, inkCol = [0.1, 0.13, 0.18], inkA = 0.92;
  function readTheme() {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    peak = parseFloat(getComputedStyle(plate).getPropertyValue('--peak')) || 0.46;
    // blue-black ink on paper; on the dark page the same gesture in milk
    inkCol = dark ? [0.86, 0.82, 0.75] : [0.05, 0.075, 0.14];
    inkA = dark ? 0.62 : 0.92;
    dirty = true;
  }
  function loadImage(name) {
    if (name === theme) return;
    theme = name;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (theme !== name) return;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, imgTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      imgW = img.naturalWidth; imgH = img.naturalHeight; imgReady = true;
      fit(); plate.classList.add('brush', 'ink'); dirty = true; schedule();
    };
    img.src = SRC[name];
  }
  const themeName = () => (document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

  let cw = 0, ch = 0, rmax = 1.2;
  function fit() {
    const w = window.innerWidth + OVER * 2, h = window.innerHeight + OVER * 2;
    // ink edges want more resolution than the brush did: 0.85 of CSS pixels
    const k = Math.min(window.devicePixelRatio || 1, 1.5) * 0.85;
    cw = Math.round(w * k); ch = Math.round(h * k);
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    gl.viewport(0, 0, cw, ch);
    gl.uniform2f(u.uView, w, h);
    gl.uniform2f(u.uVP, window.innerWidth, window.innerHeight);
    if (imgW) {
      const s = Math.max(w / imgW, h / imgH);
      const sx = w / (imgW * s), sy = h / (imgH * s);
      gl.uniform2f(u.uScale, sx, sy);
      gl.uniform2f(u.uOff, (1 - sx) * POS[0], (1 - sy) * POS[1]);
    }
    dirty = true;
  }

  let progress = 0, drawn = -1, drawnY = -1, dirty = true, raf = 0;
  function render() {
    raf = 0;
    if (!imgReady) return;
    // baked lazily, at the first frame that needs it: by then hero-bulge.js
    // has auto-fitted the name, and the field must match the FITTED size
    if (!distReady) { if (progress <= 0.0005) return; bakeDistance(); if (!distReady) return; }
    const y = window.scrollY || 0, vh = window.innerHeight || 1;
    // THE LAG (round 7). This used to redraw whenever the scroll position
    // changed, i.e. a full-screen fbm pass on every scroll frame of the WHOLE
    // page, Projects and its minimise included, with the plate long invisible.
    // At progress 1 the output does not depend on the scroll at all (the ink is
    // gone; the painting and veil are in plate space), so once it has been
    // drawn there it is final. Only while the ink is moving does y matter.
    if (!dirty && progress >= 1 && drawn >= 1) return;
    if (!dirty && Math.abs(progress - drawn) < 0.001 && Math.abs(y - drawnY) < 1) return;
    dirty = false; drawn = progress; drawnY = y;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (progress <= 0.0005) return;
    // the hero's own scroll dolly (script.js): translateY(-.24y) scale(1 - .12e^2)
    const e = Math.min(1, y / vh);
    gl.uniform1f(u.uDy, -0.24 * Math.min(y, vh) / vh);
    gl.uniform1f(u.uS, 1 - e * e * 0.12);
    // the plate's parallax, from the inline props script.js wrote (no layout read)
    gl.uniform1f(u.uPS, 1.06 - 0.04 * (parseFloat(plate.style.getPropertyValue('--ps')) || 0));
    gl.uniform1f(u.uPDy, (parseFloat(plate.style.getPropertyValue('--dy')) || 0) / vh);
    gl.uniform1f(u.uP, Math.min(1, progress));
    gl.uniform1f(u.uRmax, rmax);
    gl.uniform1f(u.uPeak, peak);
    gl.uniform1f(u.uInkA, inkA);
    gl.uniform3f(u.uInk, inkCol[0], inkCol[1], inkCol[2]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(render); }

  window.__brush = {
    // p: 0 (only the name) .. 1 (the painting, the ink gone). From script.js's write phase.
    // drawn IN the caller's frame (script.js's write phase), not the next one:
    // the hero moves this frame, and ink drawn a frame late trails the letters
    set(p) {
      progress = Math.max(0, Math.min(1, p));
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      render();
    }
  };

  let rT = 0;
  window.addEventListener('resize', () => {
    clearTimeout(rT);
    // after hero-bulge has refitted the name to the new width
    rT = setTimeout(() => { fit(); distReady = false; schedule(); }, 180);
  }, { passive: true });
  document.addEventListener('themechange', () => { readTheme(); loadImage(themeName()); schedule(); });
  fit();
  readTheme();
  loadImage(themeName());
})();
