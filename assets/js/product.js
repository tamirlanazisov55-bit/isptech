// Product page: "Find your system" opens one of three forks, the rest stays out of the page.
// The choice is kept in the hash, so hynox.html#cubesat-4u opens that system right away.
(() => {
  const systems = document.getElementById('systems');
  if (!systems) return;
  const parts = [...systems.querySelectorAll('[data-system]')];
  const picks = [...document.querySelectorAll('[data-pick]')];
  const has = id => picks.some(p => p.dataset.pick === id);

  const open = (id, behavior) => {
    systems.classList.add('is-open');
    parts.forEach(p => p.classList.toggle('is-active', p.dataset.system === id));
    picks.forEach(p => {
      const on = p.dataset.pick === id;
      if (p.getAttribute('role') === 'tab') p.setAttribute('aria-selected', on);
      else { p.classList.toggle('is-active', on); on ? p.setAttribute('aria-current', 'true') : p.removeAttribute('aria-current'); }
    });
    dispatchEvent(new Event('resize')); // tab pills and canvases measure themselves again
    systems.scrollIntoView({ behavior, block: 'start' });
  };

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  picks.forEach(p => p.addEventListener('click', e => {
    e.preventDefault();
    const id = p.dataset.pick;
    history.replaceState(null, '', '#' + id);
    // from the cards the page glides down; between tabs the content is swapped in place
    open(id, calm || p.getAttribute('role') === 'tab' ? 'instant' : 'smooth');
  }));

  const fromHash = () => { const id = location.hash.slice(1); if (has(id)) open(id, 'instant'); };
  addEventListener('hashchange', fromHash);
  // a reload starts from the first screen; a link with a hash still opens its system
  if (performance.getEntriesByType('navigation')[0]?.type === 'reload') {
    history.scrollRestoration = 'manual';
    history.replaceState(null, '', location.pathname + location.search);
    const top = () => scrollTo({ top: 0, behavior: 'instant' });
    top();
    addEventListener('load', top);
  } else addEventListener('load', fromHash);
  addEventListener('pagehide', () => { history.scrollRestoration = 'auto'; });

  // the island is up while the chosen system takes most of the screen
  const island = systems.querySelector('.island');
  const show = () => {
    const r = systems.getBoundingClientRect();
    island.classList.toggle('is-on', r.height > 0 && r.top < innerHeight * .5 && r.bottom > innerHeight * .9);
  };
  addEventListener('scroll', show, { passive: true });
  addEventListener('resize', show);
})();

// Animation loops play only while they are on screen; with reduced motion the poster stays.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting }) => {
    if (isIntersecting) v.play().catch(() => {}); else v.pause();
  }), { threshold: .2 });
  document.querySelectorAll('video[data-inview]').forEach(v => io.observe(v));
})();

// "Hold to fire": the hot fire footage runs while the button is held (pointer, Space or Enter).
document.querySelectorAll('.fire__btn').forEach(btn => {
  const box = btn.parentElement, video = box.querySelector('.fire');
  const set = on => {
    if (on === box.classList.contains('is-firing')) return;
    box.classList.toggle('is-firing', on);
    btn.setAttribute('aria-pressed', on);
    if (on) { video.currentTime = 0; video.play().catch(() => {}); } else video.pause();
  };
  const key = e => e.key === ' ' || e.key === 'Enter';
  btn.addEventListener('pointerdown', e => { btn.setPointerCapture(e.pointerId); set(true); });
  ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach(t => btn.addEventListener(t, () => set(false)));
  btn.addEventListener('keydown', e => { if (key(e)) { e.preventDefault(); set(true); } });
  btn.addEventListener('keyup', e => { if (key(e)) set(false); });
  btn.addEventListener('contextmenu', e => e.preventDefault());
});
