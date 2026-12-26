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
`
writeFileSync('docs/sw.js',code)
writeFileSync('docs/.nojekyll','')
