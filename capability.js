/* ---------- what this device can actually afford ----------
   (2026-12-09)

   Every effect on this page was tuned on a fast machine. The complaint that
   produced this file was "smooth on any device, any browser", and the honest
   answer is that a 254x254-segment WebGL hero, a 3D keyboard, an ink shader
   and four fixed full-viewport paintings cannot all be afforded by a four-
   year-old phone. So the page now decides how much of itself to run.

   THREE SIGNALS, IN ORDER OF HONESTY.

   1. What the browser will tell us. `deviceMemory` and `saveData` are Chrome
      and Android only; Safari ships neither, and `hardwareConcurrency` is
      worthless on Android (big.LITTLE phones report 8 cores and are slow).
      So the static guess is deliberately TIMID: it only ever demotes on
      evidence that cannot be misread, and a touch device starts one tier down
      because a phone's GPU and thermal budget are not a laptop's.

   2. What the page measures about itself. The watchdog below samples real
      frame deltas, but ONLY during a scroll and ONLY in short bursts — a
      permanent rAF loop to find out whether we can afford rAF loops would be
      its own joke. Two bad windows in a row demote a tier. It stops watching
      once it has seen enough, or once there is nothing left to demote to.

   3. Never promote. A tier only ever goes down within a session. A device
      that stuttered once will stutter again, and a layout that re-promotes
      halfway through a scroll is worse than one that stays modest.

   WHAT A TIER MEANS is deliberately NOT decided here — this file publishes
   `html.tier-low|mid|high` and `window.__cap`, and style.css and each module
   decide what to do about it. See the TIERS block in style.css, and the
   `__cap.tier` checks in hero-bulge.js, ink-reveal.js and tech-keyboard.js.

   This file also owns two things every module was getting wrong on its own:
   WebGL context loss (nobody handled it, so one reclaimed context on iOS left
   a permanently blank canvas) and the phone address-bar resize storm. */
