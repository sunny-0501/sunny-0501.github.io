(() => {
  'use strict';
  const motion = window.journalMotion;
  const button = document.querySelector('#backToTop');
  const header = document.querySelector('.site-header-bar');
  if (!motion) {
    button?.addEventListener('click', () => window.scrollTo(0, 0));
    return;
  }

  // Scenery only stirs when it enters the window; each greeting is finite.
  const once = new WeakSet();
  const revealObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
    if (!isIntersecting) {
      target.classList.remove('in-view');
      return;
    }
    target.classList.add('in-view');
    if (!once.has(target)) {
      once.add(target);
      if (target.matches('.reading-shelf')) target.classList.add('is-unfolding');
      const car = target.querySelector('.footer-car');
      if (car) motion.play(car, [
        { transform: 'translateX(-90px)', opacity: 0 },
        { transform: 'translateX(-46px)', opacity: 1, offset: .25 },
        { transform: 'translateX(1px)', offset: .88 }, { transform: 'none' }
      ], { duration: 840 });
    }
  }), { rootMargin: '0px 0px 36px', threshold: .01 }) : null;
  const watched = document.querySelectorAll('.site-footer, .reading-shelf, .explore-portals, .archive-hero, .gallery-library, [data-voyage]');
  watched.forEach(node => {
    if (revealObserver) revealObserver.observe(node);
    else node.classList.add('in-view');
  });

  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const cards = [...document.querySelectorAll('body.gallery-view .gallery-photo-card')];
  const galleryStatus = document.querySelector('[data-gallery-play-status]');
  let photoObserver;
  if (!media.matches && 'IntersectionObserver' in window && cards.length) {
    photoObserver = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting || target.dataset.journalSeen || target.hidden) return;
      target.dataset.journalSeen = 'true';
      photoObserver.unobserve(target);
      if (motion.strength() <= .2) return;
      motion.play(target, [
        { opacity: .94, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }
      ], { duration: 260 });
    }), { rootMargin: '0px 0px 32px', threshold: .01 });
    cards.forEach(card => {
      if (card.getBoundingClientRect().bottom >= 0 && card.getBoundingClientRect().top < innerHeight) card.dataset.journalSeen = 'true';
      else photoObserver.observe(card);
    });
    document.querySelectorAll('.gallery-photo-button:is(:hover,:focus-visible)').forEach(card => {
      card.closest('.gallery-photo-card')?.classList.add('in-view');
    });
  }
  const stopPhotos = () => { photoObserver?.disconnect(); cards.forEach(card => motion.stop(card)); };
  media.addEventListener('change', () => {
    if (media.matches) stopPhotos();
  });
  new MutationObserver(() => {
    if (!motion.allowed()) stopPhotos();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
  document.querySelector('#windIntensity')?.addEventListener('input', () => { if (!motion.strength()) stopPhotos(); });
  if (galleryStatus && cards.length) galleryStatus.textContent = '';

  // A light, short lived route accompanies the browser's native scroll. Touch,
  // wheel, or keyboard scrolling remains in control at every moment.
  let flight;
  let startY = 0;
  let idleTimer = 0;
  const clearFlight = () => {
    clearTimeout(idleTimer);
    window.removeEventListener('scroll', follow);
    flight?.remove();
    flight = null;
    button?.classList.remove('in-flight');
  };
  function follow() {
    if (!flight || !motion.allowed()) return clearFlight();
    const progress = Math.max(0, Math.min(1, 1 - window.scrollY / startY));
    const path = flight.querySelector('.flight-route');
    const distance = path.getTotalLength() * progress;
    const point = path.getPointAtLength(distance);
    const ahead = path.getPointAtLength(Math.min(path.getTotalLength(), distance + 1));
    const angle = Math.atan2(ahead.y - point.y, ahead.x - point.x) * 180 / Math.PI + 45;
    flight.lastElementChild.setAttribute('transform', `translate(${point.x} ${point.y}) rotate(${angle})`);
    flight.style.opacity = Math.min(1, (1 - progress) * 6);
    flight.querySelector('.trail-mask').style.strokeDashoffset = 1 - progress;
    clearTimeout(idleTimer);
    if (progress >= .999) clearFlight();
    else idleTimer = window.setTimeout(clearFlight, 220);
  }
  button?.addEventListener('click', () => {
    clearFlight();
    startY = window.scrollY;
    if (motion.allowed() && startY > 0) {
      const svg = button.querySelector('svg');
      const rect = button.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const bend = Math.min(86, innerWidth * .085) * motion.strength();
      const top = Math.max(40, (header?.getBoundingClientRect().bottom || 70) + 8);
      const route = `M${x} ${y} C${x - bend * 2} ${y * .69} ${x + 20} ${y * .46} ${x - bend} ${top}`;
      flight = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      flight.classList.add('paper-flight');
      flight.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('class', 'flight-route');
      path.setAttribute('d', route);
      path.setAttribute('fill', 'none'); path.setAttribute('stroke', 'currentColor'); path.setAttribute('stroke-width', '1.4'); path.setAttribute('stroke-dasharray', '3 6');
      path.setAttribute('mask', 'url(#paper-flight-trail)');
      const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
      const mask = document.createElementNS('http://www.w3.org/2000/svg', 'mask');
      mask.setAttribute('id', 'paper-flight-trail'); mask.setAttribute('maskUnits', 'userSpaceOnUse');
      mask.setAttribute('x', '0'); mask.setAttribute('y', '0');
      mask.setAttribute('width', String(innerWidth)); mask.setAttribute('height', String(innerHeight));
      const trail = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      trail.setAttribute('class', 'trail-mask'); trail.setAttribute('d', route); trail.setAttribute('fill', 'none');
      trail.setAttribute('stroke', 'white'); trail.setAttribute('stroke-width', '5');
      trail.setAttribute('pathLength', '1'); trail.setAttribute('stroke-dasharray', '1');
      mask.append(trail); defs.append(mask); flight.append(defs, path);
      const plane = svg.cloneNode(true);
      plane.setAttribute('class', 'paper-flight__plane'); plane.removeAttribute('id');
      plane.setAttribute('width', '28'); plane.setAttribute('height', '28');
      plane.setAttribute('x', '-14'); plane.setAttribute('y', '-14');
      const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      group.append(plane); flight.append(group);
      button.classList.add('in-flight');
      document.body.append(flight);
      window.addEventListener('scroll', follow, { passive: true });
      follow();
    }
    window.scrollTo({ top: 0, behavior: motion.allowed() ? 'smooth' : 'instant' });
  });
  window.addEventListener('wheel', clearFlight, { passive: true });
  window.addEventListener('touchstart', clearFlight, { passive: true });
  window.addEventListener('keydown', event => { if (['ArrowUp','PageUp','Home',' '].includes(event.key)) clearFlight(); });
  const sync = () => {
    document.body.toggleAttribute('data-page-paused', document.hidden);
    if (!motion.allowed()) clearFlight();
  };
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
  media.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => {
    document.body.setAttribute('data-page-paused', '');
    clearFlight(); stopPhotos(); revealObserver?.disconnect();
  });
  window.addEventListener('pageshow', () => {
    sync();
    watched.forEach(node => revealObserver?.observe(node));
    if (motion.allowed()) cards.filter(card => !card.dataset.journalSeen).forEach(card => photoObserver?.observe(card));
  });
  sync();
})();
