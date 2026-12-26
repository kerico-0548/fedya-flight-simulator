import {ic,safe} from './ui'
import {dir} from './data'
import './radio.css'

export function radioPanel(host,s,manual){
 const ops=s.ops,button=host.querySelector('#comm')
 host.insertAdjacentHTML('beforeend','<section id="atc" hidden><div class="avBox"><div class="atcHead">'+ic('RadioTower',22)+'<strong></strong><button id="atcClose" aria-label="Закрыть связь">'+ic('X')+'</button></div><div class="frequency"></div><div id="transcript" aria-live="polite"></div><div class="atcActions"><button id="transmit"></button><button id="metar">'+ic('Wind',17)+'Ветер</button><button id="sequence">'+ic('Plane',17)+'Трафик</button></div><button id="toStand">Вернуться на стоянку</button></div></section>')
 const pop=host.querySelector('#atc'),$=k=>pop.querySelector(k)
 const close=()=>pop.hidden=true
 let last
 const draw=()=>{
  const ready=ops.taxi&&(!ops.released||!ops.cleared&&ops.path.hold-ops.d<45)||!s.ground&&s.dist<35000&&!ops.landing
  button.classList.toggle('call',ready)
  if(pop.hidden)return
  const a=ops.field,t=s.tookOff?ops.inbound:ops.out
  $('strong').textContent=a.code+' · '+ops.channel
  $('.frequency').textContent='ФЕДЯ 4356    /    ВПП '+a.rwy+'    /    '+dir(a.axis)+'    /    '+(t.busy?'ЗАНЯТА':'СВОБОДНА')
  $('#transmit').textContent=ops.request
  $('#toStand').hidden=!ops.taxi||!ops.released
  if(last===ops.log.at(-1))return
  last=ops.log.at(-1)
  const log=$('#transcript')
  log.innerHTML=ops.log.map(({source,message,pilot,time})=>'<div class="'+(pilot?'pilot':'tower')+'"><small>'+safe(source)+' · '+Math.floor(time/60)+':'+String(time%60).padStart(2,'0')+'</small>'+safe(message)+'</div>').join('')
  log.scrollTop=log.scrollHeight
 }
 button.onclick=()=>{pop.hidden=false;last=null;draw()}
 pop.onclick=e=>{if(e.target===pop)close()}
 $('#atcClose').onclick=close
 $('#transmit').onclick=()=>{ops.contact();draw()}
 $('#metar').onclick=()=>{ops.weather();draw()}
 $('#sequence').onclick=()=>{ops.report();draw()}
 $('#toStand').onclick=()=>{manual();ops.stand();draw()}
 return {draw,close,get open(){return !pop.hidden}}
}
