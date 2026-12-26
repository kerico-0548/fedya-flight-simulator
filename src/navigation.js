import {local,angle,rad,clamp,dir,distance,km} from './data'
import {toGeo} from './ground'
import {layers} from './layers'
let loading
const image=url=>new Promise((resolve,reject)=>{
 const el=new Image()
 el.onload=()=>resolve(el);el.onerror=reject;el.src=url
})
export function geography(){
 return loading??=Promise.all([
   layers(),fetch('./cities.json').then(r=>r.json()),
   image('./globe.webp'),...['pastures','canopy','alpine','district'].map(k=>image('./terrain/'+k+'.webp'))
 ]).then(([raster,points,bitmap,fields,forestMap,cliffs,blocks])=>({raster,materials:{fields,forestMap,cliffs,blocks},cities:points.map(([lat,lon,name,pop])=>({lat,lon,name,pop})),bitmap}))
}
const ranges=[.12,.25,.5,1,2,5,10,20,40,80,160,320,640]
const stroke=(c,color,width=2)=>{c.strokeStyle=color;c.lineWidth=width;c.stroke()}
const label=(c,txt,x,y,color,size=17)=>{
 c.font='600 '+size+'px Arial';c.fillStyle=color;c.lineWidth=5;c.strokeStyle='#041420ee';c.strokeText(txt,x,y);c.fillText(txt,x,y)
}
function arc(c,x,y,r){c.beginPath();c.arc(x,y,r,0,Math.PI*2)}
export function navigation(state,world,geo,airports){
 const tile=document.createElement('canvas'),N=300
 tile.width=tile.height=N
 const bg=tile.getContext('2d')
 const surface=document.createElement('canvas');surface.width=surface.height=540
 const c=surface.getContext('2d')
 let taxiScale=1,anchor,scale=6,north=false,dirty=true,time=-100,nearby=[],towns=[],trail=[],lastTrail
 function rebuild(){
  anchor={...state.pos}
  const size=ranges[scale]*1000*3.1
  const dx=1/(111195*Math.max(.015,Math.cos(anchor.lat*rad)))
  const image=bg.createImageData(N,N)
  for(let j=0;j<N;j++){
   const lat=anchor.lat+(N/2-j)*size/(N*111195)
   const yy=clamp((90-lat)*15,0,2698.99),row=Math.floor(yy)*5400,b=yy%1
   for(let i=0;i<N;i++){
    const lon=angle(anchor.lon+(i-N/2)*size/N*dx)
    const xx=(lon+180)*15,w=row+Math.floor(xx),g=xx%1
    const l=w%5400===5399?w-5399:w+1
    const h=(world[w]*(1-g)+world[l]*g)*(1-b)+(world[w+5400]*(1-g)+world[l+5400]*g)*b
    const detailed=size<160000&&world.region
    const m=detailed?state.terrain({lat,lon}):null
    const elev=Math.min((detailed?m/25:h)*1.35,100),shade=clamp((h-world[l])*1.2,-19,19)||0
    const land=detailed?m>=0:h>.52
    const ix=4*(i+N*j)
    image.data[ix]=land?24+elev+shade:8;image.data[ix+1]=land?61+elev*.55+shade:37
    image.data[ix+2]=land?53+elev*.18+shade:67;image.data[ix+3]=255
   }
  }
  bg.putImageData(image,0,0)
  const span=size*dx/360*geo.bitmap.width,th=size/111195/180*geo.bitmap.height
  const x=(anchor.lon+180)/360*geo.bitmap.width-span/2,y=(90-anchor.lat)/180*geo.bitmap.height-th/2
  bg.globalAlpha=.22
  for(const off of [-1,0,1])bg.drawImage(geo.bitmap,x+off*geo.bitmap.width,y,span,th,0,0,N,N)
  bg.globalAlpha=1
  geo.raster(bg,anchor,size,true)
  const near=p=>Math.abs(p.lat-anchor.lat)<size/111195&&Math.abs(angle(p.lon-anchor.lon))<size*dx
  towns=geo.cities.filter(near).slice(0,35)
  nearby=airports.filter(a=>a.id!==state.from.id&&a.id!==state.to.id&&near(a)).slice(0,48)
  dirty=false
 }
 const api={surface,get km(){return ranges[state.ops?.taxi?taxiScale:scale]},get north(){return north},
  zoom(delta){if(state.ops?.taxi)taxiScale=clamp(taxiScale+delta,0,5);else scale=clamp(scale+delta,4,ranges.length-1);dirty=true},
  rotate(){north=!north;time=-100},
  reset(){trail=[];lastTrail=null;dirty=true},
  draw(s,now){
   const radius=api.km*1000
   if(!dirty&&now-time<115)return
   time=now
   if(!lastTrail||distance(s.pos,lastTrail)>clamp(radius*.01,45,450)){
    trail.push(s.pos);lastTrail=s.pos
    if(trail.length>170)trail.shift()
   }
   if(dirty||distance(s.pos,anchor)>radius*.23)rebuild()
   const hdg=north?0:s.hdg,k=232/radius
   const xy=p=>{const a=local(s.pos,p,hdg);return [a.x*k,a.z*k]}
   c.save();c.translate(270,270)
   c.fillStyle='#061320';c.fillRect(-270,-270,540,540)
   c.save();arc(c,0,0,231);c.clip()
   const [u,v]=xy(anchor)
   if(s.ops?.taxi){
    const a=s.from,p=s.ops.path
    const [x,y]=xy(a)
    c.save();c.translate(x,y);c.rotate((a.axis-hdg)*rad);c.scale(k,k)
    c.fillStyle='#153835';c.fillRect(-12000,-12000,24000,24000)
    c.fillStyle='#455a69';c.fillRect(96,-a.len*.5,28,a.len)
    c.fillRect(115,-a.len*.355,280,a.len*.71)
    const n=Math.max(2,Math.floor(a.len/540))
    for(let i=0;i<n;i++)c.fillRect(0,(i/(n-1)-.5)*(a.len-125)-12,110,24)
    c.fillStyle='#1f2e3b';c.strokeStyle='#ddeefb';c.lineWidth=2/k
    c.fillRect(-a.width*.5,-a.len*.5,a.width,a.len)
    c.strokeRect(-a.width*.5,-a.len*.5,a.width,a.len)
    c.fillStyle='#9bb4c3';c.fillRect(275,-a.len*.29,85,a.len*.58)
    c.beginPath();for(const q of p.points)c.lineTo(q.x,q.z)
    stroke(c,'#06212a',11/k);stroke(c,'#ffd250',6/k)
    c.beginPath();c.moveTo(p.stop,p.entry-20);c.lineTo(p.stop,p.entry+20)
    stroke(c,s.ops.cleared?'#32ffd7':'#ff6957',7/k)
    c.restore()
    for(const [name,px,pz] of [['A',139,p.z+70],['A1',p.stop,p.entry+40],[a.rwy,0,p.entry-80]]){
     const at=xy(toGeo(a,px,pz));label(c,name,...at,'#ffe391',30)
    }
   }else{
   c.save();c.translate(u,v);c.rotate(-hdg*rad);c.drawImage(tile,-360,-360,720,720);c.restore()
   c.textAlign='center'
   for(let p of towns.slice(0,14)){
    const [x,y]=xy(p)
    if(Math.hypot(x,y)>214)continue
    c.fillStyle='#8fa893';arc(c,x,y,3);c.fill()
    label(c,p.name,x,y+17,'#bdd6d0',14)
   }
   for(let r of [58,116,174,230]){arc(c,0,0,r);stroke(c,'#b4d7ed47',1.25)}
   c.beginPath();c.moveTo(0,-232);c.lineTo(0,232);c.moveTo(-232,0);c.lineTo(232,0);stroke(c,'#d7efff38',1)
   let n=0
   for(let a of nearby){
    const [x,y]=xy(a)
    if(Math.hypot(x,y)>208||n>7)continue
    arc(c,x,y,5);stroke(c,'#b9efff',2)
    if(n++<4)label(c,a.code,x,y-11,'#c7e4ff',14)
   }
   c.beginPath();for(const p of trail)c.lineTo(...xy(p));stroke(c,'#64ddfc',3)
   const [tx,ty]=xy(s.to)
   c.beginPath();c.moveTo(0,0);c.lineTo(tx,ty);stroke(c,'#fc5fec',4)
   for(let a of [s.from,s.to]){
    const [x,y]=xy(a)
    if(Math.hypot(x,y)>260)continue
    c.save();c.translate(x,y);c.rotate((a.axis-hdg)*rad)
    const len=Math.max(16,k*a.len),w=Math.max(6,k*a.width)
    if(api.km<=5){
     c.fillStyle='#8098a3a8'
     c.fillRect(103*k,-len*.49,18*k,len*.98)
     c.fillRect(121*k,-len*.36,200*k,len*.72)
     for(let j=-2;j<=2;j++)c.fillRect(0,j*len*.23,112*k,Math.max(1,16*k))
    }
    c.fillStyle='#011620';c.strokeStyle='#d5feff';c.lineWidth=2
    c.fillRect(-w/2,-len/2,w,len);c.strokeRect(-w/2,-len/2,w,len)
    c.setLineDash([6,5]);c.beginPath();c.moveTo(0,-len/2-24);c.lineTo(0,len/2+Math.min(220,12000*k));stroke(c,'#81f1ff',2);c.restore()
    label(c,a.code,x+(x>120?-38:38),y-13,'#fff',18)
   }
   }
   for(const t of [s.ops?.out,s.ops?.inbound]){
    if(!t?.pose)continue
    const p=t.pose,[x,y]=xy(toGeo(t.a,p.x,p.z))
    if(Math.hypot(x,y)>235)continue
    c.save();c.translate(x,y);c.rotate((p.hdg+t.a.axis-hdg)*rad)
    c.beginPath();c.moveTo(0,-16);c.lineTo(12,13);c.lineTo(0,7);c.lineTo(-12,13);c.closePath()
    stroke(c,'#051320',5);c.fillStyle='#75efff';c.fill();c.restore()
    label(c,p.number,x+28,y-16,'#87faff',20)
   }
   c.restore()
   c.save();c.rotate((s.hdg-hdg)*rad)
   c.beginPath();c.moveTo(0,-24);for(const [x,y] of [[4,-8],[21,3],[21,8],[4,3],[3,15],[9,20],[9,23],[0,20],[-9,23],[-9,20],[-3,15],[-4,3],[-21,8],[-21,3],[-4,-8]])c.lineTo(x,y)
   c.closePath();stroke(c,'#0e1221',4);c.fillStyle='#ffd647';c.fill();c.restore()
   c.textAlign='center'
   for(let i=0;i<360;i+=5){
    const t=(i-hdg)*rad
    c.save();c.rotate(t);c.fillStyle='#c2dfeb';c.fillRect(-1,-232,2,i%30?6:14);c.restore()
    if(i%30===0)label(c,['N','E','S','W'][i/90]||i/10,249*Math.sin(t),-249*Math.cos(t)+6,i===0?'#64eeff':'#eaf6ff',18)
   }
   c.fillStyle='#58ffbd';c.fillRect(-3,-231,6,16)
   c.textAlign='left';label(c,north?'N UP':'HDG',-256,-232,'#62defc',20)
   label(c,dir(s.hdg),-256,-204,'#f8fbff',24)
   label(c,api.km+' KM',-256,250,'#78e6ff',22)
   c.textAlign='right';label(c,s.ops?.taxi?s.from.code:s.to.code,255,-232,'#ff93ed',22)
   label(c,s.ops?.taxi?'ВПП '+s.from.rwy:km(s.dist),255,-206,'#fff',17)
   label(c,'GS '+Math.round(s.gs*1.94384),255,250,'#f1ffff',20)
   c.restore()
  }}
 return api
}
