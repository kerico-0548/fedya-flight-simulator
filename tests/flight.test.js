import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {planes,airport,jobs,distance,bearing,move,search} from '../src/data.js'
import {Flight} from '../src/physics.js'
import {terrain} from '../src/earth.js'
import {unpack} from '../src/relief.js'

const world=gunzipSync(readFileSync('public/earth.bin'))
world.region=unpack(readFileSync('public/relief.bin'))
const db=new Map(JSON.parse(readFileSync('public/airports.json')).map(a=>[a[0],airport(a)]))
const create=(i,x,y,w)=>new Flight(planes[i],db.get(x),db.get(y),w,terrain(world,db.get(x),db.get(y)))
test('Каталог и поиск на двух языках',()=>{
 assert.ok(db.size>=48000)
 for(const q of ['Шереметьево','SVO','UUEE','Moscow','Москва'])assert.ok(search(q,db).some(x=>x.id==='UUEE'))
 assert.equal(world.length,5400*2700)
})
test('Маршрут через линию перемены дат',()=>{
 const a=db.get('RJTT'),b=db.get('KSFO')
 assert.ok(distance(move(a,bearing(a,b),distance(a,b)),b)<.1)
})
for(const [title,,p,r,w,,,final,limit=5] of [...jobs,['Москва — Сочи',null,0,'UUEE URSS',0]]){
 test(title,()=>{
  const route=r.split(' ')
  for(let i=1;i<route.length;i++){
   const f=create(p,route[i-1],route[i],w)
   if(final)f.final()
   f.auto=true
   for(let j=0;j<800000&&!f.end;j++)f.step(1/60)
   assert.equal(f.end?.ok,true,f.end?.reason)
   assert.ok(f.touch<limit)
   assert.ok(Math.abs(f.rel.x)<f.to.width/2)
  }
 })
}
for(let p=0;p<3;p++){
 test(planes[p].title+' · ручной взлёт и крен',()=>{
  const f=create(p,'UUEE','URSS',0)
  f.throttle=1
  for(let j=0;j<60*48&&f.agl<65&&!f.end;j++){
   if(f.ias>=f.p.vr)f.stickY=.54
   f.step(1/60)
  }
  assert.ok(f.agl>=65&&f.tookOff)
  f.stickX=.5
  const start=f.hdg
  for(let j=0;j<120;j++)f.step(1/60)
  assert.ok(f.hdg>start&&f.bank>15)
 })
 for(let w=0;w<4;w++)test(planes[p].title+' · посадка, погода '+w,()=>{
  const f=create(p,'UUEE','URSS',w)
  f.final()
  f.auto=true
  for(let j=0;j<12000&&!f.end;j++)f.step(1/60)
  assert.equal(f.end?.ok,true)
 })
}
