(() => {
  'use strict';
  const hero = document.querySelector('.voyage-hero');
  const books = [...document.querySelectorAll('.desk-books .desk-book')];
  if (!hero && !books.length) return;

  const root = document.documentElement;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const allowed = () => !document.hidden && !motion.matches && root.dataset.motion !== 'reduced';
  const readStrength = () => {
    const input = document.querySelector('#windIntensity');
    const value = input ? Number(input.value) / 100 : parseFloat(getComputedStyle(root).getPropertyValue('--journal-motion-strength'));
    return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : .6;
  };
  let suspended = false;
  const canAnimate = () => !suspended && allowed() && readStrength() > 0;
  const running = new Map();
  const stop = (node) => {
    const animation = running.get(node);
    if (!animation) return;
    running.delete(node);
    animation.onfinish = animation.oncancel = null;
    animation.cancel();
  };
  const play = (node, frames, options = {}) => {
    stop(node);
    if (!node || !canAnimate() || typeof node.animate !== 'function') return;
    const animation = node.animate(frames, { duration: 460, easing: 'cubic-bezier(.2,.7,.3,1)', ...options });
    running.set(node, animation);
    const finish = () => {
      if (running.get(node) === animation) running.delete(node);
      animation.onfinish = animation.oncancel = null;
      animation.cancel();
    };
    animation.onfinish = animation.oncancel = finish;
  };
  // CSS owns the final stop. During a crossing, sample the same SVG as the
  // dotted route and keep a fractional station for mid-journey reversals.
  const boat = hero?.querySelector('.route-boat');
  const trace = hero?.querySelector('.route-trace path');
  const count = hero?.querySelectorAll('[data-scene-select]').length;
  const ferry = { port: 0 };
  let crossing;
  const dock = () => {
    crossing?.kill();
    crossing = null;
    boat?.style.removeProperty('transform');
  };
  const sail = ({ previousIndex, index }) => {
    if (!boat || !trace || !window.gsap || !canAnimate()) return dock();
    if (!crossing) ferry.port = previousIndex;
    crossing?.kill();
    const length = trace.getTotalLength();
    const svg = trace.ownerSVGElement;
    const height = svg.viewBox.baseVal.height;
    const scale = svg.clientHeight / height;
    const draw = () => {
      const point = trace.getPointAtLength(length * (ferry.port + .5) / count);
      const rise = (point.y - height / 2) * scale;
      boat.style.transform = `translate(${ferry.port * 100}%, ${rise}px)`;
    };
    draw();
    crossing = window.gsap.to(ferry, {
      port: index, duration: .4 + Math.abs(index - ferry.port) * .13,
      ease: 'power2.inOut', onUpdate: draw, onComplete: dock
    });
  };
  const stopAll = () => { dock(); [...running.keys()].forEach(stop); };
  const decorate = (parent, className) => {
    const node = document.createElement('span');
    node.className = className;
    node.setAttribute('aria-hidden', 'true');
    parent.append(node);
    return node;
  };

  // Reveal the ink only when the next illustration is ready.
  const ink = [...(hero?.querySelectorAll('.cover-caption :is([data-scene-work], [data-scene-caption])') || [])];
  ink.forEach((node) => node.classList.add('scene-detail-ink'));
  const stopScene = () => ink.forEach(stop);
  let sceneRevision = 0;
  document.addEventListener('houseboat:scenepending', ({ detail }) => {
    sceneRevision = Math.max(sceneRevision, detail?.revision || 0);
    stopScene();
  });
  document.addEventListener('houseboat:scenechange', ({ detail }) => {
    if (!detail || detail.revision < sceneRevision) return;
    sceneRevision = detail.revision;
    stopScene();
    sail(detail);
    if (!detail.decoded || !canAnimate()) return;
    const strength = readStrength();
    ink.filter((node) => node.textContent.trim()).forEach((node, index) => {
      play(node, [{ opacity: .18 }, { opacity: .76, offset: .6 }, { opacity: 1 }], {
        duration: 300 + strength * 140, delay: Math.min(index, 2) * 45, fill: 'backwards'
      });
    });
  });

  const bindDetail = (control, decoration, reveal, activate = false) => {
    control.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse' && finePointer.matches) reveal();
    }, { passive: true });
    control.addEventListener('pointerleave', () => stop(decoration), { passive: true });
    control.addEventListener('focus', () => { if (control.matches(':focus-visible')) reveal(); });
    control.addEventListener('blur', () => stop(decoration));
    control.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'mouse') stop(decoration);
    }, { passive: true });
    control.addEventListener('pointercancel', () => stop(decoration), { passive: true });
    if (activate) control.addEventListener('click', reveal);
  };

  // A single leaf slips out of a topic spine, then tucks itself back in.
  books.forEach((book) => {
    book.classList.add('scene-detail-book');
    const leaf = decorate(book, 'scene-detail-bookmark');
    const reveal = () => {
      const strength = readStrength();
      play(leaf, [
        { opacity: 0, transform: 'translateY(3px) rotate(12deg)' },
        { opacity: 1, transform: `translateY(${-9 - strength * 9}px) rotate(${-7 - strength * 8}deg)`, offset: .4 },
        { opacity: .95, transform: `translateY(${-7 - strength * 7}px) rotate(-5deg)`, offset: .65 },
        { opacity: 0, transform: 'translateY(3px) rotate(12deg)' }
      ], { duration: 560 + strength * 160 });
    };
    bindDetail(book, leaf, reveal);
  });

  // The existing arrow folds like a ribbon; the anchor keeps its native action.
  const open = hero?.querySelector('.cover-actions a.journal-button[href="#articles"]');
  const arrow = open?.querySelector('span[aria-hidden="true"]');
  if (arrow) {
    open.classList.add('scene-detail-open');
    arrow.classList.add('scene-detail-arrow');
    const reveal = () => {
      const strength = readStrength();
      play(arrow, [
        { transform: 'perspective(100px) rotateX(0deg) rotate(0deg) translateY(0)' },
        { transform: `perspective(100px) rotateX(${-20 - strength * 15}deg) rotate(${-5 - strength * 6}deg) translateY(${1 + strength * 2}px)`, offset: .4 },
        { transform: 'perspective(100px) rotateX(0deg) rotate(0deg) translateY(0)' }
      ], { duration: 380 + strength * 160 });
    };
    bindDetail(open, arrow, reveal, true);
  }

  // Respect motion changes during a crossing as well as between selections.
  const preferenceObserver = new MutationObserver(() => syncMotion());
  const syncMotion = () => {
    stopAll();
    preferenceObserver.disconnect();
    if (!suspended && !document.hidden) preferenceObserver.observe(root, { attributes: true, attributeFilter: ['data-motion'] });
  };
  motion.addEventListener('change', syncMotion);
  finePointer.addEventListener('change', syncMotion);
  document.querySelector('#windIntensity')?.addEventListener('input', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  window.addEventListener('blur', stopAll);
  window.addEventListener('pagehide', () => {
    suspended = true;
    stopAll();
    preferenceObserver.disconnect();
  });
  window.addEventListener('pageshow', () => { suspended = false; syncMotion(); });
  syncMotion();
})();
