import * as T from 'three'
import {clamp,local,rad,distance} from './data'
import {random} from './earth'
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
function farmland(){
 const rand=random()
 return canvasTexture(1024,1024,(ctx,w,h)=>{
  ctx.fillStyle='#677352';ctx.fillRect(0,0,w,h)
  const colors=['#5f7644','#596539','#7d824e','#606d40','#455c31','#8b8b51','#85754a','#395537','#505f30','#60633c']
  for(let i=0;i<380;i++){
   let x=rand()*w,y=rand()*h,ww=30+rand()*110,hh=rand()*90+20
   ctx.fillStyle=colors[Math.floor(rand()*colors.length)]
   ctx.fillRect(x,y,ww,hh)
   ctx.fillStyle='#00000015'
   for(let j=1;j<hh;j+=3)ctx.fillRect(x,y+j,ww,1)
  }
  for(let j=0;j<68;j++){
   let x=rand()*w,y=rand()*h
   for(let i=0;i<380;i++){
    ctx.fillStyle=i%2?'#203f2bcc':'#3e5229bc'
    ctx.fillRect(x,y,6,6);x+=rand()*14-7;y+=rand()*14-7
   }
  }
  for(let i=0;i<12;i++){
   let x=rand()*w,y=rand()*h
   ctx.save();ctx.translate(x,y);ctx.rotate(i*.82)
   ctx.fillStyle='#b8b49f';ctx.fillRect(-620,0,1240,1.3)
   for(let j=0;j<125;j++){
    ctx.fillStyle=['#7b695d','#a89572','#aaa290','#aa8261'][j%4]
    ctx.fillRect(rand()*188-94,rand()*65-35,3+rand()*4,5)
   }
   ctx.restore()
  }
  const pixels=ctx.getImageData(0,0,w,h)
  for(let i=0;i<pixels.data.length;i+=4){
   let d=(rand()-.5)*53
   for(let k=0;k<3;k++)pixels.data[i+k]+=d
  }
  ctx.putImageData(pixels,0,0)
 },true)
}
const fbm=`
uniform sampler2D noiseMap;
float n(vec2 p){return texture2D(noiseMap,p/256.).r;}
float f(vec2 p){return .5*n(p)+.25*n(p*2.08)+.15*n(p*4.17)+.07*n(p*8.4)+.03*n(p*17.3);}
`
export function landscape(scene,state,hour,wx,quality,worldData){
 const cities=cityscape(scene,state,worldData,hour,quality)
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
 const fog=wet?10500:hour===3?37000:53000
 scene.fog=new T.FogExp2(new T.Color().copy(horizon).convertSRGBToLinear(),1.42/fog)
 const noise=new T.DataTexture(Uint8Array.from({length:65536},()=>rand()*255),256,256,T.RedFormat)
 noise.magFilter=noise.minFilter=T.LinearFilter;noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.needsUpdate=true
 const layerCanvas=document.createElement('canvas')
 layerCanvas.width=layerCanvas.height=[768,1280,1792][quality]
 const layerContext=layerCanvas.getContext('2d')
 const region=new T.CanvasTexture(layerCanvas)
 const uniforms={region:{value:region},regionShift:{value:new T.Vector2()},globe:{value:globe},noiseMap:{value:noise},sun:{value:sun},haze:{value:horizon},zenith:{value:sRGB(blue).lerp(horizon,wet?.65:0)},day:{value:intensity},cloud:{value:[.56,.36,.25,.49][wx]},t:{value:0},fogD:{value:fog},landMap:{value:farmland()},offset:{value:new T.Vector2()}}
 const sky=new T.Mesh(new T.SphereGeometry(68000,32,20),new T.ShaderMaterial({
  uniforms,depthWrite:false,side:T.BackSide,
  vertexShader:`varying vec3 dir;void main(){ dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:fbm+`
  varying vec3 dir;uniform vec3 zenith,haze,sun;uniform float day,cloud,t;
  void main(){
   vec3 d=normalize(dir);float y=max(.001,d.y);
   vec3 color=mix(haze,zenith,pow(smoothstep(-.02,.52,d.y),.52));
   float g=max(0.,dot(d,sun));
   vec3 light=mix(vec3(.72,.86,1.),vec3(1.,.75,.41),day);
   color+=light*(pow(g,14.)*.2+pow(g,430.)*.57+smoothstep(.99983,.99991,g));
   if(day<.2)color+=step(.998,n(floor(d.xz*1900.)+.5))*smoothstep(.05,.3,y);
   vec2 st=d.xz/(y+.04)*1.95+vec2(.004*t,2.);
   float c=f(st);float cover=smoothstep(cloud-.02,cloud+.21,c)*smoothstep(.012,.14,y);
   vec3 shade=mix(vec3(.62,.67,.76)*day,vec3(1.,.979,.93)*sqrt(day),clamp(.65+(f(st+sun.xz*.19)-c)*5.,0.,1.));
   color=mix(color,shade+light*pow(g,14.)*.44,cover*.92);
   gl_FragColor=vec4(color,1.);
  }`
 }))
 sky.renderOrder=-2;sky.frustumCulled=false;scene.add(sky)
 const N=[94,148,204][quality],geo=new T.PlaneGeometry(1,1,N,N)
 geo.rotateX(-Math.PI/2)
 const coords=new T.BufferAttribute(new Float32Array((N+1)**2*3),3);geo.setAttribute('locationInfo',coords)
 const ground=new T.Mesh(geo,new T.ShaderMaterial({
  uniforms,side:T.DoubleSide,
  vertexShader:`attribute vec3 locationInfo;varying vec3 info;varying vec3 wp;varying vec3 norm;
  void main(){info=locationInfo;wp=(modelMatrix*vec4(position,1.)).xyz;norm=normal;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
  fragmentShader:fbm+`
   varying vec3 info;varying vec3 wp;varying vec3 norm;uniform sampler2D globe;uniform sampler2D landMap;uniform sampler2D region;uniform vec2 regionShift;uniform vec2 offset;
   uniform vec3 haze,sun;uniform float fogD,t,day;
   void main(){
    vec2 p=wp.xz+offset;
    float d=distance(wp,cameraPosition);
    float h=wp.y;
    vec3 col;
    vec3 realColor=texture2D(globe,info.xy).rgb;
    if(h< -1.){
     float wave=n(p*vec2(.04,.22)+t*.57);
     float wave2=n(p*vec2(.16,.033)-t*.32);
     vec3 w=normalize(vec3(.15*(wave-.5),1.,.16*(wave2-.5)));
     vec3 reflection=reflect(normalize(wp-cameraPosition),w);
     float gl=pow(max(.0,dot(reflection,sun)),168.);
     float shallows=smoothstep(-5.4,-1.,h);
     col=mix(vec3(.03,.17,.265),vec3(.07,.49,.5),shallows)+vec3(.039,.072,.089)*(wave+wave2);
     col=mix(col,haze,.28*pow(1.-abs(reflection.y),7.))+gl*vec3(1.,.84,.49);
     col+=vec3(.59,.69,.66)*smoothstep(-2.,-1.,h)*wave;
    }else{
     vec2 st=mat2(.915,-.403,.403,.915)*p;
     vec2 uv=st*.00022+vec2(f(p*.00035),n(p*.00019))*.127;
     vec3 base=pow(texture2D(landMap,uv).rgb,vec3(.45));
     float shrub=n(p*.175);
     float detail=n(st*.82)*.45+shrub*.32+n(p*2.7)*.23;
     float forest=smoothstep(.43,.64,f(p*.00074)+.13*(shrub-.5));
     float canopy=n(p*.103)*.45+n(p*.032)*.55;
     col=mix(base,vec3(.128,.248,.135)*(.53+.88*canopy),forest);
     float desert=smoothstep(.01,.19,realColor.r-realColor.g);
     col=mix(col,vec3(.68,.53,.355)*(.63+.62*f(st*.0011)),desert);
     float rugged=max(smoothstep(430.,2150.,h),smoothstep(.018,.21,1.-norm.y));
     col=mix(col,vec3(.31,.304,.278)*(.47+canopy),rugged);
     col=mix(col,vec3(.90,.92,.966),max(smoothstep(2200.,3180.,h+640.*(canopy-.4)),smoothstep(.69,.93,min(realColor.r,realColor.b))));
     vec2 localUV=(wp.xz-regionShift)*vec2(1.,-1.)/48000.;
     float inside=1.-smoothstep(.415,.5,max(abs(localUV.x),abs(localUV.y)));
     vec3 atlas=texture2D(region,localUV+.5).rgb*inside;
     float built=smoothstep(.04,.74,mix(info.z,atlas.r,inside*.92)+(n(p*.00132)-.5)*.36);
     vec2 grid=p+vec2(n(p*.00027),n(p*.00047))*650.;
     vec2 road=abs(fract(grid/vec2(180.,125.))-.5);
     float street=smoothstep(.455,.49,max(road.x,road.y));
     float houses=n(floor(p/vec2(18.,13.))+.5);
     vec3 urban=mix(vec3(.475,.457,.43)*(.74+houses*.52),vec3(.25,.256,.243),street);
     urban=mix(urban,vec3(.14,.253,.164),smoothstep(.59,.83,n(p*.0023)));
     col=mix(col,urban,built*(1.-rugged*.84)*.89);
     col=mix(col,realColor*1.14,smoothstep(600.,18800.,d)*.58);
     col=mix(col,vec3(.045,.209,.287),smoothstep(.19,.74,atlas.b));
     col=mix(col,vec3(.41,.389,.353),smoothstep(.12,.87,atlas.g));
     col*=.67+.78*max(0.,dot(normalize(norm),sun));
     col*=1.+(.74*detail-.37)*(1.-smoothstep(150.,2750.,d));
     col*=.78+.38*f(p*.00053+t*.0015);
     if(day<.25)col+=vec3(3.4,1.72,.47)*(built*(step(.82,houses)+street*.39)+atlas.g*.64);
    }
    float k=d/fogD;
    col*=mix(vec3(.28,.35,.55),vec3(1.11,1.04,.99),day);
    gl_FragColor=vec4(mix(col,haze,1.-exp(-2.7*k*k-.48*k)),1.);
   }`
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
 for(let i=0;i<([8,18,26,10][wx]);i++){
  let x=rand()*44000-22000,z=rand()*44000-22000,y=wet?1100:2300+rand()*1800
  for(let j=0;j<5;j++){
   const ob=new T.Sprite(sprite)
   ob.position.set(x+rand()*2500,y+rand()*500,z+rand()*1500);ob.scale.set(2400+rand()*1850,1480+rand()*1350,1)
   clouds.add(ob)
  }
 }
 scene.add(clouds)
 let origin,anchor=new T.Vector2(),last,regionCenter
 const spacing=i=>{const u=(2*i/N-1);return u*6540+u**5*51000}
 function update(s,camera){
  cities(s)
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
   coords.needsUpdate=true;a.needsUpdate=true;geo.computeVertexNormals()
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
