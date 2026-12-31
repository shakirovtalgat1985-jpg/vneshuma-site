(() => {
 const operator=document.querySelector('.kg-contact-operator'),dialog=document.getElementById('messengerChoice');
 if(!operator||!dialog)return;
 const close=dialog.querySelector('.messenger-close');
 // The links only open the messenger; no form details or messages are transmitted.
 operator.addEventListener('click',e=>{
   if(typeof dialog.showModal!=='function')return;
   e.preventDefault();if(!dialog.open)dialog.showModal();
 });
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',e=>{
   if(e.target!==dialog)return;
   const r=dialog.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
 });
 dialog.addEventListener('close',()=>{if(!operator.classList.contains('kg-contact-obscured'))operator.focus({preventScroll:true});});
 let scheduled=false;
 const visible=e=>e&&e.getClientRects().length&&!e.closest('[hidden]');
 const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
 function update(){
   scheduled=false;
   const label=operator.querySelector('.camp-contact-label'),rect=operator.getBoundingClientRect(),l=label.getBoundingClientRect();
   const footprint={left:Math.min(rect.left,l.left)-6,right:Math.max(rect.right,l.right),top:Math.min(rect.top,l.top)-6,bottom:Math.max(rect.bottom,l.bottom)};
   const avoid=[...document.querySelectorAll('#booking .booking-inner, footer, #photo-strip, #fleet button, #fleet a, main summary, main .kg-btn, main select')];
   const photoDialog=document.getElementById('stripPhotoDialog');
   const blocked=Boolean(photoDialog?.open)||avoid.some(e=>visible(e)&&overlaps(footprint,e.getBoundingClientRect()));
   operator.classList.toggle('kg-contact-obscured',blocked);
 }
 const schedule=()=>{if(!scheduled){scheduled=true;requestAnimationFrame(update)}};
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});addEventListener('hashchange',schedule);
 addEventListener('load',schedule,{once:true});document.fonts?.ready.then(schedule);
 const strip=document.getElementById('stripPhotoDialog');
 if(strip)new MutationObserver(schedule).observe(strip,{attributes:true,attributeFilter:['open']});
 const main=document.querySelector('main');
 if(main)new MutationObserver(schedule).observe(main,{subtree:true,attributes:true,attributeFilter:['hidden']});
 if('ResizeObserver' in window)new ResizeObserver(schedule).observe(document.body);
 schedule();
})();
