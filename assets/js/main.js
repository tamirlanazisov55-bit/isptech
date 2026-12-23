// Button labels in a span (for the hover blur-swap)
document.querySelectorAll('.btn, .tab, .post__go').forEach(b => [...b.childNodes].forEach(n => {
  if (n.nodeType !== 3 || !n.textContent.trim()) return;
  // soft-blur-in (pixel-point/animate-text spec, small-text variant): per character, 15ms stagger
  const t = n.textContent.trim(), sp = document.createElement('span');
  sp.className = 'btn__t'; sp.setAttribute('aria-label', t);
  [...t].forEach((ch, k) => { const c = document.createElement('span'); c.className = 'btn__c'; c.setAttribute('aria-hidden', 'true'); c.textContent = ch === ' ' ? '\u00a0' : ch; c.style.setProperty('--k', `${k * 15}ms`); sp.append(c); });
  b.style.setProperty('--tb', `${t.length * 15 + 120}ms`);
  n.replaceWith(sp);
}));

// Arrow icons in buttons become CSS-masked spans, so they take the text colour and animate with it
document.querySelectorAll('.btn > img[src*="arrow"], .icon-btn > img[src*="arrow"], .post__go > img[src*="arrow"]').forEach(img => {
  const s = document.createElement('span'); s.className = 'btn__arrow'; s.setAttribute('aria-hidden', 'true'); img.replaceWith(s);
});
// Slides driven by tabs: [data-slides=name] tabs -> [data-stage=name] [data-slide]
document.querySelectorAll('[data-stage]').forEach(st => {
  const name = st.dataset.stage;
  const slides = [...st.querySelectorAll('[data-slide]')];
  const tabs = [...document.querySelectorAll(`[data-slides="${name}"] [role=tab]`)];
  const bgs = name === 'products' ? [...document.querySelectorAll('.products__bg')] : [];
  const orbs = [...st.querySelectorAll('[data-orb]')];
  let i = 0;
  let k = 0, dir = 1; // k: unbounded step counter so orbs loop seamlessly
  const go = n => {
    const S = slides.length;
    let delta = (((n - i) % S) + S) % S;
    if (delta > S / 2) delta -= S;
    if (!delta) return;
    dir = delta > 0 ? 1 : -1;
    k += delta;
    i = ((k % S) + S) % S;
    const L = orbs.length, map = { 0: 0, 1: 1, 2: 2, [L - 2]: -2, [L - 1]: -1 };
    const place = () => orbs.forEach((o, j) => {
      const d = ((j - k) % L + L) % L;
      o.dataset.pos = map[d] ?? (dir > 0 ? 2 : -2);
    });
    if (name === 'products' && window.ISPOrbs) {
      window.ISPOrbs.go(delta, i);
      
      place();
    } else place();
    if (name === 'products') {
      // text slides in from the side the orbs move to
      const inc = slides[i], out = slides.find(x => x.classList.contains('is-active'));
      if (out && out !== inc) { out.style.setProperty('--sx', `${-dir * 48}px`); out.classList.remove('is-active'); }
      inc.style.transition = 'none'; inc.style.setProperty('--sx', `${dir * 48}px`); inc.offsetWidth; inc.style.transition = '';
      inc.style.setProperty('--sx', '0px'); inc.classList.add('is-active');
    } else slides.forEach((s, j) => s.classList.toggle('is-active', j === i));
    bgs.forEach((b, j) => b.classList.toggle('is-active', j === i));
    tabs.forEach((t, j) => t.setAttribute('aria-selected', j === i));
  };
  tabs.forEach((t, j) => t.addEventListener('click', () => go(j)));
  st.querySelector('[data-prev]')?.addEventListener('click', () => go(i - 1));
  st.querySelector('[data-next]')?.addEventListener('click', () => go(i + 1));
  swipe(st, d => go(i + d), () => {});
});

// Plain tabs (+ panels inside [data-tabpanels])
document.querySelectorAll('[data-tabs]:not([data-slides])').forEach(list => {
  const tabs = [...list.querySelectorAll('[role=tab]')];
  const host = list.closest('[data-tabpanels]');
  const panels = host ? [...host.querySelectorAll('[role=tabpanel]')] : [];
  tabs.forEach((t, i) => t.addEventListener('click', () => {
    tabs.forEach(x => x.setAttribute('aria-selected', x === t));
    panels.forEach((p, j) => { p.hidden = j !== i; if (j === i && p.querySelector('.pw')) { p.classList.remove('is-play'); void p.offsetWidth; p.classList.add('is-play'); } });
  }));
});
// Agility panels: heading and body appear word by word on tab switch (like the h2 reveal)
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) document.querySelectorAll('.whyus__panel').forEach(p => {
  let i = 0;
  const split = (el, step, base) => { const walk = n => [...n.childNodes].forEach(c => {
    if (c.nodeType === 3) { const f = document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) { f.append(' '); return; } const s = document.createElement('span'); s.className = 'pw'; s.textContent = w; s.style.setProperty('--wd', `${base + i++ * step}ms`); f.append(s); }); c.replaceWith(f); }
    else if (c.nodeType === 1) walk(c); }); walk(el); };
  const h = p.querySelector('.thesis'), t = p.querySelector('.text');
  h && split(h, 45, 0); const hb = i * 45; i = 0; t && split(t, 14, hb + 120);
});

