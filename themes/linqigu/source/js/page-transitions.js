(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let savedMotion = true;
  try {
    const stored = localStorage.getItem('blog-wind-intensity');
    if (stored !== null) {
      const value = Number(stored);
      savedMotion = !Number.isFinite(value) || Math.round(Math.max(0, Math.min(100, value)) / 10) > 0;
    } else savedMotion = localStorage.getItem('blog-reduce-motion') !== 'true' && localStorage.getItem('blog-wind') !== 'false';
  } catch { /* Navigation remains available when storage is blocked. */ }
  const motionAllowed = () => !reduced.matches && (root.dataset.motion ? root.dataset.motion !== 'reduced' : savedMotion);
  let resetTimer = 0;
  const clearEntrance = () => {
    clearTimeout(resetTimer);
    delete root.dataset.pageEnter;
  };

  // Set the preference before first paint; history restores keep their existing view.
  const navigation = performance.getEntriesByType('navigation')[0];
  if (motionAllowed() && !document.hidden && navigation?.type !== 'back_forward') root.dataset.pageEnter = '';
  document.addEventListener('DOMContentLoaded', () => {
    if (root.hasAttribute('data-page-enter')) resetTimer = setTimeout(clearEntrance, 300);
  }, { once: true });
  const finishEntrance = (event) => {
    if (event.animationName === 'voyage-content-in' && event.target.matches('body > .site-shell > main')) clearEntrance();
  };
  document.addEventListener('animationend', finishEntrance);
  document.addEventListener('animationcancel', finishEntrance);

  // Links and browser history need no interception, snapshots or outgoing animation.
  const syncMotion = () => {
    if (!motionAllowed() || document.hidden) clearEntrance();
  };
  reduced.addEventListener('change', syncMotion);
  new MutationObserver(syncMotion).observe(root, { attributes: true, attributeFilter: ['data-motion'] });
  document.addEventListener('visibilitychange', syncMotion);
  window.addEventListener('pagehide', clearEntrance);
  window.addEventListener('pageshow', (event) => { if (event.persisted) clearEntrance(); });
})();
