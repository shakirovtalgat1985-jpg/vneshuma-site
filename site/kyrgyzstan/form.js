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
 const en=document.documentElement.lang==='en', lc=en?'en-US':'ru-RU';
 const whatsapp='https://wa.me/79297250006', telegram='https://t.me/Talgat_Shakirov';
 const label=en?'VNE SHUMA | KYRGYZSTAN':'ВНЕ ШУМА | КЫРГЫЗСТАН';
 const directMessage=label+'\n'+(en?'Hello! I am interested in a trip.':'Здравствуйте! Интересует поездка.');
 if(!f){
   // Detail pages keep Telegram as a second contact. Add WhatsApp before it.
   for(const a of document.querySelectorAll('a[href="https://t.me/Talgat_Shakirov"]')){
     if(a.parentElement.querySelector('a[data-kg-whatsapp]'))continue;
     const w=a.cloneNode(false);w.href=whatsapp+'?text='+encodeURIComponent(directMessage);w.textContent='WhatsApp';w.dataset.kgWhatsapp='true';w.target='_blank';w.rel='noopener noreferrer';
     a.before(w,document.createTextNode(' · '));
   }
   return;
 }
 const dayRate=150;
 const fmt=n=>n.toLocaleString(lc,{maximumFractionDigits:0});
 const route=f.elements.route,base=f.elements.base,days=f.elements.days,date=f.elements.start;
 const total=document.getElementById('kg-total');
 const draft=document.getElementById('kg-draft'),status=document.getElementById('kg-status'),fallback=document.getElementById('kg-fallback'),link=document.getElementById('kg-open');
 const submits=[...f.querySelectorAll('button[type="submit"]')];
 const selected=field=>field.selectedOptions[0]?.textContent.trim()||'';
 let manualDuration=false;
 const tomorrow=new Date();tomorrow.setDate(tomorrow.getDate()+1);date.min=[tomorrow.getFullYear(),String(tomorrow.getMonth()+1).padStart(2,'0'),String(tomorrow.getDate()).padStart(2,'0')].join('-');
 function calculate(){
   const n=Number(days.value), sum=n*dayRate;
   total.textContent='$'+fmt(sum);
   fallback.hidden=true;status.textContent='';
 }
 function recommendDuration(){
   if(manualDuration)return;
   const o=route.selectedOptions[0], month=Number(date.value.slice(5,7)),spring=month===3||month===4;
   days.value=spring&&o?.dataset.research!=='true'?'1':(o?.dataset.days||'2');
 }
 function selectRoute(){
   recommendDuration();
   calculate();
 }
 const option=[...route.options].find(o=>o.value===clean(p.get('route')));
 if(option)route.value=option.value;
 const baseOption=[...base.options].find(o=>o.value===clean(p.get('base')));
 if(baseOption)base.value=baseOption.value;
 route.addEventListener('change',selectRoute);
 days.addEventListener('change',()=>{manualDuration=true;calculate();});
 date.addEventListener('change',()=>{recommendDuration();calculate();});
 base.addEventListener('change',calculate);
 selectRoute();for(const b of submits)b.disabled=false;
 function message(){
   const n=Number(days.value);
   const returnDate=new Date(date.value+'T00:00:00Z');
   returnDate.setUTCDate(returnDate.getUTCDate()+n);
   const returnOn=returnDate.toISOString().slice(0,10);
   return [
     label,
     en?'Hello! I am interested in VNE SHUMA in Kyrgyzstan.':'Здравствуйте! Интересует поездка «Вне шума» в Кыргызстане.',
     (en?'Departure: ':'Дата выдачи: ')+date.value,
     (en?'Return: ':'Дата возврата: ')+returnOn,
     (en?'Rental days: ':'Суток аренды: ')+n,
     ...(base.value==='either'?[]:[(en?'Pickup: ':'Точка выдачи: ')+selected(base)]),
     ...(route.value==='any'?[]:[(en?'Route: ':'Маршрут: ')+selected(route)]),
     (en?'Estimated vehicle rental: ':'Ориентировочная стоимость аренды: ')+'$'+fmt(n*dayRate),
     en?'I understand this is a pre-launch enquiry, not a reservation.':'Понимаю, что это предварительная заявка, не бронь.',
     'KG | '+source+' | '+campaign
   ].join('\n');
 }
 f.addEventListener('submit',e=>{
   e.preventDefault();if(!f.reportValidity())return;
   const msg=message();
   draft.textContent=msg;draft.classList.add('visible');
   const channel=e.submitter?.dataset.channel==='telegram'?'Telegram':'WhatsApp';
   link.href=(channel==='Telegram'?telegram:whatsapp)+'?text='+encodeURIComponent(msg);
   link.textContent=en?'Open '+channel+' with enquiry':'Открыть '+channel+' с заявкой';
   fallback.hidden=false;
   status.textContent=en?'Your enquiry is ready. Send it yourself in '+channel+'; no reservation or payment is made.':'Заявка готова. Отправьте её сами в '+channel+'; это не бронь и не оплата.';
   // Only an explicit visitor action opens a messenger. No automatic message is sent.
   link.click();
 });
 document.getElementById('kg-copy').addEventListener('click',async()=>{
   try{await navigator.clipboard.writeText(draft.textContent);status.textContent=en?'Copied. Nothing was sent.':'Скопировано. Ничего не отправлено.';}
   catch(_){const s=window.getSelection(),r=document.createRange();r.selectNodeContents(draft);s.removeAllRanges();s.addRange(r);}
 });
})();
