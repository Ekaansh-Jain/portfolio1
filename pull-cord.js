/* A pull cord for the light.

   Verlet chain, not a spring on a pivot. A single-pivot pendulum reads as a
   windscreen wiper; a chain of point masses with distance constraints whips and
   articulates, and that is the whole difference between "cool" and "cheap".
   It is DRAWN as a braided cotton cord ending in a small ceramic bell — see the
   note above draw(). Earlier versions were a bead chain, then a link chain;
   both read as shiny, because small rounded parts catch light in points.

   Anchored off the top edge of the viewport. You never see the lamp — the cord
   just enters from above, which implies a room without anyone having to draw
   one. As you leave the hero it REELS IN (see LIFT), leaving the bell.

   COST. Every rule this page has learned applies:
     - the rAF loop runs only while the cord is GRABBED or still has energy,
       and parks itself the moment it settles. There is no idle loop.
     - the reel-in moves one anchor point; a 16-node chain and one 2D stroke
       on a 156px-wide canvas is nothing, even mid-scroll.
     - the canvas is sized to the cord's own box, not the viewport.  */
(() => {
  const N = 16;              // point masses
  const LEN = 196;           // natural length, px
  const GRAV = 0.62;
  const DAMP = 0.975;        // velocity retained per step — the settle rate
  const PASSES = 14;         // constraint relaxation: high, so the cord is firm, not elastic
  const PULL = 92;           // extension past rest that commits, px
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

  let dpr = 1, W = PAD * 2, H = LEN + 130;
  // node state: verlet keeps position and PREVIOUS position; velocity is implied
  const px = new Float32Array(N), py = new Float32Array(N);
  const ox = new Float32Array(N), oy = new Float32Array(N);
  const rest = LEN / (N - 1);
  let grabbed = false, grabId = -1;
  let running = false, raf = 0;
  let armed = false;   // pulled past the threshold this gesture
  // the tag's own swing: a damped angle that CHASES the last link's angle
  // rather than being welded to it, so the painting lags and settles after
  // the chain does — the difference between a hung object and a rigid stick
  let tagA = 0, tagV = 0;
  let spin = 0, spinV = 0;   // the braid's roll, px along the cord
  /* THE CORD REELS IN. As you leave the hero the anchor is drawn up past the top
     edge, so the cord winds away into the ceiling and only the bell is left
     hanging. It is the anchor that moves, not the canvas, so the cord lags and
     bobs as it is reeled like a real one would — and the physics already in
     place does all of it. LIFT leaves just a few px of cord above the bell, so the bell sits
     right under the top edge, clear of each section's label. */
  const LIFT = LEN - 8;
  let lift = 0;          // px the anchor is currently raised
  const small = window.matchMedia ? window.matchMedia('(max-width: 640px)') : null;

  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    buildSprites();
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function reset() {
    for (let i = 0; i < N; i++) { px[i] = ox[i] = W / 2; py[i] = oy[i] = i * rest - lift; }
  }

  function step() {
    for (let i = 1; i < N; i++) {
      const vx = (px[i] - ox[i]) * DAMP, vy = (py[i] - oy[i]) * DAMP;
      ox[i] = px[i]; oy[i] = py[i];
      px[i] += vx; py[i] += vy + GRAV;
    }
    px[0] = W / 2; py[0] = -lift; ox[0] = px[0]; oy[0] = py[0];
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
      px[0] = W / 2; py[0] = -lift;
    }
    const want = Math.atan2(px[N - 1] - px[N - 2], py[N - 1] - py[N - 2]);
    tagV = (tagV + (want - tagA) * 0.16) * 0.84;
    tagA += tagV;
    /* THE BRAID TWISTS (2026-12-10). A hanging cord swings AND rotates about
       its own length: the swing winds it up and it unwinds after. spinV is
       driven by the bell's angular velocity and damped; draw() rolls the braid
       ticks along the cord by `spin`, which reads as the cord turning. */
    spinV = (spinV + tagV * 9) * 0.93;
    spin += spinV;
  }

  function energy() {
    let e = 0;
    for (let i = 1; i < N; i++) e += Math.abs(px[i] - ox[i]) + Math.abs(py[i] - oy[i]);
    return e + Math.abs(tagV) * 40 + Math.abs(spinV) * 0.5 + (led !== ledT ? 1 : 0);
  }

  /* A BRAIDED COTTON CORD. The chain (and the beads before it) read as shiny
     however they were shaded, because anything made of small rounded parts
     catches light in small bright points — that is what chrome is. Cloth has no
     catch at all. So the cord is ONE soft stroke through the chain's nodes, with
     the braid drawn on top as short slanted ticks that alternate a touch lighter
     and a touch darker than the body. Low contrast on purpose: up close it
     reads as twisted cotton, from across the room as a plain line.
     Colours are CSS tokens (--cord-hi/mid/lo), so it themes with the page. */
  const CORD_W = 3.1;      // px
  const TWIST = 3.3;       // px between braid ticks
  const BELL_W = 13, BELL_H = 22;           // the ceramic pull
  const PULL_W = BELL_W + 10, PULL_H = BELL_H + 12; // + shadow room and the LED
  /* round 12: a LOCATOR LIGHT under the bell, a small half-dome LED, the
     way a real pull switch has a glow so you can find it in the dark. A
     full bulb (round 11) read as a cartoon. It glows softly by day and
     comes up warm when the room goes dark, easing between the two. */
  const LED_Y = BELL_H + 0.6, LED_W = 5.2;
  // 2026-12-07: brighter on request (was 1 / .45)
  const ledLevel = () => (document.documentElement.getAttribute('data-theme') === 'dark' ? 1.3 : 0.75);
  let led = ledLevel(), ledT = led, ledAt = 0;
  const SS = 4;            // sprite supersample
  const pull = document.createElement('canvas');
  const pctx = pull.getContext('2d');
  let cHi = '#6e6a64', cMid = '#3a3733', cLo = '#24221f';

  function readTokens() {
    const cs = getComputedStyle(document.documentElement);
    cHi = cs.getPropertyValue('--cord-hi').trim() || cHi;
    cMid = cs.getPropertyValue('--cord-mid').trim() || cMid;
    cLo = cs.getPropertyValue('--cord-lo').trim() || cLo;
  }

  /* THE PULL: a small glazed-but-matte ceramic bell, the kind on an old
     bathroom pull switch. Shaded as a turned solid (one broad horizontal
     gradient, stops close together, no specular point), a collar where the
     cord enters, and a soft contact shadow baked in. One sprite per theme. */
  function paintPull() {
    const cs = getComputedStyle(document.documentElement);
    const hi = cs.getPropertyValue('--pull-hi').trim() || '#3b3834';
    const mid = cs.getPropertyValue('--pull-mid').trim() || '#2c2a27';
    const lo = cs.getPropertyValue('--pull-lo').trim() || '#1c1b19';
    const k = SS * dpr;
    pull.width = Math.ceil(PULL_W * k); pull.height = Math.ceil(PULL_H * k);
    const c = pctx;
    c.setTransform(k, 0, 0, k, 0, 0);
    c.clearRect(0, 0, PULL_W, PULL_H);
    const cx = PULL_W / 2, hw = BELL_W / 2;
    const g = c.createLinearGradient(cx - hw, 0, cx + hw, 0);
    g.addColorStop(0, mid); g.addColorStop(0.36, hi); g.addColorStop(1, lo);
    c.save();
    c.shadowColor = 'rgba(0,0,0,.18)'; c.shadowBlur = 4; c.shadowOffsetY = 1.5;
    c.fillStyle = g;
    // a bell: narrow shoulder, flared skirt, softly rounded rim
    c.beginPath();
    c.moveTo(cx - 2.2, 2);
    c.bezierCurveTo(cx - 3.4, 6, cx - hw, 10, cx - hw, BELL_H - 3);
    c.quadraticCurveTo(cx - hw, BELL_H, cx - hw + 2.6, BELL_H);
    c.lineTo(cx + hw - 2.6, BELL_H);
    c.quadraticCurveTo(cx + hw, BELL_H, cx + hw, BELL_H - 3);
    c.bezierCurveTo(cx + hw, 10, cx + 3.4, 6, cx + 2.2, 2);
    c.closePath();
    c.fill();
    c.restore();
    // the collar the cord passes through
    c.fillStyle = lo;
    c.beginPath(); c.roundRect(cx - 2.6, 0, 5.2, 3.2, 1.2); c.fill();
    // the rim: a faint lip, the only line on it
    c.strokeStyle = lo; c.globalAlpha = 0.35; c.lineWidth = 0.6;
    c.beginPath(); c.moveTo(cx - hw + 1.2, BELL_H - 2.2); c.lineTo(cx + hw - 1.2, BELL_H - 2.2); c.stroke();
    c.globalAlpha = 1;
  }

  /* THE LIGHT (2026-12-06, "looks cartoonish"). It was an amber half-dome
     stuck under the bell inside a round orange halo: a sticker, not a light.
     A real small pendant shows three things, and only these:
       1. its OPENING lit: a flat, nearly white diffuser seen almost edge-on,
          warm (about 2700K) only at its edges, never saturated orange;
       2. a little of that light caught on the inside of the rim;
       3. in a dark room, light FALLING: a soft beam that widens downward.
     Nothing glows around the bell itself, because light leaves through the
     opening. By day (L .45) the beam is invisible against the white page,
     which is also true of a lamp switched on at noon. */
  function drawLed() {
    const L = led, hw = BELL_W / 2, y = BELL_H - 0.4;
    const rx = hw - 1.5, ry = 1.25;
    ctx.save();
    // 3. the beam: an ellipse stretched downward, stronger near the source
    const beam = L * L;
    if (beam > 0.02) {
      /* a faint warm POOL, not a cone (2026-12-06: the cone read as "a
         triangle of white"). One wide ellipse centred a little below the
         opening, warm rather than white, with a long smooth falloff and no
         straight edge anywhere, so it reads as lit air, not as a shape. */
      const top = y + 0.6;
      ctx.save();
      ctx.translate(0, y + 12);
      ctx.scale(1, 0.85);
      const PR = 30;
      const pool = ctx.createRadialGradient(0, -6, 0, 0, 0, PR);
      pool.addColorStop(0, `rgba(255,206,150,${0.2 * beam})`);
      pool.addColorStop(0.3, `rgba(255,198,140,${0.11 * beam})`);
      pool.addColorStop(0.6, `rgba(255,190,130,${0.04 * beam})`);
      pool.addColorStop(1, 'rgba(255,186,124,0)');
      ctx.fillStyle = pool;
      ctx.beginPath(); ctx.arc(0, 0, PR, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      // the brightest light is right under the opening
      ctx.save();
      ctx.translate(0, top); ctx.scale(1, 0.55);
      const n = ctx.createRadialGradient(0, 0, 0, 0, 0, rx + 4);
      n.addColorStop(0, `rgba(255,240,215,${0.45 * beam})`);
      n.addColorStop(1, 'rgba(255,230,200,0)');
      ctx.fillStyle = n;
      ctx.beginPath(); ctx.ellipse(0, 0, rx + 4, rx + 4, 0, 0, Math.PI); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // 2. the inside of the rim, lit from below: a hairline arc at the lip
    ctx.strokeStyle = `rgba(255,222,180,${Math.min(1, 0.7 * L)})`;
    ctx.lineWidth = 0.55;
    ctx.beginPath(); ctx.ellipse(0, y - 0.1, rx + 0.9, ry + 0.35, 0, Math.PI, Math.PI * 2); ctx.stroke();
    // 1. the diffuser: near white in the middle, warm at the edge
    const g = ctx.createRadialGradient(0, y, 0, 0, y, rx);
    g.addColorStop(0, `rgba(255,252,244,${0.55 + 0.45 * L})`);
    g.addColorStop(0.6, `rgba(255,238,212,${0.45 + 0.45 * L})`);
    g.addColorStop(1, `rgba(244,200,150,${0.35 + 0.4 * L})`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function buildSprites() { readTokens(); paintPull(); }

  // the chain's nodes, smoothed into a curve and resampled by arc length
  const SAMP = 120;
  const sx = new Float32Array(SAMP), sy = new Float32Array(SAMP);
  function resample() {
    // midpoint quadratic smoothing through the nodes, flattened to a polyline
    const pts = [];
    pts.push([px[0], py[0]]);
    for (let i = 1; i < N - 1; i++) {
      const x0 = (px[i - 1] + px[i]) / 2, y0 = (py[i - 1] + py[i]) / 2;
      const x1 = (px[i] + px[i + 1]) / 2, y1 = (py[i] + py[i + 1]) / 2;
      for (let t = 0; t < 1; t += 0.25) {
        const a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, d = t * t;
        pts.push([a * x0 + b * px[i] + d * x1, a * y0 + b * py[i] + d * y1]);
      }
    }
    pts.push([px[N - 1], py[N - 1]]);
    return pts;
  }

  /* THE CORD CASTS A SHADOW (2026-12-10). Without one it floats on the page
     like a sticker; with one it hangs a few centimetres off a wall, and the
     shadow swings a beat wide of the cord, which is what sells the distance.
     Canvas shadows: the silhouette comes from whatever is drawn, the bell's
     sprite included, and the offsets ignore the transform, so the light stays
     put (upper left) however the bell turns. Offsets are in DEVICE pixels.
     Only the body and the bell cast; the braid ticks and the LED do not. */
  function shade(on) {
    if (on) {
      const dark = isDark();
      ctx.shadowColor = dark ? 'rgba(0,0,0,.6)' : 'rgba(34,28,20,.2)';
      ctx.shadowBlur = (dark ? 6 : 5) * dpr;
      ctx.shadowOffsetX = 8 * dpr; ctx.shadowOffsetY = 12 * dpr;
    } else {
      ctx.shadowColor = 'rgba(0,0,0,0)'; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const pts = resample();
    // the body
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = cMid; ctx.lineWidth = CORD_W;
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    shade(true); ctx.stroke(); shade(false);
    // the braid: slanted ticks along the arc length, alternating light / dark
    // start the pattern `spin` px along, and keep each tick's colour with it
    // as it rolls (n counts whole ticks rolled past the top)
    let acc = ((spin % TWIST) + TWIST) % TWIST, n = Math.floor(spin / TWIST);
    ctx.lineWidth = 0.9;
    for (let i = 1; i < pts.length; i++) {
      const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1];
      const seg = Math.hypot(dx, dy);
      if (seg < 1e-3) continue;
      const tx = dx / seg, ty = dy / seg;   // tangent
      const nx = -ty, ny = tx;              // normal
      let s = TWIST - acc;
      while (s <= seg) {
        if (pts[i - 1][1] + ty * s > 1) {   // nothing to draw above the top edge
          const cx = pts[i - 1][0] + tx * s, cy = pts[i - 1][1] + ty * s;
          const h = CORD_W * 0.46, sl = 1.35;
          const odd = ((n % 2) + 2) % 2;
          ctx.strokeStyle = odd ? cHi : cLo;
          ctx.globalAlpha = odd ? 0.55 : 0.45;
          ctx.beginPath();
          ctx.moveTo(cx - nx * h - tx * sl, cy - ny * h - ty * sl);
          ctx.lineTo(cx + nx * h + tx * sl, cy + ny * h + ty * sl);
          ctx.stroke();
        }
        n++; s += TWIST;
      }
      acc = seg - (s - TWIST);
    }
    ctx.globalAlpha = 1;
    // the bell hangs from the last node and turns with its own lagging angle
    ctx.save();
    ctx.translate(px[N - 1], py[N - 1]);
    ctx.rotate(-tagA);
    shade(true); ctx.drawImage(pull, -PULL_W / 2, -1, PULL_W, PULL_H); shade(false);
    drawLed();
    ctx.restore();
    const bx = px[N - 1] + Math.sin(tagA) * 11, by = py[N - 1] + Math.cos(tagA) * 11;
    btn.style.transform = 'translate(' + (bx - 17) + 'px,' + (by - 22) + 'px)';
  }

  function tick(now) {
    raf = 0;
    const dt = ledAt ? Math.min(0.05, (now - ledAt) / 1000) : 1 / 60;
    ledAt = now;
    const dl = ledT - led;
    led = Math.abs(dl) < 0.004 ? ledT : led + dl * (1 - Math.exp(-dt / 0.22));
    if (led === ledT) ledAt = 0;
    step();
    draw();
    if (grabbed || energy() > 0.35) { running = true; raf = requestAnimationFrame(tick); }
    else { running = false; }
  }
  function wake() { if (!raf) { running = true; raf = requestAnimationFrame(tick); } }

  /* THE SWITCH CLICKS (2026-12-10). A short synthesised "tock" (no audio
     file): a band-passed noise transient for the mechanism plus a low sine
     thump for the body, ~70ms, quiet. Only ever on a pull, which is a user
     gesture, so no autoplay rules are involved. A 12ms tick on phones that
     vibrate. Neither fires for a theme restored on load. */
  let audio = null;
  function clickSound() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audio = audio || new AC();
      if (audio.state === 'suspended') audio.resume();
      const t = audio.currentTime + 0.005, out = audio.createGain();
      out.gain.value = 0.55; out.connect(audio.destination);
      const len = Math.floor(audio.sampleRate * 0.03), buf = audio.createBuffer(1, len, audio.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const nz = audio.createBufferSource(); nz.buffer = buf;
      const bp = audio.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = isDark() ? 2600 : 2100; bp.Q.value = 1.4;
      const ng = audio.createGain(); ng.gain.setValueAtTime(0.32, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
      nz.connect(bp); bp.connect(ng); ng.connect(out); nz.start(t); nz.stop(t + 0.04);
      const os = audio.createOscillator(); os.type = 'sine';
      os.frequency.setValueAtTime(170, t); os.frequency.exponentialRampToValueAtTime(90, t + 0.06);
      const og = audio.createGain(); og.gain.setValueAtTime(0.22, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      os.connect(og); og.connect(out); os.start(t); os.stop(t + 0.08);
    } catch (e) { /* sound is a garnish, never a failure */ }
    try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(12); } catch (e) {}
  }
  function commit() {
    armed = false;
    clickSound();
    const next = isDark() ? 'light' : 'dark';
    if (window.__theme) window.__theme.set(next, true);
    btn.setAttribute('aria-label', label());
  }

  // ---- input ----
  function grabbable(x, y) {
    // the bell or anywhere on the frame below it
    const dx = x - px[N - 1], dy = y - py[N - 1];
    const c = Math.cos(tagA), s = Math.sin(tagA);
    const u = dx * c - dy * s, v = dx * s + dy * c; // into the pull's own frame
    return Math.abs(u) < 18 && v > -20 && v < PULL_H + 6;
  }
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
      const want = Math.max(0, y - (LEN - lift)) / PULL;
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

  // script.js drives this from its scroll handler: 0 = hanging, 1 = reeled in
  /* THE CORD DROPS IN (2026-12-10). While the page is held for the name
     (capability.js intro-hold) the cord waits fully reeled up in the
     ceiling, out of frame. On `introgo` its ANCHOR glides down to where it
     belongs while the nodes are left to the physics, so the rope trails,
     overshoots, bounces and swings into place, the stretch-and-rebound
     that setLift deliberately avoids for scrolling is the entrance here. */
  const OUT = LEN + PULL_H + 20;
  let introHeld = !!(window.__introHeld && window.__introHeld()) && !reduce;
  let wantLift = 0;
  if (introHeld) { lift = OUT; reset(); }
  function drop() {
    if (!introHeld) return;
    introHeld = false;
    const from = lift, to = wantLift, t0 = performance.now(), MS = 720;
    // a small sideways kick on the bell so it lands swinging
    ox[N - 1] = px[N - 1] - 2.2;
    (function f(now) {
      const k = Math.min(1, (now - t0) / MS), e = 1 - Math.pow(1 - k, 3);
      lift = Math.round(from + (to - from) * e);   // anchor only: the rope follows
      wake();
      if (k < 1) requestAnimationFrame(f);
    })(t0);
  }
  if (introHeld) document.addEventListener('introgo', drop, { once: true });

  window.__cord = {
    setLift(e) {
      // on a phone even the bell is in the way of the content below it, so
      // the cord reels all the way out of frame; the hero is where it lives
      const reach = small && small.matches ? LEN + PULL_H + 20 : LIFT;
      const next = Math.round(Math.min(1, Math.max(0, e)) * reach);
      // held for the intro: remember where to drop to, stay in the ceiling
      if (introHeld) { wantLift = next; return; }
      if (next === lift) return;
      /* RIGID, not sprung. Moving only the anchor let the springy chain
         stretch and rebound — the "sometimes it bounces". The whole cord now
         travels with the anchor (positions AND previous positions, so no
         velocity is injected); what is left is a faint settle, not a bounce. */
      const d = next - lift;
      for (let i = 0; i < N; i++) { py[i] -= d; oy[i] -= d; }
      lift = next;
      if (reduce) { reset(); draw(); return; }
      wake();
    },
    // the bell's centre in viewport coordinates: where the light comes from
    bell() {
      const r = cv.getBoundingClientRect();
      return { x: r.left + px[N - 1] + Math.sin(tagA) * 11, y: r.top + py[N - 1] + Math.cos(tagA) * 11 };
    }
  };

  // the sprites bake the theme's colours, so they are re-rendered on a flip
  document.addEventListener('themechange', () => {
    btn.setAttribute('aria-label', label());
    ledT = ledLevel();
    if (reduce) led = ledT;
    buildSprites(); draw(); wake();
  });
  // The cord's canvas is a fixed size, so the only resize that matters is a
  // change of pixel ratio (a window dragged to another screen, a zoom). A
  // phone fires resize every time its address bar slides in or out, and
  // resetting on those snapped the cord straight mid-swing as you scrolled.
  window.addEventListener('resize', () => {
    if (Math.min(window.devicePixelRatio || 1, 2) === dpr) return;
    layout(); reset(); wake();
  }, { passive: true });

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
