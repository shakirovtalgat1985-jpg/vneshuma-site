(() => {
 let p=new URLSearchParams(location.search), f=document.getElementById('kg-inquiry');
 const clean=(v)=>String(v||'').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,45);
 const source=clean(p.get('utm_source'))||clean(p.get('ref'))||'direct';
 const campaign=clean(p.get('utm_campaign'))||'issyk-kul-2027';
 // Retain attribution when visiting a route or changing language; no cookies, no advertising trackers.
 for(const a of document.querySelectorAll('a[data-kg-nav]')){
   const u=new URL(a.href,location.href);if(u.origin!==location.origin)continue;
   if(source!=='direct')u.searchParams.set('utm_source',source);if(campaign!=='issyk-kul-2027')u.searchParams.set('utm_campaign',campaign);a.href=u.href;
 }
 if(!f)return;
 let en=document.documentElement.lang==='en';
 const route=f.elements.route,base=f.elements.base,days=f.elements.days,summary=document.getElementById('kg-total'),suggestion=document.getElementById('kg-base-suggestion');
 // The form is only a local request composer; no data is sent until the traveler opens Telegram and presses Send.
 function calc(){let n=Number(days.value);summary.textContent=(en?'Estimated vehicle rental: ':'Ориентир аренды: ')+(n*9500).toLocaleString(en?'en-US':'ru-RU')+(en?' KGS':' сом');}
 function selectRoute(){let opt=route.selectedOptions[0];if(opt && opt.dataset.days)days.value=opt.dataset.days;const recommended=opt?.dataset.base;const city=recommended==='north'?(en?'Cholpon-Ata':'Чолпон-Ата'):recommended==='east'?(en?'Karakol':'Каракол'):'';suggestion.textContent=city?(en?'Suggested pickup for this route: ':'Для этого маршрута рекомендуем: ')+city:'';suggestion.hidden=!city;calc();}
 if(p.get('route')){let option=[...route.options].find(o=>o.value===clean(p.get('route')));if(option){route.value=option.value;selectRoute();}}
 // Pickup is always an explicit visitor choice, even when arriving via a route link.
 route.addEventListener('change',selectRoute);days.addEventListener('change',calc);selectRoute();
 const date=f.elements.start;let min=new Date();min.setDate(min.getDate()+1);date.min=min.toISOString().slice(0,10);
 f.addEventListener('submit',e=>{
  e.preventDefault();if(!f.reportValidity())return;
  const selected=(field)=>field.selectedOptions[0]?.textContent.trim()||'';
  let msg=(en?'Kyrgyzstan / Issyk-Kul — preliminary request':'Кыргызстан / Иссык-Куль — предварительная заявка')+'\n'+
   (en?'Pickup: ':'Точка выдачи: ')+selected(base)+'\n'+(en?'Route: ':'Маршрут: ')+selected(route)+'\n'+(en?'Date: ':'Дата: ')+date.value+'\n'+(en?'Duration: ':'Длительность: ')+selected(days)+'\n'+(en?'Travelers: ':'Путешественники: ')+selected(f.elements.travelers)+'\n'+(en?'Price response: ':'Цена: ')+selected(f.elements.price)+'\n'+(en?'Indicative 9,500 KGS/day. I understand this is pre-launch, not a reservation.':'Ориентир 9 500 сом/сутки. Понимаю, что это предзапуск, а не бронь.')+'\nKG | '+source+' | '+campaign;
  let out=document.getElementById('kg-draft');out.textContent=msg;out.classList.add('visible');document.getElementById('kg-status').textContent=en?'Telegram will open with your draft. Press Send there to submit your request.':'Откроется черновик в Telegram. Нажмите «Отправить» там, чтобы заявка дошла.';
  let link=document.getElementById('kg-open');link.href='https://t.me/Talgat_Shakirov?text='+encodeURIComponent(msg);link.classList.remove('hidden');link.click();
 });
})();
