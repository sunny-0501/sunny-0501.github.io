(() => {
  'use strict';
  const root = document.documentElement;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const allowed = () => !motion.matches && root.dataset.motion !== 'reduced';
  const intensity = () => Number(document.querySelector('#windIntensity')?.value ?? 60) / 100;
  const hero = document.querySelector('.voyage-hero');
  const sceneWindow = hero?.querySelector('[data-scene-window]');
  const pictures = [...(hero?.querySelectorAll('[data-scene-image]') || [])];
  const choices = [...(hero?.querySelectorAll('[data-scene-select]') || [])];
  const sceneStatus = hero?.querySelector('[data-scene-status]');
  const animations = new Set();
  let current = 0;
  let revision = 0;
  let gustTimer;
  let parallaxFrame = 0;

  // Short gestures are cancellable, including when the preference changes mid-animation.
  const animate = async (element, keyframes, options) => {
    if (!element || !allowed() || typeof element.animate !== 'function') return;
    const animation = element.animate(keyframes, options);
    animations.add(animation);
    try { await animation.finished; } catch { /* Motion preferences can cancel a gesture. */ }
    finally { animations.delete(animation); }
  };
  const stopGust = () => {
    window.clearTimeout(gustTimer);
    hero?.classList.remove('is-gust');
  };
  const resetParallax = () => {
    window.cancelAnimationFrame(parallaxFrame);
    parallaxFrame = 0;
    sceneWindow?.style.removeProperty('--drift-x');
    sceneWindow?.style.removeProperty('--drift-y');
  };
  const chooseScene = async (index) => {
    if (!pictures[index]) return;
    const request = ++revision;
    if (index === current) {
      sceneWindow.removeAttribute('aria-busy');
      if (sceneStatus) sceneStatus.textContent = '';
      return;
    }
    const picture = pictures[index];
    picture.loading = 'eager';
    sceneWindow.setAttribute('aria-busy', 'true');
    try {
      if (typeof picture.decode === 'function') await picture.decode();
      if (!picture.naturalWidth) throw new Error('Image unavailable');
      if (request !== revision) return;
      pictures.forEach((item, position) => {
        item.classList.toggle('is-current', position === index);
        item.setAttribute('aria-hidden', String(position !== index));
      });
      choices.forEach((choice, position) => choice.setAttribute('aria-pressed', String(position === index)));
      const label = choices[index].getAttribute('aria-label').replace(/^看/, '');
      const name = hero.querySelector('[data-scene-name]');
      if (name) name.textContent = label;
      const count = hero.querySelector('[data-scene-count]');
      if (count) count.textContent = String(index + 1).padStart(2, '0');
      const annotation = hero.querySelector('.scene-annotation [data-scene-caption]');
      if (annotation) {
        annotation.textContent = picture.dataset.sceneCaption;
        animate(annotation, [{ opacity: 0, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], { duration: 550, easing: 'cubic-bezier(.22,1,.36,1)' });
      }
      sceneWindow.dataset.tone = picture.dataset.sceneTone;
      current = index;
      if (sceneStatus) sceneStatus.textContent = '';
    } catch {
      if (request === revision && sceneStatus) sceneStatus.textContent = '这张风景暂时没能打开，请选另一张或稍后重试。';
    } finally {
      if (request === revision) sceneWindow.removeAttribute('aria-busy');
    }
  };

  if (pictures.length && choices.length) {
    const controls = hero.querySelector('.scene-controls');
    if (controls) controls.hidden = false;
    sceneWindow.dataset.tone = pictures[0].dataset.sceneTone;
    choices.forEach((choice, index) => choice.addEventListener('click', () => chooseScene(index)));
    hero.querySelector('[data-scene-shuffle]')?.addEventListener('click', () => {
      const offset = 1 + Math.floor(Math.random() * (pictures.length - 1));
      chooseScene((current + offset) % pictures.length);
    });
    sceneWindow.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      chooseScene((current + (event.key === 'ArrowRight' ? 1 : -1) + pictures.length) % pictures.length);
    });
    let touchStart = null;
    sceneWindow.addEventListener('touchstart', (event) => {
      touchStart = event.touches.length === 1 && !event.target.closest('button')
        ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
    }, { passive: true });
    sceneWindow.addEventListener('touchend', (event) => {
      if (!touchStart || !event.changedTouches.length) return;
      const dx = event.changedTouches[0].clientX - touchStart.x;
      const dy = event.changedTouches[0].clientY - touchStart.y;
      touchStart = null;
      if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      chooseScene((current + (dx < 0 ? 1 : -1) + pictures.length) % pictures.length);
    }, { passive: true });
    sceneWindow.addEventListener('touchcancel', () => { touchStart = null; }, { passive: true });

    const gust = hero.querySelector('[data-gust]');
    if (gust) {
      gust.hidden = false;
      gust.addEventListener('click', () => {
        stopGust();
        if (!allowed()) {
          chooseScene((current + 1) % pictures.length);
          return;
        }
        void hero.offsetWidth;
        hero.classList.add('is-gust');
        gustTimer = window.setTimeout(stopGust, 2000);
        if (sceneStatus) sceneStatus.textContent = '起风了，纸飞机出发了。';
      });
    }
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      sceneWindow.addEventListener('pointermove', (event) => {
        if (!allowed() || document.hidden || event.pointerType === 'touch') return;
        const bounds = sceneWindow.getBoundingClientRect();
        const x = ((event.clientX - bounds.left) / bounds.width - .5) * 16 * intensity();
        const y = ((event.clientY - bounds.top) / bounds.height - .5) * 12 * intensity();
        window.cancelAnimationFrame(parallaxFrame);
        parallaxFrame = window.requestAnimationFrame(() => {
          sceneWindow.style.setProperty('--drift-x', `${x.toFixed(2)}px`);
          sceneWindow.style.setProperty('--drift-y', `${y.toFixed(2)}px`);
        });
      }, { passive: true });
      sceneWindow.addEventListener('pointerleave', resetParallax, { passive: true });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        hero.classList.toggle('is-in-view', entry.isIntersecting);
        if (!entry.isIntersecting) { stopGust(); resetParallax(); }
      }, { threshold: .05 }).observe(hero);
    } else hero.classList.add('is-in-view');

    // The opening sequence starts after the boarding pass, so it is actually seen.
    const arrive = () => document.body.classList.add('is-arrived');
    const boarding = document.querySelector('#boardingDialog');
    if (boarding?.open) boarding.addEventListener('close', arrive, { once: true });
    else window.requestAnimationFrame(arrive);
  }

  const notepad = document.querySelector('[data-desk-notepad]');
  const notes = [...(notepad?.querySelectorAll('[data-desk-note]') || [])];
  const nextNote = notepad?.querySelector('[data-desk-next]');
  if (notes.length > 1 && nextNote) {
    let noteIndex = 0;
    let noteBusy = false;
    nextNote.hidden = false;
    nextNote.addEventListener('click', async () => {
      if (noteBusy) return;
      noteBusy = true;
      nextNote.setAttribute('aria-disabled', 'true');
      nextNote.setAttribute('aria-busy', 'true');
      const oldNote = notes[noteIndex];
      try {
        await animate(oldNote, [{ opacity: 1, transform: 'rotateX(0deg)' }, { opacity: 0, transform: 'rotateX(-12deg) translateY(-7px)' }], { duration: 160, easing: 'ease-in' });
        noteIndex = (noteIndex + 1) % notes.length;
        notes.forEach((note, index) => { note.hidden = index !== noteIndex; });
        const count = notepad.querySelector('[data-desk-count]');
        if (count) count.textContent = `${noteIndex + 1} / ${notes.length}`;
        await animate(notes[noteIndex], [{ opacity: 0, transform: 'rotateX(10deg) translateY(7px)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.22,1,.36,1)' });
      } finally {
        noteBusy = false;
        nextNote.removeAttribute('aria-disabled');
        nextNote.removeAttribute('aria-busy');
      }
    });
  }

  const pile = document.querySelector('[data-photo-pile]');
  const stack = pile?.querySelector('.photo-pile__stack');
  const flip = pile?.querySelector('[data-pile-next]');
  let flipping = null;
  let flipTimer;
  const syncPrints = () => {
    const prints = [...stack.querySelectorAll('[data-pile-print]')];
    prints.forEach((print, index) => {
      print.style.setProperty('--pile-position', index);
      print.tabIndex = index === prints.length - 1 ? 0 : -1;
      print.setAttribute('aria-hidden', String(index !== prints.length - 1));
    });
    const status = pile.querySelector('[data-pile-status]');
    if (status) status.textContent = prints[prints.length - 1].querySelector('img').alt;
  };
  const finishFlip = () => {
    window.clearTimeout(flipTimer);
    if (!flipping) return;
    flipping.classList.remove('is-flipping');
    stack.prepend(flipping);
    flipping = null;
    syncPrints();
  };
  if (stack && flip) {
    flip.hidden = false;
    flip.addEventListener('click', () => {
      finishFlip();
      flipping = stack.lastElementChild;
      if (!allowed()) { finishFlip(); return; }
      flipping.classList.add('is-flipping');
      flipTimer = window.setTimeout(finishFlip, 450);
    });
    stack.addEventListener('animationend', (event) => { if (event.animationName === 'print-flip') finishFlip(); });
    syncPrints();
  }
  const syncMotion = () => {
    if (!allowed()) {
      stopGust();
      finishFlip();
      resetParallax();
      animations.forEach((animation) => animation.cancel());
    }
  };
  motion.addEventListener('change', syncMotion);
  document.querySelector('#windIntensity')?.addEventListener('input', syncMotion);
  new MutationObserver(syncMotion).observe(root, { attributes: true, attributeFilter: ['data-motion'] });
  const syncVisibility = () => {
    document.body.classList.toggle('is-page-hidden', document.hidden);
    if (document.hidden) { stopGust(); finishFlip(); resetParallax(); }
  };
  document.addEventListener('visibilitychange', syncVisibility);
  window.addEventListener('pageshow', syncVisibility);
  window.addEventListener('pagehide', () => {
    stopGust();
    finishFlip();
    resetParallax();
    animations.forEach((animation) => animation.cancel());
  });
})();
