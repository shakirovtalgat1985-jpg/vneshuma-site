(() => {
 'use strict';
 const points=JSON.parse(document.getElementById('points').textContent);
 const byId=new Map(points.map(p=>[String(p.n),p]));
 const svg=document.getElementById('map'), size=1040;
 const els={};for(const id of ['detail','meta','name','photo','photoLink','desc','access','source','yandex','route'])els[id]=document.getElementById(id);
 function select(id,scroll=false){
   const p=byId.get(String(id));if(!p)return;
   for(const e of document.querySelectorAll('[data-id]'))e.classList.toggle('active',e.dataset.id===String(id));
   els.meta.textContent=p.n+' · '+p.distance+' км по прямой · около '+p.elev.toLocaleString('ru-RU')+' м · '+p.group;
   els.name.textContent=p.name;els.desc.textContent=p.desc;els.access.textContent=p.access;
   els.source.href=p.source;els.yandex.href='https://yandex.ru/maps/?pt='+p.lon+','+p.lat+'&z=13';
   els.route.hidden=!p.route; if(p.route)els.route.href='/kyrgyzstan/routes/'+p.route+'.html';
   const show=!!p.photo;els.photo.hidden=!show;els.photoLink.hidden=!show;
   if(show){els.photo.alt=p.name+(p.photo==='jyrgalan'?' (зимний кадр)':'');els.photo.src='/kyrgyzstan/photos/'+p.photo+'.webp';els.photoLink.href=p.route?'/kyrgyzstan/routes/'+p.route+'.html':p.source;}
   if(scroll&&matchMedia('(max-width:850px)').matches)els.detail.scrollIntoView({block:'start',behavior:'smooth'});
 }
 for(const e of document.querySelectorAll('[data-id]')){
   e.addEventListener('click',()=>select(e.dataset.id,true));
   if(e.namespaceURI==='http://www.w3.org/2000/svg')e.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();select(e.dataset.id,true);}});
 }
 let box={x:0,y:0,w:size,h:size};
 function apply(){box.x=Math.max(0,Math.min(size-box.w,box.x));box.y=Math.max(0,Math.min(size-box.h,box.y));svg.setAttribute('viewBox',[box.x,box.y,box.w,box.h].join(' '));}
 function zoom(factor){let w=Math.max(270,Math.min(size,box.w*factor));box={x:box.x+(box.w-w)/2,y:box.y+(box.h-w)/2,w,h:w};apply()}
 document.getElementById('plus').addEventListener('click',()=>zoom(.72));document.getElementById('minus').addEventListener('click',()=>zoom(1/.72));
 document.getElementById('reset').addEventListener('click',()=>{box={x:0,y:0,w:size,h:size};apply();});
 document.getElementById('near').addEventListener('click',()=>{box={x:290,y:290,w:460,h:460};apply();});
 let drag=null;
 svg.addEventListener('pointerdown',e=>{if(e.target.closest('[data-id]')||box.w===size)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,bx:box.x,by:box.y};svg.setPointerCapture(e.pointerId)});
 svg.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const rect=svg.getBoundingClientRect();box.x=drag.bx-(e.clientX-drag.x)*box.w/rect.width;box.y=drag.by-(e.clientY-drag.y)*box.h/rect.height;apply()});
 function end(e){if(drag&&drag.id===e.pointerId)drag=null;}
 svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',end);
 svg.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft')box.x-=box.w*.13;if(e.key==='ArrowRight')box.x+=box.w*.13;if(e.key==='ArrowUp')box.y-=box.h*.13;if(e.key==='ArrowDown')box.y+=box.h*.13;apply()});
 svg.setAttribute('tabindex','0');
})();
