import {ic,btn,$,notify,safe,get,set} from './ui'
import {planes,dir,km,angle,clamp} from './data'
import {globe,terrain} from './earth'
import {GroundControl} from './ground'
import {radioPanel} from './radio'
import {Flight} from './physics'
import {makeView} from './view'
import './game.css'
import './deck.css'
import {geography,navigation} from './navigation'
import {panels} from './panels'
import {voices} from './audio'
export async function createGame({pref,job,leg,a,b,airports,approach,audio,googleKey,onEnd,onPause}){
 const host=$('#game'),plane=planes[job.plane]
 const [earth,geo]=await Promise.all([globe(),geography()])
 const state=new Flight(plane,a,b,job.wx,terrain(earth,a,b),pref.difficulty,job.manualHeight)
 const nav=navigation(state,earth,geo,airports)
 if(approach){state.final();state.trim=-3}
 state.ops=new GroundControl(state,pref.spawn!==1)
 state.flown=0
 const radio=voices(state)
 const cell=(title,id,sub)=>'<div class="readout"><label>'+title+'</label><b id="'+id+'"></b><span id="'+id+'Sub">'+sub+'</span></div>'
 host.innerHTML='<canvas id="overlay"></canvas><div class="bar">'+btn('pause','Pause','Пауза')+'<button id="ap">АП</button><button id="rate">×1</button><button id="comm" aria-label="Связь с диспетчером">'+ic('Headset')+'<span>Связь</span></button><button class="path" data-do="pause">'+safe(a.code)+ic('ArrowRight',14)+safe(b.code)+'</button><button id="skip" title="Перейти к посадке" aria-label="Перейти к посадке">'+ic('PlaneLanding')+'</button><button id="systems" aria-label="Системы самолёта">'+ic('SlidersHorizontal')+'</button><button id="cam" aria-label="Сменить камеру">'+ic('Camera')+'</button></div>'+
 '<div class="meters">'+cell('Скорость','speed','уз')+cell('Курс','heading','')+cell('Высота','alt','м')+'</div><div id="advice"></div><div id="approach" hidden></div>'+
 '<div class="controls"><div id="power"><span>Тяга</span><div class="rail"><i></i><b></b></div><strong>0%</strong></div><div id="switches"><button id="gear">'+ic('Disc3')+'Шасси</button><button id="flap">'+ic('ChevronsUp')+'Закр. 1</button><button id="brake">Тормоз</button></div><div class="steer"><div id="stick"><i></i></div><div id="rudder"><i></i></div></div></div>'
 host.insertAdjacentHTML('beforeend','<button id="mini" aria-label="Открыть мини-карту"><canvas width="260" height="260"></canvas><span></span></button><button id="mapKey" aria-label="Карта полёта">'+ic('Map')+'</button><section id="avionics" hidden></section>')
 let popup
 const view=await makeView(host,state,{...pref,...job},pref.quality,geo,nav,k=>popup.action(k),get('camera',1),googleKey)
 const sound=audio&&pref.sound?engine(audio,plane.gear):null
 const ac=new AbortController()
 const on=(el,type,fn)=>el.addEventListener(type,fn,{signal:ac.signal})
 let running=false,last=0,request=0,rate=1,keys={},acc=0,frame=0
 const ap=$('#ap'),speed=$('#speed'),heading=$('#heading'),alt=$('#alt'),tips=$('#advice'),lever=$('#power'),stick=$('#stick'),rudder=$('#rudder'),gear=$('#gear'),flap=$('#flap'),brake=$('#brake'),time=$('#rate')
 const throttle=lever.querySelector('strong'),level=$('.rail i'),knob=$('.rail b'),course=$('#headingSub'),vsi=$('#altSub')
 const setRate=n=>{rate=n;time.textContent='×'+n}
 const manual=()=>{if(state.auto){state.auto=false;setRate(1);state.brake=false;state.hold={hdg:null,ias:null,alt:null};state.trim=state.stage==='final'?-3:0}}
 const comm=radioPanel(host,state,manual)
 function toggle(){
  if(state.auto){manual();notify('Ручное управление');return}
  if(state.handover&&!state.ops.taxi)return notify(state.ground?'Режим «Эксперт» · Взлетите вручную':'Ручной заход ниже '+state.manualHeight+' м')
  if(!state.engine)return notify('Запустите двигатель в разделе «Системы»')
  state.auto=true;state.trim=0;state.spoilers=false;state.parking=false
  state.hold={hdg:null,alt:null,ias:null}
  if(!state.ground&&state.stage!=='final'&&state.dist<9000&&state.remaining>0&&Math.abs(state.rel.x)<1000)state.stage='final'
  notify(state.ops.taxi?'Автоматическое руление':'Автопилот ведёт самолёт')
 }
 popup=panels(host,state,nav,manual,toggle,job)
 $('#mini').onclick=$('#mapKey').onclick=()=>popup.action('map')
 $('#systems').onclick=()=>popup.action('sys')
 ap.onclick=toggle
 time.onclick=()=>{
  const steps=state.auto?[1,4,16,64,256]:[1,2,4]
  setRate(steps[(steps.indexOf(rate)+1)%steps.length])
  if(rate===4&&!state.auto)notify('С автопилотом доступно ускорение до ×256')
 }
 $('#cam').onclick=()=>{
  const mode=view.camera();set('camera',mode)
  notify(['Вид сзади','Из кабины','Левое крыло'][mode])
 }
 $('#skip').hidden=job.mission!==undefined
 $('#skip').onclick=()=>{if(job.mission===undefined&&!state.landed){final();notify('Заход на ВПП '+state.to.rwy)}}
 if(!plane.gear){gear.disabled=true;gear.title='Неубираемые шасси'}
 gear.onclick=()=>{if(!state.ground&&plane.gear){manual();state.gear=!state.gear}}
 flap.onclick=()=>{manual();state.flaps=(state.flaps+1)%3}
 function drag(el,down,release=()=>{}){
  let active=null
  on(el,'pointerdown',e=>{if(active!==null)return;active=e.pointerId;el.setPointerCapture(active);down(e,true)})
  on(el,'pointermove',e=>{if(active===e.pointerId)down(e,false)})
  for(const name of ['pointerup','lostpointercapture','pointercancel'])on(el,name,e=>{if(active===e.pointerId){active=null;release()}})
 }
 const fraction=(e,el,axis='x')=>{
  const r=el.getBoundingClientRect()
  return clamp(axis==='x'?(e.clientX-r.left)/r.width:(e.clientY-r.top)/r.height,0,1)
 }
 drag(lever,e=>{manual();state.throttle=1-fraction(e,$('.rail'),'y')})
 drag(stick,e=>{
  manual()
  const x=(fraction(e,stick)-.5)*2,y=(fraction(e,stick,'y')-.5)*2
  const d=Math.max(1,Math.hypot(x,y))
  state.stickX=x/d;state.stickY=(pref.invert?-y:y)/d
 },()=>{state.stickX=state.stickY=0})
 drag(rudder,e=>{manual();state.rudder=fraction(e,rudder)*2-1},()=>state.rudder=0)
 drag(brake,()=>{manual();state.brake=true},()=>state.brake=false)
 let prev
 drag($('.view'),(e,first)=>{
  if(!first)view.rotate(e.clientX-prev[0],e.clientY-prev[1])
  prev=[e.clientX,e.clientY]
 })
 const keyControl=()=>{
  state.stickX=(+!!keys.ArrowRight)-(+!!keys.ArrowLeft)
  state.stickY=((+!!keys.ArrowDown)-(+!!keys.ArrowUp))*(pref.invert?-1:1)
  state.rudder=(+!!keys.KeyD)-(+!!keys.KeyA)
  state.brake=!!keys.Space
 }
 on(window,'keydown',e=>{
  if(!running)return
  if(e.code==='Escape'&&comm.open){e.preventDefault();comm.close();return}
  if(e.code==='Escape'&&popup.open){e.preventDefault();popup.close();return}
  if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();onPause();return}
  if(['KeyW','KeyS','KeyA','KeyD','Space'].includes(e.code)||e.code.startsWith('Arrow')){
   e.preventDefault();manual();keys[e.code]=true;keyControl()
  }
  if(!e.repeat)({KeyR:$('#comm'),KeyC:$('#cam'),KeyG:gear,KeyF:flap,KeyM:ap,KeyN:$('#mini'),KeyB:$('#systems')})[e.code]?.click()
 })
 on(window,'keyup',e=>{if(running&&keys[e.code]){delete keys[e.code];keyControl()}})
 on(document,'visibilitychange',()=>{if(document.hidden&&running)onPause()})
 on(window,'blur',()=>{if(running)onPause()})
 function redraw(){
  const s=state
  speed.textContent=Math.round(s.ias)
  heading.textContent=dir(s.hdg)
  alt.textContent=Math.round(s.alt)+' м'
  const bearing=angle(s.course-s.hdg)
  course.textContent=(bearing< -4?'‹ ':'')+dir(s.course)+(bearing>4?' ›':'')+' · '+km(s.dist)
  vsi.textContent=(s.vs>0?'+':'')+s.vs.toFixed(1)+' м/с'
  const distanceToStrip=s.alt-s.to.elev
  const impending=s.manualHeight&&s.auto&&s.stage==='final'&&distanceToStrip<s.manualHeight+64
  tips.textContent=impending?'Примите управление · АП до '+s.manualHeight+' м':pref.hints||s.stalled?(s.auto?'АП · '+(s.ground?s.landed?'Торможение':'Взлёт':s.stage==='final'?'Заход на ВПП '+s.to.rwy:Object.values(s.hold).some(v=>v!==null)?'Заданный режим':'По маршруту в '+b.code):s.info):''
  tips.classList.toggle('warn',s.stalled||!!impending)
  $('#speedSub').textContent=s.phase||'уз'
  if(s.ops.taxi){
   const o=s.ops
   course.textContent=o.released?'A → A1 · ВПП '+s.from.rwy:'Стоянка '+(o.path.gate+1)
   tips.textContent=o.hint
   tips.classList.toggle('warn',o.waiting||o.offset>13)
   $('#speedSub').textContent='уз · РУЛЕНИЕ'
  }
  comm.draw()
  const landing=!s.ground&&s.remaining<5400&&s.remaining> -s.to.len&&Math.abs(s.rel.x)<500
  const ref=$('#approach')
  ref.hidden=!landing
  if(landing){
   const target=s.glide-s.alt
   ref.innerHTML='<span>'+Math.round(Math.max(0,distanceToStrip))+' м над ВПП</span><span class="'+(Math.abs(s.rel.x)>s.to.width*.3?'off':'')+'">Ось '+(s.rel.x>1?'← ':s.rel.x< -1?'→ ':'')+Math.round(Math.abs(s.rel.x))+' м</span><span class="'+(Math.abs(target)>14?'off':'')+'">Глисс. '+(target>3?'↑ ':target< -3?'↓ ':'')+Math.round(Math.abs(target))+' м</span>'
  }
  const pct=Math.round(s.throttle*100)+'%'
  throttle.textContent=pct;level.style.height=pct;knob.style.bottom=pct
  gear.classList.toggle('lit',s.gear);flap.classList.toggle('lit',s.flaps>0)
  flap.lastChild.nodeValue='Закр. '+s.flaps
  brake.classList.toggle('braking',s.brake)
  ap.classList.toggle('lit',s.auto)
  stick.firstChild.style.transform='translate('+s.stickX*94+'%,'+s.stickY*(pref.invert?-94:94)+'%)'
  rudder.firstChild.style.left=50+s.rudder*39+'%'
  sound?.update(s)
 }
 function loop(now){
  if(!running)return
  const dt=clamp((now-last)/1000,0,.15);last=now
  if(keys.KeyW||keys.KeyS)state.throttle=clamp(state.throttle+(keys.KeyW?1:-1)*dt*.48,0,1)
  acc+=dt*rate
  let i=0
  while(acc>=1/60&&i++<2400&&!state.end){
   state.step(1/60)
   state.flown+=state.gs/60;acc-=1/60
   if(state.auto&&state.manualHeight&&state.stage==='final'&&state.alt-state.to.elev<=state.manualHeight+75&&rate>1){setRate(1);acc=0}
   if(state.handoff){
    state.handoff=false;setRate(1);acc=0
    notify('Автопилот отключён · Управляйте вручную')
   }
   if(!state.auto&&rate>4)setRate(1)
   if(state.auto&&state.stage==='final'&&rate>16){setRate(16);acc=0}
   if(state.landed&&rate>4){setRate(4);acc=0}
  }
  radio.update()
  nav.draw(state,now)
  view.draw(state,dt)
  popup.draw(now)
  if(frame++%2===0||state.end)redraw()
  if(state.end){pause();onEnd(state);return}
  request=requestAnimationFrame(loop)
 }
 function pause(){
  popup.close();comm.close();running=false;cancelAnimationFrame(request)
  keys={};keyControl();sound?.mute();radio.pause()
 }
 function resume(){
  if(running)return
  radio.resume()
  running=true;last=performance.now();acc=0
  if(audio?.state==='suspended')audio.resume().catch(()=>{})
  request=requestAnimationFrame(loop)
 }
 function final(){
  radio.skip();nav.reset();state.final();state.ops.arrival();comm.close();setRate(1);acc=0
  if(!state.auto)state.trim=-3
 }
 return {state,final,pause,resume,dispose(){pause();radio.dispose();ac.abort();view.dispose();sound?.dispose();$('#notice').classList.remove('visible')}}
}
function engine(a,jet){
 const gain=a.createGain(),filter=a.createBiquadFilter(),noise=a.createBufferSource(),rotor=a.createOscillator(),v=a.createGain()
 gain.gain.value=0;gain.connect(a.destination)
 noise.buffer=a.createBuffer(1,a.sampleRate*3,a.sampleRate)
 const data=noise.buffer.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 noise.loop=true;noise.connect(filter);filter.connect(gain);filter.type='lowpass'
 rotor.type=jet?'sine':'triangle';rotor.connect(v);v.connect(gain);v.gain.value=jet?.076:.21
 rotor.start();noise.start()
 return {
  update(s){
   const t=a.currentTime
   filter.frequency.setTargetAtTime(190+s.rpm*(jet?960:310)+s.speed*2,t,.2)
   rotor.frequency.setTargetAtTime((jet?96:41)*(1+2.35*s.rpm),t,.18)
   gain.gain.setTargetAtTime((s.engine?.054:0)+.19*s.rpm+s.ias*.00019,t,.15)
  },
  mute(){gain.gain.setTargetAtTime(0,a.currentTime,.025)},
  dispose(){noise.stop();rotor.stop();gain.disconnect()}
 }
}
