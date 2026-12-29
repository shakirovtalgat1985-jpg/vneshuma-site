(() => {
'use strict';
const en=document.documentElement.lang==='en', lc=en?'en-US':'ru-RU';
const spins=[...document.querySelectorAll('.kg-spin-video')];
if(spins.length&&'IntersectionObserver'in window&&!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)){
 const watch=new IntersectionObserver(entries=>{for(const entry of entries){const v=entry.target;if(entry.isIntersecting){if(!v.src){v.src=v.dataset.src;v.muted=true;}v.play().then(()=>v.classList.add('kg-spin-playing')).catch(()=>{});}else v.pause();}},{rootMargin:'140px',threshold:.12});
 spins.forEach(v=>watch.observe(v));
}
})();
