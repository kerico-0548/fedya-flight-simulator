
const cacheName='fedya-flight-1798286433224'
const files=["./airports.json","./app.webmanifest","./cities.json","./earth.bin","./globe.webp","./icon-180.png","./icon-192.png","./icon-512.png","./index.html","./layers.bin","./licenses.txt","./mark.svg","./art/0.webp","./art/1.webp","./art/2.webp","./assets/chart-6Uvbp7nP.js","./assets/earth-BUU1EDQr.js","./assets/game-BJaAm-bq.css","./assets/game-BLS53XlI.js","./assets/index-Dg53Ba2-.css","./assets/index-DvOm7Ce2.js","./assets/inter-cyrillic-ext-wght-normal-BG0jYTdU.woff2","./assets/inter-cyrillic-wght-normal-D0yUc97B.woff2","./assets/inter-extra-wght-normal-CwWlnjR_.woff2","./assets/inter-greek-ext-wght-normal-C3crNfvN.woff2","./assets/inter-greek-wght-normal-BtSaepdR.woff2","./assets/inter-latin-ext-wght-normal-DZcvxkTI.woff2","./assets/inter-latin-wght-normal-CPo4TwZS.woff2","./assets/inter-vietnamese-wght-normal-DKY3fCyw.woff2","./assets/manrope-cyrillic-wght-normal-CxyjsQmI.woff2","./assets/manrope-extra-wght-normal-3zZWPSWo.woff2","./assets/manrope-greek-wght-normal-v5EedjdI.woff2","./assets/manrope-latin-ext-wght-normal-pZew50i2.woff2","./assets/manrope-latin-wght-normal-DJf-PKTH.woff2","./assets/manrope-vietnamese-wght-normal-DbIfQeFN.woff2","./model/0.glb","./model/1.glb","./model/2.glb","./model/deck0.bin","./model/deck1.bin","./model/deck2.bin"]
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
  return (await cache.match(req,{ignoreVary:true}))||fetch(req)
 }))
})
