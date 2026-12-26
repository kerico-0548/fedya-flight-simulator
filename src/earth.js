import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import {clamp,rad,angle} from './data.js'
let heights
export async function globe(){
 if(!heights)heights=gunzipSync(new Uint8Array(await(await fetch('./earth.bin')).arrayBuffer()))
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
 const ends=[a,b].map(p=>({...p,cos:Math.cos(p.lat*rad),cs:Math.cos(p.hdg*rad),sn:Math.sin(p.hdg*rad)}))
 return ({lat,lon})=>{
  const x=(angle(lon)+180)*15,y=clamp((90-lat)*15,0,2698.99)
  let i=Math.floor(x),j=Math.floor(y),k=i+j*5400,l=(i+1)%5400+j*5400
  const z=mix(mix(land[k],land[l],x-i),mix(land[k+5400],land[l+5400],x-i),y-j)
  const detail=value(x*14,y*14)-.5
  let h=z<.5?-5:Math.max(1,(z-1)*25+detail*Math.min(850,z*7)+Math.min(460,z*3)*(value(x*4,y*4)-.4)+13*value(x*42,y*42))
  for(const p of ends){
   let dz=(lat-p.lat)*111195
   if(Math.abs(dz)>18000)continue
   const dx=angle(lon-p.lon)*p.cos*111195
   const u=Math.abs(dx*p.cs-dz*p.sn),v=Math.max(0,Math.abs(dz*p.cs+dx*p.sn)-p.len/2)
   if(u>5000||v>15500)continue
   let f=clamp((Math.hypot(u,v)-950)/3300,0,1)
   h=mix(p.elev,h,f*f*(3-2*f))
   const r=clamp((u-350)/2600,0,1)
   if(v<12500)h=Math.min(h,p.elev+Math.max(0,v-300)*.034+r*4500)
  }
  return h
 }
}