// Drag / swipe / horizontal trackpad scroll for sliders
function swipe(el, onStep, onDrag) {
  let x0 = null, dx = 0, wheelLock = 0;
  el.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest('button,a')) return;
    x0 = e.clientX; dx = 0;
  });
  addEventListener('pointermove', e => {
    if (x0 === null) return;
    dx = e.clientX - x0;
    if (Math.abs(dx) > 6) { el.classList.add('is-drag'); onDrag(dx); }
  });
  addEventListener('pointerup', () => {
    if (x0 === null) return;
    el.classList.remove('is-drag');
    if (Math.abs(dx) > 50) onStep(dx < 0 ? 1 : -1); else onDrag(0);
    x0 = null;
  });
  el.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 12) return;
    e.preventDefault();
    const now = Date.now(); if (now - wheelLock < 700) return; wheelLock = now;
    onStep(e.deltaX > 0 ? 1 : -1);
  }, { passive: false });
  el.addEventListener('dragstart', e => e.preventDefault());
}

// Native horizontal scrollers (benefits, quotes): smooth trackpad/touch, snap, mouse drag, arrows
function scroller(root, sc, items, onActive) {
  const prev = root.querySelector('[data-prev]'), next = root.querySelector('[data-next]');
  const max = () => sc.scrollWidth - sc.clientWidth;
  const idx = () => {
    let best = 0, d = 1e9;
    items.forEach((it, j) => { const dd = Math.abs(it.offsetLeft - items[0].offsetLeft - sc.scrollLeft); if (dd < d) { d = dd; best = j; } });
    return sc.scrollLeft >= max() - 2 ? items.length - 1 : best;
  };
  const to = j => {
    j = Math.max(0, Math.min(items.length - 1, j));
    sc.scrollTo({ left: Math.min(max(), items[j].offsetLeft - items[0].offsetLeft), behavior: 'smooth' });
  };
  const sync = () => {
    prev.disabled = sc.scrollLeft <= 2;
    root.classList.toggle('is-scrolled', sc.scrollLeft > 2);
    next.disabled = sc.scrollLeft >= max() - 2;
    onActive && onActive(idx());
  };
  const offs = () => {
    const m = max(), st = items[1] ? items[1].offsetLeft - items[0].offsetLeft : m;
    const o = items.map(it => it.offsetLeft - items[0].offsetLeft).filter(x => x < m - st * .5);
    return [...o, m];
  };
  prev.addEventListener('click', () => { const o = offs().filter(x => x < sc.scrollLeft - 4); sc.scrollTo({ left: o.length ? o[o.length - 1] : 0, behavior: 'smooth' }); });
  next.addEventListener('click', () => { const o = offs().find(x => x > sc.scrollLeft + 4); sc.scrollTo({ left: o ?? max(), behavior: 'smooth' }); });
  sc.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true });
  addEventListener('resize', sync);
  // mouse drag (touch & trackpad are native)
  let x0 = null, s0 = 0, moved = false;
  sc.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    x0 = e.clientX; s0 = sc.scrollLeft; moved = false;
  });
  addEventListener('pointermove', e => {
    if (x0 === null) return;
    const dx = e.clientX - x0;
    if (!moved && Math.abs(dx) > 5) { moved = true; sc.classList.add('is-drag'); }
    if (moved) sc.scrollLeft = s0 - dx;
  });
  addEventListener('pointerup', () => {
    if (x0 === null) return;
    x0 = null;
    if (moved) { const j = idx(); sc.classList.remove('is-drag'); to(j); }
  });
  sc.addEventListener('dragstart', e => e.preventDefault());
  sync();
}
document.querySelectorAll('[data-carousel]').forEach(root => {
  const sc = root.querySelector('.carousel');
  const items = [...sc.querySelector('[data-track]').children];
  scroller(root, sc, items, root.classList.contains('hardware') ? i => items.forEach((it, j) => it.classList.toggle('is-active', j === i)) : null);
});

