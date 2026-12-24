// Product page: "Find your system" opens one of three forks, the rest stays out of the page.
// The choice is kept in the hash, so hynox.html#cubesat-4u opens that system right away.
(() => {
  const root = document.documentElement, systems = document.getElementById('systems');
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
  addEventListener('load', fromHash);

  const bar = systems.querySelector('.subnav');
  const stick = () => {
    const r = systems.getBoundingClientRect();
    root.classList.toggle('is-subnav', r.height > 0 && r.top <= 1 && r.bottom > bar.offsetHeight);
  };
  addEventListener('scroll', stick, { passive: true });
  addEventListener('resize', stick);
})();
