(() => {
  const gallery = document.querySelector('#photos .gallery');
  const dialog = document.querySelector('#shuran-lightbox');
  if (!gallery || !dialog || typeof dialog.showModal !== 'function') return;

  const photos = [...gallery.querySelectorAll('figure > a[href]')]
    .map(link => ({
      link,
      thumb: link.querySelector('img'),
      caption: link.closest('figure').querySelector('figcaption')?.textContent.trim()
    }))
    .filter(photo => photo.thumb);
  if (!photos.length) return;

  const stage = dialog.querySelector('.shuran-lightbox__stage');
  const image = dialog.querySelector('.shuran-lightbox__image');
  const error = dialog.querySelector('.shuran-lightbox__error');
  const original = error.querySelector('a');
  const caption = dialog.querySelector('[data-caption]');
  const count = dialog.querySelector('[data-count]');
  const close = dialog.querySelector('[data-close]');
  const previous = dialog.querySelector('[data-previous]');
  const next = dialog.querySelector('[data-next]');
  let index = 0;
  let opener;
  let touchStart;

  function render(position) {
    index = (position + photos.length) % photos.length;
    const photo = photos[index];
    error.hidden = true;
    image.hidden = false;
    image.alt = photo.thumb.alt || photo.caption || '';
    image.style.filter = getComputedStyle(photo.thumb).filter;
    original.href = photo.link.href;
    image.src = photo.link.href;
    caption.textContent = photo.caption || image.alt;
    count.textContent = `${index + 1} из ${photos.length}`;
  }

  photos.forEach((photo, position) => {
    photo.link.setAttribute('aria-haspopup', 'dialog');
    photo.link.addEventListener('click', event => {
      // Keep native behavior for modified clicks and in browsers without dialogs.
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      opener = photo.link;
      render(position);
      dialog.showModal();
      document.documentElement.classList.add('shuran-lightbox-open');
      event.preventDefault();
    });
  });

  image.addEventListener('error', () => {
    image.hidden = true;
    error.hidden = false;
  });
  previous.addEventListener('click', () => render(index - 1));
  next.addEventListener('click', () => render(index + 1));
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    const target = event.target;
    if (target === dialog || target === stage || target.classList.contains('shuran-lightbox__panel')) {
      dialog.close();
    } else if (target === image && image.naturalWidth && image.naturalHeight) {
      // object-fit adds empty space around some images; it is also the backdrop.
      const box = image.getBoundingClientRect();
      const scale = Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight);
      if (Math.abs(event.clientX - box.x - box.width / 2) > image.naturalWidth * scale / 2 ||
          Math.abs(event.clientY - box.y - box.height / 2) > image.naturalHeight * scale / 2) {
        dialog.close();
      }
    }
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    touchStart = undefined;
    document.documentElement.classList.remove('shuran-lightbox-open');
    opener?.focus({ preventScroll: true });
    opener = undefined;
  });
  dialog.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === 'ArrowLeft') {
      render(index - 1);
    } else if (event.key === 'ArrowRight') {
      render(index + 1);
    } else {
      return;
    }
    event.preventDefault();
  });

  stage.addEventListener('touchstart', event => {
    const touch = event.touches.length === 1 && event.touches[0];
    touchStart = touch && !event.target.closest('button, a')
      ? { id: touch.identifier, x: touch.clientX, y: touch.clientY }
      : undefined;
  }, { passive: true });
  stage.addEventListener('touchend', event => {
    if (!touchStart) return;
    const touch = [...event.changedTouches].find(touch => touch.identifier === touchStart.id);
    const start = touchStart;
    touchStart = undefined;
    if (!touch || event.touches.length) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) >= 40 && Math.abs(dx) > 1.35 * Math.abs(dy)) {
      render(index + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });
  stage.addEventListener('touchcancel', () => { touchStart = undefined; }, { passive: true });
})();
