import {angle,clamp,dir,rad} from './data'
const white='#f0f8ff',green='#50ff99',cyan='#51ddff',amber='#ffce61',magenta='#ff62ea',dark='#040a11'
const ft=3.28084
const round=Math.round
function ink(c){
 const line=(x,y,u,v,col=white,l=2)=>{c.strokeStyle=col;c.lineWidth=l;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
 const text=(s,x,y,size=17,col=white,align='center')=>{
  c.font='bold '+size+'px "Consolas",monospace';c.textAlign=align;c.fillStyle=col;c.fillText(s,x,y)
 }
 const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 const circle=(x,y,r,col,a=0,b=360,w=3)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(x,y,r,(a-90)*rad,(b-90)*rad);c.stroke()}
 return {line,text,box,circle}
}
function attitude(c,s,r){
 const {line,text,box}=ink(c)
 c.save();c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.clip()
 c.rotate(-s.bank*rad)
 const step=r/27
 c.translate(0,step*s.pitch)
 const sky=c.createLinearGradient(0,-r*1.6,0,r*.1);sky.addColorStop(0,'#1b4cbe');sky.addColorStop(1,'#50b3eb')
 box(-r,-4*r,2*r,4*r,sky);box(-r,0,2*r,4*r,'#946036')
 line(-r,0,r,0,white,3)
 for(let j=-80;j<=80;j+=5){
  if(!j)continue
  const w=(j%10?.16:.32)*r
  line(-w,-j*step,w,-j*step,white,2)
  if(j%10===0){
   for(let k of [-1,1])text(Math.abs(j),k*(w+19),6-j*step,r*.113)
  }
 }
 c.restore()
 for(let i of [-60,-45,-30,-20,-10,0,10,20,30,45,60]){
  c.save();c.rotate(i*rad);line(0,-r+1,0,-r+(i%30?10:17),white,3);c.restore()
 }
 c.save();c.rotate(-rad*s.bank)
 line(-7,-r+22,0,-r+10,amber,5);line(7,-r+22,0,-r+10,amber,5)
 box(s.slip*2-10,-r+25,20,5,white)
 c.restore()
 for(let k of [-1,1]){
  line(k*r*.23,0,k*r*.78,0,dark,11);line(k*r*.23,0,k*r*.23,r*.13,dark,11)
  line(k*r*.23,0,k*r*.78,0,'#ffec44',6);line(k*r*.23,0,k*r*.23,r*.13,'#ffec44',6)
 }
 box(-5,-5,10,10,'#ffec44')
}
export function primary(c,s,kind){
 const {line,text,box,circle}=ink(c)
 const rose=kind===1,mark=rose?magenta:green
 box(0,0,500,500,dark)
 const armed=s.auto?green:cyan
 text(s.auto?'A/THR':'MAN',57,31,20,armed)
 text(s.auto?s.hold.alt!==null?'ALT SEL':s.ground?'TO':s.stage==='final'?'G/S':Math.abs(s.vs)<.6?'ALT':s.vs>0?'CLB':'DES':'PITCH',192,31,20,armed)
 text(s.auto?s.hold.hdg!==null?'HDG':s.stage==='final'?'LOC':'NAV':'ROLL',308,31,20,armed)
 text(s.auto?'AP 1':s.fd?'FD 1':'MAN',437,31,20,armed)
 for(const x of [115,250,375])line(x,7,x,48,'#577188')
 line(4,49,496,49,'#577188')
 c.save();c.translate(237,242);attitude(c,s,148)
 if(s.fd){
  const y=clamp((s.pitch-s.commandPitch)*5,-80,80)
  const x=clamp(angle(s.commandBank-s.bank)*1.8,-80,80)
  line(-86,y,86,y,mark,4);line(x,-82,x,82,mark,4)
 }
 c.restore()
 const altitude=round(s.alt*ft),ias=round(s.ias)
 for(const isAlt of [false,true]){
  const x=isAlt?390:5,w=isAlt?87:74,delta=isAlt?100:10,step=isAlt?.48:5.7,value=isAlt?altitude:ias
  c.save();box(x,95,w,293,rose?'#162535':'#414f5f')
  c.beginPath();c.rect(x,95,w,293);c.clip()
  for(let i=-5;i<=5;i++){
   const tick=(Math.floor(value/delta)+i)*delta,y=242-(tick-value)*step
   if(!isAlt&&tick<0)continue
   text(tick,isAlt?x+w-4:x+w-18,y+7,20,white,'right')
   line(isAlt?x:x+w,y,isAlt?x+12:x+w-12,y)
   line(isAlt?x:x+w,y+step*delta/2,isAlt?x+6:x+w-6,y+step*delta/2)
  }
  if(!isAlt){
   const y=242+(ias-s.p.stall)*step
   box(x+w-4,y,4,300,'#fa422c');box(x+w-4,y-42,4,42,amber)
  }
  c.restore()
  box(x-1,218,w+1,47,dark);c.lineWidth=2;c.strokeStyle='#ffeb6d';c.strokeRect(x-1,218,w+1,47)
  text(value,x+w/2,251,isAlt?25:29,green)
  const target=isAlt?s.hold.alt:s.hold.ias
  text(target??(isAlt?'FT':'KTS'),x+w/2,81,20,target===null?cyan:magenta)
 }
 line(490,104,490,383,'#b5ced3',2)
 for(let i=-3;i<=3;i++)line(482,242+i*42,495,242+i*42)
 const vy=clamp(242-s.vs*4.8,113,370)
 line(495,242,479,vy,green,5)
 text('VS '+round(s.vs*196.85),435,417,18,green)
 text('RA '+round(s.agl*ft),234,386,21,'#fff269')
 text('GS '+round(s.gs*1.94384),44,417,17,white)
 if(s.stage==='final'||s.dist<12000){
  for(let i=-2;i<=2;i++){circle(237+i*44,405,3,white);circle(385,242+i*46,3,white)}
  text('◆',237-clamp(s.rel.x*.5,-89,89),411,18,magenta)
  text('◆',384,248+clamp((s.alt-s.glide)*1.8,-93,93),18,magenta)
 }
 c.save();c.beginPath();c.rect(51,426,372,70);c.clip()
 box(51,426,372,65,'#293744')
 for(let j=-6;j<=6;j++){
  const h=5*(Math.floor(s.hdg/5)+j),x=237+(h-s.hdg)*7
  line(x,429,x,439,white)
  if(h%10===0)text(dir(h).slice(0,3),x,466,18)
 }
 box(196,432,82,47,dark);text(dir(s.hdg),237,464,27,green)
 const needle=237+clamp(angle((s.hold.hdg??s.course)-s.hdg)*7,-176,176)
 box(needle-6,426,12,6,magenta);c.restore()
 if(s.stalled||!s.engine){box(127,318,220,36,'#a22619');text(s.stalled?'STALL':'ENG OFF',237,344,23)}
}
function needle(c,angle,len,color,w=6){
 c.save();c.rotate(angle*rad)
 c.fillStyle=color;c.beginPath();c.moveTo(-w,12);c.lineTo(0,-len);c.lineTo(w,12);c.fill();c.restore()
}
export function engines(c,s,kind){
 const {line,text,box,circle}=ink(c)
 const col=kind===1?'#52e3ff':green
 const count=s.p.engines??2
 box(0,0,500,500,dark)
 text(count===4?'ENGINES   /   N1   /   EGT':count===1?'F-16C   /   ENGINE':kind===1?'ENGINE   /   SYS':'ENG   1          ENG   2',250,34,22,white)
 for(let i=0;i<count;i++){
  const x=500*(i+.5)/count,eng=s.engine
  if(count===4)text(i+1,x,63,18,cyan)
  for(let j=0;j<2;j++){
   const y=128+j*140,ratio=eng?(j?.34+.59*s.rpm:.22+.77*s.rpm):s.rpm*.75
   const value=j?round(820*ratio):Number(ratio*100).toFixed(1)
   c.save()
   if(count===4){c.translate(x,y);c.scale(.79,.79);c.translate(-x,-y)}
   circle(x,y,66,white,-97,97,5);circle(x,y,66,'#ff5839',89,106,7)
   c.save();c.translate(x,y)
   for(let k=0;k<=10;k++){c.save();c.rotate((-97+k*19.4)*rad);line(0,-63,0,-(k%2?55:48),white,2);c.restore()}
   needle(c,-97+ratio*186,60,col,4);c.restore()
   box(x-49,y+4,98,35,'#0c1820')
   text(value,x,y+31,27,col);c.restore()
  }
  text('FF '+round(s.flow/count),x,340,count===4?18:22,col)
 }
 if(count!==4){
  const center=count===1?101:250
  text('N1',center,107,21,cyan);text('%',center,135,17,cyan)
  text('EGT',center,247,21,cyan);text('°C',center,275,17,cyan)
  if(count===1)text(s.rpm>.87?'AB ON':'MIL',410,205,20,s.rpm>.87?amber:col)
 }else text('EGT °C',250,200,17,cyan)
 line(9,360,491,360,'#a5b2bf')
 text('FOB  '+round(s.fuel)+' KG',15,397,21,col,'left')
 text('FLAPS '+s.flapPos.toFixed(1),15,439,21,col,'left')
 text(s.gearPos===1?'GEAR DN':s.gearPos===0?'GEAR UP':'TRANSIT',15,478,21,s.gearPos>0&&s.gearPos<1?amber:col,'left')
 text(s.parking?'PARK BRK':s.brake?'BRAKES':s.spoilers?'SPEED BRK':'SPLR RET',484,397,21,s.parking||s.brake||s.spoilers?amber:col,'right')
 text('G   '+s.load.toFixed(2),484,439,21,col,'right')
 text('AOA '+s.alpha.toFixed(1)+'°',484,478,21,white,'right')
}
export function analog(c,s,i){
 const {line,text,box,circle}=ink(c)
 c.save();c.translate(160,160)
 const bg=c.createRadialGradient(0,-45,10,0,0,158)
 bg.addColorStop(0,'#2c3032');bg.addColorStop(1,'#080c0f')
 box(-160,-160,320,320,bg);circle(0,0,153,'#6d7172',0,360,4)
 if(i===1){attitude(c,s,148);c.restore();return}
 if(i===4){
  c.save();c.rotate(-s.hdg*rad)
  for(let j=0;j<360;j+=5){
   line(0,-148,0,j%30?-136:-128)
   if(!(j%30))text(['N','E','S','W'][j/90]||j/10,0,-100,24)
   c.rotate(5*rad)
  }
  c.restore()
  needle(c,angle(s.course-s.hdg),128,cyan,8)
  line(-64,0,64,0,amber,8);line(0,-60,0,83,amber,7);line(-23,66,23,66,amber,7)
  text('▼',0,-113,23,amber)
 }else if(i===3){
  text('TURN COORD.',0,-72,20);text('L',-113,37,32);text('R',113,37,32)
  c.save();c.rotate(clamp(s.bank,-40,40)*rad)
  line(-86,0,86,0,white,10);line(0,-42,0,17,white,9);line(-25,-40,25,-40,white,7);c.restore()
  box(-80,64,160,29,'#c7c7bc');box(-17,64,2,29,dark);box(17,64,2,29,dark)
  circle(8*s.slip,78,8,dark,0,360,12);text('2 MIN',0,124,19)
 }else{
  const [cap,n,title,val,unit]=[
   [200,10,'AIRSPEED',s.ias,'KNOTS'],null,[1000,10,'ALT',s.alt*ft,'FEET'],null,null,
   [4000,8,'VERTICAL',s.vs*196.85,'FT / MIN'],[3500,7,'RPM',s.engine?680+s.rpm*2020:0,'× 100'],[100,10,'FUEL',s.fuel/s.p.fuel*100,'%']
  ][i]
  const start=i===2?0:i===5?-240:-141,sweep=i===2?360:i===5?300:282
  if(i===0){circle(0,0,145,green,-77,42,8);circle(0,0,145,amber,42,90,8);circle(0,0,145,'red',90,94,10)}
  if(i===6)circle(0,0,146,green,27,78,8)
  for(let t=0;t<=n*5;t++){
   const a=start+sweep*t/(n*5)
   c.save();c.rotate(a*rad);line(0,-139,0,t%5?-129:-118,white,t%5?2:4)
   if(!(t%5)&&!(t===50&&i===2)){
    c.translate(0,-101);c.rotate(-a*rad)
    let num=cap*t/(n*5)
    text(i===5?(num-2000)/100:i===2||i===6?num/100:num,0,7,21)
   }
   c.restore()
  }
  text(title,0,-49,17);text(unit,0,60,15,'#c7d7e1')
  const ratio=i===5?clamp(.5+val/cap,0,1):i===2?val/cap:clamp(val/cap,0,1)
  if(i===2)needle(c,36*val/cap,77,amber,9)
  needle(c,start+sweep*ratio,127,white,7);circle(0,0,10,'#68717b',0,360,12)
  box(-46,20,92,24,'#050807');text(round(val),0,39,20,green)
 }
 c.restore()
}
export function controls(c,s){
 const {text,box}=ink(c)
 const data=[['AP',s.auto],['SPD',s.hold.ias??(s.stage==='final'?s.p.ref:round(s.ias))],['NAV',s.auto&&Object.values(s.hold).every(v=>v===null)],['HDG',round(s.hold.hdg??s.hdg)],['FD',s.fd],['ALT',round(s.hold.alt??s.alt*ft)],['LDG',s.lights],['BRK',s.parking||s.brake],['SYS',s.panelLight>1]]
 c.clearRect(0,0,1800,120)
 data.forEach(([key,v],i)=>{
  let x=i*200
  if(typeof v==='number'){
   box(x,0,200,120,'#060908')
   text(key,x+100,35,32,'#ddd7c1')
   text(String(v).padStart(key==='ALT'?5:3,'0'),x+100,98,key==='ALT'?50:60,'#ffb347')
  }else{
   box(x,0,200,120,'#19212b')
   box(x+15,6,170,11,v?'#6efbbd':'#394552')
   text(key,x+100,85,54,v?'#98ffd0':'#ede7d6')
  }
 })
}
