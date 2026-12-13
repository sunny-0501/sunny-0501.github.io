(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const nativeTransitions = 'onpageswap' in window && 'onpagereveal' in window && CSS.supports('view-transition-name', 'none');
  let savedMotion = true;
  try {
    const stored = localStorage.getItem('blog-wind-intensity');
    if (stored !== null) {
      const value = Number(stored);
      savedMotion = !Number.isFinite(value) || Math.round(Math.max(0, Math.min(100, value)) / 10) > 0;
    } else savedMotion = localStorage.getItem('blog-reduce-motion') !== 'true' && localStorage.getItem('blog-wind') !== 'false';
  } catch { /* Navigation remains available when storage is blocked. */ }
  const motionAllowed = () => !reduced.matches && (root.dataset.motion ? root.dataset.motion !== 'reduced' : savedMotion);
  let activeTransition = null;
  let resetTimer = 0;
  root.dataset.pageTransition = nativeTransitions ? 'native' : 'fallback';

  const clearFallback = () => {
    clearTimeout(resetTimer);
    delete root.dataset.pageEnter;
    delete root.dataset.pageLeave;
  };
  const enter = () => {
    clearFallback();
    if (nativeTransitions || !motionAllowed() || document.hidden) return;
    root.dataset.pageEnter = '';
    if (document.readyState !== 'loading') resetTimer = setTimeout(clearFallback, 700);
  };
  // Run in the head so reduced-motion preferences and first paint agree.
  enter();
  document.addEventListener('DOMContentLoaded', () => {
    if (root.hasAttribute('data-page-enter')) resetTimer = setTimeout(clearFallback, 700);
  }, { once: true });
  document.addEventListener('animationend', (event) => {
    if (event.animationName === 'voyage-page-in' && event.target.matches('body > .site-shell')) clearFallback();
  });

  window.addEventListener('pageswap', (event) => {
    event.viewTransition?.ready.catch(() => {});
    if (!motionAllowed()) event.viewTransition?.skipTransition();
  });
  window.addEventListener('pagereveal', (event) => {
    const transition = event.viewTransition;
    if (!transition) return;
    transition.ready.catch(() => {});
    if (!motionAllowed()) { transition.skipTransition(); return; }
    activeTransition = transition;
    const clear = () => { if (activeTransition === transition) activeTransition = null; };
    transition.finished.then(clear, clear);
  });

  // Never delay, replace or fetch a navigation: the browser owns its history.
  document.addEventListener('DOMContentLoaded', () => document.addEventListener('click', (event) => {
    if (nativeTransitions || !motionAllowed() || document.hidden || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!link || link.hasAttribute('download') || link.relList.contains('external') || (link.target && link.target !== '_self')) return;
    const destination = new URL(link.href, location.href);
    if (!['http:', 'https:'].includes(destination.protocol) || destination.origin !== location.origin) return;
    if (destination.pathname === location.pathname && destination.search === location.search) return;
    const filename = destination.pathname.split('/').pop();
    if (filename.includes('.') && !/\.html?$/i.test(filename)) return;
    clearFallback();
    root.dataset.pageLeave = '';
    // A slow, failed or cancelled navigation must leave the current page usable.
    resetTimer = setTimeout(clearFallback, 700);
  }), { once: true });

  const syncMotion = () => {
    if (motionAllowed() && !document.hidden) return;
    clearFallback();
    activeTransition?.skipTransition();
  };
  reduced.addEventListener('change', syncMotion);
  new MutationObserver(syncMotion).observe(root, { attributes: true, attributeFilter: ['data-motion'] });
  document.addEventListener('visibilitychange', syncMotion);
  window.addEventListener('pagehide', clearFallback);
  window.addEventListener('pageshow', (event) => { if (event.persisted) enter(); });
})();
