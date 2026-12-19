import test from 'node:test';
import assert from 'node:assert/strict';
import {confirmedGallery,normalizeAngles,mountAngles} from './equipment-angles.mjs';
const listing='https://www.ozon.ru/product/ratsiya-5196898523/?tracking=private#offer';
const sku='5196898523';
test('exact explicit gallery link strips tracking without fetching remote assets',()=>{
 assert.equal(confirmedGallery(sku,listing),'https://www.ozon.ru/product/ratsiya-5196898523/');
 for(const bad of [listing.replace(sku,'5196898524'),listing.replace(sku,'x'+sku),listing.replace('www.ozon.ru','www.ozon.ru.evil.test'),listing.replace('https:','http:'),listing.replace('/product/','/search/')]) assert.equal(confirmedGallery(sku,bad),'');
 assert.deepEqual(normalizeAngles({sku,listing}),{outbound:'',frames:[]});
});
const frame=(name)=>({src:'/photos/equipment/exact-'+name+'.webp',label:name,credit:'Courtesy the owner',permissionEvidence:'owner-approved/internal-audit'});
test('2–12 distinct local real views with permission evidence are required',()=>{
 const frames=[frame('front'),frame('back')];
 assert.equal(normalizeAngles({exactModel:true,frames}).frames.length,2);
 for(const invalid of [[frames[0]], [frames[0],frames[0]], Array.from({length:13},(_,i)=>frame('v'+i)),[frames[0],{...frames[1],permissionEvidence:''}],[frames[0],{...frames[1],src:'https://ir.ozone.ru/model.jpg'}],[frames[0],{...frames[1],src:'/photos/equipment/../outside.jpg'}]]) assert.equal(normalizeAngles({exactModel:true,frames:invalid}).frames.length,0);
});
class El {
 constructor(tag){this.tag=tag;this.children=[];this.handlers={};this.ownerDocument={createElement:t=>new El(t)};}
 append(...nodes){this.children.push(...nodes);}
 addEventListener(type,handler){this.handlers[type]=handler;}
}
test('external only uses one opt-in link and no images; local files lazy, manual and not 360',()=>{
 const no=new El('div');assert.equal(mountAngles(no,{}),false);assert.equal(no.children.length,0);
 const ext=new El('div');assert.ok(mountAngles(ext,{exactModel:true,sku,listing}));assert.deepEqual(ext.children[0].children.map(x=>x.tag),['summary','p','a']);assert.equal(ext.children[0].children[2].textContent,'Фото модели');
 const local=new El('div');assert.ok(mountAngles(local,{exactModel:true,frames:[frame('front'),frame('back')]}));
 const d=local.children[0], sel=d.children[1].children[0], img=d.children[2].children[0];
 assert.equal(d.children[0].textContent,'Ракурсы');assert.equal(img.src,undefined);assert.equal(img.loading,'lazy');sel.value='0';d.handlers.toggle();assert.equal(img.src,undefined);
 d.open=true;d.handlers.toggle();assert.equal(img.alt,'front');sel.value='1';sel.handlers.change();assert.equal(img.alt,'back');
});