(() => {
  const root = document.documentElement;
  const mm = q => !!(window.matchMedia && window.matchMedia(q).matches);
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;

  const coarse = mm('(pointer: coarse)');
  const dpr = window.devicePixelRatio || 1;
  const mem = navigator.deviceMemory || 0;          // Chromium only
  const cores = navigator.hardwareConcurrency || 0;
  const saveData = !!(conn && conn.saveData);
  const slowNet = !!(conn && /(^|-)2g$/.test(conn.effectiveType || ''));
  const reduce = mm('(prefers-reduced-motion: reduce)');

  const HIGH = 3, MID = 2, LOW = 1;

  /* The static guess. Note what is NOT here: no user-agent sniffing, no
     device list, no screen-size heuristic. Those all age badly and all of
     them get a flagship phone wrong. */
  let tier = HIGH;
  if (coarse) tier = MID;                               // a phone is not a small laptop
  if (mem && mem <= 4) tier = Math.min(tier, MID);
  if (mem && mem <= 2) tier = LOW;
  if (cores && cores <= 2) tier = LOW;                  // genuinely tiny, whatever the platform
  if (saveData || slowNet) tier = LOW;                  // they asked for less; give them less
  if (reduce) tier = LOW;                               // every module already honours this
  /* A high-DPI touch screen is the expensive case: every effect here is
     fill-rate bound, and a dpr-3 phone pays three times for each one. */
  if (coarse && dpr >= 3 && !(mem && mem >= 6)) tier = Math.min(tier, MID);

  /* An override, so a tier can actually be LOOKED AT. There is no way to
     talk yourself into what `low` feels like by reading the rules above, and
     the device that needs it is by definition not the one you are building
     on. `?tier=low|mid|high` pins it for that load and switches the watchdog
     off. Kept in the shipped file deliberately: it is how this gets checked
     on a real phone, which is the only place it matters. */
  let pinned = false;
  try {
    const q = (location.search.match(/[?&]tier=(low|mid|high)/) || [])[1];
    if (q) { tier = { low: LOW, mid: MID, high: HIGH }[q]; pinned = true; }
  } catch (e) {}

  const NAMES = { 1: 'low', 2: 'mid', 3: 'high' };
  const listeners = [];

  /* THE PLAIN-TEXT NAME IS HIDDEN BEFORE THE FIRST PAINT (2026-12-10).
     hero-bulge.js hides the <h1> (html.herogl) when it is going to draw the
     name in WebGL — but it is a deferred script, so it ran AFTER the first
     paint, and every load flashed the black English name for a split second
     before the Hindi intro began. This file is render-blocking, so the class
     is set here, on the same condition hero-bulge.js uses (tier > LOW);
     hero-bulge.js still removes it on every path that gives up.
     If hero-bulge.js never boots at all (blocked, failed to load), nothing
     would ever remove it, so: 6s after load with no WebGL hero on the page,
     the <h1> comes back. */
  /* THE STAGE IS EMPTY BUT FOR THE NAME (2026-12-10, user: "let the only
     thing on the page be the Hindi Ekaansh Jain, and let everything else
     come in"). On a fresh visit at the top, html.intro-hold hides the nav,
     the cord and the tag from the first paint; window.__introGo() (called by
     hero-bulge.js as the lens finishes its sweep) swaps it for
     html.intro-go, which plays each one's entrance and fires `introgo`.
     It never traps anyone: a scroll, wheel, touch or key releases it at
     once, and so does a 7s timer if the hero never gets that far. */
  let introHeld = false;
  window.__introGo = function () {
    if (!introHeld) return;
    introHeld = false;
    root.classList.remove('intro-hold');
    root.classList.add('intro-go');
    try { document.dispatchEvent(new Event('introgo')); } catch (e) {}
    // the entrance animations own `transform` while they run; hand it back
    // so hover effects work afterwards
    setTimeout(() => { root.classList.add('intro-done'); root.classList.remove('intro-go'); }, 2200);
  };
  window.__introHeld = () => introHeld;
  {
    let navType = '';
    try { const n = performance.getEntriesByType('navigation')[0]; navType = n ? n.type : ''; } catch (e) {}
    const fresh = navType !== 'reload' && navType !== 'back_forward';
    if (tier > LOW && fresh && !location.hash && (window.scrollY || 0) < 8 && !reduce) {
      introHeld = true;
      root.classList.add('intro-hold');
      const go = () => window.__introGo();
      ['wheel', 'touchstart', 'keydown', 'scroll'].forEach(t => window.addEventListener(t, go, { once: true, passive: true }));
      setTimeout(go, 7000);
    }
  }
  if (tier > LOW) {
    root.classList.add('herogl');
    window.addEventListener('load', () => setTimeout(() => {
      if (!document.querySelector('.hero-gl canvas')) {
        root.classList.remove('herogl');
        if (document.body) document.body.classList.add('hero-in');
        window.__introGo();
      }
    }, 6000));
  }

  function apply() {
    root.classList.remove('tier-low', 'tier-mid', 'tier-high');
    root.classList.add('tier-' + NAMES[tier]);
  }
  function demote(why) {
    if (tier <= LOW) return false;
    tier = tier - 1;
    cap.tier = tier;
    cap.tierName = NAMES[tier];
    apply();
    try { console.info('[cap] demoted to ' + NAMES[tier] + ' (' + why + ')'); } catch (e) {}
    listeners.slice().forEach(fn => { try { fn(tier); } catch (e) {} });
    return true;
  }

  /* ---------- WebGL context loss ----------
     Nothing on this page handled it before, and on iOS it is not an edge
     case: Safari reclaims contexts under memory pressure, and this page asks
     for three. Without `preventDefault()` on the lost event the context can
     never be restored at all, so the canvas stays blank for the rest of the
     session. With it, the browser will fire `webglcontextrestored` and the
     module can rebuild. `onLost` is also the module's cue to put a static
     fallback on screen, because a restore is not promised. */
  function guardGL(canvas, opts) {
    if (!canvas || !canvas.addEventListener) return;
    const o = opts || {};
    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault();                               // required, or no restore is ever attempted
      root.classList.add('gl-lost');
      try { console.warn('[cap] WebGL context lost: ' + (o.name || 'canvas')); } catch (err) {}
      // a device that is shedding GL contexts is a device under pressure
      demote('context lost');
      if (o.onLost) { try { o.onLost(); } catch (err) {} }
    }, false);
    canvas.addEventListener('webglcontextrestored', () => {
      root.classList.remove('gl-lost');
      if (o.onRestored) { try { o.onRestored(); } catch (err) {} }
    }, false);
  }

  /* ---------- a resize that means something ----------
     A phone's address bar collapsing fires `resize` all through a scroll, and
     the handlers listening to it reallocate canvases and re-measure layout —
     mid-gesture, which is exactly when a frame cannot be spared. The page is
     already sized in `svh` precisely so that this resize changes nothing, so
     on a touch device a height-only change is NOISE. A width change, or a
     height change big enough to be a rotation, is real. */
  const viewportFns = [];
  let lastW = window.innerWidth, lastH = window.innerHeight, vpTimer = 0;
  function onViewport(fn) { if (typeof fn === 'function') viewportFns.push(fn); }
  window.addEventListener('resize', () => {
    clearTimeout(vpTimer);
    vpTimer = setTimeout(() => {
      const w = window.innerWidth, h = window.innerHeight;
      const widthChanged = w !== lastW;
      // 25% is comfortably past any address bar and comfortably under a rotation
      const realHeightChange = !coarse ? h !== lastH : Math.abs(h - lastH) > lastH * 0.25;
      if (!widthChanged && !realHeightChange) return;
      lastW = w; lastH = h;
      viewportFns.slice().forEach(f => { try { f(w, h); } catch (e) {} });
    }, 150);
  }, { passive: true });

  /* ---------- the watchdog ----------
     Samples frame deltas in bursts of RUN frames, started by a scroll and
     never otherwise.

     IT MEASURES JANK, NOT FRAME RATE, and the difference is the whole design.
     An absolute threshold ("a frame over 30ms is a dropped frame") demotes
     every device whose display is simply not 60Hz — a phone in battery
     saver, a tablet capped at 30, a browser throttling a tab it believes is
     idle — none of which is a device that cannot afford this page. So a
     window is judged against this device's OWN best observed median: a frame
     is bad only when it is JUMP times the interval the machine has already
     proved it can hold. A steady 30fps is not jank. A steady 60 with a fifth
     of its frames at 50ms is. (Caught in testing: the first version demoted
     a Mac to `low`, because the browser pane it was being checked in
     throttles rAF.)

     The first SETTLE ms are ignored outright. Booting this page legitimately
     costs long frames — a dynamic import of three.js, a scene built, a
     texture uploaded — and demoting a perfectly good device for the cost of
     starting up is the most expensive false positive available. */
  const RUN = 28, JUMP = 1.8, SHARE = 0.25, MAX_RUNS = 8, SETTLE = 2500;
  let runs = 0, strikes = 0, sampling = false, baseline = 0;
  const bootAt = performance.now();

  function median(a) { const b = a.slice().sort((x, y) => x - y); return b[b.length >> 1]; }

  function sample() {
    if (sampling || tier <= LOW || runs >= MAX_RUNS) return;
    if (document.hidden || performance.now() - bootAt < SETTLE) return;
    sampling = true;
    const d = [];
    let prev = performance.now();
    const step = () => {
      const now = performance.now();
      d.push(now - prev);
      prev = now;
      if (d.length <= RUN) { requestAnimationFrame(step); return; }
      sampling = false; runs++;
      d.shift();                       // the wait before the burst started
      const med = median(d);
      // the fastest steady cadence seen so far IS this device's ceiling
      if (!baseline || med < baseline) baseline = med;
      const bad = d.filter(v => v > baseline * JUMP).length;
      if (bad / d.length > SHARE) { if (++strikes >= 2) { demote('dropped frames'); strikes = 0; } }
      else strikes = 0;
    };
    requestAnimationFrame(step);
  }
  if (!pinned) window.addEventListener('scroll', () => {
    if (runs < MAX_RUNS && tier > LOW) sample();
  }, { passive: true });

  const cap = {
    tier: tier,
    tierName: NAMES[tier],
    HIGH: HIGH, MID: MID, LOW: LOW,
    coarse: coarse,
    reduce: reduce,
    saveData: saveData,
    /* called with the new tier whenever the page demotes itself. A module
       that has already booted uses this to lower its own sampling rather
       than to tear itself down — a canvas that vanishes mid-scroll is worse
       than one that is slightly soft. */
    onTier: fn => { if (typeof fn === 'function') listeners.push(fn); },
    onViewport: onViewport,
    guardGL: guardGL
  };
  window.__cap = cap;
  apply();
})();
