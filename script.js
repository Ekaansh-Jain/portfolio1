(() => {
  const EASE = 'cubic-bezier(.16,1,.3,1)';

  const CASES = [
    {
      title: 'Multi-Agent UTM Drone Conflict Resolution',
      date: 'Jul 2026',
      stack: 'LangGraph, Python, LLM agents',
      headline: '100% collision-free across 145+ scenarios',
      shot: 'drone simulation view',
      image: 'uploads/drone.jpg',
      slug: 'drone-utm',
      repo: null,
      repoNote: 'Patent pending',
      problem: 'Unmanned traffic management has to keep many drones apart in shared airspace. Rule-based separation is rigid and treats every aircraft the same, so conflicts get resolved in ways that are safe but unfair, and the cost falls on whichever drone happens to be easiest to move.',
      approach: 'Architected a multi-agent LangGraph system where LLM agents assess drone flexibility to guide a cost-minimizing arbitrator. A simulation-based verifier re-checks every resolution for collisions and fairness, auto-retrying failures and escalating to a human only when needed.',
      result: '100% collision-free resolution across 145+ scenarios. The core arbitration engine was benchmarked at 50 drones — roughly 600 conflicts — resolving all of them algorithmically in under 0.65s, independent of LLM negotiation latency.'
    },
    {
      title: 'Uncertainty-Aware P2P Energy Trading',
      date: 'Feb 2026',
      stack: 'SAC, CQR, CNN-LSTM, PyTorch',
      headline: '51.4% reduction in grid import',
      shot: 'forecast / trading dashboard',
      image: 'uploads/energy.jpg',
      slug: 'p2p-energy',
      repo: null,
      repoNote: 'Research paper in progress',
      problem: 'Peer-to-peer energy trading in a microgrid depends on forecasts of household load. A point forecast hides how wrong it might be, so a trading agent that trusts it will overcommit exactly when the forecast is least reliable.',
      approach: 'Designed a peer-to-peer microgrid trading framework combining CNN-LSTM load forecasting with Conformal Quantile Regression to produce statistically valid 90% coverage prediction intervals. A Soft Actor-Critic RL agent takes the CQR interval width into its reward function as a dynamic risk penalty, making it conservative under forecast uncertainty.',
      result: '51.4% reduction in grid import versus a rule-based baseline, with zero Loss-of-Load Probability across 14 real households from the Pecan Street dataset.'
    },
    {
      title: 'Grant Evaluator AI',
      date: 'Sep 2025',
      stack: 'LangChain, RAG, Python, FastAPI',
      headline: '85% less manual review time',
      shot: 'evaluation report output',
      image: 'uploads/grant.jpg',
      slug: 'grant-evaluator',
      repo: 'https://github.com/Ekaansh-Jain/grant_evaluator_final',
      repoNote: null,
      problem: 'Grant submissions are read and scored by hand. The work is repetitive, the budget analysis and the qualitative scoring happen in sequence, and reviewer time scales linearly with the number of applications.',
      approach: 'Orchestrated a LangChain multi-agent pipeline for parallel budget analysis, scoring, and decision-making, with a FastAPI backend handling parallel agent execution, real-time status, and PDF report generation.',
      result: 'Reduced manual review time by 85% for 50+ submissions using the automated evaluation workflow.'
    }
  ];

  const TECH = {
    'Python': 'Drone UTM · P2P Energy Trading · Grant Evaluator',
    'Java': 'Language',
    'RAG': 'Grant Evaluator AI',
    'LLMs': 'Drone UTM · Apsidata internship',
    'LangGraph': 'Drone UTM · Urban Watch · Climb the Corporate Ladder',
    'LangChain': 'Grant Evaluator AI',
    'RL': 'P2P Energy Trading — Soft Actor-Critic',
    'PyTorch': 'P2P Energy Trading',
    'TensorFlow': 'Machine learning toolkit',
    'FastAPI': 'Grant Evaluator AI',
    'Multi-Agent Systems': 'Drone UTM · Grant Evaluator · Urban Watch'
  };

  const EXP = [
    { slug: 'apsidata.log', meta: 'Jun 2026 · Noida, India', note: '87% accuracy', text: 'A Python proof-of-concept evaluating LLM APIs to automate manual open-ended survey-response coding for market-research workflows, with few-shot prompt structures tuned to handle industry-specific jargon. Benchmarked against 1,500 human-coded entries.' },
    { slug: 'urban-watch.log', meta: '2026 · 1st Place', note: 'Urban Watch', text: 'An AI real estate platform: a Siamese Swin-SAM-CD network on Sentinel-2 imagery, a RERA filing parser, and LangGraph agents resolving to a single investment score.' },
    { slug: 'corp-ladder.log', meta: '2025 · 1st Place', note: 'Climb the Corporate Ladder', text: 'A 3D Unity soft skills trainer whose Gemini + LangGraph agents adapt NPC behaviour in real-time from voice, posture, and response cues.' },
    { slug: 'vit.log', meta: '2023 — present · Vellore, India', note: 'CGPA 8.52 / 10', text: 'B.Tech in Computer Science and Engineering with an IoT specialisation, Vellore Institute of Technology.' }
  ];

  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));

  const state = {
    hovered: -1,
    caseIndex: -1,
    tech: '',
    exp: 0,
    active: 0,
    savedY: 0
  };

  // ---------- reveal on scroll ----------
  function setupReveal() {
    const make = (selector, opts) => {
      const els = $$(selector);
      if (!els.length) return;
      const io = new IntersectionObserver(entries => {
        entries.forEach(e => {
          if (!e.isIntersecting) return;
          io.unobserve(e.target);
          // a nav-link jump can land an element already intersecting on the
          // very same tick the observer attaches; without a real painted
          // frame in between, the browser skips the transition entirely
          requestAnimationFrame(() => requestAnimationFrame(() => e.target.classList.add('in')));
        });
      }, opts);
      els.forEach(el => io.observe(el));
    };
    // headings: wait until they're meaningfully inside the viewport so the
    // fade/slide actually plays out while scrolling, not before it's visible
    make('.label-rail:not(.exp-curtain)', { threshold: 0.4, rootMargin: '0px 0px -15% 0px' });
    make('.reveal:not(.label-rail)', { threshold: 0.01, rootMargin: '0px 0px -6% 0px' });
  }


  // ---------- experience: curtain reveal, gated on the hero sheet having
  // actually finished dragging open (past the hero), not just "a sliver of
  // the section is visible" ----------
  function setupExpCurtain() {
    const els = $$('.exp-curtain');
    if (!els.length) return;
    let revealed = false;
    function check() {
      if (revealed) return;
      const vh = window.innerHeight || 1;
      // 0.72, not 0.92. The entrance is 1s long and the Experience -> Projects
      // match cut opens its band at ~0.95vh, so at 0.92 the section began
      // arriving and began leaving within 26px of each other — see the note on
      // .exp-curtain.handoff in style.css. Firing at 0.72 puts the block in the
      // lower half of the viewport when it starts, which is where a reveal
      // should start anyway, and buys ~200px of scroll before the handoff.
      if ((window.scrollY || 0) < vh * 0.72) return;
      revealed = true;
      window.removeEventListener('scroll', check);
      // `landing` promotes the curtain for the duration of its entrance and no
      // longer. The entrance transitions clip-path (a 1.1s inset() wipe over a
      // block the size of the section), and an unpromoted clip-path transition
      // repaints that whole subtree — text and all — every frame, during
      // exactly the hero -> Experience scroll. On its own layer the compositor
      // can run the clip animation itself; if it cannot, the repaint is at
      // least isolated to this layer instead of the section behind it.
      const land = (el, delay) => setTimeout(() => {
        el.classList.add('landing', 'in');
        setTimeout(() => el.classList.remove('landing'), 1400);
      }, delay);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        land(els[0], 0);
        if (els[1]) land(els[1], 140);
      }));
    }
    window.addEventListener('scroll', check, { passive: true });
    check();
  }

  // ---------- experience hover ----------
  function setupExperience() {
    const wrap = $('#exp-hover');
    const win = $('.exp-win');
    const metaBox = $('.exp-meta-box');
    const metaEl = $('#exp-meta');
    const textEl = $('#exp-text');
    const noteEl = $('#exp-note');
    const titleEl = $('#exp-win-title');
    function fillExp() {
      const e = EXP[state.exp];
      metaEl.textContent = e.meta;
      textEl.textContent = e.text;
      noteEl.textContent = e.note;
      titleEl.textContent = e.slug;
      $$('.exp-term').forEach(t => {
        t.classList.toggle('active', Number(t.getAttribute('data-exp')) === state.exp);
      });
    }
    function renderExp(animate) {
      if (!animate) { fillExp(); return; }
      metaBox.style.transition = 'none';
      metaBox.style.opacity = '0';
      metaBox.style.clipPath = 'inset(0 0 0 100%)';
      fillExp();
      win.classList.remove('pulse');
      void win.offsetWidth; // restart the animation even if it's already mid-pulse
      win.classList.add('pulse');
      requestAnimationFrame(() => {
        metaBox.style.transition = 'opacity .5s ' + EASE + ', clip-path .75s ' + EASE;
        metaBox.style.opacity = '1';
        metaBox.style.clipPath = 'inset(0)';
      });
    }
    // the block itself slides/fades in on scroll (see .reveal); while that's
    // happening the terms are physically moving under a stationary cursor,
    // which can make the hit-test flicker between adjacent terms — so hover
    // switching stays off entirely until that settle animation is done
    let expReady = wrap.classList.contains('in');
    function markReady() { expReady = true; }
    wrap.addEventListener('transitionend', e => {
      if (e.target === wrap && (e.propertyName === 'opacity' || e.propertyName === 'transform')) markReady();
    });
    setTimeout(markReady, 1400); // fallback if transitions never fire

    // dwell + cooldown: adjacent terms sit close together (sometimes on
    // wrapped line boundaries), and the browser's hit-test can flicker
    // between them right on the seam — a switch only commits once the new
    // target has stayed hovered for a beat, and once committed, further
    // switches are ignored for a short cooldown so a flickery seam can't
    // ping-pong the selection back and forth
    const DWELL = 130;
    const COOLDOWN = 160;
    let pendingIdx = null;
    let pendingTimer = null;
    let lockedUntil = 0;
    wrap.addEventListener('mouseover', e => {
      if (!expReady) return;
      const t = e.target.closest('[data-exp]');
      if (!t) return;
      const idx = Number(t.getAttribute('data-exp'));
      if (idx === state.exp) { pendingIdx = null; clearTimeout(pendingTimer); return; }
      if (idx === pendingIdx) return;
      if (performance.now() < lockedUntil) return;
      pendingIdx = idx;
      clearTimeout(pendingTimer);
      pendingTimer = setTimeout(() => {
        if (pendingIdx !== idx) return;
        state.exp = idx;
        pendingIdx = null;
        lockedUntil = performance.now() + COOLDOWN;
        renderExp(true);
      }, DWELL);
    });
    renderExp(false);
  }

  const reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- theme ----------
     `data-theme="dark"` on <html> swaps two RGB triplets and the whole
     stylesheet follows (see the THEME block in style.css). Two things cannot
     see a custom property change, because they paint outside CSS: the hero's
     name, which is rasterised into a canvas texture and uploaded to the GPU,
     and the Stack keyboard's materials. Both listen for `themechange`.

     Deliberately NOT wired to prefers-color-scheme. The light composition —
     the Monet grades, the veils, the measured contrast — is the designed
     original; dark is the discovery. A visitor whose OS is dark would land on
     the port rather than the piece. An explicit choice IS remembered. */
  const THEME_KEY = 'ej-theme';
  const blackout = document.createElement('div');
  blackout.id = 'blackout';
  blackout.setAttribute('aria-hidden', 'true');
  document.body.appendChild(blackout);
  let switching = 0;

  function applyThemeNow(next) {
    const root = document.documentElement;
    if (next === 'dark') root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
    try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* private mode */ }
    document.dispatchEvent(new CustomEvent('themechange', { detail: { theme: next } }));
  }
  /* The swap happens UNDER a blackout, not as a transition between palettes —
     see the note on #blackout in style.css. It also means the two expensive
     re-themes (re-rasterising the hero's texture, relighting the keyboard) both
     happen while the screen is black, so neither can be seen to hitch. */
  function setTheme(next, animate) {
    if (!animate || reduceMotion) { applyThemeNow(next); return; }
    clearTimeout(switching);
    blackout.classList.add('on');
    switching = setTimeout(() => {
      applyThemeNow(next);
      document.documentElement.classList.add('theme-settling');
      blackout.classList.remove('on');   // a clean fade — see #blackout in the CSS
      switching = setTimeout(() => document.documentElement.classList.remove('theme-settling'), 1100);
    }, 110);
  }
  function currentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }
  // restoring a remembered choice is not a switch being thrown — no blackout
  try { if (localStorage.getItem(THEME_KEY) === 'dark') applyThemeNow('dark'); } catch (e) {}
  // TEMPORARY handle so the theme can be driven before the pull cord exists.
  // The cord replaces this; the event contract above is what stays.
  window.__theme = { set: setTheme, get: currentTheme, toggle: () => setTheme(currentTheme() === 'dark' ? 'light' : 'dark', true) };

  /* ---------- programmatic scrolling ----------
     THIS BLOCK USED TO INITIALISE A JS SMOOTH-SCROLL LIBRARY, AND IT WAS TAKEN
     BACK OUT ON PURPOSE. Do not add one back to this page without reading this.

     A JS scroller moves scrolling onto the MAIN THREAD: it runs its own rAF and
     writes window.scrollTo every frame. Native scrolling does not work that way
     -- the compositor keeps the page moving even while the main thread is busy.
     So on a page that still has expensive frames, native scroll degrades into
     "the effects lag behind the page", while a JS scroller degrades into "the
     page itself stops moving". The second is much worse, and it makes every
     hitch visible instead of only the ones that block the compositor. On this
     page -- a WebGL hero, a 3D keyboard, four full-viewport backdrops -- that is
     the wrong trade at any price.

     It also stretches every gesture: scroll events keep firing through the
     glide, so onScroll runs for several hundred ms longer per flick, and the
     hero -> Experience settle (which waits for scroll-idle) fires late.

     The fix for uneven scrolling is to make the frames cheap, not to interpose
     an interpolator. See the backdrop bake in style.css. */
  function smoothTo(top) {
    window.scrollTo({ top, behavior: 'smooth' });
  }

  // ---------- projects pinned carousel ----------
  const stackEl = $('#stack');
  const kbEl = $('tech-keyboard');
  // the keyboard renders with three.js and cannot see a custom property change
  document.addEventListener('themechange', (e) => {
    if (kbEl && kbEl.applyTheme) kbEl.applyTheme(e.detail.theme);
  });

  const projEl = $('#projects');
  const panels = $$('.panel');
  const tracks = $$('[data-track]');
  const macwin = $('#macwin');
  const stickyEl = $('.projects-sticky');
  const activeTitleEl = $('#active-title');
  const activeSlugEl = $('#active-slug');
  const indEl = $('#ind');
  let lastActive = -1;
  let indicatorTimer = null;

  function applyPanels() {
    const i = state.active;
    panels.forEach((el, n) => {
      el.style.opacity = n === i ? '1' : '0';
      el.style.clipPath = n < i ? 'inset(0 100% 0 0)' : n > i ? 'inset(0 0 0 100%)' : 'inset(0)';
    });
    activeSlugEl.textContent = CASES[i].slug;
    if (lastActive !== i) {
      lastActive = i;
      activeTitleEl.style.transition = 'none';
      activeTitleEl.style.opacity = '0';
      activeTitleEl.style.clipPath = 'inset(0 0 0 100%)';
      activeTitleEl.style.transform = 'translateY(6px)';
      activeTitleEl.textContent = CASES[i].title;
      requestAnimationFrame(() => {
        activeTitleEl.style.transition = 'opacity .55s ' + EASE + ',clip-path .8s ' + EASE + ',transform .6s ' + EASE;
        activeTitleEl.style.opacity = '1';
        activeTitleEl.style.clipPath = 'inset(0)';
        activeTitleEl.style.transform = 'none';
      });
    }
  }

  function updateTracks(p) {
    const i = state.active;
    tracks.forEach((el, n) => {
      const f = n < i ? 1 : n > i ? 0 : Math.min(1, Math.max(0, p * 3 - i));
      el.style.transform = 'scaleX(' + f.toFixed(3) + ')';
    });
  }

  function bumpIndicator() {
    indEl.style.opacity = '1';
    clearTimeout(indicatorTimer);
    indicatorTimer = setTimeout(() => { indEl.style.opacity = '.28'; }, 900);
  }

  /* The Projects window used to reveal itself on an IntersectionObserver that
     set INLINE opacity/transform and then disconnected. Inline styles outrank
     any class, so once it had fired nothing could hide this element again —
     and it fires in the middle of the match-cut band, which would have put the
     travelling ghost and the real window on screen at the same time.

     Its arrival is the match cut now, so the entrance is scroll-driven state
     like everything else on this page (see the match-cut block in onScroll).
     setMacwin is the single writer for it. */
  /* Layout offset of `el` inside `ancestor`, summed up the offsetParent chain.
     A single el.offsetTop is not enough here: .projects-stage carries a
     transform (.sec-exit), and a transformed element becomes a containing
     block, so IT is .macwin's offsetParent — not the sticky. macwin.offsetTop
     is therefore 0 and the 94px the stage contributes was being dropped. */
  function offsetWithin(el, ancestor) {
    let top = 0, left = 0, n = el;
    while (n && n !== ancestor) { top += n.offsetTop; left += n.offsetLeft; n = n.offsetParent; }
    return { top, left };
  }

  const MACWIN_REST = 'scale(.92) translateY(26px)';
  let macwinShown = null;
  function setMacwin(shown, animate) {
    if (macwinShown === shown) return;
    macwinShown = shown;
    macwin.style.transition = animate
      ? 'opacity .55s cubic-bezier(.16,1,.3,1),transform .78s cubic-bezier(.16,1.06,.3,1)'
      : 'none';
    macwin.style.opacity = shown ? '1' : '0';
    macwin.style.transform = shown ? 'none' : MACWIN_REST;
  }

  function goProject(i) {
    const vh = window.innerHeight || 1;
    const top = projEl.getBoundingClientRect().top + (window.scrollY || 0);
    const span = projEl.offsetHeight - vh;
    smoothTo(top + span * ((i + 0.5) / 3));
  }

  // ---------- case overlay ----------
  const overlay = $('#case-overlay');
  const caseTitleEl = $('#case-title');
  const caseDateEl = $('#case-date');
  const caseStackEl = $('#case-stack');
  const caseHeadlineEl = $('#case-headline');
  const caseHeroEl = $('#case-hero');
  const caseProblemEl = $('#case-problem');
  const caseApproachEl = $('#case-approach');
  const caseResultEl = $('#case-result');
  const caseNextTitleEl = $('#case-next-title');
  const caseGhEl = $('#case-gh');

  function renderCase() {
    const c = CASES[Math.max(0, state.caseIndex)];
    const nextIdx = (Math.max(0, state.caseIndex) + 1) % CASES.length;
    caseTitleEl.textContent = c.title;
    caseDateEl.textContent = c.date;
    caseStackEl.textContent = c.stack;
    caseHeadlineEl.textContent = c.headline;
    caseHeroEl.style.setProperty('--shot', 'url("' + c.image + '")');
    caseHeroEl.setAttribute('aria-label', c.title + ' interface');
    caseProblemEl.textContent = c.problem;
    caseApproachEl.textContent = c.approach;
    caseResultEl.textContent = c.result;
    caseNextTitleEl.textContent = CASES[nextIdx].title;
    if (c.repo) {
      caseGhEl.hidden = false;
      caseGhEl.href = c.repo;
      caseGhEl.removeAttribute('aria-disabled');
      caseGhEl.classList.remove('case-gh-disabled');
      caseGhEl.textContent = 'GitHub';
    } else if (c.repoNote) {
      caseGhEl.hidden = false;
      caseGhEl.removeAttribute('href');
      caseGhEl.setAttribute('aria-disabled', 'true');
      caseGhEl.classList.add('case-gh-disabled');
      caseGhEl.textContent = c.repoNote;
    } else {
      caseGhEl.hidden = true;
    }
  }

  function openCase(i) {
    if (state.caseIndex < 0) state.savedY = window.scrollY || 0;
    document.body.style.overflow = 'hidden';
    state.caseIndex = i;
    renderCase();
    overlay.hidden = false;
    window.scrollTo(0, 0);
  }

  function closeCase() {
    document.body.style.overflow = '';
    state.caseIndex = -1;
    overlay.hidden = true;
    requestAnimationFrame(() => {
      window.scrollTo(0, state.savedY || 0);
    });
  }

  $('#case-close').addEventListener('click', closeCase);
  $('#case-next').addEventListener('click', () => {
    const nextIdx = (Math.max(0, state.caseIndex) + 1) % CASES.length;
    openCase(nextIdx);
  });
  $('#macwin-shot').addEventListener('click', () => openCase(state.active));
  $('#dot-open').addEventListener('click', () => openCase(state.active));
  $('#dot-prev').addEventListener('click', () => goProject((state.active + 2) % 3));
  $('#dot-skip').addEventListener('click', () => {
    const s = $('#stack');
    smoothTo(s.getBoundingClientRect().top + (window.scrollY || 0));
  });
  // #contact is now the top of a 250vh runway, so a plain anchor jump would
  // land at the START of the dissolve and show a blank screen — send it to
  // the settled end state instead
  // Every other nav anchor goes through the interpolator too. These used to be
  // native anchor jumps — instant, which is why the match cut has a `jumped`
  // branch that skips the travel rather than flashing it. Now that there is a
  // smooth scroller on the page, a nav click reads as the same motion as the
  // wheel does, and the section transitions actually play on the way.
  document.querySelectorAll('#nav a[href^="#"]:not([href="#contact"])').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href').slice(1);
      const t = id === 'top' ? document.body : document.getElementById(id);
      if (!t) return;
      e.preventDefault();
      smoothTo(id === 'top' ? 0 : t.getBoundingClientRect().top + (window.scrollY || 0));
    });
  });
  document.querySelectorAll('a[href="#contact"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      smoothTo(document.body.scrollHeight);
    });
  });

  $('#go-0').addEventListener('click', () => goProject(0));
  $('#go-1').addEventListener('click', () => goProject(1));
  $('#go-2').addEventListener('click', () => goProject(2));

  // ---------- tech keyboard hover ----------
  const keyLabelEl = $('#key-label');
  const keyNoteEl = $('#key-note');
  function renderTech() {
    keyLabelEl.textContent = state.tech || 'Press a key';
    keyNoteEl.textContent = state.tech ? TECH[state.tech] : 'Every technology here shipped in something below.';
  }
  document.addEventListener('techhover', e => {
    state.tech = e.detail.name;
    renderTech();
    // a quick mechanical "click" on the caption each time the key changes,
    // synced to the same moment the 3D keycap itself presses down
    keyLabelEl.classList.remove('click');
    void keyLabelEl.offsetWidth;
    keyLabelEl.classList.add('click');
  });

  // ---------- nav fade + progress + hero parallax + pinned projects scroll math ----------
  const navEl = $('#nav');
  let cordEl = null;   // pull-cord.js appends #cord after this script runs
  const progressEl = $('#progress');
  const heroInner = $('#hero-inner');
  const heroFixed = $('.hero-fixed');
  const exitEls = $$('.sec-exit');
  // each plate names the section that drives it
  const artPlates = $$('.art-plate').map(el => ({ el, host: $('#' + el.dataset.artFor) })).filter(a => a.host);
  // ---------- match cut ghost ----------
  // Built here rather than in index.html so it cannot drift out of sync with
  // .macwin's markup: it carries the same classes, so it IS the same frame.
  const expWinEl = $('.exp-win');
  // the section entrance lives on these, not on .exp-win — and the ghost's
  // start box is a RESTING box, so the entrance has to be over before the
  // handoff can use it. See .exp-curtain.handoff in style.css.
  const expCurtains = $$('.exp-curtain');
  const matchcut = (() => {
    if (!expWinEl || !macwin) return null;
    const el = document.createElement('div');
    el.className = 'macwin matchcut';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML =
      '<div class="macwin-bar">' +
        '<span class="dot dot-red"></span><span class="dot dot-yellow"></span><span class="dot dot-green"></span>' +
        '<div class="macwin-slug"></div><div class="macwin-spacer"></div>' +
      '</div>' +
      '<div class="matchcut-body"><div class="matchcut-to"></div></div>';
    el.querySelector('.matchcut-to').style.setProperty('--shot', 'url("' + CASES[0].image + '")');
    document.body.appendChild(el);
    return el;
  })();
  const matchcutSlug = matchcut && matchcut.querySelector('.macwin-slug');
  const matchcutTo = matchcut && matchcut.querySelector('.matchcut-to');
  // The FLIP "first" geometry, in DOCUMENT coordinates.
  //
  // Measuring it on the first frame of the band looks right but is not: enter
  // the band from below (scrolling up out of Projects) and that "first" frame
  // is t=1, where .exp-win is a viewport above the fold, so the whole reverse
  // travel starts from the wrong place. Caching it in document space instead
  // makes it independent of when and in which direction the band is entered —
  // the screen rect is just docTop minus the current scroll.
  let expWinDoc = null;
  let lastCutT = 0;
  /* Viewports of scroll the handoff is spread over — and, because the band
     always ENDS at projRect.top == 0 (the Projects window has to be in place
     by the time the pin engages), this number is also where the band STARTS.
     That makes it load-bearing in a way it does not look:

     #experience is min-height:100vh and the hero -> Experience settle parks the
     user at exactly y = 1vh, which puts projRect.top at exactly 1.00vh. At 1.05
     the band therefore opened BEFORE the section had finished arriving, and the
     section's RESTING STATE was cutT = 0.048 — a permanent 52/48 cross-fade
     with an empty white ghost sitting on the real window. Not a glitch during
     scroll: where the page comes to a stop. It is what made the window look
     half-transparent and its content washed out.

     0.8 opens the band at projRect.top < 0.8vh, i.e. ~200px of scroll AFTER the
     resting position — the handoff cannot begin until the reader has actually
     committed to leaving. The cost is that the travel is ~24% brisker, since
     start and length are the same number. */
  const CUT_BAND = 0.8;

  const contactEl = $('#contact');
  const contactScene = $('.contact-scene');
  const contactArt = $('.contact-art');
  const contactTitle = $('.contact-title');
  const contactLinkEls = $$('.contact-link');
  const contactFoot = contactEl && contactEl.querySelector('.footer-row');
  /* The mouse-to-top PEEK is gone with the bar. The nav belongs to the home
     screen: it goes with the first viewport and does not come back until you
     return to it, so there is nothing left to summon. */

  /* ---------- magnetic nav ----------
     Each word pulls toward the cursor once it is inside a radius. It is the
     same language as the rest of the page — the name bulges under the pointer,
     the chain takes a push from passing air — so an object that leans toward
     your hand is consistent here rather than decorative.

     Three things keep it cheap and well-behaved:
       - rects are CACHED. The nav is position:fixed, so they only change on
         resize; measuring four elements on every pointermove would be a forced
         layout per event.
       - the handler is rAF-coalesced and does nothing at all once the nav has
         faded out with the hero, so it costs zero for the rest of the page.
       - it is skipped entirely for coarse pointers and reduced motion. The
         spring-back is the CSS transition on `transform`, not a second loop —
         that slight lag behind the cursor IS the magnetism. */
  const navLinks = $$('#nav .nav-links a');
  const fine = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  const MAG_R = 82;    // radius of influence, px
  const MAG_P = 0.32;  // fraction of the offset the word travels
  let navRects = [];
  let magRaf = 0, magX = 0, magY = 0, magOn = false;

  function measureNav() {
    navRects = navLinks.map(a => {
      const r = a.getBoundingClientRect();
      return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
    });
  }
  function magnetise() {
    magRaf = 0;
    if (navRects.length !== navLinks.length) measureNav();
    for (let i = 0; i < navLinks.length; i++) {
      const r = navRects[i];
      if (!r) continue;
      const dx = magX - r.cx, dy = magY - r.cy;
      const d = Math.hypot(dx, dy);
      if (magOn && d < MAG_R) {
        const k = (1 - d / MAG_R) * MAG_P;
        navLinks[i].style.transform = 'translate(' + (dx * k).toFixed(2) + 'px,' + (dy * k).toFixed(2) + 'px)';
      } else if (navLinks[i].style.transform) {
        navLinks[i].style.transform = '';
      }
    }
  }
  if (fine && !reduceMotion && navLinks.length) {
    /* Measured when the entrance actually lands, not on a guessed timer. Each
       word re-measures as it finishes arriving, so the last one leaves the
       cache correct; a rect taken mid-entrance would be off by the animation's
       own translate. The timeout is only a backstop for the case where the
       animation never runs at all. */
    navLinks.forEach(a => a.addEventListener('animationend', measureNav));
    setTimeout(measureNav, 1800);
    window.addEventListener('resize', measureNav, { passive: true });
    window.addEventListener('pointermove', (e) => {
      // the nav is the hero's; past it there is nothing to attract
      magOn = (window.scrollY || 0) < (window.innerHeight || 1) * 0.62;
      if (!magOn && !navLinks[0].style.transform) return;
      magX = e.clientX; magY = e.clientY;
      if (!magRaf) magRaf = requestAnimationFrame(magnetise);
    }, { passive: true });
    // a pointer that leaves the window fires no further pointermove, so a word
    // caught mid-pull would stay displaced. Release it explicitly.
    const release = () => { magOn = false; if (!magRaf) magRaf = requestAnimationFrame(magnetise); };
    document.addEventListener('pointerleave', release);
    window.addEventListener('blur', release);
  }

  let raf = 0;
  function onScrollThrottled() {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; onScroll(); });
  }

  function onScroll() {
    const y = window.scrollY || 0;
    const vh = window.innerHeight || 1;

    // ====================== READ PHASE ======================
    // Every layout read in this handler happens here, before the first write.
    // A read that follows a write forces a synchronous style+layout recalc;
    // interleaved, this handler was costing 9 forced layouts per scroll frame.
    // NOTHING below may add a getBoundingClientRect/offset*/scrollHeight read.
    const docH = document.documentElement.scrollHeight - vh;
    const projRect = (projEl && panels.length) ? projEl.getBoundingClientRect() : null;
    const contactRect = contactEl ? contactEl.getBoundingClientRect() : null;
    const stackRect = (kbEl && stackEl && !reduceMotion) ? stackEl.getBoundingClientRect() : null;
    const exitRects = exitEls.map(el => el.getBoundingClientRect());
    const plateRects = artPlates.map(({ host }) => host.getBoundingClientRect());
    // match-cut geometry. cutT is derived from projRect, which is already read
    // above; the two extra rects are only taken while the handoff is actually
    // running, and the "from" rect only on the frame the band opens.
    const cutSpan = vh * CUT_BAND;
    const cutT = (matchcut && projRect)
      ? Math.min(1, Math.max(0, (cutSpan - projRect.top) / cutSpan))
      : 0;
    const cutLive = cutT > 0 && cutT < 1;
    // The FLIP "first" rect, in document coordinates, from LAYOUT offsets.
    //
    // This used to be a getBoundingClientRect taken at a scroll position judged
    // "safe". It was not safe, and it is what produced the duplicate window on
    // the right of Experience: getBoundingClientRect returns the VISUAL rect,
    // and .exp-win lives inside .exp-curtain, which is still wearing its
    // entrance transform at exactly those scroll positions. So the ghost
    // started from the pre-entrance box — measured 55px low and 12px narrow —
    // and at the cross-fade frame you saw two half-opacity windows 55px apart.
    //
    // Same fix, and the same reasoning, as the "last" rect below: offsetTop /
    // offsetLeft / offsetWidth / offsetHeight are layout values and ignore
    // transforms entirely, so they give the window's true resting box whatever
    // transform it happens to be wearing. Which in turn means there is no
    // longer any such thing as a wrong moment to take it: compute it once, on
    // the first frame it has layout, and drop it on resize.
    if (matchcut && !expWinDoc && expWinEl.offsetWidth > 2) {
      const o = offsetWithin(expWinEl, null);
      expWinDoc = { top: o.top, left: o.left, width: expWinEl.offsetWidth, height: expWinEl.offsetHeight };
    }
    // The FLIP "last" rect. Deliberately taken from offsetTop/Left/Width/Height
    // rather than getBoundingClientRect: those are LAYOUT values and ignore
    // transforms, so the target is the window's true resting box whatever
    // entrance transform it happens to be wearing at the time. (Measuring the
    // visual rect instead made the ghost aim 26px low and 8% small, and this
    // handler is the very thing that puts that transform there — it could not
    // have read a clean rect without a second layout pass.)
    // The offsets are summed up to .projects-sticky, which is position:sticky,
    // carries no transform of its own, and pins at top:0 — so its viewport rect
    // is all that is needed to turn those layout offsets into screen coords.
    const stickyRect = cutLive ? stickyEl.getBoundingClientRect() : null;
    const macOff = cutLive ? offsetWithin(macwin, stickyEl) : null;
    const macRest = cutLive ? {
      top: macOff.top,                              // relative to the sticky
      left: stickyRect.left + macOff.left,
      width: macwin.offsetWidth,
      height: macwin.offsetHeight
    } : null;
    // ====================== WRITE PHASE =====================

    if (heroInner) {
      // .sheet is opaque white and has fully covered the hero by 1vh, so past
      // that point every pixel of hero work is thrown away. Taking it out of
      // the compositor entirely (rather than leaving a 100vh layer holding a
      // WebGL canvas parked behind the page) is the single biggest win on the
      // hero -> Experience scroll, which is exactly where the jank was.
      const covered = y >= vh;
      if (heroFixed) heroFixed.classList.toggle('gone', covered);
      if (!covered) {
        const p = Math.min(1, y / vh);
        // eased (not linear) so the hero holds steadier at first and then
        // recedes faster near the end — reads as a considered exit rather
        // than a flat scroll-tied fade
        const eased = p * p;
        // NO filter: blur() here any more. This element contains the hero's
        // WebGL canvas, and a CSS blur over it means a full-viewport Gaussian
        // across a ~2.2MP live layer for every distinct radius — it was the
        // single most expensive thing left on the hero -> Experience scroll,
        // and quantising it only reduced the count, never the cost of one.
        // The focus-pull is replaced by a deeper dolly-out (scale to .88) plus
        // the shader's own uSpread, which pulls the glyphs apart on the GPU
        // for free. Transform and opacity are compositor-only: they cost
        // nothing per frame no matter how big the layer is.
        heroInner.style.transform = 'translateY(' + (-y * 0.24) + 'px) scale(' + (1 - eased * 0.12) + ')';
        heroInner.style.opacity = String(1 - eased * 0.55);
      }
    }

    progressEl.style.width = (docH > 0 ? Math.min(100, (y / docH) * 100) : 0) + '%';

    if (projRect) {
      const r = projRect;
      const span = r.height - vh;
      const p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
      bumpIndicator();
      let i = Math.min(2, Math.max(0, Math.floor(p * 3)));
      updateTracks(p);
      const cur = state.active;
      if (i !== cur && Math.abs(i - cur) === 1) {
        const edge = i > cur ? i / 3 : (i + 1) / 3;
        const past = i > cur ? p - edge : edge - p;
        if (past < 0.035) i = cur;
      }
      if (i !== cur) { state.active = i; applyPanels(); }
    }

    /* The nav is the hero's, so it is scroll-scrubbed like everything else here
       rather than toggled: full until a third of a viewport, gone by 0.62, and
       it returns the same way if you scroll back up into the hero. */
    const navFade = 1 - Math.min(1, Math.max(0, (y / vh - 0.33) / 0.29));
    navEl.style.setProperty('--nav-fade', navFade.toFixed(3));
    navEl.style.pointerEvents = navFade < 0.05 ? 'none' : '';
    /* No `bare` and no `tucked` any more. There is no bar to un-glass, and the
       pull chain no longer takes its visibility from the nav — it rises out of
       frame on its own (--cord-lift below, and #cord in the CSS). */
    if (!cordEl) cordEl = document.getElementById('cord');
    if (cordEl) {
      const lift = Math.min(1, Math.max(0, (y / vh - 0.10) / 0.55));
      const e = lift * lift * (3 - 2 * lift);
      cordEl.style.setProperty('--cord-lift', (-Math.round(e * 168)) + 'px');
    }

    // the contact scene pins while Stack still fills the screen, so its
    // progress has to be known here: without it the Stack painting would be at
    // full bloom at the exact moment the contact painting starts dissolving in
    // over it, and the two would wash together
    const contactRaw = contactRect
      ? Math.min(1, Math.max(0, -contactRect.top / Math.max(1, contactRect.height - vh)))
      : 0;

    // ---------- section exits: mirror of each section's entrance, driven off
    // how far its content's centre has risen past the upper third. Position-
    // based, so it can never fight the entrance animation (which plays while
    // the centre is still below that line) and it reverses cleanly ----------
    exitEls.forEach((el, i) => {
      const r = exitRects[i];
      const centre = r.top + r.height / 2;
      // 0.38 of a viewport is where a section's centre has to rise to before it
      // starts leaving. #experience overrides it via data-exit-at, and the
      // reason is specific: its window is handed to the match-cut ghost over
      // the first 0.1 of the cut band, and the ghost starts from the window's
      // RESTING box. .sec-exit's translateY(-46px) is on the section, an
      // ancestor, so .exp-win.handoff cannot reset it — if the section has
      // begun leaving while the two are still cross-fading, the real window
      // sits up to 12px above the ghost and you see both. Shortening CUT_BAND
      // to clear the resting position (see script.js) moved the band INTO that
      // range, so Experience now waits until the handover is done.
      const at = parseFloat(el.dataset.exitAt || '0.38');
      const t = Math.min(1, Math.max(0, (vh * at - centre) / (vh * 0.45)));
      const e = t * t * (3 - 2 * t);
      el.style.setProperty('--exit', e.toFixed(3));
      // --eb is gone with the blur it drove (see .sec-exit.exiting in the CSS).
      // What is left — opacity and transform — is compositor-only.
      el.classList.toggle('exiting', e > 0.001);
    });

    // ---------- painting backdrops ----------
    // A trapezoid, not a centre-proximity bloom: #projects is a tall pinned
    // carousel, and peaking only where its centre meets the viewport's would
    // leave the painting dark for almost the whole section. Ramping in as the
    // section covers the viewport and out as it uncovers holds it at full for
    // however long the section lasts, and still works for the 100vh ones.
    const ramp = 0.9 * vh;
    const raw = plateRects.map(r => {
      const t = Math.min(
        Math.max(0, Math.min(1, (vh - r.top) / ramp)),   // rising into view
        Math.max(0, Math.min(1, r.bottom / ramp))        // falling back out
      );
      // smoothstep, so it eases at both ends instead of arriving linearly
      return (t * t * (3 - 2 * t)) * Math.max(0, 1 - contactRaw / 0.3);
    });
    // Neighbouring sections overlap, so without this two paintings sit on the
    // page at 55% each and the composite reads as mud. Normalising keeps the
    // total ink at or below one painting's worth — a true cross-fade.
    const total = raw.reduce((a, b) => a + b, 0);
    const scale = total > 1 ? 1 / total : 1;
    artPlates.forEach(({ el }, i) => {
      const p = raw[i] * scale;
      el.style.setProperty('--p', p.toFixed(3));
      // scale gets a quantised copy: every distinct scale re-rasterises a
      // blurred multi-megapixel painting, every distinct opacity does not
      el.style.setProperty('--ps', (Math.round(p * 20) / 20).toFixed(2));
      // parallax: how far this section has travelled through the viewport,
      // 0 (just arriving) -> 1 (just leaving), mapped to a +/-34px counter-
      // drift. Using the section's pass rather than its distance from centre
      // keeps the rate the same for a 100vh section and the 340vh pinned one.
      const pr = plateRects[i];
      const prog = Math.min(1, Math.max(0, (vh - pr.top) / (vh + pr.height)));
      const dy = (0.5 - prog) * 2 * 34;
      el.style.setProperty('--dy', (Math.round(dy * 2) / 2).toFixed(1));
      // focus resolves ahead of the bloom, same as the contact scene. --f is
      // SMOOTH again: it no longer drives a blur radius, only the opacity of a
      // permanently-blurred companion layer (.art-soft), and opacity on a
      // promoted layer is free. The ten-step quantisation that used to live
      // here existed solely to ration Gaussian re-rasters — there are none now.
      el.style.setProperty('--f', Math.min(1, p * 1.45).toFixed(3));
      el.classList.toggle('on', p > 0.001);
    });

    // ---------- Stack: the camera orbits the keyboard as the section passes.
    // Pushed in from here rather than measured inside the component, so the
    // section's rect is read once, in the read phase, with everything else.
    // The component ignores repeats and only wakes its render loop when the
    // target actually moves, so this costs nothing while Stack is off screen.
    if (stackRect && kbEl.setOrbit) {
      const prog = (vh - stackRect.top) / (vh + stackRect.height);
      kbEl.setOrbit(Math.min(1, Math.max(0, prog)));
    }

    // ---------- match cut: the Experience window travels into the Projects
    // window. Scroll-scrubbed, so it reverses as cleanly as it plays ---------
    if (matchcut) {
      // A nav jump crosses the whole band in one frame. There is no move to
      // show in that case — only a flash — so the ghost sits it out and the
      // real windows just land where they belong.
      const jumped = Math.abs(cutT - lastCutT) > 0.5;
      lastCutT = cutT;
      if (cutLive && !jumped && !reduceMotion && expWinDoc) {
        // FLIP "last": the macwin's resting offset inside its sticky container.
        // Taken relative to the sticky rather than the viewport so it is the
        // same value whether or not the pin has engaged yet.
        const restTop = macRest.top;
        // the ghost's start point tracks where .exp-win would be right now if
        // it were still visible, so the handoff stays seamless at any t
        const fromTop = expWinDoc.top - y;
        const e = cutT * cutT * (3 - 2 * cutT); // smoothstep the travel
        const lerp = (a, b) => a + (b - a) * e;
        const w = lerp(expWinDoc.width, macRest.width);
        const h = lerp(expWinDoc.height, macRest.height);
        const x = lerp(expWinDoc.left, macRest.left);
        // The vertical axis gets its own, faster easing. It is the one fighting
        // the scroll: the source keeps rising with the page while the target
        // stands still, so an even lerp sails ~70px above the resting position
        // and then settles back down onto it. Resolving y sooner turns that
        // overshoot into a shallow arc that reads as the window coming to rest.
        const ey = 1 - (1 - e) * (1 - e);
        const y2 = fromTop + (restTop - fromTop) * ey;
        matchcut.classList.add('live');
        matchcut.style.width = w.toFixed(1) + 'px';
        matchcut.style.height = h.toFixed(1) + 'px';
        matchcut.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y2.toFixed(1) + 'px,0)';
        // the ghost takes over from the real window almost immediately, so the
        // interior has emptied by the time the travel is visibly under way
        // the real window and the ghost cross-fade against each other rather
        // than one switching off and the other ramping up — otherwise total ink
        // dips and the window visibly blinks at the handover
        const gOp = Math.min(1, cutT / 0.1);
        matchcut.style.opacity = gOp.toFixed(3);
        expWinEl.style.opacity = (1 - gOp).toFixed(3);
        // ...and fills with the first project on the way in
        const fill = Math.min(1, Math.max(0, (cutT - 0.3) / 0.5));
        matchcutTo.style.opacity = fill.toFixed(3);
        if (matchcutSlug) {
          matchcutSlug.textContent = cutT < 0.5 ? '' : CASES[0].slug;
          matchcutSlug.style.opacity = fill.toFixed(3);
        }
        expWinEl.classList.add('handoff');
        // .in as well as .handoff: scrolling back up out of the band drops
        // .handoff, and the curtain has to land on the entrance's END state
        // rather than snapping back to its pre-arrival one
        expCurtains.forEach(el => el.classList.add('in', 'handoff'));
        // hidden with no transition: the ghost is standing in for it exactly,
        // so any easing here would fight the scrubbed position
        setMacwin(false, false);
      } else {
        matchcut.classList.remove('live');
        matchcut.style.opacity = '0';
        expWinEl.classList.remove('handoff');
        expCurtains.forEach(el => el.classList.remove('handoff'));
        expWinEl.style.opacity = '';
        // Past the band the Projects window is simply there — the ghost has
        // just set it down and there is no entrance left to play. Before it,
        // it waits in its pre-arrival state. A nav jump or reduced-motion
        // skips the travel, so those get the old eased entrance instead.
        setMacwin(cutT >= (jumped || reduceMotion ? 0.5 : 1), jumped || reduceMotion);
      }
    }

    // ---------- stack -> contact: a scroll-scrubbed dissolve, not a timed
    // reveal. Driven directly by how far #contact has risen into view, so it
    // only ever plays while scrolling the boundary between these two specific
    // sections (a nav jump elsewhere just lands at the end state instantly),
    // and it runs backwards cleanly if the user scrolls back up ----------
    if (contactEl && contactArt) {
      // the scene is pinned, so its own rect stops moving as soon as the
      // dissolve starts — progress has to come from how far the RUNWAY has
      // travelled instead, over exactly the span it holds the scene pinned
      const raw = contactRaw;
      const map = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));
      const pArt = map(raw, 0, 0.4);
      contactArt.style.setProperty('--p', pArt);
      // --f drives the cross-fade between the two constant-filter layers, so it
      // is smooth: focus still resolves a little ahead of the fade, and the
      // image is fully resolved by the time it reaches full opacity.
      contactArt.style.setProperty('--f', map(raw, 0.03, 0.45).toFixed(3));
      // --ps is the one value here that still has to be rationed. The scale
      // lives on .contact-art, which is the PARENT of a 24px-blurred layer, and
      // scaling a composited subtree can force it to re-rasterise at the new
      // size. Twenty steps for the whole dissolve.
      contactArt.style.setProperty('--ps', (Math.round(pArt * 20) / 20).toFixed(2));
      // the scene sits over Stack the whole time it is invisible, so it must
      // not swallow the keyboard's hover until it is actually readable
      if (contactScene) contactScene.classList.toggle('live', raw > 0.35);
      contactArt.classList.toggle('settled', raw >= 0.999);
      // promoted only while the dissolve is live — see .contact-art.warm
      contactArt.classList.toggle('warm', raw > 0.001 && raw < 0.999);
      if (contactTitle) {
        const pt = map(raw, 0.08, 0.42);
        contactTitle.style.setProperty('--p', pt);
        // --pb drives the headline's blur alone, quantised. The line is opaque
        // text rather than a full-viewport image, so ten radii across the whole
        // reveal is cheap — and it is no longer transitioned, which is what was
        // generating radii between scroll frames as well as on them.
        contactTitle.style.setProperty('--pb', (Math.round(pt * 10) / 10).toFixed(1));
      }
      // pulled well forward: the links used to finish at 0.9 of a 1.5-viewport
      // runway (~1.35 screens of scrolling before they were readable)
      contactLinkEls.forEach((el, i) => {
        const start = 0.18 + i * 0.06;
        el.style.setProperty('--p', map(raw, start, start + 0.3));
      });
      if (contactFoot) contactFoot.style.setProperty('--p', map(raw, 0.55, 0.85));
    }
  }

  window.addEventListener('scroll', onScrollThrottled, { passive: true });
  // a resize invalidates the FLIP "first" rect: it was measured against the old
  // layout and would otherwise make the ghost start from the wrong place
  window.addEventListener('resize', () => { expWinDoc = null; onScroll(); }, { passive: true });
  // ...and so does anything that changes the window's own box. Hovering an
  // .exp-term swaps the text inside .exp-meta-box, which can change its height:
  // the cache is a LAYOUT measurement now, so it has to be dropped whenever the
  // layout it measured actually moves, not just on resize.
  if (expWinEl && window.ResizeObserver) {
    new ResizeObserver(() => { expWinDoc = null; }).observe(expWinEl);
  }

  // ---------- hero -> Experience settle ----------
  // CSS carries `scroll-snap-type: y proximity` with `scroll-snap-stop: always`
  // on #experience, but neither is reliable for this particular boundary:
  // scroll-snap-stop only governs a snap ANIMATION, and a continuous trackpad
  // scroll is not one, so a single long two-finger drag runs clean past
  // Experience and lands in the Projects pin with the section never having
  // been read. This settles the boundary explicitly once scrolling has
  // actually stopped, which is also the only moment it can't feel like a fight.
  //
  // It is deliberately two-way and asymmetric: past 45% of a viewport you are
  // committed to Experience, below 10% you are committed back to the hero, and
  // the dead band between them is left alone so a deliberate small adjustment
  // near the boundary is never yanked anywhere.
  let settleTimer = null;
  let settling = false;
  let lastSettleY = window.scrollY || 0;

  function cancelSettle() {
    settling = false;
    clearTimeout(settleTimer);
    settleTimer = null;
    lastSettleY = window.scrollY || 0;
  }
  // any fresh intent from the user outranks a settle already in flight
  ['wheel', 'touchstart', 'keydown'].forEach(ev =>
    window.addEventListener(ev, () => { if (settling) cancelSettle(); }, { passive: true })
  );

  function settleBoundary() {
    if (settling || reduceMotion || state.caseIndex >= 0) return;
    const vh = window.innerHeight || 1;
    const y = window.scrollY || 0;
    const down = y > lastSettleY;
    let target = -1;
    // the `lastSettleY` guards are what keep this from becoming a trap: the
    // gesture has to have STARTED on the far side of the boundary. Without
    // them, settling to Experience and then scrolling on would be read as
    // "downward, still inside the band" and pull you straight back up.
    if (down && lastSettleY < vh * 0.9 && y > vh * 0.45 && y < vh * 1.45) target = vh;
    else if (!down && lastSettleY > vh * 0.1 && y > vh * 0.10 && y < vh * 0.80) target = 0;
    if (target < 0 || Math.abs(y - target) < 2) return;
    settling = true;
    smoothTo(target);
    // the flag only exists to stop this from re-triggering off its own smooth
    // scroll; ~700ms comfortably outlasts a one-viewport smooth scroll
    setTimeout(() => {
      settling = false;
      // the settle moved the page without any scroll event being recorded, so
      // resync the direction baseline or the next gesture reads as a reversal
      lastSettleY = window.scrollY || 0;
    }, 700);
  }

  // lastSettleY is only ever updated at idle, so `down` compares where this
  // gesture has landed against where the PREVIOUS one ended — gesture-level
  // direction, immune to the jitter of a momentum tail
  window.addEventListener('scroll', () => {
    if (settling) return;
    clearTimeout(settleTimer);
    // 'scrollend' is not everywhere yet, and even where it is, trackpad
    // momentum can fire it early — the debounce is the real idle detector
    settleTimer = setTimeout(() => {
      settleTimer = null;
      settleBoundary();
      lastSettleY = window.scrollY || 0;
    }, 140);
  }, { passive: true });

  // ---------- init ----------
  // the web font swaps in asynchronously and reflows layout; if reveal
  // observers attach before that happens, their first (fallback-font)
  // measurement can be wrong and permanently stick, so wait for fonts first
  const fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready.catch(() => {}) : Promise.resolve();

  document.addEventListener('DOMContentLoaded', () => {
    setupExperience();
    setupExpCurtain();
    renderTech();
    applyPanels();
    onScroll();
    fontsReady.then(() => {
      requestAnimationFrame(() => {
        // the font swap reflows: whatever the ghost's first rect measured
        // against the fallback face is now wrong, so take it again
        expWinDoc = null;
        onScroll();
        setupReveal();
      });
    });
  });
})();
