(() => {
  'use strict';
  const voyage = document.querySelector('[data-reading-voyage]');
  const progressBar = document.querySelector('#readingProgressBar');
  if (!voyage || !progressBar) return;
  const motion = window.journalMotion;
  const train = voyage.querySelector('[data-voyage-train]');
  const track = voyage.querySelector('.reading-voyage__track');
  const output = voyage.querySelector('[data-voyage-progress]');
  const chapter = voyage.querySelector('[data-voyage-chapter]');
  const stations = voyage.querySelector('[data-voyage-stations]');
  const headings = [...document.querySelectorAll('.article-content h2')];
  const desktop = matchMedia('(min-width: 941px)');
  const header = document.querySelector('.site-header-bar');
  let visible = !('IntersectionObserver' in window);
  let position = 0;
  let target = 0;
  let travel = 0;
  let frame = 0;
  let lastTime = 0;
  let active = -1;
  let preview = '';
  voyage.hidden = false;

  const label = () => {
    const text = preview || (target >= .999 ? '到站啦，下一篇见。' : headings[active]?.textContent || '从这一页出发');
    if (chapter.textContent !== text) chapter.textContent = text;
    chapter.title = text;
  };
  const markers = headings.map((heading, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.title = heading.textContent;
    button.setAttribute('aria-label', `第 ${index + 1} 站，${heading.textContent}`);
    const show = () => { preview = button.title; label(); };
    const hide = () => { preview = ''; label(); };
    button.addEventListener('pointerenter', show);
    button.addEventListener('pointerleave', hide);
    button.addEventListener('focus', show);
    button.addEventListener('blur', hide);
    button.addEventListener('click', () => {
      hide();
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'start', behavior: motion.allowed() ? 'smooth' : 'instant' });
    });
    stations.append(button);
    return button;
  });
  const draw = () => { train.style.transform = `translateX(${(position * travel).toFixed(2)}px)`; };
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = lastTime = 0;
    voyage.classList.remove('is-arriving');
  };
  const animate = () => visible && desktop.matches && motion.allowed();
  const tick = time => {
    frame = 0;
    if (!animate()) return;
    const elapsed = lastTime ? Math.min(time - lastTime, 64) : 16;
    lastTime = time;
    // Follow both directions with the same time constant, even after a jump.
    position += (target - position) * (1 - Math.exp(-elapsed / 165));
    if (Math.abs(target - position) * travel > .3) frame = requestAnimationFrame(tick);
    else { position = target; lastTime = 0; }
    draw();
  };
  const update = () => {
    if (!desktop.matches) return;
    target = Math.min(1, Math.max(0, Number(progressBar.style.getPropertyValue('--reading-progress-value')) || 0));
    const cutoff = (header?.offsetHeight || 0) + innerHeight * .35;
    const next = headings.reduce((index, heading, i) => heading.getBoundingClientRect().top <= cutoff ? i : index, -1);
    const pct = `${Math.round(target * 100)}%`;
    if (output.value !== pct) output.value = pct;
    voyage.style.setProperty('--route-progress', target);
    const hour = target >= .999 ? 'station' : target >= .7 ? 'sunset' : target >= .45 ? 'afternoon' : target >= .2 ? 'day' : 'dawn';
    if (voyage.dataset.hour !== hour) voyage.dataset.hour = hour;
    if (next !== active) {
      active = next;
      markers.forEach((dot, i) => {
        dot.classList.toggle('is-reached', i <= active);
        if (i === active) dot.setAttribute('aria-current', 'location');
        else dot.removeAttribute('aria-current');
      });
      if (animate()) voyage.classList.add('is-arriving');
    }
    label();
    if (!animate()) { stop(); position = target; draw(); }
    else if (!frame && target !== position) frame = requestAnimationFrame(tick);
  };
  const sync = () => {
    voyage.toggleAttribute('data-in-view', visible && desktop.matches && !document.hidden);
    if (!animate()) stop();
    travel = Math.max(0, track.clientWidth - train.clientWidth);
    draw();
    update();
  };
  new MutationObserver(update).observe(progressBar, { attributes: true, attributeFilter: ['style'] });
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(voyage);
  if ('ResizeObserver' in window) new ResizeObserver(sync).observe(track);
  window.addEventListener('resize', sync, { passive: true });
  voyage.addEventListener('animationend', () => voyage.classList.remove('is-arriving'));
  desktop.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', sync);
  sync();
})();
