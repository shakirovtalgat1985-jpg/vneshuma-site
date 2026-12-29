(() => {
 'use strict';
 const p=new URLSearchParams(location.search), f=document.getElementById('kg-inquiry');
 const clean=v=>String(v||'').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,45);
 const source=clean(p.get('utm_source'))||clean(p.get('ref'))||'direct';
 const campaign=clean(p.get('utm_campaign'))||'issyk-kul-2027';
 for(const a of document.querySelectorAll('a[data-kg-nav]')){
   const u=new URL(a.href,location.href);if(u.origin!==location.origin)continue;
   if(source!=='direct')u.searchParams.set('utm_source',source);if(campaign!=='issyk-kul-2027')u.searchParams.set('utm_campaign',campaign);a.href=u.href;
 }
 if(!f)return;
 const en=document.documentElement.lang==='en', lc=en?'en-US':'ru-RU';
 const dayRate=150, usd=87.45, eur=93.3398;
 const fmt=n=>n.toLocaleString(lc,{maximumFractionDigits:0});
 const route=f.elements.route,base=f.elements.base,days=f.elements.days,date=f.elements.start;
 const total=document.getElementById('kg-total'),suggestion=document.getElementById('kg-base-suggestion');
 const draft=document.getElementById('kg-draft'),status=document.getElementById('kg-status'),fallback=document.getElementById('kg-fallback'),link=document.getElementById('kg-open');
 const submit=f.querySelector('button[type="submit"]');
 const selected=field=>field.selectedOptions[0]?.textContent.trim()||'';
 let manualDuration=false;
 const tomorrow=new Date();tomorrow.setDate(tomorrow.getDate()+1);date.min=[tomorrow.getFullYear(),String(tomorrow.getMonth()+1).padStart(2,'0'),String(tomorrow.getDate()).padStart(2,'0')].join('-');
 function calculate(){
   const n=Number(days.value), sum=n*dayRate;
   total.textContent='€'+fmt(sum);
   const converted=document.getElementById('kg-converted');if(converted)converted.textContent='≈ '+fmt(Math.round(sum*eur))+(en?' KGS':' сом')+' · ≈ $'+fmt(Math.round(sum*eur/usd));
   fallback.hidden=true;status.textContent='';
 }
 function recommendDuration(){
   if(manualDuration)return;
   const o=route.selectedOptions[0], month=Number(date.value.slice(5,7)),spring=month===3||month===4;
   days.value=spring&&o?.dataset.research!=='true'?'1':(o?.dataset.days||'2');
 }
 function selectRoute(){
   recommendDuration();
   const o=route.selectedOptions[0], recommended=o?.dataset.base;
   const city=recommended==='north'?(en?'Cholpon-Ata':'Чолпон-Ата'):recommended==='east'?(en?'Karakol':'Каракол'):'';
   suggestion.textContent=city?(o?.dataset.research==='true'?(en?'Under review. Suggested pickup: ':'Маршрут на проверке. Точка выдачи: '):(en?'Suggested pickup: ':'Удобная точка выдачи: '))+city:'';
   suggestion.hidden=!city;calculate();
 }
 const option=[...route.options].find(o=>o.value===clean(p.get('route')));
 if(option)route.value=option.value;
 const baseOption=[...base.options].find(o=>o.value===clean(p.get('base')));
 if(baseOption)base.value=baseOption.value;
 if((option&&option.value!=='any')||(baseOption&&baseOption.value!=='either')){const details=document.getElementById('kg-optional');if(details)details.open=true;}
 route.addEventListener('change',selectRoute);
 days.addEventListener('change',()=>{manualDuration=true;calculate();});
 date.addEventListener('change',()=>{recommendDuration();calculate();});
 base.addEventListener('change',calculate);
 selectRoute();submit.disabled=false;
 function message(){
   const n=Number(days.value);
   return [
     en?'Hello! I am interested in VNE SHUMA in Kyrgyzstan.':'Здравствуйте! Интересует поездка «Вне шума» в Кыргызстане.',
     (en?'Departure: ':'Дата выезда: ')+date.value,
     (en?'Rental days: ':'Суток аренды: ')+n,
     (en?'Pickup: ':'Точка выдачи: ')+selected(base),
     (en?'Route: ':'Маршрут: ')+selected(route),
     (en?'Estimated vehicle rental: ':'Ориентировочная стоимость аренды: ')+'€'+fmt(n*dayRate)+' (≈ '+fmt(Math.round(n*dayRate*eur))+(en?' KGS':' сом')+')',
     en?'I understand this is a pre-launch enquiry, not a reservation.':'Понимаю, что это предварительная заявка, не бронь.',
     'KG | '+source+' | '+campaign
   ].join('\n');
 }
 f.addEventListener('submit',e=>{
   e.preventDefault();if(!f.reportValidity())return;
   const msg=message();
   draft.textContent=msg;draft.classList.add('visible');
   link.href='https://t.me/Talgat_Shakirov?text='+encodeURIComponent(msg);
   fallback.hidden=false;
   status.textContent=en?'Your enquiry is ready. Send it yourself in Telegram; no reservation or payment is made.':'Заявка готова. Отправьте её сами в Telegram; это не бронь и не оплата.';
   // Only an explicit visitor action opens the existing public Telegram contact. No automatic message is sent.
   link.click();
 });
 document.getElementById('kg-copy').addEventListener('click',async()=>{
   try{await navigator.clipboard.writeText(draft.textContent);status.textContent=en?'Copied. Nothing was sent.':'Скопировано. Ничего не отправлено.';}
   catch(_){const s=window.getSelection(),r=document.createRange();r.selectNodeContents(draft);s.removeAllRanges();s.addRange(r);}
 });
})();
