(() => {
  'use strict';
  const nav = document.querySelector('.site-header-bar .main-nav');
  const indicator = nav?.querySelector('[data-nav-indicator]');
  if (!nav || !indicator) return;
  const links = [...nav.querySelectorAll(':scope > a, .nav-dropdown__link, .nav-dropdown__more')];
  if (!links.length) return;
  const active = () => links.find((link) => link.classList.contains('active')) || links[0];
  let current = active();
  const move = (link) => {
    if (!link || !links.includes(link)) return;
    current = link;
    const bounds = link.getBoundingClientRect();
    const navBounds = nav.getBoundingClientRect();
    const inset = Math.min(12, bounds.width / 4);
    indicator.style.setProperty('--nav-line-x', `${(bounds.left - navBounds.left + inset).toFixed(2)}px`);
    indicator.style.setProperty('--nav-line-width', `${Math.max(16, bounds.width - inset * 2).toFixed(2)}px`);
  };
  const labelFor = (target) => {
    if (!(target instanceof Element)) return null;
    const link = target.closest('a, button');
    if (links.includes(link)) return link;
    return target.closest('.nav-dropdown')?.querySelector('.nav-dropdown__link, .nav-dropdown__more') || null;
  };
  const restore = () => move(labelFor(document.activeElement) || active());
  nav.addEventListener('pointerover', (event) => {
    if (event.pointerType !== 'touch') move(labelFor(event.target));
  });
  nav.addEventListener('pointerleave', restore);
  nav.addEventListener('focusin', (event) => move(labelFor(event.target)));
  nav.addEventListener('focusout', () => requestAnimationFrame(restore));
  indicator.hidden = false;
  move(current);
  nav.dataset.indicatorReady = 'true';
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(() => move(current));
    observer.observe(nav);
    links.forEach((link) => observer.observe(link));
  } else {
    window.addEventListener('resize', () => move(current));
  }
  document.fonts?.ready.then(() => move(current));
})();
