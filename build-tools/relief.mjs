// Bake small local heightfields, in metres above mean sea level, from Terrarium tiles.
// Each region covers a 72 x 72 km square with samples at 250 m intervals.
// Network is used only at build time. Credits and data sources are in terrain.txt.
import sharp from 'sharp'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {airport,rad} from '../src/data.js'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
const ids=('LOWI LSGG LSZH LFML LFMN URSS URMM UGTB UAAA ENBR NZQN NZCH PHNL PHOG PHTO LPMA TNCM VHHH KSFO KLAX KSEA KLAS KPDX RJTT RJBB RJAA LTFM UUEE ULLI UUDD OMDB OTHH EDDF EDDM EGLL LFPG KJFK EHAM YSSY WSSS BIKF LIRF LIPZ UWKD UBBB OMAA LTAI UUDL VNLK VNKT LDSP LOWW ZBAA ZSPD '+
 'KSQL KPAO URML ENGM YMML TJSJ LPPT UUWW UUBW USSS UNNT URKK URKA URMG UMMS UWUU UWWW UGEE UFA UUBC UWGG USPP URRP URWW USRR UCFM UTTT UKBB UUEW UNKL UHHH UIII UHWW UMKK ULMM ULAA UUOB UWPS URMT '+
 'LEBL LEMD LGAV LCLK EGKK KBFI CYYZ CYVR KDEN KASE KLGA KEWR VTBS WMKK RKSI ZGGG NZAA LEBB LSGS LOWS LFLB LDZA LGKR LFMK LEMG').split(' ')
const db=new Map(JSON.parse(readFileSync('public/airports.json')).map(row=>[row[0],airport(row)]))
const size=289,half=(size-1)/2,step=250,zoom=9,W=256*2**zoom
const regions=ids.map(id=>db.get(id)).filter(Boolean)
const cache='.cache/terrarium'
mkdirSync(cache,{recursive:true})
const pixels=new Map()
const xy=(a,i,j)=>{
 const lat=a.lat-(j-half)*step/111195
 const lon=a.lon+(i-half)*step/(111195*Math.cos(a.lat*rad))
 return [(lon+180)/360*W-.5,(1-Math.asinh(Math.tan(lat*rad))/Math.PI)*W/2-.5]
}
const tiles=new Set()
for(const a of regions){
 const [x0,y0]=xy(a,0,0),[x1,y1]=xy(a,size-1,size-1)
 for(let y=Math.floor(y0/256);y<=Math.floor((y1+1)/256);y++)for(let x=Math.floor(x0/256);x<=Math.floor((x1+1)/256);x++)tiles.add(x+'/'+y)
}
const keys=[...tiles],failures=[]
console.log(regions.length,'airports',keys.length,'tiles')
const run=promisify(execFile)
const path=k=>cache+'/'+k.replace('/','-')+'.png'
let count=0
async function download(){
 while(keys.length){
  const k=keys.shift(),dst=path(k)
  try{
   if(!existsSync(dst))await run('curl.exe',['-sSfL','--max-time','60','--retry','2','-o',dst,'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'+zoom+'/'+k+'.png'])
   const bytes=await sharp(dst).removeAlpha().raw().toBuffer()
   if(bytes.length!==196608)throw Error('Incorrect size')
   pixels.set(k,bytes)
  }catch(e){failures.push(k);console.warn(k,e.message.slice(0,120))}
  if(++count%40===0)console.log(count)
 }
}
await Promise.all(Array.from({length:6},download))
function elev(x,y){
 const b=pixels.get((x>>8)+'/'+(y>>8))
 const i=3*((x&255)+256*(y&255))
 return b[i]*256+b[i+1]+b[i+2]/256-32768
}
function sample(a,i,j){
 const [u,v]=xy(a,i,j),x=Math.floor(u),y=Math.floor(v)
 const l=u-x,t=v-y
 return (elev(x,y)*(1-l)+elev(x+1,y)*l)*(1-t)+(elev(x,y+1)*(1-l)+elev(x+1,y+1)*l)*t
}
const index={},output=[]
for(const a of regions){
 const plane=new Int16Array(size*size)
 let p=0
 try{
  for(let j=0;j<size;j++){
   let prev=0
   for(let i=0;i<size;i++){
    const height=sample(a,i,j)
    const h=height<=0?0:Math.max(1,Math.round(height/3))
    plane[p++]=h-prev;prev=h
   }
  }
 }catch{console.log('Incomplete',a.id);continue}
 index[a.id]=output.length
 output.push(Buffer.from(plane.buffer))
}
if(output.length<54)throw Error('Insufficient terrain coverage')
const meta=Buffer.from(JSON.stringify({index,size,step,scale:3})+'\n')
if(meta.length%2)output.unshift(Buffer.from([32]))
output.unshift(meta)
const result=gzipSync(Buffer.concat(output),{level:9})
writeFileSync('public/relief.bin',result)
console.log('regions',Object.keys(index).length,'bytes',result.length,'failed tiles',failures.length)
