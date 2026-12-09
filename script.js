(() => {
  const EASE = 'cubic-bezier(.16,1,.3,1)';

  /* A REFRESH LANDS WHERE IT LEFT. The browser's own restore is anchor-based
     (Chrome serialises an element and an offset, not a number), and this page
     is full of elements that a scroll-driven transform moves: refreshing in
     the Projects match cut put the page 1000px further on, in Stack. So it is
     done by hand: the exact scrollY at pagehide, put back before the first
     onScroll so every scroll-driven effect boots at the right place. */
  const RESTORE_KEY = 'ej-scroll';
  try { history.scrollRestoration = 'manual'; } catch (e) {}
  window.addEventListener('pagehide', () => {
    try { sessionStorage.setItem(RESTORE_KEY, JSON.stringify([location.pathname, window.scrollY || 0])); } catch (e) {}
  });
  function restoreScroll() {
    try {
      const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
      const kind = nav ? nav.type : '';
      if (kind !== 'reload' && kind !== 'back_forward') return;
      if (location.hash) return;
      const v = JSON.parse(sessionStorage.getItem(RESTORE_KEY) || 'null');
      if (!v || v[0] !== location.pathname) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo(0, Math.max(0, Math.min(max, v[1])));
    } catch (e) {}
  }

  /* NO ANIMATION ON A REFRESH (2026-12-06). A reload replayed the whole
     overture (the name assembling, the nav arriving, every reveal on screen
     at once) on top of the boot work, and that pile-up was the stutter. On a
     reload or back/forward the page now boots `quiet`: html.quiet switches
     every CSS transition and animation off, so things are simply THERE, and
     hero-bulge.js skips its intro by the same test. The class comes off once
     the boot has settled, so scrolling afterwards animates as usual.
     quiet(ms) is reused by the nav jumps: they land with everything already
     in place instead of the section playing its entrance after the jump. */
  const NAV_KIND = (() => {
    try { const n = performance.getEntriesByType && performance.getEntriesByType('navigation')[0]; return n ? n.type : ''; }
    catch (e) { return ''; }
  })();
  const RELOADED = NAV_KIND === 'reload' || NAV_KIND === 'back_forward';
  let quietT = 0;
  function quiet(ms) {
    document.documentElement.classList.add('quiet');
    clearTimeout(quietT);
    quietT = setTimeout(() => document.documentElement.classList.remove('quiet'), ms);
  }
  if (RELOADED) document.documentElement.classList.add('quiet');

  const CASES = [
    {
      title: 'Multi-Agent UTM Drone Conflict Resolution',
      date: 'Jul 2026',
      stack: 'LangGraph, Python, LLM agents',
      headline: '100% collision-free across 145+ scenarios',
      shot: 'drone simulation view',
      image: 'uploads/proj-drone.jpg',
      slug: 'drone-utm',
      summary: "LLM agents decide who yields; a simulator checks every answer before anything flies.",
      stats: [["100%", "collision-free"], ["145+", "scenarios"], ["0.65s", "600 conflicts, 50 drones"]],
      repo: null,
      repoNote: 'Patent pending',
      problem: 'Unmanned traffic management has to keep many drones apart in shared airspace. Rule-based separation is rigid and treats every aircraft the same, so conflicts get resolved in ways that are safe but unfair, and the cost falls on whichever drone happens to be easiest to move.',
      approach: 'Architected a multi-agent LangGraph system where LLM agents assess drone flexibility to guide a cost-minimizing arbitrator. A simulation-based verifier re-checks every resolution for collisions and fairness, auto-retrying failures and escalating to a human only when needed.',
      result: '100% collision-free resolution across 145+ scenarios. The core arbitration engine was benchmarked at 50 drones — roughly 600 conflicts — resolving all of them algorithmically in under 0.65s, independent of LLM negotiation latency.'
    },
    {
      title: 'trifectaguard',
      date: 'Sep 2026',
      stack: 'Python, MCP, Claude Code hooks, LangGraph',
      headline: 'Information-flow control for AI agents',
      term: 'trifectaguard',
      image: 'uploads/proj-trifecta.jpg',
      slug: 'trifectaguard',
      summary: "Stops an agent leaking your secrets by tracking what it has read, not what the injection says.",
      stats: [["3", "ways to ship: hooks, MCP proxy, library"], ["0", "credentials out of a tainted session"], ["PyPI", "published"]],
      repo: 'https://github.com/Ekaansh-Jain/trifectaguard',
      repoNote: null,
      problem: 'An agent that can read untrusted content, read your private data, and send things out can be turned against you by a single injected instruction: the "lethal trifecta". Detectors try to recognise the injection\'s wording, and wording can always be changed.',
      approach: 'Information-flow control instead of detection. Every tool result labels the session (untrusted, private, secret), and before any call that sends something, flow rules check what the session has read, where the call is sending it, and whether that destination came from the user or only from untrusted content. It ships as Claude Code hooks, as an MCP proxy in front of any server, and as a Python library for LangChain, LangGraph and the OpenAI Agents SDK.',
      result: 'Credentials cannot leave a session that has read untrusted input, even base64-, hex- or URL-encoded, and private data asks before it goes anywhere public, whatever the injected instruction says. Verified in a real Claude Code session, a real Claude Desktop chat and a live LangGraph agent, and published on PyPI.'
    },
    {
      title: 'Uncertainty-Aware P2P Energy Trading',
      date: 'Feb 2026',
      stack: 'SAC, CQR, CNN-LSTM, PyTorch',
      headline: '51.4% reduction in grid import',
      shot: 'forecast / trading dashboard',
      image: 'uploads/proj-energy.jpg',
      slug: 'p2p-energy',
      summary: "A trading agent that gets careful exactly when its forecast is unsure.",
      stats: [["51.4%", "less grid import"], ["90%", "coverage prediction intervals"], ["14", "real households"]],
      repo: null,
      repoNote: 'Research paper in progress',
      problem: 'Peer-to-peer energy trading in a microgrid depends on forecasts of household load. A point forecast hides how wrong it might be, so a trading agent that trusts it will overcommit exactly when the forecast is least reliable.',
      approach: 'Designed a peer-to-peer microgrid trading framework combining CNN-LSTM load forecasting with Conformal Quantile Regression to produce statistically valid 90% coverage prediction intervals. A Soft Actor-Critic RL agent takes the CQR interval width into its reward function as a dynamic risk penalty, making it conservative under forecast uncertainty.',
      result: '51.4% reduction in grid import versus a rule-based baseline, with zero Loss-of-Load Probability across 14 real households from the Pecan Street dataset.'
    },
    {
      title: 'disksage',
      date: 'Nov 2026',
      stack: 'Python, macOS APFS, local LLMs',
      headline: 'Duplicate local models stored once',
      term: 'disksage',
      image: 'uploads/proj-disksage.jpg',
      slug: 'disksage',
      summary: "Finds what is really filling a developer's Mac, and frees it without losing anything.",
      stats: [["4", "safety tiers"], ["1\u00d7", "each duplicate model, stored once"], ["0", "telemetry"]],
      repo: 'https://github.com/Ekaansh-Jain/disksage',
      repoNote: null,
      problem: 'A developer\'s Mac fills up with things its Storage screen hides: the same model downloaded by Ollama, LM Studio and Hugging Face, months-old virtualenvs and node_modules, Xcode and Docker leftovers. Generic cleaners either miss them or delete something you needed.',
      approach: 'A CLI that scans the home folder, matches known caches from a built-in list, and lets an optional AI (a cloud provider, or a local model through Ollama or LM Studio) explain unfamiliar folders from their paths and sizes alone, under a safety floor the AI cannot override. Duplicate model weights are matched by SHA-256 and turned into APFS clones, so every app keeps its file while the bytes are stored once.',
      result: 'Every item is explained and tiered (safe, duplicate, review, keep). Only caches that rebuild themselves start ticked, everything else goes to the Trash rather than being deleted, and the last line is the measured change in free space. Installs with pipx, with no telemetry.'
    },
    {
      title: 'Grant Evaluator AI',
      date: 'Sep 2025',
      stack: 'LangChain, RAG, Python, FastAPI',
      headline: '85% less manual review time',
      shot: 'evaluation report output',
      image: 'uploads/proj-grant.jpg',
      slug: 'grant-evaluator',
      summary: "Grant review as a pipeline of agents working in parallel.",
      stats: [["85%", "less manual review"], ["50+", "submissions"], ["3", "agents: budget, scoring, decision"]],
      repo: 'https://github.com/Ekaansh-Jain/grant_evaluator_final',
      repoNote: null,
      problem: 'Grant submissions are read and scored by hand. The work is repetitive, the budget analysis and the qualitative scoring happen in sequence, and reviewer time scales linearly with the number of applications.',
      approach: 'Orchestrated a LangChain multi-agent pipeline for parallel budget analysis, scoring, and decision-making, with a FastAPI backend handling parallel agent execution, real-time status, and PDF report generation.',
      result: 'Reduced manual review time by 85% for 50+ submissions using the automated evaluation workflow.'
    }
  ];

  const TECH = {
    'Python': 'Drone UTM · trifectaguard · disksage · P2P Energy Trading',
    'Java': 'Language',
    'RAG': 'CAT Copilot · Grant Evaluator AI',
    'LLMs': 'Drone UTM · trifectaguard · Apsidata internship',
    'LangGraph': 'Drone UTM · trifectaguard · Urban Watch · Climb the Corporate Ladder',
    'LangChain': 'Grant Evaluator AI',
    'RL': 'P2P Energy Trading — Soft Actor-Critic',
    'PyTorch': 'P2P Energy Trading',
    'TensorFlow': 'Machine learning toolkit',
    'FastAPI': 'Grant Evaluator AI',
    'Multi-Agent Systems': 'Drone UTM · Grant Evaluator · Urban Watch',
    'SQL': 'Language',
    'scikit-learn': 'Classical machine learning',
    'Hugging Face': 'Pretrained models and Transformers, BERT among them',
    'Whisper': 'CAT Copilot — the voice pipeline'
  };

  const EXP = [
    { slug: 'apsidata.log', meta: 'Jun 2026 · Noida, India', note: '87% accuracy', text: 'A Python proof-of-concept evaluating LLM APIs to automate manual open-ended survey-response coding for market-research workflows, with few-shot prompt structures tuned to handle industry-specific jargon. Benchmarked against 1,500 human-coded entries.' },
    { slug: 'urban-watch.log', meta: '2026 · 1st Place', note: 'Urban Watch', text: 'An AI real estate platform: a Siamese Swin-SAM-CD change-detection network on Sentinel-2 imagery, a RERA filing parser and real-time news, with LangGraph agents resolving it all to a single investment score.' },
    { slug: 'corp-ladder.log', meta: '2025 · 1st Place', note: 'Climb the Corporate Ladder', text: 'A 3D Unity soft skills trainer whose Gemini + LangGraph agents adapt NPC behaviour in real-time from voice, posture, and response cues.' },
    { slug: 'cat-copilot.log', meta: '2026 · 2nd Place', note: 'CAT Copilot', text: 'CAT Copilot, a voice-first assistant for Caterpillar machine operators. I built its AI layer: a Whisper voice pipeline, a specialist-routed RAG knowledge base over machine procedures and domain docs, and a tool-based agent that grounds every answer in live telemetry.' },
    { slug: 'nexus-aml.log', meta: '2026 · 3rd Place', note: '~5x fewer false positives', text: 'Nexus AML, built at the Societe Generale iHackMyPlace Hackathon: an investigation agent that tests suspicious against legitimate explanations for each flagged account instead of scoring alerts, returning fully evidence-grounded verdicts.' },
    { slug: 'vit.log', meta: '2023 — present', note: 'CGPA 8.52 / 10', text: 'B.Tech in Computer Science and Engineering at VIT.' }
  ];

  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));

  /* ---------- app screens ----------
     A project without an image can supply its window content as HTML here,
     keyed by its `term`. All five projects currently have a designed mockup
     image (uploads/proj-*.jpg), so this is empty. */
  const APPS = {};
  const appHTML = name => APPS[name] || '';

  /* PHONE-SIZED SCREENSHOTS (2026-12-08). The project shots are 2560x1440 —
     3.69 MP each, five of them, and on a 375px phone the page was decoding
     ~33 MP / ~130 MB of bitmap for a 750-device-pixel-wide screen. That is
     past iOS Safari's comfortable per-tab budget and it is what made the
     scroll stick and tabs reload. Every shot now has a 1024px `-sm` twin;
     BOTH urls are written to the element and the CSS picks (see the phones
     block in style.css), so a rotation across the breakpoint costs nothing
     and there is no JS to re-run. */
  const smURL = src => src.replace(/\.(jpg|jpeg|png|webp)$/i, '-sm.$1');
  /* The same WebP swap style.css makes for the paintings, for the images
     whose urls are written from here. See the @supports note in style.css for
     why the feature query is the only safe gate: a custom property holding an
     `image-set()` a browser cannot read computes to nothing, and the element
     is then simply blank. `CSS.supports` asks the identical question. */
  const WEBP = !!(window.CSS && CSS.supports &&
    CSS.supports('background-image', 'image-set(url("a.webp") type("image/webp"))'));
  const webpURL = src => src.replace(/\.(jpg|jpeg|png)$/i, '.webp');
  const imgValue = src => WEBP
    ? "image-set(url('" + webpURL(src) + "') type('image/webp'),url('" + src + "') type('image/jpeg'))"
    : "url('" + src + "')";
  function setShot(el, src) {
    if (!src) { el.style.removeProperty('--shot'); el.style.removeProperty('--shot-sm'); return; }
    // the full-size shot stays JPEG: it is the desktop carousel's, and those
    // files have no WebP twin
    el.style.setProperty('--shot', "url('" + src + "')");
    el.style.setProperty('--shot-sm', imgValue(smURL(src)));
  }

  // the carousel's panels and progress ticks are built from CASES, so adding a
  // project is one entry in that array and nothing else
  (function buildProjects() {
    const shot = document.getElementById('macwin-shot');
    const ind = document.getElementById('ind');
    const pin = document.getElementById('projects');
    if (!shot || !ind) return;
    CASES.forEach((c, i) => {
      const el = document.createElement('div');
      el.className = 'panel' + (c.image ? ' shot' : ' app-panel');
      el.dataset.panel = String(i);
      el.setAttribute('role', 'img');
      el.setAttribute('aria-label', c.title + (c.image ? ' interface' : ' app screen'));
      if (c.image) setShot(el, c.image);
      else el.innerHTML = appHTML(c.term);
      shot.appendChild(el);
      const t = document.createElement('div');
      t.className = 'track-track';
      t.id = 'go-' + i;
      t.innerHTML = '<div data-track="' + i + '" class="track-fill"></div>';
      ind.appendChild(t);
    });
    if (pin) pin.style.setProperty('--n', String(CASES.length));
  })();
  const NP = CASES.length;

  /* ---------- the phone's Projects: a card per project ----------
     Rewritten twice on 2026-12-09. It began as a horizontal swipe strip of
     84vw cards showing `proj-*.jpg`, a 2560px-wide desktop mockup, inside
     about 327 CSS pixels: at 0.13 scale every label in those mockups is grey
     mush, and the window chrome made it worse by promising a screenshot and
     not delivering one. The strip went too — horizontal scrolling inside a
     vertical page is the gesture people miss, and it had a "Swipe" caption
     under it, which is a layout admitting it is not obvious.

     The first replacement zoomed instead: a 4:5 crop of each mockup, centred
     on its biggest claim. It read as one clause of one sentence clipped at
     both ends, floating in white, and it is a dead end by arithmetic — 13px
     source copy needs ~0.8 scale, a 420px slice of a 2560px image, so any
     crop legible enough to read is too small to be a picture of anything.

     So the card shows the WHOLE frame instead, exact-fit: the shot box is
     aspect-ratio 16/9 and the source is exactly 16/9, so `cover` crops
     nothing. 327x184 on a phone. Unreadable as UI and that is the point —
     these five are composed well enough to stay five distinct products at
     that size, and detail is the case study's job.

     NO CSS SCROLL-SNAP, and no per-card landing either: see snapTargets()
     for why the cards stopped registering one each. */
  const deckList = document.getElementById('deck-list');
  (function buildDeck() {
    if (!deckList) return;
    const total = String(CASES.length).padStart(2, '0');
    CASES.forEach((c, i) => {
      const card = document.createElement('article');
      card.className = 'pcard';
      card.dataset.i = String(i);
      card.innerHTML =
        '<div class="pcard-face">' +
          '<div class="macwin-bar"><span class="dot dot-red"></span><span class="dot dot-yellow"></span>' +
          '<span class="dot dot-green"></span><span class="macwin-slug"></span>' +
          '<span class="pcard-n">' + String(i + 1).padStart(2, '0') + '<i>/' + total + '</i></span></div>' +
          '<div class="pcard-main">' +
            '<div class="pcard-shot" role="img"></div>' +
            '<div class="pcard-body">' +
              '<h3 class="pcard-title"></h3>' +
              '<p class="pcard-sum"></p>' +
              '<span class="pcard-cta">View case <i aria-hidden="true">&rarr;</i></span>' +
            '</div>' +
          '</div>' +
        '</div>';
      card.querySelector('.macwin-slug').textContent = c.slug;
      card.querySelector('.pcard-title').textContent = c.title;
      card.querySelector('.pcard-sum').textContent = c.summary;
      const shot = card.querySelector('.pcard-shot');
      shot.setAttribute('aria-label', c.title + ' interface');
      /* setShot writes --shot-sm (the 1024px twin, WebP where it is taken);
         the card never wants the full-size file. */
      if (c.image) setShot(shot, c.image);
      /* A real button, not a div with a click handler: this is the only way
         into a case study on a phone, so it has to be reachable by keyboard
         and announce itself to a screen reader. */
      /* A real button, and it is the FACE, not the slot: the slot is a whole
         empty screen, and a tap anywhere on it would open a case. */
      const face = card.querySelector('.pcard-face');
      face.setAttribute('role', 'button');
      face.setAttribute('tabindex', '0');
      face.setAttribute('aria-label', 'Open case study: ' + c.title);
      face.addEventListener('click', () => openCase(i));
      face.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCase(i); }
      });
      deckList.appendChild(card);
    });
  })();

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
    // dots under the card, for the swipe; touch screens only (style.css)
    const dots = window.matchMedia && window.matchMedia('(hover:none)').matches ? document.createElement('div') : null;
    if (dots) { dots.className = 'exp-dots'; win.after(dots); }
    // words wrapped individually so the new entry can rise in word by word
    let wi = 0;
    const words = t => t.split(/(\s+)/).map(w => /^\s+$/.test(w) ? w
      : '<span class="w" style="--i:' + (wi++) + '">' + w.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span>').join('');
    // keepTitle: inside a swap the title bar is being typed out a character at
    // a time, so writing the whole slug here would flash it and snap back
    function fillExp(split, keepTitle) {
      const e = EXP[state.exp];
      if (split) {
        wi = 0;
        metaEl.innerHTML = words(e.meta);
        textEl.innerHTML = words(e.text);
        noteEl.innerHTML = words(e.note);
      } else {
        metaEl.textContent = e.meta;
        textEl.textContent = e.text;
        noteEl.textContent = e.note;
        if (!keepTitle) titleEl.textContent = e.slug;
      }
      $$('.exp-term').forEach(t => {
        t.classList.toggle('active', Number(t.getAttribute('data-exp')) === state.exp);
      });
      if (dots) [...dots.children].forEach((d, i) => d.classList.toggle('on', i === state.exp));
    }
    // the title bar's file name types itself out
    let typeTimer = 0;
    function typeTitle(text) {
      clearInterval(typeTimer);
      let n = 0;
      titleEl.textContent = '';
      titleEl.classList.add('typing');
      typeTimer = setInterval(() => {
        n++;
        titleEl.textContent = text.slice(0, n);
        if (n >= text.length) { clearInterval(typeTimer); setTimeout(() => titleEl.classList.toggle('typing', false), 420); }
      }, 22);
    }
    /* The swap: the old entry lifts away (160ms), the window GLIDES to the new
       entry's height rather than jumping, and the new words rise in one after
       another. A token cancels a swap overtaken by a newer one. The old
       scale-pulse on the whole window is gone — it read as a squish. */
    let swapTok = 0;
    /* The word-by-word entrance wraps ~45 spans and animates every one of
       them. That is a desktop luxury: on a phone it lands on the same frames
       as the height glide and the title typing, so below the top tier the new
       entry simply fades in as one block. The swap itself is kept — it is the
       only interaction this section has. */
    const CAP = window.__cap || { tier: 3, HIGH: 3 };
    const perWord = CAP.tier >= CAP.HIGH;
    function renderExp(animate) {
      if (!animate || reduceMotion) { fillExp(false); return; }
      const tok = ++swapTok;
      metaBox.classList.toggle('entering', false);
      metaBox.classList.add('leaving');
      typeTitle(EXP[state.exp].slug);
      setTimeout(() => {
        if (tok !== swapTok) return;
        const h0 = metaBox.offsetHeight;
        metaBox.style.transition = 'none';
        metaBox.style.height = h0 + 'px';
        fillExp(perWord, true);
        metaBox.style.height = 'auto';
        const h1 = metaBox.offsetHeight;
        metaBox.style.height = h0 + 'px';
        void metaBox.offsetHeight;
        metaBox.style.transition = 'height .48s cubic-bezier(.22,1,.36,1)';
        metaBox.style.height = h1 + 'px';
        metaBox.classList.toggle('leaving', false);
        // without `entering` the children simply transition back out of
        // `leaving` over .16s, which is the plain fade
        if (perWord) metaBox.classList.add('entering');
        setTimeout(() => {
          if (tok !== swapTok) return;
          metaBox.style.transition = '';
          metaBox.style.height = '';
        }, 520);
      }, 160);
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
    function pick(idx) {
      if (idx === state.exp) return;
      clearTimeout(pendingTimer); pendingIdx = null;
      state.exp = idx;
      lockedUntil = performance.now() + COOLDOWN;
      renderExp(true);
    }
    /* SWIPE THE CARD (2026-12-10, user picked "highlighter + swipe"). On a
       touch screen the log window follows the thumb sideways and a swipe
       past 44px moves to the next or previous entry; the highlighter in the
       paragraph moves with it, and dots under the card say where you are.
       touch-action:pan-y (style.css) leaves vertical scrolling to the page;
       a gesture is only claimed once it is clearly more sideways than not. */
    if (dots) {
      EXP.forEach((e, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', e.slug);
        b.addEventListener('click', () => pick(i));
        dots.appendChild(b);
      });
      let x0 = 0, y0 = 0, dx = 0, mode = 0;   // mode: 0 undecided, 1 swiping, -1 scrolling
      const setDx = v => win.style.setProperty('--exp-dx', v.toFixed(1) + 'px');
      win.addEventListener('touchstart', e => {
        if (e.touches.length !== 1) { mode = -1; return; }
        x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; mode = 0;
      }, { passive: true });
      win.addEventListener('touchmove', e => {
        if (mode < 0) return;
        const mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
        if (!mode) {
          if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
          mode = Math.abs(mx) > Math.abs(my) * 1.2 ? 1 : -1;
          if (mode < 0) return;
          win.classList.add('dragging');
        }
        dx = mx;
        // past either end it gives, but grudgingly
        const atEnd = (dx > 0 && state.exp === 0) || (dx < 0 && state.exp === EXP.length - 1);
        setDx(atEnd ? dx * 0.18 : dx * 0.42);
      }, { passive: true });
      const end = () => {
        if (mode === 1) {
          win.classList.remove('dragging');
          setDx(0);
          if (dx < -44 && state.exp < EXP.length - 1) pick(state.exp + 1);
          else if (dx > 44 && state.exp > 0) pick(state.exp - 1);
        }
        mode = 0; dx = 0;
      };
      win.addEventListener('touchend', end, { passive: true });
      win.addEventListener('touchcancel', end, { passive: true });
    }
    // touch has no hover: a tap on a term selects it straight away
    wrap.addEventListener('click', e => {
      const t = e.target.closest('[data-exp]');
      if (!t) return;
      const idx = Number(t.getAttribute('data-exp'));
      if (idx === state.exp) return;
      clearTimeout(pendingTimer); pendingIdx = null;
      state.exp = idx;
      lockedUntil = performance.now() + COOLDOWN;
      renderExp(true);
    });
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

  /* PHONE IS A DIFFERENT PAGE, NOT A NARROWER ONE (2026-12-08).
     On a phone (narrow, or short-and-touch — see the matching query in
     style.css) the Projects carousel is replaced outright by a swipe deck
     (see buildDeck) — a 335vh scroll-driven pin showing a 2560px desktop
     dashboard inside a 340px window was unreadable AND the most expensive
     thing on the page. The pin's machinery (the match cut, the genie
     minimise, the panel wipes, the indicator) is skipped entirely while
     PHONE is true, so none of it costs a frame there.
     The flag is live: rotating across the breakpoint re-runs onScroll rather
     than reloading, because both DOMs are always present and CSS decides
     which one is shown. */
  const PHONE_MQ = window.matchMedia ? window.matchMedia('(max-width:640px),(max-height:560px) and (orientation:landscape) and (pointer:coarse)') : null;
  let PHONE = !!(PHONE_MQ && PHONE_MQ.matches);
  // the pinned stretch at the end of Projects in which the window minimises (see .projects-pin)
  const MINI_VH = 0.35;   // was 0.6: "a bit long" (round 13). Keep in step with .projects-pin's + 35vh
  const stageEl = document.querySelector('.projects-stage');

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
  let switching = 0;

  function applyThemeNow(next) {
    const root = document.documentElement;
    if (next === 'dark') root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
    try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* private mode */ }
    document.dispatchEvent(new CustomEvent('themechange', { detail: { theme: next } }));
  }
  /* LIGHT POOLS OUT OF THE BELL.
     The switch used to cut to black for 90ms and fade back, which read as a
     flicker however it was tuned. Now the theme change is a View Transition
     masked by a soft-edged circle centred on the cord's bell: turning the light
     ON, the lit page spreads out from the bell across the dark one; turning it
     OFF, the lit page shrinks back into the bell and the room goes dark around
     it. One continuous motion, no black frame, and the light always comes from
     the thing you pulled.

     The new page is LIVE during the transition (not a screenshot), so the
     keyboard relight and the hero repaint simply happen inside it, and the
     paintings' slow return (--adapt) plays as the light reaches them.
     Browsers without View Transitions get an instant swap plus that same
     slow return of the paintings. */
  /* THE LAMP WARMS UP AND COOLS DOWN (2026-12-10). A real lamp is not a
     switch between two colours. Turning it ON, the newly lit page arrives
     warm and settles to neutral over ~1.4s, like a filament reaching
     temperature; turning it OFF, a warm glow lingers round the bell and fades
     as the room goes dark. One fixed layer per switch, opacity-only, removed
     when its animation ends. It rides inside the View Transition's live new
     page, so it plays as the light pools out (or in). NO FLICKER, ever: both
     are single monotonic fades. See #lamp-glow in style.css. */
  function lampGlow(next) {
    const el = document.createElement('div');
    el.className = 'lamp-glow ' + (next === 'dark' ? 'after' : 'warm');
    el.setAttribute('aria-hidden', 'true');
    el.addEventListener('animationend', () => el.remove(), { once: true });
    setTimeout(() => el.remove(), 2500);   // belt and braces if the animation never runs
    document.body.appendChild(el);
  }
  /* FIREFOX DRAWS THE LIGHT ITSELF (2026-12-10). Measured in Firefox 162: it
     runs View Transitions, but ignores BOTH mask-image and clip-path on the
     ::view-transition-old/new snapshots. So the old lit page sat on top,
     unmasked, for the whole transition and then the page snapped to dark —
     "the animation doesn't come". There is no way to feature-detect that, so
     the View Transition is reserved for Chromium (navigator.userAgentData is
     Chromium-only) and every other engine gets lightPool(): a real element,
     where masks work everywhere. It is the dark room as a flat layer with a
     hole in it at the bell.
       ON:  the light theme goes on underneath at once and the hole OPENS out
            of the bell, so the lit page pours out of it.
       OFF: the hole CLOSES in on the lit page until only the bell is left,
            then the dark theme goes on under full cover and the layer fades,
            the room coming back as your eyes adjust.
     One element, one ~1s rAF writing a gradient, then it is gone. */
  const VT_MASKS = !!(navigator.userAgentData && document.startViewTransition);
  function lightPool(next, o, D, settle) {
    const ov = document.createElement('div');
    ov.className = 'light-pool';
    ov.setAttribute('aria-hidden', 'true');
    const hole = (r) => {
      const g = 'radial-gradient(circle at ' + o.x.toFixed(1) + 'px ' + o.y.toFixed(1) + 'px,transparent ' + (r * 0.62).toFixed(1) +
        'px,rgba(0,0,0,.45) ' + (r * 0.8).toFixed(1) + 'px,#000 ' + r.toFixed(1) + 'px)';
      ov.style.webkitMaskImage = g; ov.style.maskImage = g;
    };
    const run = (from, to, ms, ease, done) => {
      const t0 = performance.now();
      (function f(now) {
        const k = Math.min(1, (now - t0) / ms);
        hole(from + (to - from) * ease(k));
        if (k < 1) requestAnimationFrame(f); else done();
      })(t0);
    };
    if (next === 'light') {
      hole(0); document.body.appendChild(ov);
      applyThemeNow('light'); settle(); lampGlow('light');
      run(0, D, 1050, (k) => 1 - Math.pow(1 - k, 3), () => ov.remove());
    } else {
      hole(D); document.body.appendChild(ov);
      run(D, 0, 800, (k) => k * k * (3 - 2 * k), () => {
        applyThemeNow('dark'); settle(); lampGlow('dark');
        ov.style.transition = 'opacity .55s ease';
        requestAnimationFrame(() => { ov.style.opacity = '0'; });
        setTimeout(() => ov.remove(), 700);
      });
    }
  }
  function setTheme(next, animate) {
    if (!animate || reduceMotion) { applyThemeNow(next); return; }
    const root = document.documentElement;
    const settle = () => {
      root.classList.add('theme-settling');
      clearTimeout(switching);
      switching = setTimeout(() => root.classList.remove('theme-settling'), 1300);
    };
    const vw = window.innerWidth, vh = window.innerHeight;
    // the light pools out of the cord's bell (or the Daybreak knob, if it is ever back)
    const o = (window.__toggle && window.__toggle.origin()) || (window.__cord && window.__cord.bell()) || { x: 48, y: 48 };
    const R = Math.hypot(Math.max(o.x, vw - o.x), Math.max(o.y, vh - o.y)) + 160;
    root.style.setProperty('--vt-x', o.x.toFixed(1) + 'px');
    root.style.setProperty('--vt-y', o.y.toFixed(1) + 'px');
    root.style.setProperty('--vt-r', Math.round(R) + 'px');
    // the disc's solid core is 62% of its radius, so it must reach R / .62 to
    // light the far corner
    const D = Math.round(R / 0.62);
    if (!VT_MASKS) { lightPool(next, o, D, settle); return; }
    // Chromium: the mask is one fixed soft disc and the keyframes move plain
    // mask-size / mask-position lengths, written per pull in literal px
    const big = (D * 2) + 'px ' + (D * 2) + 'px';
    const at0 = o.x.toFixed(1) + 'px ' + o.y.toFixed(1) + 'px', atD = (o.x - D).toFixed(1) + 'px ' + (o.y - D).toFixed(1) + 'px';
    let dyn = document.getElementById('vt-dyn');
    if (!dyn) { dyn = document.createElement('style'); dyn.id = 'vt-dyn'; document.head.appendChild(dyn); }
    const kf = (a, b) => '{from{-webkit-mask-size:' + a[0] + ';mask-size:' + a[0] + ';-webkit-mask-position:' + a[1] + ';mask-position:' + a[1] +
      '}to{-webkit-mask-size:' + b[0] + ';mask-size:' + b[0] + ';-webkit-mask-position:' + b[1] + ';mask-position:' + b[1] + '}}';
    dyn.textContent = '@keyframes vtGrow' + kf(['0px 0px', at0], [big, atD]) + '@keyframes vtShrink' + kf([big, atD], ['0px 0px', at0]);
    root.dataset.vt = next === 'dark' ? 'off' : 'on';
    const t = document.startViewTransition(() => { applyThemeNow(next); settle(); lampGlow(next); });
    // a second pull mid-transition skips the first: expected, not an error
    t.ready.catch(() => {});
    t.finished.catch(() => {}).finally(() => { delete root.dataset.vt; });
  }
  function currentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }
  // restoring a remembered choice is not a switch being thrown — no transition
  try { if (localStorage.getItem(THEME_KEY) === 'dark') applyThemeNow('dark'); } catch (e) {}
  // The theme handle: the Daybreak toggle (theme-toggle.js) drives it, and it
  // stays usable from the console.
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
  /* NAV CLICKS JUMP (2026-12-06, "very laggy"). A smooth scroll from the hero
     to Contact runs every scroll-driven effect on the page on the way: the ink,
     the match cut, the carousel, the dispersal, the keyboard. The nav now
     lands instantly, quietly: the sections it passes are never drawn and
     the one it lands on is already in place. */
  function jumpTo(top) {
    quiet(450);
    window.scrollTo({ top, behavior: 'instant' });
  }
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
      el.classList.toggle('on', n === i);
      el.style.clipPath = n < i ? 'inset(0 100% 0 0)' : n > i ? 'inset(0 0 0 100%)' : 'inset(0)';
    });
    activeSlugEl.textContent = CASES[i].slug;
    if (lastActive !== i) {
      lastActive = i;
      activeTitleEl.style.transition = 'none';
      activeTitleEl.style.opacity = '0';
      activeTitleEl.style.clipPath = 'inset(-24px -24px -24px 100%)';   // the -24px leaves room for the halo
      activeTitleEl.style.transform = 'translateY(6px)';
      activeTitleEl.textContent = CASES[i].title;
      requestAnimationFrame(() => {
        activeTitleEl.style.transition = 'opacity .45s ' + EASE + ',clip-path .6s ' + EASE + ',transform .5s ' + EASE;
        activeTitleEl.style.opacity = '1';
        activeTitleEl.style.clipPath = 'inset(-24px)';
        activeTitleEl.style.transform = 'none';
      });
    }
  }

  function updateTracks(p) {
    const i = state.active;
    tracks.forEach((el, n) => {
      const f = n < i ? 1 : n > i ? 0 : Math.min(1, Math.max(0, p * NP - i));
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
    /* the soft shadow on the painting belongs to the window: it was always
       there, so it sat waiting in place while the window was still flying in
       from Experience. `landed` brings it in as the window settles. */
    const hinge = macwin.closest('.macwin-hinge');
    if (hinge) hinge.classList.toggle('landed', shown);
  }

  function goProject(i) {
    const vh = window.innerHeight || 1;
    const top = projEl.getBoundingClientRect().top + (window.scrollY || 0);
    const span = projEl.offsetHeight - vh - vh * MINI_VH;
    smoothTo(top + span * ((i + 0.5) / NP));
  }

  // ---------- case overlay ----------
  /* A case is one page, read top to bottom: what it is (title, a one-line
     summary, three numbers), what it looks like (the same window you clicked,
     now large, over a faint crop of the Grainstacks), then problem / approach /
     result side by side, and the next project's window peeking in at the foot.
     Opening MORPHS the clicked window into the page's window (a view transition
     sharing one name), and closing morphs it back. */
  const overlay = $('#case-overlay');
  const caseWin = $('#case-win');
  const caseHeroEl = $('#case-hero');
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  function paintShot(el, c) {
    // keep the hover pill (hoverPill) across repaints
    const pill = el.querySelector(':scope > .hover-pill');
    if (c.image) {
      el.classList.add('shot');
      el.innerHTML = '';
      setShot(el, c.image);
    } else {
      el.classList.toggle('shot', false);
      setShot(el, null);
      el.innerHTML = appHTML(c.term);
    }
    if (pill) el.appendChild(pill);
  }
  function renderCase() {
    const i = Math.max(0, state.caseIndex);
    const c = CASES[i], n = CASES[(i + 1) % CASES.length];
    $('#case-title').textContent = c.title;
    // decluttered (2026-12-06): the line above the title is gone; its date
    // sits on the stats rule, and its headline only repeated the stats
    $('#case-date').textContent = c.date;
    $('#case-summary').textContent = c.summary || '';
    $('#case-stats').innerHTML = (c.stats || []).map(([v, l]) =>
      '<div class="case-stat"><dt>' + esc(v) + '</dt><dd>' + esc(l) + '</dd></div>').join('');
    $('#case-slug').textContent = c.slug;
    paintShot(caseHeroEl, c);
    caseHeroEl.setAttribute('aria-label', c.title + ' interface');
    $('#case-problem').textContent = c.problem;
    $('#case-approach').textContent = c.approach;
    $('#case-result').textContent = c.result;
    $('#case-stack').innerHTML = c.stack.split(/,\s*/).map(t => '<li>' + esc(t) + '</li>').join('');
    const gh = $('#case-gh');
    if (c.repo) {
      gh.hidden = false; gh.href = c.repo; gh.removeAttribute('aria-disabled');
      gh.classList.toggle('case-gh-disabled', false);
      gh.innerHTML = 'View on GitHub <span aria-hidden="true">&#8599;</span>';
    } else if (c.repoNote) {
      gh.hidden = false; gh.removeAttribute('href'); gh.setAttribute('aria-disabled', 'true');
      gh.classList.add('case-gh-disabled');
      gh.textContent = c.repoNote;
    } else gh.hidden = true;
    /* NO LOOP (2026-12-06). The last project used to peek at the first one.
       It now ends: the peek gives way to "Back to projects", and the top bar
       drops Next on the last page and Previous on the first. */
    const last = i === CASES.length - 1;
    $('#case-next').hidden = last;
    $('#case-end').hidden = !last;
    $('#case-prev').hidden = i === 0;
    $('#case-next-top').hidden = last;
    $('#case-next').setAttribute('aria-label', 'Next project: ' + n.title);
    $('#case-next-slug').textContent = n.slug;
    if (!last) paintShot($('#case-next-shot'), n);
  }

  // the shared-element morph; plain swap where view transitions are missing
  const root = document.documentElement;
  function morph(update, from, to) {
    if (!document.startViewTransition || reduceMotion) { update(); return; }
    root.dataset.vt = 'case';
    if (from) from.style.viewTransitionName = 'case-win';
    const t = document.startViewTransition(() => {
      if (from) from.style.viewTransitionName = '';
      update();
      if (to) to.style.viewTransitionName = 'case-win';
    });
    // a quick second click skips the first transition: that is fine, not an error
    t.ready.catch(() => {});
    t.finished.catch(() => {}).finally(() => {
      if (to) to.style.viewTransitionName = '';
      if (from) from.style.viewTransitionName = '';
      if (root.dataset.vt === 'case') delete root.dataset.vt;
    });
  }

  function showCase(i) {
    if (state.caseIndex < 0) state.savedY = window.scrollY || 0;
    document.body.style.overflow = 'hidden';
    state.caseIndex = i;
    renderCase();
    overlay.hidden = false;
    overlay.scrollTop = 0;
    overlay.querySelector('.case-topbar').style.setProperty('--top-fade', '1');
    overlay.classList.toggle('in', false);
    void overlay.offsetHeight;
    overlay.classList.add('in');
  }
  function openCase(i) {
    // from the Projects window: it grows into the page
    const from = state.caseIndex < 0 ? $('#macwin') : null;
    morph(() => showCase(i), from, caseWin);
    setTimeout(() => $('#case-close').focus({ preventScroll: true }), 60);
  }
  function closeCase() {
    if (state.caseIndex < 0) return;
    const back = state.caseIndex === state.active;
    morph(() => {
      document.body.style.overflow = '';
      state.caseIndex = -1;
      overlay.hidden = true;
      window.scrollTo(0, state.savedY || 0);
    }, back ? caseWin : null, back ? $('#macwin') : null);
  }

  $('#case-close').addEventListener('click', closeCase);
  $('#case-dot-close').addEventListener('click', closeCase);
  const stepCase = d => {
    const to = Math.max(0, state.caseIndex) + d;
    if (to < 0 || to >= CASES.length) return;
    morph(() => showCase(to), null, null);
  };
  $('#case-back').addEventListener('click', closeCase);
  $('#case-prev').addEventListener('click', () => stepCase(-1));
  $('#case-next-top').addEventListener('click', () => stepCase(1));
  document.addEventListener('keydown', e => {
    if (state.caseIndex < 0) return;
    if (e.key === 'Escape') closeCase();
    else if (e.key === 'ArrowRight') stepCase(1);
    else if (e.key === 'ArrowLeft') stepCase(-1);
  });
  // the words at the top fade as you read down, like the home nav
  const caseTop = overlay.querySelector('.case-topbar');
  overlay.addEventListener('scroll', () => {
    const f = 1 - Math.min(1, Math.max(0, (overlay.scrollTop - 40) / 160));
    caseTop.style.setProperty('--top-fade', f.toFixed(3));
    caseTop.style.pointerEvents = f < 0.05 ? 'none' : '';
  }, { passive: true });
  $('#case-next').addEventListener('click', () => {
    const nextIdx = Math.min(CASES.length - 1, Math.max(0, state.caseIndex) + 1);
    // the peeking window rises into place as the new page's window
    morph(() => showCase(nextIdx), $('#case-next .case-win-sm'), caseWin);
  });
  $('#macwin-shot').addEventListener('click', () => openCase(state.active));
  // hover: a pill follows the cursor and says what a click does. It is moved by
  // transform only; offsetX/Y are in the host's own (pre-transform) space, which
  // is exactly the space the pill is positioned in, even while #macwin is scaled.
  /* round 12: the pill is FIXED to the viewport and placed at the pointer's
     own clientX/Y. It used to live inside the window and be positioned from
     the window's rect, but that window is always moving (the hover lift, the
     carousel's scroll transform), so the rect read at the last pointermove
     went stale and the pill drifted away from the cursor. */
  function hoverPill(host, text) {
    if (!matchMedia('(hover: hover)').matches) return;
    const pill = document.createElement('span');
    pill.className = 'hover-pill';
    pill.setAttribute('aria-hidden', 'true');
    pill.innerHTML = text + ' <i>&rarr;</i>';
    document.body.appendChild(pill);
    let x = 0, y = 0, raf = 0;
    const place = () => { raf = 0; pill.style.transform = 'translate3d(' + (x + 14) + 'px,' + (y + 16) + 'px,0)'; };
    const at = e => { x = e.clientX; y = e.clientY; };
    const hide = () => { pill.classList.remove('on'); host.classList.remove('hovering'); };
    host.addEventListener('pointerenter', e => { at(e); place(); pill.classList.add('on'); host.classList.add('hovering'); });
    host.addEventListener('pointermove', e => { at(e); if (!raf) raf = requestAnimationFrame(place); });
    host.addEventListener('pointerleave', hide);
    // a click opens something on top: the pill must not be left behind
    host.addEventListener('click', hide);
    // a scroll can carry the window out from under a pointer that never moves
    window.addEventListener('scroll', () => { if (pill.classList.contains('on') && !host.matches(':hover')) hide(); }, { passive: true });
  }
  hoverPill($('#macwin-shot'), 'View');
  // the case screenshot is just a picture now: no pill, no full-size view
  $('#dot-open').addEventListener('click', () => openCase(state.active));
  $('#dot-prev').addEventListener('click', () => goProject((state.active + NP - 1) % NP));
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
      // #experience is sticky over its runway: its arrival point is the END of
      // the runway (one spacer down), not where it is drawn while pinned
      const run = id === 'experience' && t.parentElement.classList.contains('exp-runway') ? t.parentElement : null;
      jumpTo(id === 'top' ? 0
        : run ? run.getBoundingClientRect().top + (window.scrollY || 0) + run.offsetHeight - t.offsetHeight
        : t.getBoundingClientRect().top + (window.scrollY || 0));
    });
  });
  document.querySelectorAll('a[href="#contact"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      jumpTo(document.body.scrollHeight);
    });
  });

  for (let i = 0; i < NP; i++) $('#go-' + i).addEventListener('click', () => goProject(i));


  // ---------- tech keyboard hover ----------
  const keyLabelEl = $('#key-label');
  const keyNoteEl = $('#key-note');
  /* SOUND HINT (2026-12-06). After any page load the browser holds audio
     until the first click, tap or key press, so hovering the board is silent
     until then. Until sound is live the caption says so; the board's sound
     module fires `kbsound` whenever its state changes, and the caption goes
     back to "Press a key" the moment it is. Skipped where there is no Web
     Audio at all, or it would ask forever. */
  const hasAudio = !!(window.AudioContext || window.webkitAudioContext);
  const touchOnly = !!(window.matchMedia && matchMedia('(hover: none)').matches);
  const idleLabel = () => (hasAudio && window.__kbSound && !window.__kbSound.live)
    ? (touchOnly ? 'Tap a key to hear it' : 'Click a key to hear it')
    : 'Press a key';
  window.addEventListener('kbsound', () => { if (!state.tech) renderTech(); });
  function renderTech() {
    keyLabelEl.textContent = state.tech || idleLabel();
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
  const progressEl = $('#progress');
  const heroInner = $('#hero-inner');
  const heroFixed = $('.hero-fixed');
  const exitEls = $$('.sec-exit');
  // each plate names the section that drives it
  const expEl = $('#experience');
  let shotsOn = false;
  const artPlates = $$('.art-plate').map(el => ({ el, host: $('#' + el.dataset.artFor) })).filter(a => a.host);
  /* ---------- the paintings get labels ----------
     A small museum placard for whichever painting is up, so the backdrops read
     as hung on purpose rather than as decoration. It follows its plate's own
     bloom, so the label and the painting arrive and leave together. */
  const PLACARDS = {
    experience: ['Claude Monet', 'The Magpie', '1868\u201369'],
    projects: ['Claude Monet', 'Snow at Argenteuil', '1875'],
    stack: ['J. M. W. Turner', 'Norham Castle, Sunrise', 'c. 1845']
  };
  const makePlacard = (info, cls) => {
    const d = document.createElement('div');
    d.className = 'placard' + (cls ? ' ' + cls : '');
    d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<span class="pl-artist">' + info[0] + '</span><span class="pl-title"><em>' + info[1] + '</em>, ' + info[2] + '</span>';
    return d;
  };
  const placards = artPlates.map(({ el }) => {
    const info = PLACARDS[el.dataset.artFor];
    if (!info) return null;
    const d = makePlacard(info);
    el.parentNode.insertBefore(d, el.nextSibling);
    return d;
  });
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
    setShot(el.querySelector('.matchcut-to'), CASES[0].image);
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
  const contactLabel = $('.contact-label');
  const contactLinkEls = $$('.contact-link');
  const contactFoot = contactEl && contactEl.querySelector('.footer-row');
  const contactPlacard = (() => {
    const scene = contactEl && contactEl.querySelector('.contact-scene');
    if (!scene) return null;
    const d = makePlacard(['Claude Monet', 'Impression, Sunrise', '1872'], 'placard-contact');
    scene.appendChild(d);
    return d;
  })();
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
  /* EVERY BUTTON AND LINK IS MAGNETIC (2026-12-06; it was the hero nav's
     alone). Same feel as before: inside a radius the element drifts a
     fraction of the way toward the cursor, and the spring-back is a CSS
     transition, not a loop. Differences, all forced by "everywhere":
     - it writes the `translate` PROPERTY, not `transform`. Most of these
       elements already own their transform (the contact links' scroll
       entrance, the nav's entrance, hover nudges), and `translate` composes
       with it instead of overwriting it.
     - rects can no longer be cached for life: these elements scroll. They are
       marked dirty on scroll/resize and re-measured at most once per frame, on
       the next pointermove, all reads before any write. The element's own
       current pull is subtracted from its rect so the magnet never chases
       itself.
     - the radius grows with the element, and wide targets pull less, so a
       two-line contact link moves as calmly as a single nav word. */
  const MAG_SEL = '#nav .nav-links a, .case-links button, .case-gh, .contact-link, .case-next-cta, .case-back';
  const fine = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  const MAG_R = 82;    // base radius of influence, px
  const MAG_P = 0.32;  // fraction of the offset a small target travels
  const magEls = $$(MAG_SEL);
  let magRects = null;
  let magRaf = 0, magX = -1e4, magY = -1e4, magOn = false;

  function measureMag() {
    magRects = magEls.map(el => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      const t = (getComputedStyle(el).translate || '').split(' ');
      const ox = parseFloat(t[0]) || 0, oy = parseFloat(t[1]) || 0;
      const big = Math.max(r.width, r.height);
      return { cx: r.left + r.width / 2 - ox, cy: r.top + r.height / 2 - oy,
        R: Math.max(MAG_R, big * 0.5 + 36), P: r.width > 140 ? 0.18 : MAG_P };
    });
  }
  function magnetise() {
    magRaf = 0;
    if (!magRects) measureMag();
    const inCase = state.caseIndex >= 0;
    for (let i = 0; i < magEls.length; i++) {
      const el = magEls[i], r = magRects[i];
      const live = magOn && r && (!inCase || overlay.contains(el));
      const dx = r ? magX - r.cx : 0, dy = r ? magY - r.cy : 0;
      const d = Math.hypot(dx, dy);
      if (live && d < r.R) {
        const k = (1 - d / r.R) * r.P;
        el.style.translate = (dx * k).toFixed(2) + 'px ' + (dy * k).toFixed(2) + 'px';
      } else if (el.style.translate) {
        el.style.translate = '';
      }
    }
  }
  if (fine && !reduceMotion && magEls.length) {
    // the spring-back is each element's `translate` transition, in style.css
    const dirty = () => { magRects = null; };
    window.addEventListener('scroll', dirty, { passive: true });
    window.addEventListener('resize', dirty, { passive: true });
    overlay.addEventListener('scroll', dirty, { passive: true });
    document.addEventListener('animationend', dirty);
    window.addEventListener('pointermove', (e) => {
      magOn = true;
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
    // PHONE: the pin is replaced by the swipe deck, so none of the carousel's
    // geometry (the match cut, the genie minimise, the panel wipes) is read
    // or written there at all.
    const projRect = (projEl && panels.length && !PHONE) ? projEl.getBoundingClientRect() : null;
    // the deck's two reads, here with every other read in the handler
    const deckKids = (PHONE && deckList) ? deckList.children : null;
    const deckH = (deckKids && deckKids.length) ? deckKids[0].offsetHeight : 0;
    const deckTop0 = deckH ? deckList.getBoundingClientRect().top : 0;
    const contactRect = contactEl ? contactEl.getBoundingClientRect() : null;
    const stackRect = (kbEl && stackEl && !reduceMotion) ? stackEl.getBoundingClientRect() : null;
    const exitRects = exitEls.map(el => el.getBoundingClientRect());
    // the window's layout size (transform-free), for the minimise (genie())
    const vw = window.innerWidth;
    const GX = vh * MINI_VH;
    const miniRaw = projRect ? (-projRect.top - (projRect.height - vh - GX)) / GX : -1;
    const macSize = (!reduceMotion && miniRaw > -0.2 && projRect.bottom > -vh)
      ? [macwin.offsetWidth, macwin.offsetHeight] : null;
    const stageRect = macSize ? stageEl.getBoundingClientRect() : null;
    const plateRects = artPlates.map(({ host }) => host.getBoundingClientRect());
    // #experience is sticky over its runway, so while it is pinned its rect
    // says "top 0". Everything driven off it wants where it WOULD be: the old
    // unpinned position, vh - y, which is also exactly where it is from y = vh
    const expI = artPlates.findIndex(a => a.host === expEl);
    if (expI >= 0 && y < vh) {
      const r = plateRects[expI];
      plateRects[expI] = { top: vh - y, bottom: vh - y + r.height, height: r.height };
    }
    // match-cut geometry. cutT is derived from projRect, which is already read
    // above; the two extra rects are only taken while the handoff is actually
    // running, and the "from" rect only on the frame the band opens.
    const cutSpan = vh * CUT_BAND;
    const cutT = (matchcut && projRect && !PHONE)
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
    if (matchcut && !PHONE && !expWinDoc && expWinEl.offsetWidth > 2) {
      const o = offsetWithin(expWinEl, null);
      // offsetTop of a sticky element includes its CURRENT pin shift; the
      // ghost wants the resting one, at the end of the runway
      const run = expEl.parentElement;
      const pin = run && run.classList.contains('exp-runway') ? run.offsetHeight - expEl.offsetHeight - expEl.offsetTop : 0;
      expWinDoc = { top: o.top + pin, left: o.left, width: expWinEl.offsetWidth, height: expWinEl.offsetHeight };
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

    if (deckH) updateDeck(deckTop0, deckH);

    if (heroInner) {
      // .sheet is opaque white and has fully covered the hero by 1vh, so past
      // that point every pixel of hero work is thrown away. Taking it out of
      // the compositor entirely (rather than leaving a 100vh layer holding a
      // WebGL canvas parked behind the page) is the single biggest win on the
      // hero -> Experience scroll, which is exactly where the jank was.
      const covered = y >= vh;
      const inkWin = !!(window.__brush && window.__brush.windowed);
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
        // with the ink window (ink-reveal.js) the name BREAKS into the ink
        // (hero-bulge.js erodes it), so it is not faded here. Without it the
        // old cross-fade: gone by half a viewport
        const g = inkWin ? 0 : Math.min(1, Math.max(0, (y / vh - 0.08) / 0.32));
        heroInner.style.opacity = String((1 - eased * 0.55) * (1 - g * g * (3 - 2 * g)));
      }
    }

    // Experience fades in where it stands while the ink clears: the copy from
    // half a viewport, its window a beat later. Dormant (click-through to the
    // hero) until it is really there
    // With the ink window it is simply THERE, fully drawn under the hero's
    // paper, and the ink uncovers it; it takes clicks once the ink is nearly done
    if (expEl) {
      const sm = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
      if (window.__brush && window.__brush.windowed) {
        expEl.style.setProperty('--exp-o', '1');
        expEl.style.setProperty('--exp-w', '1');
        expEl.classList.toggle('dormant', y < vh * 0.85);
      } else {
        const eo = sm((y / vh - 0.4) / 0.3);
        expEl.style.setProperty('--exp-o', eo.toFixed(3));
        expEl.style.setProperty('--exp-w', sm((y / vh - 0.5) / 0.28).toFixed(3));
        expEl.classList.toggle('dormant', eo < 0.05);
      }
    }

    progressEl.style.transform = 'scaleX(' + (docH > 0 ? Math.min(1, Math.max(0, y / docH)) : 0).toFixed(4) + ')';

    if (projRect) {
      const r = projRect;
      const span = r.height - vh - GX;
      const p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
      bumpIndicator();
      // the minimise: 0..1 while pinned, then the dock sinks away as the
      // section scrolls off (miniRaw past 1)
      if (macSize) genie(miniRaw, stageRect, macSize[0], macSize[1], vw, vh);
      else if (miniRaw <= -0.2) genie(-1, null, 1, 1, vw, vh);   // jumped away mid-minimise: restore
      let i = Math.min(NP - 1, Math.max(0, Math.floor(p * NP)));
      updateTracks(p);
      const cur = state.active;
      if (i !== cur && Math.abs(i - cur) === 1) {
        const edge = i > cur ? i / NP : (i + 1) / NP;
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
    // .gone hides the theme toggle once faded, so an invisible switch cannot be clicked
    navEl.classList.toggle('gone', navFade < 0.05);
    /* No `bare` and no `tucked` any more. There is no bar to un-glass, and the
       pull chain no longer takes its visibility from the nav — it rises out of
       frame on its own (--cord-lift below, and #cord in the CSS). */
    if (window.__cord) {
      const lift = Math.min(1, Math.max(0, (y / vh - 0.10) / 0.55));
      window.__cord.setLift(lift * lift * (3 - 2 * lift));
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
      const stackExit = PHONE && el.id === 'stack';
      const at = stackExit ? 0.1 : parseFloat(el.dataset.exitAt || '0.38');
      const span = stackExit ? 0.7 : 0.45;
      const t = Math.min(1, Math.max(0, (vh * at - centre) / (vh * span)));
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
    const brushOn = !!(window.__brush && window.__brush.windowed && artPlates[0]);
    const raw = plateRects.map((r, i) => {
      const rising = Math.max(0, Math.min(1, (vh - r.top) / ramp));
      const falling = Math.max(0, Math.min(1, r.bottom / ramp));
      // The Experience painting is BRUSHED in rather than faded in: the strokes
      // carry its arrival (see brush-reveal.js), so the plate itself sits at full
      // strength as soon as there is anything to paint, and only its departure
      // is an opacity fade.
      if (i === 0 && brushOn) {
        // round 15: the ink takes the whole runway (1vh; it was 0.7) and
        // glides after the scroll (ink-reveal.js), so the reveal is slower and
        // pours. The plate is at rest strength under the hero's paper already
        // (from y itself: `rising` saturates at 0.9vh and would park it at .9)
        window.__brush.set(Math.min(1, y / vh));
        const t = rising > 0.001 ? falling : 0;
        return (t * t * (3 - 2 * t)) * Math.max(0, 1 - contactRaw / (PHONE ? 0.72 : 0.3));
      }
      const t = Math.min(rising, falling);
      // smoothstep, so it eases at both ends instead of arriving linearly
      return (t * t * (3 - 2 * t)) * Math.max(0, 1 - contactRaw / (PHONE ? 0.72 : 0.3));
    });
    // Neighbouring sections overlap, so without this two paintings sit on the
    // page at 55% each and the composite reads as mud. Normalising keeps the
    // total ink at or below one painting's worth — a true cross-fade.
    const total = raw.reduce((a, b) => a + b, 0);
    const scale = total > 1 ? 1 / total : 1;
    // fetch a painting once its section is within ~1.5 screens (see the
    // LOADING note in style.css). One-way, so a painting is never dropped
    if (!shotsOn && y > vh * 0.15) { shotsOn = true; document.documentElement.classList.add('shots-on'); }
    if (contactArt && !contactArt.classList.contains('near') && contactRect && contactRect.top < vh * 2.5) contactArt.classList.add('near');
    artPlates.forEach(({ el }, i) => {
      if (!el.classList.contains('near') && plateRects[i].top < vh * 1.5) el.classList.add('near');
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
      if (placards[i]) {
        // a hard-ish threshold: plates are normalised to sum <= 1, so two labels
        // can never both be past .55 — they hand over instead of overprinting
        const q = Math.min(1, Math.max(0, (p - 0.55) / 0.3));
        placards[i].style.setProperty('--p', (q * q * (3 - 2 * q)).toFixed(3));
      }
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
    if (matchcut && !PHONE) {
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
      const pArt = map(raw, 0, PHONE ? 0.72 : 0.4);
      contactArt.style.setProperty('--p', pArt);
      // --f drives the cross-fade between the two constant-filter layers, so it
      // is smooth: focus still resolves a little ahead of the fade, and the
      // image is fully resolved by the time it reaches full opacity.
      contactArt.style.setProperty('--f', map(raw, 0.03, PHONE ? 0.76 : 0.45).toFixed(3));
      // --ps is the one value here that still has to be rationed. The scale
      // lives on .contact-art, which is the PARENT of a 24px-blurred layer, and
      // scaling a composited subtree can force it to re-rasterise at the new
      // size. Twenty steps for the whole dissolve.
      contactArt.style.setProperty('--ps', (Math.round(pArt * 20) / 20).toFixed(2));
      // the scene sits over Stack the whole time it is invisible, so it must
      // not swallow the keyboard's hover until it is actually readable
      if (contactScene) contactScene.classList.toggle('live', raw > 0.35);
      contactArt.classList.toggle('alive', raw > 0.001);
      document.documentElement.classList.toggle('at-end', raw > 0.5);
      // promoted only while the dissolve is live — see .contact-art.warm
      contactArt.classList.toggle('warm', raw > 0.001 && raw < 0.999);
      if (contactTitle) {
        const pt = map(raw, 0.08, 0.42);
        contactTitle.style.setProperty('--p', pt);
        if (contactLabel) contactLabel.style.setProperty('--p', pt);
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
      if (contactPlacard) contactPlacard.style.setProperty('--p', map(raw, 0.3, 0.6));
    }
  }

  /* ---------- the minimise (Projects exit) ----------
     raw: 0 = window at rest, 1 = fully in the dock, past 1 the dock sinks away.
     The window's TOP holds while its BOTTOM runs to the dock first, so it
     stretches; a perspective tilt about the bottom edge pinches the lower edge
     in (the genie's funnel); then the top follows and it shrinks into the icon.
     Every value is a function of raw, so it scrubs and reverses exactly. */
  const hingeEl = $('.projects-stage .macwin-hinge');
  const dockEl = $('#dock');
  const dockApp = $('#dock-app');
  const ICON_W = 58, ICON_H = 40, ICON_B = 14 + 8 + 9;   // dock bottom + shelf pad + dot
  const ssm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let genieOn = false, lastRaw = -1;
  if (dockApp) {
    const last = CASES[CASES.length - 1];
    if (last.image) setShot(dockApp, last.image);
    // back to the last project, window whole again
    dockApp.addEventListener('click', () => goProject(NP - 1));
  }
  function genie(raw, r, mw, mh, vw, vh) {
    // nothing to write while the window is simply sitting in the carousel
    if (raw <= 0 && lastRaw <= 0) return;
    lastRaw = raw;
    // the stretch is 0.6vh of scroll; the dock then sinks over the next ~0.35vh
    const m = ssm(0, 1, Math.min(1, Math.max(0, raw)));
    const out = ssm(1.0, 1.0 + 0.25 / MINI_VH, raw);
    stageEl.style.setProperty('--mini', m.toFixed(3));
    dockEl.style.setProperty('--in', (ssm(0, 0.2, raw) * (1 - out)).toFixed(3));
    dockEl.style.setProperty('--got', ssm(0.86, 1, m).toFixed(3));
    dockEl.classList.toggle('on', raw > 0 && out < 1);
    if (m <= 0 || !r) {
      if (genieOn) { hingeEl.style.transform = ''; hingeEl.style.opacity = ''; hingeEl.classList.toggle('genie', false); genieOn = false; }
      return;
    }
    if (!genieOn) { hingeEl.classList.add('genie'); genieOn = true; }
    const top0 = r.top, bot0 = r.top + mh, cx = r.left + r.width / 2;
    const iconBot = vh - ICON_B, iconTop = iconBot - ICON_H;
    const bot = bot0 + (iconBot - bot0) * ssm(0, 0.6, m);
    const top = top0 + (iconTop - top0) * ssm(0.05, 0.95, m);
    const sy = Math.max(0.001, (bot - top) / mh);
    const sx = 1 + (ICON_W / mw - 1) * ssm(0.02, 0.88, m);
    const tx = (vw / 2 - cx) * ssm(0, 0.6, m);
    // the funnel: a tilt about the bottom edge, with the camera distance tied to
    // the STRETCHED height so the top can never come near the camera (at a fixed
    // distance a tall stretched window tilted past it and ballooned)
    const tilt = 9 * Math.sin(Math.PI * Math.min(1, m * 1.1));
    const persp = Math.max(400, mh * sy * 2.6);
    hingeEl.style.transform = 'translate3d(' + tx.toFixed(1) + 'px,' + (bot - bot0).toFixed(1) + 'px,0) perspective(' + Math.round(persp) + 'px) rotateX(' + (-tilt).toFixed(2) + 'deg) scale(' + sx.toFixed(4) + ',' + sy.toFixed(4) + ')';
    hingeEl.style.opacity = (1 - ssm(0.88, 1, m)).toFixed(3);
  }

  window.addEventListener('scroll', onScrollThrottled, { passive: true });
  // a resize invalidates the FLIP "first" rect: it was measured against the old
  // layout and would otherwise make the ghost start from the wrong place
  window.addEventListener('resize', () => { expWinDoc = null; dropSnaps(); onScroll(); }, { passive: true });
  /* Crossing the phone breakpoint (a rotation, or a desktop window being
     dragged narrow) swaps which Projects exists. Both DOMs are always there
     and CSS decides, so there is nothing to rebuild — but the carousel leaves
     inline styles behind on its way out, and onScroll stops writing them the
     moment PHONE flips, so they are cleared here. */
  if (PHONE_MQ) {
    const onBreak = () => {
      PHONE = PHONE_MQ.matches;
      dropSnaps();
      expWinDoc = null;
      if (PHONE) {
        if (matchcut) { matchcut.classList.remove('live'); matchcut.style.opacity = '0'; }
        expWinEl.classList.remove('handoff');
        expWinEl.style.opacity = '';
        expCurtains.forEach(el => el.classList.remove('handoff'));
        if (macwin) macwin.style.transform = '';
        genie(-1, null, 1, 1, window.innerWidth, window.innerHeight);
      }
      onScroll();
    };
    if (PHONE_MQ.addEventListener) PHONE_MQ.addEventListener('change', onBreak);
    else if (PHONE_MQ.addListener) PHONE_MQ.addListener(onBreak);
  }
  // ...and so does anything that changes the window's own box. Hovering an
  // .exp-term swaps the text inside .exp-meta-box, which can change its height:
  // the cache is a LAYOUT measurement now, so it has to be dropped whenever the
  // layout it measured actually moves, not just on resize.
  if (expWinEl && window.ResizeObserver) {
    new ResizeObserver(() => { expWinDoc = null; }).observe(expWinEl);
  }

  /* ---------- where a flick lands ----------
     (2026-12-08) The page used to be 8.25 viewports of mostly scroll-driven
     runway, and one hard trackpad flick delivers 1500-3000px — more than a
     whole section — so a single gesture could carry you from Experience past
     all five projects into Stack with nothing actually seen on the way. Two
     changes answer it: the runways are shorter now (style.css: 40vh per
     project instead of 58, a 60vh contact dissolve instead of 100, a 70vh
     Experience dwell instead of 100 — ~6.6 screens instead of 8.25), and the
     hero -> Experience settle below is now GENERAL on desktop. On mobile,
     only that boundary settles: snapping every section landing pulled the
     page back under a finger after short scrolls.

     This is still native scroll from end to end. It moves the page exactly
     once, after the gesture is over, and never owns a frame of it — see the
     note in smoothTo() for why a JS scroll library is not the answer here.

     The hero <-> Experience boundary keeps its own tuned asymmetric rule
     below 1.5 viewports; CSS scroll-snap holds neither (snap-stop only
     governs a snap ANIMATION, and a continuous trackpad drag is not one). */
  /* THE CACHE HAS TO KNOW WHEN IT IS LYING (2026-12-09).
     These are absolute document positions and they were computed once, on
     the first settle of the session, then kept until a resize. But the page
     grows AFTER that first settle — the web font swaps in and reflows every
     block of copy, the project crops and the paintings decode and give their
     boxes real heights — so by the time anyone had scrolled far enough to
     use a landing, the landings were measured against a document that no
     longer existed. The symptom is the page settling to a position that is
     not the top of anything, which reads as the scroll having a mind of its
     own. Keying the cache on the document height catches every one of those
     causes for one `scrollHeight` read per settle, at idle, not per frame. */
  let snapCache = null, snapCacheH = -1;

  /* THE DECK (phone only). The stacking itself is CSS — five sticky slots,
     see the note above .pcard in style.css. All JS adds is --p per card: 0
     while you are reading it, 1 once the next slot has fully covered it.

     NOTHING ABOUT THE DECK'S POSITION IS CACHED, and that is deliberate — a
     first attempt cached each slot's absolute document top and the values
     went stale exactly the way the snap cache used to (the font swaps, the
     screenshots decode, the document grows underneath them), which showed up
     as cards receding several hundred pixels late. Two live reads a frame
     cost nothing next to that: the list's own rect, which is in normal flow
     and so reports where slot 0 WOULD be, and one slot's height. Every slot
     is the same height and they are stacked in order, so slot i sits at
     top0 + i*h, and slot i is fully covered exactly when slot i+1 reaches 0.
     Both reads happen in the read phase with all the others. */
  let deckFaces = null;
  const deckLast = [];
  function updateDeck(top0, h) {
    if (!deckList || !h) return;
    if (!deckFaces) {
      deckFaces = [].slice.call(deckList.children).map(c => c.querySelector('.pcard-face') || c);
    }
    const n = deckFaces.length;
    for (let i = 0; i < n; i++) {
      // nothing comes over the last one, so it never recedes
      let p = i === n - 1 ? 0 : -(top0 + i * h) / h;
      p = p < 0 ? 0 : p > 1 ? 1 : p;
      // 3dp is well under half a pixel of scale on a 343px card; below that
      // the write is a style invalidation that changes nothing on screen
      const q = Math.round(p * 1000) / 1000;
      if (q !== deckLast[i]) { deckLast[i] = q; deckFaces[i].style.setProperty('--p', q); }
    }
  }

  const dropSnaps = () => { snapCache = null; snapCacheH = -1; };
  function snapTargets() {
    const docH = document.documentElement.scrollHeight;
    if (snapCache && snapCacheH === docH) return snapCache;
    snapCacheH = docH;
    const vh = window.innerHeight || 1;
    const sy = window.scrollY || 0;
    const t = [];
    if (PHONE) {
      /* One landing per slot, and they mean something again: a slot top is
         exactly where its card has arrived and the next one is a full screen
         below (--p === 0). Rest anywhere else inside a slot and you are
         holding two half-cards. The slots are a viewport apart, so the
         settle's accept band catches one from any resting position, which is
         the point — this deck is meant to be one card at a time.
         (A section-top landing is NOT added alongside: it would sit ~150px
          from the first slot's and the two would tug at each other.) */
      const cards = deckList ? deckList.children : [];
      for (let k = 0; k < cards.length; k++) {
        t.push(cards[k].getBoundingClientRect().top + sy);
      }
    } else if (projEl && panels.length) {
      const top = projEl.getBoundingClientRect().top + sy;
      // project k owns p in [k/NP, (k+1)/NP), so the middle of that band is
      // where its window is landed and still
      const span = projEl.offsetHeight - vh - vh * MINI_VH;
      if (span > 0) for (let k = 0; k < NP; k++) t.push(top + span * (k + 0.5) / NP);
    }
    if (stackEl) t.push(stackEl.getBoundingClientRect().top + sy);
    t.push(document.documentElement.scrollHeight - vh);
    snapCache = t.filter(v => v > 0).sort((a, b) => a - b);
    return snapCache;
  }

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
  /* A FINGER ON THE GLASS IS NOT IDLE. The settle runs after 140ms without a
     scroll event, and a finger that drags, pauses and keeps holding produces
     exactly that: the page used to glide off under a finger still touching it.
     While any touch is down the settle waits; lifting the finger re-arms the
     idle timer, so a release with no momentum settles 140ms later and a flick
     settles once its momentum has run out. */
  let touching = 0;
  window.addEventListener('touchstart', (e) => { touching = e.touches.length; clearTimeout(settleTimer); settleTimer = null; }, { passive: true });
  const touchOff = (e) => {
    touching = e.touches.length;
    if (touching || settling) return;
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => { settleTimer = null; settleBoundary(); lastSettleY = window.scrollY || 0; }, 140);
  };
  window.addEventListener('touchend', touchOff, { passive: true });
  window.addEventListener('touchcancel', touchOff, { passive: true });

  function nearestLanding(y, vh) {
    const ts = snapTargets();
    let best = -1, bd = Infinity;
    for (let i = 0; i < ts.length; i++) {
      const d = Math.abs(ts[i] - y);
      if (d < bd) { bd = d; best = ts[i]; }
    }
    // already there (2%), or too far to be where this gesture was aimed (50%)
    return (best >= 0 && bd > vh * 0.02 && bd < vh * 0.5) ? best : -1;
  }

  function settleBoundary() {
    if (settling || reduceMotion || state.caseIndex >= 0) return;
    const vh = window.innerHeight || 1;
    const y = window.scrollY || 0;
    /* NO MOVE, NO SETTLE (2026-12-06). A reload restores the scroll
       position, and that scrollTo fires a scroll event like any other: the
       idle timer then read "the gesture ended exactly where it started, in the
       band" as an upward gesture and smooth-scrolled the page back to the top,
       through the whole ink transition, while everything else was booting.
       That was the reload glitch. A gesture that did not move asks nothing. */
    if (Math.abs(y - lastSettleY) < 2) return;
    let target = -1;
    if (PHONE) {
      const down = y > lastSettleY;
      const expRunway = expEl && expEl.parentElement.classList.contains('exp-runway')
        ? expEl.parentElement : null;
      const expLanding = expRunway
        ? expRunway.getBoundingClientRect().top + y + expRunway.offsetHeight - expEl.offsetHeight
        : vh;
      // Keep the Experience landing through the end of its sticky runway, so
      // a phone flick cannot skip it. Once landed, later gestures scroll on.
      /* 0.85 -> 0.45 (2026-12-09). The band is there so a phone flick cannot
         skip Experience, and it should be — but at 0.85 a flick that ended
         1500px down got pulled back nearly 700px, after the finger was off
         the glass. Being moved most of a screen backwards by a page you have
         stopped touching is the single rudest thing a scroll can do, and it
         is indistinguishable from a bug. Past half a screen beyond the
         landing the reader has plainly committed to Projects; leave them. */
      if (down && lastSettleY < vh * 0.9 && y > vh * 0.45 && y < expLanding + vh * 0.45) {
        target = expLanding;
      } else if (!down && lastSettleY > vh * 0.1 && y > vh * 0.1 && y < vh * 0.45) {
        target = 0;
      } else if (Math.abs(y - lastSettleY) > vh * 0.08) {
        /* PAST EXPERIENCE, THE CARDS LAND (2026-12-09). Projects on a phone
           is five full-screen cards, and the whole point of that shape is
           that a flick leaves you looking at ONE of them rather than at the
           seam between two. Same rule the desktop uses below: only for a
           gesture that was actually one, only to a landing already close,
           and only when it is not already there. */
        target = nearestLanding(y, vh);
      }
    } else if (y < vh * 1.5) {
      // the hero <-> Experience boundary, with its own tuned bands: past 45%
      // of a viewport you are committed to Experience, below 10% committed
      // back to the hero, and the dead band between is left alone. The
      // `lastSettleY` guards are what keep it from becoming a trap — the
      // gesture has to have STARTED on the far side, or scrolling on from
      // Experience reads as "downward, still inside the band" and pulls you
      // straight back up.
      const down = y > lastSettleY;
      if (down && lastSettleY < vh * 0.9 && y > vh * 0.45 && y < vh * 1.45) target = vh;
      else if (!down && lastSettleY > vh * 0.1 && y > vh * 0.10 && y < vh * 0.80) target = 0;
    } else if (Math.abs(y - lastSettleY) > vh * 0.08) {
      /* ...and only for a gesture that was actually one. Without this floor a
         60px nudge away from a landing gets pulled straight back, which is the
         "it feels stuck" complaint in a different costume. Under 8% of a
         screen the page stays exactly where it was put. */
      // everywhere else: the nearest landing, if one is close enough
      target = nearestLanding(y, vh);
    }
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
    if (touching) return;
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
    renderTech();
    applyPanels();
    restoreScroll();
    lastSettleY = window.scrollY || 0;
    onScroll();
    fontsReady.then(() => {
      requestAnimationFrame(() => {
        // the font swap reflows: whatever the ghost's first rect measured
        // against the fallback face is now wrong, so take it again
        expWinDoc = null;
        // the font swap reflowed every block on the page: the landings were
        // measured against the fallback face and are now all slightly wrong
        dropSnaps();
        onScroll();
        setupReveal();
        // reveals land two frames after their observer fires; give them that,
        // then let the page animate normally again
        if (RELOADED) quiet(700);
      });
    });
  });
})();
