(() => {
  const box=document.querySelector('[data-route-map]');
  if(!box) return;
  const btn=document.querySelector('[data-map-load]');
  const state=document.querySelector('[data-map-status]');
  const fallback=box.querySelector('.route-map-image');
  const load=(kind,url,integrity)=>new Promise((yes,no)=>{
    const x=document.createElement(kind);
    if(kind==='link'){x.rel='stylesheet';x.href=url;} else{x.src=url;}
    x.integrity=integrity;x.crossOrigin='anonymous';
    x.onload=yes;x.onerror=no;document.head.append(x);
  });
  btn.addEventListener('click',async()=>{
    btn.disabled=true;state.textContent='Загружаем карту…';
    const layer=document.createElement('div');layer.className='route-interactive';layer.hidden=true;box.append(layer);
    let map;
    try{
      const data=JSON.parse(document.getElementById('route-points-data').textContent);
      const base='https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet';
      await Promise.all([load('link',base+'.css','sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY='),load('script',base+'.js','sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=')]);
      map=L.map(layer,{scrollWheelZoom:false,attributionControl:true});
      map.attributionControl.setPrefix(false);
      const points=data.map(p=>[p.lat,p.lon]);
      for(const [i,p] of data.entries()){
        const label=document.createElement('p');label.textContent=(i+1)+'. '+p.name;
        L.circleMarker(points[i],{radius:7,color:'#fff',weight:2,fillColor:'#53654a',fillOpacity:1}).bindPopup(label).addTo(map);
      }
      layer.hidden=false;
      map.invalidateSize();
      map.fitBounds(points,{padding:[22,22],maxZoom:13});
      const tile=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'});
      await new Promise((ok,no)=>{
        const timeout=setTimeout(no,6400);
        tile.once('tileload',()=>{clearTimeout(timeout);ok();});
        tile.addTo(map);
      });
      fallback.hidden=true;btn.hidden=true;state.textContent='';
    }catch{
      map?.remove();layer.remove();btn.disabled=false;
      state.textContent='Онлайн-карта не загрузилась. Схема и ссылки на точки доступны.';
    }
  });
})();