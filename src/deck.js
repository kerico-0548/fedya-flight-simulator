import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import {primary,engines,analog,controls} from './displays'
import {clamp} from './data'
export async function makeDeck(host,job,nav,action,quality){
 const bytes=gunzipSync(new Uint8Array(await(await fetch('./model/deck'+job.plane+'.bin')).arrayBuffer()))
 const deck=(await new GLTFLoader().parseAsync(bytes.buffer,'')).scene
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.05,12)
 const night=job.hour===3,kind=job.plane
 const daylight=new T.HemisphereLight(0xe9f3ff,0xa9b8cb,night?.37:1.55)
 const key=new T.DirectionalLight(job.hour===1?0xfff8ea:0xffdfbb,night?.29:2.1)
 key.position.set(-1.3,1.9,.46)
 const flood=new T.PointLight(0xffc28e,1,6,2)
 flood.position.set(.13,-.25,-1.27)
 scene.add(deck,daylight,key,flood)
 const yokes=[],levers=[],screens=[],targets=[]
 deck.traverse(o=>{
  if(o.name.startsWith('Yoke'))yokes.push(o)
  if(o.name.startsWith('Throttle'))levers.push(o)
 })
 function surface(w,h,paint,canvas){
  const card=canvas||document.createElement('canvas')
  if(!canvas){card.width=w;card.height=h}
  const map=new T.CanvasTexture(card)
  map.colorSpace=T.SRGBColorSpace
  map.generateMipmaps=quality>0;map.minFilter=quality>0?T.LinearMipmapLinearFilter:T.LinearFilter
  const mat=new T.MeshBasicMaterial({map})
  screens.push({c:card.getContext('2d'),mat,paint})
  return mat
 }
 function device(mat,x,y,w,h,z,cmd,title,index=-1,round=false){
  const geo=round?new T.CircleGeometry(w*.5,64):new T.PlaneGeometry(w,h)
  if(index!==-1){
   const uv=geo.attributes.uv
   for(let j=0;j<uv.count;j++)uv.setX(j,(index+.012+uv.getX(j)*.976)/9)
  }
  const face=new T.Mesh(geo,mat)
  face.position.set(x,y,-z);scene.add(face)
  const el=document.createElement('button')
  el.type='button';el.className='panelHit';el.ariaLabel=title;el.title=title
  el.dataset.device=cmd;el.onclick=()=>action(cmd)
  host.append(el)
  targets.push({el,face,w,h,index})
 }
 const keys=surface(1800,120,controls)
 const names=['ap','ias','nav','hdg','fd','alt','lights','park','sys']
 const labels=['Автопилот','Задать скорость','Следовать маршруту','Задать курс','Директорные планки','Задать высоту','Посадочные фары','Стояночный тормоз','Системы самолёта']
 names.forEach((name,i)=>{
  const rotary=[1,3,5].includes(i)
  device(keys,(i-4)*.274-(rotary?.044:0),-.119,rotary?.151:.194,.097,rotary?1.894:1.869,name,labels[i],i)
 })
 const map=surface(540,540,null,nav.surface)
 if(kind!==2){
  const main=surface(500,500,(c,s)=>primary(c,s,kind))
  const sys=surface(500,500,(c,s)=>engines(c,s,kind))
  device(main,kind===1?0:-.771,-.557,.663,.613,1.969,'pfd','Основной пилотажный дисплей')
  device(map,kind===1?-.771:0,-.557,.663,.613,1.969,'map','Навигационный дисплей')
  device(sys,.771,-.557,.663,.613,1.969,'sys','Двигатели и системы')
 }else{
  for(let i=0;i<8;i++){
   const gauge=surface(320,320,(c,s)=>analog(c,s,i))
   device(gauge,i<6?-.929+i%3*.421:1.026,i<6?-.4-Math.floor(i/3)*.378:-.398-(i-6)*.377,i<6?.328:.284,i<6?.328:.284,1.957,'dial'+i,['Скорость','Авиагоризонт','Высотомер','Указатель поворота','Гирокомпас','Вариометр','Тахометр','Топливо'][i],-1,true)
  }
  device(map,.478,-.56,.593,.584,1.969,'map','Навигатор')
 }
 let prev=-200,previousRatio=0,lastPose=''
 function draw(render,s,aspect,look,now){
  if(previousRatio!==aspect){
   camera.aspect=aspect
   camera.fov=Math.atan(Math.max(2.08,2.63/aspect)/4)*360/Math.PI
   camera.updateProjectionMatrix();previousRatio=aspect
  }
  const vibration=(s.stalled?.008:s.ground?.002*s.rpm:.0008)*Math.sin(s.time*36)
  camera.position.set(s.slip*.003,vibration+(s.load-1)*.007,0)
  camera.rotation.y=look
  camera.updateMatrixWorld()
  const pose=aspect+':'+look
  if(pose!==lastPose){
   for(const {el,face,w,h,index} of targets){
    const rotary=[1,3,5].includes(index)
    const p=face.position.clone()
    if(rotary)p.x+=.044
    const a=p.clone().project(camera),b=p.clone()
    b.x+=(index>=0?.255:w)*.5;b.y+=(index>=0?.182:h)*.5;b.project(camera)
    el.style.cssText='left:'+((a.x+1)*50)+'%;top:'+((1-a.y)*50)+'%;width:'+Math.abs(b.x-a.x)*100+'%;height:'+Math.abs(b.y-a.y)*100+'%'
   }
   lastPose=pose
  }
  for(const ob of yokes){
   ob.rotation.z=-s.stickX*.79-s.bank*.003
   ob.position.z=-1.33+s.stickY*.081
   ob.position.y=-.752-s.stickY*.048
  }
  for(const ob of levers)ob.position.y=(s.throttle-.5)*.303
  flood.intensity=s.panelLight*(night?.25:.047)
  if(now-prev>1000/[10,18,26][quality]){
   for(const {c,mat,paint} of screens){
    paint?.(c,s);mat.color.setScalar([.36,1,1.4][s.panelLight]);mat.map.needsUpdate=true
   }
   prev=now
  }
  render.autoClear=false;render.clearDepth();render.render(scene,camera);render.autoClear=true
 }
 return {draw,scene}
}
