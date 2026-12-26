import {readdirSync,writeFileSync} from 'node:fs'
const assets=readdirSync('docs',{recursive:true,withFileTypes:true}).filter(x=>x.isFile()&&x.name!=='sw.js')
 .map(x=>'./'+x.parentPath.replaceAll('\\','/').replace(/^docs\/?/,'')+(x.parentPath==='docs'?'':'/')+x.name)
const code=`
const cacheName='fedya-flight-${Date.now()}'
const files=${JSON.stringify(assets)}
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
`
writeFileSync('docs/sw.js',code)
writeFileSync('docs/.nojekyll','')
