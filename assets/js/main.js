// Slides driven by tabs: [data-slides=name] tabs -> [data-stage=name] [data-slide]
document.querySelectorAll('[data-stage]').forEach(st => {
  const name = st.dataset.stage;
  const slides = [...st.querySelectorAll('[data-slide]')];
  const tabs = [...document.querySelectorAll(`[data-slides="${name}"] [role=tab]`)];
  const bgs = name === 'products' ? [...document.querySelectorAll('.products__bg')] : [];
  let i = 0;
  const go = n => {
    i = (n + slides.length) % slides.length;
    slides.forEach((s, j) => s.classList.toggle('is-active', j === i));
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
    panels.forEach((p, j) => { p.hidden = j !== i; });
  }));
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

// Benefits carousel: step by one card
document.querySelectorAll('[data-carousel]').forEach(root => {
  const track = root.querySelector('[data-track]');
  const items = [...track.children];
  let i = 0;
  const step = () => items[0].offsetWidth + parseFloat(getComputedStyle(track).columnGap || 24);
  const visible = () => Math.max(1, Math.floor((track.parentElement.clientWidth + 24) / step()));
  const pos = (n, d = 0) => { track.style.transform = `translateX(${-n * step() + d}px)`; };
  const go = n => { i = Math.max(0, Math.min(items.length - visible(), n)); pos(i); };
  root.querySelector('[data-prev]').addEventListener('click', () => go(i - 1));
  root.querySelector('[data-next]').addEventListener('click', () => go(i + 1));
  swipe(track.parentElement, d => go(i + d), d => pos(i, d));
  addEventListener('resize', () => go(i));
});

// Quotes slider
document.querySelectorAll('[data-slider]').forEach(root => {
  const track = root.querySelector('[data-track]');
  const slides = [...track.children];
  let i = 0;
  const off = n => slides[n].offsetLeft - slides[0].offsetLeft;
  const go = n => {
    i = (n + slides.length) % slides.length;
    track.style.transform = `translateX(${-off(i)}px)`;
    slides.forEach((s, j) => s.classList.toggle('is-active', j === i));
  };
  root.querySelector('[data-prev]').addEventListener('click', () => go(i - 1));
  root.querySelector('[data-next]').addEventListener('click', () => go(i + 1));
  swipe(track, d => go(i + d), d => { track.style.transform = `translateX(${-off(i) + d}px)`; });
  addEventListener('resize', () => go(i));
});

// Dotted icons: inline the SVG so each dot can pulse (diagonal wave)
const DOT_ICONS = '.feature img, .benefit > img, .btn img, .icon-btn img, .stage__arrow img';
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
