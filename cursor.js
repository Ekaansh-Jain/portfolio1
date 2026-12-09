/* The cursor: an ink dot with a soft comet of echoes behind it.

   - Desktop only: a fine, hovering pointer. Phones and tablets keep the system
     cursor (there is none) and this file returns before touching the page.
   - The native cursor is hidden by `html.cur-on`, which is only set once this
     script has run, so a failed script never leaves the page without a pointer.
   - The head sits exactly on the pointer; each echo eases toward the one ahead
     of it. Movement is transform-only, written once per frame inside rAF, and
     the loop PARKS as soon as the chain has caught up — no idle rAF, ever
     (see scroll-perf-budget). Nothing here reads layout.
   - Reduced motion and the low tier get the dot alone, no echoes.
   - Text fields and the pull cord keep their native cursors (I-beam, grab). */
(() => {
  const cap = window.__cap || {};
  const mq = q => window.matchMedia && matchMedia(q).matches;
  if (!mq('(hover: hover) and (pointer: fine)') || cap.coarse) return;

  const reduce = mq('(prefers-reduced-motion: reduce)');
  const N = 5;                       // echoes
  const EASE = 0.34;                 // per 60Hz frame; made frame-rate independent below

  const HOVER = 'a[href],button:not([disabled]),[role="button"],summary,label[for],' +
                '.macwin-shot,.track-track,.pcard,.dock-app,#case-dot-close,.dot:not(.case-win .dot)';
  const NATIVE = '#cord canvas,.cord-btn,input,textarea,select,[contenteditable=""],[contenteditable="true"]';

  const root = document.documentElement;
  const el = document.createElement('div');
  el.id = 'cur';
  el.setAttribute('aria-hidden', 'true');
  const trail = [];
  for (let i = 0; i < N; i++) {
    const t = document.createElement('i');
    t.className = 'cur-t';
    el.appendChild(t);
    trail.push({ el: t, x: 0, y: 0 });
  }
  const head = document.createElement('i');
  head.className = 'cur-h';
  head.innerHTML = '<b class="cur-lens"></b><b class="cur-dot"></b>';
  el.appendChild(head);
  document.body.appendChild(el);
  root.classList.add('cur-on');

  let echoes = !reduce && !root.classList.contains('tier-low');
  const setEchoes = on => { echoes = on; el.classList.toggle('no-trail', !on); };
  setEchoes(echoes);
  if (cap.onTier) cap.onTier(() => { if (root.classList.contains('tier-low')) setEchoes(false); });

  let px = 0, py = 0;                // latest pointer
  let seen = false, raf = 0, last = 0;

  const place = (node, x, y) => { node.style.transform = `translate3d(${x}px,${y}px,0)`; };

  function frame(now) {
    raf = 0;
    const dt = last ? Math.min(64, now - last) : 16.67;
    last = now;
    place(head, px, py);
    if (!echoes) { last = 0; return; }
    const k = 1 - Math.pow(1 - EASE, dt / 16.67);
    let lx = px, ly = py, moving = false;
    for (let i = 0; i < N; i++) {
      const t = trail[i];
      t.x += (lx - t.x) * k;
      t.y += (ly - t.y) * k;
      if (Math.abs(lx - t.x) > 0.1 || Math.abs(ly - t.y) > 0.1) moving = true;
      else { t.x = lx; t.y = ly; }
      place(t.el, t.x, t.y);
      lx = t.x; ly = t.y;
    }
    if (moving) raf = requestAnimationFrame(frame);
    else last = 0;                   // parked: the chain sits under the head
  }
  const pump = () => { if (!raf) raf = requestAnimationFrame(frame); };

  function show(on) { el.classList.toggle('show', on); }

  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') { show(false); return; }
    px = e.clientX; py = e.clientY;
    if (!seen) {                     // first sighting: start the chain where the pointer is
      seen = true;
      for (const t of trail) { t.x = px; t.y = py; place(t.el, px, py); }
    }
    show(!el.classList.contains('native'));
    pump();
  }, { passive: true });

  // what the pointer is over: delegation on pointerover, no hit-testing per move
  addEventListener('pointerover', e => {
    if (e.pointerType === 'touch') return;
    const t = e.target instanceof Element ? e.target : null;
    const native = !!(t && t.closest(NATIVE));
    el.classList.toggle('native', native);
    el.classList.toggle('hover', !native && !!(t && t.closest(HOVER)));
    if (seen) show(!native);
  }, { passive: true });

  addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') { show(false); return; }
    el.classList.add('down');
  }, { passive: true });
  addEventListener('pointerup', () => el.classList.remove('down'), { passive: true });

  // leaving the window fires no further pointermove: hide rather than strand the dot
  document.addEventListener('mouseout', e => { if (!e.relatedTarget) show(false); });
  addEventListener('blur', () => { show(false); el.classList.remove('down'); });

  // Contact is dark in BOTH themes, so over it the ink turns to the light end.
  // Its .live class (script.js) is the signal; watching a class costs nothing per frame.
  const scene = document.querySelector('.contact-scene');
  if (scene && window.MutationObserver) {
    const sync = () => el.classList.toggle('on-dark', scene.classList.contains('live'));
    new MutationObserver(sync).observe(scene, { attributes: true, attributeFilter: ['class'] });
    sync();
  }
})();
