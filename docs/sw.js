
const cacheName='fedya-flight-1798289988008'
const files=["./airports.json","./app.webmanifest","./cities.json","./earth.bin","./globe.webp","./icon-180.png","./icon-192.png","./icon-512.png","./index.html","./layers.bin","./licenses.txt","./mark.svg","./relief.bin","./terrain.txt","./art/0.webp","./art/1.webp","./art/2.webp","./art/3.webp","./art/4.webp","./art/5.webp","./art/6.webp","./art/7.webp","./assets/chart-C2KIJHdA.js","./assets/draco_decoder-Z1_iN-Ht.wasm","./assets/draco_wasm_wrapper-fZCQGLGb.js","./assets/earth-DDlSgEiT.js","./assets/game-CffLS4mw.js","./assets/game-Dr39myuc.css","./assets/GLTFLoader-Bttd_iES.js","./assets/index-CnWPKpRO.css","./assets/index-CY5L0n57.js","./assets/inter-cyrillic-ext-wght-normal-BG0jYTdU.woff2","./assets/inter-cyrillic-wght-normal-D0yUc97B.woff2","./assets/inter-extra-wght-normal-CwWlnjR_.woff2","./assets/inter-greek-ext-wght-normal-C3crNfvN.woff2","./assets/inter-greek-wght-normal-BtSaepdR.woff2","./assets/inter-latin-ext-wght-normal-DZcvxkTI.woff2","./assets/inter-latin-wght-normal-CPo4TwZS.woff2","./assets/inter-vietnamese-wght-normal-DKY3fCyw.woff2","./assets/manrope-cyrillic-wght-normal-CxyjsQmI.woff2","./assets/manrope-extra-wght-normal-3zZWPSWo.woff2","./assets/manrope-greek-wght-normal-v5EedjdI.woff2","./assets/manrope-latin-ext-wght-normal-pZew50i2.woff2","./assets/manrope-latin-wght-normal-DJf-PKTH.woff2","./assets/manrope-vietnamese-wght-normal-DbIfQeFN.woff2","./assets/photoreal-B1UPVBdr.js","./assets/showroom-SHV8zg5x.js","./audio/mayday.mp3","./audio/menu.mp3","./audio/terrain.mp3","./audio/tower.mp3","./model/0.glb","./model/1.glb","./model/2.glb","./model/3.glb","./model/4.glb","./model/5.glb","./model/6.glb","./model/7.glb","./model/deck0.bin","./model/deck1.bin","./model/deck2.bin","./model/deck3.bin","./model/deck4.bin","./model/deck5.bin","./model/deck6.bin","./model/deck7.bin","./terrain/alpine.webp","./terrain/canopy.webp","./terrain/district.webp","./terrain/pastures.webp"]
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(files.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))
})
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('fedya-flight-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
})
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return
 event.respondWith(caches.open(cacheName).then(async cache=>{
  if(req.mode==='navigate'){
   try{return await fetch(req)}catch{return cache.match('./index.html')}
  }
  const hit=await cache.match(req,{ignoreVary:true})
  if(!hit)return fetch(req)
  const range=req.headers.get('range')
  if(range&&req.url.endsWith('.mp3')){
   const m=/^bytes=([0-9]*)-([0-9]*)$/i.exec(range)
   if(m){
    const body=await hit.blob()
    const n=body.size
    const a=m[1]?Number(m[1]):Math.max(0,n-Number(m[2]))
    const b=m[1]&&m[2]?Math.min(n-1,Number(m[2])):n-1
    if(a>b||a>=n)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}})
    return new Response(body.slice(a,b+1,'audio/mpeg'),{status:206,headers:{
     'Content-Type':'audio/mpeg','Content-Length':String(b-a+1),
     'Accept-Ranges':'bytes','Content-Range':'bytes '+a+'-'+b+'/'+n
    }})
   }
  }
  return hit
 }))
})
