import {test} from 'node:test'
import assert from 'node:assert/strict'
import {completionError} from '../src/career.js'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {planes,jobs,airport,angle,clamp} from '../src/data.js'
import {terrain} from '../src/earth.js'
import {unpack} from '../src/relief.js'
import {Flight} from '../src/physics.js'
const db=new Map(JSON.parse(readFileSync('public/airports.json')).map(a=>[a[0],airport(a)]))
const world=gunzipSync(readFileSync('public/earth.bin'))
world.region=unpack(readFileSync('public/relief.bin'))
for(const [no,j] of jobs.entries()){
 if(!j[10])continue
 const route=j[3].split(' ')
 for(let k=1;k<route.length;k++){
  test('Ручной заход после отключения АП · '+j[0]+' · '+route[k],()=>{
  const a=db.get(route[k-1]),b=db.get(route[k]),s=new Flight(planes[j[2]],a,b,j[4],terrain(world,a,b),1,j[10])
  s.final();s.auto=true
  let manual=0
  for(let n=0;n<15000&&!s.end;n++){
   if(!s.auto&&!s.ground&&n%6===0){
    // Simulate 10 Hz player input. Only stick and throttle are used in flight.
    manual++
    const h=s.alt-b.elev
    const desired=h<16?-clamp(.37+h*.12,.48,2.55):clamp((s.glide-s.alt)*.13-s.gs*.052,-5,1)
    const error=desired-s.vs
    s.stickY=clamp((3+Math.asin(desired/s.speed)*180/Math.PI+error*.45)/19,-1,1)
    s.stickX=clamp((-s.rel.x*.27-angle(s.track-s.to.axis)*1.3)/58,-.16,.16)
    s.throttle=h<5?0:clamp(s.throttle+(s.p.ref-s.ias)*.003,0,1)
   }
   if(s.landed){s.throttle=0;s.spoilers=true;s.brake=true;s.stickY=s.stickX=0}
   s.step(1/60)
  }
  assert.ok(manual>50&&!s.autoTouch)
  assert.equal(s.end?.ok,true,s.end?.reason)
  assert.ok(s.touch<=j[8])
  assert.ok(Math.abs(s.impact.offset)<=j[11])
  if(j[7])assert.equal(completionError(s,no),'')
  })
 }
}
