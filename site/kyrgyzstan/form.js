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
 const en=document.documentElement.lang==='en', zh=document.documentElement.lang==='zh-Hans', lc=zh?'zh-CN':en?'en-US':'ru-RU';
 const tr=(ruText,enText,zhText)=>zh?zhText:en?enText:ruText;
 const whatsapp='https://wa.me/79297250006', telegram='https://t.me/Talgat_Shakirov';
 const label=tr('ВНЕ ШУМА | КЫРГЫЗСТАН','VNE SHUMA | KYRGYZSTAN','VNE SHUMA | KYRGYZSTAN 吉尔吉斯斯坦');
 const directMessage=label+'\n'+tr('Здравствуйте! Интересует поездка.','Hello! I am interested in a trip.','您好！我想咨询租车自驾游。');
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
   const pickupDate=new Date(date.value+'T00:00:00Z');
   const returnDate=new Date(pickupDate.getTime());
   returnDate.setUTCDate(returnDate.getUTCDate()+n);
   const humanDate=d=>zh?d.toISOString().slice(0,10):en?d.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'}):[String(d.getUTCDate()).padStart(2,'0'),String(d.getUTCMonth()+1).padStart(2,'0'),d.getUTCFullYear()].join('.');
   return [
     label,
     tr('Предварительная заявка','Preliminary rental enquiry','租车预咨询（非正式预订）'),
     '',
     tr('Выдача: ','Pickup: ','取车日期：')+humanDate(pickupDate),
     tr('Возврат: ','Return: ','还车日期：')+humanDate(returnDate),
     tr('Суток: ','Days: ','租赁天数：')+n,
     ...(base.value==='either'?[]:[tr('Точка выдачи: ','Location: ','取车地点：')+selected(base)]),
     ...(route.value==='any'?[]:[tr('Маршрут: ','Route: ','路线：')+selected(route)]),
     ...(zh?['参考每日租金：$'+fmt(dayRate)]:[]),
     tr('Стоимость: ','Estimated cost: ','预计总价：')+'$'+fmt(n*dayRate)
   ].join('\n');
 }
 f.addEventListener('submit',e=>{
   e.preventDefault();if(!f.reportValidity())return;
   const msg=message();
   draft.textContent=msg;draft.classList.add('visible');
   const channel=e.submitter?.dataset.channel==='telegram'?'Telegram':'WhatsApp';
   link.href=(channel==='Telegram'?telegram:whatsapp)+'?text='+encodeURIComponent(msg);
   link.textContent=tr('Открыть '+channel+' с заявкой','Open '+channel+' with enquiry','在 '+channel+' 中打开咨询');
   fallback.hidden=false;
   status.textContent=tr('Заявка готова. Отправьте её сами в '+channel+'; это не бронь и не оплата.','Your enquiry is ready. Send it yourself in '+channel+'; no reservation or payment is made.','咨询内容已生成。请在 '+channel+' 中自行发送；这不构成预订，也不会扣款。');
   // Only an explicit visitor action opens a messenger. No automatic message is sent.
   link.click();
 });
 document.getElementById('kg-copy').addEventListener('click',async()=>{
   try{await navigator.clipboard.writeText(draft.textContent);status.textContent=tr('Скопировано. Ничего не отправлено.','Copied. Nothing was sent.','已复制，未发送任何内容。');}
   catch(_){const s=window.getSelection(),r=document.createRange();r.selectNodeContents(draft);s.removeAllRanges();s.addRange(r);}
 });
})();
