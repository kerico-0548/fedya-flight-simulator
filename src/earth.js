import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import {clamp,rad,angle} from './data.js'
import {unpack} from './relief.js'
let heights
export async function globe(){
 if(!heights){
  const read=async n=>new Uint8Array(await(await fetch('./'+n+'.bin')).arrayBuffer())
  const [base,relief]=await Promise.all([read('earth'),read('relief')])
  heights=gunzipSync(base)
  heights.region=unpack(relief)
 }
 return heights
}
export function random(seed=24){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
const mix=(x,y,n)=>x+(y-x)*n
const noise=(x,y)=>{let n=Math.imul(x,3984919)^Math.imul(y,374761393);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296}
function value(x,y){
 let a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b
 u=u*u*(3-2*u);v=v*v*(3-2*v)
 return mix(mix(noise(a,b),noise(a+1,b),u),mix(noise(a,b+1),noise(a+1,b+1),u),v)
}
export function terrain(land,a,b){
 const ends=[a,b].map(p=>({...p,detail:land.region?.(p.id),cos:Math.cos(p.lat*rad),cs:Math.cos(p.hdg*rad),sn:Math.sin(p.hdg*rad)}))
 return ({lat,lon})=>{
  const x=(angle(lon)+180)*15,y=clamp((90-lat)*15,0,2698.99)
  let i=Math.floor(x),j=Math.floor(y),k=i+j*5400,l=(i+1)%5400+j*5400
  const z=mix(mix(land[k],land[l],x-i),mix(land[k+5400],land[l+5400],x-i),y-j)
  const rough=Math.min(1,z*.0145)
  let h=-5
  if(z>.52){
   // Warp ridgelines at three scales. Broad relief follows the global height field.
   const ax=x+(value(y*2,x*2)-.5)*.177,ay=y+(value(x*2+71,y*2)-.5)*.177
   const ridge=1-2*Math.abs(value(ax*4.85,ay*4.85)-.5)
   const folds=1-2*Math.abs(value(ax*12.7,ay*12.7)-.5)
   h=Math.max(1,(z-1)*25+rough*(362*(ridge-.48)+158*(folds-.5)+67*(value(x*33,y*33)-.47))+5*value(x*54,y*54))
  }
  for(const p of ends)if(p.detail){
   const dz=(lat-p.lat)*111195
   if(Math.abs(dz)>36000)continue
   const dx=angle(lon-p.lon)*p.cos*111195
   if(Math.abs(dx)>36000)continue
   h=p.detail(dx,dz,h)
   if(h>110)h+=Math.min(.022*h,64)*(value(x*38,y*38)-.5)
  }
  for(const p of ends){
   const dz=(lat-p.lat)*111195
   if(Math.abs(dz)>18000)continue
   const dx=angle(lon-p.lon)*p.cos*111195
   const u=Math.abs(dx*p.cs-dz*p.sn),v=Math.max(0,Math.abs(dz*p.cs+dx*p.sn)-p.len/2)
   if(u>5000||v>15500)continue
   let f=clamp((Math.hypot(u,v)-590)/(p.detail?1420:2930),0,1)
   h=mix(p.elev,h,f*f*(3-2*f))
   const r=clamp((u-350)/2600,0,1)
   if(v<14900){
    const limit=p.elev+Math.max(0,v-300)*.034+r*r*4500
    h=mix(Math.min(h,limit),h,clamp((v-11800)/3100,0,1))
   }
  }
  return h
 }
}

