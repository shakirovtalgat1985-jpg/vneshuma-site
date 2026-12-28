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
 const submit=f.querySelector('button[type="submit"]');if(submit)submit.disabled=false;
 let en=document.documentElement.lang==='en';
 const route=f.elements.route,base=f.elements.base,days=f.elements.days,summary=document.getElementById('kg-total'),suggestion=document.getElementById('kg-base-suggestion');
 // The form only creates a local demonstration; it never sends or pre-fills data in external services.
 function calc(){let n=Number(days.value);summary.textContent=(en?'Estimated vehicle rental: ':'Ориентир аренды: ')+(n*9500).toLocaleString(en?'en-US':'ru-RU')+(en?' KGS':' сом')+' · ≈ $'+Math.round(n*9500/87.45)+' · ≈ €'+Math.round(n*9500/93.5934);}
 // A March/April day trip is the initial suggestion, regardless of which field is selected first.
 const date=f.elements.start;
 let manualDuration=false;
 function recommendDuration(){
   if(manualDuration)return;
   const opt=route.selectedOptions[0];
   const month=Number(date.value.slice(5,7));
   const spring=month===3||month===4;
   days.value=spring&&opt?.dataset.research!=='true'?'1':(opt?.dataset.days||'2');
 }
 function selectRoute(){let opt=route.selectedOptions[0];recommendDuration();const recommended=opt?.dataset.base;const city=recommended==='north'?(en?'Cholpon-Ata':'Чолпон-Ата'):recommended==='east'?(en?'Karakol':'Каракол'):'';suggestion.textContent=opt?.dataset.research==='true'?(en?'Longer or unverified road distance; only a future research option. Suggested pickup: ':'Дальнее направление или километраж не проверен; только вариант для будущей разведки. Точка выдачи: ')+city:(city?(en?'Suggested pickup for this route: ':'Для этого маршрута рекомендуем: ')+city:'');suggestion.hidden=!city;calc();}
 if(p.get('route')){let option=[...route.options].find(o=>o.value===clean(p.get('route')));if(option){route.value=option.value;selectRoute();}}
 // Pickup is always an explicit visitor choice, even when arriving via a route link.
 route.addEventListener('change',selectRoute);days.addEventListener('change',()=>{manualDuration=true;calc();});selectRoute();
 date.addEventListener('change',()=>{recommendDuration();calc();});let min=new Date();min.setDate(min.getDate()+1);date.min=min.toISOString().slice(0,10);
 const copy=document.getElementById('kg-copy');if(copy)copy.addEventListener('click',async()=>{const draft=document.getElementById('kg-draft');try{await navigator.clipboard.writeText(draft.textContent);document.getElementById('kg-status').textContent=en?'Copied locally. Nothing sent.':'Скопировано. Ничего не отправлено.';}catch(_){const selection=window.getSelection();const range=document.createRange();range.selectNodeContents(draft);selection.removeAllRanges();selection.addRange(range);}});
 f.addEventListener('submit',e=>{
  e.preventDefault();if(!f.reportValidity())return;
  const selected=(field)=>field.selectedOptions[0]?.textContent.trim()||'';
  let msg=(en?'Kyrgyzstan / Issyk-Kul — preliminary request':'Кыргызстан / Иссык-Куль — предварительная заявка')+'\n'+
   (en?'Pickup: ':'Точка выдачи: ')+selected(base)+'\n'+(en?'Route: ':'Маршрут: ')+selected(route)+'\n'+(en?'Date: ':'Дата: ')+date.value+'\n'+(en?'Duration: ':'Длительность: ')+selected(days)+'\n'+(en?'Travelers: ':'Путешественники: ')+selected(f.elements.travelers)+'\n'+(en?'Price response: ':'Цена: ')+selected(f.elements.price)+'\n'+(en?'Indicative 9,500 KGS/day. I understand this is pre-launch, not a reservation.':'Ориентир 9 500 сом/сутки. Понимаю, что это предзапуск, а не бронь.')+'\nKG | '+source+' | '+campaign;
  let out=document.getElementById('kg-draft');out.textContent=msg;out.classList.add('visible');document.getElementById('kg-status').textContent=en?'Your example enquiry is ready locally. Nothing was sent. Copy the draft, open Telegram and paste it into your message if you wish to send it.':'Черновик готов на вашем устройстве. Ничего не отправлено. Чтобы отправить заявку, скопируйте черновик, откройте Telegram и вставьте его в сообщение.';
  let link=document.getElementById('kg-open');link.href='https://t.me/Talgat_Shakirov';link.classList.remove('hidden');const copy=document.getElementById('kg-copy');if(copy)copy.classList.remove('hidden');
 });
})();

// Keep the fixed inquiry shortcut out of the way while the actual form is visible.
(() => {
 const shortcut=document.querySelector('.kg-home .float-contact.camp-contact-v2[href="#inquiry"]');
 const booking=document.querySelector('.kg-home #booking');
 if(!shortcut||!booking||!('IntersectionObserver' in window))return;
 new IntersectionObserver(([entry])=>{
   shortcut.classList.toggle('kg-inquiry-visible',entry.isIntersecting);
 },{threshold:0}).observe(booking);
})();
