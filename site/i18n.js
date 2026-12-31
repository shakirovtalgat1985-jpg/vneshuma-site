(() => {
  'use strict';
  const key = 'vneshuma-language';
  const ru = /[А-Яа-яЁё]/;
  const norm = s => s.replace(/\s+/g,' ').trim();
  const attrs = ['alt','title','placeholder','aria-label','aria-description','aria-valuetext'];
  const original = new Map(), attrOriginal = new Map();
  const originalLang = document.documentElement.lang;
  const nativeKyrgyz = location.pathname.startsWith('/kyrgyzstan/en/');
  const nativeChinese = location.pathname.startsWith('/kyrgyzstan/zh/');
  const nativeLocale = nativeChinese ? 'zh' : nativeKyrgyz ? 'en' : 'ru';
  const kyrgyz = location.pathname.startsWith('/kyrgyzstan/');
  const kyrgyzMap = location.pathname.startsWith('/kyrgyzstan/karakol-map/');
  let dict = null, loading = null, language = 'ru', observer = null;
  const nativeLanguagePages=kyrgyz&&!kyrgyzMap;
  const preferenceKey=nativeLanguagePages?'vneshuma-kyrgyzstan-language':key;
  const allowed=nativeLanguagePages?['ru','en','zh']:['ru','en'];
  function readPreference() {try {return localStorage.getItem(preferenceKey)||localStorage.getItem(key);} catch (_) {return null;}}
  function savePreference(v) {try {localStorage.setItem(preferenceKey,v);} catch (_) {}}
  function translate(s) {
    const k=norm(s); if (!ru.test(k)||!dict) return s;
    let val=dict[k];
    if (!val && k.includes(' — ')) {
      const split=k.indexOf(' — '), parts=[k.slice(0,split),k.slice(split+3)], translated=parts.map(part=>dict[part]||translate(part).replace(/(\d+)\s*дн\./g,'$1 d.'));
      if(translated.every(part=>!ru.test(part)))val=translated.join(' — ');
    }
    if(!val) return s;
    return (s.match(/^\s*/)||[''])[0] + val + (s.match(/\s*$/)||[''])[0];
  }
  function applyText(node) {
    if (!node.parentElement || node.parentElement.closest('script,style,code,pre,textarea,.vne-language,[contenteditable=true]')) return;
    const v=node.nodeValue; if (!ru.test(v)) return;
    const next=translate(v); if (next!==v) {original.set(node,v);node.nodeValue=next;}
  }
  function applyAttributes(e) {
    if (e.closest('.vne-language')) return;
    const keys=e.matches('meta[name=description]') ? [...attrs,'content'] : attrs;
    for (const a of keys) {const v=e.getAttribute(a); if(!v||!ru.test(v))continue;
      const next=translate(v); if(next!==v){if(!attrOriginal.has(e))attrOriginal.set(e,new Map());attrOriginal.get(e).set(a,v);e.setAttribute(a,next);}}
  }
  function apply(root) {
    if(root.nodeType===3){applyText(root);return;}
    if(root.nodeType!==1 && root.nodeType!==9)return;
    if(root.nodeType===1)applyAttributes(root);
    const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    while(walk.nextNode())applyText(walk.currentNode);
    root.querySelectorAll(attrs.map(a=>'['+a+']').join(',')+',meta[name=description]').forEach(applyAttributes);
  }
  function watch() {
    observer = new MutationObserver(records=> {
      if(language!=='en')return;
      for(const r of records){if(r.type==='characterData'){applyText(r.target);} else if(r.type==='attributes'){applyAttributes(r.target);} else for(const n of r.addedNodes)apply(n);}
    });
    observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:[...attrs,'content']});
  }
  function restore() {
    if(observer){observer.disconnect();observer=null;}
    for(const [n,v] of original){if(n.isConnected&&n.nodeValue===translate(v))n.nodeValue=v;}
    for(const [n,values] of attrOriginal){if(n.isConnected)for(const [a,v] of values)if(n.getAttribute(a)===translate(v))n.setAttribute(a,v);}
    original.clear();attrOriginal.clear();document.documentElement.lang=originalLang||'ru';
  }
  const control=document.createElement('div');control.className='vne-language';control.setAttribute('role','group');control.setAttribute('aria-label','Language / Язык');
  if(nativeLanguagePages)control.dataset.kgLanguages='true';
  const options=[['ru','RU','Русский'],['en','EN','English']];
  if(nativeLanguagePages)options.push(['zh','中文','简体中文']);
  const buttons={};for(const [id,label,accessible] of options) {
    const b=document.createElement('button');b.type='button';b.textContent=label;b.lang=id==='zh'?'zh-Hans':id;b.setAttribute('aria-label',accessible);b.addEventListener('click',()=> choose(id,true));buttons[id]=b;control.append(b);
    if(id!==options[options.length-1][0]){const slash=document.createElement('span');slash.className='vne-language-divider';slash.textContent='/';slash.setAttribute('aria-hidden','true');control.append(slash);}
  }
  const status=document.createElement('span');status.className='vne-language-status';status.setAttribute('role','status');control.append(status);
  const mount=document.querySelector('.hero-slideshow') || document.querySelector('header nav.top, header .nav-right');
  if(mount)mount.append(control);else document.body.prepend(control);
  if(kyrgyz)document.querySelectorAll('a[data-kg-nav][hreflang]').forEach(a=>a.hidden=true);
  function showState(v) {for(const [id,b] of Object.entries(buttons))b.setAttribute('aria-pressed',String(v===id));}
  async function choose(v, explicit=false) {
    if(!allowed.includes(v))v='ru';
    if(explicit)savePreference(v);
    if(nativeLanguagePages){
      if(v!==nativeLocale){
        const path=location.pathname.replace(/^\/kyrgyzstan\/(?:en\/|zh\/)?/,'');
        const dest='/kyrgyzstan/'+(v==='ru'?'':v+'/')+path;
        const qs=new URLSearchParams(location.search);
        if(qs.has('lang'))qs.delete('lang');
        const query=qs.toString();
        const url=dest+(query?'?'+query:'')+location.hash;
        if(explicit)location.assign(url);else location.replace(url);
        return;
      }
      language=v;showState(v);return;
    }
    language=v;showState(v);
    if(nativeKyrgyz)return;
    if(v==='ru'){restore();status.textContent='';return;}
    try {
      if(!dict){status.textContent='…'; if(!loading)loading=fetch('/i18n-en.json',{credentials:'same-origin'}).then(r=>{if(!r.ok)throw Error('Translation unavailable');return r.json();}); dict=await loading;}
      if(language!=='en')return;
      status.textContent='';document.documentElement.lang='en';apply(document.documentElement); if(!observer)watch();
    } catch(_) {loading=null;language='ru';showState('ru');restore();status.textContent='English unavailable. Try again.';}
  }
  const q=new URLSearchParams(location.search).get('lang');
  const selected=(nativeLanguagePages&&nativeLocale!=='ru')?nativeLocale:(allowed.includes(q)?q:(allowed.includes(readPreference())?readPreference():'ru'));
  if(nativeLanguagePages && (nativeLocale!=='ru'||allowed.includes(q)))savePreference(selected);
  else if(allowed.includes(q))savePreference(q);
  if(nativeLanguagePages)window.addEventListener('pageshow',e=>{
    if(!e.persisted)return;
    const saved=readPreference();
    if(allowed.includes(saved)&&saved!==nativeLocale)choose(saved);
  });
  choose(selected);
})();
