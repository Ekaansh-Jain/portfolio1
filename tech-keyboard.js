/* <tech-keyboard> — a real three.js keyboard: tall sculpted keycaps packed
   with hairline gaps inside a thin bezel, everything in one warm stone tone,
   with a small brand logo printed on each key.
   Emits a bubbling 'techhover' CustomEvent with {name} as the pointer moves. */
(() => {
  const THREE_URL = 'https://unpkg.com/three@0.184.0/build/three.module.js';
  const ICON = s => `https://cdn.jsdelivr.net/npm/simple-icons@13.11.0/icons/${s}.svg`;

  /* THE KEYS (2026-12-06). Fifteen, chosen from the résumé: the eleven from
     before plus SQL, scikit-learn, Hugging Face and Whisper. Keras overlaps
     TensorFlow, and GitHub and "Deep Learning" add nothing a visitor can act
     on, so they were left out. Six wide and three deep like a real board's
     slice, with Multi-Agent Systems as the spacebar.
     ONE TONE (round 2, same day). Cream caps in a silver case with a dark
     plate, coloured text legends and a charcoal spacebar read as "a toy, not
     minimalistic": thick frame, dark outlines between keys, short keys, black
     against white. Now keys, bezel and plate are all warm stone, so the
     gaps read as soft shadow rather than lines, the bezel is a thin wall
     lower than the keys, and the only colour is a small logo per key. Keys
     without a logo carry their name in the same grey ink as the captions. */
  /* COLOURED CAPS (round 3): the all-stone board read as dull, so each cap
     is back in its brand colour with a white legend. Form, gaps and bezel
     from round 2 stay; the bezel is the one stone part. */
  const ROWS = [
    [
      { name: 'Python',     color: '#4B8BBE', icon: 'python' },
      { name: 'Java',       color: '#E76F00', icon: 'openjdk' },
      { name: 'SQL',        color: '#3E6E9C' },
      { name: 'PyTorch',    color: '#EE4C2C', icon: 'pytorch' },
      { name: 'TensorFlow', color: '#FF8F00', icon: 'tensorflow' },
      { name: 'RL',         color: '#E06592' }
    ],
    [
      { name: 'LLMs',         color: '#A96FE0' },
      { name: 'RAG',          color: '#6E78E8' },
      { name: 'LangChain',    color: '#1C8C6E', icon: 'langchain' },
      { name: 'LangGraph',    color: '#2F9C7E' },
      { name: 'Whisper',      color: '#5B6472' },
      { name: 'scikit-learn', color: '#F7931E', icon: 'scikitlearn' }
    ],
    [
      { name: 'Hugging Face', color: '#F2B21B', icon: 'huggingface' },
      { name: 'Multi-Agent Systems', w: 4, color: '#3AAFCE' },
      { name: 'FastAPI',      color: '#00A79B', icon: 'fastapi' }
    ]
  ];
  const LEGEND = '#f7f3ec';

  /* ---------- the click ----------
     Synthesised, not sampled: no audio file to load, and every press can be a
     little different (a real keyboard never makes the same sound twice). Two
     parts: a short band-passed noise burst for the CLICK of the stem bottoming
     out, and a quick low sine drop for the THOCK of the cap hitting the plate.
     Browsers refuse to make sound until the visitor has clicked, tapped or
     pressed a key somewhere on the page (scrolling does not count), so the
     context is created on the first such gesture and the keyboard is silent
     until then. A mute toggle lives under the keyboard and is remembered. */
  /* A KEYSWITCH, NOT A SYNTH (round 4). The old click was one bandpassed noise
     burst plus a sine swept downward, and the sweep is what made it read as an
     electronic "bloop" rather than a key. A real key is three short events and
     nothing in it changes pitch:
       1. the stem: a very short, bright plastic click (high-passed noise, ~10ms)
       2. bottom-out: the cap hitting the plate, a dull broadband thud (low-
          passed noise, ~40ms) with the case ringing faintly at two fixed
          frequencies underneath it
       3. release: the stem snapping back ~85ms later, quieter and brighter
     Every press varies a little in level and tone, as a real board does. */
  const Sound = (() => {
    let ctx = null, noise = null, enabled = true, bus = null;
    /* ONE GATE PER KIND (2026-12-06, "the click sometimes disappears"). All
       three sounds shared one 12-30ms double-trigger gate, so a hover tick
       that landed just before a press ate the press: clicking a key the
       cursor had only just reached was silent. A click is now gated only
       against other clicks. */
    const lastAt = { click: -1, tick: -1, rattle: -1 };
    /* ON BY DEFAULT, every visit (round 10). A mute lasted forever in
       localStorage, so one click to try the button left the board silent on
       every later visit. Now it lasts for the tab, and the stale key goes. */
    /* round 12: there is no mute button any more; the board always plays */
    try { localStorage.removeItem('ej-sound'); sessionStorage.removeItem('ej-sound'); } catch (e) {}
    /* UNLOCKING (round 8: "no sound after a refresh until I mute and
       unmute"). Browsers only let audio start inside a real activation
       gesture, and which events count differs: pointerdown counts for a
       mouse but NOT for touch, Safari is stricter still, and a context
       created outside one is born 'suspended' and stays that way. The old
       code created it on the first pointerdown/keydown/touchstart and only
       played when state was already 'running', so a context born suspended
       never recovered until the toggle's click resumed it. Now every kind
       of gesture tries to resume, a press that arrives while it is waking
       is played once it is up, and the toggle shows whether sound is live. */
    const emit = () => window.dispatchEvent(new Event('kbsound'));
    const unlock = () => {
      if (ctx) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      const len = Math.floor(ctx.sampleRate * 0.08);
      noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      // a touch of compression so stacked events never clip
      bus = ctx.createDynamicsCompressor();
      bus.threshold.value = -14; bus.ratio.value = 4; bus.attack.value = 0.001; bus.release.value = 0.05;
      bus.connect(ctx.destination);
      ctx.onstatechange = () => { emit(); if (ctx.state === 'running' && wantHum) keepAlive(true); };
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      emit();
    };
    /* ROUND 11: "still not on by default until I mute and unmute". The
       context was only ever created inside a click or key press, but a page
       that is REFRESHED (or reached by a click) already holds the browser's
       sticky activation: audio is allowed without any new gesture. Nothing
       created the context, so hovering the keys after a refresh was silent
       until a click, and the mute toggle was the click. Now it is woken as
       soon as the page is allowed to play: at load, and again on the first
       hover, if a gesture has ever happened here. */
    /* AFTER A REFRESH THE BOARD WAS SILENT (2026-12-06, again). A reload
       clears the page's user activation, so `allowed()` said no and the
       context was never even created: every hover was dropped, and only a
       click brought sound back. But Chrome's autoplay policy is per SITE,
       not per page load: on a site you have been clicking around it lets a
       new AudioContext run straight away, no gesture needed. So the context
       is now created at load unconditionally. If the browser allows it, it
       is running at once; if not, it waits suspended and the first click,
       tap or key press anywhere resumes it (the capture listeners below).
       Hover ticks also retry the resume, which costs nothing when refused. */
    const wakeIfAllowed = () => {
      if (!enabled) return;
      if (!ctx) unlock();
      else if (ctx.state !== 'running') ctx.resume().catch(() => {});
    };
    wakeIfAllowed();
    ['pointerdown', 'pointerup', 'mousedown', 'click', 'keydown', 'touchend'].forEach(ev =>
      window.addEventListener(ev, unlock, { passive: true, capture: true }));
    // back from another tab or the back/forward cache: a context that was
    // running before may have been suspended underneath us
    const wake = () => { if (ctx && ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}); };
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('pageshow', wake);
    const rnd = (a, b) => a + Math.random() * (b - a);
    function env(g, at, peak, decay) {
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(peak, at + 0.0007);
      g.gain.exponentialRampToValueAtTime(0.0001, at + decay);
    }
    function burst(at, hp, lp, peak, decay) {
      const src = ctx.createBufferSource(); src.buffer = noise;
      src.playbackRate.value = rnd(0.92, 1.08);
      const h = ctx.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = hp;
      const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = lp;
      const g = ctx.createGain(); env(g, at, peak, decay);
      src.connect(h).connect(l).connect(g).connect(bus);
      src.start(at, rnd(0, 0.02)); src.stop(at + decay + 0.02);
    }
    function ring(at, f, peak, decay) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = ctx.createGain(); env(g, at, peak, decay);
      o.connect(g).connect(bus); o.start(at); o.stop(at + decay + 0.02);
    }
    const ready = () => enabled && ctx && ctx.state === 'running';
    // a deliberate press must not be lost to a context that is still waking
    // up: play it as soon as resume() lands (hover ticks are just dropped)
    const soon = fn => {
      if (ready()) return fn();
      if (enabled && ctx) ctx.resume().then(() => { if (ready()) fn(); }).catch(() => {});
    };
    /* round 12: a new context's clock starts at 0, and so did lastAt, so
       the gate read the very first press as a double-trigger and dropped
       it: the board "made no sound at all" on a first press */
    function gate(kind, gap) {
      const now = ctx.currentTime;
      if (now - lastAt[kind] < gap) return -1;
      lastAt[kind] = now; return now + 0.005;
    }
    /* KEEP THE OUTPUT AWAKE while the board is on screen. macOS and Bluetooth
       headphones (AirPods especially) power the audio path down after a
       moment of silence, and the first ~100ms of the next sound goes into
       waking it: a single short click vanishes entirely. A sine at -100dB
       (inaudible, and far below any noise floor) keeps the path open, only
       while the keyboard is visible. */
    let hum = null;
    let wantHum = false;
    function keepAlive(on) {
      wantHum = on;
      if (on && !hum && ready()) {
        const o = ctx.createOscillator(); o.frequency.value = 40;
        const g = ctx.createGain(); g.gain.value = 0.00001;
        o.connect(g).connect(ctx.destination); o.start();
        hum = o;
      } else if (!on && hum) { try { hum.stop(); } catch (e) {} hum = null; }
    }
    // a full press: click, bottom-out, release
    function click(vol = 1, pitch = 1) {
      if (!ready()) return soon(() => click(vol, pitch));
      const t = gate('click', 0.012); if (t < 0) return;
      const v = Math.min(1, vol) * rnd(0.85, 1.05) * 0.5, p = pitch * rnd(0.94, 1.06);
      burst(t, 2400 * p, 11000, 0.55 * v, 0.011);
      burst(t + 0.003, 90, 1500 * p, 1.0 * v, 0.045);
      ring(t + 0.003, 430 * p, 0.16 * v, 0.06);
      ring(t + 0.003, 1240 * p, 0.07 * v, 0.03);
      burst(t + rnd(0.078, 0.095), 3000 * p, 11000, 0.28 * v, 0.009);
    }
    // the cursor arriving on a key: just the stem being touched
    function tick(vol = 1, pitch = 1) {
      if (!ready()) { wakeIfAllowed(); return; }
      const t = gate('tick', 0.03); if (t < 0) return;
      const v = Math.min(1, vol) * 0.22;
      burst(t, 2800 * pitch, 10000, 0.6 * v, 0.008);
      burst(t + 0.002, 200, 1800 * pitch, 0.4 * v, 0.02);
    }
    // a cap settling in its housing: a small, dry clack
    function rattle(vol = 1, pitch = 1) {
      if (!ready()) { wakeIfAllowed(); return; }
      const t = gate('rattle', 0.018); if (t < 0) return;
      const v = Math.min(1, vol) * rnd(0.6, 1) * 0.3, p = pitch * rnd(0.9, 1.15);
      burst(t, 1900 * p, 9000, 0.5 * v, 0.009);
      burst(t + 0.002, 150, 1400 * p, 0.6 * v, 0.022);
    }
    return {
      click, tick, rattle, keepAlive,
      get enabled() { return enabled; },
      // true once the browser is actually letting us make sound
      get live() { return !!ctx && ctx.state === 'running'; },
      set(on) { enabled = on; try { sessionStorage.setItem('ej-sound', on ? 'on' : 'off'); } catch (e) {} unlock(); }
    };
  })();
  window.__kbSound = Sound;

  /* ---------- dimensions, in key units (1u = one key pitch) ---------- */
  const U = 1;
  const PLATE_TOP = 0.16, PLATE_T = 0.05;
  const CAP_BASE = PLATE_TOP + 0.12;
  // the bezel: thin, and its top sits well below the key tops so the keys
  // stand proud of it rather than sitting down in a tray
  const CASE_TOP = CAP_BASE + 0.16, CASE_BEVEL = 0.065;
  const WELL_PAD = 0.035;          // gap between the outer caps and the bezel
  const WALL = 0.26;               // the oak frame's thickness
  // sculpted profile: each row its own height and lean, the way a Cherry-
  // profile set is. The top row leans toward you, the bottom row away.
  const ROW_H = [0.66, 0.6, 0.62];
  const ROW_TILT = [-0.13, -0.03, 0.09];
  const TILT = 0.06;               // the whole board's typing angle
  // deeper since 2026-12-06: a press now sinks the cap a little way into its
  // well (the plate is 0.05 thick, the press goes 0.02 into it)
  const HOVER_DIP = 0.07, PRESS_DIP = 0.14;

  const smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

  function roundedShape(THREE, w, h, r, Ctor) {
    const s = new (Ctor || THREE.Shape)();
    const x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  /* ---------- the keycap ----------
     Lofted, not extruded. An extrusion is a slab with its edges rounded; a
     keycap is a tapered shell whose sides lean in, whose top edge rolls over
     in a fillet and whose top is dished so a fingertip sits in it. Built as a
     stack of rounded-rectangle rings from the skirt up, over the fillet, then
     shrinking to the centre of the top, and every ring has the same number of
     points so neighbours join with plain quads.
     The top is mapped 0..1 across its own outline, so one texture carries the
     cap colour AND the legend: the legend is printed into the plastic and
     takes the same light, instead of floating on a decal above a curved top. */
  function capGeometry(THREE, wU, row) {
    // round 7: tighter, like a real board (~0.5mm at the skirts)
    const bw = wU * U - 0.032, bd = U - 0.032;
    const ins = 0.1;
    const tw = bw - ins * 2, td = bd - ins * 2 - 0.03;
    const H = ROW_H[row], lean = Math.tan(ROW_TILT[row]);
    const F = 0.07, DISH = 0.036, SEG = 12;
    const rings = [];
    const SK = 10;
    for (let i = 0; i < SK; i++) {
      const k = i / (SK - 1);
      rings.push({ hx: bw / 2 + (tw / 2 + F - bw / 2) * k, hz: bd / 2 + (td / 2 + F - bd / 2) * k,
                   r: 0.09 + 0.04 * k, y: k * (H - F) });
    }
    for (let j = 1; j <= 8; j++) {
      const a = j / 8 * Math.PI / 2, c = F * Math.cos(a);
      rings.push({ hx: tw / 2 + c, hz: td / 2 + c, r: Math.max(0.03, 0.13 - (F - c)), y: H - F + F * Math.sin(a) });
    }
    for (let j = 1; j <= 8; j++) {
      const s = 1 - j / 8;
      rings.push({ hx: tw / 2 * s, hz: td / 2 * s, r: 0.06 * s, y: H, top: true });
    }
    const M = 4 * (SEG + 1);
    const pos = [], uv = [], col = [];
    const inner = Math.max(0, tw / 2 - 0.3);
    rings.forEach(R => {
      const r = Math.min(R.r, R.hx, R.hz);
      const corners = [[R.hx - r, R.hz - r, 0], [-R.hx + r, R.hz - r, 1], [-R.hx + r, -R.hz + r, 2], [R.hx - r, -R.hz + r, 3]];
      corners.forEach(([cx, cz, q]) => {
        for (let s = 0; s <= SEG; s++) {
          const a = (q + s / SEG) * Math.PI / 2;
          const x = cx + r * Math.cos(a), z = cz + r * Math.sin(a);
          // the dish: cylindrical across the width, flattening out on long caps
          const xn = Math.min(1, Math.max(0, Math.abs(x) - inner) / Math.max(0.01, tw / 2 - inner));
          const w = smooth((R.y - (H - 0.12)) / 0.12);
          const y = R.y - DISH * (1 - xn * xn) * w + lean * z * (R.y / H);
          pos.push(x, y, z);
          // baked ambient occlusion: the skirt darkens toward its foot, where
          // a tightly packed board gets almost no light between the keys
          const ao = 0.5 + 0.5 * smooth(R.y / (H * 0.75));
          col.push(ao, ao, ao);
          uv.push(0.5 + x / tw, 0.5 - z / td);
        }
      });
    });
    const idx = [];
    for (let i = 0; i < rings.length - 1; i++) {
      for (let j = 0; j < M; j++) {
        const a = i * M + j, b = i * M + (j + 1) % M, c = (i + 1) * M + j, d = (i + 1) * M + (j + 1) % M;
        idx.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const fixTop = () => {
      /* The top is concentric rings shrinking into the centre, so its
         triangles fold along the corner diagonals and averaged normals show
         those folds as creases, which a glossy coat makes obvious. The
         surface is known exactly (a cylindrical dish plus the row's lean),
         so the top's normals are set from its slope instead. */
      const N = geo.attributes.normal, span = Math.max(0.01, tw / 2 - inner);
      rings.forEach((R, ri) => {
        if (!R.top && ri !== firstTop - 1) return;
        for (let j = 0; j < M; j++) {
          const i = ri * M + j, x = pos[i * 3];
          const xn = Math.max(0, Math.abs(x) - inner) / span;
          const dx = xn > 0 && xn < 1 ? DISH * 2 * xn / span * Math.sign(x) : 0;
          const n = new THREE.Vector3(-dx, 1, -lean).normalize();
          N.setXYZ(i, n.x, n.y, n.z);
        }
      });
      N.needsUpdate = true;
    };
    const firstTop = rings.findIndex(R => R.top);
    // the winding depends on which way the rings run; check a skirt normal
    // points outward and flip the whole mesh if it does not
    if (geo.attributes.normal.getX(SEG >> 1) < 0) {
      for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
      geo.setIndex(idx);
      geo.computeVertexNormals();
    }
    fixTop();
    return { geo, tw, td };
  }

  function loadIcon(url) {
    return new Promise(res => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => res(img);
      img.onerror = () => res(null);
      img.src = url;
    });
  }

  const FONT = '"Instrument Sans", Helvetica, Arial, sans-serif';
  /* The cap's whole surface texture: stone plastic with a faint PBT grain
     and the legend. A logo key gets its logo, small, in the brand colour;
     every other key gets its name in the captions' grey. Covers the top
     outline exactly; the skirt samples the clamped edge, plain cap colour. */
  /* MUTED, not raw brand colours (round 4: "too bright, make it premium").
     Each colour is pulled 8% of the way to a neutral grey (round 6: the
     earlier warm 16% plus darkening read as brownish): still recognisably Python blue or PyTorch red, but a dyed
     plastic rather than a screen colour. */
  function mute(hex) {
    const n = parseInt(hex.slice(1), 16);
    // toward a NEUTRAL grey: the warm grey it used to mix in read as brown
    const mix = (v, w) => Math.round(v * 0.92 + w * 0.08);
    const r = mix(n >> 16, 0x80), g = mix((n >> 8) & 255, 0x80), b = mix(n & 255, 0x80);
    return `rgb(${r},${g},${b})`;
  }

  /* LIGHT OAK, painted procedurally: a warm base with broad tonal bands,
     a few hundred wavy grain lines of varying weight, and thousands of
     short open pores running with the grain. The same canvas doubles as the
     bump map, so the grain catches the light rather than being printed on. */
  function woodCanvas() {
    /* round 9: "the wood can look better". The stroked lines read as
       uniform stripes. Real flat-sawn ash is GROWTH RINGS: each ring a soft
       pale earlywood band ending in a crisp darker latewood line, and where
       the saw cut across the rings they bow into arches (cathedrals). So
       this is computed per pixel from a ring field instead: phase = (y +
       warps - arches) / spacing, then shaded asymmetrically within each
       ring. Pores and a few broad tonal bands go on top. ~2M pixels, once. */
    /* round 10: "too thin and light, it needs a more wooden feel". The
       rings were 15px on a canvas that spans the whole frame, so at the
       board's size they read as hairlines on cream. Now: honey oak, rings
       two and a half times wider with a strong dark latewood line, long
       fibre streaks along the grain (row noise, so they run unbroken across
       the rail), and longer, darker open pores. */
    const W = 2048, H = 1024;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const img = g.createImageData(W, H), d = img.data;
    const rnd = (a, b) => a + Math.random() * (b - a);
    /* round 11: "the design looks a little off". The cathedral arches were
       right for a wide board but a rail is only ~80px of this canvas deep,
       so each arch showed up as a closed eye, a contour-map whorl. A
       keyboard case is cut with the grain running along each rail: long,
       near-straight lines with a slow drift, so the arches are now shallow
       and wide. */
    const arches = Array.from({ length: 3 }, (_, i) => ({
      cx: (i + 0.5) * W / 3 + rnd(-180, 180), A: rnd(20, 45), L2: 2 * Math.pow(rnd(380, 620), 2)
    }));
    const p1 = rnd(0, 6), p2 = rnd(0, 6), p3 = rnd(0, 6);
    // 1-D fibre noise down the board: a few octaves of smoothed random rows
    const fibre = new Float32Array(H);
    for (const [step, amp] of [[2, 0.5], [5, 0.35], [17, 0.25]]) {
      let prev = Math.random() - 0.5, next = Math.random() - 0.5;
      for (let y = 0; y < H; y++) {
        if (y % step === 0) { prev = next; next = Math.random() - 0.5; }
        const u = (y % step) / step;
        fibre[y] += amp * (prev + (next - prev) * u * u * (3 - 2 * u));
      }
    }
    const E = [234, 208, 168], Lt = [168, 122, 76];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let f = y + 6 * Math.sin(x * 0.0016 + y * 0.0011 + p1) + 1.2 * Math.sin(x * 0.007 + p2) + 1 * Math.sin(y * 0.017 + x * 0.001 + p3);
        for (const a of arches) { const dx = x - a.cx; f -= a.A * Math.exp(-dx * dx / a.L2); }
        const spacing = 22 + 8 * Math.sin(f * 0.005 + p1);
        const ring = f / spacing - Math.floor(f / spacing);
        // earlywood eases in, latewood ends in a crisp dark line
        const late = Math.pow(ring, 3.2) * 0.85 + Math.exp(-Math.pow((1 - ring) / 0.05, 2)) * 0.6;
        const fy = Math.min(H - 1, Math.max(0, Math.round(f)));
        const fib = fibre[fy] * 0.22 * (0.7 + 0.3 * Math.sin(x * 0.004 + p3)) + (Math.random() - 0.5) * 0.05;
        const t = Math.min(1, Math.max(0, late * 0.72 + fib + 0.04));
        const o = (y * W + x) * 4;
        d[o] = E[0] + (Lt[0] - E[0]) * t; d[o + 1] = E[1] + (Lt[1] - E[1]) * t; d[o + 2] = E[2] + (Lt[2] - E[2]) * t; d[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    // broad tonal bands: the board is never one flat colour
    for (let i = 0; i < 12; i++) {
      const y = rnd(0, H), h = rnd(60, 220);
      const grd = g.createLinearGradient(0, y - h, 0, y + h);
      const tone = Math.random() < 0.5 ? '170,124,78' : '244,224,190';
      grd.addColorStop(0, `rgba(${tone},0)`); grd.addColorStop(0.5, `rgba(${tone},${rnd(0.08, 0.2)})`); grd.addColorStop(1, `rgba(${tone},0)`);
      g.fillStyle = grd; g.fillRect(0, y - h, W, h * 2);
    }
    // open pores: short dark dashes running with the grain
    for (let i = 0; i < 14000; i++) {
      g.fillStyle = `rgba(110,72,38,${rnd(0.1, 0.26)})`;
      g.fillRect(rnd(0, W), rnd(0, H), rnd(6, 22), rnd(0.8, 1.6));
    }
    return c;
  }

  function capTexture(THREE, key, img, tw, td) {
    const PX = 720;
    const c = document.createElement('canvas');
    c.width = Math.round(PX * tw); c.height = Math.round(PX * td);
    const g = c.getContext('2d');
    const fill = mute(key.color);
    g.fillStyle = fill;
    g.fillRect(0, 0, c.width, c.height);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const cx = c.width / 2, H = c.height;
    if (img) {
      const size = Math.round(H * 0.42);
      const t = document.createElement('canvas');
      t.width = t.height = size;
      const tg = t.getContext('2d');
      tg.drawImage(img, 0, 0, size, size);
      tg.globalCompositeOperation = 'source-in';
      tg.fillStyle = LEGEND; tg.fillRect(0, 0, size, size);
      g.drawImage(t, cx - size / 2, H * 0.47 - size / 2);
    } else {
      g.fillStyle = LEGEND;
      const wide = (key.w || 1) > 1.5;
      const n = key.name.length;
      g.font = `600 ${Math.round(H * (wide ? 0.19 : n > 7 ? 0.14 : n > 4 ? 0.16 : 0.2))}px ${FONT}`;
      g.fillText(key.name, cx, H * 0.5);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 16;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  class TechKeyboard extends HTMLElement {
    async connectedCallback() {
      if (this._booted) return;
      this._booted = true;
      this.style.display = this.style.display || 'block';
      // booted only once Stack is within about a screen (round 9): building
      // the board, its textures and a supersampled renderer at page load
      // competed with the hero and the ink for the first seconds
      if ('IntersectionObserver' in window) {
        await new Promise(resolve => {
          const io = new IntersectionObserver(es => {
            if (es.some(e => e.isIntersecting)) { io.disconnect(); resolve(); }
          }, { rootMargin: '120% 0px 120% 0px' });
          io.observe(this);
        });
      }
      /* The CDN is a dependency like any other and it is allowed to fail.
         Without this, an unreachable unpkg threw out of connectedCallback and
         Stack stayed an empty box with no indication anything was meant to be
         there; now the text list below the element simply stays visible. */
      let THREE;
      try { THREE = await import(THREE_URL); }
      catch (e) { this.classList.add('gl-gone'); return; }

      /* A PHONE IS NOT A SMALL LAPTOP (2026-12-08). This board was the single
         most expensive object on the page on mobile: dpr*1.5 capped at 3 means
         a 3x framebuffer on a dpr-3 phone, plus MSAA and a 2048x2048 PCF
         shadow map — and the camera orbits as the section passes, so all of it
         is redrawn on every scroll frame of Stack. The geometry, the materials
         and the look are untouched; only the sampling is. A dpr-3 phone still
         renders at 2x, which is past the point the caps' edges resolve, and
         MSAA buys nothing there (the device pixels are already finer than the
         samples). Desktop keeps exactly what it had. */
      /* ...AND A SLOW PHONE IS NOT A FAST ONE (2026-12-09). `SMALL` only ever
         asked how big the screen was. The board is fill-rate bound and it
         redraws on every scroll frame of Stack while the camera orbits, so
         what actually matters is how much fill the device can afford — which
         is what capability.js measures. SMALL is kept as a floor (a small
         window deserves the cheaper board whatever the hardware) and the tier
         can only ever take more away, never add it back. */
      const CAP = window.__cap || { tier: 3, LOW: 1, MID: 2, guardGL: function () {}, onTier: function () {} };
      const SMALL = Math.min(innerWidth, innerHeight) < 700 || CAP.tier <= CAP.MID;
      const TINY = CAP.tier <= CAP.LOW;
      /* WebGL can be refused outright — an old driver, a blocklisted GPU, a
         browser with it switched off, or simply too many live contexts on
         the page already. three throws here when it is; the text list takes
         over instead of the section being an empty box. */
      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !SMALL, alpha: true, preserveDrawingBuffer: true,
          powerPreference: SMALL ? 'low-power' : 'default'
        });
      } catch (e) { this.classList.add('gl-gone'); return; }
      const basePR = TINY ? Math.min(devicePixelRatio, 1.25)
        : SMALL ? Math.min(devicePixelRatio, 2)
        : Math.min(devicePixelRatio * 1.5, 3);
      renderer.setPixelRatio(basePR);
      /* The shadow is the second-biggest cost here: a depth pass over every
         cap plus a PCF lookup per lit fragment. On `low` the board keeps its
         contact shadow (a painted plane, see shadowPlane) and loses only the
         cast shadows, which at that size are a few soft pixels anyway. */
      renderer.shadowMap.enabled = !TINY;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      /* The board survives losing its context: three cannot rebuild a scene
         from nothing, so the element simply steps aside and Stack reads as
         the caption over the painting rather than as a hole in the page. */
      CAP.guardGL(renderer.domElement, {
        name: 'tech-keyboard',
        onLost: () => { this.classList.add('gl-gone'); this.classList.remove('kb-live'); },
        onRestored: () => { this.classList.remove('gl-gone'); this.classList.add('kb-live'); }
      });
      /* A demotion mid-session is almost always thermal. Dropping the sample
         count is the one thing that helps and the one thing that can be done
         to a scene already on screen without it visibly rebuilding. */
      CAP.onTier(t => {
        const pr = t <= 1 ? Math.min(devicePixelRatio, 1.25) : Math.min(devicePixelRatio, 1.5);
        if (pr < renderer.getPixelRatio()) { renderer.setPixelRatio(pr); resize(); }
      });
      // Neutral, not ACES: ACES pulls saturated colours toward grey, which is
      // much of what read as dull
      renderer.toneMapping = THREE.NeutralToneMapping;
      renderer.toneMappingExposure = 0.95;
      renderer.domElement.style.cssText = 'width:100%;height:100%;display:block';
      this.appendChild(renderer.domElement);
      // the board is really here: stand the text list down (style.css)
      this.classList.add('kb-live');

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(15, 1, 0.1, 200);

      /* THE STUDIO (round 8). The hand-painted gradient this used to be gave
         every reflection a blurry blob to show, which is exactly what read
         as "fake gloss, not HD". This is a port of three.js's own
         RoomEnvironment — the neutral studio model-viewer and most product
         viewers light with: a white room with a few boxes in it and six
         rectangular area lights, rendered to an environment map. Glossy
         surfaces now reflect crisp softbox shapes with real falloff. It is
         built from geometry, so there is still no file to download (the
         addon itself cannot be imported here without an import map, which
         the site's CSP would have to allow). */
      let envRT = null;
      function buildEnv() {
        const room = new THREE.Scene();
        const box = new THREE.BoxGeometry(); box.deleteAttribute('uv');
        const roomMat = new THREE.MeshStandardMaterial({ side: THREE.BackSide });
        const boxMat = new THREE.MeshStandardMaterial();
        const lamp = new THREE.PointLight(0xffffff, 900, 28, 2);
        lamp.position.set(0.418, 16.199, 0.3);
        room.add(lamp);
        const add = (mat, p, sc, ry) => {
          const m = new THREE.Mesh(box, mat);
          m.position.set(...p); m.scale.set(...sc); if (ry) m.rotation.y = ry;
          room.add(m);
        };
        add(roomMat, [-0.757, 13.219, 0.717], [31.713, 28.305, 28.591]);
        add(boxMat, [-10.906, 2.009, 1.846], [2.328, 7.905, 4.651], -0.195);
        add(boxMat, [-5.607, -0.754, -0.758], [1.97, 1.534, 3.955], 0.994);
        add(boxMat, [6.167, 0.857, 7.803], [3.927, 6.285, 3.687], 0.561);
        add(boxMat, [-2.017, 0.018, 6.124], [2.002, 4.566, 2.064], 0.333);
        add(boxMat, [2.291, -0.756, -2.621], [1.546, 1.552, 1.496], 0.387);
        add(boxMat, [-2.193, -0.369, -5.547], [3.875, 3.487, 2.986], -0.389);
        const area = i => { const m = new THREE.MeshBasicMaterial(); m.color.setScalar(i); return m; };
        add(area(50), [-16.116, 14.37, 8.208], [0.1, 2.428, 2.739]);
        add(area(50), [-16.109, 18.021, -8.207], [0.1, 2.425, 2.751]);
        add(area(17), [14.904, 12.198, -1.832], [0.15, 4.265, 6.331]);
        add(area(43), [-0.462, 8.89, 14.52], [4.38, 5.441, 0.088]);
        add(area(20), [3.235, 11.486, -12.541], [2.5, 2.0, 0.1]);
        add(area(100), [0.0, 20.0, 0.0], [1.0, 0.1, 1.0]);
        const pmrem = new THREE.PMREMGenerator(renderer);
        const rt = pmrem.fromScene(room, 0.04);
        if (envRT) envRT.dispose();
        envRT = rt;
        scene.environment = rt.texture;
        pmrem.dispose();
        room.traverse(o => { if (o.material) o.material.dispose(); });
        box.dispose();
      }

      const key = new THREE.DirectionalLight(0xfffaf2, 1.3);
      key.position.set(0.4, 10, 2.4);
      key.castShadow = true;
      // 2048 on a phone is a quarter of the frame budget for a shadow nobody
      // can see the edge of at that size
      key.shadow.mapSize.set(SMALL ? 1024 : 2048, SMALL ? 1024 : 2048);
      key.shadow.camera.left = -6; key.shadow.camera.right = 6;
      key.shadow.camera.top = 6; key.shadow.camera.bottom = -6;
      key.shadow.radius = 8;
      key.shadow.bias = -0.0004;
      key.shadow.normalBias = 0.025;
      scene.add(key);
      const rim = new THREE.DirectionalLight(0xdfe8ff, 0.4);
      rim.position.set(-5.5, 2.6, -5.5);
      scene.add(rim);

      const board = new THREE.Group();
      board.name = 'keyboard';
      scene.add(board);

      const COLS = Math.max(...ROWS.map(r => r.reduce((a, k) => a + (k.w || 1), 0)));
      const wellW = COLS * U + WELL_PAD * 2, wellD = ROWS.length * U + WELL_PAD * 2;
      const caseW = wellW + WALL * 2, caseD = wellD + WALL * 2;

      /* the bezel: one thin rounded wall, the same stone as the keys but a
         powder-coat finish, lower than the keys so they stand proud of it */
      const woodTex = new THREE.CanvasTexture(woodCanvas());
      woodTex.colorSpace = THREE.SRGBColorSpace;
      woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
      woodTex.anisotropy = 8;
      // extrude UVs are in world units: one canvas spans the frame's width
      woodTex.repeat.set(1 / caseW, 2 / caseW);
      // centred, so no rail crosses the canvas's wrap edge (a visible seam)
      woodTex.offset.set(0.5, 0.5);
      const bumpTex = woodTex.clone(); bumpTex.colorSpace = THREE.NoColorSpace; bumpTex.needsUpdate = true;
      // oiled oak: a satin clearcoat over a fairly rough wood
      const caseMat = new THREE.MeshPhysicalMaterial({
        name: 'oak', map: woodTex, bumpMap: bumpTex, bumpScale: 1.4,
        // 2026-12-06: a little more gloss ON THE WOOD (the user asked for the
        // case, not the caps): a fuller, smoother lacquer that rolls a soft
        // highlight along the rounded frame. Keycaps are left as they were.
        roughness: 0.62, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.28
      });
      const caseShape = roundedShape(THREE, caseW - CASE_BEVEL * 2, caseD - CASE_BEVEL * 2, 0.3);
      // the bevel grows the outline outward and the hole inward, so both are
      // drawn a bevel smaller/larger than they end up
      caseShape.holes.push(roundedShape(THREE, wellW + CASE_BEVEL * 2, wellD + CASE_BEVEL * 2, 0.1, THREE.Path));
      const caseGeo = new THREE.ExtrudeGeometry(caseShape, {
        depth: CASE_TOP - CASE_BEVEL * 2, bevelEnabled: true, bevelSize: CASE_BEVEL, bevelThickness: CASE_BEVEL,
        bevelSegments: 10, curveSegments: 48
      });
      caseGeo.rotateX(-Math.PI / 2);
      caseGeo.translate(0, CASE_BEVEL, 0);
      /* MITRED GRAIN. Extrude UVs run the grain along X everywhere, which is
         right for the front and back rails but runs ACROSS the side rails,
         where it reads as stripes. A real frame is four pieces mitred at the
         corners, each with the grain along its length, so every vertex in a
         side rail (decided by the diagonal, i.e. the mitre) gets its UV
         turned 90 degrees. The rails' outer faces are already right. */
      {
        const P = caseGeo.attributes.position, UV = caseGeo.attributes.uv, N = caseGeo.attributes.normal;
        for (let i = 0; i < P.count; i++) {
          const x = P.getX(i), z = P.getZ(i), ny = N.getY(i);
          if (Math.abs(ny) < 0.3) continue;            // walls keep theirs
          const side = Math.abs(x) - wellW / 2 > Math.abs(z) - wellD / 2;
          if (side) UV.setXY(i, z + 1.4 * Math.sign(x), x);
        }
        UV.needsUpdate = true;
      }
      const caseMesh = new THREE.Mesh(caseGeo, caseMat);
      caseMesh.name = 'bezel';
      caseMesh.castShadow = true; caseMesh.receiveShadow = true;
      board.add(caseMesh);

      /* the plate, in the same stone a shade deeper: what shows between the
         keys is a soft shadow, never a dark line */
      const plateMat = new THREE.MeshStandardMaterial({ name: 'plate', color: new THREE.Color('#a8896a').convertSRGBToLinear(), roughness: 0.8, metalness: 0 });
      const plateGeo = new THREE.ExtrudeGeometry(roundedShape(THREE, wellW + 0.02, wellD + 0.02, 0.1), { depth: PLATE_T, bevelEnabled: false, curveSegments: 16 });
      plateGeo.rotateX(-Math.PI / 2);
      const plate = new THREE.Mesh(plateGeo, plateMat);
      plate.position.y = PLATE_TOP - PLATE_T;
      plate.receiveShadow = true;
      board.add(plate);

      const caps = [];
      const hits = [];
      const keys = [];
      /* THE CAP FINISH. Round 7 removed a clearcoat because its reflection
         was of the old painted environment, a blur, and read as fake. With a
         real studio to reflect (round 8) a crisp clearcoat is what makes a
         cap look photographed, so it is back, over a satin body with a very
         fine grain bump (the coat itself stays smooth). */
      const pbt = (() => {
        const c = document.createElement('canvas'); c.width = c.height = 256;
        const g = c.getContext('2d');
        const img = g.createImageData(256, 256);
        for (let i = 0; i < img.data.length; i += 4) {
          const v = 118 + Math.random() * 20;
          img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
        }
        g.putImageData(img, 0, 0);
        const t = new THREE.CanvasTexture(c);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(6, 6);
        t.colorSpace = THREE.NoColorSpace;
        return t;
      })();
      const icons = {};
      await Promise.all([...new Set(ROWS.flat().map(k => k.icon).filter(Boolean))]
        .map(async slug => { icons[slug] = await loadIcon(ICON(slug)); }));
      // the legends are drawn in the page's own face; wait for it, or the
      // first visit bakes Helvetica into the caps for good
      try { await document.fonts.load(`600 40px ${FONT}`); } catch (e) {}

      ROWS.forEach((row, ri) => {
        const rowW = row.reduce((a, k) => a + (k.w || 1), 0) * U;
        let x = -rowW / 2;
        const z = (ri - (ROWS.length - 1) / 2) * U;
        row.forEach(k => {
          const w = k.w || 1;
          const cx = x + w * U / 2;
          const { geo, tw, td } = capGeometry(THREE, w, ri);
                    const mat = new THREE.MeshPhysicalMaterial({
            name: 'keycap-' + k.name, map: capTexture(THREE, k, k.icon ? icons[k.icon] : null, tw, td),
            roughness: 0.6, metalness: 0,
            // a thin, sharp clearcoat over a satin body: the reflection of the
            // studio's softboxes sits ON the cap with a soft sheen beneath,
            // which is how a lit keycap photographs
            // round 10: thinner and broader still. A sharp coat drew one
            // hard white line along every front fillet, which is what read
            // as cheap from the front: now a soft satin bloom instead
            clearcoat: 0.16, clearcoatRoughness: 0.42,
            bumpMap: pbt, bumpScale: 0.12, vertexColors: true
          });
          const cap = new THREE.Mesh(geo, mat);
          cap.name = 'cap-' + k.name;
          cap.castShadow = true; cap.receiveShadow = true;
          cap.position.set(cx, CAP_BASE, z);
          board.add(cap);

          // invisible, stationary hitbox: raycasting the moving caps causes hover feedback loops
          const hb = new THREE.Mesh(
            new THREE.BoxGeometry(w * U - 0.04, ROW_H[ri] + 0.3, U - 0.04),
            new THREE.MeshBasicMaterial({ visible: false })
          );
          hb.position.set(cx, CAP_BASE + (ROW_H[ri] + 0.3) / 2 - 0.05, z);
          hb.userData = { cap };
          board.add(hb);
          hits.push(hb);

          cap.userData = { key: k, off: 0, vel: 0 };
          caps.push(cap);
          keys.push(k);
          x += w * U;
        });
      });

      // the typing angle: front edge down, lifted so the front edge sits on the ground
      board.rotation.x = TILT;
      board.position.y = Math.sin(TILT) * caseD / 2;

      /* the shadow it sits in: a soft contact blob right under the case (the
         thing that stops a render floating) plus the key light's cast shadow */
      /* 2026-12-07, "more shadow all around it, more realistic": the
         contact blob alone only darkened a patch under the frame. A real
         object on a surface has TWO shadows besides the cast one: a tight,
         dark contact line hugging every edge (almost no light reaches
         there), and a wide, faint ambient halo spreading on all four sides
         (the sky is blocked over a big area). Both are soft canvases, both
         children of one group so pose() moves them together. */
      const softRect = (blurPx, pad, op) => {
        const c = document.createElement('canvas'); c.width = 512; c.height = 384;
        const g = c.getContext('2d');
        if ('filter' in g) g.filter = `blur(${blurPx}px)`;
        g.fillStyle = `rgba(0,0,0,${op})`;
        /* 2026-12-07: the margin must be at least 3x the blur on EVERY side,
           or the blur is cut by the canvas edge and the plane shows as a
           faint rectangle ("a weird box around the keyboard"). */
        g.beginPath();
        if (g.roundRect) g.roundRect(pad, pad, 512 - pad * 2, 384 - pad * 2, 40); else g.rect(pad, pad, 512 - pad * 2, 384 - pad * 2);
        g.fill();
        return new THREE.CanvasTexture(c);
      };
      const shadowMesh = (tex, sx, sz, op, y) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz),
          new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: op, depthWrite: false, color: 0x000000 }));
        m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = -1;
        return m;
      };
      const blob = new THREE.Group();
      const shadowScale = SMALL ? 0.5 : 1;
      // ambient halo: wide and faint, reaching well past every side
      const halo = shadowMesh(softRect(32, 104, 1), caseW * (SMALL ? 1.5 : 1.75), caseD * (SMALL ? 1.8 : 2.7), 0.34 * shadowScale, 0.0006);
      // the old contact patch, a touch fuller
      const body = shadowMesh(softRect(24, 76, 1), caseW * (SMALL ? 1.2 : 1.3), caseD * (SMALL ? 1.45 : 1.9), 0.36 * shadowScale, 0.0008);
      // contact line: hugs the footprint, dark, barely blurred
      const edge = shadowMesh(softRect(10, 30, 1), caseW * 1.08, caseD * 1.16, 0.42 * shadowScale, 0.001);
      blob.add(halo, body, edge);
      blob.userData.parts = [[halo, 0.34 * shadowScale], [body, 0.36 * shadowScale], [edge, 0.42 * shadowScale]];
      scene.add(blob);
      const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: SMALL ? 0 : 0.22 }));
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.y = -0.002;
      shadowPlane.receiveShadow = true;
      scene.add(shadowPlane);

      const self = this;
      const ray = new THREE.Raycaster();
      const ndc = new THREE.Vector2(-2, -2);
      let hoverName = '';
      const onMove = e => {
        const r = renderer.domElement.getBoundingClientRect();
        ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      };
      const onLeave = () => { ndc.set(-2, -2); };
      // a finger dragging across the board is SCROLLING the page, not
      // hovering it: only a mouse or pen moves the highlight
      this.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') onMove(e); });
      this.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') onLeave(); });
      // a press: a deeper travel and a full click. On touch there is no hover,
      // so a tap IS the hover — it selects the key, then lets go a moment later.
      let stuck = null;   // touch: the key a tap left selected
      let pressedAt = 0, pressSounded = false;
      const press = e => {
        onMove(e);
        pressedAt = performance.now();
        /* the click sounds HERE, inside the gesture, not a frame later from
           the loop: that is the moment the browser lets audio start, and it
           means a tap on a key that was never hovered still clicks */
        ray.setFromCamera(ndc, camera);
        const hit = ray.intersectObjects(hits, false)[0];
        pressSounded = !!hit;
        if (pressSounded) Sound.click(1, 0.95);
        /* ON A PHONE THE KEY STAYS DOWN until another key is tapped (a tap on
           the board's empty space lets it go). It is locked to the CAP, not to
           the tap's position: the camera orbits as the page scrolls, so a
           fixed point would slide onto a neighbouring key or off the board. */
        stuck = e.pointerType === 'touch' && hit ? hit.object.userData.cap : null;
        pump();
      };
      /* TOUCH PRESSES ON A TAP, NOT ON CONTACT. Pressing on pointerdown meant
         every swipe that happened to START on the keyboard clicked a key and
         lit it up on its way past. A touch now presses on pointerup, and only
         if the finger barely moved and lifted quickly; the browser fires
         pointercancel instead once it takes the gesture for a scroll. A
         touch pointerup is still a user activation, so the sound plays. */
      let tap = null;
      this.addEventListener('pointerdown', e => {
        if (e.pointerType === 'touch') { tap = { x: e.clientX, y: e.clientY, t: performance.now() }; return; }
        press(e);
      });
      this.addEventListener('pointerup', e => {
        if (e.pointerType !== 'touch' || !tap) return;
        const ok = Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 10 && performance.now() - tap.t < 500;
        tap = null;
        if (ok) press(e);
      });
      this.addEventListener('pointercancel', () => { tap = null; });

      board.updateMatrixWorld(true);
      const bbox = new THREE.Box3().setFromObject(board);
      const bsize = bbox.getSize(new THREE.Vector3());
      const bcenter = bbox.getCenter(new THREE.Vector3());
      const dir = new THREE.Vector3(0, 0.9, 1).normalize();

      /* ---------- scroll-driven camera ----------
         The camera swings through a shallow arc (±8°) as the section passes
         and drops a little at the ends, distance held so it never reads as a
         zoom. Nothing else moves: the assembly animation was cut (round 2). */
      const MAX_YAW = 0.14;
      const UP = new THREE.Vector3(0, 1, 0);
      const camDir = new THREE.Vector3();
      let camDist = 1;
      let orbit = 0, orbitTarget = 0;   // -1 .. 1

      function placeCamera() {
        const t = Math.max(-1, Math.min(1, orbit));
        camDir.copy(dir);
        camDir.y = dir.y * (1 - 0.12 * Math.abs(t));
        camDir.normalize().applyAxisAngle(UP, t * MAX_YAW);
        camera.position.copy(camDir).multiplyScalar(camDist).add(bcenter);
        camera.lookAt(bcenter);
      }

      const resize = () => {
        const w = this.clientWidth || 800, h = this.clientHeight || 520;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        const vFov = camera.fov * Math.PI / 180;
        const elev = Math.asin(dir.y);
        const projH = bsize.z * Math.sin(elev) + bsize.y * Math.cos(elev);
        const distV = projH / (2 * Math.tan(vFov / 2));
        const distH = (bsize.x / 2) / (Math.tan(vFov / 2) * camera.aspect);
        // the side margin is tighter than the top one: on a phone the board
        // is width-bound, and six keys across leave no pixels to waste
        // desktop has room to spare: the board sits smaller in its frame there
        camDist = Math.max(distV * 1.18, distH * 1.05) * (camera.aspect > 1.2 ? 1.28 : 1);
        placeCamera();
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
      };

      /* p is 0..1 across the section's pass through the viewport; the swing
         is centred on it so the keyboard is square-on as it sits mid-screen. */
      /* ARRIVING AND LEAVING (round 9). Not the rejected assembly: the board
         is always whole. It rises into place from below, turning and laying
         back as it comes (a product reveal), settled by p .46 when it is
         centred; and as the Contact painting dissolves over it (p .52-.66)
         it lifts and turns away. Its ground shadow fades while it is up.
         Both are eased in the loop like the orbit, so a flick is smooth. */
      const REDUCE = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      let inA = 0, inT = 0, outA = 0, outT = 0, firstPose = true;
      function pose() {
        const a = smooth(inA), b = smooth(outA);
        /* it SETTLES onto its shadow from just above, never rises from
           below: rising meant starting 0.9 under the ground, where the case
           cut through the shadow plane and the frame's bottom edge (round 10,
           "a glitch on its shadow") */
        board.rotation.y = 0.42 * a - 0.3 * b;
        board.rotation.x = TILT + 0.22 * a - 0.16 * b;
        board.scale.setScalar(1 - 0.07 * a - 0.05 * b);
        /* 2026-12-07: IT NEVER LEAVES THE GROUND. Any lift opened a gap
           between the frame and its shadow ("it separates, there is a gap",
           reported twice), however the shadow was faded. The board now only
           turns, tilts and shrinks, and is re-seated every frame so its
           lowest corner touches y = 0. Euler XYZ = yaw inside the tilt, so
           the lowest bottom-face point is the corner furthest forward after
           the yaw: y = -sin(tilt) * s * (W/2 |sin yaw| + D/2 cos yaw). */
        const ry = board.rotation.y;
        board.position.y = Math.sin(board.rotation.x) * board.scale.x *
          (caseW / 2 * Math.abs(Math.sin(ry)) + caseD / 2 * Math.cos(ry));
        const up = Math.max(a, b);
        /* THE CONTACT SHADOW FOLLOWS THE BOARD (2026-12-06). It used to be a
           flat patch fixed on the floor at the resting pose, so as the board
           lifted and turned while scrolling, the key light's real cast shadow
           turned with it and this one did not: two shadows out of line, the
           "offset". It now turns with the board, slides to where the key light
           actually throws it (the light is at (0.4, 10, 2.4), so every unit of
           lift moves the shadow -0.04 in x and -0.24 in z), and spreads as the
           board rises, the way a soft shadow does. */
        blob.position.set(board.position.x, 0, board.position.z);
        blob.rotation.y = board.rotation.y;
        blob.scale.setScalar(board.scale.x);
        /* the board is always seated now, so the shadows stay at full
           strength; they only soften a touch while it is turned away */
        for (const [m, o] of blob.userData.parts) m.material.opacity = o * (1 - 0.25 * up);
        shadowPlane.material.opacity = (SMALL ? 0 : 0.22) * (1 - 0.25 * up);
      }
      this.setOrbit = p => {
        const next = Math.max(-1, Math.min(1, (p - 0.5) * 2));
        const ni = REDUCE ? 0 : 1 - smooth((p - 0.18) / 0.28);
        const no = REDUCE ? 0 : SMALL
          ? smooth((p - 0.72) / 0.28)
          : smooth((p - 0.52) / 0.14);
        if (firstPose) {
          // the first report is where the page already is: start there
          firstPose = false; inA = inT = ni; outA = outT = no; orbit = orbitTarget = next;
          pose(); placeCamera(); settle = 3; pump(); return;
        }
        if (Math.abs(next - orbitTarget) < 0.0005 && Math.abs(ni - inT) < 0.0005 && Math.abs(no - outT) < 0.0005) return;
        orbitTarget = next; inT = ni; outT = no;
        pump();
      };

      let settle = 0;
      /* NO DARK VERSION (round 5). Three dark keyboards were tried and all
         rejected: backlit ("awful"), smoked dusk caps ("haunted"), ivory caps
         ("still bad"). The dark page shows exactly the light keyboard, lit the
         same way. applyTheme stays because script.js calls it on themechange;
         it only forces a redraw. Do not add a dark variant back. */
      /* DIMMER IN DARK (2026-12-06, "too bright in dark mode"). Still the
         same keyboard, the same lights and the same colours: only the
         exposure comes down, as a camera would in a dim room, so it sits in
         the dark page instead of glowing out of it. */
      const exposureFor = n => (n === 'dark' ? 0.76 : 0.95);
      renderer.toneMappingExposure = exposureFor(document.documentElement.getAttribute('data-theme'));
      this.applyTheme = (name, draw) => {
        renderer.toneMappingExposure = exposureFor(name);
        if (draw !== false) { settle = 3; pump(); }
      };
      buildEnv();
      // lower than a metal case needed: on plastic a strong environment fills
      // every face equally and the keys lose their form
      scene.environmentIntensity = 0.55;

      let pendCap = null, pendSince = 0, missSince = 0, hoverCap = null;
      const DWELL = 70;    // ms a new key must stay under the pointer before it wins
      const FORGIVE = 110; // ms of gap-misses tolerated before hover clears

      function layout() {
        caps.forEach(c => { c.position.y = CAP_BASE + c.userData.off; });
      }
      resize();
      new ResizeObserver(resize).observe(this);

      let onScreen = false;
      const io = new IntersectionObserver(es => {
        es.forEach(e => { onScreen = e.isIntersecting; });
        Sound.keepAlive(onScreen);
        if (onScreen) pump();
      }, { threshold: [0, 0.35, 0.6, 0.85], rootMargin: '15% 0px' });
      io.observe(this);

      // the loop is only alive while the keyboard is actually on screen and
      // the tab is visible; anything that can start motion calls pump()
      let looping = false;
      const shouldRun = () => onScreen && !document.hidden;
      function pump() {
        if (looping || !shouldRun()) return;
        looping = true;
        self._raf = requestAnimationFrame(tick);
      }
      document.addEventListener('visibilitychange', pump);
      this.addEventListener('pointermove', pump);

      function tick() {
        if (!shouldRun()) { looping = false; return; }
        const now = performance.now();
        let moving = false;

        // the camera eases toward the scroll's target rather than snapping,
        // so a flicked scroll still produces a smooth move
        const ease = (v, to, k) => Math.abs(to - v) > 0.0006 ? v + (to - v) * k : to;
        if (orbit !== orbitTarget) {
          orbit = ease(orbit, orbitTarget, 0.11);
          placeCamera();
          moving = true;
        }
        if (inA !== inT || outA !== outT) {
          inA = ease(inA, inT, 0.09); outA = ease(outA, outT, 0.09);
          pose();
          moving = true;
        }

        ray.setFromCamera(ndc, camera);
        const hit = ray.intersectObjects(hits, false)[0];
        const hitCap = hit ? hit.object.userData.cap : null;
        if (stuck) { hoverCap = stuck; pendCap = null; missSince = 0; }
        else if (hitCap) {
          missSince = 0;
          if (hitCap === hoverCap) { pendCap = null; }
          else if (hitCap === pendCap) {
            if (now - pendSince >= DWELL) { hoverCap = hitCap; pendCap = null; }
          } else { pendCap = hitCap; pendSince = now; }
        } else if (hoverCap) {
          pendCap = null;
          if (!missSince) missSince = now;
          else if (now - missSince > FORGIVE) { hoverCap = null; missSince = 0; }
        }
        const name = hoverCap ? hoverCap.userData.key.name : '';
        if (name !== hoverName) {
          hoverName = name;
          if (name) Sound.tick(1, 1);
          self.dispatchEvent(new CustomEvent('techhover', { detail: { name }, bubbles: true }));
        }

        const pressing = now - pressedAt < 160;
        if (pressing && hoverCap && !hoverCap.userData.pressed && !pressSounded) Sound.click(1, 0.95);
        if (pressing) moving = true;
        // keys travel on a spring: quick down, a hint of overshoot coming back
        caps.forEach(c => {
          const u = c.userData;
          u.pressed = pressing && hoverCap === c;
          const target = hoverCap === c ? -(u.pressed ? PRESS_DIP : HOVER_DIP) : 0;
          // stiffer and less damped: the key snaps down and rebounds like a
          // switch, rather than easing
          u.vel = u.vel * 0.5 + (target - u.off) * 0.42;
          u.off += u.vel;
          if (Math.abs(u.vel) > 0.0002 || Math.abs(target - u.off) > 0.0002) moving = true;
          else { u.off = target; u.vel = 0; }
        });
        if (moving) layout();
        if (moving) settle = 3;
        if (settle > 0) { renderer.render(scene, camera); settle--; }
        self._raf = requestAnimationFrame(tick);
      }
      /* REFRESHED IN STACK OR CONTACT (round 12). The board boots lazily,
         after script.js's onScroll has already run, and setOrbit was only
         ever called by the NEXT scroll event, so a refresh left it square-on
         and centred until you scrolled, when it snapped to its real pose
         ("it gets prominent as I scroll"). Take the pose from where the page
         is now, with the same formula script.js uses. */
      {
        const sec = this.closest('#stack') || this.parentElement;
        const r = sec.getBoundingClientRect(), vh = window.innerHeight || 1;
        this.setOrbit(Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height))));
      }
      layout();
      placeCamera();
      renderer.render(scene, camera);
      this._cleanup = () => {
        io.disconnect();
        cancelAnimationFrame(this._raf);
        renderer.dispose();
      };
    }
    disconnectedCallback() { if (this._cleanup) this._cleanup(); }
  }

  if (!customElements.get('tech-keyboard')) customElements.define('tech-keyboard', TechKeyboard);
})();
