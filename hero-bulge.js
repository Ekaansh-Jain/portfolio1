/* Bulge text effect for the hero name.

   Faithful port of the Codrops "3D Bulge Text Effect" (romanjeanelie) to a
   plain <script> + CDN three, adapted for a light hero:

     - ONE hero-sized plane at 254x254 segments, textured with the hero name
       rasterized at its real DOM position (the tutorial uses html2canvas on
       the DOM node; we rasterize the same glyphs with canvas 2D, which keeps
       the texture alpha clean so the white page shows through).
     - The vertex shader displaces Z ONLY, by a smoothstep dome under the
       cursor. There is no xy push and no normal math.
     - The camera is PERSPECTIVE (fov 55). That is the entire trick: raising a
       patch of the plane toward the camera magnifies it. Under an ortho camera
       z-displacement is visually a no-op, which is why the earlier version
       barely stretched.
     - The fragment shader is a straight texture fetch. No lighting, no
       specular: the glyphs keep their flat #0a0a0a on white and only their
       SHAPE reacts. The tutorial lights an opaque black plane with a
       pointLight; doing that here would smear a grey blob across the page. */
(() => {
  const THREE_URL = 'https://unpkg.com/three@0.184.0/build/three.module.js';
  const TEXT = 'Ekaansh Jain';
  const FONT_WEIGHT = 600;
  const FONT_FAMILY = '"Instrument Sans",Helvetica,Arial,sans-serif';
  const LETTER_SPACING = -0.07; // em
  /* Read from the stylesheet rather than hard-coded, so the name follows the
     theme. This canvas is uploaded to the GPU as a texture — a custom property
     change cannot reach it, which is why paintTexture() is re-run on
     `themechange` below. Without that the name is black on black. */
  const INK = () => {
    const v = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim();
    return v ? 'rgb(' + v + ')' : '#0a0a0a';
  };

  // --- bulge tuning (tutorial values) -------------------------------------
  const FOV = 55;
  const RADIUS = 0.2;   // dome radius in UV space, as in circle(uv, m, 0.2)
  const ELEVATION = 0.14; // peak height as a fraction of camera distance
                          // (tutorial: 0.7 units at camera z = 5)
  const LERP = 0.1;     // mouse follow easing, as in the tutorial
  const SEGMENTS = 254;
  const COARSE = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

  const inner = document.querySelector('.hero-inner');
  const measureEl = document.getElementById('hero-name-measure');
  const contentEl = document.querySelector('.hero-content');
  if (!inner || !measureEl || !contentEl) return;

  const host = document.createElement('div');
  host.className = 'hero-gl';
  inner.insertBefore(host, inner.firstChild);

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function fontString(size) { return FONT_WEIGHT + ' ' + size + 'px ' + FONT_FAMILY; }

  // width of TEXT at a given size, with letter-spacing applied by hand so it
  // matches the CSS on the measure element exactly
  const probeCtx = document.createElement('canvas').getContext('2d');
  function textWidth(size) {
    probeCtx.font = fontString(size);
    const spacing = size * LETTER_SPACING;
    const chars = Array.from(TEXT);
    let w = 0;
    for (let i = 0; i < chars.length; i++) {
      w += probeCtx.measureText(chars[i]).width;
      if (i < chars.length - 1) w += spacing;
    }
    return w;
  }

  function computeFontSize() {
    let size = clamp(window.innerWidth * 0.19, 72, 320);
    // Perspective magnification happens about the CAMERA AXIS (screen centre),
    // not about the cursor: a vertex dx from the centre lands at dx * D/(D-z).
    // With the name auto-fitted to ~94% of the hero, the outermost glyph sat
    // 342px from centre on a 793px viewport and the bulge threw it to 398px —
    // 2px past the edge, so "Jain" clipped whenever the cursor was near it.
    // Reserve exactly the headroom the peak lift needs instead of guessing.
    const magnify = 1 / (1 - ELEVATION);
    const avail = (contentEl.clientWidth * 0.99) / magnify;
    const w = textWidth(size);
    if (w > avail && w > 0) size = size * avail / w;
    return Math.max(28, size);
  }

  let THREE, renderer, scene, camera, material, mesh, geo;
  let vw = 0, vh = 0, dpr = 1, fontSize = 0, textHalfW = 1;
  let mx = 0, my = 0, tmx = 0, tmy = 0; // lerped / target mouse, in UV space
  let spread = 0;        // scroll-driven: letters drift apart as the hero leaves
  let introSpread = 0;   // load-driven: letters converge INTO the name
  let introStart = 0;
  let introRunning = false;
  const INTRO_MS = 1150;
  let texCanvas, texCtx, texture;
  let pendingLayout = false;

  /* Paint the hero name into a viewport-sized transparent canvas, at the
     screen position the (invisible) DOM measure element occupies. Plane UVs
     map 1:1 to the viewport, so the glyphs land exactly where the DOM says. */
  function paintTexture() {
    const rect = measureEl.getBoundingClientRect();
    const innerRect = inner.getBoundingClientRect();
    texCtx.setTransform(1, 0, 0, 1, 0, 0);
    texCtx.clearRect(0, 0, texCanvas.width, texCanvas.height);
    texCtx.scale(dpr, dpr);
    texCtx.font = fontString(fontSize);
    texCtx.textBaseline = 'middle';
    texCtx.fillStyle = INK();
    const spacing = fontSize * LETTER_SPACING;
    const chars = Array.from(TEXT);
    let x = rect.left - innerRect.left;
    const y = rect.top - innerRect.top + rect.height / 2;
    for (let i = 0; i < chars.length; i++) {
      texCtx.fillText(chars[i], x, y);
      x += texCtx.measureText(chars[i]).width + (i < chars.length - 1 ? spacing : 0);
    }
    if (texture) texture.needsUpdate = true;
  }

  const VERT = `
    precision highp float;
    uniform vec2 uMouse;
    uniform float uRadius;
    uniform float uElevation;
    uniform float uSpread;
    uniform float uHalfW;
    varying vec2 vUv;

    float circle(vec2 uv, vec2 c, float r) {
      return 1.0 - smoothstep(0.0, r, distance(c, uv));
    }

    void main(){
      vec3 pos = position;
      pos.z += circle(uv, uMouse, uRadius) * uElevation;

      // site-specific: letters drift apart as the hero scrolls away
      float nx = uHalfW > 0.0 ? pos.x / uHalfW : 0.0;
      pos.x += sign(nx) * pow(abs(nx), 0.7) * uSpread;

      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `;
  /* At rest this is one texture fetch and an alpha compare. uBreak (0..1,
     from ink-reveal.js via window.__heroBreak) erodes the letters into the
     ink drawn under them: noise patches let go first, the glyphs wobble as
     the water takes them. The noise needs highp where it exists: a sin hash
     at mediump bands into stripes on mobile GPUs. */
  const FRAG = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    uniform sampler2D uTex;
    uniform float uBreak, uAsp;
    varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
    }
    void main(){
      vec2 uv = vUv;
      float keep = 1.0;
      if (uBreak > 0.0) {
        // warped, several octaves: the holes come out as soft pools and
        // threads, not as the value-noise grid (that read as a glitch)
        vec2 q = vUv * vec2(24.0 * uAsp, 24.0);
        vec2 w = vec2(n(q * 0.3), n(q * 0.3 + 5.0)) - 0.5;
        float nz = 0.5 * n(q + w * 4.0) + 0.3 * n(q * 2.1 + w * 3.0 + 7.0) + 0.2 * n(q * 4.7 + 3.0);
        // the glyphs smear and sink a little as the water takes them
        uv += (vec2(n(q * 0.22 + 11.0), n(q * 0.22 + 23.0)) - vec2(0.5, 0.75)) * 0.014 * uBreak;
        // a WIDE soft threshold: the glyphs thin and mottle as they go, so
        // they melt into the ink; a narrow one shattered them into chips
        float t = uBreak * 1.45 - 0.32;
        keep = smoothstep(t, t + 0.32, nz);
      }
      vec4 c = texture2D(uTex, uv);
      c.a *= keep;
      if (c.a < 0.004) discard;
      gl_FragColor = c;
    }
  `;

  function layout() {
    const rect = inner.getBoundingClientRect();
    // a hidden/zero-sized viewport (background tab, display:none ancestor)
    // would bake a degenerate plane and texture; wait for a real one instead
    if (rect.width < 2 || rect.height < 2) { pendingLayout = true; return; }
    pendingLayout = false;
    vw = Math.round(rect.width);
    vh = Math.round(rect.height);
    dpr = Math.min(devicePixelRatio || 1, 2);
    fontSize = computeFontSize();

    measureEl.style.fontSize = fontSize + 'px';
    textHalfW = Math.max(1, textWidth(fontSize) / 2);

    const tw = Math.round(vw * dpr), th = Math.round(vh * dpr);
    const resized = texCanvas.width !== tw || texCanvas.height !== th;
    texCanvas.width = tw;
    texCanvas.height = th;
    /* A NEW TEXTURE ON EVERY SIZE CHANGE. three allocates GPU texture storage
       once, at the first upload, and later uploads of a canvas with a
       different size go into that old allocation: the name came out squashed
       or stretched (3.7x tall on a phone). Phones resize all the time, since
       the address bar shows and hides and the phone rotates, so this showed
       up on real devices, not just in a dragged desktop window. */
    if (resized && texture && material) {
      const old = texture;
      texture = new THREE.CanvasTexture(texCanvas);
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.generateMipmaps = false;
      material.uniforms.uTex.value = texture;
      old.dispose();
    }
    paintTexture();

    // 1 world unit == 1 CSS pixel: park the camera at the distance where a
    // vh-tall plane exactly fills a FOV-degree frustum
    const dist = (vh / 2) / Math.tan((FOV * Math.PI) / 360);
    camera.fov = FOV;
    camera.aspect = vw / vh;
    camera.position.z = dist;
    camera.near = dist * 0.01;
    camera.far = dist * 4;
    camera.updateProjectionMatrix();

    const oldGeo = geo;
    geo = new THREE.PlaneGeometry(vw, vh, SEGMENTS, SEGMENTS);
    if (mesh) mesh.geometry = geo;
    if (oldGeo) oldGeo.dispose();

    material.uniforms.uElevation.value = dist * ELEVATION;
    material.uniforms.uHalfW.value = textHalfW;
    material.uniforms.uAsp.value = vw / Math.max(1, vh);

    renderer.setPixelRatio(dpr);
    renderer.setSize(vw, vh, true);
    // paint one frame synchronously: rAF is paused in background tabs, and
    // without this the hero is blank until the tab is focused
    material.uniforms.uMouse.value.set(mx, my);
    renderer.render(scene, camera);
  }

  /* The loop used to be unconditional: a full-viewport, 254x254-segment pass
     at dpr 2, every frame, for the entire life of the page — still running
     while you read Contact. Worse, #hero-inner applies a blur() to the element
     CONTAINING this canvas during the scroll-away, so every frame the
     compositor had to re-rasterise a live canvas and then Gaussian-blur a
     ~3456x2160 layer. Freezing the canvas early makes that source static.

     Frozen from 15% of a viewport scrolled (the hero is still 85% on screen,
     but you are scrolling, not hovering, so it is imperceptible) and stopped
     entirely once the hero is off-screen or the tab is hidden. */
  let running = false;

  function frame() {
    if (!running) return;
    if (pendingLayout) layout();
    mx += (tmx - mx) * LERP;
    my += (tmy - my) * LERP;
    if (introRunning) {
      // easeOutExpo: the letters arrive fast and settle, rather than coasting
      const t = Math.min(1, (performance.now() - introStart) / INTRO_MS);
      const e = t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
      introSpread = textHalfW * 0.5 * (1 - e);
      if (t >= 1) { introRunning = false; introSpread = 0; }
    }
    else if (shiverAt) {
      const t = (performance.now() - shiverAt) / SHIVER_MS;
      if (t >= 1) { shiverAt = 0; introSpread = 0; }
      // decaying oscillation: four cycles, damped to nothing
      else introSpread = textHalfW * 0.035 * Math.sin(t * Math.PI * 8) * (1 - t) * (1 - t);
    }
    material.uniforms.uMouse.value.set(mx, my);
    material.uniforms.uSpread.value = spread + introSpread;
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  function setRunning(v) {
    if (v === running) return;
    running = v;
    if (v) requestAnimationFrame(frame);
  }

  /* The loop is ALSO parked for the duration of a scroll gesture, not just past
     15% of a viewport.

     What it draws is a mouse-follow bulge, and nobody is studying a hover
     effect with their fingers on the trackpad — but the first 15% of a scroll
     is precisely where a downward flick BEGINS, so a 254x254-segment,
     full-viewport, dpr-2 pass was running at 60fps at the exact moment the
     page was asked to start moving. The exit drift does not need it: while the
     loop is parked, onScroll falls through to the quantised path below, which
     draws at most a handful of frames across the same range.

     The gate sits AFTER introRunning, which must never be interrupted. */
  let scrolling = false;
  let scrollIdle = 0;

  /* The name shivers when the light is switched. The plane already has a
     uSpread uniform that pulls the glyphs apart, so the flip can push a small
     decaying oscillation through machinery that is already there rather than
     bolting an effect on — which is the difference between a tie-in and a
     gimmick. Amplitude is tiny and it is over in ~420ms: at the moment this
     fires the blackout is lifting, so it should register as the letters
     settling after a jolt, not as an animation of its own. */
  let shiverAt = 0;
  const SHIVER_MS = 420;
  function shivering() { return shiverAt && (performance.now() - shiverAt) < SHIVER_MS; }

  function shouldRun() {
    if (document.hidden) return false;
    if (introRunning) return true;
    if (shivering()) return true;
    if (scrolling) return false;
    // ...and with no mouse there is nothing for the idle loop to follow: on a
    // touch device the dome never moves, so every one of those frames draws
    // the identical image. The intro and the shiver above still run.
    if (COARSE) return false;
    return (window.scrollY || 0) < (window.innerHeight || 1) * 0.15;
  }

  function onMove(e) {
    const r = inner.getBoundingClientRect();
    tmx = (e.clientX - r.left) / r.width;
    tmy = 1 - (e.clientY - r.top) / r.height;
  }

  /* The exit drift is now the hero's whole exit character (the CSS blur that
     used to carry it was removed — it meant Gaussian-blurring a live 2.2MP
     canvas layer). So it is worth being honest about what this costs.

     The old version claimed to "freeze" past 15% scrolled, but it recomputed
     `spread` and called renderer.render() on EVERY scroll event — a full
     254x254-segment pass, 60-120 times a second, for the entire first
     viewport. That is not a freeze, it is the rAF loop with a worse clock,
     and it was still running during exactly the scroll that felt bad.

     Now: past the interactive zone the drift is quantised to 24 steps across
     the whole exit, and a frame is drawn ONLY when the step actually changes
     — so at most 24 renders for the entire hero exit instead of hundreds. Past
     60% the hero is at 0.35 opacity and scaling away; it stops entirely. */
  /* THE RENDER IS NO LONGER CALLED FROM THE SCROLL HANDLER, and the drift is no
     longer quantised. Those two facts are the same fix.

     Quantising to 24 steps was an attempt to ration renders, and it failed at
     both jobs. It never capped renders PER FRAME — a trackpad delivers scroll
     events at 120Hz, and a fast flick crosses several 25px steps between two
     paints, so the handler fired a full 254x254 pass two or three times inside
     a single frame, synchronously, during input dispatch. That is the worst
     possible place for a WebGL flush: it stalls the compositor's next frame.
     And 24 steps across the whole exit is coarse enough to SEE — the letters
     moved in a staircase, which is the "jitter" itself, not a symptom of it.

     Coalescing into a rAF caps it structurally at one render per frame, at the
     right point in the frame, so the quantisation has nothing left to do and
     the spread can be continuous. The epsilon is sub-pixel: it only skips
     renders where nothing would visibly move. */
  const DRIFT_EPS = 0.25;   // world units here are ~CSS px
  let driftRaf = 0;
  let driftTarget = 0;

  function drawDrift() {
    driftRaf = 0;
    if (running || !material) return;   // the loop owns the canvas while it runs
    if (Math.abs(driftTarget - spread) < DRIFT_EPS) return;
    spread = driftTarget;
    material.uniforms.uSpread.value = spread + introSpread;
    renderer.render(scene, camera);
  }

  function onScroll() {
    const p = Math.min(1, (window.scrollY || 0) / (window.innerHeight || 1));
    if (pendingLayout && p < 1) layout();
    // a gesture is in flight until 140ms after the last scroll event; the loop
    // is handed back at idle, with `spread` resynced so it picks up exactly
    // where the drift left it
    scrolling = true;
    clearTimeout(scrollIdle);
    scrollIdle = setTimeout(() => {
      scrolling = false;
      if (shouldRun()) {
        spread = (Math.min(1, (window.scrollY || 0) / (window.innerHeight || 1))) * textHalfW * 0.22;
        driftTarget = spread;
      }
      setRunning(shouldRun());
    }, 140);
    setRunning(shouldRun());
    if (running) {
      // inside the interactive zone the loop is drawing anyway, so track it
      // continuously and let the loop pick it up
      spread = p * textHalfW * 0.22;
      driftTarget = spread;
      return;
    }
    if (p > 0.6) return;
    driftTarget = p * textHalfW * 0.22;
    if (!driftRaf) driftRaf = requestAnimationFrame(drawDrift);
  }

  /* The name breaking into the ink (ink-reveal.js calls this as its glide
     moves). Outside the interactive loop it draws on its own coalesced frame,
     like the drift: never inside a scroll event. */
  let breakRaf = 0;
  window.__heroBreak = b => {
    if (!material) return;
    material.uniforms.uBreak.value = b;
    if (running || breakRaf) return;
    breakRaf = requestAnimationFrame(() => {
      breakRaf = 0;
      if (running || !material) return;
      material.uniforms.uSpread.value = spread + introSpread;
      renderer.render(scene, camera);
    });
  };

  async function boot() {
    THREE = await import(THREE_URL);
    /* antialias:false, deliberately. MSAA only smooths GEOMETRY edges, and the
       only geometry here is one plane whose border is off screen — every edge
       you actually see is a glyph edge, which lives in the texture's alpha and
       is already antialiased by the canvas 2D rasteriser and bilinear
       filtering. So MSAA was multiplying the sample count on a ~5.1MP (dpr 2,
       full-viewport) buffer for no visible return, on every render, including
       every one of the renders that happen while the hero is scrolling away. */
    renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';
    host.appendChild(renderer.domElement);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 4000);

    texCanvas = document.createElement('canvas');
    texCtx = texCanvas.getContext('2d');
    texture = new THREE.CanvasTexture(texCanvas);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;

    material = new THREE.ShaderMaterial({
      uniforms: {
        uTex: { value: texture },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uRadius: { value: RADIUS },
        uElevation: { value: 0 },
        uSpread: { value: 0 },
        uHalfW: { value: 1 },
        uBreak: { value: 0 },
        uAsp: { value: 1 }
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true
    });

    geo = new THREE.PlaneGeometry(1, 1, SEGMENTS, SEGMENTS);
    mesh = new THREE.Mesh(geo, material);
    scene.add(mesh);

    layout();
    /* RESTORED MID-PAGE (a refresh anywhere past the top). Everything that
       shapes the name arrives as an event: the drift from scroll, the break
       from ink-reveal.js. Both had already fired before this boot (it waits
       for the fonts and three.js), so a reload just under 1vh drew the whole,
       unbroken name over Experience. Take both from where the page is now. */
    {
      const p0 = Math.min(1, (window.scrollY || 0) / (window.innerHeight || 1));
      spread = driftTarget = p0 * textHalfW * 0.22;
      material.uniforms.uSpread.value = spread;
      if (window.__brush) material.uniforms.uBreak.value = window.__brush.brk;
      renderer.render(scene, camera);
    }
    // start the dome centred on the name so the first mouse move eases in
    // from somewhere sensible rather than sweeping across the whole hero
    mx = tmx = 0.5; my = tmy = 0.5;
    setRunning(shouldRun());

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    // the texture carries the ink colour, so a theme flip means re-rasterising
    // and re-uploading it — and drawing once, since the loop is usually parked
    document.addEventListener('themechange', () => {
      if (!texture) return;
      paintTexture();
      // only shiver if the hero is actually on screen — the chain can be pulled
      // from the nav peek anywhere on the page, and the hero is usually gone
      if ((window.scrollY || 0) < (window.innerHeight || 1)) {
        shiverAt = performance.now();
        setRunning(shouldRun());
      }
      if (!running && material) renderer.render(scene, camera);
    });
    document.addEventListener('visibilitychange', () => setRunning(shouldRun()));

    let resizeTimer = 0;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      /* a phone's address bar resizes the window all through a scroll; once
         the hero is off screen there is nothing to rebuild the texture for,
         so the rebuild waits until the hero comes back (onScroll / frame) */
      resizeTimer = setTimeout(() => {
        if ((window.scrollY || 0) > (window.innerHeight || 1) * 1.05) { pendingLayout = true; return; }
        layout();
      }, 100);
    });

    /* The old reveal slid the whole WebGL canvas up 42px and faded it, while
       the "AI Engineer" tag — a separate DOM node with no animation — just sat
       there the entire time. So on load you saw a lone tag floating in an
       empty hero, then the name arrived late from below and stopped. It read
       as two unrelated things, and translating a live canvas is the most
       expensive way to move anything on this page.

       Now the name ASSEMBLES: the shader already has a uSpread uniform that
       pushes glyphs out from the centre (it drives the scroll-away drift), so
       the intro simply starts it wide and eases it to zero. The letters
       converge into place. It costs one extra uniform per frame, no layer
       transform at all, and the tag is staggered to land just after them. */
    // a reload or back/forward boots with no overture (see `quiet` in script.js)
    let navKind = '';
    try { const n = performance.getEntriesByType('navigation')[0]; navKind = n ? n.type : ''; } catch (e) {}
    const reloaded = navKind === 'reload' || navKind === 'back_forward';
    const startedAtTop = (window.scrollY || 0) < 8 && !reloaded;
    host.style.opacity = '0';
    host.style.transition = 'opacity .55s cubic-bezier(.16,1,.3,1)';
    if (startedAtTop) {
      introStart = performance.now();
      introRunning = true;
      introSpread = textHalfW * 0.5;
      setRunning(true);
      requestAnimationFrame(() => { host.style.opacity = '1'; });
      // the tag lands once the letters have essentially converged
      setTimeout(() => document.body.classList.add('hero-in'), 620);
    } else {
      // deep-linked, reloaded or restored mid-page: no overture, just be there
      host.style.transition = '';
      host.style.opacity = '1';
      document.body.classList.add('hero-in');
    }

  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(boot).catch(boot);
  } else {
    boot();
  }
})();
