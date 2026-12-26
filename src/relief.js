import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import {clamp} from './data.js'
// Local DEMs share one small download. Decode only the regions on this route.
export function unpack(bytes){
 const data=gunzipSync(bytes)
 const end=data.indexOf(10)
 const {size,index,step,scale}=JSON.parse(new TextDecoder().decode(data.subarray(0,end)))
 const start=(end+2)&~1,half=(size-1)/2
 return function region(id){
  if(!Object.hasOwn(index,id))return
  const values=new Int16Array(data.buffer,data.byteOffset+start+2*index[id]*size*size,size*size).slice()
  for(let i=0;i<values.length;i++)if(i%size)values[i]+=values[i-1]
  return (dx,dz,base)=>{
   const u=dx/step+half,v=half-dz/step
   const x=Math.floor(u),y=Math.floor(v)
   if(x<0||x>=size-1||y<0||y>=size-1)return base
   const k=y*size+x,r=u-x,t=v-y
   const h=((1-r)*values[k]+r*values[k+1])*(1-t)+((1-r)*values[k+size]+r*values[k+size+1])*t
   const f=clamp(Math.min(u,v,size-1-u,size-1-v)/24,0,1)
   return base+((h<.24?-5:h*scale)-base)*f*f*(3-2*f)
  }
 }
}
