(()=>{'use strict';
const root=document.getElementById('fleet');if(!root)return;
const $=id=>document.getElementById(id),a=$('fleet-start'),b=$('fleet-end'),ca=$('calc-start'),cb=$('calc-end'),calc=$('trip-calculator'),feedback=$('fleet-feedback');
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const ms=s=>Date.parse(s+'T00:00:00Z'),key=n=>new Date(n).toISOString().slice(0,10),nice=s=>new Date(ms(s)).toLocaleDateString('ru-RU',{timeZone:'UTC'});
let data=null,month=today.slice(0,7)+'-01',view='cards';a.min=b.min=today;
function state(car,day){if(!data||!car)return 'unknown';if(car.locked)return 'busy';if(day>data.knownThrough)return 'unknown';return car.busy.some(([s,e])=>day>=s&&day<=e)?'busy':'free'}
function range(car,start,end){if(!start||!end)return 'empty';if(!Number.isFinite(ms(start))||!Number.isFinite(ms(end))||start<today||end<=start||ms(end)-ms(start)>366*864e5)return 'invalid';if(!data)return 'unknown';if(car.locked)return 'busy';for(let d=ms(start);d<=ms(end);d+=864e5)if(state(car,key(d))==='busy')return 'busy';return end>data.knownThrough?'unknown':'free'}
function say(s){feedback.textContent=s}
function syncToCalc(){ca.value=a.value;cb.value=b.value;ca.dispatchEvent(new Event('change',{bubbles:true}));}
function statusText(s){return {empty:'Выберите даты',invalid:'Проверьте даты',busy:'Занят на эти даты',unknown:'Наличие нужно уточнить',free:'Свободен на выбранные даты'}[s]}

let spinObserver, spinPreloadObserver;
const reducedSpinMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
const spinWakeups=new WeakMap();
const spinAssets={khaki:'360',beige:'beige-v13',grey:'grey-v3'};
const spinClips={khaki:'khaki-mobile-v1',beige:'beige-v13',grey:'grey-mobile-v1'};
const shownName=car=>car.name;
function createSpin(car){
  const base='/photos/jimny-spin-'+spinAssets[car.id],spinPoster=base+'.webp',spinSource='/photos/jimny-spin-'+spinClips[car.id]+'.mp4';
  const wrap=document.createElement('button');wrap.type='button';wrap.className='fleet-spin fleet-spin-toggle';
  const video=document.createElement('video');
  video.muted=true;video.defaultMuted=true;video.setAttribute('muted','');
  video.playsInline=true;video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');
  video.loop=true;video.disablePictureInPicture=true;video.disableRemotePlayback=true;
  video.setAttribute('aria-hidden','true');
  video.preload='none';
  video.autoplay=!reducedSpinMotion.matches;
  video.poster=spinPoster;
  video.controls=false;
  const cover=document.createElement('img');cover.src=spinPoster;cover.alt='';
  cover.loading='lazy';cover.decoding='async';cover.className='fleet-spin-cover';cover.setAttribute('aria-hidden','true');
  const setLabel=()=>wrap.setAttribute('aria-label',(video.paused?'Воспроизвести оборот: ':'Приостановить оборот: ')+shownName(car));
  setLabel();
  const syncCover=()=>{wrap.dataset.playing=String(!video.paused);setLabel();};
  video.addEventListener('playing',syncCover);
  video.addEventListener('pause',syncCover);
  let retryTimer=0,retryCount=0,playPending=false;
  const preload=()=>{
    if(reducedSpinMotion.matches||video.getAttribute('src'))return;
    video.preload='auto';
    video.src=spinSource;
    spinPreloadObserver?.unobserve(video);
  };
  const retry=()=>{
    if(!video.isConnected||video.dataset.touched||reducedSpinMotion.matches||document.hidden||!video.paused||playPending)return;
    const rect=video.getBoundingClientRect();
    if(rect.bottom<=0 || rect.top>=window.innerHeight || rect.right<=0 || rect.left>=window.innerWidth)return;
    preload();
    video.muted=true;
    playPending=true;
    video.play().then(()=>{retryCount=0;}).catch(()=>{
      if(++retryCount<=4){clearTimeout(retryTimer);retryTimer=setTimeout(retry,250*retryCount);}
    }).finally(()=>{playPending=false;});
  };
  spinWakeups.set(video,Object.assign(retry,{preload}));
  if('IntersectionObserver' in window){
    spinObserver??=new IntersectionObserver(entries=>{
      for(const entry of entries) if(entry.isIntersecting) spinWakeups.get(entry.target)?.();
    },{threshold:0});
    spinPreloadObserver??=new IntersectionObserver(entries=>{
      for(const entry of entries) if(entry.isIntersecting) spinWakeups.get(entry.target)?.preload();
    },{rootMargin:'500px 0px'});
    spinPreloadObserver.observe(video);
    spinObserver.observe(video);
  }
  for(const name of ['loadedmetadata','loadeddata','canplay'])video.addEventListener(name,retry);
  wrap.addEventListener('click',()=>{
    video.dataset.touched='true';
    clearTimeout(retryTimer);
    if(!video.getAttribute('src')){video.src=spinSource;spinPreloadObserver?.unobserve(video);}
    video.autoplay=false;
    if(video.paused) video.play().catch(()=>{}); else video.pause();
  });
  wrap.addEventListener('contextmenu',event=>event.preventDefault());
  video.addEventListener('error',()=>{
    clearTimeout(retryTimer);
    spinObserver?.unobserve(video);spinPreloadObserver?.unobserve(video);
    const poster=document.createElement('img');poster.src=spinPoster;
    poster.alt=shownName(car)+' с закрытой палаткой';
    const still=document.createElement('div');still.className='fleet-spin';still.append(poster);wrap.replaceWith(still);
  },{once:true});
  wrap.append(video,cover);return wrap;
}
function wakeVisibleFleet(){
  for(const video of root.querySelectorAll('.fleet-spin video'))spinWakeups.get(video)?.();
}
document.addEventListener('visibilitychange',wakeVisibleFleet);
window.addEventListener('pageshow',wakeVisibleFleet);
if(!('IntersectionObserver' in window)){
  window.addEventListener('scroll',wakeVisibleFleet,{passive:true});
  window.addEventListener('resize',wakeVisibleFleet);
}
reducedSpinMotion.addEventListener?.('change',()=>{
  for(const video of root.querySelectorAll('.fleet-spin video')){
    video.autoplay=!reducedSpinMotion.matches&&!video.dataset.touched;
    if(reducedSpinMotion.matches&&!video.dataset.touched)video.pause();
    else spinWakeups.get(video)?.();
  }
});

function createTent(car){
  const visual=document.createElement('button');
  visual.type='button';visual.className='fleet-tent';
  visual.style.setProperty('--tent-frame',({khaki:'0%',beige:'50%',grey:'100%'})[car.id]||'0%');
  visual.setAttribute('aria-label','Палатка на крыше · '+car.name);
  visual.setAttribute('aria-pressed','false');visual.dataset.open='false';
  const scene=document.createElement('span');scene.className='fleet-tent-scene';scene.setAttribute('aria-hidden','true');
  const photo=document.createElement('span');photo.className='fleet-tent-photo';
  for(const cls of ['fabric','car-image body','base','lid']){
    const layer=document.createElement('span');layer.className=cls.split(' ').map(s=>'fleet-tent-'+s).join(' ');photo.append(layer);
  }
  scene.append(photo);
  const hint=document.createElement('span');hint.className='fleet-tent-hint';hint.setAttribute('aria-hidden','true');
  function setOpen(open){visual.dataset.open=String(open);visual.setAttribute('aria-pressed',String(open));hint.textContent=open?'Палатка раскрыта':matchMedia('(hover:hover)').matches?'Наведите на авто — раскройте палатку':'Нажмите на авто — раскройте палатку';}
  let pointerStartOpen=false;
  visual.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse')setOpen(true)});
  visual.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse')setOpen(false)});
  visual.addEventListener('pointerdown',()=>{pointerStartOpen=visual.dataset.open==='true'});
  visual.addEventListener('click',event=>{
    // Mouse hover already opens the tent. Touch and keyboard toggle it.
    if(event.pointerType==='mouse'&&event.detail!==0)return;
    setOpen(event.detail===0?visual.dataset.open!=='true':!pointerStartOpen);
  });
  visual.addEventListener('keydown',event=>{if(event.key==='Escape'){setOpen(false);event.stopPropagation()}});
  visual.addEventListener('blur',()=>setOpen(false));
  setOpen(false);visual.append(scene,hint);return visual;
}

const fleetCardsById=new Map();
let fleetCardsMounted=false;
function renderCards(){
  const box=$('fleet-cards');
  if(!fleetCardsMounted){box.replaceChildren();fleetCardsMounted=true;}
  const cars=data?.cars||[{id:'khaki',name:'Автомобиль · хаки'},{id:'beige',name:'Автомобиль · бежевый',locked:true},{id:'grey',name:'Автомобиль · серый',locked:true}];
  const visible=new Set(cars.map(car=>car.id));
  for(const [id,card] of fleetCardsById)if(!visible.has(id)){
    const video=card.querySelector('video');
    if(video){spinObserver?.unobserve(video);spinPreloadObserver?.unobserve(video);video.pause();}
    card.remove();fleetCardsById.delete(id);
  }
  cars.forEach((car,index)=>{
    const s=range(car,a.value,b.value);
    let card=fleetCardsById.get(car.id);
    if(!card){
      card=document.createElement('article');card.className='fleet-card';
      card.append(Object.hasOwn(spinAssets,car.id)?createSpin(car):createTent(car));
      fleetCardsById.set(car.id,card);
    }
    const previousBody=card.querySelector('.fleet-card-body');
    const body=document.createElement('div');body.className='fleet-card-body';const badge=document.createElement('span');badge.className='fleet-status'+(car.locked||s==='busy'?' busy':'');badge.textContent=car.locked?'Занят · недоступен для бронирования':s==='empty'?'Есть свободные даты':statusText(s);const title=document.createElement('h3');title.textContent=shownName(car);const desc=document.createElement('p');desc.textContent='Автомобиль с палаткой на крыше';body.append(badge,title,desc);const dl=document.createElement('dl');[['Выдача','Казань'],['Двигатель','0,7 л'],['Кузов','Без расширителей арок'],['Формат','Самостоятельная поездка'],['Стоимость','Рассчитаем по вашим датам']].forEach(([k,v])=>{const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;dl.append(dt,dd)});body.append(dl);const action=document.createElement('button');action.type='button';action.textContent=car.locked?'Занят':s==='busy'?'Выберите другие даты':s==='free'?'Выбрать и рассчитать':'Выбрать даты';action.disabled=!!car.locked;action.className=car.locked?'':'fleet-action';action.addEventListener('click',()=>{if(range(car,a.value,b.value)==='free'){syncToCalc();calc.scrollIntoView({behavior:'smooth',block:'start'});ca.focus({preventScroll:true})}else{setView('calendar');say(s==='busy'?'Хаки занят в выбранный период. Выберите другие даты.':'Выберите получение и возврат в календаре.');$('fleet-calendar').scrollIntoView({behavior:'smooth',block:'start'})}});body.append(action);
    if(previousBody)previousBody.replaceWith(body);else card.append(body);
    if(box.children[index]!==card)box.insertBefore(card,box.children[index]||null);
  });
  wakeVisibleFleet();
}
function renderGrid(){const table=$('fleet-grid');table.replaceChildren();const date=new Date(ms(month)),year=date.getUTCFullYear(),m=date.getUTCMonth(),days=new Date(Date.UTC(year,m+1,0)).getUTCDate();$('fleet-month').textContent=date.toLocaleDateString('ru-RU',{month:'long',year:'numeric',timeZone:'UTC'});$('fleet-prev').disabled=month<=today.slice(0,7)+'-01';$('fleet-next').disabled=!!data&&month.slice(0,7)>=data.knownThrough.slice(0,7);const head=document.createElement('thead'),tr=document.createElement('tr'),corner=document.createElement('th');corner.textContent='Казань';corner.scope='col';tr.append(corner);for(let i=1;i<=days;i++){const th=document.createElement('th');th.scope='col';th.textContent=String(i);const small=document.createElement('small');small.textContent=new Date(Date.UTC(year,m,i)).toLocaleDateString('ru-RU',{weekday:'short',timeZone:'UTC'});th.append(small);tr.append(th)}head.append(tr);table.append(head);const tbody=document.createElement('tbody');(data?.cars||[]).forEach(car=>{const row=document.createElement('tr'),name=document.createElement('th');name.scope='row';name.textContent=shownName(car);row.append(name);for(let i=1;i<=days;i++){const day=key(Date.UTC(year,m,i)),s=state(car,day),td=document.createElement('td'),button=document.createElement('button');button.type='button';button.className=s+(day<today?' past':'')+(a.value&&day>=a.value&&day<=(b.value||a.value)&&car.id==='khaki'?' selected':'');button.textContent=s==='busy'?'×':s==='unknown'?'?':'·';button.disabled=day<today||s!=='free';button.setAttribute('aria-label',shownName(car)+', '+nice(day)+': '+(s==='busy'?'занят':s==='free'?'свободен':'уточнить'));button.title=button.getAttribute('aria-label');button.setAttribute('aria-pressed',String(button.classList.contains('selected')));button.addEventListener('click',()=>{if(!a.value||b.value||day<=a.value){a.value=day;b.value='';say('Получение '+nice(day)+'. Теперь выберите день возврата.')}else if(range(car,a.value,day)==='free'){b.value=day;say('Хаки свободен: '+nice(a.value)+' — '+nice(b.value)+'. Перейдите к расчёту.')}else{say('Внутри периода есть занятые дни. Выберите возврат раньше или другую дату получения.');return}syncToCalc();say(statusText(range(data?.cars[0],a.value,b.value)));renderCards();renderGrid();requests()});td.append(button);row.append(td)}tbody.append(row)});table.append(tbody)}
function setView(v){view=v;$('fleet-cards').hidden=v!=='cards';$('fleet-calendar').hidden=v!=='calendar';root.querySelectorAll('[data-fleet-view]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.fleetView===v)));if(v==='calendar')renderGrid()}
function requests(){const car=data?.cars.find(c=>c.id==='khaki'),s=range(car,ca.value,cb.value);const note=$('fleet-request-note');if(!note)return;note.textContent=s==='free'?'Хаки свободен по календарю. Отправьте заявку — подтвердим бронь в течение дня.':s==='busy'?'Хаки занят в выбранные даты. Выберите другой период в календаре.':s==='unknown'?'Эти даты нужно уточнить у менеджера. Можно отправить запрос без подтверждения брони.':'Выберите корректные даты получения и возврата.';const allowed=s==='free'||s==='unknown'&&ca.value&&cb.value&&cb.value>ca.value;const message='Здравствуйте! Хочу арендовать автомобиль цвета хаки.\nПолучение: '+ca.value+' (с 14:00).\nВозврат: '+cb.value+' (до 11:00).\n'+$('calc-output').innerText+'\nПожалуйста, подтвердите наличие и итоговую стоимость.';for(const [id,base] of [['fleet-telegram','https://t.me/Talgat_Shakirov?text='],['fleet-whatsapp','https://wa.me/79297250006?text=']]){const link=$(id);link.setAttribute('aria-disabled',String(!allowed));link.tabIndex=allowed?0:-1;link.href=allowed?base+encodeURIComponent(message):'#fleet'}}
root.querySelectorAll('[data-fleet-view]').forEach(btn=>btn.addEventListener('click',()=>{
  const next=btn.dataset.fleetView;
  if(next===view)return;
  setView(next);
  // Moving the controls below the cars changes their scroll position on narrow screens.
  $(next==='cards'?'fleet-cards':'fleet-toolbar').scrollIntoView({block:'start',behavior:'instant'});
}));
for(const input of [a,b])input.addEventListener('change',()=>{if(a.value){b.min=key(ms(a.value)+864e5);month=a.value.slice(0,7)+'-01'}syncToCalc();say(statusText(range(data?.cars[0],a.value,b.value)));renderCards();renderGrid();requests()});
for(const [id,delta] of [['fleet-prev',-1],['fleet-next',1]])$(id).addEventListener('click',()=>{const d=new Date(ms(month));month=key(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+delta,1));renderGrid()});
calc.addEventListener('change',()=>{a.value=ca.value;b.value=cb.value;renderCards();if(view==='calendar')renderGrid();requests()});
for(const id of ['fleet-telegram','fleet-whatsapp'])$(id).addEventListener('click',e=>{requests();if(e.currentTarget.getAttribute('aria-disabled')==='true')e.preventDefault()});
renderCards();
fetch('/availability.json?v=20261126',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(json=>{if(!Array.isArray(json.cars)||!json.knownThrough)throw Error();data=json;say(a.value||b.value?statusText(range(data?.cars[0],a.value,b.value)):'');renderCards();if(view==='calendar')renderGrid();requests()}).catch(()=>{say('Не удалось загрузить календарь. Наличие уточним в мессенджере.');renderCards();requests()});
window.vneFleet={state,range,get data(){return data}};
})();
