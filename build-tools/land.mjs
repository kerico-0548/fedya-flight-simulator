import {readFileSync} from "node:fs"
import sharp from "sharp"
const w=10800,h=5400,mask=Buffer.alloc(w*h)
for(const f of JSON.parse(readFileSync('.cache/land.json')).features){
 for(const polygon of f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates){
  const scan=new Map()
  for(const ring of polygon)for(let i=1;i<ring.length;i++){
   let [x1,y1]=ring[i-1],[x2,y2]=ring[i]
   y1=(90-y1)*30;y2=(90-y2)*30;x1=(x1+180)*30;x2=(x2+180)*30
   for(let y=Math.ceil(Math.min(y1,y2)-.5);y<Math.max(y1,y2)-.5;y++){
    if(!scan.has(y))scan.set(y,[])
    scan.get(y).push(Math.round(x1+(x2-x1)*(y+.5-y1)/(y2-y1)))
   }
  }
  for(const [y,x] of scan){
   x.sort((a,b)=>a-b)
   for(let i=1;i<x.length;i+=2) mask.fill(255,w*y+x[i-1],w*y+x[i])
  }
 }
}
await sharp(mask,{raw:{width:w,height:h,channels:1}}).resize(5400,2700).greyscale().png().toFile('public/land.png')
