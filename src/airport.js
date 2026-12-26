import * as T from 'three'
import {canvasTexture} from './scenery'
import {random} from './earth'
import {rad,local,clamp} from './data'
function paintStrip(a,rand){
 return canvasTexture(384,4096,(ctx,w,h)=>{
  ctx.fillStyle='#484a4d';ctx.fillRect(0,0,w,h)
  for(let i=0;i<1000;i++){
   ctx.fillStyle=rand()<.5?'#00000009':'#ffffff09'
   ctx.fillRect(rand()*w,rand()*h,rand()*22,rand()*210)
  }
  ctx.fillStyle='#ebede7'
  const side=Math.min(1050,a.len*.34)
  for(const x of [6,w-10])ctx.fillRect(x,0,4,h)
  for(let i=side*.43;i<a.len-side*.4;i+=60)ctx.fillRect(w/2-3,i*h/a.len,6,30*h/a.len)
  for(let i=0;i<2;i++){
   ctx.save();if(!i){ctx.translate(w,h);ctx.rotate(Math.PI)}
   ctx.fillRect(0,12,w,6)
   for(let j=0;j<12;j++)ctx.fillRect(19+j*29,28,21,76)
   ctx.font='bold 118px Arial';ctx.textAlign='center'
   const code=!i?a.rwy:((a.rwy===a.l?a.r:a.l)||String(((Math.round(a.axis/10)+17)%36)+1).padStart(2,'0'))
   ctx.save();ctx.translate(w/2,135);ctx.scale(-1,-1.34);ctx.fillText(code,0,0,235);ctx.restore()
   for(const x of [57,w-105]){
    ctx.fillRect(x,350,48,82)
    for(let j=1;j<=4;j++)ctx.fillRect(x+14,437+115*j,17,40)
   }
   for(let j=0;j<120;j++){
    ctx.fillStyle='#15141b12';ctx.fillRect(w/2+(j%2?1:-1)*(16+rand()*42),235+rand()*385,rand()*8,rand()*470)
   }
   ctx.restore()
  }
  const pixels=ctx.getImageData(0,0,w,h)
  for(let i=0;i<pixels.data.length;i+=4){
   let d=(rand()-.5)*32
   for(let j=0;j<3;j++)pixels.data[i+j]+=d
  }ctx.putImageData(pixels,0,0)
 })
}
function makeBatch(root,instances,geometry,mat){
 const batch=new T.InstancedMesh(geometry,mat,instances.length),obj=new T.Object3D()
 instances.forEach(([x,y,z,w,h,d,c,rot=0],i)=>{
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.y=rot;obj.updateMatrix()
  batch.setMatrixAt(i,obj.matrix);batch.setColorAt(i,new T.Color(c))
 })
 root.add(batch)
}
export function airfield(scene,a,hour,quality){
 const rand=random((a.lat*1e5)|0)
 const root=new T.Group();scene.add(root)
 root.rotation.y=-a.axis*rad
 const L=a.len,W=clamp(a.width,18,80)
 const plane=new T.Mesh(new T.PlaneGeometry(W,L),new T.MeshStandardMaterial({map:paintStrip(a,rand),roughness:.89}))
 plane.rotation.x=-Math.PI/2;plane.position.y=.12;root.add(plane)
 const blocks=[],lamps=[],leaves=[]
 function box(x,z,w,h,d,c,y=0,rot=0){
  blocks.push([x,y+h/2,z,w,h,d,c,rot])
 }
 const lamp=(x,z,c,y=.58,s=.52)=>lamps.push([x,y,z,s,s,s,c])
 for(let z=-L/2;z<=L/2;z+=48){
  for(const side of [-1,1]){
   const x=(W/2+1.6)*side
   box(x,z,.24,.52,.24,0x67696b)
   lamp(x,z,z< -L*.27?0xffbe38:0xfff8d7,.54,.79)
  }
 }
 for(const s of [-1,1]){
  for(let j=-5;j<=5;j++)lamp(W*j*.09,s*(L/2+2),s===1?0x49ff83:0xff3820,.32,1.3)
  for(let j=1;j<=15;j++){
   lamp(0,s*(L/2+24*j),0xffedb5)
   if(j===8)for(let k=-5;k<=5;k++)lamp(k*3,s*(L/2+24*j),0xffedb5)
  }
 }
 box(110,0,29,.07,L,0x66696e)
 box(110,0,.4,.08,L,0xdcb349)
 const gates=Math.max(2,Math.floor(L/540))
 for(let i=0;i<gates;i++){
  const z=(i/(gates-1)-.5)*(L-125)
  box(66,z,99,.085,24,0x66696e)
  box(66,z,100,.093,.37,0xf5c354)
  for(const k of [-12,12])lamp(78,z+k,0x2d85ff)
 }
 const size=a.size===2?.48:1
 box(263,0,300,.07,L*.71,0x8c8c89)
 for(let i=0;i<Math.floor(L/165);i++){
  const z=(i-Math.floor(L/165)/2)*95
  const h=size*(10+rand()*13)
  box(315,z,77,h,89,0xb7bbb8)
  box(275,z,5,h*.48,84,0x304459,h*.44)
  box(310,z,91,1.1,92,0xe0e2e1,h)
  box(250,z,51,3.8,5.1,0xc0c7ca,5)
  box(220,z,14,9,7,0x505c68)
  for(let j=0;j<6;j++)lamp(270,z+j*13-40,hour===3?0xffd675:0xc8d7de,h*.67,1)
  lamp(279,z,0xff2929,h+2)
 }
 const tz=.36*L
 box(195,tz,10,42*size,9,0xcdd4d6)
 box(195,tz,17,4,16,0x2e4452,42*size)
 box(195,tz,18,1,17,0xe4e9ef,42*size+4)
 box(195,tz,1,11,1,0xe2e1dd,42*size+5)
 lamp(195,tz,0xff1722,42*size+16,.99)
 for(let i=0;i<(quality+1)*155;i++){
  let x=-(130+rand()*520),z=(rand()-.5)*L*1.35
  const h=5+rand()*9
  leaves.push([x,h/2,z,h*.32,h,h*.32,rand()<.5?0x2b492d:0x355d39])
 }
 for(let i=0;i<(1+quality)*125;i++){
  let x=rand()<.5?-600-rand()*260:490+rand()*400,z=(rand()-.5)*L*1.4
  const h=(5+Math.pow(rand(),5)*31)*size
  const w=10+rand()*32,d=16+rand()*28
  box(x,z,w,h,d,rand()<.5?0x83909c:0xbcb8af)
  box(x,z,w+.45,.65,d+.45,0x434d5a,h)
  for(let floor=3;floor<h-1;floor+=4) box(x,z,w+.14,1.52,d+.14,0x3e5363,floor)
  if(hour===3)lamp(x,z,0xffdb9f,h+1,1)
 }
 makeBatch(root,blocks,new T.BoxGeometry(),new T.MeshLambertMaterial())
 makeBatch(root,lamps,new T.SphereGeometry(1,5,4),new T.MeshBasicMaterial({fog:false}))
 makeBatch(root,leaves,new T.ConeGeometry(1,1,5),new T.MeshLambertMaterial())
 return state=>{
  const d=local(state.pos,a)
  root.visible=Math.hypot(d.x,d.z)<29000
  root.position.set(d.x,a.elev,d.z)
 }
}
