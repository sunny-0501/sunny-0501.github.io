(() => {
  'use strict';
  const root = document.documentElement;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const allowed = () => !document.hidden && !motion.matches && root.dataset.motion !== 'reduced';
  const readStrength = () => {
    const input = document.querySelector('#windIntensity');
    const value = input ? Number(input.value) / 100 : parseFloat(getComputedStyle(root).getPropertyValue('--journal-motion-strength'));
    return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : .6;
  };
  let suspended = false;
  const hero = document.querySelector('.voyage-hero');
  const sceneWindow = hero?.querySelector('[data-scene-window]');
  const pictures = [...(hero?.querySelectorAll('[data-scene-image]') || [])];
  const choices = [...(hero?.querySelectorAll('[data-scene-select]') || [])];
  const sceneStatus = hero?.querySelector('[data-scene-status]');
  let current = 0;
  let revision = 0;
  let gustTimer;
  let sceneWipeTimer;
  let cancelImageWait;
  let pendingChoice;
  const setPendingChoice = (choice) => {
    pendingChoice?.removeAttribute('aria-busy');
    pendingChoice = choice;
    if (choice) {
      choice.setAttribute('aria-busy', 'true');
      sceneWindow.setAttribute('aria-busy', 'true');
    } else sceneWindow?.removeAttribute('aria-busy');
  };
  const stopSceneWipe = () => { window.clearTimeout(sceneWipeTimer); sceneWindow?.classList.remove('is-wiping'); };
  const playSceneWipe = () => {
    if (!sceneWindow || !allowed() || suspended || !readStrength()) return;
    stopSceneWipe();
    void sceneWindow.offsetWidth;
    sceneWindow.classList.add('is-wiping');
    sceneWipeTimer = window.setTimeout(stopSceneWipe, 720);
  };
  const stopGust = () => { window.clearTimeout(gustTimer); hero?.classList.remove('is-gust'); };
  const waitForImage = (picture) => {
    if (picture.complete) return picture.naturalWidth ? Promise.resolve() : Promise.reject(new Error('Image unavailable'));
    return new Promise((resolve, reject) => {
      const clean = () => {
        picture.removeEventListener('load', loaded);
        picture.removeEventListener('error', failed);
        if (cancelImageWait === cancel) cancelImageWait = null;
      };
      const loaded = () => { clean(); picture.naturalWidth ? resolve() : reject(new Error('Image unavailable')); };
      const failed = () => { clean(); reject(new Error('Image unavailable')); };
      const cancel = () => { clean(); reject(new Error('Scene superseded')); };
      cancelImageWait = cancel;
      picture.addEventListener('load', loaded, { once: true });
      picture.addEventListener('error', failed, { once: true });
    });
  };
  let roaming = false;
  const chooseScene = async (index, shuffle = false) => {
    if (!pictures[index] || !sceneWindow || suspended) return;
    const request = ++revision;
    cancelImageWait?.();
    stopSceneWipe();
    document.dispatchEvent(new CustomEvent('houseboat:scenepending', { detail: { index, revision: request } }));
    if (sceneStatus) sceneStatus.textContent = '';
    if (index === current && !roaming) return setPendingChoice(null);
    const picture = pictures[index];
    const decoded = typeof picture.decode === 'function';
    setPendingChoice(choices[index]);
    if (!picture.complete) picture.fetchPriority = 'high';
    picture.loading = 'eager';
    try {
      if (decoded) await picture.decode();
      else await waitForImage(picture);
      if (request !== revision || suspended) return;
      if (!picture.naturalWidth) throw new Error('Image unavailable');
      const detail = {
        index, shuffle, previousIndex: current, revision: request, decoded,
        tone: picture.dataset.sceneTone || 'day',
        name: choices[index]?.querySelector('.scene-frame-name')?.textContent.trim() || (choices[index]?.getAttribute('aria-label') || picture.alt).replace(/^(?:看|选择场景：)/, ''),
        work: picture.dataset.sceneWork || '',
        caption: picture.dataset.sceneCaption || ''
      };
      pictures.forEach((item, position) => {
        item.classList.toggle('is-current', position === index);
        item.setAttribute('aria-hidden', String(position !== index));
      });
      choices.forEach((choice, position) => choice.setAttribute('aria-pressed', String(position === index)));
      hero.querySelectorAll('[data-scene-name]').forEach((node) => { node.textContent = detail.name; });
      hero.querySelectorAll('[data-scene-work]:not(img)').forEach((node) => {
        node.textContent = detail.work;
        node.hidden = !detail.work;
      });
      hero.querySelectorAll('[data-scene-caption]:not(img)').forEach((node) => { node.textContent = detail.caption; });
      sceneWindow.dataset.tone = detail.tone;
      hero.dataset.tone = detail.tone;
      hero.style.setProperty('--port', index);
      current = index;
      roaming = shuffle;
      setPendingChoice(null);
      if (sceneStatus) sceneStatus.textContent = '';
      if (decoded) playSceneWipe();
      document.dispatchEvent(new CustomEvent('houseboat:scenechange', { detail }));
    } catch {
      if (request === revision && sceneStatus) sceneStatus.textContent = '这张图片暂时没能打开，再试试其他的。';
    } finally {
      if (request === revision && pendingChoice) setPendingChoice(null);
    }
  };
  if (sceneWindow && pictures.length && choices.length) {
    const controls = hero.querySelector('.cover-route');
    if (controls && choices.length > 1) controls.hidden = false;
    sceneWindow.dataset.tone = pictures[0].dataset.sceneTone;
    choices.forEach((choice, index) => {
      choice.addEventListener('click', () => chooseScene(index));
      choice.addEventListener('keydown', (event) => {
        if (event.metaKey || event.altKey || event.ctrlKey) return;
        const target = {
          ArrowLeft: (index + choices.length - 1) % choices.length,
          ArrowRight: (index + 1) % choices.length,
          Home: 0,
          End: choices.length - 1
        }[event.key];
        if (target === undefined) return;
        event.preventDefault();
        choices[target].focus({ preventScroll: true });
        chooseScene(target);
      });
    });
    hero.querySelector('[data-scene-shuffle]')?.addEventListener('click', () => {
      const candidates = pictures.map((_, index) => index).filter((index) => index !== current);
      chooseScene(candidates[Math.floor(Math.random() * candidates.length)], true);
    });
    const gust = hero.querySelector('[data-gust]');
    if (gust) {
      gust.hidden = false;
      gust.addEventListener('click', () => {
        stopGust();
        if (sceneStatus) sceneStatus.textContent = '';
        if (!allowed() || !readStrength()) {
          chooseScene((current + 1) % pictures.length);
          if (sceneStatus) sceneStatus.textContent = '已换一张风景。';
          return;
        }
        void hero.offsetWidth;
        const strength = readStrength();
        hero.dataset.gustLevel = strength <= .4 ? 'gentle' : 'full';
        hero.classList.add('is-gust');
        gustTimer = window.setTimeout(stopGust, (2.15 - strength * .55) * 1000);
        if (sceneStatus) sceneStatus.textContent = '起风了。';
      });
    }
  }
  const notepad = document.querySelector('[data-desk-notepad]');
  const notes = [...(notepad?.querySelectorAll('[data-desk-note]') || [])];
  const nextNote = notepad?.querySelector('[data-desk-next]');
  if (notes.length > 1 && nextNote) {
    let noteIndex = 0;
    nextNote.hidden = false;
    notes.forEach((note) => note.addEventListener('animationend', () => note.classList.remove('is-entering')));
    const showNote = (index) => {
      notes.forEach((note, noteIndex) => {
        note.hidden = noteIndex !== index;
        note.classList.remove('is-entering');
      });
      if (!allowed() || !readStrength()) return;
      const note = notes[index];
      void note.offsetWidth;
      note.classList.add('is-entering');
    };
    nextNote.addEventListener('click', () => {
      noteIndex = (noteIndex + 1) % notes.length;
      showNote(noteIndex);
      const count = notepad.querySelector('[data-desk-count]');
      if (count) count.textContent = `${noteIndex + 1} / ${notes.length}`;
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
      if (index === prints.length - 1) print.removeAttribute('aria-hidden');
      else print.setAttribute('aria-hidden', 'true');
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
      if (!allowed() || !readStrength()) { finishFlip(); return; }
      flipping.classList.add('is-flipping');
      flipTimer = window.setTimeout(finishFlip, 450);
    });
    stack.addEventListener('animationend', (event) => { if (event.animationName === 'print-flip') finishFlip(); });
    syncPrints();
  }
  const letter = document.querySelector('.desk-letter');
  const stopLetterOpen = () => letter?.classList.remove('is-opening');
  if (letter) {
    letter.addEventListener('pointerdown', event => { if (event.pointerType !== 'mouse' && allowed()) letter.classList.add('is-opening'); }, { passive: true });
    document.addEventListener('pointerup', stopLetterOpen, { passive: true });
    document.addEventListener('pointercancel', stopLetterOpen, { passive: true });
    window.addEventListener('blur', stopLetterOpen);
  }
  const stopFeedback = () => {
    stopGust();
    stopSceneWipe();
    finishFlip();
    stopLetterOpen();
    notes.forEach((note) => note.classList.remove('is-entering'));
  };
  const motionObserver = new MutationObserver(() => syncMotion());
  const syncMotion = () => {
    stopFeedback();
    motionObserver.disconnect();
    if (!suspended && !document.hidden) motionObserver.observe(root, { attributes: true, attributeFilter: ['data-motion'] });
  };
  motion.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  document.querySelector('#windIntensity')?.addEventListener('input', syncMotion);
  window.addEventListener('pagehide', () => {
    suspended = true;
    revision += 1;
    cancelImageWait?.();
    setPendingChoice(null);
    if (sceneStatus) sceneStatus.textContent = '';
    stopFeedback();
    motionObserver.disconnect();
  });
  window.addEventListener('pageshow', () => { suspended = false; syncMotion(); });
  syncMotion();
})();
