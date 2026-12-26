import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {rad,planes} from './data'
import {canvasTexture} from './scenery'

// Bake the Blender part transforms once. Each distant aircraft needs just two
// vertex-coloured draw calls for the airframe and retractable undercarriage.
function bake(scene){
 const parts=[[],[]]
 scene.updateMatrixWorld(true)
 scene.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
  g.applyMatrix4(o.matrixWorld)
  if(!g.attributes.normal)g.computeVertexNormals()
  for(const name in g.attributes)if(name!=='position'&&name!=='normal')g.deleteAttribute(name)
  const tint=o.material.color
  const colors=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<colors.length;i+=3)tint.toArray(colors,i)
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  parts[+o.name.startsWith('Gear')].push(g)
 })
 const result=new T.Group()
 for(const list of parts)if(list.length){
  const mesh=new T.Mesh(mergeGeometries(list),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  result.add(mesh)
  for(const g of list)g.dispose()
 }
 return result
}
export async function fleet(s){
 const models=new Map()
 const types=new Set([s.ops.out,s.ops.inbound].flatMap(t=>t.light?[2]:[0,1]))
 await Promise.all([...types].map(async id=>{
  const data=await new GLTFLoader().loadAsync('./model/'+id+'.glb')
  models.set(id,bake(data.scene))
 }))
 return models
}
export function aircraftMotion(root,t,models){
 const group=new T.Group()
 root.add(group)
 const aircraft=t.light?[2]:[0,1]
 const bodies=aircraft.map(id=>{
  const plane=models.get(id).clone(),p=planes[id]
  group.add(plane)
  const lights=[]
  for(const side of [-1,1]){
   const light=new T.Mesh(new T.SphereGeometry(.31,6,5),new T.MeshBasicMaterial({color:side>0?0x63ff98:0xff4630}))
   light.position.set(side*p.span*.48,p.scale*.9,id===2?0:8*p.scale)
   plane.add(light);lights.push(light)
   const head=new T.Mesh(new T.SphereGeometry(.28,6,5),new T.MeshBasicMaterial({color:0xfff8d4}))
   head.position.set(side*p.scale*3.1,-.6*p.scale,-4*p.scale);plane.add(head)
  }
  return {plane,lights,p}
 })
 const shadow=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
  transparent:true,depthWrite:false,
  map:canvasTexture(128,128,c=>{
   const g=c.createRadialGradient(64,64,4,64,64,62)
   g.addColorStop(0,'#0009');g.addColorStop(1,'#0000')
   c.fillStyle=g;c.fillRect(0,0,128,128)
  })
 }))
 shadow.rotation.x=-Math.PI*.5;group.add(shadow)
 return s=>{
  const pose=t.pose
  group.visible=!!pose
  if(!pose)return
  const {x,y,z,hdg,pitch}=pose
  group.position.set(x,0,z)
  group.rotation.y=-hdg*rad
  const index=t.light||t.depart?0:1
  bodies.forEach(({plane},i)=>plane.visible=i===index)
  const {plane,lights,p}=bodies[index]
  plane.rotation.x=pitch*rad
  plane.position.y=y+p.ground+.14+p.scale*Math.sin(pitch*rad)*2.8
  if(p.gear&&plane.children[1])plane.children[1].visible=y<95||!t.depart
  for(const l of lights)l.scale.setScalar(s.time%1.3<.13?2:1)
  shadow.visible=y<65;shadow.position.set(-y*.6,.158,y*.5)
  shadow.scale.set(p.span,p.span*1.35,1);shadow.material.opacity=1-y/65
 }
}
export function guidance(root,a,path,box,lamp){
 const {z,entry,stop}=path
 const amber=0xffc42c
 // Painted centreline with curved fillets and flush inset lights.
 for(let i=1;i<path.points.length;i++){
  const p=path.points[i-1],q=path.points[i]
  box((p.x+q.x)/2,(p.z+q.z)/2,.47,.008,q.d-p.d+.12,amber,.128,Math.atan2(q.x-p.x,q.z-p.z))
 }
 for(let d=0;d<path.total;d+=13){
  const p=path.at(d)
  lamp(p.x,p.z,0x68ffd1,.148,.142)
 }
 for(const side of [-1,1]){
  box(188,z+side*43,92,.01,.38,0xf5f2e5,.121)
  box(230,z+side*25,.38,.01,36,0xee7054,.121)
  for(let i=0;i<2;i++)box(stop-10+i*.75,entry+side*5.8,.33,.01,11.6,amber,.12)
  for(let i=0;i<6;i++)box(stop-11.4,entry+side*(i*2+.72),.52,.012,1.14,amber,.12)
 }
 const stopBar=new T.Group()
 for(let i=-5;i<=5;i++){
  const dot=new T.Mesh(new T.SphereGeometry(.23,6,4),new T.MeshBasicMaterial({color:0xff2020}))
  dot.position.set(stop-9,.18,entry+i*2);stopBar.add(dot)
 }
 root.add(stopBar)
 const sign=(x,z,title,rotation)=>{
  const panel=new T.Mesh(new T.PlaneGeometry(6.6,1.75),new T.MeshBasicMaterial({side:T.DoubleSide,map:canvasTexture(384,96,(c,w,h)=>{
   c.fillStyle='#14171c';c.fillRect(0,0,w,h);c.fillStyle='#f7c440'
   c.strokeStyle='#fdcf41';c.lineWidth=7;c.strokeRect(4,4,w-8,h-8)
   c.font='bold 65px Arial';c.textAlign='center';c.fillText(title,192,71)
  })}))
  panel.rotation.y=rotation;panel.position.set(x,1.06,z);root.add(panel)
 }
 sign(91,z,'← A',Math.PI/2)
 sign(88,entry+17,'A1 →',Math.PI)
 sign(stop-13,entry-15,'RWY '+a.rwy,Math.PI/2)
 return s=>{stopBar.visible=s.ops.taxi&&!s.ops.cleared}
}
