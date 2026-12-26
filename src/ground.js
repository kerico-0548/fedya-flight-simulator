import {angle,clamp,dir,local,move,rad} from './data.js'

// All airport geometry, traffic and taxi guidance use the same local metres.
// -z points down the active runway. The apron is on the +x side.
export function layout(a){
 const n=Math.max(2,Math.floor(a.len/165))
 const gate=Math.min(n-1,Math.floor((n-1)/2+a.len*.20/95))
 const z=(gate-(n-1)/2)*95,entry=a.len/2-62.5
 const r=clamp((entry-z)*.44,6,24)
 const points=[]
 let total=0
 function line(x,z){
  const prev=points.at(-1)
  if(prev)total+=Math.hypot(x-prev.x,z-prev.z)
  points.push({x,z,d:total})
 }
 function arc(cx,cz,start,turn){
  for(let i=1;i<=16;i++){
   const h=(start+turn*i/16)*rad
   line(cx+r*Math.cos(h),cz+r*Math.sin(h))
  }
 }
 line(195,z);line(110+r,z)
 arc(110+r,z+r,-90,-90)
 line(110,entry-r)
 arc(110-r,entry-r,0,90)
 const stop=clamp(a.width*.5+43,66,82)
 line(stop,entry)
 const hold=total
 line(r,entry)
 arc(r,entry-r,90,90)
 line(0,entry-r-20)
 function at(d){
  d=clamp(d,0,total)
  let i=1
  while(i<points.length-1&&points[i].d<d)i++
  const p=points[i-1],q=points[i],f=(d-p.d)/(q.d-p.d||1)
  return {x:p.x+(q.x-p.x)*f,z:p.z+(q.z-p.z)*f,hdg:Math.atan2(q.x-p.x,p.z-q.z)/rad}
 }
 function nearest(x,z){
  let dist=Infinity,d=0
  for(let i=1;i<points.length;i++){
   const p=points[i-1],q=points[i],dx=q.x-p.x,dz=q.z-p.z
   const f=clamp(((x-p.x)*dx+(z-p.z)*dz)/(dx*dx+dz*dz||1),0,1)
   const gap=(x-p.x-dx*f)**2+(z-p.z-dz*f)**2
   if(gap<dist){dist=gap;d=p.d+(q.d-p.d)*f}
  }
  return {d,dist:Math.sqrt(dist)}
 }
 return {gate,z,entry,r,stop,hold,points,total,at,nearest}
}

export const toGeo=(a,x,z)=>move(a,a.axis+Math.atan2(x,-z)/rad,Math.hypot(x,z))

// One runway slot at a time. Arrivals flare, brake, then take the far exit.
// Smaller airfields get a light propeller aircraft with a shorter roll.
export class Traffic{
 constructor(a){
  this.a=a
  this.light=a.len<1500||a.width<28
  this.speed=this.light?30:70
  this.roll=Math.min(a.len*.61,this.light?325:1280)
  this.depart=true
  // The first departing aircraft passes the stand a few seconds after spawn.
  const across=Math.max(0,a.len*.5-Math.min(65,a.len*.1)-layout(a).z)
  this.timer=Math.max(0,2*Math.sqrt(this.roll*Math.min(across,this.roll))/this.speed-4)
  this.number=218
  this.update(0,false)
 }
 get busy(){return !!this.pose&&(!this.depart||this.pose.y<75)&&this.pose.x<58}
 update(dt,reserved){
  if(!this.pose&&reserved){this.timer=0;return}
  const a=this.a,L=a.len,v=this.speed,threshold=L/2,run=2*this.roll/v
  const t=this.timer+=dt
  let x=0,y=0,z,pitch=0,hdg=0,phase,finished=false
  const start=Math.min(65,L*.1)
  if(this.depart){
   if(t<run){
    phase='Разбег';z=threshold-start-this.roll*(t/run)**2
    pitch=clamp((t-run+2)*4,0,8)
   }else{
    phase='Набор';const d=(t-run)*v
    y=d*.14;z=threshold-start-this.roll-d;pitch=9
    finished=d>v*42
   }
  }else{
   const approach=32,td=Math.min(L*.15,265),end=-threshold+62.5
   const ground=threshold-td-end-16,slow=this.light?5:9
   const braking=2*ground/(v+slow),u=t-approach
   if(u<0){
    phase='Заход';const d=-u*v
    z=threshold-td+d;y=d<110?d*d*.0524/220:(d-55)*.0524
    pitch=2+clamp(1-d/110,0,1)*4
   }else if(u<braking){
    phase='Пробег';z=threshold-td-v*u+(v-slow)*u*u/(2*braking)
    pitch=clamp(6-u*3,0,6)
   }else{
    phase='Освобождает ВПП'
    const d=(u-braking)*slow,h=Math.min(d/16,Math.PI/2)
    x=16*(1-Math.cos(h))+Math.max(0,d-8*Math.PI)
    z=end+16*(1-Math.sin(h));hdg=h/rad
    if(x>94){
     const turn=Math.min((x-94)/16,Math.PI/2)
     z+=16*(1-Math.cos(turn))+Math.max(0,x-94-8*Math.PI)
     x=94+16*Math.sin(turn);hdg+=turn/rad
    }
    finished=z>Math.min(-L*.18,end+360)
   }
  }
  if(finished){this.pose=null;this.timer=0;this.depart=!this.depart;this.number+=17;return}
  this.pose={x,y,z,hdg,pitch,phase,number:this.number}
 }
}

