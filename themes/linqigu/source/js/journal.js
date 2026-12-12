(() => {
  'use strict';
  const scene = document.querySelector('.voyage-hero');
  const windowScene = scene?.querySelector('[data-scene-window]');
  if (!windowScene) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  let frame = 0;
  let lastTime = 0;
  let visible = true;
  const position = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };
  const allowed = () => visible && !document.hidden && !reduced.matches && finePointer.matches && document.documentElement.dataset.motion !== 'reduced';
  const draw = () => {
    scene.style.setProperty('--drift-x', `${position.x.toFixed(2)}px`);
    scene.style.setProperty('--drift-y', `${position.y.toFixed(2)}px`);
  };
  const reset = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
    position.x = position.y = target.x = target.y = 0;
    draw();
  };
  const tick = (time) => {
    frame = 0;
    if (!allowed()) { reset(); return; }
    const elapsed = lastTime ? Math.min((time - lastTime) / 1000, .05) : 1 / 60;
    lastTime = time;
    const damping = 1 - Math.exp(-12 * elapsed);
    position.x += (target.x - position.x) * damping;
    position.y += (target.y - position.y) * damping;
    if (Math.abs(target.x - position.x) + Math.abs(target.y - position.y) < .02) {
      position.x = target.x;
      position.y = target.y;
      lastTime = 0;
    } else frame = requestAnimationFrame(tick);
    draw();
  };
  const settle = () => { if (!frame && allowed()) frame = requestAnimationFrame(tick); };
  windowScene.addEventListener('pointermove', (event) => {
    if (!allowed() || event.pointerType === 'touch') return;
    const box = windowScene.getBoundingClientRect();
    target.x = Math.max(-5, Math.min(5, ((event.clientX - box.left) / box.width - .5) * 10));
    target.y = Math.max(-3, Math.min(3, ((event.clientY - box.top) / box.height - .5) * 6));
    settle();
  }, { passive: true });
  windowScene.addEventListener('pointerleave', () => { target.x = target.y = 0; settle(); });
  const sync = () => {
    scene.toggleAttribute('data-motion-paused', document.hidden || !visible);
    if (!allowed()) reset();
  };
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(windowScene);
  }
  reduced.addEventListener('change', sync);
  finePointer.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
  window.addEventListener('pagehide', reset);
  sync();
})();
