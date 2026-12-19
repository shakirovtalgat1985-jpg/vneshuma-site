(()=>{'use strict';
const figures=document.querySelectorAll('[data-equipment-spin]');
if(!figures.length)return;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
for(const figure of figures){
 const video=figure.querySelector('video'), button=figure.querySelector('button');
 const pane=figure.closest('.bath-content');
 const active=()=>!pane||pane.getClientRects().length>0;
 let visible=false,intent='auto',failed=false;
 const load=()=>{if(!video.getAttribute('src'))video.src=video.dataset.src;};
 const play=()=>{if(failed||!active())return;load();video.play().catch(()=>{});};
 const auto=()=>{if((intent==='play'||intent==='auto'&&!reduced.matches)&&visible&&!document.hidden)play();};
 const label=()=>button.setAttribute('aria-label',(video.paused?'Воспроизвести':'Приостановить')+' визуализацию: '+figure.dataset.spinLabel);
 for(const e of ['play','pause'])video.addEventListener(e,label);
 video.addEventListener('canplay',()=>{if(video.paused)auto();});
 video.addEventListener('error',()=>{
  failed=true;const img=new Image(720,480);img.alt=figure.dataset.spinAlt;img.src=video.poster;button.replaceWith(img);
 },{once:true});
 button.addEventListener('click',()=>{if(video.paused){intent='play';play();}else{intent='pause';video.pause();}});
 function stopIfInvisible(){
  if(!visible||document.hidden||!active()){if(!video.paused)video.pause();}
  else auto();
 }
 if('IntersectionObserver' in window)new IntersectionObserver(items=>{visible=items.some(item=>item.isIntersecting);stopIfInvisible();},{threshold:.1}).observe(figure);
 else{visible=true;auto();}
 if(pane) pane.closest('.bath-parts')?.addEventListener('change',()=>{
  const r=figure.getBoundingClientRect();
  visible=active()&&r.width>0&&r.height>0&&r.bottom>0&&r.right>0&&r.top<window.innerHeight&&r.left<window.innerWidth;
  stopIfInvisible();
 });
 document.addEventListener('visibilitychange',stopIfInvisible);
 reduced.addEventListener?.('change',()=>{if(reduced.matches&&intent==='auto')video.pause();else auto();});
}
})();