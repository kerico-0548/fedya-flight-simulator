import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {landscape} from './scenery'
import {airfield} from './airport'
import {clamp,rad,angle,dir} from './data'
import {random} from './earth'

export async function makeView(host,state,job,quality){
 const model=(await new GLTFLoader().loadAsync('./model/'+job.plane+'.glb')).scene
 const render=new T.WebGLRenderer({antialias:quality>0,alpha:false,powerPreference:'high-performance'})
 render.setPixelRatio(Math.min(window.devicePixelRatio,[.88,1.35,2][quality]))
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(54,1,.75,82000)
 const surface=landscape(scene,state,job.hour,job.wx,quality)
 const airports=[state.from,state.to].map(a=>airfield(scene,a,job.hour,quality))
 const canvas=render.domElement
 canvas.className='view'
 host.prepend(canvas)
 const glass=host.querySelector('#overlay'),ctx=glass.getContext('2d')
 let width,height,mode=0,orbit=0,elevation=.235,gear=1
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
  gear+=clamp(+s.gear-gear,-dt*.55,dt*.55)
  const hdg=-s.hdg*rad
  for(const {hinge,side,aileron} of moving){
   const target=aileron?-side*s.stickX*.36:s.flaps*.3
   hinge.rotation.x+=clamp(target-hinge.rotation.x,-dt*.62,dt*.62)
  }
  beacons.forEach(b=>b.scale.setScalar((s.time%1.4)<.12?2.45:1.15))
  const y=s.alt+s.p.ground+.13
  model.position.set(0,y,0)
  model.rotation.set(s.pitch*rad,hdg,-s.bank*rad,'YXZ')
  wheels.forEach(w=>{w.visible=gear>.01;w.position.y=(1-gear)*s.p.ground*.95})
  props.forEach(p=>{p.rotation.z=s.time*(12+96*s.rpm)})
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
   cam.rotateX(-.072)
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
   ctx.strokeStyle='#bddaf457'
   ctx.beginPath()
   rain.forEach(([x,y,k])=>{
    let u=((x+.87*s.time)%1)*width,v=((y+(1+k)*s.time)%1)*height
    ctx.moveTo(u,v);ctx.lineTo(u+4+k*6,v+11+k*11)
   });ctx.stroke()
  }
  if(mode===1)instruments(ctx,s,width,height)
 }
 function dispose(){
  const mats=new Set(),textures=new Set(),geometries=new Set()
  scene.traverse(o=>{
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
 return {draw,dispose,rotate(dx,dy){orbit-=dx*.006;elevation=clamp(elevation+dy*.004,.02,1.39)},camera(){mode=(mode+1)%3;orbit=0;elevation=.235;return mode}}
}
function instruments(c,s,w,h){
 const H=Math.round(h*(w<h?.58:.62)),r=Math.min(w*.109,h*.106)
 c.save()
 const colors=c.createLinearGradient(0,H,0,h)
 colors.addColorStop(0,'#2d3742');colors.addColorStop(.24,'#0e151d');colors.addColorStop(1,'#060a10')
 c.fillStyle=colors
 c.beginPath();c.moveTo(0,h);c.lineTo(0,H+32);c.quadraticCurveTo(w*.5,H-32,w,H+32);c.lineTo(w,h);c.fill()
 c.lineWidth=7;c.strokeStyle='#060b12';c.stroke()
 c.fillStyle='#20262e'
 for(let i of [1,-1]){
  const x=i===1?w:0
  c.beginPath();c.moveTo(x,0);c.lineTo(x-i*w*.055,0);c.lineTo(x-i*w*.15,H+18);c.lineTo(x,H+32);c.fill()
 }
 c.translate(w*.5,H+r+10)
 c.textAlign='center'
 c.font='600 '+Math.max(9,r*.21)+'px monospace'
 for(let i=-1;i<=1;i++){
  c.save();c.translate(i*r*2.35,0)
  c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle='#0a1119';c.fill()
  c.lineWidth=4;c.strokeStyle='#36404a';c.stroke();c.clip()
  if(!i){
   c.save();c.rotate(s.bank*rad);c.translate(0,s.pitch*r/23)
   c.fillStyle='#217cba';c.fillRect(-r*2,-r*4,r*4,r*4)
   c.fillStyle='#945632';c.fillRect(-r*2,0,r*4,r*4)
   c.fillStyle='white'
   for(let j=-4;j<=4;j++){let len=j===0?r:!((j+6)%2)?r*.33:r*.17;c.fillRect(-len,j*r*.23,len*2,1.4)}
   c.restore();c.fillStyle='#ffce4d';c.fillRect(-r*.64,-1,r*.48,3);c.fillRect(r*.16,-1,r*.48,3)
  }else{
   let val=i<0?s.ias:s.alt*3.281
   c.fillStyle='#d2e8ef'
   for(let j=0;j<40;j++){c.rotate(Math.PI/20);c.fillRect(-.65,-r*.96,1.3,r*(j%5?.07:.15))}
   c.fillText(i<0?'KTS':'FT',0,-r*.25)
   c.save();c.rotate(val*(i<0?.016:.00628));c.fillStyle='#ffcb66';c.fillRect(-1,-.8*r,2.3,.83*r);c.restore()
   c.fillStyle='#73f7af';c.fillText(String(Math.round(val)),0,r*.44)
  }
  c.restore()
 }
 c.restore()
}
