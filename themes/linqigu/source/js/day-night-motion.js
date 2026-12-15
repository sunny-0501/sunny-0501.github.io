(() => {
  'use strict';
  const home = document.querySelector('.home-page .journal-home');
  if (!home) return;


  const perch = (host, name) => {
    if (!host) return;
    const mote = document.createElement('span');
    mote.dataset.dayNight = 'motes';
    mote.dataset.perch = name;
    mote.setAttribute('aria-hidden', 'true');
    host.append(mote);
  };
  const sill = home.querySelector('[data-scene-window]');
  for (const spot of ['left', 'right', 'small']) perch(sill, spot);
  perch(home.querySelector('.desk-book--blue'), 'book');

  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wind = document.querySelector('#windIntensity');
  let away = false;
  let blurred = false;
  const sync = () => {
    const paused = away || blurred || document.hidden || reduced.matches || root.dataset.motion === 'reduced' || Number(wind?.value ?? 60) <= 0;
    document.body.toggleAttribute('data-visitors-paused', paused);
  };


  // Theme changes only restyle the existing perches. No input or scene gates.
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-motion'] });
  reduced.addEventListener('change', sync);
  wind?.addEventListener('input', sync);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('blur', () => { blurred = true; sync(); });
  window.addEventListener('focus', () => { blurred = false; sync(); });
  window.addEventListener('pagehide', () => { away = true; sync(); });
  window.addEventListener('pageshow', () => { away = false; blurred = false; sync(); });
  sync();
})();
