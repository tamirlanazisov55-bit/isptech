// Tabs (visual state; panels switch where content exists in the design)
document.querySelectorAll('[data-tabs]').forEach(list => {
  const tabs = [...list.querySelectorAll('[role=tab]')];
  const host = list.closest('[data-tabpanels]');
  const panels = host ? [...host.querySelectorAll('[role=tabpanel]')] : [];
  tabs.forEach((t, i) => t.addEventListener('click', () => {
    tabs.forEach(x => x.setAttribute('aria-selected', x === t));
    panels.forEach((p, j) => { p.hidden = j !== i; });
  }));
});

// Benefits carousel: step by one card
document.querySelectorAll('[data-carousel]').forEach(root => {
  const track = root.querySelector('[data-track]');
  const items = [...track.children];
  let i = 0;
  const step = () => items[0].getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 24);
  const visible = () => Math.max(1, Math.floor((track.parentElement.clientWidth + 24) / step()));
  const go = n => { i = Math.max(0, Math.min(items.length - visible(), n)); track.style.transform = `translateX(${-i * step()}px)`; };
  root.querySelector('[data-prev]').addEventListener('click', () => go(i - 1));
  root.querySelector('[data-next]').addEventListener('click', () => go(i + 1));
  addEventListener('resize', () => go(i));
});

// Quotes slider: active slide sharp, others blurred
document.querySelectorAll('[data-slider]').forEach(root => {
  const track = root.querySelector('[data-track]');
  const slides = [...track.children];
  let i = 0;
  const go = n => {
    i = (n + slides.length) % slides.length;
    const x = slides[i].offsetLeft - slides[0].offsetLeft;
    track.style.transform = `translateX(${-x}px)`;
    slides.forEach((s, j) => s.classList.toggle('is-active', j === i));
  };
  root.querySelector('[data-prev]').addEventListener('click', () => go(i - 1));
  root.querySelector('[data-next]').addEventListener('click', () => go(i + 1));
  addEventListener('resize', () => go(i));
});
