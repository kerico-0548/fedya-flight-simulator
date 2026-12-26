import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
const rows=[]
function reduce(a,start,end,out,tolerance){
 let [x,y]=a[start],[u,v]=a[end],dx=u-x,dy=v-y,len=dx*dx+dy*dy
 let limit=tolerance*tolerance,k=-1
 for(let j=start+1;j<end;j++){
  const mx=a[j][0]-x,my=a[j][1]-y
  const t=len?Math.min(1,Math.max(0,(mx*dx+my*dy)/len)):0
  const error=(mx-dx*t)**2+(my-dy*t)**2
  if(error>limit){limit=error;k=j}
 }
 if(k>=0){reduce(a,start,k,out,tolerance);reduce(a,k,end,out,tolerance)}
 else out.push(a[end])
}
for(const [type,tag] of ['urban_areas','rivers_lake_centerlines','roads','lakes'].entries()){
 const {features}=JSON.parse(readFileSync('.cache/'+tag+'.geojson'))
 for(const {properties:p,geometry:{type:kind,coordinates:c}} of features){
  if(type===2&&p.featurecla!=='Road')continue
  const area=type===0||type===3
  const paths=area?(kind==='Polygon'?[c[0]]:c.map(g=>g[0])):(kind==='LineString'?[c]:c)
  for(const path of paths){
   const out=[path[0]]
   reduce(path,0,path.length-1,out,type===0?.0035:type===3?.0016:.0025)
   if(out.length<(area?4:2))continue
   const x=Math.floor(out[0][0]),y=Math.floor(out[0][1])
   let px=0,py=0
   rows.push(type,out.length,x,y)
   for(let [lon,lat] of out){
    const u=Math.round((lon-x)*1000),v=Math.round((lat-y)*1000)
    if(Math.abs(u-px)>32767||Math.abs(v-py)>32767)throw Error('segment too long')
    rows.push(u-px,v-py);px=u;py=v
   }
  }
 }
}
writeFileSync('public/layers.bin',gzipSync(new Int16Array(rows),{level:9}))
