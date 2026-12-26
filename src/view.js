import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {landscape} from './scenery'
import {airfield} from './airport'
import {clamp,rad,angle,dir} from './data'
import {random} from './earth'
import {makeDeck} from './deck'

export async function makeView(host,state,job,quality,geo,nav,action,initial){
 const [aircraft,deck]=await Promise.all([new GLTFLoader().loadAsync('./model/'+job.plane+'.glb'),makeDeck(host,job,nav,action,quality)])
 const model=aircraft.scene
 const render=new T.WebGLRenderer({antialias:quality>0,alpha:false,powerPreference:'high-performance'})
 render.setPixelRatio(Math.min(window.devicePixelRatio,[.88,1.35,2][quality]))
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(54,1,.75,82000)
 const surface=landscape(scene,state,job.hour,job.wx,quality,geo)
 const airports=[state.from,state.to].map(a=>airfield(scene,a,job.hour,quality,job.wx))
 const canvas=render.domElement
 canvas.className='view'
 host.prepend(canvas)
 const glass=host.querySelector('#overlay'),ctx=glass.getContext('2d')
 let width,height,mode=initial,orbit=0,elevation=.235,gear=1
 host.classList.toggle('interior',mode===1)
 const headlights=new T.SpotLight(0xfff1cc,0,350,.27,.54,1.4)
 scene.add(headlights,headlights.target)
 const props=[],wheels=[]
 const shiftLight=new T.DirectionalLight(0xffe6c6,job.hour===3?.36:1.04)
 shiftLight.position.set(-5,3,-7)
 scene.add(shiftLight)
 const beacons=[]
 const moving=[]
 function control(side,x,y,z,w,d,a){
  const hinge=new T.Group()
  hinge.position.set(x*side,y,z)
  hinge.rotation.y=side*a
  hinge.rotation.z=side*.095
  const mesh=new T.Mesh(new T.BoxGeometry(w,.048,d),new T.MeshStandardMaterial({color:0xb8c3d1,metalness:.4,roughness:.5}))
  mesh.position.z=d/2;hinge.add(mesh)
  model.add(hinge);moving.push({hinge,side,aileron:x>10})
 }
 if(state.p.gear){
  const span=state.p.span*.5
  for(const s of [-1,1]){
   control(s,3.8,-(job.plane?.49:.81),5.35,2.38,.88,0)
   control(s,7.56,job.plane?-.16:-.51,6.08,4.73,.9,span>17?-.30:-.36)
   control(s,span-3.8,.34,8.35,4.05,.48,span>17?-.31:-.39)
  }
 }
 for(const s of [-1,1]){
  const bulb=new T.Mesh(new T.SphereGeometry(.115,8,6),new T.MeshBasicMaterial({color:s===1?0x25ff86:0xff2e1d}))
  bulb.position.set((state.p.span/2-(state.p.gear?.72:.12))*s,state.p.gear?.89:.96,state.p.gear?8.21:.1)
  model.add(bulb);beacons.push(bulb)
 }
 model.traverse(o=>{
  if(o.name.startsWith('Prop'))props.push(o)
  if(o.name.startsWith('Gear'))wheels.push(o)
  if(o.isMesh){o.material.side=T.DoubleSide;o.material.metalness*=.48}
 })
 const shade=model.clone(),shadow=new T.Group()
 const shadeMat=new T.MeshBasicMaterial({color:0x101825,transparent:true,opacity:.5,depthWrite:true,side:T.DoubleSide})
 shade.traverse(o=>{if(o.isMesh){o.material=shadeMat;o.renderOrder=1}})
 shadow.add(shade);shadow.scale.y=.0003
 scene.add(model,shadow)
 const rand=random(456)
 const rain=Array.from({length:160},()=>[rand(),rand(),rand()])
 const gap=new T.Vector3(),aim=new T.Vector3(),up=new T.Vector3(0,1,0)
 const scale=state.p.scale
 function resize(){
  width=host.clientWidth;height=host.clientHeight
  render.setSize(width,height,false)
  cam.aspect=width/height
  cam.fov=cam.aspect<.82?66:52
  cam.updateProjectionMatrix()
  let dpr=Math.min(devicePixelRatio,1.7)
  glass.width=width*dpr;glass.height=height*dpr
  ctx.setTransform(dpr,0,0,dpr,0,0)
 }
 function draw(s,dt){
  if(width!==host.clientWidth||height!==host.clientHeight)resize()
  gear=s.gearPos
  const hdg=-s.hdg*rad
  for(const {hinge,side,aileron} of moving){
   const target=aileron?-side*s.stickX*.36:s.flapPos*.3
   hinge.rotation.x+=clamp(target-hinge.rotation.x,-dt*.62,dt*.62)
  }
  beacons.forEach(b=>{b.visible=s.navLights;b.scale.setScalar((s.time%1.4)<.12?2.45:1.15)})
  const y=s.alt+s.p.ground+.13
  model.position.set(0,y,0)
  model.rotation.set(s.pitch*rad,hdg,-s.bank*rad,'YXZ')
  headlights.intensity=s.lights?(job.hour===3?5800:530):0
  headlights.position.set(0,-.8*scale,-17*scale).applyQuaternion(model.quaternion).add(model.position)
  headlights.target.position.set(0,-6,-82).applyQuaternion(model.quaternion).add(model.position)
  wheels.forEach(w=>{w.visible=gear>.01;w.position.y=(1-gear)*s.p.ground*.95})
  props.forEach(p=>{p.rotation.z+=dt*((s.engine?12:0)+96*s.rpm)})
  shade.quaternion.copy(model.quaternion)
  shadow.visible=s.agl<65
  shadow.position.set(-s.agl*.6-1,s.alt-s.agl+.155,s.agl*.5+1)
  shadeMat.opacity=.46*(1-s.agl/65)
  const factor=Math.max(.82,.77/cam.aspect)
  model.visible=mode!==1
  if(mode===0){
   const radius=scale*61*factor
   gap.set(0,radius*Math.sin(elevation)+2*scale,radius*Math.cos(elevation)).applyAxisAngle(up,hdg+orbit+(s.ground&&!s.landed?.52*clamp(1-s.ias/(s.p.vr*.89),0,1):0)+clamp((s.agl-400)/900,0,1)*.185)
   cam.position.copy(model.position).add(gap)
   aim.set(0,2.5*scale,-4*scale).applyAxisAngle(up,hdg).add(model.position)
   cam.up.set(0,1,0)
   cam.lookAt(aim)
  }else if(mode===1){
   cam.position.set(-scale*.46,scale*.86,-scale*12.7).applyQuaternion(model.quaternion).add(model.position)
   cam.quaternion.copy(model.quaternion)
   cam.rotateY(orbit)
   cam.rotateX(cam.aspect>1?-.169:-.111)
  }else{
   cam.position.set(-2.2*scale,3.6*scale,8*scale).applyQuaternion(model.quaternion).add(model.position)
   cam.quaternion.copy(model.quaternion)
   cam.rotateY(1.35+orbit);cam.rotateX(-.15)
  }
  for(const place of airports)place(s)
  surface(s,cam)
  render.render(scene,cam)
  ctx.clearRect(0,0,width,height)
  if(job.wx===2){
   ctx.save()
   if(mode===1){ctx.beginPath();ctx.rect(0,0,width,height*.46);ctx.clip()}
   ctx.strokeStyle='#bddaf457'
   ctx.beginPath()
   rain.forEach(([x,y,k])=>{
    let u=((x+.87*s.time)%1)*width,v=((y+(1+k)*s.time)%1)*height
    ctx.moveTo(u,v);ctx.lineTo(u+4+k*6,v+11+k*11)
   });ctx.stroke();ctx.restore()
  }
  if(mode===1)deck.draw(render,s,cam.aspect,orbit,performance.now())
 }
 function dispose(){
  const mats=new Set(),textures=new Set(),geometries=new Set()
  for(const root of [scene,deck.scene])root.traverse(o=>{
   if(o.isInstancedMesh)o.dispose()
   if(o.geometry)geometries.add(o.geometry)
   if(o.material)mats.add(o.material)
  })
  for(const m of mats){
   if(m.map)textures.add(m.map)
   for(const u of Object.values(m.uniforms||{}))if(u.value?.isTexture)textures.add(u.value)
   m.dispose()
  }
  for(const t of textures)t.dispose()
  for(const g of geometries)g.dispose()
  render.dispose();render.forceContextLoss()
 }
 return {draw,dispose,rotate(dx,dy){
  orbit=mode===1?clamp(orbit-dx*.0016,-.41,.41):orbit-dx*.006
  elevation=clamp(elevation+dy*.004,.02,1.39)
 },camera(){
  mode=(mode+1)%3;orbit=0;elevation=.235
  host.classList.toggle('interior',mode===1)
  return mode
 }}
}
