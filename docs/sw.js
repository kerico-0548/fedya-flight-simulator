
const cacheName='fedya-flight-1798284915178'
const files=["./airports.json","./app.webmanifest","./earth.bin","./icon-180.png","./icon-192.png","./icon-512.png","./index.html","./licenses.txt","./mark.svg","./art/0.webp","./art/1.webp","./art/2.webp","./assets/chart-w5c_77Mt.js","./assets/earth-tVv1_6Ey.js","./assets/game-CDxoQ6js.css","./assets/game-DWXHvm9k.js","./assets/index-Dg53Ba2-.css","./assets/index-DUfzgxxn.js","./assets/inter-cyrillic-ext-wght-normal-BG0jYTdU.woff2","./assets/inter-cyrillic-wght-normal-D0yUc97B.woff2","./assets/inter-extra-wght-normal-CwWlnjR_.woff2","./assets/inter-greek-ext-wght-normal-C3crNfvN.woff2","./assets/inter-greek-wght-normal-BtSaepdR.woff2","./assets/inter-latin-ext-wght-normal-DZcvxkTI.woff2","./assets/inter-latin-wght-normal-CPo4TwZS.woff2","./assets/inter-vietnamese-wght-normal-DKY3fCyw.woff2","./assets/manrope-cyrillic-wght-normal-CxyjsQmI.woff2","./assets/manrope-extra-wght-normal-3zZWPSWo.woff2","./assets/manrope-greek-wght-normal-v5EedjdI.woff2","./assets/manrope-latin-ext-wght-normal-pZew50i2.woff2","./assets/manrope-latin-wght-normal-DJf-PKTH.woff2","./assets/manrope-vietnamese-wght-normal-DbIfQeFN.woff2","./model/0.glb","./model/1.glb","./model/2.glb"]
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
