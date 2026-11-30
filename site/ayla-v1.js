(()=>{'use strict';const ayla=document.querySelector('.camp-contact-v2');if(!ayla)return;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');let elapsed=0;
function set(state){ayla.dataset.ayla=state;ayla.title=state==='warm'?'Айла греется у костра · написать нам':state==='walk'?'Айла идёт в поход · написать нам':'Айла · помочь с поездкой?'}
function reset(){elapsed=0;set('rest')}
set('rest');reduce.addEventListener('change',reset);
setInterval(()=>{if(reduce.matches||document.hidden||document.querySelector('#messengerChoice[open]')||ayla.matches(':hover,:focus-visible')){set('rest');return}
elapsed=(elapsed+1)%72;set(elapsed>=20&&elapsed<29?'warm':elapsed>=48&&elapsed<55?'walk':'rest')},1000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
})();
