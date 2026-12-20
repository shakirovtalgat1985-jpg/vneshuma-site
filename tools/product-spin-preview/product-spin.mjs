/**
 * Progressive real-photo product turntable. No manifest on a card = no JS or
 * controls for that card. Frames are inventory photographs, never generated.
 */
export const FRAME_ROOT = '/photos/extra-360/';
const FILE_NAME = /^[a-z0-9][a-z0-9_/-]{1,120}\.(?:webp|avif|jpe?g)$/;
const productId = (id) => typeof id === 'string' && /^[a-z0-9][a-z0-9-]{0,48}$/.test(id);
export function wrapFrame(index, length) {
  return ((index % length) + length) % length;
}
export function normalizeManifest(raw, name) {
  if (!productId(name) || raw?.inventoryVerified !== true || raw.product !== name ||
      !Array.isArray(raw.frames) || raw.frames.length < 24 || raw.frames.length > 72) return null;
  const prefix = FRAME_ROOT + name + '/';
  if (!raw.frames.every((path) => typeof path === 'string' &&
    path.startsWith(prefix) && FILE_NAME.test(path.slice(prefix.length)) &&
    !path.includes('//')) || new Set(raw.frames).size !== raw.frames.length) return null;
  return raw.frames.slice();
}
const imageLoader = (src) => new Promise((resolve, reject) => {
  const img = new Image();
  img.decoding = 'async';
  img.onload = async () => {
    try { if (typeof img.decode === 'function') await img.decode(); }
    catch (error) { reject(error); return; }
    resolve(src);
  };
  img.onerror = reject;
  img.src = src;
});
const manifestLoader = async (id) => {
  const response = await fetch(FRAME_ROOT + id + '/manifest.json', {credentials:'same-origin'});
  if (!response.ok) throw new Error('Photo sequence could not load');
  return response.json();
};
export function mountProductSpins(root = document, options = {}) {
  const mounts = [];
  for (const host of root.querySelectorAll('[data-product-spin]')) {
    if (host.dataset.spinMounted || !productId(host.dataset.productSpin)) continue;
    const c = createProductSpin(host, options);
    if (c) { host.dataset.spinMounted = 'true'; mounts.push(c); }
  }
  return mounts;
}
export function createProductSpin(host, {
  loadManifest = manifestLoader,
  loadImage = imageLoader,
  motion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'),
  schedule = globalThis.requestAnimationFrame?.bind(globalThis),
  cancel = globalThis.cancelAnimationFrame?.bind(globalThis)
} = {}) {
  const poster = host.querySelector('[data-spin-photo]');
  const start = host.querySelector('[data-spin-start]');
  const controls = host.querySelector('[data-spin-controls]');
  const turn = host.querySelector('[data-spin-range]');
  const back = host.querySelector('[data-spin-back]');
  const next = host.querySelector('[data-spin-next]');
  const play = host.querySelector('[data-spin-play]');
  const reset = host.querySelector('[data-spin-reset]');
  const status = host.querySelector('[data-spin-status]');
  const stage = host.querySelector('[data-spin-stage]');
  const product = host.dataset.productSpin;
  if (!productId(product) || [poster,start,controls,turn,back,next,play,reset,status,stage].some((el) => !el)) return null;
  const original = poster.getAttribute('src');
  const originals = {src:original, srcset:poster.getAttribute('srcset'), sizes:poster.getAttribute('sizes')};
  let frames, active = false, disposed = false, pending = false, reduced = !!motion?.matches;
  let index = 0, target = 0, generation = 0, playId = null, isPlaying = false, last;
  let pointer = null, queue = [], running = 0, watchers = [];
  const cached = new Map(), visual = new Map();
  const on = (el, event, fn, options) => {
    el.addEventListener(event, fn, options);
    watchers.push(() => el.removeEventListener(event, fn, options));
  };
  const msg = (message) => { if (!disposed) status.textContent = message; };
  const angleLabel = (index) => Math.round(index / frames.length * 360) + '°';
  const restore = () => {
    for (const [key,value] of Object.entries(originals)) {
      if (value === null) poster.removeAttribute(key); else poster.setAttribute(key, value);
    }
  };
  const draw = (i) => {
    const src = visual.get(i);
    if (!active || disposed || !src) return false;
    poster.removeAttribute('srcset'); poster.removeAttribute('sizes');
    poster.src = src; index = i; turn.value = String(i);
    turn.setAttribute('aria-valuetext', angleLabel(i));
    return true;
  };
  function pump() {
    while (!disposed && running < 3 && queue.length) {
      const job = queue.shift();
      running++;
      Promise.resolve().then(() => loadImage(frames[job.i])).then((src) => {
        if (!disposed) visual.set(job.i, src);
        job.resolve(src);
      }, job.reject).finally(() => { running--; pump(); });
    }
  }
  function ensure(i, near = false) {
    if (cached.has(i)) {
      if (near) {
        const queued = queue.findIndex((job) => job.i === i);
        if (queued > 0) queue.unshift(...queue.splice(queued,1));
      }
      return cached.get(i);
    }
    const p = new Promise((resolve, reject) => {
      const job = {i,resolve,reject}; if (near) queue.unshift(job); else queue.push(job);
    });
    cached.set(i, p);
    p.catch(() => { if (!disposed) cached.delete(i); });
    pump(); return p;
  }
  function prefetchAround(i) {
    for (const d of [1,-1,2,-2]) ensure(wrapFrame(i + d, frames.length)).catch(() => {});
  }
  function seek(wanted, announce = false) {
    if (!active || disposed) return;
    const ticket = ++generation, i = wrapFrame(wanted, frames.length);
    target = i;
    if (draw(i)) { if (announce) msg('Ракурс: ' + angleLabel(i)); prefetchAround(i); return; }
    ensure(i, true).then(() => {
      if (active && generation === ticket && draw(i) && announce) msg('Ракурс: ' + angleLabel(i));
    }, () => {
      if (generation === ticket) {
        target = index; turn.value = String(index);
        turn.setAttribute('aria-valuetext', angleLabel(index));
        if (announce) msg('Этот ракурс пока не загрузился. Предыдущий ракурс доступен.');
      }
    });
    prefetchAround(i);
  }
  function stop() {
    isPlaying = false; last = undefined;
    if (playId !== null) cancel?.(playId);
    playId = null; play.setAttribute('aria-pressed','false');
    play.textContent = 'Вращать автоматически';
  }
  function tick(now) {
    if (!active || disposed || !isPlaying || reduced) return stop();
    if (last === undefined) last = now;
    if (now - last >= Math.max(70, 6500 / frames.length)) {
      const i = wrapFrame(index + 1, frames.length);
      if (draw(i)) { last = now; target = i; prefetchAround(i); }
      else ensure(i,true).catch(() => {
        if (isPlaying) { stop(); msg('Не удалось загрузить следующий ракурс. Можно продолжить вручную.'); }
      });
    }
    playId = schedule(tick);
  }
  async function activate() {
    if (active || pending || disposed) return;
    pending = true; start.disabled = true; host.setAttribute('aria-busy','true');
    msg('Загружаем ракурсы…');
    try {
      frames = normalizeManifest(await loadManifest(product),product);
      if (!frames || disposed) throw new Error('Unverified media');
      await ensure(0,true);
      if (disposed) return;
      active = true; index = target = 0; controls.hidden = false;
      stage.classList.add('spin-active'); turn.max = String(frames.length - 1);
      start.hidden = true; play.hidden = reduced || !schedule || !cancel;
      draw(0); prefetchAround(0);
      msg('Готово. Перетащите фото влево или вправо, либо используйте кнопки и ползунок.');
      turn.focus();
    } catch {
      active = false; restore(); start.hidden = false; controls.hidden = true;
      msg('Просмотр временно недоступен. Обычное фото всё ещё здесь.');
    } finally { pending = false; start.disabled = false; host.removeAttribute('aria-busy'); }
  }
  const step = (direction) => { stop(); seek(target + direction, true); };
  const deactivate = () => {
    active = false; stop(); ++generation; pointer = null; restore();
    stage.classList.remove('spin-active'); controls.hidden = true; start.hidden = false;
    msg('Обычное фото.'); start.focus();
  };
  start.hidden = false; controls.hidden = true;
  on(start,'click',activate);
  on(back,'click',() => step(-1)); on(next,'click',() => step(1));
  on(turn,'input',() => { stop(); seek(Number(turn.value)); });
  on(turn,'change',() => { if (active) seek(Number(turn.value),true); });
  on(reset,'click',deactivate);
  on(play,'click',() => {
    if (reduced || !active || !schedule || !cancel) return;
    if (isPlaying) { stop(); return; }
    generation++; isPlaying = true; play.setAttribute('aria-pressed','true');
    play.textContent = 'Пауза'; prefetchAround(index); playId = schedule(tick);
  });
  const doc = host.ownerDocument;
  if (doc) on(doc,'visibilitychange',() => { if (doc.hidden) stop(); });
  if (motion?.addEventListener) on(motion,'change',(e) => { reduced = e.matches; if (reduced) stop(); if (active) play.hidden = reduced || !schedule || !cancel; });
  on(stage,'pointerdown',(event) => {
    if (!active || !event.isPrimary || event.button !== 0) return;
    stop(); pointer = {id:event.pointerId,x:event.clientX,y:event.clientY,index:target,drag:false};
  });
  on(stage,'pointermove',(event) => {
    if (!pointer || pointer.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
    if (!pointer.drag && (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy))) return;
    if (!pointer.drag) { pointer.drag = true; stage.setPointerCapture?.(event.pointerId); }
    const pixels = Math.max(7, stage.clientWidth / frames.length);
    const wanted = wrapFrame(pointer.index - Math.round(dx / pixels),frames.length);
    if (wanted !== target) seek(wanted);
  });
  const release = (event) => {
    if (pointer?.id !== event.pointerId) return;
    if (stage.hasPointerCapture?.(event.pointerId)) stage.releasePointerCapture(event.pointerId);
    pointer = null;
  };
  on(stage,'pointerup',release); on(stage,'pointercancel',release); on(stage,'lostpointercapture',release);
  return {activate, deactivate, get index(){ return index; }, dispose() {
    disposed = true; active = false; stop(); restore(); queue.splice(0).forEach(job => job.reject(new Error('Closed')));
    watchers.forEach(remove => remove()); watchers = [];
    start.hidden = true; controls.hidden = true; stage.classList.remove('spin-active');
  }};
}