// Dotted icons: inline the SVG so each dot can pulse (diagonal wave)
const DOT_ICONS = '.feature img, .benefit > img, .btn img, .post__go img, .icon-btn img, .stage__arrow img';
const svgCache = {};
document.querySelectorAll(DOT_ICONS).forEach(async img => {
  const src = img.getAttribute('src');
  if (!src || !src.endsWith('.svg')) return;
  try {
    svgCache[src] ??= fetch(src).then(r => r.text());
    const doc = new DOMParser().parseFromString(await svgCache[src], 'image/svg+xml');
    const svg = doc.documentElement;
    const circles = [...svg.querySelectorAll('circle')];
    if (circles.length < 4) return;
    const vb = (svg.getAttribute('viewBox') || '0 0 24 24').split(/\s+/).map(Number);
    const span = vb[2] + vb[3];
    circles.forEach(c => {
      const k = (+c.getAttribute('cx') + +c.getAttribute('cy')) / span;
      c.style.setProperty('--d', `${(k * 1.6 - 1.6).toFixed(2)}s`);
      c.style.setProperty('--i', `${(+c.getAttribute('cx') / vb[2] * .3).toFixed(3)}s`);
    });
    svg.querySelectorAll('[clip-path]').forEach(n => n.removeAttribute('clip-path'));
    svg.querySelectorAll('clipPath').forEach(n => n.remove());
    svg.removeAttribute('style');
    svg.classList.add('dots');
    svg.setAttribute('aria-hidden', 'true');
    if (img.style.cssText) svg.style.cssText = img.style.cssText;
    img.replaceWith(document.importNode(svg, true));
  } catch (e) { /* keep the <img> */ }
});

// Sliding selection pill in tab groups
document.querySelectorAll('.tabs[role=tablist]').forEach(list => {
  const pill = document.createElement('span');
  pill.className = 'tabs__pill';
  list.prepend(pill);
  list.classList.add('has-pill');
  const place = () => {
    const t = list.querySelector('[aria-selected=true]');
    if (!t) return;
    pill.style.width = t.offsetWidth + 'px';
    pill.style.height = t.offsetHeight + 'px';
    pill.style.transform = `translate(${t.offsetLeft}px,${t.offsetTop}px)`;
  };
  new MutationObserver(place).observe(list, { subtree: true, attributes: true, attributeFilter: ['aria-selected'] });
  list.addEventListener('scroll', place);
  addEventListener('resize', place);
  addEventListener('load', place);
  place();
});
// Hero bottom-right text starts at the left edge of the nav frame
(() => {
  const n = document.querySelector('.nav'), d = document.querySelector('.hero__desc');
  if (!n || !d) return;
  const fit = () => {
    if (innerWidth < 1200) { d.style.width = ''; return; }
    // start at the nav width, widen until the text fits in 3 lines
    let w = n.offsetWidth; const lh = parseFloat(getComputedStyle(d).lineHeight) || 22;
    d.style.width = w + 'px';
    while (d.offsetHeight > lh * 3.5 && w < 720) { w += 8; d.style.width = w + 'px'; }
  };
  window.ISPHeroFit = fit;
  fit(); addEventListener('resize', fit); document.fonts && document.fonts.ready.then(fit);
})();

// Hover/switch text animation: runs to the end even if the pointer leaves
(() => {
  const SEL = '.btn,.icon-btn,.stage__arrow,.post';
  const play = b => {
    if (!b || b.classList.contains('is-anim')) return;
    b.classList.add('is-anim');
    const done = () => { if (!b.getAnimations({ subtree: true }).some(a => a.playState === 'running')) { b.classList.remove('is-anim'); b.removeEventListener('animationend', done); } };
    b.addEventListener('animationend', done);
    setTimeout(() => { if (!b.getAnimations({ subtree: true }).length) b.classList.remove('is-anim'); }, 100);
  };
  document.addEventListener('mouseover', e => { const b = e.target.closest(SEL); if (b && !b.contains(e.relatedTarget)) play(b); });
  new MutationObserver(ms => ms.forEach(m => { const t = m.target; if (!t.matches('.tab') || m.oldValue === t.getAttribute('aria-selected')) return; if (t.getAttribute('aria-selected') !== 'true') { t.classList.remove('is-anim'); return; } t.style.setProperty('--c0', t.style.getPropertyValue('--c-in') || 'currentColor'); t.style.setProperty('--c1', t.style.getPropertyValue('--c-act') || 'currentColor'); t.classList.remove('is-anim'); void t.offsetWidth; play(t); }))
    .observe(document.body, { subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ['aria-selected'] });
})();
// keep hero text aligned when the nav changes size
(() => { const n = document.querySelector('.nav'), d = document.querySelector('.hero__desc'); if (n && d && window.ResizeObserver) new ResizeObserver(() => window.ISPHeroFit && window.ISPHeroFit()).observe(n); })();

