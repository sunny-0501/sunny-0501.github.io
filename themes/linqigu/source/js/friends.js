(() => {
  'use strict';
  const legacyGuestbook = document.querySelector('[data-guestbook-redirect]');
  if (legacyGuestbook) {
    const destination = new URL(legacyGuestbook.dataset.guestbookRedirect, window.location.href);
    if (destination.origin === window.location.origin) window.location.replace(destination.href);
    return;
  }
  const chooser = document.querySelector('.postcard-chooser');
  if (chooser) {
    const photo = chooser.parentElement.querySelector('img');
    const caption = chooser.querySelector('span');
    const views = [...chooser.querySelectorAll('button')];
    let request = 0;
    chooser.hidden = false;
    views.forEach(button => button.addEventListener('click', async () => {
      const id = ++request;
      const next = new Image();
      next.src = button.dataset.postcardSrc;
      try { await next.decode(); } catch {
        if (id === request) caption.textContent = '图片加载失败，请重试';
        return;
      }
      if (id !== request) return;
      views.forEach(view => view.setAttribute('aria-pressed', String(view === button)));
      caption.textContent = button.getAttribute('aria-label');
      if (photo.src === next.src) return;
      photo.src = next.src;
      photo.alt = button.dataset.alt;
      window.journalMotion?.play(photo, [{ opacity: .4 }, { opacity: 1 }], { duration: 320 });
    }));
  }
  const mailbox = document.querySelector('details#guestbook');
  const letterMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const letterMotionAllowed = () => !document.hidden && !letterMotion.matches && document.documentElement.dataset.motion !== 'reduced';
  let setMailboxOpen = (open) => { if (mailbox) mailbox.open = open; };
  const summary = mailbox?.querySelector('summary');
  const letterBody = mailbox?.querySelector('.harbor-letter__body');
  if (mailbox && summary && letterBody) {
    let expanded = mailbox.open;
    let progress = expanded ? 1 : 0;
    let frame = 0;
    let endHeight = 0;
    const stop = () => { cancelAnimationFrame(frame); frame = 0; };
    const draw = () => {
      mailbox.style.setProperty('--letter-progress', progress.toFixed(4));
      // Change layers only as the flap passes edge-on, in either direction.
      mailbox.style.setProperty('--letter-flap-layer', progress < .35 ? '4' : '0');
    };
    const syncAccess = () => {
      summary.setAttribute('aria-expanded', String(expanded));
      if (!expanded && letterBody.contains(document.activeElement)) summary.focus({ preventScroll: true });
      letterBody.inert = !expanded;
    };
    let revealForm = false;
    const cancelReveal = () => { revealForm = false; };
    window.addEventListener('wheel', cancelReveal, { passive: true });
    window.addEventListener('touchmove', cancelReveal, { passive: true });
    window.addEventListener('pagehide', cancelReveal);
    const finish = () => {
      stop();
      progress = expanded ? 1 : 0;
      mailbox.open = expanded;
      draw();
      syncAccess();
      mailbox.style.removeProperty('height');
      delete mailbox.dataset.letterAnimating;
      if (revealForm && expanded && !document.hidden) {
        const form = mailbox.querySelector('form');
        if (form && form.getBoundingClientRect().bottom > innerHeight - 16) {
          form.scrollIntoView({ block: 'nearest', behavior: letterMotionAllowed() ? 'smooth' : 'instant' });
        }
      }
      revealForm = false;
    };
    const targetHeight = () => {
      const style = getComputedStyle(mailbox);
      return summary.getBoundingClientRect().height + parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth) + (expanded ? letterBody.getBoundingClientRect().height : 0);
    };
    setMailboxOpen = (open, { animate = true } = {}) => {
      if (expanded === open && !frame && mailbox.open === open) return;
      const fromHeight = mailbox.getBoundingClientRect().height;
      const fromProgress = progress;
      stop();
      expanded = open;
      syncAccess();
      if (!animate || !letterMotionAllowed()) { finish(); return; }
      mailbox.style.height = `${fromHeight}px`;
      // Keep native content available until the closing animation has finished.
      mailbox.open = true;
      mailbox.dataset.letterAnimating = '';
      endHeight = targetHeight();
      const toProgress = expanded ? 1 : 0;
      const duration = (expanded ? 520 : 420) * Math.max(.35, Math.abs(toProgress - fromProgress));
      const started = performance.now();
      const tick = (time) => {
        const elapsed = Math.min(1, (time - started) / duration);
        const eased = 1 - Math.pow(1 - elapsed, 3);
        progress = fromProgress + (toProgress - fromProgress) * eased;
        mailbox.style.height = `${fromHeight + (endHeight - fromHeight) * eased}px`;
        draw();
        if (elapsed < 1) frame = requestAnimationFrame(tick);
        else finish();
      };
      frame = requestAnimationFrame(tick);
    };
    mailbox.dataset.letterReady = '';
    summary.setAttribute('aria-controls', letterBody.id);
    finish();
    summary.addEventListener('click', (event) => {
      event.preventDefault();
      revealForm = !expanded;
      setMailboxOpen(!expanded);
    });
    if ('ResizeObserver' in window) new ResizeObserver(() => {
      if (frame && Math.abs(targetHeight() - endHeight) > .5) setMailboxOpen(expanded);
    }).observe(letterBody);
    const syncMotion = () => { if (!letterMotionAllowed()) finish(); };
    letterMotion.addEventListener('change', syncMotion);
    new MutationObserver(syncMotion).observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
    document.addEventListener('visibilitychange', syncMotion);
    window.addEventListener('pagehide', finish);
    window.addEventListener('pageshow', finish);
  }
  const revealMailbox = (initial = false) => {
    if (window.location.hash !== '#guestbook' || !mailbox) return;
    setMailboxOpen(true, { animate: false });
    if (initial) requestAnimationFrame(() => mailbox.scrollIntoView({ block: 'start', behavior: 'instant' }));
  };
  revealMailbox(true);
  window.addEventListener('hashchange', () => revealMailbox());
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
    const url = new URL(link.href, location.href);
    if (url.origin === location.origin && url.pathname === location.pathname && url.search === location.search && url.hash === '#guestbook') setMailboxOpen(true, { animate: false });
  });
  const message = document.querySelector('#guestbookMessage');
  const count = document.querySelector('#guestbookCount');
  message?.addEventListener('input', () => {
    if (count) count.textContent = `${message.value.length} / 1200`;
    window.journalMotion.play(document.querySelector('.letter-pen'), [
      { transform: 'translate(-2px, 1px) rotate(-12deg)' }, { transform: 'translate(2px, -2px)' }, { transform: 'none' }
    ], { duration: 220 });
  });
  const feed = document.querySelector('#feedAddress');
  const siteInfo = feed || document.querySelector('#friendSiteInfo');
  const copyButton = document.querySelector('[data-copy-site], [data-copy-feed]');
  const copyStatus = document.querySelector('#siteCopyStatus, #feedCopyStatus');
  const copyLabel = feed ? copyButton : copyButton?.querySelector('[data-copy-label]');
  if (copyButton) copyButton.hidden = false;
  let copyPending = false;
  let copyTimer = 0;
  let copyRequest = 0;
  const setCopyState = (state) => {
    if (!copyButton) return;
    copyButton.dataset.copyState = state;
    copyButton.setAttribute('aria-busy', String(state === 'copying'));
    copyButton.setAttribute('aria-disabled', String(state === 'copying'));
    if (copyLabel) copyLabel.textContent = { idle: feed ? '复制地址' : '复制本站信息', copying: '正在复制…', copied: '已复制', failed: '重试复制' }[state];
  };
  copyButton?.addEventListener('click', async () => {
    if (!siteInfo || copyPending) return;
    clearTimeout(copyTimer);
    copyPending = true;
    const request = ++copyRequest;
    setCopyState('copying');
    try {
      await navigator.clipboard.writeText(siteInfo.textContent);
      if (request !== copyRequest) return;
      setCopyState('copied');
      if (copyStatus) copyStatus.textContent = feed ? '已复制订阅地址，粘贴到阅读器即可。' : '本站信息已复制，可以粘贴到你的友链页。';
      copyTimer = setTimeout(() => setCopyState('idle'), 2600);
    } catch {
      if (request !== copyRequest) return;
      const range = document.createRange();
      range.selectNodeContents(siteInfo);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      setCopyState('failed');
      if (copyStatus) copyStatus.textContent = feed ? '已选中地址，长按或按 Ctrl / ⌘ + C 复制。' : '请按 Ctrl / ⌘ + C 复制已选中的站点信息。';
    } finally {
      if (request === copyRequest) copyPending = false;
    }
  });
  window.addEventListener('pagehide', () => {
    copyRequest += 1;
    copyPending = false;
    clearTimeout(copyTimer);
    setCopyState('idle');
  });
  document.querySelectorAll('.harbor-friend__avatar img').forEach((avatar) => {
    const hideBrokenAvatar = () => { avatar.hidden = true; };
    avatar.addEventListener('error', hideBrokenAvatar, { once: true });
    if (avatar.complete && !avatar.naturalWidth) hideBrokenAvatar();
  });

  const cards = [...document.querySelectorAll('.harbor-friend')];
  if (!cards.length) return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const precisePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const motionAllowed = () => !reduceMotion.matches && document.documentElement.dataset.motion !== 'reduced' && precisePointer.matches;
  let activeCard = null;
  let activeBounds = null;
  let pointerFrame = 0;
  let pendingPointer = null;
  const resetCard = () => {
    if (pointerFrame) cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
    activeCard?.style.removeProperty('--friend-tilt-x');
    activeCard?.style.removeProperty('--friend-tilt-y');
    activeCard = null;
    activeBounds = null;
  };
  cards.forEach((card) => {
    card.addEventListener('pointerenter', () => {
      resetCard();
      if (!motionAllowed()) return;
      activeCard = card;
      activeBounds = card.getBoundingClientRect();
    });
    card.addEventListener('pointermove', (event) => {
      if (activeCard !== card || !activeBounds || !motionAllowed()) return;
      pendingPointer = { x: event.clientX, y: event.clientY };
      if (pointerFrame) return;
      pointerFrame = requestAnimationFrame(() => {
        pointerFrame = 0;
        if (!activeCard || !activeBounds || !pendingPointer) return;
        const x = Math.max(-.5, Math.min(.5, (pendingPointer.x - activeBounds.left) / activeBounds.width - .5));
        const y = Math.max(-.5, Math.min(.5, (pendingPointer.y - activeBounds.top) / activeBounds.height - .5));
        activeCard.style.setProperty('--friend-tilt-x', `${(-y * 5).toFixed(2)}deg`);
        activeCard.style.setProperty('--friend-tilt-y', `${(x * 5).toFixed(2)}deg`);
      });
    });
    card.addEventListener('pointerleave', resetCard);
    card.addEventListener('pointercancel', resetCard);
  });
  window.addEventListener('resize', resetCard, { passive: true });
  window.addEventListener('scroll', resetCard, { passive: true });
  reduceMotion.addEventListener('change', resetCard);
  precisePointer.addEventListener('change', resetCard);
  new MutationObserver(resetCard).observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
})();
