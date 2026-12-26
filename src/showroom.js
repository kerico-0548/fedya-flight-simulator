import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clamp} from './data'
export async function inspect(area,i){
 const {scene:model}=await new GLTFLoader().loadAsync('./model/'+i+'.glb')
 const active=()=>area.isConnected&&area.closest('dialog')?.open
 if(!active())return
 const render=new T.WebGLRenderer({antialias:true,alpha:true})
 const canvas=render.domElement
 render.setPixelRatio(Math.min(window.devicePixelRatio,1.8))
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.05,1100)
 const bounce=new T.HemisphereLight(0xfffbf4,0xa6c0dc,1.9)
 const key=new T.DirectionalLight(0xffefd7,2.6),rim=new T.DirectionalLight(0x87ceff,2.2)
 key.position.set(1,2,-1);rim.position.set(-1,1,1)
 scene.add(model,bounce,key,rim)
 const box=new T.Box3().setFromObject(model)
 const middle=box.getCenter(new T.Vector3())
 const size=box.getSize(new T.Vector3()).length()*.5
 let yaw=1.05,pitch=.29,last,spin=true,w=0,h=0
 const caption=document.createElement('small')
 caption.textContent='Проведите пальцем, чтобы повернуть'
 area.replaceChildren(canvas,caption)
 canvas.onpointerdown=e=>{last=e;spin=false;canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{
  if(!last||last.pointerId!==e.pointerId)return
  yaw-=(e.clientX-last.clientX)*.013
  pitch=clamp(pitch+(e.clientY-last.clientY)*.011,-1.47,1.47)
  last=e
 }
 canvas.onpointercancel=canvas.onlostpointercapture=canvas.onpointerup=()=>last=null
 let prev=performance.now()
 function loop(now){
  if(!active()){
   model.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
   render.dispose();render.forceContextLoss();return
  }
  if(area.clientWidth!==w||area.clientHeight!==h){
   w=area.clientWidth;h=area.clientHeight
   render.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
  }
  if(spin)yaw+=Math.min(.1,(now-prev)*.00031)
  prev=now
  camera.position.setFromSphericalCoords(size*2.08,Math.PI*.5-pitch,Math.PI-yaw).add(middle)
  camera.lookAt(middle)
  render.render(scene,camera)
  requestAnimationFrame(loop)
 }
 requestAnimationFrame(loop)
}