// active-tab text colour, read once per tab list
document.querySelectorAll('.tabs').forEach(l => { const a = l.querySelector('.tab[aria-selected=true]'); if (a) { const c = getComputedStyle(a).color, i = l.querySelector('.tab:not([aria-selected=true])'), ci = i ? getComputedStyle(i).color : c; l.querySelectorAll('.tab').forEach(t => { t.style.setProperty('--c-act', c); t.style.setProperty('--c-in', ci); }); } });

// Reveal system: hero intro on load, sections reveal once on scroll
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { document.documentElement.classList.remove('intro'); return; }
  const words = (el, base, step) => {
    let i = 0;
    const walk = n => [...n.childNodes].forEach(c => {
      if (c.nodeType === 3) {
        const f = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(w => {
          if (!w) return;
          if (/^\s+$/.test(w)) { f.append(' '); return; }
          const s = document.createElement('span'); s.className = 'rv-w'; s.textContent = w;
          s.style.setProperty('--rd', `${base + i++ * step}ms`); f.append(s);
        });
        c.replaceWith(f);
      } else if (c.nodeType === 1 && !c.classList.contains('btn__t')) walk(c);
    });
    walk(el);
    return base + i * step;
  };
  const mark = (el, cls, d) => { el.classList.add(cls); el.style.setProperty('--rd', `${d}ms`); };
  const cleanup = sec => setTimeout(() => sec.querySelectorAll('.rv,.rv-w,.rv-c').forEach(e => { e.classList.remove('rv', 'rv-c'); if (!e.classList.contains('rv-w')) e.style.removeProperty('--rd'); }), 3200);

  // Hero intro
  const hero = document.querySelector('.hero');
  if (hero) {
    const lg = hero.querySelector('.hero__logo'); lg && mark(lg, 'rv', 150);
    hero.querySelectorAll('.nav > *').forEach((e, i) => mark(e, 'rv', 250 + i * 80));
    const h1 = hero.querySelector('h1'); const end = h1 ? words(h1, 400, 45) : 400;
    hero.querySelectorAll('.hero__ctas > *').forEach((e, i) => mark(e, 'rv', end + 80 + i * 80));
    const ds = hero.querySelector('.hero__desc'); ds && mark(ds, 'rv', end + 200);
    document.documentElement.classList.remove('intro'); hero.querySelectorAll('.rv,.rv-w').forEach(e => getComputedStyle(e).opacity); void hero.offsetWidth;
    setTimeout(() => { hero.classList.add('is-in'); cleanup(hero); }, 60);
  }

  // Sections
  const CARDS = '.stat,.logos__viewport,.products .stage,.fleet__visual img,.fleet__text,.kpi,.compare,.hardware .carousel-wrap,.benefit,.carousel-wrap,.quotes__body,.team__photo,.mission,.whyus .tabs,.whyus__panel,.news__grid > *,.footer__brand,.footer__col,.footer__bottom';
  const TEXT = '.label:not(.post__go),.lead:not(.whyus .lead),.products__head p,.head p,.whyus__head p,.tabs:not(.whyus .tabs):not(.built .tabs),.cta .btn,.benefits__head .icon-btn,.news__head .btn,.whyus__head .btn,.benefits > .btn';
  const secs = [...document.querySelectorAll('main > section:not(.hero), body > section:not(.hero), .page > section:not(.hero), footer')];
  const seen = new Set();
  secs.forEach(sec => {
    if (seen.has(sec)) return; seen.add(sec);
    let t = 0;
    sec.querySelectorAll('h2').forEach(h => { t = Math.max(t, words(h, 0, 55)); });
    sec.querySelectorAll('.whyus__head .lead').forEach(l => { words(l, t + 80, 22); });
    sec.querySelectorAll(TEXT).forEach((e, i) => { if (!e.closest('.rv,.rv-c') && !e.closest('[hidden]')) mark(e, 'rv', 160 + i * 90); });
    sec.querySelectorAll(CARDS).forEach((e, i) => { if (!e.closest('.rv,.rv-c') && !e.querySelector('.rv-c')) mark(e, 'rv-c', 260 + Math.min(i, 8) * 120); });
  });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); cleanup(e.target); io.unobserve(e.target); } }), { rootMargin: '0px 0px -18% 0px' });
  seen.forEach(s => io.observe(s));

  // Count-up for stat numbers
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; cio.unobserve(e.target);
    const tn = [...e.target.childNodes].find(n => n.nodeType === 3 && /\d/.test(n.textContent)); if (!tn) return; const el = tn, src = el.textContent, m = src.match(/(\d[\d.]*)/); if (!m) return;
    const raw = m[1], n = parseInt(raw.replace(/\./g, ''), 10); if (n >= 1900 && n <= 2100) return;
    const fmt = v => raw.includes('.') ? Math.round(v).toLocaleString('de-DE') : String(Math.round(v));
    const t0 = performance.now(), D = 1600;
    const step = now => { const p = Math.min(1, (now - t0) / D), k = 1 - Math.pow(2, -10 * p); el.textContent = src.replace(raw, fmt(n * (p < 1 ? k : 1))); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }), { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('.number').forEach(e => { if (!e.closest('.team__stat')) cio.observe(e); });
})();

