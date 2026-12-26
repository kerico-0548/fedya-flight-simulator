import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import {angle,rad} from './data'
const bucket=(x,y)=>(x%120+120)%120+y*120
export async function layers(){
 const bytes=gunzipSync(new Uint8Array(await(await fetch('./layers.bin')).arrayBuffer()))
 const data=new Int16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/2)
 const grid=new Map()
 for(let p=0;p<data.length;){
  const type=data[p++],len=data[p++],x=data[p++],y=data[p++],start=p
  let a=0,b=0,w=500,s=500,e=-500,n=-500
  for(let i=0;i<len;i++){
   a+=data[p++];b+=data[p++]
   w=Math.min(w,x+a/1000);e=Math.max(e,x+a/1000)
   s=Math.min(s,y+b/1000);n=Math.max(n,y+b/1000)
  }
  const obj={type,len,x,y,start,cx:(w+e)/2,cy:(s+n)/2,h:(n-s)/2,b:(e-w)/2}
  for(let j=Math.floor(s/3);j<=Math.floor(n/3);j++)for(let i=Math.floor(w/3);i<=Math.floor(e/3);i++){
   const k=bucket(i,j)
   if(!grid.has(k))grid.set(k,[])
   grid.get(k).push(obj)
  }
 }
 return function raster(c,pos,size,nav=false){
  const W=c.canvas.width,scale=W/size*111195,ratio=Math.max(.02,Math.cos(pos.lat*rad))
  const dy=W/scale/2,dx=dy/ratio
  const paths=[new Path2D(),new Path2D(),new Path2D(),new Path2D()],seen=new Set()
  for(let j=Math.floor((pos.lat-dy)/3);j<=Math.floor((pos.lat+dy)/3);j++){
   for(let i=Math.floor((pos.lon-dx)/3);i<=Math.floor((pos.lon+dx)/3);i++){
    const items=grid.get(bucket(i,j))
    if(!items)continue
    for(const obj of items){
     if(seen.has(obj)||Math.abs(obj.cy-pos.lat)>dy+obj.h||Math.abs(angle(obj.cx-pos.lon))>dx+obj.b)continue
     if(size>600000&&Math.max(obj.b,obj.h)<dy*.005)continue
     seen.add(obj)
     const path=paths[obj.type]
     let x=angle(obj.x-pos.lon),y=pos.lat-obj.y,p=obj.start
     for(let k=0;k<obj.len;k++){
      x+=data[p++]/1000;y-=data[p++]/1000
      if(k===0)path.moveTo(W/2+x*scale*ratio,W/2+y*scale)
      else path.lineTo(W/2+x*scale*ratio,W/2+y*scale)
     }
     if(!obj.type||obj.type===3)path.closePath()
    }
   }
  }
  c.save()
  c.lineJoin='round';c.lineCap='round'
  c.fillStyle=nav?'#8f98856e':'#ff0000'
  c.fill(paths[0])
  c.fillStyle=nav?'#24648a':'#0000ff'
  c.fill(paths[3])
  c.lineWidth=nav?1.7:Math.max(1.7,85*W/size)
  c.strokeStyle=nav?'#4587b6':'#0000ff';c.stroke(paths[1])
  c.lineWidth=nav?(size>500000?.55:1.04):Math.max(1.09,36*W/size)
  c.strokeStyle=nav?'#d3bb866d':'#00ff00';c.stroke(paths[2])
  c.restore()
 }
}
