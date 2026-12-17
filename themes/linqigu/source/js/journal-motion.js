(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = matchMedia('(pointer: coarse)');
  const allowed = () => !document.hidden && !reduced.matches && root.dataset.motion !== 'reduced';
  const strength = () => allowed() ? Number(document.querySelector('#windIntensity')?.value ?? 60) / 100 : 0;
  const running = new Map();
  const stop = node => running.get(node)?.cancel();
  const play = (node, frames, options = {}) => {
    stop(node);
    if (!node?.animate || !allowed()) return;
    const animation = node.animate(frames, { duration: 320, easing: 'cubic-bezier(.22,.72,.26,1)', ...options });
    running.set(node, animation);
    const release = () => { if (running.get(node) === animation) running.delete(node); };
    animation.finished.then(release, release);
    return animation;
  };
  const stopAll = () => [...running.keys()].forEach(stop);
  const sync = () => { if (!allowed()) stopAll(); };
  reduced.addEventListener('change', sync);
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-motion'] });
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', stopAll);

  // Read the on-screen positions before cancelling a previous crossing. Commit
  // layout immediately, then invert the displacement, including thumbnail size.
  const rearrange = (container, selector, change) => {
    if (!container || !allowed() || !Element.prototype.animate) return change();
    const measure = () => [...container.querySelectorAll(selector)].map(node => {
      const photo = node.querySelector('.article-thumb, .gallery-photo-image');
      return { node, box: node.getBoundingClientRect(), photo, image: photo?.getBoundingClientRect() };
    });
    const first = new Map(measure().map(item => [item.node, item]));
    first.forEach(({ node, photo }) => { stop(node); stop(photo); });
    change();
    const duration = coarse.matches ? 285 : 375;
    measure().forEach(({ node, box, photo, image }, index) => {
      const old = first.get(node);
      if (!old?.box.width || !box.width) return;
      if (Math.min(old.box.top, box.top) > innerHeight + 60 || Math.max(old.box.bottom, box.bottom) < -60) return;
      const x = old.box.left - box.left;
      const y = old.box.top - box.top;
      const options = { duration, delay: Math.min(index, 4) * 14, fill: 'backwards' };
      if (x || y) play(node, [{ transform: `translate(${x}px,${y}px)` }, { transform: 'none' }], options);
      if (!old.image?.width || !image?.width || !image.height) return;
      const origin = `translate(${old.image.left - image.left - x}px,${old.image.top - image.top - y}px)`;
      const scale = `scale(${old.image.width / image.width},${old.image.height / image.height})`;
      play(photo, [ { transformOrigin: '0 0', transform: `${origin} ${scale}` }, { transformOrigin: '0 0', transform: 'none' } ], options);
    });
  };
  window.journalMotion = { allowed, strength, play, stop, rearrange };
})();
