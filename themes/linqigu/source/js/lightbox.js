(() => {
  'use strict';
  const dialog = document.querySelector('#lightboxDialog');
  if (!dialog?.showModal) return;
  const motion = window.journalMotion;
  const image = dialog.querySelector('#lightboxImage');
  const caption = dialog.querySelector('#lightboxCaption');
  const reel = dialog.querySelector('.lightbox-reel');
  const frames = dialog.querySelector('.lightbox-frames');
  const status = dialog.querySelector('.lightbox-message');
  let photos = [];
  let index = -1;
  let requested = -1;
  let revision = 0;
  let closing = false;
  let touch;
  let opener;

  const zoom = (source, opening) => {
    motion.stop(image);
    const from = source.getBoundingClientRect();
    const to = image.getBoundingClientRect();
    if (!to.width || !from.width || from.bottom < 0 || from.top > innerHeight) {
      return motion.play(image, [{ opacity: .1 }, { opacity: 1 }], { duration: 150, direction: opening ? 'normal' : 'reverse' });
    }
    const x = from.left + from.width / 2 - to.left - to.width / 2;
    const y = from.top + from.height / 2 - to.top - to.height / 2;
    const scale = Math.min(from.width / to.width, from.height / to.height);
    return motion.play(image, [
      { transform: `translate(${x}px,${y}px) scale(${scale})`, opacity: .65 },
      { transform: 'none', opacity: 1 }
    ], { direction: opening ? 'normal' : 'reverse', duration: opening ? 380 : 245, easing: opening ? 'cubic-bezier(.22,.72,.26,1)' : 'ease-in' });
  };
  const show = async (next, direction = 0) => {
    if (closing || !dialog.open || !photos.length) return;
    requested = (next + photos.length) % photos.length;
    const ticket = ++revision;
    status.textContent = '';
    if (requested === index) { dialog.removeAttribute('aria-busy'); return; }
    const photo = photos[requested];
    dialog.setAttribute('aria-busy', 'true');
    const preview = new Image();
    try {
      await new Promise((resolve, reject) => {
        preview.onload = resolve;
        preview.onerror = reject;
        preview.src = photo.src;
      });
      if (preview.decode) await preview.decode();
    } catch {
      if (ticket === revision) {
        requested = index;
        status.textContent = '照片暂时无法显示，请试试其他照片。';
        dialog.removeAttribute('aria-busy');
      }
      return;
    }
    if (ticket !== revision || !dialog.open) return;
    const first = index === -1;
    index = requested;
    image.src = photo.src;
    image.alt = photo.alt;
    image.width = preview.naturalWidth;
    image.height = preview.naturalHeight;
    image.hidden = false;
    caption.textContent = photos.length > 1 ? `${photo.label}　${index + 1} / ${photos.length}` : photo.label;
    dialog.removeAttribute('aria-busy');
    if (!reel.hidden) {
      [...frames.children].forEach((frame, i) => frame.setAttribute('aria-pressed', String(i === index)));
      const active = frames.children[index];
      frames.scrollLeft = active.offsetLeft - (frames.clientWidth - active.clientWidth) / 2;
      if (frames.contains(document.activeElement)) active.focus({ preventScroll: true });
    }
    if (first) zoom(photo.thumb, true);
    else motion.play(image, [
      { opacity: .55, transform: `translateX(${direction * 7}%) rotate(${direction * 1.2}deg)` },
      { opacity: 1, transform: 'none' }
    ], { duration: 295 });
  };
  const step = delta => { if (photos.length > 1) show(requested + delta, delta); };
  const open = (items, selected) => {
    if (dialog.open) return;
    opener = selected;
    photos = items.map(node => {
      const thumb = node.matches('img') ? node : node.querySelector('img');
      return { thumb, src: node.dataset.lightboxSrc || thumb.currentSrc || thumb.src,
        label: node.dataset.lightboxCaption || thumb.alt || '照片', alt: thumb.alt || node.dataset.lightboxCaption || '' };
    });
    index = requested = -1;
    closing = false;
    image.hidden = true;
    caption.textContent = '';
    reel.hidden = photos.length < 2;
    frames.replaceChildren();
    if (!reel.hidden) photos.forEach(({ thumb, label }, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', `第 ${i + 1} 张，${label}`);
      const print = new Image();
      print.alt = '';
      print.src = thumb.currentSrc || thumb.src;
      button.append(print);
      button.addEventListener('click', () => show(i, Math.sign(i - index)));
      frames.append(button);
    });
    dialog.showModal();
    document.body.classList.add('lightbox-open');
    show(items.indexOf(selected));
  };
  const close = () => {
    if (!dialog.open || closing) return;
    closing = true;
    revision++;
    dialog.removeAttribute('aria-busy');
    dialog.classList.add('is-closing');
    const finish = () => { if (dialog.open) dialog.close(); };
    const animation = index >= 0 && zoom(photos[index].thumb, false);
    if (animation) animation.finished.then(finish, finish);
    else finish();
  };
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    revision++;
    document.body.classList.remove('lightbox-open');
    dialog.classList.remove('is-closing');
    frames.replaceChildren();
    image.removeAttribute('src');
    photos = [];
    touch = null;
    opener?.focus({ preventScroll: true });
  });
  document.addEventListener('click', event => {
    const print = event.target.closest('.contact-print, .chapter-print[data-lightbox-src]');
    if (print && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
      event.preventDefault();
      const group = print.closest('.print-line');
      open(group ? [...group.querySelectorAll('.contact-print')] : [print], print);
      return;
    }
    const item = event.target.closest('.gallery-item[data-lightbox-src]');
    if (item) {
      const items = [...document.querySelectorAll('.gallery-item[data-lightbox-src]')].filter(node => !node.closest('[hidden]'));
      open(items, item);
    } else if (event.target.matches('.article-content img')) {
      event.preventDefault();
      open([...document.querySelectorAll('.article-content img')], event.target);
    }
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog || event.target.closest('[data-lightbox-close]')) close();
    const control = event.target.closest('[data-photo-step]');
    if (control) step(Number(control.dataset.photoStep));
  });
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || photos.length < 2) return;
    if (event.key === 'ArrowLeft') step(-1);
    else if (event.key === 'ArrowRight') step(1);
    else if (event.key === 'Home') show(0, -1);
    else if (event.key === 'End') show(photos.length - 1, 1);
    else return;
    event.preventDefault();
  });
  image.addEventListener('touchstart', event => { touch = event.touches.length === 1 ? event.touches[0] : null; }, { passive: true });
  image.addEventListener('touchcancel', () => { touch = null; });
  image.addEventListener('touchend', event => {
    if (!touch) return;
    const dx = event.changedTouches[0].clientX - touch.clientX;
    const dy = event.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > 42 && Math.abs(dx) > 1.6 * Math.abs(dy)) step(dx < 0 ? 1 : -1);
  }, { passive: true });
  window.addEventListener('pagehide', () => { if (dialog.open) dialog.close(); });
})();
