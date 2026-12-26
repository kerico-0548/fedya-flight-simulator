import * as T from 'three'
import {random} from './earth.js'
import {local,angle,clamp,rad,distance} from './data.js'

// Nearby settlements share the same coordinates on the navigation display and ground.
export function nearbyCities(geo,pos,range){
 const latRange=range/111195,lonRange=latRange/Math.max(.01,Math.cos(pos.lat*rad))
 const cities=[]
 for(const point of geo.cities){
  if(Math.abs(point.lat-pos.lat)>latRange||Math.abs(angle(point.lon-pos.lon))>lonRange)continue
  const d=distance(pos,point)
  if(d<range)cities.push({...point,d,size:clamp(Math.sqrt(point.pop)*4.7,580,20700)})
 }
 return cities.sort((a,b)=>a.d-a.size-(b.d-b.size))
}
export function buildings(root,items,hour){
 const cube=new T.BoxGeometry(1,1,1),matrix=new T.Object3D()
 const lit=hour===3?1:hour===2?.35:0
 const facade=new T.MeshLambertMaterial()
 // Window positions use real dimensions so storeys stay consistent between instances.
 facade.onBeforeCompile=shader=>{
  shader.uniforms.nightLevel={value:lit}
  shader.vertexShader='varying vec3 buildingCoord; varying float roof; varying float randKey;\n'+shader.vertexShader
   .replace('#include <begin_vertex>',`#include <begin_vertex>
   vec3 meter=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   buildingCoord=(position+.5)*meter;roof=normal.y;
   randKey=fract(dot(instanceMatrix[3].xz,vec2(.123,.531)));
   if(abs(normal.z)<.1)buildingCoord.x=buildingCoord.z;`)
  shader.fragmentShader='varying vec3 buildingCoord;varying float roof;varying float randKey;uniform float nightLevel;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    vec2 win=buildingCoord.xy/vec2(2.95,3.35);
    vec2 edge=abs(fract(win)-.5);
    float windowMask=1.-smoothstep(.31,.36,max(edge.x,edge.y*(randKey>.74?.82:1.13)));
    float rnd=fract(sin(dot(floor(win),vec2(32.4,78.16))+randKey*44.)*137.1);
    float dist=length(vViewPosition);
    float fac=1.-smoothstep(530.,4800.,dist);
    if(roof<.1){
     vec3 glassCol=vec3(.039,.089,.129)*(.64+.82*rnd);
     diffuseColor.rgb=mix(diffuseColor.rgb,glassCol,mix(.37,windowMask,fac));
     float floorline=step(.939,fract(win.y));
     diffuseColor.rgb*=1.-fac*floorline*.38;
    }else{
     diffuseColor.rgb*=.72+.35*randKey;
     vec2 hv=abs(fract(buildingCoord.xz/15.)-.5);
     diffuseColor.rgb*=1.-step(max(hv.x,hv.y),.12)*.56;
    }`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    if(roof<.1)totalEmissiveRadiance+=nightLevel*vec3(1.,.51,.19)*mix(.044*randKey,windowMask*step(.79,rnd),fac);`)
 }
 const block=new T.InstancedMesh(cube,facade,items.length)
 items.forEach(([x,y,z,w,h,d,color,rot=0],i)=>{
  matrix.position.set(x,y+h/2,z);matrix.rotation.y=rot
  matrix.scale.set(w,h,d);matrix.updateMatrix()
  block.setMatrixAt(i,matrix.matrix);block.setColorAt(i,new T.Color(color))
 })
 root.add(block)
 return block
}

const paints=[0x9ca7ac,0xacc4cf,0xc0ad99,0xe4d6bb,0xb49684,0x777e84,0x789aae,0xe1e0d9,0x9e877b]
export function cityscape(scene,state,geo,hour,quality){
 let anchor
 const clusters=new Map()
 function create(p){
  const root=new T.Group()
  const rand=random(Math.round((p.lat+p.lon)*1e5))
  const n=[300,740,1370][quality]
  const floor=[],radius=Math.min(4900,p.size)
  const X=111195*Math.max(.015,Math.cos(p.lat*rad))
  const strips=[state.from,state.to].filter(a=>distance(a,p)<radius+6000)
  for(let i=0;i<n;i++){
   const r=(.038+rand()**1.25)*radius,theta=rand()*6.283
   const x=Math.round(Math.sin(theta)*r/52)*52,z=Math.round(Math.cos(theta)*r/56)*56
   const pt={lat:p.lat-z/111195,lon:p.lon+x/X}
   const height=state.terrain(pt)
   if(height<0||strips.some(a=>{const rel=local(a,pt,a.axis);return Math.abs(rel.x)<1050&&Math.abs(rel.z)<a.len/2+3100}))continue
   const w=17+rand()*29,d=16+rand()*31,h=(7+rand()**2*46+Math.exp(-r/540)*rand()**2*190)*clamp(p.size/8300,.31,1)
   floor.push([x,height-13,z,w,h+13,d,paints[Math.floor(rand()*paints.length)]])
   if(h>85)floor.push([x,height+h,z,w*.65,7+rand()*12,d*.65,0x8497a4])
  }
  if(floor.length)buildings(root,floor,hour)
  scene.add(root)
  return root
 }
 function discard(root){
  scene.remove(root)
  root.traverse(o=>{if(o.isInstancedMesh){o.geometry.dispose();o.material.dispose();o.dispose()}})
 }
 return s=>{
  if(!anchor||distance(anchor,s.pos)>5800){
   anchor={...s.pos}
   const keep=new Set()
   const near=nearbyCities(geo,anchor,28700).slice(0,quality+1)
   for(const p of near){
    const key=p.lat+':'+p.lon
    keep.add(key)
    if(!clusters.has(key))clusters.set(key,{p,root:create(p)})
   }
   for(const [key,c] of clusters)if(!keep.has(key)){discard(c.root);clusters.delete(key)}
  }
  for(const {root,p} of clusters.values()){
   const delta=local(s.pos,p)
   root.position.set(delta.x,0,delta.z)
  }
 }
}
