import {test} from 'node:test'
import assert from 'node:assert/strict'
import {planes,angle} from '../src/data.js'
import {Flight,density} from '../src/physics.js'
const a={lat:55,lon:32,hdg:90,len:3900,width:60,elev:0,id:'A'}
const b={...a,lon:46,id:'B'}
function sim(p,wx=0){return new Flight(p,a,b,wx,()=>0)}
function advance(s,seconds){
 for(let j=0;j<seconds*60&&!s.end;j++)s.step(1/60)
}
test('Плотность воздуха и тяга убывают с высотой',()=>{
 const s=sim(planes[0]),thrust=s.thrust()
 s.alt=10500
 assert.ok(density(0)===1&&density(10500)<.4&&s.thrust()<thrust)
})
for(const p of planes){
 test(p.title+' · задатчики автопилота',()=>{
  const s=sim(p)
  s.auto=true;advance(s,95)
  s.hold={hdg:130,alt:p.gear?7500:2500,ias:p.gear?250:100}
  advance(s,180)
  assert.equal(s.end,null)
  assert.ok(Math.abs(s.alt*3.28084-s.hold.alt)<8)
  assert.ok(Math.abs(s.ias-s.hold.ias)<1)
  assert.ok(Math.abs(angle(s.hdg-s.hold.hdg))<1)
  assert.ok(s.flow>0&&s.fuel<p.fuel)
 })
 test(p.title+' · тяга, стояночный тормоз и запуск',()=>{
  const s=sim(p)
  s.engine=false;s.throttle=1
  advance(s,5)
  assert.equal(s.speed,0);assert.equal(s.fuel,p.fuel)
  s.engine=true;s.parking=true;advance(s,5)
  assert.equal(s.speed,0);assert.ok(s.rpm>.95)
  s.parking=false;advance(s,4);assert.ok(s.speed>3)
 })
 test(p.title+' · работа закрылков и инерция крена',()=>{
  const s=sim(p);s.final()
  s.flaps=0;s.stickX=1;s.step(1/60)
  assert.ok(s.flapPos<2&&s.flapPos>1.9)
  assert.ok(s.rollRate>0&&s.rollRate<p.roll*.2)
  advance(s,1);assert.ok(s.bank>11)
 })
}
test('На мокрой полосе пробег при торможении длиннее',()=>{
 function stop(wx){
  const s=sim(planes[0],wx)
  s.brake=true;s.speed=50
  let m=0
  while(s.speed>0&&!s.end){s.step(1/60);m+=s.gs/60}
  return m
 }
 assert.ok(stop(2)>stop(0))
})
test('Нельзя сесть до полной фиксации шасси',()=>{
 const s=sim(planes[0]);s.final()
 s.pos={...s.to};s.alt=.02;s.gearPos=.45;s.gear=true
 advance(s,.5)
 assert.match(s.end.reason,/Шасси/)
})
test('Нагрузка и срыв при большом угле атаки',()=>{
 const s=sim(planes[0]);s.final();s.pitch=19;s.step(1/60)
 assert.ok(s.stalled&&s.load<1.6)
})
