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
      const capMatFor = (k) => {
        if (!capMats[k.color]) {
          const m = new THREE.MeshStandardMaterial({
            name: 'keycap-' + k.name, color: new THREE.Color(k.color).convertSRGBToLinear(),
            roughness: capRough, metalness: 0.02
          });
          m.userData.base = k.color;   // applyTheme drives emissive from this
          capMats[k.color] = m;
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
          cap.add(legend);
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
        light: { env: 1.25, key: 1.25, keyColor: 0xffffff, rim: 0.35, deck: 0xdcdce2,
                 deckRough: 0.34, deckMetal: 0.90, capRough: 0.42, shadowR: 4, capEmit: 0 },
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
        dark:  { env: 1.00, key: 1.12, keyColor: 0xffe9c9, rim: 0.18, deck: 0x2b2b2d,
                 deckRough: 0.56, deckMetal: 0.0, capRough: 0.46, shadowR: 3.2, capEmit: 0.16 }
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
        for (const k in capMats) {
          const m = capMats[k];
          m.roughness = capRough;
          m.emissive.set(t.capEmit ? m.userData.base : 0x000000);
          m.emissiveIntensity = t.capEmit || 0;
        }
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

      // ripple-on-arrival: keys press in a wave outward from the deck's centre
      let ripple = -1;
      let rippleDone = false;
      let maxDist = 1;
      caps.forEach(c => {
        c.userData.rDist = Math.hypot(c.position.x - bcenter.x, c.position.z - bcenter.z);
        maxDist = Math.max(maxDist, c.userData.rDist);
      });
      // onScreen also GATES THE LOOP. tick() used to re-arm itself
      // unconditionally for the life of the page: it skips the draw when
      // nothing is moving, but it still ran a full raycast against every
      // keycap hitbox plus a per-cap position pass at 60fps — while the user
      // was reading the hero, the Experience copy, anything. That is main-
      // thread work competing with exactly the scroll this page is built on.
      let onScreen = false;
      const io = new IntersectionObserver(es => {
        es.forEach(e => {
          if (!e.isIntersecting) { rippleDone = false; onScreen = false; return; }
          onScreen = true;
          // fire once the keyboard is near the middle of the viewport, not at first sliver
          const r = e.boundingClientRect, vh = window.innerHeight || 1;
          const centred = Math.abs((r.top + r.height / 2) - vh / 2) < vh * 0.3;
          if (centred && !rippleDone) { rippleDone = true; ripple = 0; }
        });
        if (onScreen) pump();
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
        const name = hoverCap ? hoverCap.userData.key.name : '';
        if (name !== hoverName) {
          hoverName = name;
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
        if (ripple >= 0) {
          ripple += 0.019;
          if (ripple > 1.45) ripple = -1;
          moving = true;
        }
        caps.forEach(c => {
          let y = c.userData.baseY;
          if (hoverCap === c) y -= 0.11;
          if (ripple >= 0) {
            const ph = (ripple - (c.userData.rDist / maxDist) * 0.55) / 0.42;
            if (ph > 0 && ph < 1) y -= Math.sin(ph * Math.PI) * 0.26;
          }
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
