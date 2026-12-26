import {angle,bearing,clamp,distance,dir,km,local,move,rad} from './data.js'
const kt=.514444, g=9.81
// Relative density of the troposphere. IAS/TAS is the square root of this ratio.
export function density(m){
 const h=clamp(m,-450,11000)
 return (1-h*.0000225577)**4.25588*Math.exp(-Math.max(0,m-h)/6341)
}
const blend=(a,b,k)=>a+(b-a)*clamp(k,0,1)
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
  Object.assign(this,{fuel:this.p.fuel,flow:0,engine:true,spoilers:false,spoilerPos:0,load:1,slip:0,
   gearPos:1,flapPos:1,rollRate:0,pitchRate:0,alpha:0,gs:0,track:a.axis,parking:false,lights:true,navLights:true,
   panelLight:1,fd:true,hold:{hdg:null,alt:null,ias:null},commandPitch:0,commandBank:0})
  this.nav()
 }
 final(){
  const b=this.to
  const d=this.p.gear?5200:2650, v=this.p.ref*kt
  const tas=v/Math.sqrt(density(b.elev+d*.0524+13))
  const crab=Math.asin(-this.wind/tas)/rad
  Object.assign(this,{pos:move(b,b.axis+180,d+b.len/2),alt:b.elev+d*.0524+13,speed:tas,ias:this.p.ref,hdg:(b.axis+crab+360)%360,pitch:2,bank:0,gamma:-3,vs:-v*.0524,rpm:.22,throttle:.22,flaps:2,gear:true,brake:false,ground:false,tookOff:true,landed:false,stalled:false,stickX:0,stickY:0,rudder:0,end:null,stage:'final'})
  Object.assign(this,{hold:{hdg:null,alt:null,ias:null},engine:true,parking:false,spoilers:false,spoilerPos:0,
   gearPos:1,flapPos:2,rollRate:0,pitchRate:0,load:1,slip:0,gs:tas,track:b.axis,trim:-3,agl:d*.0524+13})
  this.pitch=this.levelAlpha(0)-3
  this.rpm=this.throttle=clamp((this.drag()-g*Math.sin(3*rad))/this.thrust(),0,1)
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
  if(!this.engine)return this.fuel>0?'Двигатель выключен · ENG':'Топливо израсходовано'
  if(this.parking)return 'Снимите стояночный тормоз · PARK'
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
   this.throttle=this.landed||this.parking?0:1; this.brake=this.landed
   return {roll:0,att:this.ias>=p.vr&&!this.landed?12:0}
  }
  const short=!p.gear, reach=short?3200:10500
  const fix=move(b,b.axis+180,reach+b.len/2)
  const d=distance(this.pos,fix)
  if(this.stage==='start'&&this.agl>55)this.stage='cruise'
  const selected=Object.values(this.hold).some(v=>v!==null)
  if(!selected&&this.stage==='cruise'&&((d<reach*.36&&Math.abs(angle(this.hdg-b.axis))<69)||(this.remaining>0&&this.remaining<reach*1.6&&Math.abs(this.rel.x)<reach*.18&&Math.abs(angle(this.hdg-b.axis))<25)))this.stage='final'
  const final=this.stage==='final'&&!selected
  let goal=this.stage==='start'?this.from.axis:bearing(this.pos,fix)
  const a=this.alt-b.elev
  const aim=Math.max(this.from.elev,b.elev)+Math.min(short?1600:8900,distance(this.from,b)*.064+400)
  let targetAlt=Math.min(aim,b.elev+reach*.052+d*.053)
  targetAlt=Math.max(targetAlt,Math.min(this.terrain(move(this.pos,this.hdg,this.speed*12))+400,aim+2700))
  let targetSpeed=Math.min(p.cruise/1.852*Math.sqrt(density(this.alt)),short?117:310)
  if(d<reach*3)targetSpeed=Math.min(targetSpeed,p.ref*1.16+d/reach*(short?8:35))
  if(selected&&this.stage!=='start'){
   if(this.hold.hdg!==null)goal=this.hold.hdg
   if(this.hold.alt!==null)targetAlt=this.hold.alt/3.28084
   if(this.hold.ias!==null)targetSpeed=this.hold.ias
  }
  let climb=clamp((targetAlt-this.alt)*.085, -this.speed*.096,Math.min(short?4.7:19,this.speed*.136))
  if(final){
   goal=b.axis-clamp(Math.atan2(this.rel.x,this.speed*6)/rad,-28,28)
   targetSpeed=p.ref
   climb=clamp((this.glide-this.alt)*.19-this.speed*.052,-this.speed*.125,this.speed*.09)
   if(a<16)climb=-clamp(.42+a*.14,.55,2.85)
  }
  const crab=Math.asin(clamp(-this.wind*Math.sin((this.windBearing-goal)*rad)/Math.max(this.speed,1),-.4,.4))/rad
  let roll=clamp(angle(goal+(this.hold.hdg===null?crab:0)-this.hdg)*(final?1.8:1.55),-28,28)
  if(final&&a<12)roll*=clamp(a/12,0,1)
  if(!selected){
   this.gear=!p.gear||final||this.stage==='start'||d<reach
   this.flaps=final?2:this.ias<p.vr*1.18||d<reach?1:0
  }else if(this.agl>300&&this.ias>p.vr*1.24&&this.vs>0){
   this.gear=!p.gear;this.flaps=0
  }
  if(this.ias<p.vr*1.05)climb=Math.min(climb,(this.ias-p.vr)*.65+3)
  const power=(this.drag()+climb*g/Math.max(1,this.speed))/this.thrust()
  this.throttle=final&&a<1.6?0:clamp(power+(targetSpeed-this.ias)*.035,0,1)
  const gamma=Math.asin(clamp(climb/Math.max(1,this.speed),-.24,.24))/rad
  return {roll,att:gamma+this.levelAlpha(roll)+clamp((gamma-this.gamma)*.49,-4,4)}
 }
 levelAlpha(bank){
  const ratio=this.p.stall/Math.max(1,this.ias)
  return clamp((ratio**2/Math.max(.45,Math.cos(bank*rad))-.24-this.flapPos*.086)/.076,-2.5,10)
 }
 thrust(){
  return this.p.thrust*density(this.alt)**(this.p.gear?.42:.85)
 }
 drag(){
  const p=this.p,u2=(this.ias/p.stall)**2
  // Parasite drag rises with dynamic pressure. Induced drag falls in ground effect.
  const groundEffect=.53+.47*clamp(this.agl/p.span*1.9,0,1)
  const induced=.24*clamp(this.load,.1,2.4)**2/Math.max(.56,u2)*groundEffect
  const config=this.flapPos*(.154+u2*.1)+(p.gear?this.gearPos*.25:0)
  return (.125+u2*(p.gear?.174:.22)+induced+config+this.spoilerPos*(.44+.5*u2)+Math.abs(this.slip)*.01)
   *(this.ground?.65*Math.min(1,u2*1.2):1)
 }
 fail(reason){this.end={ok:false,reason}}
 step(dt){
  if(this.end)return
  this.time+=dt
  const p=this.p
  if(!this.engine||this.fuel===0)this.auto=false
  if(!this.ground&&this.stage==='start'&&this.agl>55)this.stage='cruise'
  const ap=this.auto?this.pilot():null
  this.flapPos=approach(this.flapPos,this.flaps,this.p.gear?.27:.45,dt)
  this.gearPos=approach(this.gearPos,+this.gear,.18,dt)
  this.spoilerPos=approach(this.spoilerPos,+this.spoilers,.95,dt)
  const gust=this.weather>1?Math.sin(this.time*.91)*.48+Math.sin(this.time*2.39)*.26:0
  const roll=ap?ap.roll:this.stickX*58+gust*2
  this.commandBank=ap?.roll??clamp(angle((this.stage==='start'&&this.agl<65?this.from.axis:this.stage==='final'?this.to.axis:this.course)-this.hdg),-25,25)
  this.commandPitch=ap?.att??(this.ground?this.ias>p.vr?12:0:this.levelAlpha(this.bank)+(this.stage==='final'?clamp((this.glide-this.alt)*.12-3,-8,6):this.agl<300?7:0))
  const onGround=this.ground
  const att=ap?ap.att:onGround?(this.ias>=p.vr*.91?clamp(this.stickY*18,0,13):0):this.levelAlpha(this.bank)+this.stickY*19+this.trim+gust
  if(!this.fuel)this.engine=false
  this.rpm=blend(this.rpm,this.engine?this.throttle:0,dt*(p.gear?.93:2.5))
  this.flow=this.engine?p.burn*(.15+1.53*this.rpm)*density(this.alt)**.22:0
  this.fuel=Math.max(0,this.fuel-this.flow*dt/3600)
  const u=this.ias/p.stall,authority=clamp(u*1.2,.22,1)
  this.rollRate=blend(this.rollRate,clamp(((onGround?0:roll)-this.bank)*2.68,-p.roll,p.roll)*authority,dt*(p.gear?4.2:7))
  const recovery=this.stalled?Math.min(att,this.gamma+7):att
  this.pitchRate=blend(this.pitchRate,clamp((recovery-this.pitch)*3.6,-p.slope,p.slope)*authority,dt*(p.gear?6:9))
  this.bank=clamp(this.bank+dt*this.rollRate,-68,68)
  this.pitch=clamp(this.pitch+dt*this.pitchRate,-61,32)
  this.slip=blend(this.slip,(ap?0:this.rudder*6)-this.rollRate*.057,dt*2.7)
  const friction=onGround?(this.brake||this.parking?(this.weather===2?3.9:4.7):.2):0
  this.speed=Math.max(0,this.speed+(this.rpm*this.thrust()-this.drag()-g*Math.sin(this.gamma*rad)-friction)*dt)
  if(this.parking&&onGround&&this.speed<.25)this.speed=0
  this.ias=this.speed/kt*Math.sqrt(density(this.alt))
  this.alpha=this.pitch-this.gamma+gust*.35
  const critical=15.4-this.flapPos*.65
  this.stalled=!onGround&&(this.alpha>critical-(this.stalled?2:0)||u<.82)
  const liftCoefficient=clamp(.24+this.flapPos*.086+this.alpha*.076,-.8,1.24+this.flapPos*.043)
  let lift=(this.ias/p.stall)**2*liftCoefficient*(1-this.spoilerPos*.32)
  if(this.stalled)lift*=clamp(.67-(this.alpha-critical)*.025,.3,.76)
  this.load=onGround?1:clamp(lift,-.5,2.65)
  if(onGround&&lift>1&&this.pitch>3&&this.ias>p.vr*.93&&!this.landed){
    this.ground=false;this.tookOff=true;this.load=lift
  }
  let drift=this.wind+gust*1.7
  if(this.ground){
   this.hdg+=(this.auto?0:clamp(this.rudder+this.stickX*.6,-1,1))*Math.min(22,this.speed*1.2,230/Math.max(this.speed,1))*dt
   this.vs=0;this.gamma=0;drift=0
  }else{
   const acc=g*(this.load*Math.cos(this.bank*rad)-Math.cos(this.gamma*rad))
   this.gamma=clamp(this.gamma+clamp(acc,-15,21)/Math.max(this.speed,12)*dt/rad,-67,36)
   this.vs=this.speed*Math.sin(this.gamma*rad)
   this.alt+=this.vs*dt
   this.hdg+=(g*this.load*Math.sin(this.bank*rad)/Math.max(this.speed,12)/rad+(ap?0:this.rudder*4))*dt
  }
  this.hdg=(360+this.hdg)%360
  const speed=this.speed*Math.cos(this.gamma*rad)
  const dx=speed*Math.sin((this.hdg-this.slip)*rad)+drift*Math.sin(this.windBearing*rad)
  const dy=speed*Math.cos((this.hdg-this.slip)*rad)+drift*Math.cos(this.windBearing*rad)
  this.gs=Math.hypot(dx,dy)
  this.track=this.gs>.5?(Math.atan2(dx,dy)/rad+360)%360:this.hdg
  this.pos=move(this.pos,this.track,this.gs*dt)
  this.nav()
  if(!this.ground&&this.alt<this.terrain(this.pos)-1&&this.vs>0)return this.fail('Столкновение с рельефом')
  if(this.alt<=this.terrain(this.pos)+.001&&!this.ground&&this.vs<=0){
   if(Math.abs(this.rel.x)>this.to.width/2||Math.abs(this.rel.z)>this.to.len/2)return this.fail('Касание вне полосы назначения')
   if(!this.gear||this.gearPos<.99)return this.fail('Шасси не выпущены')
   if(Math.abs(angle(this.hdg-this.to.axis))>20&&Math.abs(angle(this.hdg-this.to.axis+180))>20)return this.fail('Самолёт не выровнен вдоль полосы')
   if(this.vs< -5||Math.abs(this.bank)>10||this.pitch< -5)return this.fail('Жёсткая посадка · '+this.vs.toFixed(1)+' м/с')
   this.touch=Math.abs(this.vs)
   if(p.gear&&ap)this.spoilers=true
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



