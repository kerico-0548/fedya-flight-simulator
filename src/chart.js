import {globe} from './earth'
import {angle,clamp,move,distance,bearing,rad} from './data'
export async function chart(canvas,route,flight){
 const map=await globe()
 if(!canvas.isConnected)return
 const w=canvas.width=800,h=canvas.height=340,c=canvas.getContext('2d')
 const points=[],stops=[]
 let lon=route[0].lon
 function push(p){
  lon+=angle(p.lon-lon)
  points.push({...p,lon})
 }
 push(route[0]);stops.push(points[0])
 route.slice(1).forEach((b,i)=>{
  const a=route[i],dist=distance(a,b),hdg=bearing(a,b)
  for(let j=1;j<80;j++)push(move(a,hdg,j*dist/80))
  push(b);stops.push(points.at(-1))
 })
 const bb=key=>[Math.min(...points.map(p=>p[key])),Math.max(...points.map(p=>p[key]))]
 const [north,south]=bb('lat'),[west,east]=bb('lon')
 const y0=(north+south)/2,x0=(west+east)/2,k=Math.max(.12,Math.cos(y0*rad))
 const zoom=Math.max((south-north)/(.54*h),(east-west)*k/(.69*w),.0014)
 const xy=p=>[(p.lon-x0)*k/zoom+w/2,h/2-(p.lat-y0)/zoom]
 const img=c.createImageData(w,h)
 for(let y=0;y<h;y++){
  const lat=y0+(h/2-y)*zoom
  const row=clamp(Math.round((90-lat)*15),0,2699)*5400
  for(let x=0;x<w;x++){
   const j=4*(y*w+x)
   const z=map[row+Math.floor((angle((x-w/2)*zoom/k+x0)+180)*15)]
   const shade=Math.min(z*.49,62)
   img.data[j]=z?30+shade:8;img.data[j+1]=z?69+shade:34;img.data[j+2]=z?79+shade:61;img.data[j+3]=255
  }
 }
 c.putImageData(img,0,0)
 c.fillStyle='#b0e6ff10'
 for(let i=0;i<800;i+=64){c.fillRect(0,i,w,1.3);c.fillRect(i,0,1.3,h)}
 c.lineWidth=4;c.strokeStyle='#59e3ff';c.beginPath()
 points.forEach(p=>c.lineTo(...xy(p)));c.stroke()
 c.font='bold 23px sans-serif';c.textAlign='center'
 stops.forEach((p,i)=>{
  let [x,y]=xy(p)
  c.beginPath();c.arc(x,y,9,0,7);c.fillStyle='#082237';c.fill();c.stroke()
  let textY=y+(i%2===0?-25:44)
  const width=c.measureText(p.code).width+18
  c.fillRect(x-width/2,textY-25,width,34)
  c.fillStyle='#fff';c.fillText(p.code,x,textY)
 })
 if(flight){
  let [x,y]=xy({...flight.pos,lon:x0+angle(flight.pos.lon-x0)})
  c.save();c.translate(clamp(x,22,w-22),clamp(y,22,h-22));c.rotate(flight.hdg*rad)
  c.beginPath();c.moveTo(0,-21);c.lineTo(15,18);c.lineTo(0,11);c.lineTo(-15,18);c.closePath()
  c.strokeStyle='#0c243c';c.stroke();c.fillStyle='#ffcb6b';c.fill();c.restore()
 }
}
