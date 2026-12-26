import {angle,bearing,clamp,distance,dir,km,local,move,rad} from './data.js'
const kt=.514444, g=9.81
const approach=(a,b,k,h)=>a+clamp(b-a,-h*k,h*k)
const align=(a,heading)=>{
 const reverse=Math.abs(angle(heading-a.hdg))>90
 const axis=(a.hdg+(reverse?180:0))%360
 return {...a,axis,rwy:(reverse?a.r:a.l)||String(Math.round(axis/10)||36).padStart(2,'0')}
}
export class Flight{
 constructor(plane,a,b,weather,terrain){
  this.p=plane
  const head=bearing(a,b)
  this.from=align(a,head)
  this.to=align(b,bearing(b,a)+180)
  this.terrain=terrain
  this.weather=weather
  this.wind=[0,3,6,9][weather]*(plane.gear?1:.63)
  this.windBearing=this.to.axis+90
  this.time=0
  this.auto=false
  this.reset()
 }
 reset(){
  const a=this.from
  Object.assign(this,{pos:move(a,a.axis,Math.min(65,a.len*.07)-a.len/2),alt:a.elev,speed:0,ias:0,hdg:a.axis,pitch:0,bank:0,gamma:0,trim:0,vs:0,rpm:0,throttle:0,flaps:1,gear:true,brake:false,ground:true,tookOff:false,landed:false,stalled:false,stickX:0,stickY:0,rudder:0,end:null,auto:false,time:0,stage:'start',touch:0})
  this.nav()
 }
 final(){
  const b=this.to
  const d=this.p.gear?5200:2650, v=this.p.ref*kt
  const crab=Math.asin(-this.wind/v)/rad
  Object.assign(this,{pos:move(b,b.axis+180,d+b.len/2),alt:b.elev+d*.0524+13,speed:v/Math.exp(-(b.elev+d*.0524)/19000),ias:this.p.ref,hdg:(b.axis+crab+360)%360,pitch:2,bank:0,gamma:-3,vs:-v*.0524,rpm:.22,throttle:.22,flaps:2,gear:true,brake:false,ground:false,tookOff:true,landed:false,stalled:false,stickX:0,stickY:0,rudder:0,end:null,stage:'final'})
  this.rpm=this.throttle=clamp((this.drag()-g*Math.sin(3*rad))/this.p.thrust,0,1)
  this.nav()
 }
 nav(){
  this.dist=distance(this.pos,this.to)
  this.course=bearing(this.pos,this.to)
  this.rel=local(this.to,this.pos,this.to.axis)
  this.remaining=this.rel.z-this.to.len/2
  this.agl=Math.max(0,this.alt-this.terrain(this.pos))
  this.glide=this.to.elev+Math.max(this.remaining*.0524+13,0)
 }
 get info(){
  if(this.landed)return 'Тягу на ноль · Зажмите тормоз'
  if(this.ground)return this.brake?'Отпустите тормоз':this.ias>=this.p.vr?'На себя · Нос вверх на 10°':this.throttle<.9?'Тяга 100% · Взлёт с ВПП '+this.from.rwy:'Разгон до '+this.p.vr+' уз'
  if(this.stalled)return 'Сваливание · Нос вниз, тяга 100%'
  if(this.agl<80&&this.vs<-4)return 'Опасное снижение · Поднимите нос'
  if(this.dist<10500&&Math.abs(angle(this.hdg-this.to.axis))<60&&this.remaining>-this.to.len){
   if(!this.gear)return 'Выпустите шасси'
   if(this.flaps<2)return 'Закрылки в положение 2'
   if(this.agl<12)return 'Выравнивание · Уберите тягу'
   let e=Math.round(this.alt-this.glide)
   return 'ВПП '+this.to.rwy+' · '+this.p.ref+' уз · '+(Math.abs(e)<12?'На глиссаде':(e>0?'Выше на ':'Ниже на ')+Math.abs(e)+' м')
  }
  if(this.agl>40&&this.p.gear&&this.gear&&this.vs>0)return 'Уберите шасси'
  if(this.agl>140&&this.flaps&&this.vs>=0)return 'Уберите закрылки'
  return this.to.code+' · '+km(this.dist)+' · Курс '+dir(this.course)
 }
 pilot(){
  const p=this.p,b=this.to
  if(this.ground){
   this.throttle=this.landed?0:1; this.brake=this.landed
   return {roll:0,att:this.ias>=p.vr&&!this.landed?12:0}
  }
  const short=!p.gear, reach=short?3200:10500
  const fix=move(b,b.axis+180,reach+b.len/2)
  const d=distance(this.pos,fix)
  if(this.stage==='start'&&this.agl>55)this.stage='cruise'
  if(this.stage==='cruise'&&((d<reach*.36&&Math.abs(angle(this.hdg-b.axis))<69)||(this.remaining>1100&&this.remaining<reach*1.6&&Math.abs(this.rel.x)<reach*.18&&Math.abs(angle(this.hdg-b.axis))<25)))this.stage='final'
  const final=this.stage==='final'
  let goal=this.stage==='start'?this.from.axis:bearing(this.pos,fix)
  const a=this.alt-b.elev
  const aim=Math.max(this.from.elev,b.elev)+Math.min(short?1600:8900,distance(this.from,b)*.064+400)
  let targetAlt=Math.min(aim,b.elev+reach*.052+d*.053)
  targetAlt=Math.max(targetAlt,Math.min(this.terrain(move(this.pos,this.hdg,this.speed*12))+400,aim+2700))
  let targetSpeed=Math.min(p.cruise/1.852*Math.exp(-this.alt/19000),short?117:310)
  if(d<reach*3)targetSpeed=Math.min(targetSpeed,p.ref*1.16+d/reach*(short?8:35))
  let climb=clamp((targetAlt-this.alt)*.085, -this.speed*.096,Math.min(short?4.7:19,this.speed*.136))
  if(final){
   goal=b.axis-clamp(Math.atan2(this.rel.x,this.speed*6)/rad,-28,28)
   targetSpeed=p.ref
   climb=clamp((this.glide-this.alt)*.19-this.speed*.052,-this.speed*.125,this.speed*.09)
   if(a<16)climb=-clamp(.42+a*.14,.55,2.85)
  }
  const crab=Math.asin(clamp(-this.wind*Math.sin((this.windBearing-goal)*rad)/Math.max(this.speed,1),-.4,.4))/rad
  let roll=clamp(angle(goal+crab-this.hdg)*(final?1.8:1.55),-28,28)
  if(final&&a<12)roll*=clamp(a/12,0,1)
  this.gear=!p.gear||final||this.stage==='start'||d<reach
  this.flaps=final?2:this.ias<p.vr*1.18||d<reach?1:0
  if(this.ias<p.vr*1.05)climb=Math.min(climb,(this.ias-p.vr)*.65+3)
  const power=(this.drag()+climb*g/Math.max(1,this.speed))/p.thrust
  this.throttle=final&&a<1.6?0:clamp(power+(targetSpeed-this.ias)*.035,0,1)
  const gamma=Math.asin(clamp(climb/Math.max(1,this.speed),-.24,.24))/rad
  return {roll,att:gamma+this.levelAlpha(roll)+clamp((gamma-this.gamma)*.49,-4,4)}
 }
 levelAlpha(bank){
  const ratio=this.p.stall/Math.max(1,this.ias)
  return clamp((ratio**2/Math.max(.45,Math.cos(bank*rad))-.24-this.flaps*.086)/.076,-2.5,10)
 }
 drag(){
  const p=this.p,u=this.ias/p.stall
  return (.125+u*u*(p.gear?.174:.22)+.24/Math.max(.56,u*u)+this.flaps*(.154+u*u*.1)+(p.gear&&this.gear?.25:0))*(this.ground?.65:1)
 }
 fail(reason){this.end={ok:false,reason}}
 step(dt){
  if(this.end)return
  this.time+=dt
  const p=this.p
  const ap=this.auto?this.pilot():null
  const gust=this.weather>1?Math.sin(this.time*.91)*.48+Math.sin(this.time*2.39)*.26:0
  const roll=ap?ap.roll:this.stickX*58+gust*2
  const onGround=this.ground
  const att=ap?ap.att:onGround?(this.ias>=p.vr*.91?clamp(this.stickY*18,0,13):0):this.levelAlpha(this.bank)+this.stickY*19+this.trim+gust
  this.rpm+=(this.throttle-this.rpm)*Math.min(1,dt*(p.gear?.95:2.5))
  this.bank=approach(this.bank,onGround?0:roll,Math.min(p.roll,Math.abs(roll-this.bank)*2.8+1),dt)
  this.pitch=approach(this.pitch,att,Math.min(p.slope,Math.abs(att-this.pitch)*3.9+.3),dt)
  const friction=onGround?(this.brake?4.4:.22):0
  this.speed=Math.max(0,this.speed+(this.rpm*p.thrust-this.drag()-g*Math.sin(this.gamma*rad)-friction)*dt)
  this.ias=this.speed/kt*Math.exp(-this.alt/19000)
  const alpha=this.pitch-this.gamma,u=this.ias/p.stall
  this.stalled=!onGround&&(u<.88||alpha>16.5)
  let lift=u*u*clamp(.24+this.flaps*.086+alpha*.076,-.8,1.26)
  if(this.stalled)lift*=.49
  if(onGround&&lift>1&&this.pitch>3&&this.ias>p.vr*.93&&!this.landed){
    this.ground=false;this.tookOff=true
  }
  let drift=this.wind+gust*1.7
  if(this.ground){
   this.hdg+=(this.auto?0:clamp(this.rudder+this.stickX*.6,-1,1))*Math.min(22,this.speed*1.2,230/Math.max(this.speed,1))*dt
   this.vs=0;this.gamma=0;drift=0
  }else{
   const acc=g*(lift*Math.cos(this.bank*rad)-Math.cos(this.gamma*rad))
   this.gamma=clamp(this.gamma+clamp(acc,-15,21)/Math.max(this.speed,12)*dt/rad,-67,36)
   this.vs=this.speed*Math.sin(this.gamma*rad)
   this.alt+=this.vs*dt
   this.hdg+=(g*Math.tan(this.bank*rad)/Math.max(this.speed,12)/rad+(ap?0:this.rudder*4))*dt
  }
  this.hdg=(360+this.hdg)%360
  const speed=this.speed*Math.cos(this.gamma*rad)
  const dx=speed*Math.sin(this.hdg*rad)+drift*Math.sin(this.windBearing*rad)
  const dy=speed*Math.cos(this.hdg*rad)+drift*Math.cos(this.windBearing*rad)
  this.pos=move(this.pos,Math.atan2(dx,dy)/rad,Math.hypot(dx,dy)*dt)
  this.nav()
  if(this.alt<=this.terrain(this.pos)+.001&&!this.ground&&this.vs<=0){
   if(Math.abs(this.rel.x)>this.to.width/2||Math.abs(this.rel.z)>this.to.len/2)return this.fail('Касание вне полосы назначения')
   if(!this.gear)return this.fail('Шасси не выпущены')
   if(Math.abs(angle(this.hdg-this.to.axis))>20&&Math.abs(angle(this.hdg-this.to.axis+180))>20)return this.fail('Самолёт не выровнен вдоль полосы')
   if(this.vs< -5||Math.abs(this.bank)>10||this.pitch< -5)return this.fail('Жёсткая посадка · '+this.vs.toFixed(1)+' м/с')
   this.touch=Math.abs(this.vs)
   this.ground=this.landed=true;this.alt=this.to.elev;this.gamma=this.vs=0
   this.hdg=angle(this.hdg-this.to.axis)>90||angle(this.hdg-this.to.axis)<-90?(this.to.axis+180)%360:this.to.axis
  }
  if(this.ground){
   const rw=this.landed?this.to:this.from
   const c=local(rw,this.pos,rw.axis)
   if(Math.abs(c.x)>rw.width/2+2||Math.abs(c.z)>rw.len/2+8)return this.fail('Выкатывание за пределы полосы')
   if(this.landed&&this.speed<1)this.end={ok:true,reason:'Снижение при касании '+this.touch.toFixed(1)+' м/с'}
  }
  if(this.ias>p.cruise/1.852*1.22)this.fail('Превышена допустимая скорость')
 }
}



