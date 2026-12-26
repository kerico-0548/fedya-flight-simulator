import {ic,notify} from './ui'
import {primary,engines,analog} from './displays'
import {dir,clamp,km} from './data'
const labels={ap:'Автопилот',nav:'По маршруту',fd:'Директор',lights:'Фары',navLights:'Бортовые огни',park:'Стоян. тормоз',sys:'Системы',engine:'Двигатель',panelLight:'Подсветка',gear:'Шасси',flap:'Закрылки',spoilers:'Интерцепторы',trim:'Триммер',hdg:'Курс',ias:'Скорость',alt:'Высота',map:'Карта полёта',pfd:'Пилотажные приборы'}
const gauges=['Скорость','Авиагоризонт','Высотомер','Указатель поворота','Гирокомпас','Вариометр','Тахометр','Топливо']
export function panels(host,s,nav,manual,toggle,job){
 const pop=host.querySelector('#avionics'),mini=host.querySelector('#mini canvas')
 const $=q=>pop.querySelector(q)
 let screen='',last=-200,holdTimer,holdStart
 const ends={hdg:[0,359,5],ias:[s.p.ref,s.p.fighter?610:s.p.gear?330:125,5],alt:[-1000,s.p.gear?39000:13000,500],trim:[-8,8,.5]}
 function actual(k){
  if(k==='trim')return s.trim
  return s.hold[k]??Math.round(({ias:s.ias,hdg:s.hdg,alt:s.alt*3.28084})[k])
 }
 function select(k,sign){
  const [min,max,step]=ends[k]
  let next=actual(k)+sign*step
  if(k==='trim'){manual();s.trim=clamp(next,min,max);return}
  if(!s.engine){notify('Сначала запустите двигатель');return}
  if(s.ground){notify('Выбор режима доступен в воздухе');return}
  if(!s.auto)toggle()
  if(!s.auto)return
  if(k==='hdg')next=(next+360)%360
  if(k==='alt'&&s.hold.alt===null)next=Math.round(next/step)*step
  s.hold[k]=clamp(next,min,max);s.stage='cruise'
 }
 function close(){screen='';pop.hidden=true;pop.innerHTML='';stopRepeat()}
 function action(k){
  if(k==='close')return close()
  if(k==='rangeIn')nav.zoom(-1)
  else if(k==='rangeOut')nav.zoom(1)
  else if(k==='north')nav.rotate()
  else if(k==='ap')toggle()
  else if(k==='nav'){
   if(!s.engine)return notify('Запустите двигатель')
   s.hold={hdg:null,alt:null,ias:null}
   if(!s.auto)toggle()
  if(!s.auto)return
   notify('Автопилот · Маршрут')
  }else if(k==='park'){
   if(!s.ground||s.speed>1)return notify('Только после остановки')
   s.parking=!s.parking
   if(s.parking){manual();s.throttle=0}
   notify(s.parking?'Стояночный тормоз включён':'Стояночный тормоз отпущен')
  }else if(k==='panelLight')s.panelLight=(s.panelLight+1)%3
  else if(k==='engine'){
   if(s.engine&&(!s.ground||s.speed>1))return notify('Выключение двигателя доступно на стоянке')
   if(!s.fuel)return notify('Нет топлива')
   manual();s.throttle=0;s.engine=!s.engine
  }else if(k==='gear'||k==='flap'){
   if(k==='gear'&&s.ground)return notify('Шасси заблокированы на земле')
   host.querySelector('#'+k).click()
  }else if(['spoilers','navLights','lights','fd'].includes(k)){
   if(k==='spoilers')manual()
   s[k]=!s[k]
   notify(labels[k]+(s[k]?' · ВКЛ':' · ВЫКЛ'))
  }else if(k.startsWith('cancel-'))s.hold[k.slice(7)]=null
  else open(k)
  last=-200
 }
 const button=(k,label=labels[k])=>'<button type="button" data-key="'+k+'">'+label+'</button>'
 function open(k){
  stopRepeat()
  screen=k;pop.hidden=false;last=-200
  const head='<div class="panelHead"><b>'+(labels[k]||gauges[Number(k.slice(4))])+'</b><button aria-label="Закрыть панель" data-key="close">'+ic('X')+'</button></div>'
  const monitor='<canvas class="instrument" width="500" height="500"></canvas>'
  const systems=['ap','nav','fd','gear','flap',...(s.p.gear?['spoilers']:[]),'lights','navLights','panelLight','engine','park']
  const stepper=j=>'<div class="stepper"><span>'+labels[j]+'</span><button aria-label="'+labels[j]+' уменьшить" data-adjust="'+j+'" data-dir="-1">−</button><b id="val-'+j+'"></b><button aria-label="'+labels[j]+' увеличить" data-adjust="'+j+'" data-dir="1">+</button>'+(j==='trim'?button('resetTrim','0°'):button('cancel-'+j,'Сброс'))+'</div>'
  let body
  if(k==='map')body=monitor+'<div class="group">'+button('rangeIn','＋')+button('north','HDG ↑')+button('rangeOut','−')+'</div><p id="navInfo"></p>'
  else if(k==='sys'||ends[k]){
   body='<div class="sysGrid"><section>'+monitor+'<p id="fuelInfo"></p></section><section><div class="toggles">'+systems.map(j=>button(j)).join('')+'</div>'+['ias','hdg','alt','trim'].map(stepper).join('')+'</section></div>'
  }else body=monitor+'<div class="group">'+button('sys')+button('map')+'</div>'
  pop.classList.toggle('systems',!!(k==='sys'||ends[k]))
  pop.innerHTML='<div class="avBox">'+head+body+'</div>'
  if(ends[k])$('#val-'+k).parentElement.classList.add('focus')
  if(k.startsWith('dial'))$('.instrument').width=$('.instrument').height=320
  if(k==='map')$('.instrument').width=$('.instrument').height=540
  if(!s.p.gear&&$('[data-key="gear"]'))$('[data-key="gear"]').disabled=true
  draw(performance.now())
 }
 function stopRepeat(){clearInterval(holdTimer);clearTimeout(holdStart)}
 pop.onclick=e=>{
  const k=e.target.closest('button')?.dataset.key
  if(k==='resetTrim'){manual();s.trim=0}
  else if(k)action(k)
  else if(e.target===pop)close()
 }
 pop.onpointerdown=e=>{
  const b=e.target.closest('[data-adjust]')
  if(!b)return
  b.setPointerCapture(e.pointerId)
  const adjust=()=>select(b.dataset.adjust,Number(b.dataset.dir))
  adjust();stopRepeat()
  if(!s.ground||b.dataset.adjust==='trim')holdStart=setTimeout(()=>{holdTimer=setInterval(adjust,110)},450)
 }
 pop.onpointerup=pop.onpointercancel=pop.onlostpointercapture=stopRepeat
 function draw(now){
  if(now-last<90)return
  last=now
  if(!host.classList.contains('interior')){
   mini.getContext('2d').drawImage(nav.surface,0,0,260,260)
   host.querySelector('#mini span').textContent=nav.km<1?Math.round(nav.km*1000)+' м':nav.km+' км'
  }
  if(!screen)return
  const c=$('.instrument').getContext('2d')
  if(screen==='map'){
   c.drawImage(nav.surface,0,0)
   $('[data-key="north"]').textContent=nav.north?'Север ↑':'Курс ↑'
   $('#navInfo').textContent=s.ops.taxi?s.from.code+' · A → A1 · ВПП '+s.from.rwy:s.to.code+' · '+km(s.dist)+' · '+dir(s.course)+' · ВПП '+s.to.rwy
  }else if(screen==='pfd')primary(c,s,job.plane)
  else if(screen.startsWith('dial'))analog(c,s,Number(screen.slice(4)))
  else{
   if(s.p.gear)engines(c,s,job.plane)
   else primary(c,s,2)
   $('#fuelInfo').textContent='Топливо '+Math.round(s.fuel)+' кг · '+Math.round(s.flow)+' кг/ч'
   const active={ap:s.auto,nav:s.auto&&Object.values(s.hold).every(v=>v===null),fd:s.fd,gear:s.gear,flap:s.flaps,park:s.parking,engine:s.engine,lights:s.lights,navLights:s.navLights,panelLight:s.panelLight,spoilers:s.spoilers}
   for(let b of pop.querySelectorAll('.toggles button')){
    const name=b.dataset.key
    b.classList.toggle('lit',!!active[name])
    b.setAttribute('aria-pressed',!!active[name])
    if(name==='flap'||name==='panelLight')b.textContent=labels[name]+' '+active[name]
   }
   for(let j of Object.keys(ends)){
    const el=$('#val-'+j)
    el.textContent=actual(j)+({trim:'°',alt:' ft',ias:' kt',hdg:'°'})[j]
    el.classList.toggle('held',j==='trim'?!!s.trim:s.auto&&s.hold[j]!==null)
   }
  }
 }
 return {action,draw,close,get open(){return !!screen}}
}
