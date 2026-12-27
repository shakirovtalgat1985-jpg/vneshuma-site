(() => {
'use strict';
const en=document.documentElement.lang==='en', lc=en?'en-US':'ru-RU';
const spins=[...document.querySelectorAll('.kg-spin-video')];
if(spins.length&&'IntersectionObserver'in window&&!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)){
 const watch=new IntersectionObserver(entries=>{for(const entry of entries){const v=entry.target;if(entry.isIntersecting){if(!v.src){v.src=v.dataset.src;v.muted=true;}v.play().then(()=>v.classList.add('kg-spin-playing')).catch(()=>{});}else v.pause();}},{rootMargin:'140px',threshold:.12});
 spins.forEach(v=>watch.observe(v));
}
const rate=9500, usd=87.45, eur=93.5934;
const fmt=n=>n.toLocaleString(lc,{maximumFractionDigits:0});
const amount=n=>`${fmt(n)} ${en?'KGS':'сом'} · ≈ $${fmt(Math.round(n/usd))} · ≈ €${fmt(Math.round(n/eur))}`;
const f=document.getElementById('kg-inquiry'), calc=document.getElementById('kg-calc-days'), out=document.getElementById('kg-calc-output');
const render=()=>{if(!calc||!out)return;const n=Number(calc.value);out.replaceChildren();const title=document.createElement('p');title.textContent=en?'Estimated vehicle rental':'Ориентир аренды автомобиля';const value=document.createElement('strong');value.textContent=amount(n*rate);out.append(title,value);const note=document.createElement('p');note.textContent=en?'No booking or payment.':'Без бронирования и оплаты.';out.append(note);};
if(calc){calc.addEventListener('change',render);render();}
function applyDays(n){if(!f)return;const select=f.elements.days;const option=[...select.options].find(x=>Number(x.value)===n);if(option){select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));}}
const calcBtn=document.getElementById('kg-calc-apply');if(calcBtn)calcBtn.addEventListener('click',()=>{applyDays(Number(calc.value));document.getElementById('inquiry').scrollIntoView({block:'start'});});
const start=document.getElementById('kg-start'),end=document.getElementById('kg-end'),pick=document.getElementById('kg-apply-dates');
if(start&&end&&pick&&f){const today=new Date().toISOString().slice(0,10);start.min=today;end.min=today;start.addEventListener('change',()=>{end.min=start.value||today;});pick.addEventListener('click',()=>{if(start.value){f.elements.start.value=start.value;f.elements.start.dispatchEvent(new Event('change',{bubbles:true}));}if(start.value&&end.value){const n=Math.round((Date.parse(end.value)-Date.parse(start.value))/86400000);if(n>0)applyDays(n);}document.getElementById('inquiry').scrollIntoView({block:'start'});});}
})();