// Logo: inline the SVG so the satellite can orbit along the arc on hover
document.querySelectorAll('.hero__logo-link img, .footer__brand img').forEach(async img => {
  try {
    const txt = await (await fetch(img.getAttribute('src'))).text();
    const svg = new DOMParser().parseFromString(txt, 'image/svg+xml').documentElement;
    const [, , W, H] = (svg.getAttribute('viewBox') || '0 0 1 1').split(/\s+/).map(Number);
    const paths = [...svg.querySelectorAll('path')], kite = paths[paths.length - 1];
    kite.classList.add('logo-sat'); kite.style.transformOrigin = `${H / 2}px ${H / 2}px`;
    svg.removeAttribute('style'); svg.setAttribute('class', img.className + ' logo-svg'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', img.alt || 'ISP Tech');
    const node = document.importNode(svg, true); img.replaceWith(node);
    const host = node.closest('a') || node, sat = node.querySelector('.logo-sat');
    host.addEventListener('mouseenter', () => { if (sat.classList.contains('is-orbit')) return; sat.classList.add('is-orbit'); sat.addEventListener('animationend', () => sat.classList.remove('is-orbit'), { once: true }); });
  } catch (e) { /* keep the <img> */ }
});

// Sticky header: shrink the logo once the page is scrolled
(() => { const r = document.documentElement, on = () => r.classList.toggle('is-scrolled', scrollY > 40); addEventListener('scroll', on, { passive: true }); on(); })();

// 09 quotes: one quote at a time, logo tabs + arrows
(() => {
  const root = document.querySelector('.quotes'); if (!root) return;
  const qs = [...root.querySelectorAll('.quote')], tabs = [...root.querySelectorAll('.quotes__tab')];
  let cur = 0;
  const go = i => {
    cur = (i + qs.length) % qs.length;
    qs.forEach((q, k) => { q.classList.toggle('is-active', k === cur); q.setAttribute('aria-hidden', k === cur ? 'false' : 'true'); });
    tabs.forEach((t, k) => { t.classList.toggle('is-active', k === cur); t.setAttribute('aria-selected', k === cur ? 'true' : 'false'); });
  };
  tabs.forEach((t, k) => t.addEventListener('click', () => go(k)));
  root.querySelector('[data-qprev]').addEventListener('click', () => go(cur - 1));
  root.querySelector('[data-qnext]').addEventListener('click', () => go(cur + 1));
})();

// 07 hotfire: scroll drives ignition, counter and the partner copy (eased, only while on screen)
(() => {
  const sec = document.querySelector('.hotfire'); if (!sec || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const num = sec.querySelector('[data-hotfire-num]'), total = 50000;
  const seg = (p, a, b) => { const t = Math.min(1, Math.max(0, (p - a) / (b - a))); return t * t * (3 - 2 * t); };
  let cur = 0, raf = 0, on = false;
  const target = () => { const r = sec.getBoundingClientRect(), d = r.height - innerHeight; return d > 0 ? Math.min(1, Math.max(0, -r.top / d)) : 1; };
  const paint = () => {
    sec.style.setProperty('--ign', seg(cur, .02, .55).toFixed(4));
    sec.style.setProperty('--cta', seg(cur, .55, .78).toFixed(4));
    num.textContent = (Math.round(total * seg(cur, .02, .65) / 10) * 10).toLocaleString('de-DE');
  };
  const tick = () => { const t = target(); cur += (t - cur) * .14; if (Math.abs(t - cur) < .0005) cur = t; paint(); raf = on ? requestAnimationFrame(tick) : 0; };
  sec.classList.add('is-live'); paint();
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) raf = requestAnimationFrame(tick); }).observe(sec);
})();
