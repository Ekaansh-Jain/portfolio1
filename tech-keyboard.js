/* <tech-keyboard> — real three.js keyboard: extruded deck, beveled keycaps,
   canvas-textured legends (brand logo when one is available, otherwise the name).
   Emits a bubbling 'techhover' CustomEvent with {name} as the pointer moves. */
(() => {
  const THREE_URL = 'https://unpkg.com/three@0.184.0/build/three.module.js';
  const ICON = s => `https://cdn.jsdelivr.net/npm/simple-icons@13.11.0/icons/${s}.svg`;

  const ROWS = [
    [
      { name: 'Python',   w: 1, color: '#4B8BBE', icon: 'python' },
      { name: 'Java',     w: 1, color: '#E76F00', icon: 'openjdk' },
      { name: 'RAG',      w: 1, color: '#6E78E8' },
      { name: 'LLMs',     w: 1, color: '#A96FE0', short: 'LLM' }
    ],
    [
      { name: 'LangGraph', w: 1, color: '#2F9C7E', short: 'LG' },
      { name: 'LangChain', w: 1, color: '#1C8C6E', icon: 'langchain' },
      { name: 'RL',        w: 1, color: '#E06592' },
      { name: 'PyTorch',   w: 1, color: '#EE4C2C', icon: 'pytorch' }
    ],
    [
      { name: 'TensorFlow', w: 1, color: '#FF8F00', icon: 'tensorflow' },
      { name: 'FastAPI',    w: 1, color: '#00A79B', icon: 'fastapi' },
      { name: 'Multi-Agent Systems', w: 2, color: '#3AAFCE', short: 'MULTI-AGENT' }
    ]
  ];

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
    let ctx = null, noise = null, enabled = true, lastAt = 0, bus = null;
    try { enabled = localStorage.getItem('ej-sound') !== 'off'; } catch (e) {}
    const unlock = () => {
      if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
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
    };
    ['pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, unlock, { passive: true }));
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
    function gate(gap) {
      const now = ctx.currentTime;
      if (now - lastAt < gap) return -1;
      lastAt = now; return now + 0.005;
    }
    // a full press: click, bottom-out, release
    function click(vol = 1, pitch = 1) {
      if (!ready()) return;
      const t = gate(0.012); if (t < 0) return;
      const v = Math.min(1, vol) * rnd(0.85, 1.05) * 0.5, p = pitch * rnd(0.94, 1.06);
      burst(t, 2400 * p, 11000, 0.55 * v, 0.011);
      burst(t + 0.003, 90, 1500 * p, 1.0 * v, 0.045);
      ring(t + 0.003, 430 * p, 0.16 * v, 0.06);
      ring(t + 0.003, 1240 * p, 0.07 * v, 0.03);
      burst(t + rnd(0.078, 0.095), 3000 * p, 11000, 0.28 * v, 0.009);
    }
    // the cursor arriving on a key: just the stem being touched
    function tick(vol = 1, pitch = 1) {
      if (!ready()) return;
      const t = gate(0.03); if (t < 0) return;
      const v = Math.min(1, vol) * 0.22;
      burst(t, 2800 * pitch, 10000, 0.6 * v, 0.008);
      burst(t + 0.002, 200, 1800 * pitch, 0.4 * v, 0.02);
    }
    // a cap settling in its housing: a small, dry clack
    function rattle(vol = 1, pitch = 1) {
      if (!ready()) return;
      const t = gate(0.018); if (t < 0) return;
      const v = Math.min(1, vol) * rnd(0.6, 1) * 0.3, p = pitch * rnd(0.9, 1.15);
      burst(t, 1900 * p, 9000, 0.5 * v, 0.009);
      burst(t + 0.002, 150, 1400 * p, 0.6 * v, 0.022);
    }
    return {
      click, tick, rattle,
      get enabled() { return enabled; },
      set(on) { enabled = on; try { localStorage.setItem('ej-sound', on ? 'on' : 'off'); } catch (e) {} unlock(); }
    };
  })();
  window.__kbSound = Sound;

  const GAP = 0.07, DEPTH = 1.0, PITCH = 1.1, CAP_H = 0.4, DECK_H = 0.3;
  const DECK_BEVEL = 0.055, CAP_BEVEL = 0.04;
  const DECK_TOP = DECK_H + DECK_BEVEL * 2;

  function roundedShape(THREE, w, h, r) {
    const s = new THREE.Shape();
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

  function loadIcon(url) {
    return new Promise(res => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => res(img);
      img.onerror = () => res(null);
      img.src = url;
    });
  }

  function legendCanvas(THREE, key, img) {
    const PX = 512;
    const c = document.createElement('canvas');
    c.width = Math.round(PX * key.w);
    c.height = PX * DEPTH;
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (img) {
      const size = Math.min(c.height * 0.62, c.width * 0.68);
      const t = document.createElement('canvas');
      t.width = t.height = Math.round(size);
      const tg = t.getContext('2d');
      tg.drawImage(img, 0, 0, t.width, t.height);
      tg.globalCompositeOperation = 'source-in';
      tg.fillStyle = '#ffffff';
      tg.fillRect(0, 0, t.width, t.height);
      g.drawImage(t, (c.width - size) / 2, c.height * 0.5 - size / 2);
    } else {
      const label = key.short || key.name;
      g.fillStyle = '#ffffff';
      g.font = `600 ${Math.round(PX * (label.length > 6 ? 0.15 : label.length > 3 ? 0.24 : 0.32))}px "Instrument Sans", Helvetica, Arial, sans-serif`;
      g.fillText(label, c.width / 2, c.height / 2);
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
      const THREE = await import(THREE_URL);

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio * 1.5, 3));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.02;
      renderer.domElement.style.cssText = 'width:100%;height:100%;display:block';
      this.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(15, 1, 0.1, 100);
      camera.position.set(2.1, 4.5, 5.6);
      camera.lookAt(0, 0.25, 0);

      /* THE ENVIRONMENT IS THE THEME. For a metal there is no diffuse colour at
         all — everything you see is reflection — so the environment map IS the
         deck's appearance, and a dark room is a DIFFERENT ROOM, not the same
         room turned down. Dimming `environmentIntensity` (which is what the
         first attempt did) leaves a metal with nothing to reflect, and a metal
         with nothing to reflect resolves to a flat grey fill. That is what read
         as cheap.
         So both themes get their own map, same structure, different values: a
         vertical gradient for the room, plus elliptical pools for the sources.
         Light is a photo studio — white, two soft boxes. Dark is a room with a
         single warm lamp above and a faint cool bounce off the floor, which is
         what gives the deck a few distinct catches instead of a uniform sheen.
         Rebuilt on `themechange`; the PMREM pass is the one expensive thing in
         a theme flip and it happens under the blackout, where it cannot be seen. */
      const ENV = {
        light: {
          stops: [[0, '#ffffff'], [0.46, '#f2f2f6'], [0.56, '#d4d4dc'], [1, '#9a9aa4']],
          pools: [[20, 40, 18, 30, 'rgba(255,255,255,.95)'], [50, 74, 12, 22, 'rgba(255,255,255,.6)']]
        },
        dark: {
          // lifted off absolute black: this gradient is the room's ambient fill,
          // and at #0d0b09 there was effectively none — the caps were lit by the
          // key light alone, which is what made them read as dull and muddy.
          // A dark room is dim, not a void.
          stops: [[0, '#241f18'], [0.44, '#15120f'], [0.58, '#0e0d0c'], [1, '#16161a']],
          // large and soft, not small and bright: you should not be able to read
          // the lamp's SHAPE in the deck. A legible reflection is what "too
          // metally" actually means — the fix is the light's shape and the
          // surface's roughness, never a dishonest metalness in between 0 and 1.
          pools: [[20, 42, 24, 38, 'rgba(255,214,158,.52)'], [46, 198, 26, 50, 'rgba(150,170,205,.08)']]
        }
      };
      let envRT = null;
      function buildEnv(name) {
        const cfg = ENV[name] || ENV.light;
        const c = document.createElement('canvas');
        c.width = 64; c.height = 256;
        const eg = c.getContext('2d');
        const grad = eg.createLinearGradient(0, 0, 0, 256);
        cfg.stops.forEach(([at, col]) => grad.addColorStop(at, col));
        eg.fillStyle = grad; eg.fillRect(0, 0, 64, 256);
        cfg.pools.forEach(([x, y, rx, ry, col]) => {
          eg.fillStyle = col;
          eg.beginPath(); eg.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); eg.fill();
        });
        const tex = new THREE.CanvasTexture(c);
        tex.mapping = THREE.EquirectangularReflectionMapping;
        tex.colorSpace = THREE.SRGBColorSpace;
        const pmrem = new THREE.PMREMGenerator(renderer);
        const rt = pmrem.fromEquirectangular(tex);
        // toggling the theme must not leak a render target per flip
        if (envRT) envRT.dispose();
        envRT = rt;
        scene.environment = rt.texture;
        pmrem.dispose();
        tex.dispose();
      }

      const key = new THREE.DirectionalLight(0xffffff, 1.25);
      key.position.set(0, 10, 3.2);
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      key.shadow.camera.left = -5; key.shadow.camera.right = 5;
      key.shadow.camera.top = 5; key.shadow.camera.bottom = -5;
      key.shadow.radius = 4;
      key.shadow.bias = -0.0004;
      key.shadow.normalBias = 0.03;
      scene.add(key);
      const rim = new THREE.DirectionalLight(0xdfe8ff, 0.35);
      rim.position.set(5.5, 2.6, -5.5);
      scene.add(rim);

      const board = new THREE.Group();
      board.name = 'keyboard';
      scene.add(board);

      const rowW = ROWS.map(r => r.reduce((a, k) => a + k.w, 0) + GAP * (r.length - 1));
      const deckW = Math.max(...rowW) + 0.4;
      const deckD = ROWS.length * PITCH + 0.34;

      const deckMat = new THREE.MeshStandardMaterial({ name: 'anodised', color: 0xdcdce2, roughness: 0.34, metalness: 0.55 });
      const deckGeo = new THREE.ExtrudeGeometry(roundedShape(THREE, deckW, deckD, 0.22), {
        depth: DECK_H, bevelEnabled: true, bevelSize: 0.055, bevelThickness: 0.055, bevelSegments: 6, curveSegments: 32
      });
      deckGeo.rotateX(-Math.PI / 2);
      deckGeo.translate(0, DECK_BEVEL, 0);
      const deck = new THREE.Mesh(deckGeo, deckMat);
      deck.name = 'deck';
      deck.castShadow = true;
      deck.receiveShadow = true;
      board.add(deck);

      const capMats = {};
      // applyTheme() keeps this current; capMatFor reads it so a cap created
      // AFTER a theme has been applied is not born with the other theme's finish
      let capRough = 0.42;
      let capTheme = null;
      // a cap's colour for the current theme: its own pigment by day, smoked
      // plastic carrying a trace of that pigment by night
      const tintCap = (m) => {
        const t = capTheme;
        const base = new THREE.Color(m.userData.base).convertSRGBToLinear();
        if (t && t.capMix) base.lerp(new THREE.Color(t.capTint).convertSRGBToLinear(), t.capMix);
        m.color.copy(base);
        m.roughness = capRough;
        m.emissive.set(t && t.capEmit ? m.userData.base : 0x000000);
        m.emissiveIntensity = (t && t.capEmit) || 0;
      };
      const capMatFor = (k) => {
        if (!capMats[k.color]) {
          const m = new THREE.MeshStandardMaterial({
            name: 'keycap-' + k.name, color: new THREE.Color(k.color).convertSRGBToLinear(),
            roughness: capRough, metalness: 0.02
          });
          m.userData.base = k.color;
          capMats[k.color] = m;
          if (capTheme) tintCap(m);
        }
        return capMats[k.color];
      };
      const taper = (geo, h, amount) => {
        const p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const t = Math.min(1, Math.max(0, p.getY(i) / h));
          const f = 1 - amount * t * t * (3 - 2 * t);
          p.setX(i, p.getX(i) * f);
          p.setZ(i, p.getZ(i) * f);
        }
        p.needsUpdate = true;
        geo.computeVertexNormals();
        return geo;
      };
      const caps = [];
      const hits = [];
      // backlight: one soft radial sprite, tinted per key, sitting on the plate
      // under each cap. Additive, so in the dark it reads as light leaking out
      // around the cap's skirt; invisible in light mode.
      const glowTex = (() => {
        const c = document.createElement('canvas'); c.width = c.height = 128;
        const g = c.getContext('2d');
        const rg = g.createRadialGradient(64, 64, 8, 64, 64, 64);
        rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.5, 'rgba(255,255,255,.45)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
      })();
      const glows = [];
      const legends = [];
      const icons = {};
      await Promise.all([...new Set(ROWS.flat().map(k => k.icon).filter(Boolean))]
        .map(async slug => { icons[slug] = await loadIcon(ICON(slug)); }));

      ROWS.forEach((row, ri) => {
        let x = -rowW[ri] / 2;
        const z = -((ROWS.length - 1) / 2) * PITCH + ri * PITCH;
        row.forEach(k => {
          const cx = x + k.w / 2;
          const geo = new THREE.ExtrudeGeometry(roundedShape(THREE, k.w - 0.08, DEPTH - 0.08, 0.1), {
            depth: CAP_H, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 5, curveSegments: 24
          });
          geo.rotateX(-Math.PI / 2);
          taper(geo, CAP_H + CAP_BEVEL * 2, 0.17);
          const cap = new THREE.Mesh(geo, capMatFor(k));
          cap.name = 'cap-' + k.name;
          cap.castShadow = true;
          cap.receiveShadow = true;
          cap.position.set(cx, DECK_TOP + CAP_BEVEL, z);
          cap.userData = { key: k, baseY: DECK_TOP + CAP_BEVEL, targetY: DECK_TOP + CAP_BEVEL };
          board.add(cap);
          caps.push(cap);

          // invisible, stationary hitbox: raycasting the moving caps causes hover feedback loops
          const hb = new THREE.Mesh(
            new THREE.BoxGeometry(k.w - 0.02, CAP_H + 0.3, DEPTH - 0.02),
            new THREE.MeshBasicMaterial({ visible: false })
          );
          hb.position.set(cx, DECK_TOP + CAP_BEVEL + (CAP_H + 0.3) / 2 - 0.05, z);
          hb.userData = { cap: cap };
          board.add(hb);
          hits.push(hb);

          const legendGeo = new THREE.PlaneGeometry((k.w - 0.08) * 0.76, (DEPTH - 0.08) * 0.79);
          legendGeo.rotateX(-Math.PI / 2);
          const legend = new THREE.Mesh(legendGeo, new THREE.MeshBasicMaterial({
            map: legendCanvas(THREE, k, k.icon ? icons[k.icon] : null),
            transparent: true, depthWrite: false, toneMapped: false
          }));
          legend.name = 'legend-' + k.name;
          legend.position.set(0, CAP_H + CAP_BEVEL + 0.004, 0);
          legend.userData.base = k.color;
          cap.add(legend);
          legends.push(legend);

          const glowGeo = new THREE.PlaneGeometry(k.w + 0.55, DEPTH + 0.55);
          glowGeo.rotateX(-Math.PI / 2);
          const glow = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({
            map: glowTex, color: new THREE.Color(k.color), transparent: true, opacity: 0,
            blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
          }));
          glow.position.set(cx, DECK_TOP + 0.004, z);
          glow.visible = false;
          board.add(glow);
          glows.push(glow);
          x += k.w + GAP;
        });
      });

      const shadowPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(30, 30),
        new THREE.ShadowMaterial({ opacity: 0.2 })
      );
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
      this.addEventListener('pointermove', onMove);
      this.addEventListener('pointerleave', onLeave);
      // a press: a deeper travel and a full click. On touch there is no hover,
      // so a tap IS the hover — it selects the key, then lets go a moment later.
      let touchT = 0;
      this.addEventListener('pointerdown', e => {
        onMove(e);
        pressedAt = performance.now();
        if (e.pointerType !== 'mouse') { clearTimeout(touchT); touchT = setTimeout(onLeave, 1600); }
        pump();
      });
      let pressedAt = 0;

      board.updateMatrixWorld(true);
      const bbox = new THREE.Box3().setFromObject(board);
      const bsize = bbox.getSize(new THREE.Vector3());
      const bcenter = bbox.getCenter(new THREE.Vector3());
      const dir = new THREE.Vector3(0, 0.9, 1).normalize();

      /* ---------- scroll-driven camera move ----------
         The keyboard is a real 3D object, so the cinematic move available to it
         is the one a camera makes, not one CSS can fake: as the Stack section
         passes, the camera swings through a shallow arc around it and drops a
         little, so the keycaps' perspective actually changes rather than the
         whole render just sliding.

         Only the DIRECTION changes — camDist is computed once per resize from
         the base direction and held — so the keyboard never grows or shrinks
         underneath the move, which would read as a zoom rather than an orbit.
         The scroll position is pushed in from script.js (which is already
         reading section rects in its read phase) instead of this component
         measuring itself on every scroll. */
      const MAX_YAW = 0.14;      // radians, ~8deg either side
      const UP = new THREE.Vector3(0, 1, 0);
      const camDir = new THREE.Vector3();
      let camDist = 1;
      let orbit = 0, orbitTarget = 0;   // -1 .. 1

      function placeCamera() {
        const t = Math.max(-1, Math.min(1, orbit));
        camDir.copy(dir);
        // a touch lower at the ends of the swing, so the arc reads as a camera
        // craning round the object rather than a flat turntable spin
        camDir.y = dir.y * (1 - 0.12 * Math.abs(t));
        camDir.normalize().applyAxisAngle(UP, t * MAX_YAW);
        camera.position.copy(camDir).multiplyScalar(camDist).add(bcenter);
        camera.lookAt(bcenter.x, bcenter.y, bcenter.z);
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
        // held: the orbit must not change how big the keyboard reads
        camDist = Math.max(distV, distH) * 1.2;
        placeCamera();
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
      };
      resize();
      new ResizeObserver(resize).observe(this);

      /* p is 0..1 across the section's pass through the viewport; the swing is
         centred on it so the keyboard is square-on as it sits mid-screen. */
      this.setOrbit = p => {
        /* THE DROP IS TRIGGERED HERE TOO. The IntersectionObserver only reports
           at its thresholds, so a scroll that passed the middle of the screen
           between two of them never started the drop and the caps stayed
           parked out of frame: a board with no keys. Scroll position arrives
           here on every frame, so this check cannot be skipped. */
        if (p > 0.3 && p < 0.85 && typeof startDrop === 'function') startDrop();
        const next = Math.max(-1, Math.min(1, (p - 0.5) * 2));
        if (Math.abs(next - orbitTarget) < 0.0005) return;
        orbitTarget = next;
        pump();
      };

      let settle = 0;
      /* Dark mode changes the ROOM, not the keyboard. This is a real PBR
         render — an anodised deck reflecting an environment map, lit by a key
         and a rim — so the physically honest move when someone turns the light
         off is to dim the environment and warm the lamp, not to repaint the
         object. The deck goes to a dark anodised finish because that is what
         brushed aluminium looks like with nothing bright to reflect; the
         keycap colours are left completely alone, because they are the
         identity of the section.
         Three.js cannot see a CSS custom property, so script.js calls this on
         `themechange`. settle=3 + pump() forces frames: the loop is normally
         parked unless the section is on screen and something is moving. */
      /* ROUGHNESS AND METALNESS ARE PART OF THE THEME, not just colour. The deck
         is polished anodised aluminium at metalness .55 / roughness .34, which
         is right under a bright white environment — and badly wrong under a
         dim one, because a dark room turns a polished surface into a few hard
         specular streaks and nothing else. Reported as "too glossy".
         Dark therefore takes the finish down to a matte bead-blast (roughness
         .66, metalness .28) and drops the environment further, so the deck is
         lit by the lamp rather than by reflections. Keycaps go slightly matte
         too; their COLOURS are still never touched. */
      /* THE DECK STAYS A TRUE METAL IN BOTH THEMES. `metalness` is a material
         CLASS switch, not a shininess slider: a metal has no diffuse colour, a
         dielectric has diffuse plus a white specular, and values in between
         describe a material that does not exist. The first dark pass took it to
         .28, which is a half-plastic hybrid — and a half-plastic hybrid is
         exactly what "cheap" looks like. Appearance is controlled by ROUGHNESS
         and by the environment (above), never by metalness.
         Shadows go HARDER in dark, not softer: one lamp in a dark room casts a
         crisper shadow than a studio does, and that shadow is what stops the
         board floating off the page. */
      const THEME = {
        // light stays an aluminium board under a studio — it reads well and the
        // two themes are never seen at once, so "silver anodised by day, black
        // coated by night" is two plausible keyboards rather than a continuity
        // error anyone can catch
        // SILVER. Space grey was tried (round 7) and the user found it dull in
        // both themes: "earlier white was better". The edge against the white
        // page comes from a deeper contact shadow and the Turner behind it
        // instead, never from darkening the board.
        light: { env: 1.25, key: 1.25, keyColor: 0xffffff, rim: 0.35, deck: 0xdcdce2,
                 deckRough: 0.34, deckMetal: 0.90, capRough: 0.42, shadowR: 4, capEmit: 0,
                 capMix: 0, glow: 0, legendMix: 1, shadowOp: 0.34 }
        /* DARK IS A DIELECTRIC. Rougher metal was still metal, and metal in a
           dark room is all reflection — which is what "overly rendered" meant.
           `metalness: 0` is as physically valid as 1; it was only the hybrid in
           between that looked cheap, and a black keyboard case in real life IS
           coated plastic or powder-coated, not bare anodised aluminium.
           At metalness 0 the deck colour becomes real diffuse albedo instead of
           a reflection tint, so it holds its form under a dim lamp rather than
           dissolving into highlights.
           Caps go to PBT rather than ABS: roughness .55 is the fine matte
           texture of a good keycap, where .42 was the glossy injection-moulded
           look. Rim comes down again and the shadow softens — a hard rim and a
           crisp shadow are both "product render", not "keyboard on a desk". */
        /* THE CAPS ARE THE SUBJECT AND A DARK ROOM STILL LIGHTS ITS SUBJECT.
           They went dull because the room gave them almost nothing and the key
           light was doing all the work alone. Three lifts, none of which touch
           the deck's matte darkness:
             - key up, since the cap tops face the lamp and the deck mostly does not
             - roughness back to .46 — PBT is not dead matte, and that soft sheen
               is what gives a cap top its form and lets colour read
             - capEmit: a small self-lit term so the pigment stays SATURATED
               instead of going muddy as it darkens. Safe here specifically
               because the legends are separate unlit MeshBasicMaterial meshes,
               so emissive cannot tint the white logos. */
        // deck is blue-biased on purpose: the warm key light + warm env tint any
        // neutral albedo brown (measured ~120,105,88 from a 154,154,160 input),
        // so this is pre-corrected to land as an actual light grey on screen —
        // requested after the matte-anodised grey still read as near-black.
        /* DARK IS THE SAME KEYBOARD AT DUSK (2026-12-05, second pass). The
           backlit version (glowing legends, light leaking round the caps) was
           rejected as gaudy — "remove lights, keep it elegant". Nothing emits
           light now. Each cap is a deep, muted version of its own colour (the
           pigment pulled about halfway toward a warm near-black), legends are
           ivory ink rather than glowing white, the deck is a matte charcoal one
           step lighter than the page, and one soft overhead lamp does the
           lighting. Every surface is rough enough that nothing reads as shiny. */
        /* NO DARK VERSION (round 5). Three dark keyboards were tried and all
           rejected: backlit ("awful"), smoked dusk caps ("haunted"), ivory caps
           ("still bad"). The dark page now shows exactly the light keyboard,
           lit the same way: `THEME.dark` is deliberately absent, and applyTheme
           and buildEnv both fall back to light. Do not add one back. */
      };
      this.applyTheme = (name, draw) => {
        const t = THEME[name] || THEME.light;
        buildEnv(THEME[name] ? name : 'light');
        scene.environmentIntensity = t.env;
        key.shadow.radius = t.shadowR;
        key.intensity = t.key;
        key.color.set(t.keyColor);
        rim.intensity = t.rim;
        deckMat.color.set(t.deck);
        deckMat.roughness = t.deckRough;
        deckMat.metalness = t.deckMetal;
        capRough = t.capRough;
        capTheme = t;
        for (const k in capMats) tintCap(capMats[k]);
        legends.forEach(l => {
          // light: white legends. dark: the key's own colour, lifted toward white
          // so it reads as lit rather than printed
          l.material.color.set(t.legend || 0xffffff).lerp(new THREE.Color(l.userData.base), 1 - t.legendMix);
        });
        shadowPlane.material.opacity = t.shadowOp;
        // `draw` is false for the initial application below: pump() closes over
        // `looping`, which is not declared until further down, so calling it
        // here would throw on its temporal dead zone. Boot draws its own first
        // frame anyway — there is nothing to force this early.
        if (draw !== false) { settle = 3; pump(); }
      };
      this.applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light', false);

      let pendCap = null;
      let pendSince = 0;
      let missSince = 0;
      let hoverCap = null;
      const DWELL = 70;    // ms a new key must stay under the pointer before it wins
      const FORGIVE = 110; // ms of gap-misses tolerated before hover clears

      /* ---------- the board assembles itself ----------
         The deck is there first; the caps are held above the frame and DROP in,
         one after another in reading order, each landing with a small bounce and
         a click. It plays when the keyboard reaches the middle of the screen,
         and resets once you have scrolled back above it, so coming down again
         plays it again. Caps cast no shadow while parked out of frame, and each
         one's backlight comes on as it lands. */
      /* THE CAPS TREMBLE, THEY DO NOT FALL (round 4). The drop read as a gimmick.
         Now the board is whole from the start, and when it comes into view the
         caps settle in their housings: a few-hundredths-of-a-unit jitter that
         dies away in about half a second, rippling across the board in reading
         order, with a dry clack from some of them. */
      const TREMBLE = 0.55;      // seconds each cap shakes
      const REDUCE = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      let assembled = REDUCE;    // reduced motion: the board is simply there
      let dropStart = -1;        // performance.now() when the drop began, -1 idle
      let lastT = 0;
      caps.forEach((c, i) => {
        // reading order with a little human unevenness
        c.userData.delay = i * 13 + Math.random() * 40;
        c.userData.phase = Math.random() * 6.28;
        c.userData.lit = 1;
        c.userData.sound = i % 3 === 0;
      });
      function park() {
        if (REDUCE) return;
        assembled = false; dropStart = -1;
        caps.forEach(c => {
          c.position.y = c.userData.baseY; c.rotation.x = 0; c.rotation.z = 0;
          c.userData.down = false; c.userData.heard = false;
        });
        settle = 2;
      }
      park();
      let onScreen = false;
      let dropFallback = 0;
      function startDrop() {
        if (assembled || dropStart >= 0) return;
        dropStart = performance.now(); lastT = dropStart;
        pump();
      }
      const io = new IntersectionObserver(es => {
        es.forEach(e => {
          if (!e.isIntersecting) {
            onScreen = false;
            // scrolled back ABOVE the keyboard (it is now below the fold):
            // re-park, so the next arrival assembles it again
            if (e.boundingClientRect.top > 0) park();
            return;
          }
          onScreen = true;
          // fire once the keyboard is near the middle of the viewport, not at first sliver
          const r = e.boundingClientRect, vh = window.innerHeight || 1;
          const centred = Math.abs((r.top + r.height / 2) - vh / 2) < vh * 0.3;
          if (centred) startDrop();
        });
        if (onScreen) {
          pump();
          // fallback: never leave the board empty. If it has been on screen for
          // a beat and nothing has triggered the drop, drop anyway.
          clearTimeout(dropFallback);
          dropFallback = setTimeout(() => { if (onScreen) startDrop(); }, 1100);
        }
      }, { threshold: [0, 0.35, 0.6, 0.85], rootMargin: '15% 0px' });
      io.observe(this);

      // the loop is only alive while the keyboard is actually on screen and
      // the tab is visible; anything that can start motion calls pump() to
      // restart it (hover, the arrival ripple, a tab coming back to the front)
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
        ray.setFromCamera(ndc, camera);
        const hit = ray.intersectObjects(hits, false)[0];
        const hitCap = hit ? hit.object.userData.cap : null;
        if (hitCap) {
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
        const name = (assembled && hoverCap) ? hoverCap.userData.key.name : '';
        if (name !== hoverName) {
          hoverName = name;
          if (name) Sound.tick(1, 1);
          self.dispatchEvent(new CustomEvent('techhover', { detail: { name }, bubbles: true }));
        }
        let moving = false;
        // the camera eases toward the scroll's target rather than snapping to
        // it, so a flicked scroll still produces a smooth move
        if (Math.abs(orbitTarget - orbit) > 0.0006) {
          orbit += (orbitTarget - orbit) * 0.11;
          placeCamera();
          moving = true;
        } else if (orbit !== orbitTarget) {
          orbit = orbitTarget;
          placeCamera();
          moving = true;
        }
        if (!assembled && dropStart >= 0) {
          let done = true;
          caps.forEach(c => {
            const u = c.userData;
            if (u.down) return;
            done = false;
            const t = (now - dropStart - u.delay) / 1000;
            if (t < 0) return;
            if (t >= TREMBLE) {
              c.position.y = u.baseY; c.rotation.x = 0; c.rotation.z = 0; u.down = true;
              return;
            }
            if (!u.heard) { u.heard = true; if (u.sound) Sound.rattle(0.8, 0.9 + Math.random() * 0.3); }
            // a quick decaying shake: lift, a rock side to side, a nod
            const a = Math.exp(-t * 7.5) * (1 - t / TREMBLE);
            c.position.y = u.baseY + 0.05 * a * Math.abs(Math.sin(t * 44 + u.phase));
            c.rotation.z = 0.045 * a * Math.sin(t * 37 + u.phase);
            c.rotation.x = 0.03 * a * Math.sin(t * 29 + u.phase * 1.7);
          });
          moving = true;
          if (done) { assembled = true; dropStart = -1; }
        }
        glows.forEach((g, i) => {
          const want = (capTheme ? capTheme.glow : 0) * caps[i].userData.lit;
          if (Math.abs(g.material.opacity - want) > 0.003) {
            g.material.opacity += (want - g.material.opacity) * 0.12;
            g.visible = g.material.opacity > 0.003;
            moving = true;
          }
        });
        const pressing = now - pressedAt < 160;
        if (pressing && hoverCap && !hoverCap.userData.pressed) Sound.click(1, 0.95);
        caps.forEach(c => { c.userData.pressed = pressing && hoverCap === c; });
        if (pressing) moving = true;
        if (assembled) caps.forEach(c => {
          let y = c.userData.baseY;
          if (hoverCap === c) y -= c.userData.pressed ? 0.2 : 0.11;
          c.userData.targetY = y;
          const dy = c.userData.targetY - c.position.y;
          if (Math.abs(dy) > 0.0004) { c.position.y += dy * 0.24; moving = true; }
          else c.position.y = c.userData.targetY;
        });
        if (moving) settle = 3;
        if (settle > 0) { renderer.render(scene, camera); settle--; }
        self._raf = requestAnimationFrame(tick);
      }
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
