import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeManifest, wrapFrame, createProductSpin, mountProductSpins } from './product-spin.mjs';

const slug='test-samovar';
const frame=(i)=>'/photos/extra-360/'+slug+'/view-'+i+'.webp';
const frames=Array.from({length:36},(_,i)=>frame(i));
const manifest={product:slug,inventoryVerified:true,frames};
class El extends EventTarget {
  hidden=true; textContent=''; attrs=new Map(); clientWidth=360; dataset={}; value='0';
  classList=new Set();
  constructor(){super(); this.classList.remove=this.classList.delete.bind(this.classList);}
  setAttribute(n,v){this.attrs.set(n,String(v));}
  getAttribute(n){return this.attrs.get(n)??null;}
  removeAttribute(n){this.attrs.delete(n);}
  focus(){this.focused=true;}
  get src(){return this.getAttribute('src');}
  set src(value){this.setAttribute('src',value);}
}
const ids=['stage','photo','start','controls','range','back','next','play','reset','status'];
function host() {
  const elements=Object.fromEntries(ids.map(k=>[k,new El()]));
  elements.photo.setAttribute('src','/photos/still.webp');
  elements.photo.setAttribute('srcset','/photos/still-small.webp 320w');
  elements.photo.setAttribute('sizes','100vw');
  const h=new El();h.dataset.productSpin=slug;h.ownerDocument=new El();
  h.querySelector=(s)=>elements[s.slice(11,-1)];
  return [h,elements];
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
const deps={loadManifest:async()=>manifest,loadImage:async x=>x,schedule:()=>1,cancel:()=>{}};
test('wraps in both directions; only a verified local original sequence is eligible',()=>{
  assert.equal(wrapFrame(-1,36),35);
  assert.equal(wrapFrame(36,36),0);
  assert.deepEqual(normalizeManifest(manifest,slug),frames);
  for(const raw of [null,{...manifest,inventoryVerified:false},{...manifest,product:'other'},{...manifest,frames:frames.slice(0,6)},
    {...manifest,frames:[...frames.slice(1),'https://example.com/image.jpg']},
    {...manifest,frames:[...frames.slice(1),'/photos/extra-360/'+slug+'/../oops.webp']},
    {...manifest,frames:[...frames.slice(1),frames[1]]}]) assert.equal(normalizeManifest(raw,slug),null);
});
test('mount without verified product configuration does not reveal controls',()=>{
  const [h,e]=host();delete h.dataset.productSpin;
  assert.equal(mountProductSpins({querySelectorAll:()=>[h]},deps).length,0);
  assert.equal(e.start.hidden,true);
});
test('ordinary photo until activation, manual wrap, reduced motion and reset',async()=>{
  const [h,e]=host();let manifestLoads=0;let motion=new EventTarget();motion.matches=true;
  const spin=createProductSpin(h,{...deps,motion,loadManifest:async()=>{manifestLoads++;return manifest;}});
  assert.equal(manifestLoads,0);
  assert.equal(e.controls.hidden,true);
  await spin.activate(); await flush();
  assert.equal(manifestLoads,1);assert.equal(e.photo.src,frames[0]);assert.equal(e.controls.hidden,false);
  assert.equal(e.play.hidden,true);assert.equal(e.range.focused,true);
  e.back.dispatchEvent(new Event('click')); await flush();
  assert.equal(spin.index,35);assert.equal(e.photo.src,frames[35]);
  e.next.dispatchEvent(new Event('click')); await flush();
  assert.equal(spin.index,0);assert.equal(e.photo.src,frames[0]);
  e.reset.dispatchEvent(new Event('click'));
  assert.equal(e.controls.hidden,true);assert.equal(e.photo.src,'/photos/still.webp');
  assert.equal(e.photo.getAttribute('srcset'),'/photos/still-small.webp 320w');
  assert.equal(e.photo.getAttribute('sizes'),'100vw');
  assert.equal(e.start.focused,true);
  spin.dispose();
});
test('failed or unverified media silently keeps the normal photograph',async()=>{
  for (const opts of [{...deps,loadManifest:async()=>({...manifest,inventoryVerified:false})},
    {...deps,loadImage:async()=>{throw new Error('test 404');}}]) {
    const [h,e]=host();
    const spin=createProductSpin(h,opts);await spin.activate();
    assert.equal(e.photo.src,'/photos/still.webp');
    assert.equal(e.controls.hidden,true);
    assert.ok(e.status.textContent.includes('недоступен'));
  }
});
test('blocked next frame leaves the current photo in place and queues at most 3 image loads',async()=>{
  const [h,e]=host();let inflight=0,max=0;
  const spin=createProductSpin(h,{...deps,loadImage:async url=>{
    inflight++;max=Math.max(max,inflight);
    await flush();inflight--;
    if (url===frames[3]) throw Error('unavailable image');
    return url;
  }});
  await spin.activate();await flush();
  e.range.value='3';e.range.dispatchEvent(new Event('change'));
  await flush();await flush();
  assert.equal(e.photo.src,frames[0]);assert.ok(max<=3);
  assert.ok(e.status.textContent.includes('не загрузился'));
  spin.dispose();
});
