// A finite set of actual views, deliberately not a 360° turntable.
const localFrame = /^\/photos\/equipment\/[a-z\d][a-z\d/_-]*\.(?:avif|webp|jpe?g|png)$/i;
const skuId = /^\d{7,15}$/;
export function confirmedGallery(sku, listing) {
  if (!skuId.test(sku ?? '')) return '';
  try {
    const url = new URL(listing);
    if (url.protocol !== 'https:' || url.hostname !== 'www.ozon.ru' || url.username || url.password || url.port) return '';
    if (!new RegExp('^/product/[a-z0-9-]*' + sku + '/?$','i').test(url.pathname)) return '';
    const terminal = url.pathname.replace(/\/$/,'').split('/').pop();
    if (terminal !== sku && !terminal.endsWith('-' + sku)) return '';
    url.search = ''; url.hash = '';
    return url.href;
  } catch { return ''; }
}
export function normalizeAngles(input={}) {
  const outbound = input.exactModel === true ? confirmedGallery(input.sku, input.listing) : '';
  const frameList = Array.isArray(input.frames) ? input.frames : [];
  const frames = input.exactModel === true && frameList.length >= 2 && frameList.length <= 12
    && frameList.every(f => f && localFrame.test(f.src) && !f.src.includes('//') && typeof f.label === 'string' && f.label.trim()
      && typeof f.credit === 'string' && f.credit.trim() && typeof f.permissionEvidence === 'string' && f.permissionEvidence.trim())
    && new Set(frameList.map(f=>f.src)).size === frameList.length ? frameList.slice() : [];
  return { outbound, frames };
}
export function mountAngles(host, input) {
  const { outbound, frames }=normalizeAngles(input);
  if (!outbound && !frames.length) return false;
  const doc=host.ownerDocument;
  const make=(tag,copy)=>{const el=doc.createElement(tag); if (copy) el.textContent=copy; return el;};
  const details=make('details'), summary=make('summary','Ракурсы');
  details.append(summary);
  if(outbound){
    const link=make('a','Фото модели');
    link.href=outbound;
    link.rel='external';
    details.append(make('p','Оригинальная галерея модели на Ozon. Это внешний сайт.'),link);
  }
  if(frames.length){
    const field=make('label','Выберите ракурс '), select=make('select'), figure=make('figure'), img=make('img'), credit=make('figcaption');
    img.loading='lazy'; img.decoding='async'; img.width=720; img.height=480;
    frames.forEach((f,i)=>{const option=make('option',f.label);option.value=String(i);select.append(option);});
    function render() { if (!details.open) return; const f=frames[Number(select.value)]; if(!f) return; img.alt=f.label; img.src=f.src; credit.textContent=f.credit; }
    select.addEventListener('change',render);details.addEventListener('toggle',render);
    field.append(select);figure.append(img,credit);details.append(field,figure);
  }
  host.append(details);
  return true;
}
