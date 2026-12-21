(() => {
  'use strict';
  const dialog = document.querySelector('#extra-gallery');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const title = dialog.querySelector('h3'), main = dialog.querySelector('img');
  const thumbs = dialog.querySelector('.extra-gallery-thumbs');
  const status = dialog.querySelector('.extra-gallery-footer p');
  const close = dialog.querySelector('[data-close]');
  let photos = [], labels = [], index = 0, opener = null;
  function show(next) {
    index = (next + photos.length) % photos.length;
    main.src = photos[index];
    main.alt = labels[index] + ', ракурс ' + (index + 1);
    status.textContent = (index + 1) + ' / ' + photos.length;
    Array.from(thumbs.children).forEach((thumb, i) => {
      thumb.setAttribute('aria-current', i === index ? 'true' : 'false');
    });
  }
  document.querySelectorAll('.extra-cover[data-gallery]').forEach(button => {
    button.addEventListener('click', () => {
      photos = button.dataset.gallery.split(',');
      labels = button.dataset.galleryLabels.split('|');
      title.textContent = button.closest('article').querySelector('h4').textContent;
      opener = button;
      thumbs.replaceChildren(...photos.map((src, i) => {
        const thumb = document.createElement('button');
        const image = new Image(120, 80);
        thumb.type = 'button';
        thumb.setAttribute('aria-label', labels[i] + ', ракурс ' + (i + 1));
        image.src = src;
        image.alt = '';
        thumb.append(image);
        thumb.addEventListener('click', () => show(i));
        return thumb;
      }));
      show(0);
      dialog.showModal();
      close.focus();
    });
  });
  close.addEventListener('click', () => dialog.close());
  dialog.querySelector('[data-prev]').addEventListener('click', () => show(index - 1));
  dialog.querySelector('[data-next]').addEventListener('click', () => show(index + 1));
  dialog.addEventListener('click', event => { if (event.target === dialog) {
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  }});
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      show(index + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  dialog.addEventListener('close', () => opener?.focus({preventScroll: true}));
})();
