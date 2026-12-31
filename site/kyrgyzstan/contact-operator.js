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
 dialog.addEventListener('close',()=>operator.focus({preventScroll:true}));
})();
