import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {landscape} from './scenery'
import {notify} from './ui'
import {fleet} from './traffic'
import {airfield} from './airport'
import {clamp,rad,angle,dir} from './data'
import {random} from './earth'
import {makeDeck} from './deck'

export async function makeView(host,state,job,quality,geo,nav,action,initial,googleKey){
 const [aircraft,deck,models]=await Promise.all([new GLTFLoader().loadAsync('./model/'+job.plane+'.glb'),makeDeck(host,job,nav,action,quality),fleet(state)])
 const model=aircraft.scene
 const render=new T.WebGLRenderer({antialias:quality>0,alpha:false,powerPreference:'high-performance'})
 render.setPixelRatio(Math.min(window.devicePixelRatio,[.88,1.35,2][quality]))
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(54,1,.75,82000)
 const surface=landscape(scene,state,job.hour,job.wx,quality,geo,job)
 const airports=[state.from,state.to].map((a,i)=>airfield(scene,a,job.hour,quality,job.wx,job.trees,i?state.ops.inbound:state.ops.out,models,i?null:state.ops.path))
 const canvas=render.domElement
 canvas.className='view'
 host.prepend(canvas)
 let photo
 if(googleKey){
  try{
   const {photoreal}=await import('./photoreal')
   photo=photoreal(scene,cam,render,host,googleKey,quality)
  }catch{notify('Не удалось подключить Google Maps. Используется встроенная карта.')}
 }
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
 if(job.plane<2){
  const span=state.p.span*.5
  for(const s of [-1,1]){
   control(s,3.8,-(job.plane?.49:.81),5.35,2.38,.88,0)
   control(s,7.56,job.plane?-.16:-.51,6.08,4.73,.9,span>17?-.30:-.36)
   control(s,span-3.8,.34,8.35,4.05,.48,span>17?-.31:-.39)
  }
 }
 const exhaust=[]
 if(state.p.fighter){
  const twin=job.plane===7
  for(const x of twin?[-1.59,1.59]:[0]){
   const plume=new T.Mesh(new T.ConeGeometry(twin?.436:.36,1,16,1,true),new T.MeshBasicMaterial({color:0xff9a55,blending:T.AdditiveBlending,transparent:true,opacity:.35,depthWrite:false,side:T.DoubleSide}))
   plume.rotation.x=Math.PI*.5;plume.position.set(x,twin?-.296:-.08,0)
   model.add(plume);exhaust.push(plume)
  }
 }
 for(const s of [-1,1]){
  const bulb=new T.Mesh(new T.SphereGeometry(state.p.fighter?.055:.115,8,6),new T.MeshBasicMaterial({color:s===1?0x25ff86:0xff2e1d}))
  const tip=[[17.15,.84,8.13],[14.5,.84,8.13],[5.41,.954,.1],[31.45,1.99,17.35],[38.93,2.38,17.2],[30.77,2.18,17.1],[4.92,0,1.77],[7.54,0,2.52]][job.plane]
  bulb.position.set(tip[0]*s,tip[1],tip[2])
  model.add(bulb);beacons.push(bulb)
 }
 // Align the hinge axis with the actual swept trailing edge, in glTF coordinates.
 const hinges=[]
 model.traverse(o=>{if(o.isMesh&&/^(Flap|Aileron)/.test(o.name))hinges.push(o)})
 for(const part of hinges){
  const side=part.name.split('_')[0].endsWith('R')?1:-1
  const key=part.name.split('_')[0]
  const strip=hinges.find(h=>h.name.startsWith(key)&&h.name.includes('Flint'))||part
  const xyz=strip.geometry.attributes.position
  let lo=Infinity,hi=-Infinity
  const a=new T.Vector3(),b=new T.Vector3(),p=new T.Vector3()
  for(let i=0;i<xyz.count;i++){
   p.fromBufferAttribute(xyz,i)
   if(p.x<lo){lo=p.x;a.copy(p)}
   if(p.x>hi){hi=p.x;b.copy(p)}
  }
  const axis=b.clone().sub(a).normalize()
  const hinge=new T.Group()
  hinge.position.copy(a)
  part.position.sub(a)
  model.add(hinge);hinge.add(part)
  moving.push({hinge,side,axis,angle:0,aileron:part.name.startsWith('Aileron')})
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
  for(const part of moving){
   const {hinge,side,aileron,axis}=part
   const target=aileron?-side*(s.auto?clamp(s.rollRate/18,-1,1):s.stickX)*.36:s.flapPos*.3
   if(axis){
    part.angle+=clamp(target-part.angle,-dt*2,dt*2)
    hinge.quaternion.setFromAxisAngle(axis,part.angle)
   }else hinge.rotation.x+=clamp(target-hinge.rotation.x,-dt*.62,dt*.62)
  }
  for(const jet of exhaust){
   jet.visible=s.rpm>.87
   jet.scale.y=Math.max(0,(s.rpm-.87)*22)*(1+.12*Math.sin(s.time*81))
   jet.position.z=(job.plane===7?10.33:7.31)+jet.scale.y*.5
  }
  beacons.forEach(b=>{b.visible=s.navLights;b.scale.setScalar((s.time%1.4)<.12?2.45:1.15)})
  const y=s.alt+s.p.ground+.13
  model.position.set(0,y+Math.max(0,1-s.agl/3)*Math.max(0,Math.sin(s.pitch*rad))*scale*2.6,0)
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
   gap.set(0,radius*Math.sin(s.ops.taxi?Math.max(elevation,.43):elevation)+2*scale,radius*Math.cos(elevation)).applyAxisAngle(up,hdg+orbit+(s.ground&&!s.landed&&!s.ops.taxi?.52*clamp(1-s.ias/(s.p.vr*.89),0,1):0)+clamp((s.agl-400)/900,0,1)*.185)
   cam.position.copy(model.position).add(gap)
   aim.set(0,2.5*scale,-4*scale).applyAxisAngle(up,hdg).add(model.position)
   cam.up.set(0,1,0)
   cam.lookAt(aim)
  }else if(mode===1){
   cam.position.set(s.p.fighter?0:-scale*.46,job.plane===3?3.43:scale*(s.p.fighter?2:.86),-scale*(job.plane===3?16.1:12.7)).applyQuaternion(model.quaternion).add(model.position)
   cam.quaternion.copy(model.quaternion)
   cam.rotateY(orbit)
   cam.rotateX(cam.aspect>1?-.169:-.111)
  }else{
   cam.position.set(-2.2*scale,3.6*scale,s.p.fighter?4*scale:8*scale).applyQuaternion(model.quaternion).add(model.position)
   cam.quaternion.copy(model.quaternion)
   cam.rotateY(1.35+orbit);cam.rotateX(-.15)
  }
  const active=photo?.update(s)===true
  for(const place of airports)place(s,active)
  surface(s,cam,active)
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
  if(mode===1){
   deck.draw(render,s,cam.aspect,orbit,performance.now())
   if(s.p.fighter)fighterHUD(ctx,s,width,height,orbit)
  }
 }
 function dispose(){
  photo?.dispose()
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
function fighterHUD(c,s,w,h,look){
 if(Math.abs(look)>.17)return
 const size=Math.max(74,Math.min(w*.37,h*.38)),y=h*(w>h?.34:.392)
 c.save();c.translate(w*.5-look*h,y)
 c.scale(size/200,size/200)
 c.strokeStyle=c.fillStyle='#92ff9e'
 c.shadowColor='#063824';c.shadowBlur=3
 c.font='bold 14px monospace';c.textAlign='center'
 c.lineWidth=1.6
 const marker=clamp(s.alpha*3,-42,45)
 c.beginPath();c.arc(0,marker,6,0,2*Math.PI)
 c.moveTo(-16,marker);c.lineTo(-6,marker);c.moveTo(6,marker);c.lineTo(16,marker);c.moveTo(0,marker-6);c.lineTo(0,marker-13);c.stroke()
 c.save();c.rotate(s.bank*rad)
 for(let angle=-40;angle<=40;angle+=5){
  const d=(s.pitch-angle)*3
  if(Math.abs(d)>36)continue
  c.beginPath()
  c.setLineDash(angle<0?[3,3]:[])
  for(const side of [-1,1]){
   c.moveTo(23*side,d);c.lineTo((angle?42:60)*side,d)
   if(angle%10===0)c.fillText(angle,side*52,d-2)
  }
  c.stroke()
 }
 c.restore()
 c.strokeRect(-107,-11,39,19);c.strokeRect(65,-11,56,19)
 c.fillText(Math.round(s.ias),-88,3)
 c.fillText(Math.round(s.alt*3.28084),93,3)
 c.fillText(s.load.toFixed(1)+'G',-88,24)
 c.fillText(s.rpm>.87?'AB':'',-88,40)
 c.restore()
}
