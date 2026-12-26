import {test} from 'node:test'
import assert from 'node:assert/strict'
import {planes,local,angle} from '../src/data.js'
import {Flight} from '../src/physics.js'
import {GroundControl,Traffic} from '../src/ground.js'

function setup(p=0,len=3600,axis=66){
 const a={code:'AAA',lat:55.8,lon:37.42,elev:0,width:45,len,hdg:axis}
 const s=new Flight(planes[p],a,{...a,lat:56.2,lon:39,code:'BBB'},0,()=>0)
 s.ops=new GroundControl(s,true)
 return s
}
function tick(s,n){for(let i=0;i<60*n&&!s.end;i++)s.step(1/60)}
for(const [i,p] of planes.entries())test('Руление АП · '+p.title,()=>{
 for(const L of [p.runway,3720]){
  const s=setup(i,L,i*39)
  s.auto=true
  let max=0
  while(!s.end&&s.ops.taxi&&s.time<360){
   s.step(1/60);max=Math.max(max,s.ops.offset)
  }
  assert.ok(!s.ops.taxi&&s.ops.cleared&&s.ops.released,JSON.stringify([L,s.ops.d,s.ops.path.total,s.ops.hint,s.speed,s.hdg,s.ops.log.slice(-2)]))
  assert.ok(max<12,'Расстояние от линии '+max)
  assert.ok(Math.abs(local(s.from,s.pos,s.from.axis).x)<.1)
  assert.ok(Math.abs(angle(s.hdg-s.from.axis))<.1)
  tick(s,60)
  assert.ok(s.tookOff&&!s.end,s.end?.reason)
 }
})
test('Разрешение с перрона, ручная тяга, педали и торможение',()=>{
 const s=setup()
 s.throttle=.6;tick(s,4)
 assert.equal(s.speed,0)
 s.ops.contact();s.throttle=.23;tick(s,8)
 assert.ok(s.gs>2&&s.ops.d>3)
 const heading=s.hdg
 s.rudder=-.8;tick(s,1);s.brake=true;tick(s,2)
 assert.ok(angle(s.hdg-heading)<-5)
 assert.equal(s.speed,0)
 s.ops.contact()
 assert.equal(s.ops.cleared,false)
 s.final();s.ops.arrival()
 s.ops.contact();assert.ok(s.ops.landing&&!s.ops.taxi)
})
test('Выезд со стоянки до осевой только с ручными командами',()=>{
 const s=setup(0,3200,250)
 const {ops}=s,p=ops.path
 ops.contact()
 // Steer on the three bends using only pedals and power, without switching on AP.
 const drive=()=>{
  const pos=local(s.from,s.pos,s.from.axis),goal=p.at(ops.d+14)
  const h=s.from.axis+Math.atan2(goal.x-pos.x,pos.z-goal.z)*180/Math.PI
  s.rudder=Math.max(-1,Math.min(1,angle(h-s.hdg)*.075))
  s.throttle=.16
  tick(s,.1)
 }
 while(s.time<450&&p.hold-ops.d>.2)drive()
 assert.ok(Math.abs(ops.d-p.hold)<.25)
 tick(s,2)
 assert.equal(s.speed,0)
 assert.equal(ops.cleared,false)
 ops.contact()
 while(s.time<650&&ops.taxi)drive()
 assert.equal(ops.taxi,false)
 assert.equal(s.auto,false)
 assert.equal(s.hdg,s.from.axis)
 assert.ok(!ops.log.some(m=>m.message.includes('Вне дорожки')))
})
test('Трафик садится, освобождает ВПП и взлетает, пока нет запроса',()=>{
 const s=setup(),t=new Traffic(s.from),events=new Set()
 for(let n=0;n<800;n++){
  t.update(.25,false)
  if(t.pose)events.add(t.pose.phase)
 }
 assert.deepEqual([...events],['Разбег','Набор','Заход','Пробег','Освобождает ВПП'])
 const ops=s.ops
 ops.contact()
 ops.d=ops.path.hold
 ops.contact()
 assert.equal(ops.waiting,true)
 assert.equal(ops.cleared,false)
 tick(s,45)
 assert.equal(ops.cleared,true)
 assert.equal(ops.out.busy,false)
 tick(s,180)
 assert.equal(ops.out.pose,null)
})
