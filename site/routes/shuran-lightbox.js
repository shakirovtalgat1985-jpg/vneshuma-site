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
  const frame = dialog.querySelector('.shuran-lightbox__frame');
  const error = dialog.querySelector('.shuran-lightbox__error');
  const original = error.querySelector('a');
  const caption = dialog.querySelector('[data-caption]');
  const count = dialog.querySelector('[data-count]');
  const close = dialog.querySelector('[data-close]');
  const previous = dialog.querySelector('[data-previous]');
  const next = dialog.querySelector('[data-next]');
  const mobile = matchMedia('(max-width:720px), (max-height:500px) and (pointer:coarse)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const loaded = new Map();
  const animations = new WeakMap();
  const wrap = i => (i + photos.length) % photos.length;
  let index = 0;
  let revision = 0;
  let shown;
  let opener;
  let touchStart;
  let ignoreTapUntil = 0;

  const source = photo => mobile.matches && photo.link.dataset.mobile
    ? new URL(photo.link.dataset.mobile, document.baseURI).href
    : photo.link.href;

  function loadImage(photo, src, priority) {
    const cached = loaded.get(src);
    if (cached) {
      if (priority === 'high') cached.image.fetchPriority = 'high';
      return cached.promise;
    }

    const image = new Image();
    image.className = 'shuran-lightbox__image';
    image.alt = photo.thumb.alt || photo.caption || '';
    image.draggable = false;
    image.decoding = 'async';
    image.fetchPriority = priority;
    const promise = new Promise((resolve, reject) => {
      image.onload = () => {
        const ready = () => image.naturalWidth ? resolve(image) : reject();
        if (typeof image.decode === 'function') image.decode().then(ready, ready);
        else ready();
      };
      image.onerror = reject;
      image.src = src;
    });
    const entry = { image, promise };
    loaded.set(src, entry);
    promise.catch(() => {
      if (loaded.get(src) === entry) loaded.delete(src);
    });
    return promise;
  }

  function warm(position) {
    const keep = new Set([shown?.src]);
    for (const i of [position, wrap(position - 1), wrap(position + 1)]) {
      const photo = photos[i];
      const src = source(photo);
      keep.add(src);
      loadImage(photo, src, 'low').catch(() => {});
    }
    for (const src of loaded.keys()) {
      if (!keep.has(src)) loaded.delete(src);
    }
  }

  async function render(position, direction = 0) {
    index = wrap(position);
    const token = ++revision;
    const photo = photos[index];
    error.hidden = true;
    original.href = photo.link.href;
    let image;
    const src = source(photo);
    try {
      const ready = loadImage(photo, src, 'high');
      warm(index);
      image = await ready;
    } catch {
      if (src !== photo.link.href && token === revision && dialog.open) {
        try { image = await loadImage(photo, photo.link.href, 'high'); } catch { /* show link below */ }
      }
    }
    if (token !== revision || !dialog.open) return;
    if (!image) {
      error.hidden = false;
      caption.textContent = 'Не удалось загрузить фото';
      count.textContent = '';
      return;
    }

    const outgoing = shown;
    for (const layer of frame.children) {
      if (layer !== outgoing && layer !== image) layer.remove();
    }
    image.style.filter = getComputedStyle(photo.thumb).filter;
    image.classList.toggle('shuran-lightbox__image--top', photo.thumb.classList.contains('photo-burrows'));
    if (image !== outgoing) {
      image.removeAttribute('aria-hidden');
      animations.get(outgoing)?.();
      animations.get(image)?.();
      image.classList.remove('shuran-lightbox__image--enter');
      if (outgoing) outgoing.setAttribute('aria-hidden', 'true');
      frame.append(image);
      shown = image;
      if (outgoing && direction && !reduced.matches) {
        image.style.setProperty('--photo-slide', direction > 0 ? '12%' : '-12%');
        image.classList.add('shuran-lightbox__image--enter');
        const finish = () => {
          clearTimeout(timer);
          image.removeEventListener('animationend', finish);
          animations.delete(image);
          if (outgoing !== shown) outgoing.remove();
          image.classList.remove('shuran-lightbox__image--enter');
        };
        const timer = setTimeout(finish, 260);
        animations.set(image, finish);
        image.addEventListener('animationend', finish, { once: true });
      } else {
        outgoing?.remove();
      }
    }
    caption.textContent = photo.caption || image.alt;
    count.textContent = `${index + 1} из ${photos.length}`;
  }

  function showReadyThumbnail(photo) {
    if (!mobile.matches || !photo.thumb.complete || !photo.thumb.naturalWidth) return;
    const thumb = new Image();
    thumb.alt = photo.thumb.alt;
    thumb.draggable = false;
    thumb.className = 'shuran-lightbox__image';
    thumb.classList.toggle('shuran-lightbox__image--top', photo.thumb.classList.contains('photo-burrows'));
    thumb.style.filter = getComputedStyle(photo.thumb).filter;
    thumb.src = photo.thumb.currentSrc || photo.thumb.src;
    frame.replaceChildren(thumb);
    shown = thumb;
  }

  function step(direction) {
    if (photos.length > 1) render(index + direction, direction);
  }

  photos.forEach((photo, position) => {
    photo.link.setAttribute('aria-haspopup', 'dialog');
    photo.link.addEventListener('pointerdown', event => {
      if (event.isPrimary) loadImage(photo, source(photo), 'high').catch(() => {});
    }, { passive: true });
    photo.link.addEventListener('click', event => {
      // Keep native behavior for modified clicks and in browsers without dialogs.
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      opener = photo.link;
      dialog.showModal();
      document.documentElement.classList.add('shuran-lightbox-open');
      showReadyThumbnail(photo);
      render(position);
      event.preventDefault();
    });
  });

  previous.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (performance.now() < ignoreTapUntil) return;
    const target = event.target;
    if (target === dialog || target === stage || target.classList.contains('shuran-lightbox__panel')) {
      dialog.close();
    } else if (target === frame && shown?.naturalWidth && !mobile.matches) {
      // On desktop, the unclipped original can leave space around a photo.
      const box = frame.getBoundingClientRect();
      const scale = Math.min(box.width / shown.naturalWidth, box.height / shown.naturalHeight);
      if (Math.abs(event.clientX - box.x - box.width / 2) > shown.naturalWidth * scale / 2 ||
          Math.abs(event.clientY - box.y - box.height / 2) > shown.naturalHeight * scale / 2) {
        dialog.close();
      }
    }
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    ++revision;
    touchStart = undefined;
    ignoreTapUntil = 0;
    shown = undefined;
    frame.replaceChildren();
    opener?.focus({ preventScroll: true });
    opener = undefined;
    document.documentElement.classList.remove('shuran-lightbox-open');
  });
  dialog.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === 'ArrowLeft') step(-1);
    else if (event.key === 'ArrowRight') step(1);
    else return;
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
    const touch = Array.from(event.changedTouches).find(touch => touch.identifier === touchStart.id);
    const start = touchStart;
    touchStart = undefined;
    if (!touch || event.touches.length) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) >= 36 && Math.abs(dx) > 1.35 * Math.abs(dy)) {
      if (event.cancelable) event.preventDefault();
      ignoreTapUntil = performance.now() + 300;
      step(dx < 0 ? 1 : -1);
    }
  }, { passive: false });
  stage.addEventListener('touchcancel', () => { touchStart = undefined; }, { passive: true });
})();
