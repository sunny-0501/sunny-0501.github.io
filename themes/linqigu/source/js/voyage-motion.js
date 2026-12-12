(() => {
  'use strict';
  const voyage = document.querySelector('[data-reading-voyage]');
  const progressBar = document.querySelector('#readingProgressBar');
  if (!voyage || !progressBar) return;
  const train = voyage.querySelector('[data-voyage-train]');
  const track = voyage.querySelector('.reading-voyage__track');
  if (!train || !track) return;
  const output = voyage.querySelector('[data-voyage-progress]');
  const chapter = voyage.querySelector('[data-voyage-chapter]');
  const stations = voyage.querySelector('[data-voyage-stations]');
  const headings = [...document.querySelectorAll('.article-content h2')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 941px)');
  let frame = 0;
  let lastTime = 0;
  let position = 0;
  let target = 0;
  let travel = 0;
  let visible = false;
  let currentChapter = null;
  voyage.hidden = false;
  const markers = headings.slice(0, 8).map(heading => {
    const dot = document.createElement('i');
    dot.title = heading.textContent;
    stations.append(dot);
    return { heading, dot };
  });
  const motionAllowed = () => !document.hidden && desktop.matches && visible && !reduced.matches && document.documentElement.dataset.motion !== 'reduced';
  const draw = () => { train.style.transform = `translateX(${(position * travel).toFixed(2)}px)`; };
  const stop = () => { cancelAnimationFrame(frame); frame = 0; lastTime = 0; voyage.classList.remove('is-arriving'); };
  const tick = time => {
    frame = 0;
    if (!motionAllowed()) { lastTime = 0; return; }
    const elapsed = lastTime ? Math.min((time - lastTime) / 1000, .05) : 1 / 60;
    lastTime = time;
    const delta = target - position;
    // A full crossing takes at least eight visible seconds, even after a fast scroll.
    const step = Math.min(Math.abs(delta), elapsed / 8);
    position += Math.sign(delta) * step;
    draw();
    if (Math.abs(target - position) > .0001) frame = requestAnimationFrame(tick);
    else { position = target; lastTime = 0; draw(); }
  };
  const start = () => { if (!frame && motionAllowed() && Math.abs(target - position) > .0001) frame = requestAnimationFrame(tick); };
  const update = () => {
    const value = Number(progressBar.style.getPropertyValue('--reading-progress-value'));
    target = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
    output.value = `${Math.round(target * 100)}%`;
    const headerHeight = document.querySelector('.site-header-bar')?.getBoundingClientRect().height || 78;
    const cutoff = headerHeight + innerHeight * .35;
    let active = null;
    headings.forEach(heading => { if (heading.getBoundingClientRect().top <= cutoff) active = heading; });
    markers.forEach(({ heading, dot }) => dot.classList.toggle('is-reached', heading.getBoundingClientRect().top <= cutoff));
    if (active !== currentChapter) {
      currentChapter = active;
      chapter.textContent = active?.textContent || '从这一页出发';
      if (motionAllowed()) { voyage.classList.remove('is-arriving'); void train.getBoundingClientRect(); voyage.classList.add('is-arriving'); }
    }
    if (reduced.matches || document.documentElement.dataset.motion === 'reduced') { stop(); position = target; draw(); }
    else start();
  };
  const resize = () => { travel = Math.max(0, track.clientWidth - train.clientWidth); draw(); update(); };
  const sync = () => { if (!motionAllowed()) stop(); update(); };
  new MutationObserver(update).observe(progressBar, { attributes: true, attributeFilter: ['style'] });
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(voyage);
  else visible = true;
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(track);
  else window.addEventListener('resize', resize, { passive: true });
  voyage.addEventListener('animationend', () => voyage.classList.remove('is-arriving'));
  reduced.addEventListener('change', sync);
  desktop.addEventListener('change', resize);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', sync);
  window.dispatchEvent(new Event('resize'));
  resize();
})();
