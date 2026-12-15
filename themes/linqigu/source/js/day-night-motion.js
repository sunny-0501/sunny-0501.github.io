(() => {
  'use strict';
  const scene = document.querySelector('.home-page .journal-home [data-scene-window]');
  if (!scene || !('IntersectionObserver' in window)) return;

  const root = document.documentElement;
  const wind = document.querySelector('#windIntensity');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wide = matchMedia('(min-width: 721px)');
  const shelf = document.querySelector('.journal-home .desk-books__row');
  const spine = shelf?.querySelector('.desk-book--blue');
  const frames = [...document.querySelectorAll('.journal-home .voyage-hero__scene img[src$="images/sea-flight.jpg"]')];
  const still = frames.find((frame) => scene.contains(frame));
  const visible = new Set();
  const visitedAtNight = new Set();
  let flown = false;
  let suspended = false;
  let focused = document.hasFocus();
  let lastInput = -Infinity;
  let timer;
  let visitor;

  // site.js resolves both manual and system theme choices to body.dark.
  const dark = () => document.body.classList.contains('dark');
  const awake = () => !suspended && focused && !document.hidden;
  const locationForVisit = () => {
    if (!awake() || reduced.matches || root.dataset.motion === 'reduced' || Number(wind?.value ?? 60) <= 0) return;
    if (dark() && spine && wide.matches && visible.has(shelf)) return shelf;
    if (!visible.has(scene)) return;
    if (dark() || (still && !still.classList.contains('is-current'))) return scene;
  };
  const clear = () => {
    window.clearTimeout(timer);
    visitor?.remove();
    visitor = null;
  };
  const schedule = () => {
    clear();
    const host = locationForVisit();
    if (!host) return;
    const repeat = dark() ? visitedAtNight.has(host) : flown;
    const delay = repeat ? 90000 + Math.random() * 90000
      : dark() ? 6000 + Math.random() * 8000 : 25000 + Math.random() * 25000;
    timer = window.setTimeout(() => visit(host), delay);
  };

  // Take one static crop of the existing frame. No new URL, fetch or frame loop.
  const crop = () => {
    const source = frames.find((frame) => frame.complete && frame.naturalWidth && frame.naturalHeight);
    if (!source) return;
    const { naturalWidth: width, naturalHeight: height } = source;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = Math.round(512 * height / width);
    const context = canvas.getContext('2d');
    if (!context) return;
    context.drawImage(source, width * .05, height * .1, width * .9, height * .9, 0, 0, canvas.width, canvas.height);
    return canvas;
  };
  const visit = (host, preview = false) => {
    if (host !== locationForVisit() || (!preview && performance.now() - lastInput < 4000) || document.querySelector('dialog[open]') ||
        scene.matches('[aria-busy="true"], .is-wiping')) return schedule();

    const node = document.createElement('span');
    node.setAttribute('aria-hidden', 'true');
    const night = dark();
    node.dataset.dayNight = night ? 'motes' : 'flight';
    if (!night) {
      const frame = crop();
      if (!frame) return schedule();
      node.append(frame);
    } else if (host === shelf) {
      node.style.left = `${spine.offsetLeft + spine.offsetWidth / 2}px`;
      node.style.top = `${spine.offsetTop}px`;
      node.append(document.createElement('i'));
    } else {
      node.append(document.createElement('i'), document.createElement('i'));
    }

    // Count interrupted visits too, so a click cannot shorten the cooldown.
    if (night) visitedAtNight.add(host);
    else flown = true;
    visitor = node;
    const finish = () => { if (visitor === node) schedule(); };
    (night ? node.lastElementChild : node).addEventListener('animationend', finish, { once: true });
    host.append(node);
    timer = window.setTimeout(finish, 6000);
  };

  const viewport = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting && entry.intersectionRatio >= .5) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    schedule();
  }, { threshold: .5 });
  const preferences = new MutationObserver(schedule);
  const sync = () => {
    clear();
    viewport.disconnect();
    preferences.disconnect();
    visible.clear();
    if (!awake()) return;
    preferences.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    preferences.observe(root, { attributes: true, attributeFilter: ['data-motion'] });
    viewport.observe(scene);
    if (spine) viewport.observe(shelf);
  };
  const interrupt = () => {
    lastInput = performance.now();
    if (visitor) schedule();
  };
  ['pointerdown', 'pointermove', 'click', 'keydown', 'wheel', 'scroll', 'touchstart'].forEach((type) => {
    document.addEventListener(type, interrupt, { capture: true, passive: true });
  });
  // Preview skips the wait but respects visibility, theme and motion settings.
  window.addEventListener('houseboat:daynighttest', () => {
    const host = locationForVisit();
    if (!host || visitor) return;
    window.clearTimeout(timer);
    visit(host, true);
  });
  document.addEventListener('houseboat:scenepending', schedule);
  document.addEventListener('houseboat:scenechange', schedule);
  wind?.addEventListener('input', schedule);
  reduced.addEventListener('change', schedule);
  wide.addEventListener('change', schedule);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('blur', () => { focused = false; sync(); });
  window.addEventListener('focus', () => { focused = true; sync(); });
  window.addEventListener('pagehide', () => { suspended = true; sync(); });
  window.addEventListener('pageshow', () => { suspended = false; focused = document.hasFocus(); sync(); });
  sync();
})();
