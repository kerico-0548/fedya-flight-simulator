import {move} from './data.js'
// The music uses a streaming media element so phones do not decode a four-minute
// PCM buffer into memory. Short radio clips share the engine's AudioContext.
const music=new Audio('./audio/menu.mp3')
music.preload='none'
music.loop=true
music.volume=.36
let context,menu=true,started=false,preferences,radio=null
const buffers=new Map()
function track(){
 if(menu&&started&&preferences?.sound&&preferences.music&&!document.hidden){
  if(music.paused)music.play().catch(()=>{})
 }else music.pause()
}
function gesture(){
 started=true
 track()
}
export function audioSettings(pref){
 preferences=pref
 track()
}
document.addEventListener('pointerup',gesture,{passive:true})
document.addEventListener('keydown',gesture)
document.addEventListener('visibilitychange',track)
function silence(){
 if(radio){
  radio.onended=null
  radio.stop()
  radio.disconnect()
  radio=null
 }
}
export function menuAudio(){
 silence()
 menu=true
 track()
}
export function flightAudio(){
 menu=false
 track()
 silence()
 if(!preferences.sound||!window.AudioContext)return
 context??=new AudioContext()
 if(context.state==='suspended')context.resume().catch(()=>{})
 if(preferences.radio)for(const name of ['tower','mayday','terrain']){
  if(!buffers.has(name))buffers.set(name,fetch('./audio/'+name+'.mp3').then(r=>r.arrayBuffer()).then(b=>context.decodeAudioData(b)).catch(()=>null))
 }
 return context
}
export function voices(s){
 let active=false,serial=0,welcome=!s.ground,nextWarning=0,lastCheck=-1,mayday=false
 async function speak(name){
  if(!preferences.sound||!preferences.radio||!context||menu)return
  const token=++serial
  const buffer=await buffers.get(name)
  if(!buffer||menu||serial!==token||(!active&&name!=='mayday'))return
  silence()
  const src=context.createBufferSource()
  src.buffer=buffer
  src.connect(context.destination)
  radio=src
  src.onended=()=>{src.disconnect();if(radio===src)radio=null}
  src.start()
 }
 function update(){
  if(!active)return
  if(!welcome&&s.ops.cleared){welcome=true;if(s.ground&&!s.landed)speak('tower')}
  if(s.end&&!s.end.ok&&/рельеф|вне полосы|Жёсткая|хвост|крыла|Шасси/.test(s.end.reason)&&!mayday){
   mayday=true;speak('mayday');return
  }
  if(s.ground||s.end||s.time-lastCheck<.28)return
  lastCheck=s.time
  const lined=s.remaining>-s.to.len&&s.remaining<7500&&Math.abs(s.rel.x)<70&&s.gear&&s.agl>=(s.glide-s.to.elev)*.48-6
  const now=performance.now()
  if(now<nextWarning)return
  if(!mayday&&((s.stalled&&s.agl<240&&s.vs< -10)||(!s.engine&&s.vs< -6&&s.agl<190))){
   mayday=true;speak('mayday');nextWarning=now+8000
  }else if(!lined&&(s.vs<-2||s.agl>45)&&s.agl<1250){
   const ahead=move(s.pos,s.track,Math.max(s.gs,10)*7)
   if(s.alt+s.vs*7<s.terrain(ahead)+26){
    speak('terrain');nextWarning=now+14000
   }
  }
 }
 return {update,resume(){active=true},skip(){serial++;silence();welcome=true;mayday=false;nextWarning=0},pause(){active=false;if(!s.end){serial++;silence()}},dispose(){serial++;active=false;silence()}}
}
