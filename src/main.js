import '@fontsource-variable/manrope'
import '@fontsource-variable/inter'
import './style.css'
import {planes,weather,times,ranks,jobs,airport,search,distance,km} from './data'
import {$,ic,btn,safe,modal,show,notify,num,get,set} from './ui'
import {owns,loadPilot,redeem,available,trade,reward,completionError,currentJob} from './career'
import {coins,hangar,aircraftCard,campaign,confirmation,briefingCard} from './hangar'
import {audioSettings,flightAudio,menuAudio} from './audio'
import './hangar.css'
const wxIcons=['Sun','Cloud','CloudRain','Wind'],timeIcons=['Sunrise','Sun','Sunset','Moon']
const defaults={spawn:0,plane:0,route:['UUEE','URSS'],wx:0,hour:2,sound:true,hints:true,quality:1,difficulty:1,invert:false,clouds:true,trees:true,music:true,radio:true}
let mapKey=''
let pref={...defaults,...get('pref',{})}
let profile=loadPilot(get('pilot',{}))
audioSettings(pref)
if(!planes[pref.plane])pref.plane=0
let tab=0,edit=0,mission=null,flight=null,job=null,db,starting=false,leg=0
const save=()=>set('pref',pref)
const free=$('#free'),other=$('#other'),photo=$('#photo')
function header(){
 $('#tabs').innerHTML=['Полёт','Задания','Карьера','Ангар'].map((t,i)=>'<button data-do="tab:'+i+'" class="'+(tab===i?'active':'')+'">'+ic(['Plane','Target','BriefcaseBusiness','Warehouse'][i],19)+t+'</button>').join('')
 $('#tools').innerHTML='<button data-do="tab:3" class="balance" aria-label="Баланс и ангар">'+coins(profile.cash)+'</button>'+btn('sound',pref.sound?'Volume2':'VolumeX',pref.sound?'Отключить звук':'Включить звук')+btn('settings','Settings','Настройки')
}
const lookup=id=>db.get(id)
const length=path=>path.slice(1).reduce((s,id,i)=>s+distance(lookup(path[i]),lookup(id)),0)
function select(){
 photo.classList.toggle('collection',pref.plane>=3)
 photo.alt=planes[pref.plane].title
 if(photo.getAttribute('src')!=='./art/'+pref.plane+'.webp')photo.src='./art/'+pref.plane+'.webp'
 $('#selector').innerHTML=btn('prev','ChevronLeft','Предыдущий самолёт')+'<div><h1>'+planes[pref.plane].title+'</h1><div class="dots">'+planes.map((p,i)=>'<button data-do="model:'+i+'" aria-label="'+p.title+'" class="'+(i===pref.plane?'chosen':'')+'"></button>').join('')+'</div></div>'+btn('next','ChevronRight','Следующий самолёт')
}
function plan(){
 if(!db){$('#plan').innerHTML='<div class="loading">Загрузка аэродромов…</div>';return}
 const takeoff=owns(profile,pref.plane)?'<button class="primary" data-do="start">'+ic('PlaneTakeoff',24)+'Начать полёт'+ic('ArrowRight',22)+'</button>':'<button class="primary shop" data-do="hangar:'+pref.plane+'">'+ic('ShoppingCart',21)+'Купить за '+num(planes[pref.plane].price)+' кр.</button>'
 const path=pref.route, n=path.length-1, d=length(path)
 const end=i=>{
  const a=lookup(path[i])
  return '<button class="endpoint" data-do="edit:'+i+'"><span class="over">'+ic(i?'PlaneLanding':'PlaneTakeoff',17)+(i?'Прибытие':'Вылет')+'</span><strong class="'+(a.code.length>4?'long':'')+'">'+safe(a.code)+ic('ChevronDown',19)+'</strong><span class="city">'+safe(a.city)+'</span></button>'
 }
 const center='<div class="track"><button class="airline" data-do="swap" title="Поменять направление" aria-label="Поменять направление"><i></i>'+ic('Plane',24)+'<i></i></button><span>'+km(d)+'</span></div>'
 $('#plan').innerHTML='<div class="routing"><div class="ends">'+end(0)+center+end(n)+'</div><div class="details"><button data-do="stops">'+ic(n>1?'Route':'Plus',16)+(n>1?path.slice(1,-1).map(id=>safe(lookup(id).code)).join(' · '):'Добавить пересадку')+'</button><button class="trip" data-do="map" title="Карта маршрута">'+ic('Map',16)+duration(d)+'</button>'+'<button class="spawn" data-do="startingPoint" aria-label="Выбрать место старта">'+ic(pref.spawn?'PlaneTakeoff':'ParkingCircle',16)+(pref.spawn?'ВПП':'Стоянка')+'</button>'+'</div></div>'+
 '<div class="dispatch"><div class="conditions"><button data-do="wx">'+ic(wxIcons[pref.wx],21)+weather[pref.wx]+ic('ChevronDown',15)+'</button><button data-do="hour">'+ic(timeIcons[pref.hour],21)+times[pref.hour]+ic('ChevronDown',15)+'</button></div>'+takeoff+'</div>'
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
  other.innerHTML=db?campaign(profile):'<p>Загрузка аэродромов…</p>'
 }else if(tab===3){
  other.innerHTML=hangar(profile)
 }else{
  let level=ranks.findLastIndex(r=>profile.xp>=r[1]),next=ranks[level+1],base=ranks[level][1]
  other.innerHTML='<div class="fleetTitle"><h1>Карьера</h1><button data-do="tab:3">'+coins(profile.cash)+'</button></div><section class="glass career"><div class="rank">'+ic('Medal',44)+'<div><span class="over">Уровень '+(level+1)+'</span><h2>'+ranks[level][0]+'</h2></div><b>'+num(profile.xp)+' XP</b></div><progress value="'+(profile.xp-base)+'" max="'+(next?next[1]-base:1)+'"></progress><p>'+(next?'До звания «'+next[0]+'» осталось '+(next[1]-profile.xp)+' XP':'Высшее звание получено')+'</p><div class="stats">'+[profile.flights,num(profile.km)+' км',profile.done.length+' / '+jobs.length].map((x,i)=>'<div><h3>'+x+'</h3>'+['Посадок','Дистанция','Задания'][i]+'</div>').join('')+'</div><button class="primary" data-do="tab:1">Выбрать задание '+ic('ArrowRight')+'</button></section><h2>Журнал полётов</h2><section class="glass history">'+(profile.log.length?profile.log.map(e=>'<p><b>'+safe(e.route)+'</b> · '+safe(e.plane)+'<span>+'+num(e.xp)+' XP</span><small>'+safe(e.date)+' · '+safe(e.rate)+' м/с'+(e.earned?' · +'+num(e.earned)+' кр.':'')+'</small></p>').join(''):'Завершите первый полёт, чтобы открыть журнал. За посадку начисляется опыт. Прогресс хранится на этом устройстве.')+'</section>'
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
function maps(){
 show('Ландшафт Google Maps','<p>Фотореалистичный 3D-рельеф доступен в полёте выше 220 м над землёй. На малой высоте работают игровые аэродромы. Покрытие зависит от региона.</p>'+
 '<p>Нужен ваш ключ <a href="https://developers.google.com/maps/documentation/tile/3d-tiles" target="_blank" rel="noopener">Map Tiles API</a> с биллингом. Google может взимать плату. Ограничьте ключ этим API и сайтом <b>'+safe(location.origin+location.pathname.replace(/index\.html$/,'')+'*')+'</b>.</p>'+
 '<p>Ключ действует в игре один этап, до перезагрузки. В Google передаются запросы 3D-плиток для игровой позиции. Физика, приборы и мини-карта используют данные симулятора.</p>'+
 '<p><a href="https://maps.google.com/help/terms_maps/" target="_blank" rel="noopener">Условия Google Maps</a> · <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Конфиденциальность</a></p>'+
 '<label class="find">'+ic('MapPinned')+'<input type="password" id="mapsKey" autocomplete="off" aria-label="Ключ Map Tiles API" placeholder="Ключ Map Tiles API" maxlength="160" spellcheck="false"></label><button data-do="mapsOn" class="primary">Включить на один этап</button><button data-do="mapsOff" class="secondary">Встроенный рельеф</button>','settings')
}
function settings(){
 const toggles=options=>options.map(([key,title])=>'<button class="row" data-do="toggle:'+key+'" aria-pressed="'+!!pref[key]+'">'+title+'<span class="toggle '+(pref[key]?'on':'')+'"></span></button>').join('')
 const group=(key,names)=>'<div class="segments">'+names.map((t,i)=>'<button aria-pressed="'+(i===pref[key])+'" class="'+(i===pref[key]?'chosen':'')+'" data-do="'+key+':'+i+'">'+t+'</button>').join('')+'</div>'
 const scroll=modal.open?modal.scrollTop:0
 show('Настройки','<h3>Графика</h3>'+group('quality',['Эконом','Баланс','Максимум'])+
 '<small>'+['Сниженное разрешение и дальность для слабых телефонов.','Сглаживание и детальный рельеф.','Высокая чёткость, дальность и плотность застройки.'][pref.quality]+'</small>'+
 toggles([['trees','Леса и деревья'],['clouds','Объёмные облака']])+
 '<button class="row" data-do="maps">'+ic('MapPinned')+'Ландшафт Google Maps'+(mapKey?ic('Check'):ic('ChevronRight'))+'</button>'+
 '<h3>Начало полёта</h3>'+group('spawn',['Стоянка','На ВПП'])+
 '<small>На стоянке нажмите «Связь» и запросите руление. АП может провести самолёт по разметке.</small>'+
 '<h3>Взлёт и посадка</h3>'+group('difficulty',['Учебная','Пилот','Эксперт'])+
 '<small>'+['Полный автопилот. Касание до 5 м/с, больше допустимый крен и разброс скорости.','Касание до 3,3 м/с. Контроль скорости и закрылков, опасность удара хвостом и сноса на разбеге.','Взлёт и последние 120 м посадки вручную. До 1,9 м/с, точная скорость, курс и зона касания. Награда за свободный полёт ×1,5.'][pref.difficulty]+'</small>'+
 toggles([['hints','Подсказки в полёте'],['invert','Инвертировать тангаж']])+
 '<h3>Аудио</h3>'+toggles([['sound','Весь звук'],['music','Музыка в меню'],['radio','Диспетчер и предупреждения']])+
 '<button class="row" data-do="help">'+ic('Gamepad2')+'Управление'+ic('ChevronRight')+'</button><button class="row" data-do="about">'+ic('Info')+'Об игре и установке'+ic('ChevronRight')+'</button>')
 modal.classList.add('options')
 modal.scrollTop=scroll
}
function help(){
 show('Управление','<div class="manual"><h3>Стоянка и связь</h3><p>Откройте «Связь» (R) и запросите руление. Закройте окно, установите тягу около 25%. Поворачивайте педалями или ручкой по жёлтой линии. На поворотах держите 6–10 узлов. Красная черта на карте отмечает место ожидания A1. Если занято, дождитесь разрешения диспетчера. На полосе выровняйтесь по осевой. АП умеет рулить и вести переговоры. В режиме «Эксперт» он отключится перед разбегом. Для возврата на перрон используйте «Связь».</p><p>За 35 км до прилёта можно запросить посадку. Ветер и положение других самолётов доступны в любой момент. Диспетчер и воздушное движение смоделированы игрой.</p><h3>Кабина</h3><p>Коснитесь экрана или стрелочного прибора, чтобы его увеличить. SYS или значок ползунков открывает системы самолёта. SPD, HDG и ALT позволяют задать скорость, курс и высоту в полёте. NAV возвращает автопилот на маршрут. FD включает директорные планки, LDG — посадочные фары, BRK — стояночный тормоз.</p><p>На приборах высота указана в футах, на верхней панели — в метрах. По касанию карты можно сменить масштаб и ориентацию. Голубая линия показывает пройденный путь, розовая ведёт к аэропорту. Пунктир отмечает продолжение оси ВПП.</p><h3>Взлёт</h3><p>Слева передвиньте тягу до 100%. Следите за скоростью отрыва VR. Держите осевую педалями. Установите закрылки 1. На VR плавно потяните ручку вниз, поднимая нос до 8–10°. Резкое движение может привести к удару хвостом. Уберите шасси и закрылки после набора высоты.</p><h3>В воздухе</h3><p>Сдвигайте ручку в стороны для крена, вверх для снижения. Педали под ручкой меняют направление. В центре ручки работает автотриммер. Проведите по небу, чтобы осмотреться.</p><h3>Маршрут и посадка</h3><p>Кнопка «АП» включает автопилот. В режимах «Учебная» и «Пилот» он может вести весь маршрут. В режиме «Эксперт» взлетайте вручную. На снижении ниже 120 м управление переходит к вам. У некоторых заданий своя высота отключения. Ручное управление отключает его. Ускорение времени доступно во всех режимах. Перейти к заходу через паузу можно в свободном полёте. Выпустите шасси и закрылки, следите за глиссадой. Перед касанием уменьшите тягу, слегка приподнимите нос. Удерживайте направление педалями до остановки с зажатым тормозом. Оцениваются скорость в узлах, крен, снижение и положение относительно оси и порога ВПП.</p><h3>Клавиатура</h3><p>Стрелки — ручка, W и S — тяга, A и D — педали. G — шасси, F — закрылки, пробел — тормоз. C — камера, P — пауза. N — мини-карта, B — системы, M — автопилот.</p></div><button class="secondary" data-do="'+(flight?'pause':'settings')+'">Назад</button>',flight?'pause':'settings')
}
function briefing(i){
 if(db&&available(profile,i))briefingCard(profile,i,lookup,pref.difficulty)
}
async function start(i=null){
 if(!db||i!==null&&!available(profile,i))return
 const target=i===null?pref.plane:jobs[i][2]
 if(!owns(profile,target))return browsePlane(target,i)
 mission=i;leg=0
 const j=jobs[i]
 job=j?{plane:j[2],route:j[3].split(' '),wx:j[4],hour:j[5],approach:j[7],mission:i,manualHeight:j[10]||0,lateral:j[11],sink:j[8]}:{...pref}
 const tooShort=job.route.filter(id=>lookup(id).len<planes[job.plane].runway)
 if(tooShort.length&&!job.approach){
  show('Короткая полоса','<p>Для '+planes[job.plane].title+' желательно от '+planes[job.plane].runway+' м. Проверьте '+tooShort.map(id=>safe(lookup(id).code)+' ('+lookup(id).len+' м)').join(', ')+'. Взлёт или посадка могут не получиться.</p><button class="secondary" data-do="close">Изменить план</button><button data-do="launch" class="primary">Продолжить</button>')
 }else await launch()
}
async function launch(approach=job.approach){
 if(starting||!job||!owns(profile,job.plane))return
 starting=true
 dispose()
 try{
  const audio=flightAudio()
  show('Подготовка к полёту','<p>'+safe(job.route[leg])+' → '+safe(job.route[leg+1])+' · '+planes[job.plane].title+'</p><progress></progress>',null)
  const {createGame}=await import('./game')
  const googleKey=mapKey;mapKey=''
  flight=await createGame({pref,job,googleKey,leg,airports:[...db.values()],a:lookup(job.route[leg]),b:lookup(job.route[leg+1]),audio,approach,onEnd:result,onPause:pause})
  $('#home').hidden=true;$('#game').hidden=false
  modal.close();flight.resume()
 }catch(err){
  console.error(err)
  show('Ошибка запуска','<p>Не удалось загрузить 3D-сцену. Проверьте подключение и поддержку WebGL 2.</p><p>'+safe(err.message)+'</p><button class="secondary" data-do="home">В меню</button>','home')
 }finally{starting=false}
}
function dispose(){flight?.dispose();flight=null;$('#game').replaceChildren()}
function home(){dispose();menuAudio();$('#home').hidden=false;$('#game').hidden=true;modal.close();render()}
function pause(){
 if(!flight)return
 flight.pause()
 const s=flight.state
 show('Пауза','<canvas class="chart"></canvas><h3>'+safe(s.from.code)+' → '+safe(s.to.code)+' · '+km(s.dist)+'</h3><p>Этап '+(leg+1)+' из '+(job.route.length-1)+' · ВПП '+safe(s.to.rwy)+' · '+s.to.len+' м<br>Высота аэродрома '+s.to.elev+' м · Заход '+s.p.ref+' уз</p><button class="primary" data-do="resume">'+ic('Play')+'Продолжить</button>'+(s.landed||mission!==null?'':'<button class="row" data-do="final">'+ic('PlaneLanding')+'Перейти к заходу на посадку</button>')+'<button class="row" data-do="help">'+ic('Gamepad2')+'Управление</button><button class="row" data-do="launch">'+ic('RotateCcw')+'Начать этап заново</button><button class="row" data-do="home">'+ic('House')+'Завершить полёт</button>','resume')
 map(s)
}
function result(s){
 const last=leg===job.route.length-2
 profile=loadPilot(get('pilot',profile))
 const bonus=reward(profile,s,mission,last)
 const ok=!!bonus
 let note=''
 if(ok){
  profile=bonus.profile
  if(!set('pilot',profile))note='<p>Прогресс сохранён только до закрытия страницы.</p>'
 }
 const next=currentJob(profile)
 const title=ok?(last?(mission===null?'Полёт завершён':'Задание выполнено'):'Посадка на пересадке'):'Полёт не завершён'
 const reason=ok?s.end.reason:completionError(s,mission)||'Самолёт недоступен. Проверьте ангар.'
 const report=s.impact?'<div class="landingReport">'+[
  [Math.round(s.impact.ias)+' уз','Скорость'],[Math.abs(s.impact.offset).toFixed(1)+' м','От оси'],[Math.round(s.impact.along)+' м','От порога']
 ].map(([n,l])=>'<div><b>'+n+'</b><small>'+l+'</small></div>').join('')+'</div>':''
 const rewards=ok?'<div class="briefReward"><b>+'+bonus.xp+' XP</b>'+(bonus.earned?coins(bonus.earned)+'<small>Баланс '+num(profile.cash)+'</small>':'<small>Выплата после всех этапов</small>')+'</div>':''
 let actions=''
 if(ok&&!last)actions='<button class="primary" data-do="continue">Далее в '+safe(lookup(job.route[leg+2]).city)+ic('ArrowRight')+'</button>'
 else if(!ok)actions='<button class="primary" data-do="launch">Повторить этап</button>'+(mission===null?'<button class="secondary" data-do="retryFinal">Повторить заход</button>':'')
 else if(mission!==null&&next!==-1)actions='<p>'+(bonus.first?'Открыто задание ':'Следующее задание ')+(next+1)+' · '+jobs[next][0]+'</p><button class="primary" data-do="nextJob">К заданию '+(next+1)+ic('ArrowRight')+'</button>'
 else if(mission!==null&&bonus.first)actions='<p>Поздравляем! Все '+jobs.length+' задания выполнены.</p>'
 show(title,'<h3>'+safe(s.from.code)+' → '+safe(s.to.code)+'</h3><p>'+safe(reason)+'</p>'+report+rewards+note+actions+'<button class="secondary" data-do="home">В главное меню</button>','home')
}
let storeMission=null
function browsePlane(i,forJob=null){
 if(!planes[i])return
 storeMission=forJob
 aircraftCard(profile,i,forJob)
}
function openPromo(){
 show('Промокод','<p>Бонус зачисляется на баланс один раз в этом браузере.</p><form id="promotion"><label class="find">'+ic('Ticket')+'<input id="promoCode" aria-label="Промокод" placeholder="Введите промокод" maxlength="40" autocapitalize="characters" autocomplete="off" spellcheck="false" required></label><p class="shortage" role="status"></p><button class="primary" type="submit">Активировать</button></form>')
 $('#promotion').onsubmit=e=>{
  e.preventDefault()
  const {profile:next,error}=redeem(loadPilot(get('pilot',profile)),$('#promoCode').value)
  if(error||!set('pilot',next)){
   $('#promotion [role=status]').textContent=error||'Не удалось сохранить баланс на устройстве.'
   return
  }
  profile=next;render()
  show('Промокод активирован','<h3>+5 000 000 кредитов</h3><div class="quote">Баланс'+coins(profile.cash)+'</div><button class="primary" data-do="close">В ангар</button>')
 }
 $('#promoCode').focus()
}
function transaction(i,sell){
 const saved=loadPilot(get('pilot',profile)),next=trade(saved,i,sell)
 if(!next){profile=saved;render();browsePlane(i,storeMission);return}
 if(!set('pilot',next)){show('Ангар','<p>Нет места для сохранения. Баланс не изменён.</p>');return}
 profile=next
 if(sell&&pref.plane===i)pref.plane=0
 if(!sell)pref.plane=i
 save()
 select()
 render()
 const after=storeMission
 storeMission=null
 if(!sell&&after!==null&&jobs[after]?.[2]===i){briefing(after);return}
 modal.close()
 notify(planes[i].title+(sell?' продан':' в ангаре')+' · '+num(profile.cash)+' кр.')
}
function choosePlane(i){
 if(!owns(profile,i))return
 pref.plane=i;save();tab=0;modal.close();render()
}
document.addEventListener('click',e=>{
 const action=e.target.closest('[data-do]')?.dataset.do
 if(!action||starting)return
 const [cmd,x,y]=action.split(':'),i=+x
 if(!['settings','toggle','quality','difficulty','spawn'].includes(cmd))modal.classList.remove('options')
 switch(cmd){
 case 'close':modal.close();break
 case 'tab':modal.close();tab=i;render();other.scrollTop=0;break
 case 'sound':pref.sound=!pref.sound;save();audioSettings(pref);header();break
 case 'promo':openPromo();break
 case 'hangar':browsePlane(i,modal.open?storeMission:null);break
 case 'inspect':{
  const area=$('.hangarArt')
  if(!area)return
  area.classList.add('preview')
  area.innerHTML='<progress></progress>'
  import('./showroom').then(m=>m.inspect(area,i)).catch(()=>{area.innerHTML='<img class="cover" src="./art/'+i+'.webp" alt=""><small>Не удалось загрузить модель</small>'})
  break
 }
 case 'buy':case 'sell':confirmation(profile,i,cmd==='sell');break
 case 'confirm':transaction(i,y==='sell');break
 case 'jobPlane':browsePlane(i,+y);break
 case 'selectPlane':choosePlane(i);break
 case 'earn':tab=1;modal.close();render();other.scrollTop=0;break
 case 'nextJob':tab=1;home();other.scrollTop=0;briefing(currentJob(profile));break
 case 'prev':case 'next':case 'model':pref.plane=cmd==='model'?i:(pref.plane+(cmd==='prev'?planes.length-1:1))%planes.length;save();select();plan();break
 case 'settings':settings();break
 case 'maps':maps();break
 case 'mapsOff':mapKey='';settings();break
 case 'mapsOn':{
  const input=$('#mapsKey')
  const key=input.value.trim()
  if(!/^[a-zA-Z0-9_-]{20,160}$/.test(key)){
   input.setCustomValidity('Введите ключ Map Tiles API.');input.reportValidity()
   input.oninput=()=>input.setCustomValidity('')
   break
  }
  mapKey=key;input.value='';settings();break
 }
 case 'toggle':pref[x]=!pref[x];save();audioSettings(pref);settings();header();break
 case 'startingPoint':show('Место старта',['Со стоянки · Руление и связь','Сразу на ВПП'].map((t,n)=>'<button class="row" data-do="choose:spawn:'+n+'">'+ic(n?'PlaneTakeoff':'ParkingCircle')+t+(pref.spawn===n?ic('Check'):'')+'</button>').join(''));break
 case 'spawn':pref.spawn=i;save();plan();settings();break
 case 'difficulty':case 'quality':pref[cmd]=i;save();settings();break
 case 'help':help();break
 case 'about':show('FEDYA Flight Simulator','<p>Для установки откройте меню браузера на Android или «Поделиться» в Safari на iPhone и выберите «На экран Домой».</p><p>Игровая модель полёта с автотриммером. Не предназначена для реальной навигации и подготовки пилотов. Карта высот упрощена, здания сгенерированы. В кабинах работают основные приборы и режимы полёта. Часть оборудования показана для оформления. Знак ≈ означает условную полосу. Время в плане рассчитано по крейсерской скорости.</p><p>Версия 1.3 · Аэропорты и диспетчер</p><p>Данные — OurAirports, NASA Earth Observatory, Natural Earth, Terrain Tiles. <a href="./terrain.txt" target="_blank" rel="noopener">Источники рельефа</a>. Музыка — Controlled Descent. Изображения в меню — ImageGen. Модели — Blender.</p>','settings');break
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
 case 'final':if(mission!==null)return;flight.final();modal.close();flight.resume();break
 case 'retryFinal':if(mission===null)launch(true);break
 case 'reload':location.reload();break
 }
})
modal.addEventListener('cancel',e=>{e.preventDefault();modal.querySelector('.sheetTitle button')?.click()})
modal.addEventListener('click',e=>{if(e.target===modal)modal.querySelector('.sheetTitle button')?.click()})
window.addEventListener('storage',e=>{
 if(e.key==='fedya-pilot'){
  profile=loadPilot(get('pilot',profile))
  if(!flight&&!starting)render()
 }
})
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
