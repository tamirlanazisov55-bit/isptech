// 07 Hotfire: real footage of the HyNOx 22A firing as a frame sequence (assets/img/hotfire/{l,s}/00–59.webp).
// Scroll drives it (0..1): the chamber lights up, the nozzle glows through, the scale below fills to 50.000.
// Neighbouring frames are cross-faded, so 60 frames play smoothly at any scroll speed.
(() => {
  const sec = document.querySelector('.hotfire'); if (!sec) return;
  const c = sec.querySelector('.hotfire__gl'), x = c.getContext('2d'), num = sec.querySelector('[data-hotfire-num]');
  const N = 60, total = 50000, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const seg = (p, a, b) => { const t = Math.min(1, Math.max(0, (p - a) / (b - a))); return t * t * (3 - 2 * t); };

  // ---- frames: load coarse to fine, so scrubbing works before everything has arrived
  const set = innerWidth < 768 ? 's' : 'l', frames = [];
  const load = i => new Promise(done => {
    const im = new Image(); im.decoding = 'async';
    im.onload = () => { frames[i] = im; dirty = true; done(); }; im.onerror = done;
    im.src = `assets/img/hotfire/${set}/${String(i).padStart(2, '0')}.webp`;
  });
  const order = [N - 1]; for (const step of [8, 4, 2, 1]) for (let i = 0; i < N; i += step) if (!order.includes(i)) order.push(i);
  let started = false;
  const start = () => { if (started) return; started = true; const next = () => { const i = order.shift(); if (i !== undefined) load(i).then(next); }; for (let k = 0; k < 6; k++) next(); };

  // ---- drawing
  let dirty = true, shown = -1;
  const near = (f, d) => { let i = d < 0 ? Math.floor(f) : Math.ceil(f); while (i >= 0 && i < N && !frames[i]) i += d; return i >= 0 && i < N ? i : -1; };
  const draw = p => {
    const w = c.clientWidth, h = c.clientHeight, narrow = w < 768;
    const vw = narrow ? w / .6 : Math.max(w, h * 1.25), vh = vw * 9 / 16; // the engine takes 31–91 % of the frame width, its axis is at 57 % of the height
    const vx = narrow ? -.31 * vw : w - vw, vy = h * (narrow ? .27 : .40) - .567 * vh;
    const k = Math.min(devicePixelRatio || 1, 2, Math.max(1, (narrow ? 1080 : 1920) / vw)), W = Math.round(w * k), H = Math.round(h * k);
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    x.setTransform(k, 0, 0, k, 0, 0); x.globalAlpha = 1; x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    const f = p * (N - 1); let a = near(f, -1), b = near(f, 1); if (a < 0) a = b; if (b < 0) b = a; if (a < 0) return;
    x.drawImage(frames[a], vx, vy, vw, vh);
    if (b !== a) { x.globalAlpha = (f - a) / (b - a); x.drawImage(frames[b], vx, vy, vw, vh); x.globalAlpha = 1; }
    // melt the frame edges into the black card where they are inside it
    const fade = vh * .2;
    for (const [y0, y1] of [[vy, vy + fade], [vy + vh, vy + vh - fade]]) {
      if (Math.min(y0, y1) + fade < 0 || Math.min(y0, y1) > h) continue;
      const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, Math.min(y0, y1) - 1, w, fade + 2);
    }
  };
  const paint = p => {
    if (!dirty && p === shown) return; dirty = false; shown = p;
    const n = seg(p, .03, .92);
    sec.style.setProperty('--fill', n.toFixed(4));
    num.textContent = (Math.round(total * n / 10) * 10).toLocaleString('de-DE');
    draw(Math.min(1, p / .92));
  };
  addEventListener('resize', () => { dirty = true; if (still) paint(1); });
  if (still) { load(N - 1).then(() => paint(1)); return; }

  const target = () => { const r = sec.getBoundingClientRect(), d = r.height - innerHeight; return d > 0 ? Math.min(1, Math.max(0, -r.top / d)) : 1; };
  let cur = 0, raf = 0, on = false, last = 0;
  const tick = now => {
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    const t = target(); cur += (t - cur) * (1 - Math.exp(-dt * 8)); if (Math.abs(t - cur) < .0004) cur = t;
    paint(cur); raf = on ? requestAnimationFrame(tick) : 0;
  };
  sec.classList.add('is-live'); paint(0);
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }).observe(sec);
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { start(); o.disconnect(); } }, { rootMargin: '250% 0px' }).observe(sec);
})();
