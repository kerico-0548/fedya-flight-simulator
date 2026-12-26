import {test} from 'node:test'
import assert from 'node:assert/strict'
import {planes,jobs} from '../src/data.js'
import {loadPilot,redeem,owns,available,payment,reward,currentJob,trade} from '../src/career.js'
import {Flight,touchdown} from '../src/physics.js'

test('Промокод начисляется один раз и сохраняется после покупки',()=>{
 const original=loadPilot({cash:1250,xp:70,done:[0]})
 assert.ok(redeem(original,'fake').error)
 const {profile}=redeem(original,' fedya5m ')
 assert.equal(profile.cash,5001250)
 const saved=loadPilot(trade(profile,3))
 assert.equal(saved.cash,4981250)
 assert.equal(saved.xp,70)
 assert.deepEqual(saved.done,[0])
 assert.ok(redeem(saved,'FEDYA5M').error)
})
const landing=(i,more={})=>({p:planes[jobs[i][2]],end:{ok:true},departed:true,touch:.7,impact:{offset:0},flown:15000,from:{code:'A'},to:{code:'B'},...more})
test('Каждое задание открывает ровно одно новое. Денег хватает на все пять покупок без повторов',()=>{
 let pilot=loadPilot()
 assert.equal(planes.length,8)
 assert.equal(jobs.length,24)
 assert.deepEqual(planes.map((_,i)=>owns(pilot,i)),[true,true,true,false,false,false,false,false])
 for(const [i,j] of jobs.entries()){
  const p=j[2]
  assert.equal(currentJob(pilot),i)
  assert.deepEqual(jobs.map((_,k)=>available(pilot,k)),jobs.map((_,k)=>k<=i))
  if(i)assert.ok(j[9]>jobs[i-1][9])
  if(i===6)assert.equal(pilot.cash,20000)
  if(!owns(pilot,p)){
   assert.equal(reward(pilot,landing(i),i,true),null)
   pilot=trade(pilot,p)
   assert.ok(pilot,'Нельзя купить борт для '+j[0])
  }
  const payout=reward(pilot,landing(i),i,true)
  assert.equal(payout.earned,j[9])
  assert.equal(payout.profile.cash,pilot.cash+j[9])
  pilot=loadPilot(JSON.parse(JSON.stringify(payout.profile)))
 }
 assert.equal(currentJob(pilot),-1)
 assert.equal(pilot.owned.length,5)
})
test('Продажа, повторная покупка и защита от списания дважды',()=>{
 const old=loadPilot({done:[0,1,2,3,4,5],flights:6,xp:1420})
 assert.equal(old.cash,20000)
 assert.equal(trade(old,0,true),null)
 assert.equal(trade(old,4),null)
 assert.equal(trade(old,3,true),null)
 const p=trade(old,3)
 assert.equal(p.cash,0)
 assert.equal(trade(p,3),null)
 const sold=trade(loadPilot(p),3,true)
 assert.equal(sold.cash,16000)
 assert.ok(!owns(sold,3))
 assert.equal(trade(sold,3,true),null)
 assert.equal(trade(sold,3),null)
 assert.ok(owns(trade({...sold,cash:20000},3),3))
 assert.equal(sold.xp,1420)
})
test('Повторы, закрытые задания, пересадки и сохранения до 1.2',()=>{
 const p=loadPilot({done:[1,1,5],flights:3})
 assert.equal(currentJob(p),0)
 assert.equal(p.cash,8250)
 assert.equal(reward(p,landing(2),2,true),null)
 assert.equal(reward(p,landing(0,{end:{ok:false}}),0,true),null)
 const r=reward(p,landing(0),0,true)
 assert.equal(currentJob(r.profile),2)
 assert.equal(payment(r.profile,0),900)
 assert.equal(reward(r.profile,landing(0),0,true).earned,900)
 const a=loadPilot({done:[0,1,2,3]})
 const stop=reward(a,landing(4),4,false)
 assert.equal(stop.earned,0)
 assert.equal(currentJob(stop.profile),4)
 assert.equal(reward(a,landing(4,{skipped:true}),4,true),null)
 assert.equal(reward(a,landing(4,{touch:4}),4,true),null)
 assert.equal(reward(a,landing(4,{departed:false}),4,true),null)
})
test('Свободные полёты оплачиваются, но не открывают задания',()=>{
 const p=loadPilot()
 const r=reward(p,landing(0,{difficulty:2}),null,true)
 assert.ok(r.earned>reward(p,landing(0,{difficulty:0}),null,true).earned)
 assert.equal(currentJob(r.profile),0)
})
const a={lat:50,lon:42,hdg:90,elev:0,width:46,len:3800},b={...a,lon:45}
function final(level,overrides={}){
 const f=new Flight(planes[0],a,b,0,()=>0,level)
 f.final()
 return Object.assign(f,{rel:{x:0,z:1600},pitch:3,vs:-1.3},overrides)
}
test('Три уровня сложности реально меняют допуски',()=>{
 assert.equal(touchdown(final(0,{vs:-4.6})), '')
 assert.match(touchdown(final(1,{vs:-4.6})),/Жёсткая/)
 assert.equal(touchdown(final(1,{vs:-2.7})), '')
 assert.match(touchdown(final(2,{vs:-2.7})),/Жёсткая/)
 assert.match(touchdown(final(2,{ias:172})),/Скорость/)
 assert.match(touchdown(final(2,{bank:6})),/крен/)
 assert.match(touchdown(final(2,{rel:{x:16,z:1600}})),/оси/)
 assert.match(touchdown(final(2,{rel:{x:0,z:400}})),/Перелёт/)
 assert.equal(touchdown(final(2)), '')
})
test('Эксперт отключает автопилот на земле и ниже 120 м на заходе',()=>{
 const f=new Flight(planes[0],a,b,0,()=>0,2)
 f.auto=true;f.step(1/60);assert.equal(f.auto,false)
 f.final();f.auto=true;f.step(1/60);assert.equal(f.auto,true)
 f.alt=119;f.step(1/60)
 assert.ok(!f.auto&&f.handoff)
})
test('Шасси, неверные закрылки и ранняя ротация',()=>{
 assert.match(touchdown(final(0,{gear:false})),/Шасси/)
 assert.match(touchdown(final(2,{flapPos:1})),/закрылки/)
 const f=new Flight(planes[3],a,b,0,()=>0,2)
 f.stickY=1;f.throttle=1
 for(let k=0;k<2600&&!f.end;k++)f.step(1/60)
 assert.match(f.end.reason,/Ранний/)
})
