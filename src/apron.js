import * as T from 'three'
import {buildings} from './city'
import {canvasTexture} from './scenery'
import {rad,clamp} from './data'
const paints=[0x08709b,0x293f65,0xa03323,0xe68c27,0x155572]
function pavement(rand){
 return canvasTexture(768,768,(c,w,h)=>{
  c.fillStyle='#87847f';c.fillRect(0,0,w,h)
  for(let i=0;i<16;i++)for(let j=0;j<16;j++){
   c.fillStyle='rgba(25,27,32,'+rand()*.16+')';c.fillRect(48*i,48*j,48,48)
   c.strokeStyle='#363e4e67';c.lineWidth=1;c.strokeRect(48*i,48*j,48,48)
  }
  c.strokeStyle='#e7e9e9';c.lineWidth=4
  for(const x of [130,220]){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke()}
  c.setLineDash([25,20]);c.lineWidth=3;c.beginPath();c.moveTo(175,0);c.lineTo(175,h);c.stroke()
  c.setLineDash([])
  for(let j=0;j<2;j++){
   const y=188+j*384
   c.strokeStyle='#f9c943';c.lineWidth=5;c.beginPath();c.moveTo(0,y);c.lineTo(590,y);c.stroke()
   c.strokeStyle='#a9422d';c.strokeRect(294,y-158,341,316)
   c.strokeStyle='#edebe5';c.lineWidth=2;c.strokeRect(299,y-153,331,306)
   for(let i=0;i<4;i++){c.fillStyle='#efca49';c.fillRect(550+i*12,y-25,5,50)}
  }
 },true)
}
function parked(root,rand,count,path){
 const sets=new Map(),add=(type,x,y,z,w,h,d,color,spin=0,tilt=0)=>{
  if(!sets.has(type))sets.set(type,[])
  sets.get(type).push([x,y,z,w,h,d,color,spin,tilt])
 }
 const body=new T.LatheGeometry([[0,-19],[.32,-18.95],[1.35,-17.9],[1.93,-15],[2,-11],[2,11],[1.7,14],[.68,18],[.13,19],[0,19]].map(p=>new T.Vector2(...p)),12)
 body.rotateZ(Math.PI/2)
 const box=new T.BoxGeometry()
 const engine=new T.CylinderGeometry(1.23,1.14,3.8,12);engine.rotateZ(Math.PI/2)
 const fin=new T.ExtrudeGeometry(new T.Shape([new T.Vector2(0,0),new T.Vector2(-6,7),new T.Vector2(-8,7),new T.Vector2(-7,0)]),{depth:.21,bevelEnabled:false})
 const planeWhite=0xf5f8ff
 for(let j=0;j<count;j++){
  const z=(j-(count-1)*.5)*95
  if(j%5===3||j===path?.gate)continue
  const x=202,color=paints[(rand()*paints.length)|0]
  add(body,x,4,z,1,1,1,planeWhite)
  add(fin,x-10.5,5,z,1,1,1,color)
  add(box,x+15,4.52,z,2.4,.84,3.58,0x21344a)
  add(box,x-1,4.37,z,25,.49,3.99,0x183951)
  add(box,x-1,.157,z,35,.012,3.7,0x434648)
  for(const k of [-1,1]){
   add(box,x-3,3.5,z+8.8*k,4,.39,18,planeWhite,-k*.38)
   add(box,x-16,5.25,z+2.9*k,2.3,.27,7,planeWhite,-k*.34)
   add(box,x-6.2,4.2,z+16.9*k,1.6,2,.21,color,0,k*.16)
   add(engine,x+1,2.45,z+5.88*k,1,1,1,color)
   add(box,x+3,2.54,z+5.88*k,.1,1.55,1.55,0x1d2127)
   add(box,x-2,1.6,z+k*3.1,.51,3.2,.72,0x47474a)
   add(box,x-3,.17,z+8.8*k,4,.016,18,0x4a4b4c,-k*.38)
  }
  add(box,x+13,1.53,z,.25,3,.32,0x313336)
  add(box,x+17,1.3,z+10,5,2.5,2.4,0xe1dbc8)
  add(box,x+17,2.5,z+10,3,.22,2.48,0xc04528)
 }
 for(const [geo,list] of sets){
  const pool=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),list.length)
  const tmp=new T.Object3D()
  list.forEach(([x,y,z,w,h,d,c,spin,tilt],i)=>{
   tmp.position.set(x,y,z);tmp.rotation.set(tilt,spin,0);tmp.scale.set(w,h,d);tmp.updateMatrix()
   pool.setMatrixAt(i,tmp.matrix);pool.setColorAt(i,new T.Color(c))
  })
  root.add(pool)
 }
}
export function apron(root,a,rand,hour,quality,box,lamp,path){
 const L=a.len,W=a.width,major=a.size!==2
 const stands=Math.max(2,Math.floor(L/165))
 const field=new T.Mesh(new T.PlaneGeometry(270,L*.71),new T.MeshStandardMaterial({map:pavement(rand),roughness:.82}))
 field.rotation.x=-Math.PI/2;field.position.set(260,.113,0)
 field.material.map.repeat.set(1.91,L*.71/190);root.add(field)
 if(major)parked(root,rand,stands,path)
 for(let j=0;j<stands;j++){
  const z=(j-(stands-1)*.5)*95
  for(let i=-5;i<=5;i++){
   box(271.9,z+i*7,.39,9,.45,0xb4bdcc,1)
  }
  box(276,z,3,1.15,87,0x42627f,3.5)
  if(j===path?.gate)continue
  box(257,z+7,31,.36,9,0xcfd4d9,9.3)
  for(let i=0;i<3;i++)box(239+i*5,z+12,3,1.5,1.7,i===0?0xf9a719:0xd9d8d1)
  if(j%2===0&&major&&Math.abs(z+41-(path?.z??Infinity))>55){
   box(154,z+41,.5,20,.5,0x787777)
   box(154,z+41,6,.45,1.3,0x454549,20)
   for(let k=-2;k<=2;k++)lamp(154+k,z+41,0xffe6bc,20,.46)
  }
 }
 for(let z=-(L/2-10);z<L/2;z+=27)for(let k of [-1,1])lamp(110+k*14,z,0x498aff,.18,.28)
 const rows=major?quality+3:2,town=[]
 for(let side of [-1,1]){
  const cx=side===1?528:-370
  for(let j=0;j<rows;j++){
   const x=cx+side*j*94
   box(x,0,9,.041,L+1150,0x596068)
   for(let i=0;i<L+1110;i+=156){
    const z=i-L/2-540
    if(!j)box(cx+side*(rows-1)*47,z,rows*94,.051,9,0x60676a)
    if(rand()<.24)continue
    for(let k=0;k<3;k++){
     const w=17+rand()*22,d=16+rand()*23,h=major?6+rand()**3*38:4+rand()*8
     const bx=x+side*(27+rand()*14),bz=z+27+k*48
     town.push([bx,0,bz,w,h,d,[0xd4cdc4,0xa2b4c1,0x897e73,0x909ca4,0xc4b197][Math.floor(rand()*5)]])
     box(bx,bz,w+.5,.8,d+.5,0x7d8086,h)
     if(h>12)box(bx,bz,w*.4,2,d*.4,0x9ca5aa,h+.7)
     if(hour===3)lamp(x+4,bz,0xffc054,4,.68)
    }
   }
  }
 }
 buildings(root,town,hour)
 // Four-light visual glide slope indicator beside the touchdown zone.
 const papi=[]
 const lampGeo=new T.BoxGeometry(1.7,.58,1.3)
 for(let i=0;i<4;i++){
  const p=new T.Mesh(lampGeo,new T.MeshBasicMaterial({fog:false}))
  p.position.set(-W/2-12-i*5.2,.88,L/2-Math.min(L*.18,274))
  root.add(p);papi.push(p)
 }
 const windsock=new T.Group()
 for(let i=0;i<5;i++){
  const mesh=new T.Mesh(new T.CylinderGeometry(.61-i*.07,.54-i*.07,1.3,12,1,true),new T.MeshLambertMaterial({color:i%2?0xf7f7ed:0xde5014,side:T.DoubleSide}))
  mesh.rotation.x=-Math.PI/2;mesh.position.z=.65+i*1.3;windsock.add(mesh)
 }
 windsock.position.set(-68,9,L*.285);root.add(windsock);box(-68,L*.285,.16,9,.16,0xa5a29d)
 return (s,d)=>{
  const deg=Math.atan2(s.alt-a.elev,Math.max(1,d-L*.5+Math.min(L*.18,274)))/rad
  for(let i=0;i<4;i++)papi[i].material.color.setHex(deg>2.5+i/3?0xfff7dd:0xff2727)
  windsock.rotation.order='YXZ'
  windsock.rotation.y=(a.axis-s.windBearing+180)*rad+.038*Math.sin(s.time*3)
  windsock.rotation.x=clamp(1.24-s.wind*.124,.05,1.24)+.041*Math.sin(s.time*4)
 }
}
