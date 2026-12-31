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
  let chapterStarts = [];
  let nextReadout = 0;
  let preview = '';
  voyage.hidden = false;

  const label = () => {
    const text = preview || (target >= .999 ? '到站啦，下一篇见。' : headings[active]?.textContent || '从这一页出发');
    if (chapter.textContent !== text) {
      chapter.textContent = text;
      chapter.title = text;
    }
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
  const draw = (time = 0) => {
    train.style.transform = `translateX(${(position * travel).toFixed(2)}px)`;
    // The line tracks every frame. Refresh the text at a readable rate and on arrival.
    if (frame && time < nextReadout) return;
    nextReadout = time + 80;
    const pct = `${Math.round(target * 100)}%`;
    if (output.value !== pct) output.value = pct;
  };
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
    draw(time);
  };
  const update = (progress, scrollTop) => {
    if (!desktop.matches) return;
    target = progress;
    const next = chapterStarts.reduce((index, start, i) => start <= scrollTop ? i : index, -1);
    stations.style.setProperty('--route-progress', target);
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
    // Measure chapter thresholds only when the layout changes, never after a scroll write.
    const scrollTop = window.scrollY;
    if (desktop.matches) {
      const cutoff = (header?.offsetHeight || 0) + innerHeight * .35;
      chapterStarts = headings.map(heading => heading.getBoundingClientRect().top + scrollTop - cutoff);
      travel = Math.max(0, track.clientWidth - train.clientWidth);
    }
    voyage.toggleAttribute('data-in-view', visible && desktop.matches && !document.hidden);
    if (!animate()) stop();
    if (!desktop.matches) return;
    update(Number(progressBar.style.getPropertyValue('--reading-progress-value')) || 0, scrollTop);
    draw();
  };
  progressBar.addEventListener('houseboat:progress', ({ detail }) => update(detail.progress, detail.scrollTop));
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(voyage);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(sync);
    [track, header, document.querySelector('.article-content')].forEach(node => { if (node) observer.observe(node); });
  }
  window.addEventListener('resize', sync, { passive: true });
  voyage.addEventListener('animationend', () => voyage.classList.remove('is-arriving'));
  desktop.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', sync);
  sync();
})();
