(()=>{'use strict';
const ayla=document.querySelector('.camp-contact-v2');
const picture=ayla?.querySelector('.ayla-warm-image');
if(!ayla||!picture)return;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let elapsed=0;
const rest=()=>{ayla.dataset.ayla='rest';ayla.title='Айла · помочь с поездкой?'};
const warm=()=>{ayla.dataset.ayla='warm';ayla.title='Айла греется у костра · написать нам'};
function reset(){elapsed=0;rest()}
function blocked(){return reduce.matches||document.hidden||!picture.complete||!picture.naturalWidth||document.querySelector('#messengerChoice[open]')||ayla.matches(':hover,:focus-visible')}
rest();
setInterval(()=>{if(blocked()){reset();return}elapsed=(elapsed+1)%36;if(elapsed>=12&&elapsed<20)warm();else rest()},1000);
ayla.addEventListener('pointerenter',reset);
ayla.addEventListener('focusin',reset);
ayla.addEventListener('click',reset);
document.addEventListener('visibilitychange',reset);
reduce.addEventListener('change',reset);
})();
