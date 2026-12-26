import * as T from 'three'
import {canvasTexture} from './scenery'
import {random} from './earth'
function crown(){
 const roll=random(9087)
 return canvasTexture(192,256,c=>{
  c.lineCap='round'
  c.strokeStyle='#4b3b2e'
  c.beginPath();c.moveTo(98,256);c.lineTo(91,88);c.lineWidth=7;c.stroke()
  const leaves=[]
  for(let i=0;i<100;i++){
   const angle=roll()*Math.PI*2,r=Math.sqrt(roll())
   const x=94+Math.cos(angle)*r*71,y=108+Math.sin(angle)*r*90
   c.lineWidth=2+roll()*3;c.beginPath();c.moveTo(95,163);c.lineTo(x,y);c.stroke()
   leaves.push([x,y])
  }
  for(const [x,y] of leaves.sort((a,b)=>b[1]-a[1])){
   for(let j=0;j<68;j++){
    const t=roll()*Math.PI*2,r=roll()*23
    const l=12+(1-y/220)*12+roll()*11-Math.sin(t)*9
    c.fillStyle='hsl('+(71+roll()*30)+',30%,'+l+'%)'
    c.beginPath();c.arc(x+Math.cos(t)*r,y+Math.sin(t)*r,roll()*4+.9,0,Math.PI*2);c.fill()
   }
  }
 })
}
export function woodland(root,leaves){
 const plane=new T.PlaneGeometry(1,1)
 const texture=crown()
 const mesh=new T.InstancedMesh(plane,new T.MeshLambertMaterial({side:T.DoubleSide,map:texture,alphaTest:.42}),leaves.length*2)
 const shadows=new T.InstancedMesh(new T.CircleGeometry(.5,8),new T.MeshBasicMaterial({color:0x101b12,depthWrite:false,transparent:true,opacity:.43}),leaves.length)
 const tmp=new T.Object3D()
 leaves.forEach(([x,y,z,,h],i)=>{
  tmp.position.set(x,y,z);tmp.scale.set(h*.81,h,1)
  for(let j=0;j<2;j++){
   tmp.rotation.set(0,i*1.738+j*Math.PI*.5,0);tmp.updateMatrix()
   mesh.setMatrixAt(i*2+j,tmp.matrix)
  }
  tmp.scale.set(h*.9,h*1.16,1);tmp.rotation.set(-Math.PI/2,0,.4)
  tmp.position.set(x-h*.16,.01,z+h*.38);tmp.updateMatrix();shadows.setMatrixAt(i,tmp.matrix)
 })
 root.add(mesh,shadows)
}
