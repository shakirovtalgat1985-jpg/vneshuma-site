  // Photo-strip browsing: a tap opens a single photo; a drag only scrolls.
  (function photoStrip(){
    const strip = document.getElementById('photo-strip');
    const track = document.getElementById('photoStripTrack');
    const dialog = document.getElementById('stripPhotoDialog');
    if (!strip || !track || !dialog) return;
    const stage = dialog.querySelector('.strip-photo-stage');
    const crop = dialog.querySelector('.strip-photo-crop');
    const error = dialog.querySelector('.strip-photo-error');
    const original = error.querySelector('a');
    const count = dialog.querySelector('.strip-photo-count');
    const visualDisclaimer = dialog.querySelector('.kg-visual-disclaimer');
    const originalFrames = Array.from(track.querySelectorAll('a.photo-strip-frame'));
    if (!originalFrames.length) return;
    let activeIndex = 0, revision = 0, shown, touchStart, ignoreTapUntil = 0;
    const prepared = new Map();
    const wrapIndex = i => (i + originalFrames.length) % originalFrames.length;
    originalFrames.forEach((frame, index) => {
      frame.dataset.photoIndex = index;
      const copy = frame.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      copy.tabIndex = -1;
      copy.querySelector('img').loading = 'lazy';
      track.append(copy);
    });
    const pendingPreviews = track.querySelectorAll('img[data-preview-src]');
    const showPreview = (image, priority = 'auto') => {
      if (!image.dataset.previewSrc) return;
      image.fetchPriority = priority;
      image.loading = 'eager';
      image.src = image.dataset.previewSrc;
      image.removeAttribute('data-preview-src');
    };
    let stripVisible = !('IntersectionObserver' in window);
    const nearStrip = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
      stripVisible = entries[0].isIntersecting;
    }, {rootMargin:'500px 0px'}) : null;
    nearStrip?.observe(strip);
    if ('IntersectionObserver' in window) {
      // Load several previews in the direction a fling can reach before the user sees the edge.
      const previewObserver = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) {
          previewObserver.unobserve(entry.target);
          showPreview(entry.target);
        }
      }, {root:strip, rootMargin:'0px 1150px'});
      pendingPreviews.forEach(image => previewObserver.observe(image));
    } else {
      pendingPreviews.forEach(image => {
        image.loading = 'lazy';
        image.src = image.dataset.previewSrc;
        image.removeAttribute('data-preview-src');
      });
    }
    function preparePhoto(index, priority) {
      const cached = prepared.get(index);
      if (cached) {
        if (priority === 'high') cached.image.fetchPriority = 'high';
        return cached.promise;
      }
      const frame = originalFrames[index];
      const thumb = frame.querySelector('img');
      const image = new Image();
      image.alt = thumb.alt || (document.documentElement.lang==='zh-Hans'?'照片 ':document.documentElement.lang==='en'?'Photo ':'Фото ') + (index + 1);
      image.draggable = false;
      image.decoding = 'async';
      image.fetchPriority = priority;
      image.style.objectPosition = getComputedStyle(thumb).objectPosition;
      const promise = new Promise((resolve, reject) => {
        image.onload = () => {
          const ready = () => image.naturalWidth ? resolve(image) : reject();
          if (typeof image.decode === 'function') image.decode().then(ready, ready);
          else ready();
        };
        image.onerror = reject;
        image.src = frame.href;
      });
      const entry = { image, promise };
      prepared.set(index, entry);
      promise.catch(() => { if (prepared.get(index) === entry) prepared.delete(index); });
      return promise;
    }
    function makeThumbnail(frame) {
      const thumb = frame.querySelector('img');
      showPreview(thumb, 'high');
      const image = new Image();
      image.alt = thumb.alt || (document.documentElement.lang==='zh-Hans'?'照片 ':document.documentElement.lang==='en'?'Photo ':'Фото ') + (Number(frame.dataset.photoIndex) + 1);
      image.draggable = false;
      image.decoding = 'async';
      image.fetchPriority = 'high';
      image.style.objectPosition = getComputedStyle(thumb).objectPosition;
      image.src = thumb.currentSrc || thumb.src;
      return image;
    }
    function displayPhoto(image, direction, request) {
      const outgoing = shown;
      image.removeAttribute('aria-hidden');
      if (image === outgoing) return;
      for (const layer of crop.children) if (layer !== outgoing) layer.remove();
      outgoing?.classList.remove('strip-photo-enter');
      outgoing?.setAttribute('aria-hidden', 'true');
      crop.append(image);
      shown = image;
      if (outgoing && direction && !reduceMotion.matches) {
        image.style.setProperty('--strip-slide', direction > 0 ? '12%' : '-12%');
        image.classList.add('strip-photo-enter');
        setTimeout(() => {
          if (outgoing !== shown) outgoing.remove();
          if (request === revision && image === shown) image.classList.remove('strip-photo-enter');
        }, 260);
      } else {
        outgoing?.remove();
      }
    }
    async function showPhoto(index, direction = 0) {
      activeIndex = wrapIndex(index);
      const request = ++revision;
      const frame = originalFrames[activeIndex];
      const projectVisual = frame.dataset.projectVisual === 'true';
      dialog.dataset.projectVisual = String(projectVisual);
      if (visualDisclaimer) visualDisclaimer.hidden = !projectVisual;
      let previewShown = false, originalShown = false;
      count.textContent = (activeIndex + 1) + ' / ' + originalFrames.length;
      error.hidden = true;
      original.href = frame.href;
      const showPreviewIfCurrent = image => {
        if (request !== revision || !dialog.open || originalShown || !image.naturalWidth) return;
        displayPhoto(image, direction, request);
        previewShown = true;
      };
      const cached = prepared.get(activeIndex);
      if (!cached?.image.complete || !cached.image.naturalWidth) {
        const thumb = makeThumbnail(frame);
        if (thumb.complete) showPreviewIfCurrent(thumb);
        else thumb.addEventListener('load', () => showPreviewIfCurrent(thumb), {once:true});
      }
      const ready = preparePhoto(activeIndex, 'high');
      const nearby = new Set([activeIndex, wrapIndex(activeIndex - 1), wrapIndex(activeIndex + 1)]);
      for (const id of prepared.keys()) if (!nearby.has(id)) prepared.delete(id);
      let image;
      try { image = await ready; } catch {
        if (request === revision && dialog.open) error.hidden = false;
        return;
      }
      if (request !== revision || !dialog.open) return;
      originalShown = true;
      displayPhoto(image, previewShown ? 0 : direction, request);
      // The selected original goes first; warm just one likely next full-size image.
      preparePhoto(wrapIndex(activeIndex + (direction || 1)), 'low').catch(() => {});
    }
    function step(direction) { showPhoto(activeIndex + direction, direction); }
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const canHover = matchMedia('(hover: hover)');
    let setWidth = 0, autoplay = true, userPaused = false, resumeTimer, previousTime = 0, trigger;
    let position = strip.scrollLeft;
    function measure() { setWidth = track.scrollWidth / 2; }
    function tick(now) {
      const elapsed = previousTime ? Math.min((now - previousTime) / 1000, 0.05) : 0;
      previousTime = now;
      const usingKeyboard = track.contains(document.activeElement) && document.activeElement.matches(':focus-visible');
      if (stripVisible && autoplay && !userPaused && setWidth && !dialog.open && !reduceMotion.matches && !usingKeyboard && !(canHover.matches && strip.matches(':hover'))) {
        position = (position + 18 * elapsed) % setWidth;
        strip.scrollLeft = position;
      } else {
        position = strip.scrollLeft;
      }
      requestAnimationFrame(tick);
    }
    measure();
    new ResizeObserver(measure).observe(track);
    requestAnimationFrame(tick);

    function pause() { autoplay = false; clearTimeout(resumeTimer); }
    function scheduleResume() {
      clearTimeout(resumeTimer);
      if (userPaused) return;
      resumeTimer = setTimeout(() => { if (!userPaused) { position = strip.scrollLeft; autoplay = true; } }, 2500);
    }

    const motionToggle = document.getElementById('kg-strip-motion');
    if (motionToggle) {
      const en = document.documentElement.lang === 'en', zh = document.documentElement.lang === 'zh-Hans';
      function updateMotionToggle() {
        motionToggle.hidden = reduceMotion.matches;
        const label = userPaused ? (zh ? '继续照片滚动' : en ? 'Resume photo scrolling' : 'Возобновить листание фотографий') : (zh ? '暂停照片滚动' : en ? 'Pause photo scrolling' : 'Приостановить листание фотографий');
        motionToggle.setAttribute('aria-label', label);
        motionToggle.title = label;
        motionToggle.querySelector('path').setAttribute('d', userPaused ? 'M8 5v14l11-7z' : 'M7 5h4v14H7zM14 5h4v14h-4z');
      }
      motionToggle.addEventListener('click', () => {
        userPaused = !userPaused;
        if (userPaused) pause();
        else { clearTimeout(resumeTimer); position = strip.scrollLeft; autoplay = true; }
        updateMotionToggle();
      });
      reduceMotion.addEventListener?.('change', updateMotionToggle);
      updateMotionToggle();
    }
    let mouseDown = false, didDrag = false, startX = 0, startScroll = 0;
    track.addEventListener('dragstart', e => e.preventDefault());
    track.addEventListener('mousedown', e => {
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      mouseDown = true;
      didDrag = false;
      startX = e.pageX;
      startScroll = strip.scrollLeft;
      pause();
    });
    window.addEventListener('mousemove', e => {
      if (!mouseDown) return;
      const delta = e.pageX - startX;
      if (!didDrag && Math.abs(delta) < 6) return;
      didDrag = true;
      track.classList.add('dragging');
      strip.scrollLeft = startScroll - delta;
    });
    function endDrag() {
      if (!mouseDown) return;
      mouseDown = false;
      track.classList.remove('dragging');
      if (didDrag && setWidth && strip.scrollLeft >= setWidth) strip.scrollLeft -= setWidth;
      scheduleResume();
    }
    window.addEventListener('mouseup', endDrag);
    window.addEventListener('blur', endDrag);
    strip.addEventListener('touchstart', pause, { passive:true });
    strip.addEventListener('touchend', scheduleResume, { passive:true });
    strip.addEventListener('touchcancel', scheduleResume, { passive:true });
    strip.addEventListener('wheel', () => { pause(); scheduleResume(); }, { passive:true });

    track.addEventListener('click', e => {
      const frame = e.target.closest('a.photo-strip-frame');
      if (!frame) return;
      if (didDrag && e.detail > 0) { didDrag = false; e.preventDefault(); return; }
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || typeof dialog.showModal !== 'function') return;
      e.preventDefault();
      if (dialog.open) return;
      trigger = frame;
      pause();
      dialog.showModal();
      showPhoto(Number(frame.dataset.photoIndex));
    });
    dialog.querySelector('.strip-photo-close').addEventListener('click', () => dialog.close());
    dialog.querySelector('.strip-photo-prev').addEventListener('click', () => step(-1));
    dialog.querySelector('.strip-photo-next').addEventListener('click', () => step(1));
    dialog.addEventListener('keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        step(e.key === 'ArrowLeft' ? -1 : 1);
      }
    });
    dialog.addEventListener('click', e => {
      if (performance.now() < ignoreTapUntil) return;
      if (e.target === stage) { dialog.close(); return; }
      if (e.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
    });
    stage.addEventListener('touchstart', e => {
      const finger = e.touches.length === 1 && e.touches[0];
      touchStart = finger && !e.target.closest('button, a') ? { id: finger.identifier, x: finger.clientX, y: finger.clientY } : undefined;
    }, { passive:true });
    stage.addEventListener('touchend', e => {
      const start = touchStart;
      touchStart = undefined;
      if (!start || e.touches.length) return;
      const finger = Array.from(e.changedTouches).find(t => t.identifier === start.id);
      if (!finger) return;
      const dx = finger.clientX - start.x, dy = finger.clientY - start.y;
      if (Math.abs(dx) < 36 || Math.abs(dx) <= 1.35*Math.abs(dy)) return;
      if (e.cancelable) e.preventDefault();
      ignoreTapUntil = performance.now() + 300;
      step(dx < 0 ? 1 : -1);
    }, { passive:false });
    stage.addEventListener('touchcancel', () => { touchStart = undefined; }, { passive:true });
    dialog.addEventListener('close', () => {
      if (dialog.open) return;
      ++revision;
      shown = undefined;
      touchStart = undefined;
      ignoreTapUntil = 0;
      crop.replaceChildren();
      count.textContent = '';
      delete dialog.dataset.projectVisual;
      if (visualDisclaimer) visualDisclaimer.hidden = true;
      if (trigger) trigger.focus({ preventScroll:true });
      scheduleResume();
    });
  })();

