(() => {
  'use strict';
  const home = document.querySelector('.home-page .journal-home');
  if (!home || document.querySelector('[data-day-night="flight"]')) return;

  const scriptUrl = document.currentScript?.src || document.baseURI;
  const assetUrl = (file) => new URL(`../images/${file}`, scriptUrl).href;
  const flight = document.createElement('img');
  flight.dataset.dayNight = 'flight';
  flight.alt = '';
  flight.setAttribute('aria-hidden', 'true');
  flight.draggable = false;
  flight.fetchPriority = 'high';
  flight.src = assetUrl('haku-flight.svg');
  flight.addEventListener('error', () => {
    if (flight.dataset.fallback) return;
    flight.dataset.fallback = 'svg';
    flight.src = assetUrl('haku-flight.svg');
  }, { once: true });
  document.body.append(flight);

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
  let pass;

  // Cross the page in two arcs. Equal offsets wrap at the viewport edge, so
  // the left-to-right artwork never slides backwards. Rest in view between passes.
  const glide = () => {
    const start = 'translate(var(--flight-start), 0) rotate(-2deg)';
    const ink = 'var(--flight-ink)';
    const faint = 'calc(.38 * var(--flight-ink))';
    return flight.animate([
      { transform: start, opacity: ink },
      { transform: 'translate(calc(var(--flight-start) + var(--flight-step)), 12px) rotate(2deg)', offset: .17 },
      { transform: 'translate(calc(100vw + 20px), 5vh) rotate(-3deg)', opacity: ink, offset: .52 },
      { transform: 'translate(calc(-100% - 20px), 5vh) rotate(-3deg)', opacity: faint, offset: .52 },
      { transform: 'translate(calc(var(--flight-start) - 12vw), 15px) rotate(-5deg)', opacity: faint, offset: .8 },
      { transform: start, opacity: ink }
    ], { duration: 12000, endDelay: 850 });
  };
  const sync = () => {
    const paused = away || blurred || document.hidden;
    document.body.toggleAttribute('data-visitors-paused', paused);
    if (reduced.matches || root.dataset.motion === 'reduced' || Number(wind?.value ?? 60) <= 0) {
      // Return to the visible CSS pose, even when switching off mid-flight.
      pass?.cancel();
    } else if (paused) {
      if (pass?.playState === 'running') pass.pause();
    } else if (!pass && flight.animate) {
      pass = glide();
      pass.onfinish = sync;
    } else if (pass && pass.playState !== 'running') {
      pass.play();
    }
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
