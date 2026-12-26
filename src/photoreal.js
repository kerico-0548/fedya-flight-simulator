import * as T from 'three'
import {TilesRenderer} from '3d-tiles-renderer/three'
import {GoogleCloudAuthPlugin} from '3d-tiles-renderer/core/plugins'
import {GLTFExtensionsPlugin} from '3d-tiles-renderer/three/plugins'
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js'
import decoder from 'three/addons/libs/draco/gltf/draco_decoder.wasm?url'
import wrapper from 'three/addons/libs/draco/gltf/draco_wasm_wrapper.js?url'
import {rad} from './data'
import {notify} from './ui'

// Flight coordinates are east / up / south relative to the moving aircraft.
// Keep the original collision model and low-altitude airfield geometry.
export function photoreal(scene,cam,render,host,token,quality){
 const tiles=new TilesRenderer()
 const manager=new T.LoadingManager()
 manager.setURLModifier(url=>url.endsWith('.wasm')?decoder:wrapper)
 const draco=new DRACOLoader(manager).setDecoderConfig({type:'wasm'}).setWorkerLimit(2)
 tiles.registerPlugin(new GLTFExtensionsPlugin({dracoLoader:draco,autoDispose:false}))
 tiles.registerPlugin(new GoogleCloudAuthPlugin({apiToken:token,autoRefreshToken:false}))
 tiles.fetchOptions={cache:'no-store',credentials:'omit'}
 tiles.setCamera(cam)
 tiles.errorTarget=[40,25,16][quality]
 tiles.loadSiblings=false
 tiles.lruCache.minSize=25
 tiles.lruCache.maxSize=145
 tiles.lruCache.minBytesSize=38*1024**2
 tiles.lruCache.maxBytesSize=[65,95,140][quality]*1024**2
 tiles.downloadQueue.maxJobs=5
 const transform=new T.Matrix4().makeRotationX(-Math.PI/2)
 const group=tiles.group
 group.matrixAutoUpdate=false
 scene.add(group)
 const credits=document.createElement('div')
 credits.id='photoCredit'
 credits.hidden=true
 host.append(credits)
 let failed=false,disposed=false,errors=0,stamp='',warned=false
 tiles.addEventListener('load-error',({tile})=>{
  if(!tile||++errors>=9)failed=true
 })
 tiles.addEventListener('load-model',()=>{errors=0})
 function dispose(){
  if(disposed)return
  disposed=true
  credits.remove()
  scene.remove(group)
  tiles.dispose()
  draco.dispose()
 }
 function update(s){
  if(disposed)return false
  if(failed){
   notify('Google Maps недоступны · Включён встроенный рельеф')
   dispose()
   return false
  }
  group.visible=false;credits.hidden=true
  if(s.ground||s.agl<220||s.landed)return false
  if(!warned){
   warned=true;notify('Загрузка ландшафта Google Maps')
  }
  tiles.ellipsoid.getEastNorthUpFrame(s.pos.lat*rad,s.pos.lon*rad,0,group.matrix)
  group.matrix.invert().premultiply(transform)
  group.updateMatrixWorld(true)
  cam.updateMatrixWorld()
  tiles.setResolutionFromRenderer(cam,render)
  try{tiles.update()}catch{failed=true;return false}
  if(!tiles.visibleTiles.size)return false
  const source=tiles.getAttributions().filter(v=>v.type==='string'&&v.value).map(v=>v.value).join(' · ')
  if(!source)return false
  if(stamp!==source){
   credits.textContent='Рельеф © Google Maps · '+source
   stamp=source
  }
  group.visible=true;credits.hidden=false
  return true
 }
 return {dispose,update}
}
