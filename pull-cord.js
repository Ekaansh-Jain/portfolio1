/* A pull chain for the light.

   Verlet chain, not a spring on a pivot. A single-pivot pendulum reads as a
   windscreen wiper; a chain of point masses with distance constraints whips and
   articulates, and that is the whole difference between "cool" and "cheap".
   Rendered as BEADS rather than a smooth stroke, for the same reason: beads
   articulate when the chain swings, so there is something to read the motion
   against.

   Anchored off the top edge of the viewport. You never see the lamp — the cord
   just enters from above, which implies a room without anyone having to draw
   one, and dodges designing a fixture that has to hold its own next to that
   typography.

   COST. Every rule this page has learned applies:
     - the rAF loop runs only while the chain is GRABBED or still has energy,
       and parks itself the moment it settles. There is no idle loop. Continuous
       idle sway was the obvious way to make it discoverable and was rejected
       for exactly that reason — discoverability is event-driven instead (a
       nudge when the cursor passes, one sway on a first visit).
     - it never runs during a scroll gesture: instead of animating its length,
       the cord simply fades with the nav, so scrolling costs it nothing.
     - the canvas is sized to the cord's own box, not the viewport.  */
(() => {
  const N = 16;              // point masses
  const LEN = 196;           // natural length, px
  const GRAV = 0.62;
  const DAMP = 0.982;        // velocity retained per step — the settle rate
  const PASSES = 4;          // constraint relaxation
  const PULL = 92;           // extension past rest that commits, px
  const BEAD = 3.1;   // reads as a chain rather than a dotted line
  const PAD = 78;            // half-width of the canvas: the swing envelope

  const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const host = document.createElement('div');
  host.id = 'cord';
  host.innerHTML = '<canvas></canvas><button type="button" class="cord-btn"></button>';
  document.body.appendChild(host);
  const cv = host.querySelector('canvas');
  const btn = host.querySelector('.cord-btn');
  const ctx = cv.getContext('2d');

  const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark';
  const label = () => (isDark() ? 'Turn the light on' : 'Turn the light off');
  btn.setAttribute('aria-label', label());

  let dpr = 1, W = PAD * 2, H = LEN + 90;
  // node state: verlet keeps position and PREVIOUS position; velocity is implied
  const px = new Float32Array(N), py = new Float32Array(N);
  const ox = new Float32Array(N), oy = new Float32Array(N);
  const rest = LEN / (N - 1);
  let grabbed = false, grabId = -1;
  let running = false, raf = 0;
  let armed = false;   // pulled past the threshold this gesture

  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    buildSprites();
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function reset() {
    for (let i = 0; i < N; i++) { px[i] = ox[i] = W / 2; py[i] = oy[i] = i * rest; }
  }

  function step() {
    for (let i = 1; i < N; i++) {
      const vx = (px[i] - ox[i]) * DAMP, vy = (py[i] - oy[i]) * DAMP;
      ox[i] = px[i]; oy[i] = py[i];
      px[i] += vx; py[i] += vy + GRAV;
    }
    px[0] = W / 2; py[0] = 0; ox[0] = px[0]; oy[0] = py[0];
    for (let p = 0; p < PASSES; p++) {
      for (let i = 0; i < N - 1; i++) {
        const dx = px[i + 1] - px[i], dy = py[i + 1] - py[i];
        const d = Math.hypot(dx, dy) || 1e-4;
        // the last link stiffens as the handle is pulled past the commit point,
        // so the threshold is something you FEEL before you have committed to it
        const f = ((d - rest) / d) * 0.5;
        const mx = dx * f, my = dy * f;
        if (i > 0) { px[i] += mx; py[i] += my; }
        else { px[i + 1] -= mx * 2; py[i + 1] -= my * 2; }
        if (!(grabbed && i + 1 === N - 1)) { px[i + 1] -= mx; py[i + 1] -= my; }
      }
      px[0] = W / 2; py[0] = 0;
    }
  }

  function energy() {
    let e = 0;
    for (let i = 1; i < N; i++) e += Math.abs(px[i] - ox[i]) + Math.abs(py[i] - oy[i]);
    return e;
  }

  /* Beads are SPRITES, rendered once per theme and blitted, not gradients built
     per bead per frame. A radial gradient is what makes a disc read as a
     sphere, but building 16 of them 60 times a second is 960 gradient objects
     a second for a shape that never changes. One offscreen render and 16
     drawImage calls costs nothing.
     The shading is a single off-centre highlight plus a terminator — that is
     all a small sphere needs, and anything more would fight the restraint of
     the rest of the page. Colours come from CSS tokens so the chain themes with
     everything else, and in dark the highlight is WARM: the only light in the
     room is the lamp this chain is hanging from. */
  const sprite = document.createElement('canvas');
  const sctx = sprite.getContext('2d');
  const knob = document.createElement('canvas');
  const kctx = knob.getContext('2d');
  const SS = 4; // sprite supersample

  function paintSprite(cvs, c, r) {
    const cs = getComputedStyle(document.documentElement);
    const hi = cs.getPropertyValue('--cord-hi').trim() || '#9a9a95';
    const mid = cs.getPropertyValue('--cord-mid').trim() || '#5d5d58';
    const lo = cs.getPropertyValue('--cord-lo').trim() || '#2e2e2b';
    const d = Math.ceil(r * 2 * SS * dpr) + 2;
    cvs.width = cvs.height = d;
    const cx = d / 2, rr = (d - 2) / 2;
    c.clearRect(0, 0, d, d);
    const g = c.createRadialGradient(cx - rr * 0.36, cx - rr * 0.42, rr * 0.08, cx, cx, rr * 1.06);
    g.addColorStop(0, hi); g.addColorStop(0.5, mid); g.addColorStop(1, lo);
    c.fillStyle = g;
    c.beginPath(); c.arc(cx, cx, rr, 0, Math.PI * 2); c.fill();
  }
  function buildSprites() { paintSprite(sprite, sctx, BEAD); paintSprite(knob, kctx, 7.3); }

  function blit(cvs, x, y, r) {
    const w = r * 2;
    ctx.drawImage(cvs, x - r, y - r, w, w);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const cs = getComputedStyle(document.documentElement);
    // the cord itself: a thin line, darker than the beads so they sit on it
    ctx.strokeStyle = cs.getPropertyValue('--cord-lo').trim() || '#2e2e2b';
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.05;
    ctx.beginPath(); ctx.moveTo(px[0], py[0]);
    for (let i = 1; i < N; i++) ctx.lineTo(px[i], py[i]);
    ctx.stroke();
    ctx.globalAlpha = 1;
    // a ferrule where the chain meets the ceiling — the one detail that says
    // this hangs from something rather than starting nowhere
    ctx.fillStyle = cs.getPropertyValue('--cord-mid').trim() || '#5d5d58';
    ctx.beginPath(); ctx.roundRect(px[0] - 3.4, 0, 6.8, 7, 2); ctx.fill();
    // beads, with a gentle size ramp down the chain. Real perspective would be
    // overkill; a 0.82 -> 1.0 scale is enough to stop it reading as a flat
    // repeat and to put the handle nearest the viewer.
    for (let i = 1; i < N - 1; i++) {
      blit(sprite, px[i], py[i], BEAD * (0.82 + 0.18 * (i / (N - 2))));
    }
    blit(knob, px[N - 1], py[N - 1], 7.3);
    btn.style.transform = 'translate(' + (px[N - 1] - 17) + 'px,' + (py[N - 1] - 17) + 'px)';
  }

  function tick() {
    raf = 0;
    step();
    draw();
    if (grabbed || energy() > 0.35) { running = true; raf = requestAnimationFrame(tick); }
    else { running = false; }
  }
  function wake() { if (!raf) { running = true; raf = requestAnimationFrame(tick); } }

  function commit() {
    armed = false;
    const next = isDark() ? 'light' : 'dark';
    if (window.__theme) window.__theme.set(next, true);
    btn.setAttribute('aria-label', label());
  }

  // ---- input ----
  function grabbable(x, y) { return Math.hypot(x - px[N - 1], y - py[N - 1]) < 26; }
  function local(e) {
    const r = cv.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }
  cv.addEventListener('pointerdown', (e) => {
    const [x, y] = local(e);
    if (!grabbable(x, y)) return;
    grabbed = true; grabId = e.pointerId; armed = false;
    cv.setPointerCapture(grabId);
    e.preventDefault();
    wake();
  });
  cv.addEventListener('pointermove', (e) => {
    if (grabbed && e.pointerId === grabId) {
      const [x, y] = local(e);
      /* THE DETENT. The handle does not simply go where the pointer is. As the
         extension approaches the commit point the handle follows less and less,
         so the chain stiffens in your hand — and the instant it arms, follow
         snaps back to 1 and it GIVES. That give is the click of a real switch,
         and it is the single detail that makes this feel like a mechanism
         rather than a draggable dot. (The previous version had the hook for
         this but both branches of its stiffness term were 0.5 — a no-op.) */
      const want = Math.max(0, y - LEN) / PULL;
      const follow = armed ? 1 : 1 - 0.62 * Math.min(1, Math.max(0, (want - 0.5) / 0.5));
      ox[N - 1] = px[N - 1]; oy[N - 1] = py[N - 1];
      px[N - 1] += (x - px[N - 1]) * follow;
      py[N - 1] += (y - py[N - 1]) * follow;
      if (want >= 1) armed = true;
      wake();
      return;
    }
    // displaced air: the cord takes a small push as the cursor passes. This is
    // the discoverability affordance, and it costs nothing when nobody is near.
    const [x, y] = local(e);
    const d = Math.hypot(x - px[N - 2], y - py[N - 2]);
    if (d < 46) { px[N - 2] += (x < px[N - 2] ? -1 : 1) * 0.6; wake(); }
  });
  function release(e) {
    if (!grabbed || e.pointerId !== grabId) return;
    grabbed = false;
    try { cv.releasePointerCapture(grabId); } catch (err) {}
    if (armed) commit();
    wake();
  }
  cv.addEventListener('pointerup', release);
  cv.addEventListener('pointercancel', release);

  // a tap, or the keyboard: an impulse that carries past the threshold on its
  // own. Without this the cord is invisible to touch and to anyone who does not
  // realise it can be dragged.
  function yank() {
    oy[N - 1] = py[N - 1] - 34;
    wake();
    setTimeout(commit, 90);
  }
  btn.addEventListener('click', (e) => { e.preventDefault(); yank(); });

  // the sprites bake the theme's colours, so they are re-rendered on a flip
  document.addEventListener('themechange', () => {
    btn.setAttribute('aria-label', label());
    buildSprites(); draw(); wake();
  });
  window.addEventListener('resize', () => { layout(); reset(); wake(); }, { passive: true });

  layout(); reset();
  if (reduce) { draw(); }
  else {
    wake();
    // one sway a few seconds in, on a first visit only — as if someone brushed
    // past it. Never again after that.
    try {
      if (!localStorage.getItem('ej-cord-seen')) {
        localStorage.setItem('ej-cord-seen', '1');
        setTimeout(() => { px[N - 2] += 3.2; wake(); }, 4200);
      }
    } catch (err) {}
  }
})();
