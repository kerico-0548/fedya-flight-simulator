import '@fontsource-variable/manrope'
import '@fontsource-variable/inter'
import './style.css'
import {planes,weather,times,ranks,jobs,airport,search,distance,km} from './data'
import {$,ic,btn,safe,modal,show,notify,num,get,set} from './ui'
const wxIcons=['Sun','Cloud','CloudRain','Wind'],timeIcons=['Sunrise','Sun','Sunset','Moon']
const defaults={plane:0,route:['UUEE','URSS'],wx:0,hour:2,sound:true,hints:true,quality:1,invert:false}
let pref={...defaults,...get('pref',{})}
let profile=get('pilot',{xp:0,done:[],log:[],flights:0,km:0})
let tab=0,edit=0,mission=null,flight=null,job=null,db,starting=false,leg=0
const save=()=>set('pref',pref)
const free=$('#free'),other=$('#other'),photo=$('#photo')
function header(){
 $('#tabs').innerHTML=['Свободный полёт','Задания','Карьера'].map((t,i)=>'<button data-do="tab:'+i+'" class="'+(tab===i?'active':'')+'">'+ic(['Plane','Target','BriefcaseBusiness'][i],19)+t+'</button>').join('')
 $('#tools').innerHTML=btn('sound',pref.sound?'Volume2':'VolumeX',pref.sound?'Отключить звук':'Включить звук')+btn('settings','Settings','Настройки')
}
const lookup=id=>db.get(id)
const length=path=>path.slice(1).reduce((s,id,i)=>s+distance(lookup(path[i]),lookup(id)),0)
function select(){
 if(photo.getAttribute('src')!=='./art/'+pref.plane+'.webp')photo.src='./art/'+pref.plane+'.webp'
 $('#selector').innerHTML=btn('prev','ChevronLeft','Предыдущий самолёт')+'<div><h1>'+planes[pref.plane].title+'</h1><div class="dots">'+planes.map((p,i)=>'<button data-do="model:'+i+'" aria-label="'+p.title+'" class="'+(i===pref.plane?'chosen':'')+'"></button>').join('')+'</div></div>'+btn('next','ChevronRight','Следующий самолёт')
}
function plan(){
 if(!db){$('#plan').innerHTML='<div class="loading">Загрузка аэродромов…</div>';return}
 const path=pref.route, n=path.length-1, d=length(path)
 const end=i=>{
  const a=lookup(path[i])
  return '<button class="endpoint" data-do="edit:'+i+'"><span class="over">'+ic(i?'PlaneLanding':'PlaneTakeoff',17)+(i?'Прибытие':'Вылет')+'</span><strong class="'+(a.code.length>4?'long':'')+'">'+safe(a.code)+ic('ChevronDown',19)+'</strong><span class="city">'+safe(a.city)+'</span></button>'
 }
 const center='<div class="track"><button class="airline" data-do="swap" title="Поменять направление" aria-label="Поменять направление"><i></i>'+ic('Plane',24)+'<i></i></button><span>'+km(d)+'</span></div>'
 $('#plan').innerHTML='<div class="routing"><div class="ends">'+end(0)+center+end(n)+'</div><div class="details"><button data-do="stops">'+ic(n>1?'Route':'Plus',16)+(n>1?path.slice(1,-1).map(id=>safe(lookup(id).code)).join(' · '):'Добавить пересадку')+'</button><button class="trip" data-do="map" title="Карта маршрута">'+ic('Map',16)+duration(d)+'</button>'+btn('swap','ArrowLeftRight','Поменять направление','swap')+'</div></div>'+
 '<div class="dispatch"><div class="conditions"><button data-do="wx">'+ic(wxIcons[pref.wx],21)+weather[pref.wx]+ic('ChevronDown',15)+'</button><button data-do="hour">'+ic(timeIcons[pref.hour],21)+times[pref.hour]+ic('ChevronDown',15)+'</button></div><button class="primary" data-do="start">'+ic('PlaneTakeoff',24)+'Начать полёт'+ic('ArrowRight',22)+'</button></div>'
}
function duration(d){
 const m=Math.max(1,Math.round(d/1000/planes[pref.plane].cruise*60))
 return (m>=60?Math.floor(m/60)+' ч ':'')+m%60+' мин'
}
function render(){
 header();free.hidden=tab!==0;other.hidden=tab===0
 $('#home').classList.toggle('sub',tab!==0)
 if(tab===0){select();plan();return}
 if(tab===1){
  other.innerHTML='<h1>Задания</h1><div class="grid">'+jobs.map(([name,desc,p,route,w,h,xp],i)=>'<button class="job glass" data-do="job:'+i+'"><img src="./art/'+p+'.webp" alt=""><div><span class="reward">'+(profile.done.includes(i)?ic('Check',15)+' Пройдено':'+'+xp+' XP')+'</span><h3>'+name+'</h3><span>'+planes[p].title+' · '+times[h]+'</span></div></button>').join('')+'</div>'
 }else{
  let level=ranks.findLastIndex(r=>profile.xp>=r[1]),next=ranks[level+1],base=ranks[level][1]
  other.innerHTML='<h1>Карьера</h1><section class="glass career"><div class="rank">'+ic('Medal',44)+'<div><span class="over">Уровень '+(level+1)+'</span><h2>'+ranks[level][0]+'</h2></div><b>'+num(profile.xp)+' XP</b></div><progress value="'+(profile.xp-base)+'" max="'+(next?next[1]-base:1)+'"></progress><p>'+(next?'До звания «'+next[0]+'» осталось '+(next[1]-profile.xp)+' XP':'Высшее звание получено')+'</p><div class="stats">'+[profile.flights,num(profile.km)+' км',profile.done.length+' / '+jobs.length].map((x,i)=>'<div><h3>'+x+'</h3>'+['Посадок','Дистанция','Задания'][i]+'</div>').join('')+'</div><button class="primary" data-do="tab:1">Выбрать задание '+ic('ArrowRight')+'</button></section><h2>Журнал полётов</h2><section class="glass history">'+(profile.log.length?profile.log.map(e=>'<p><b>'+safe(e.route)+'</b> · '+e.plane+'<span>+'+e.xp+' XP</span><small>'+e.date+' · '+e.rate+' м/с</small></p>').join(''):'Завершите первый полёт, чтобы открыть журнал. За посадку начисляется опыт. Прогресс хранится на этом устройстве.')+'</section>'
 }
}
function map(flight=null){
 const canvas=$('.chart')
 const route=flight?[flight.from,flight.to]:pref.route.map(lookup)
 import('./chart').then(m=>m.chart(canvas,route,flight)).catch(()=>canvas.hidden=true)
}
function stops(){
 show('Маршрут','<canvas class="chart"></canvas>'+pref.route.map((id,i)=>'<div class="line"><button class="row" data-do="edit:'+i+'"><b>'+safe(lookup(id).code)+'</b> '+safe(lookup(id).city)+ic('ChevronRight',18)+'</button>'+(i&&i<pref.route.length-1?btn('del:'+i,'Trash2','Удалить пересадку'):'')+'</div>').join('')+'<button class="secondary" data-do="add">'+ic('Plus')+' Добавить пересадку</button><button class="primary" data-do="close">Готово</button>')
 map()
}
function picker(i){
 edit=i
 show(i===-1?'Пересадка':!i?'Аэропорт вылета':i===pref.route.length-1?'Аэропорт прибытия':'Изменить пересадку','<label class="find">'+ic('Search')+'<input autocomplete="off" type="search" placeholder="Город, аэропорт, IATA или ICAO" id="query"></label><div class="results"></div>')
 const input=$('#query'),out=$('.results')
 function list(){
  out.innerHTML='<small>'+(input.value?'Результаты поиска':'Популярные · '+num(db.size)+' в каталоге')+'</small>'+search(input.value,db).map(a=>'<button class="row place" data-do="pick:'+safe(a.id)+'"><b>'+safe(a.code)+'</b><div>'+safe(a.city)+' · '+safe(a.iso)+'<small>'+safe(a.id+' · '+a.name)+'</small></div><small>'+(a.estimated?'≈ ':'')+a.len+' м</small></button>').join('')
  if(!out.querySelector('button'))out.innerHTML='<p>Аэродром не найден. Попробуйте код или название латиницей.</p>'
 }
 list();let t;input.oninput=()=>{clearTimeout(t);t=setTimeout(list,100)}
 input.focus()
}
function choices(key){
 const wx=key==='wx',names=wx?weather:times,icons=wx?wxIcons:timeIcons
 show(wx?'Погода':'Время суток',names.map((name,i)=>'<button class="row" data-do="choose:'+key+':'+i+'">'+ic(icons[i])+name+(pref[key]===i?ic('Check'):'')+'</button>').join(''))
}
function settings(){
 show('Настройки',[['sound','Звук двигателя'],['hints','Подсказки в полёте'],['invert','Инвертировать тангаж']].map(([key,title])=>'<button class="row" data-do="toggle:'+key+'">'+title+'<span class="toggle '+(pref[key]?'on':'')+'"></span></button>').join('')+'<p>Качество графики</p><div class="segments">'+['Эконом','Среднее','Высокое'].map((t,i)=>'<button class="'+(i===pref.quality?'chosen':'')+'" data-do="quality:'+i+'">'+t+'</button>').join('')+'</div><button class="row" data-do="help">'+ic('Gamepad2')+'Управление'+ic('ChevronRight')+'</button><button class="row" data-do="about">'+ic('Info')+'Об игре и установке'+ic('ChevronRight')+'</button>')
}
function help(){
 show('Управление','<div class="manual"><h3>Кабина</h3><p>Коснитесь экрана или стрелочного прибора, чтобы его увеличить. SYS или значок ползунков открывает системы самолёта. SPD, HDG и ALT позволяют задать скорость, курс и высоту в полёте. NAV возвращает автопилот на маршрут. FD включает директорные планки, LDG — посадочные фары, BRK — стояночный тормоз.</p><p>На приборах высота указана в футах, на верхней панели — в метрах. По касанию карты можно сменить масштаб и ориентацию. Голубая линия показывает пройденный путь, розовая ведёт к аэропорту. Пунктир отмечает продолжение оси ВПП.</p><h3>Взлёт</h3><p>Слева передвиньте тягу до 100%. Достигнув скорости отрыва, потяните правую ручку вниз. Держите тангаж около 10°. Уберите шасси и закрылки после набора высоты.</p><h3>В воздухе</h3><p>Сдвигайте ручку в стороны для крена, вверх для снижения. Педали под ручкой меняют направление. В центре ручки работает автотриммер. Проведите по небу, чтобы осмотреться.</p><h3>Маршрут и посадка</h3><p>Кнопка «АП» включает автопилот. Он берёт на себя взлёт, навигацию и посадку. Ручное управление отключает его. Можно ускорить время или перейти к заходу через паузу. Выпустите шасси и закрылки, следите за глиссадой. Перед касанием уменьшите тягу, слегка приподнимите нос. После касания удерживайте тормоз до остановки.</p><h3>Клавиатура</h3><p>Стрелки — ручка, W и S — тяга, A и D — педали. G — шасси, F — закрылки, пробел — тормоз. C — камера, P — пауза. N — мини-карта, B — системы, M — автопилот.</p></div><button class="secondary" data-do="'+(flight?'pause':'settings')+'">Назад</button>',flight?'pause':'settings')
}
function briefing(i){
 const [title,desc,p,route,w,h,xp]=jobs[i]
 show(title,'<img class="cover" src="./art/'+p+'.webp" alt=""><h3>'+planes[p].title+' · '+xp+' XP</h3><p>'+desc+'</p><p>'+route.split(' ').map(id=>safe(lookup(id).city)).join(' → ')+'<br>'+weather[w]+' · '+times[h]+'</p><button class="primary" data-do="accept:'+i+'">Начать задание '+ic('ArrowRight')+'</button>')
}
let audio
async function start(i=null){
 mission=i;leg=0
 const j=jobs[i]
 job=j?{plane:j[2],route:j[3].split(' '),wx:j[4],hour:j[5],approach:j[7]}:{...pref}
 const tooShort=job.route.filter(id=>lookup(id).len<planes[job.plane].runway)
 if(tooShort.length&&!job.approach){
  show('Короткая полоса','<p>Для '+planes[job.plane].title+' желательно от '+planes[job.plane].runway+' м. Проверьте '+tooShort.map(id=>safe(lookup(id).code)+' ('+lookup(id).len+' м)').join(', ')+'. Взлёт или посадка могут не получиться.</p><button class="secondary" data-do="close">Изменить план</button><button data-do="launch" class="primary">Продолжить</button>')
 }else await launch()
}
async function launch(approach=job.approach){
 if(starting)return
 starting=true
 dispose()
 try{
  if(pref.sound&&window.AudioContext){audio??=new AudioContext();audio.resume().catch(()=>{})}
  show('Подготовка к полёту','<p>'+safe(job.route[leg])+' → '+safe(job.route[leg+1])+' · '+planes[job.plane].title+'</p><progress></progress>',null)
  const {createGame}=await import('./game')
  flight=await createGame({pref,job,leg,airports:[...db.values()],a:lookup(job.route[leg]),b:lookup(job.route[leg+1]),audio,approach,onEnd:result,onPause:pause})
  $('#home').hidden=true;$('#game').hidden=false
  modal.close();flight.resume()
 }catch(err){
  console.error(err)
  show('Ошибка запуска','<p>Не удалось загрузить 3D-сцену. Проверьте подключение и поддержку WebGL 2.</p><p>'+safe(err.message)+'</p><button class="secondary" data-do="home">В меню</button>','home')
 }finally{starting=false}
}
function dispose(){flight?.dispose();flight=null;$('#game').replaceChildren()}
function home(){dispose();$('#home').hidden=false;$('#game').hidden=true;modal.close();render()}
function pause(){
 if(!flight)return
 flight.pause()
 const s=flight.state
 show('Пауза','<canvas class="chart"></canvas><h3>'+safe(s.from.code)+' → '+safe(s.to.code)+' · '+km(s.dist)+'</h3><p>Этап '+(leg+1)+' из '+(job.route.length-1)+' · ВПП '+safe(s.to.rwy)+' · '+s.to.len+' м<br>Высота аэродрома '+s.to.elev+' м · Заход '+s.p.ref+' уз</p><button class="primary" data-do="resume">'+ic('Play')+'Продолжить</button>'+(s.landed?'':'<button class="row" data-do="final">'+ic('PlaneLanding')+'Перейти к заходу на посадку</button>')+'<button class="row" data-do="help">'+ic('Gamepad2')+'Управление</button><button class="row" data-do="launch">'+ic('RotateCcw')+'Начать этап заново</button><button class="row" data-do="home">'+ic('House')+'Завершить полёт</button>','resume')
 map(s)
}
function result(s){
 const last=leg===job.route.length-2
 let {ok,reason}=s.end
 if(ok&&mission!==null&&s.touch>jobs[mission][8]){ok=false;reason+=' · Цель до '+jobs[mission][8]+' м/с'}
 let xp=0
 if(ok){
  xp=mission!==null&&last?jobs[mission][6]:Math.max(20,Math.round(75-10*s.touch))
  if(mission!==null&&last&&!profile.done.includes(mission))profile.done.push(mission)
  profile.xp+=xp;profile.flights++;profile.km+=s.flown/1000
  profile.log.unshift({route:s.from.code+' → '+s.to.code,plane:s.p.title,date:new Date().toLocaleDateString('ru-RU'),xp,rate:s.touch.toFixed(1)})
  profile.log=profile.log.slice(0,40);set('pilot',profile)
 }
 show(ok?(last?(mission===null?'Полёт завершён':'Задание выполнено'):'Посадка на пересадке'):'Полёт не завершён','<h3>'+safe(s.from.code)+' → '+safe(s.to.code)+'</h3><p>'+safe(reason)+'</p>'+(ok?'<h2 class="reward">+'+xp+' XP</h2>':'')+(ok&&!last?'<button class="primary" data-do="continue">Далее в '+safe(lookup(job.route[leg+2]).city)+ic('ArrowRight')+'</button>':!ok?'<button class="primary" data-do="launch">Повторить этап</button><button class="secondary" data-do="retryFinal">Повторить заход</button>':'')+'<button class="secondary" data-do="home">В главное меню</button>','home')
}
document.addEventListener('click',e=>{
 const action=e.target.closest('[data-do]')?.dataset.do
 if(!action||starting)return
 const [cmd,x,y]=action.split(':'),i=+x
 switch(cmd){
 case 'close':modal.close();break
 case 'tab':tab=i;render();other.scrollTop=0;break
 case 'sound':pref.sound=!pref.sound;save();header();break
 case 'prev':case 'next':case 'model':pref.plane=cmd==='model'?i:(pref.plane+(cmd==='prev'?2:1))%3;save();select();plan();break
 case 'settings':settings();break
 case 'toggle':pref[x]=!pref[x];save();settings();header();break
 case 'quality':pref.quality=i;save();settings();break
 case 'help':help();break
 case 'about':show('FEDYA Flight Simulator','<p>Для установки откройте меню браузера на Android или «Поделиться» в Safari на iPhone и выберите «На экран Домой».</p><p>Игровая модель полёта с автотриммером. Не предназначена для реальной навигации и подготовки пилотов. Карта высот упрощена, здания сгенерированы. В кабинах работают основные приборы и режимы полёта. Часть оборудования показана для оформления. Знак ≈ означает условную полосу. Время в плане рассчитано по крейсерской скорости.</p><p>Версия 1.1 · Кабины и навигация</p><p>Данные — OurAirports, NASA Earth Observatory, Natural Earth. Изображения в меню — ImageGen. Модели — Blender.</p>','settings');break
 case 'wx':case 'hour':choices(cmd);break
 case 'choose':pref[x]=+y;save();plan();modal.close();break
 case 'swap':pref.route.reverse();save();plan();break
 case 'edit':picker(i);break
 case 'map':stops();break
 case 'stops':pref.route.length===2?picker(-1):stops();break
 case 'add':picker(-1);break
 case 'del':pref.route.splice(i,1);save();plan();stops();break
 case 'pick':{
  const path=pref.route.slice()
  if(edit===-1)path.splice(-1,0,x);else path[edit]=x
  if(path.some((a,i)=>i&&a===path[i-1])){$('.results small').textContent='Выберите другой аэродром для соседнего этапа';$('.results').scrollTop=0;return}
  pref.route=path;save();plan()
  if(edit===-1||edit>0&&edit<path.length-1)stops();else modal.close()
  break
 }
 case 'job':briefing(i);break
 case 'accept':start(i);break
 case 'start':start();break
 case 'launch':launch();break
 case 'continue':leg++;launch(false);break
 case 'home':home();break
 case 'pause':pause();break
 case 'resume':modal.close();flight.resume();break
 case 'final':flight.final();modal.close();flight.resume();break
 case 'retryFinal':launch(true);break
 case 'reload':location.reload();break
 }
})
modal.addEventListener('cancel',e=>{e.preventDefault();modal.querySelector('.sheetTitle button')?.click()})
modal.addEventListener('click',e=>{if(e.target===modal)modal.querySelector('.sheetTitle button')?.click()})
let finger
$('#sky').onpointerdown=e=>{finger=e.clientX}
$('#sky').onpointerup=e=>{if(!tab&&Math.abs(e.clientX-finger)>45)$('#selector [data-do='+(e.clientX>finger?'prev':'next')+']').click()}
header();select();plan()
fetch('./airports.json').then(r=>r.json()).then(list=>{
 db=new Map(list.map(row=>[row[0],airport(row)]))
 if(!pref.route.every(id=>db.has(id)))pref.route=[...defaults.route]
 render()
}).catch(err=>{console.error(err);$('#plan').innerHTML='<button data-do="reload">Обновить каталог аэродромов</button>'})
if(import.meta.env.PROD&&'serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(console.warn)