export class GroundControl{
 constructor(s,parked){
  this.s=s
  this.path=layout(s.from)
  this.out=new Traffic(s.from);this.inbound=new Traffic(s.to)
  this.log=[];this.waiting=false;this.landing=false
  this.taxi=parked&&!s.tookOff
  this.released=this.cleared=!this.taxi
  this.d=0;this.offset=0
  if(this.taxi)this.stand()
  else if(s.tookOff)this.arrival()
  else this.say('Взлёт с ВПП '+s.from.rwy+' разрешён.')
  if(!this.taxi)this.out.pose=null
 }
 stand(){
  const s=this.s,p=this.path
  s.pos=toGeo(s.from,195,p.z)
  s.hdg=s.track=(s.from.axis+270)%360
  s.parking=true;s.throttle=s.rpm=s.gs=s.speed=s.ias=0
  s.auto=s.brake=this.released=this.waiting=this.cleared=false
  this.d=this.offset=0
  s.nav()
  this.say('Стоянка '+(p.gate+1)+'. Для выезда запросите руление по дорожке A.')
 }
 arrival(){
  this.taxi=this.waiting=false;this.cleared=true
  this.inbound.pose=this.out.pose=null
  this.landing=false
  this.say('ВПП '+this.s.to.rwy+'. Доложите о готовности к посадке.')
 }
 get field(){return this.s.tookOff?this.s.to:this.s.from}
 get channel(){return !this.s.tookOff&&this.taxi&&!this.cleared&&this.path.hold-this.d>45?'Руление':this.s.tookOff&&this.s.dist>35000?'Подход':'Вышка'}
 say(message,pilot=false){
  this.log.push({message,source:pilot?'Федя 4356':this.field.code+' · '+this.channel,time:Math.floor(this.s.time),pilot})
  if(this.log.length>30)this.log.shift()
 }
 get request(){
  const s=this.s
  if(s.landed)return 'Доложить о посадке'
  if(s.tookOff)return this.landing?'Подтвердить посадку':'Запросить посадку'
  if(!this.released)return 'Запросить руление'
  if(this.taxi&&!this.cleared)return this.waiting?'Уточнить очередь':'Запросить взлёт'
  return 'Подтвердить взлёт'
 }
 contact(){
  const s=this.s
  this.say(this.request,true)
  if(s.landed)return this.say('Посадка принята. Тормозите до полной остановки.')
  if(s.tookOff){
   if(s.dist>35000)return this.say('Доложите за 35 км. Курс '+dir(s.course)+'.')
   if(this.inbound.busy)return this.say('Полоса занята. Продолжайте заход, повторите запрос.')
   this.landing=true
   return this.say('ВПП '+s.to.rwy+', посадка разрешена. Курс '+dir(s.to.axis)+'.')
  }
  if(!this.released){
   this.released=true;s.parking=false;s.throttle=0
   return this.say('Рулите по A до A1. У красной линии остановитесь. Тяга 20–25%.')
  }
  if(!this.cleared){
   if(this.path.hold-this.d>45)return this.say('Сначала к A1 по жёлтой линии. Осталось '+Math.round(this.path.hold-this.d)+' м.')
   if(this.out.busy){
    this.waiting=true
    return this.say('Ожидайте у A1. ВПП занята рейсом '+this.out.pose.number+'. Вызову после освобождения.')
   }
  }
  this.clear()
 }
 clear(){
  this.waiting=false;this.cleared=true
  this.say('ВПП '+this.s.from.rwy+', взлёт разрешён. Курс '+dir(this.s.from.axis)+'.')
 }
 weather(){
  const s=this.s
  this.say('Запрашиваю условия на полосе.',true)
  this.say('ВПП '+this.field.rwy+' · '+this.field.len+' м. '+(s.wind?'Ветер с '+dir(s.windBearing+180)+', '+Math.round(s.wind*1.944)+' уз.':'Штиль.')+(s.weather===2?' Покрытие мокрое.':''))
 }
 report(){
  const t=this.s.tookOff?this.inbound:this.out
  this.say('Что на полосе?',true)
  this.say(t.pose?'Рейс '+t.pose.number+' · '+t.pose.phase+'. '+(t.busy?'Полоса занята.':'Полоса свободна.'):'Полоса свободна.')
 }
 get hint(){
  const s=this.s,p=this.path
  if(!this.released)return 'Связь → Запросить руление'
  if(!s.engine)return 'Запустите двигатель · Системы'
  if(s.parking)return 'Отпустите тормоз PARK в системах'
  if(this.offset>13)return 'Вернитесь на линию · АП или Связь'
  if(!this.cleared&&p.hold-this.d<45)return this.waiting?'ВПП занята · Ожидайте у A1':'У A1 · Связь → Запросить взлёт'
  const turn=angle(p.at(this.d+32).hdg-s.hdg+s.from.axis)
  const guide=Math.abs(turn)<12?'Прямо':turn>0?'Вправо →':'← Влево'
  return (s.auto?'АП · ':s.speed<.6?'Тяга 25% · ':'')+guide+' · '+(this.cleared?'ВПП '+s.from.rwy:'A1 через '+Math.round(p.hold-this.d)+' м')
 }
 update(dt){
  const s=this.s
  this.out.update(dt,this.waiting||this.cleared&&(!s.tookOff||s.agl<150&&s.dist>5000))
  this.inbound.update(dt,s.tookOff&&(this.landing||s.dist<22000))
  if(this.waiting&&!this.out.busy)this.clear()
  if(!s.ground&&s.dist<16000&&!this.landing&&!this.inbound.busy&&(s.auto||s.remaining<2500&&s.remaining>0&&Math.abs(s.rel.x)<500))this.contact()
  if(!this.taxi)return
  const p=this.path,a=s.from
  s.flapPos+=clamp(s.flaps-s.flapPos,-dt*.32,dt*.32)
  s.spoilerPos+=clamp(+s.spoilers-s.spoilerPos,-dt,dt)
  if(s.auto&&!this.released)this.contact()
  if(s.auto&&!this.cleared&&!this.waiting&&p.hold-this.d<44)this.contact()
  const {x,z}=local(a,s.pos,a.axis)
  const goal=p.at(this.d+clamp(9+s.speed*.74,9,17))
  const error=angle(a.axis+Math.atan2(goal.x-x,z-goal.z)/rad-s.hdg)
  const limit=this.cleared?Infinity:Math.max(0,p.hold-this.d)
  let turn=clamp(s.stickX+s.rudder,-1,1)
  const response=Math.min(21,3.8*s.speed)
  if(s.auto){
   const next=angle(p.at(this.d+42).hdg-s.hdg+a.axis)
   const target=Math.min(Math.abs(next)>9||Math.abs(error)>8||this.cleared?4.6:9,Math.sqrt(limit*2.7))
   s.throttle=clamp(.06+target*.022+(target-s.speed)*.12,0,.62)
   s.brake=s.speed>target+.55||limit<.2
   turn=clamp(error*.115,-1,1)
  }
  s.rpm+=((s.engine?s.throttle:0)-s.rpm)*dt*1.6
  s.flow=s.engine?s.p.burn*(.15+1.53*s.rpm):0
  s.fuel=Math.max(0,s.fuel-s.flow*dt/3600)
  if(!s.fuel)s.engine=false
  const braking=s.brake||s.parking||!this.released||s.speed*s.speed>limit*4
  const accel=braking?-3.8:Math.min(4,s.p.thrust)*s.rpm-.16-.078*s.speed
  s.speed=clamp(s.speed+accel*dt,0,Math.min(12,limit/dt))
  if(!this.released||limit<.15){s.throttle=0;s.speed=0}
  s.hdg=(360+s.hdg+turn*response*dt)%360
  s.gs=s.speed;s.ias=s.speed*1.94384;s.track=s.hdg
  s.pos=move(s.pos,s.track,s.speed*dt)
  s.nav()
  const loc=local(a,s.pos,a.axis),near=p.nearest(loc.x,loc.z)
  this.d=near.d;this.offset=near.dist
  if(near.dist>29||!this.cleared&&loc.x<p.stop-1){
   // A grass excursion leaves the player at the last safe line, facing forward.
   const safe=p.at(Math.min(this.d,this.cleared?p.total:p.hold))
   s.pos=toGeo(a,safe.x,safe.z);s.hdg=s.track=(360+a.axis+safe.hdg)%360
   s.throttle=s.speed=s.gs=s.ias=s.rpm=0
   this.offset=0
   this.say('Вне дорожки. Вернули борт на разметку.')
   s.nav()
  }
  if(this.cleared&&near.d>=p.total-18&&Math.abs(loc.x)<Math.min(8,a.width*.34)&&Math.abs(angle(s.hdg-a.axis))<16){
   this.taxi=false
   s.pos=toGeo(a,0,loc.z);s.hdg=s.track=a.axis;s.brake=s.parking=false
   if(!s.auto||s.difficulty===2)s.throttle=s.speed=s.gs=s.ias=s.rpm=0
   s.nav()
  }
 }
}
