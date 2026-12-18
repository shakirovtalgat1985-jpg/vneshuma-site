(()=>{
 const journal=document.querySelector('#video-journal details');
 const grid=document.getElementById('video-grid');
 const note=document.getElementById('video-note');
 const trigger=document.getElementById('hero-video-open');
 const dialog=document.getElementById('hero-video');
 const close=document.getElementById('hero-video-close');
 const choices=document.getElementById('hero-video-choices');
 const player=document.getElementById('hero-video-player');
 const status=document.getElementById('hero-video-status');
 let catalogPromise, journalLoaded=false, sequence=0;
 const videoPath=/^\/videos\/[a-z\d][a-z\d._-]*$/i;
 function loadCatalog(){
  return catalogPromise??=fetch('/videos/catalog.json').then(r=>{
   if(!r.ok)throw Error('catalog');
   return r.json();
  }).then(data=>{
   if(!Array.isArray(data))throw Error('catalog format');
   const items=data.filter(x=>x&&typeof x.title==='string'&&x.title&&typeof x.src==='string'&&videoPath.test(x.src));
   if(!items.length)throw Error('empty catalog');
   return items;
  }).catch(e=>{catalogPromise=null;throw e;});
 }
 function makeVideo(item){
  const v=document.createElement('video');
  v.controls=true;v.playsInline=true;v.preload='none';v.src=item.src;
  v.setAttribute('aria-label',item.title);
  if(typeof item.poster==='string'&&videoPath.test(item.poster))v.poster=item.poster;
  return v;
 }
 function pauseAll(container){container.querySelectorAll('video').forEach(v=>v.pause());}
 journal.addEventListener('toggle',async()=>{
  if(!journal.open){pauseAll(grid);return;}
  if(journalLoaded)return;
  journalLoaded=true;
  try {
   const items=await loadCatalog();
   for(const item of items){
    const article=document.createElement('article');
    const video=makeVideo(item);
    video.addEventListener('play',()=>grid.querySelectorAll('video').forEach(v=>{if(v!==video)v.pause();}));
    const title=document.createElement('h3');title.textContent=item.title;
    article.append(video,title);
    if(item.description){const p=document.createElement('p');p.textContent=item.description;article.append(p);}
    grid.append(article);
   }
   note.textContent='Выберите ролик и нажмите воспроизведение.';
  }catch{journalLoaded=false;note.textContent='Не удалось загрузить видео. Попробуйте открыть раздел ещё раз.';}
 });
 trigger.addEventListener('click',async e=>{
  if(typeof dialog.showModal!=='function'||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
  e.preventDefault();
  if(dialog.open)return;
  const openVersion=++sequence;
  pauseAll(grid);
  status.hidden=false;status.textContent='Загружаем видео…';
  dialog.showModal();
  try{
   const items=await loadCatalog();
   if(!dialog.open||sequence!==openVersion)return;
   function select(index){
    pauseAll(player);
    player.replaceChildren(makeVideo(items[index]));
    [...choices.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
   }
   choices.replaceChildren(...items.map((item,i)=>{
    const b=document.createElement('button');b.type='button';b.textContent=item.title;
    b.addEventListener('click',()=>{if(b.getAttribute('aria-pressed')!=='true')select(i);});
    return b;
   }));
   select(0);status.hidden=true;
  }catch{
   if(dialog.open&&sequence===openVersion)status.textContent='Не удалось загрузить видео. Закройте окно и попробуйте снова.';
  }
 });
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
 dialog.addEventListener('close',()=>{
  ++sequence;pauseAll(player);player.replaceChildren();choices.replaceChildren();
  trigger.focus({preventScroll:true});
 });
})();
