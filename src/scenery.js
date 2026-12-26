import * as T from 'three'
import {clamp,local,rad,distance} from './data'
import {random} from './earth'
import {skyShader,groundShader} from './atmosphere'
import {nearbyCities,cityscape} from './city'
const v=(x,y,z)=>new T.Vector3(x,y,z),sRGB=n=>new T.Color(n).convertLinearToSRGB()
const daylight=[
 [0x458cc6,0xffddb4,0xffdaa9,0.87],
 [0x237ec5,0xc0e1f3,0xfff5dc,1],
 [0x355f97,0xffb98d,0xffbc82,.77],
 [0x020b24,0x20385b,0xb6d5ff,.17]
]
export function canvasTexture(w,h,paint,repeat=false){
 const el=document.createElement('canvas');el.width=w;el.height=h
 paint(el.getContext('2d'),w,h)
 const t=new T.CanvasTexture(el)
 if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}
export function landscape(scene,state,hour,wx,quality,worldData,job){
 const defines={LAYERS:quality===0?2:quality===1?4:6}
 if(job.clouds)defines.PUFFS=1
 const maps={}
 for(const [k,image] of Object.entries(worldData.materials)){
  const tex=new T.Texture(image)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.anisotropy=[1,2,4][quality]
  tex.needsUpdate=true
  maps[k]={value:tex}
 }

 const downtown=new T.Group()
 scene.add(downtown)
 const cities=cityscape(downtown,state,worldData,hour,quality)
 const globe=new T.Texture(worldData.bitmap)
 globe.wrapS=T.RepeatWrapping;globe.needsUpdate=true
 const rand=random(538)
 const [blue,haze,light,intensity]=daylight[hour],wet=wx===2
 const direction=(state.from.axis+(hour===0?-38:41))*rad
 const sun=v(Math.sin(direction),[.28,.85,.14,.39][hour],-Math.cos(direction)).normalize()
 const amb=new T.HemisphereLight(0xe4efff,0x8a9ab2,(wet?1.4:1.75)*intensity+.21)
 const direct=new T.DirectionalLight(light,intensity*(wet?.7:2.86))
 direct.position.copy(sun).multiplyScalar(900)
 scene.add(amb,direct)
 const horizon=sRGB(haze).lerp(sRGB(hour===3?0x323d4f:0x9cadbd),wet?.89:wx===1?.36:0)
 const fog=(wet?14000:hour===3?40000:wx===1?40500:59000)*[.79,.94,1][quality]
 scene.fog=new T.FogExp2(new T.Color().copy(horizon).convertSRGBToLinear(),1.42/fog)
 const noise=new T.DataTexture(Uint8Array.from({length:65536},()=>rand()*255),256,256,T.RedFormat)
 noise.magFilter=noise.minFilter=T.LinearFilter;noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.needsUpdate=true
 const layerCanvas=document.createElement('canvas')
 layerCanvas.width=layerCanvas.height=[768,1280,1792][quality]
 const layerContext=layerCanvas.getContext('2d')
 const region=new T.CanvasTexture(layerCanvas)
 const uniforms={region:{value:region},regionShift:{value:new T.Vector2()},globe:{value:globe},noiseMap:{value:noise},sun:{value:sun},haze:{value:horizon},zenith:{value:sRGB(blue).lerp(horizon,wet?.65:0)},day:{value:intensity},baseAlt:{value:[2350,1720,940,2080][wx]},cloud:{value:[.555,.376,.267,.477][wx]},t:{value:0},fogD:{value:fog},...maps,offset:{value:new T.Vector2()}}
 const sky=new T.Mesh(new T.SphereGeometry(68000,32,20),new T.ShaderMaterial({
  uniforms,depthWrite:false,side:T.BackSide,
  vertexShader:`varying vec3 dir;void main(){ dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  defines,fragmentShader:skyShader
 }))
 sky.renderOrder=-2;sky.frustumCulled=false;scene.add(sky)
 const N=[100,154,214][quality],geo=new T.PlaneGeometry(1,1,N,N)
 geo.rotateX(-Math.PI/2)
 const coords=new T.BufferAttribute(new Float32Array((N+1)**2*3),3);geo.setAttribute('locationInfo',coords)
 const lighting=new T.BufferAttribute(new Float32Array((N+1)**2),1)
 geo.setAttribute('openness',lighting)
 const ground=new T.Mesh(geo,new T.ShaderMaterial({
  uniforms,side:T.DoubleSide,
  vertexShader:`attribute vec3 locationInfo;attribute float openness;
  varying vec3 info;varying vec3 wp;varying vec3 norm;varying float shade;
  void main(){shade=openness;info=locationInfo;wp=(modelMatrix*vec4(position,1.)).xyz;norm=normal;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
  defines,fragmentShader:groundShader
 }))
 ground.frustumCulled=false;scene.add(ground)
 const clouds=new T.Group()
 const puff=canvasTexture(256,192,c=>{
  const dice=random(85)
  for(let i=0;i<330;i++){
   const x=dice()*182+37,y=122-dice()*66*Math.sin(x/244*Math.PI)
   const size=dice()*23+10
   const body=Math.round(182+65*i/330)
   const grad=c.createRadialGradient(x,y,1,x,y,size)
   grad.addColorStop(0,'rgba('+body+','+body+','+Math.min(body+10,255)+',.49)')
   grad.addColorStop(.48,'rgba('+body+','+body+','+Math.min(body+12,255)+',.24)')
   grad.addColorStop(1,'#f8faff00')
   c.fillStyle=grad;c.fillRect(x-size,y-size,size*2,size*2)
  }
 })
 const sprite=new T.SpriteMaterial({map:puff,transparent:true,opacity:.66,depthWrite:false,color:hour===3?0x2a364b:wet?0x8895a4:hour===2?0xffe6d9:0xf0f6ff})
 for(let i=0;i<(job.clouds?Math.floor([5,12,17,8][wx]*[.66,1,1.35][quality]):0);i++){
  let x=rand()*44000-22000,z=rand()*44000-22000,y=uniforms.baseAlt.value+rand()*950
  for(let j=0;j<5;j++){
   const ob=new T.Sprite(sprite)
   ob.position.set(x+rand()*2500,y+rand()*500,z+rand()*1500);ob.scale.set(2400+rand()*1850,1480+rand()*1350,1)
   clouds.add(ob)
  }
 }
 scene.add(clouds)
 let origin,anchor=new T.Vector2(),last,regionCenter
 const spacing=i=>{const u=(2*i/N-1);return u*4620+u**3*10800+u**7*42800}
 function update(s,camera,photo){
  ground.visible=downtown.visible=!photo
  if(!photo)cities(s)
  if(!regionCenter||distance(s.pos,regionCenter)>8000){
   regionCenter={...s.pos}
   layerContext.fillStyle='#000';layerContext.fillRect(0,0,layerCanvas.width,layerCanvas.height)
   worldData.raster(layerContext,regionCenter,48000)
   // Reserve clear grass shoulders and the approach corridor in the city mask.
   const k=layerCanvas.width/48000
   for(const a of [s.from,s.to]){
    const p=local(regionCenter,a)
    if(Math.hypot(p.x,p.z)>34000)continue
    layerContext.save()
    layerContext.translate(layerCanvas.width*.5+p.x*k,layerCanvas.height*.5+p.z*k)
    layerContext.rotate(a.axis*rad)
    layerContext.fillStyle='#000';layerContext.fillRect(-315*k,-(a.len*.5+490)*k,800*k,(a.len+980)*k)
    layerContext.restore()
   }
   region.needsUpdate=true
  }
  const regionOffset=local(s.pos,regionCenter)
  uniforms.regionShift.value.set(regionOffset.x,regionOffset.z)
  uniforms.t.value=s.time
  sky.position.copy(camera.position)
  if(!origin||distance(origin,s.pos)>1500){
   if(origin){
    const shift=local(origin,s.pos)
    anchor.x+=shift.x;anchor.y+=shift.z
   }
   const a=geo.attributes.position
   origin={...s.pos}
   const latScale=111195*Math.max(.003,Math.cos(origin.lat*rad))
   const places=nearbyCities(worldData,origin,68000).slice(0,14).map(p=>({...local(origin,p),r:p.size}))
   for(let i=0,m=0;i<=N;i++)for(let j=0;j<=N;j++,m++){
    const x=spacing(j),z=spacing(i),y=s.terrain({lat:origin.lat-z/111195,lon:origin.lon+x/latScale})
    let town=0
    for(const place of places){
     const u=(x-place.x)/place.r,v=(z-place.z)/place.r
     town=Math.max(town,1-u*u-v*v)
    }
    coords.setXYZ(m,(origin.lon+x/latScale+180)/360,(origin.lat-z/111195+90)/180,town)
    a.setXYZ(m,x,y-.34,z)
   }
   // Horizon shading from several distances towards the sun. Reused across frames.
   const step=quality===0?[3,8]:[2,5,11,21]
   for(let i=0,m=0;i<=N;i++)for(let j=0;j<=N;j++,m++){
    let slope=0
    const base=a.getY(m)
    for(const k of step){
     const x=j+Math.round(sun.x*k),z=i+Math.round(sun.z*k)
     if(x<0||x>N||z<0||z>N)continue
     const idx=z*(N+1)+x,dh=a.getY(idx)-base
     if(dh<=0)continue
     slope=Math.max(slope,dh/Math.sqrt((a.getX(idx)-a.getX(m))**2+(a.getZ(idx)-a.getZ(m))**2))
    }
    lighting.setX(m,1-clamp((slope-sun.y+.11)*4.95,0,.79))
   }
   lighting.needsUpdate=true;coords.needsUpdate=true;a.needsUpdate=true;geo.computeVertexNormals()
  }
  const gap=local(s.pos,origin)
  ground.position.set(gap.x,0,gap.z)
  uniforms.offset.value.set(anchor.x-gap.x,anchor.y-gap.z)
  if(last){
   const delta=local(s.pos,last)
   for(const c of clouds.children){
    c.position.x+=delta.x;c.position.z+=delta.z
    if(Math.abs(c.position.x)>24500)c.position.x*=-.99
    if(Math.abs(c.position.z)>24500)c.position.z*=-.99
   }
  }
  last=s.pos
 }
 return update
}
