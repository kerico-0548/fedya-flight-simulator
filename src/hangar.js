import {planes,jobs,times,weather} from './data'
import {ic,safe,num,show} from './ui'
import {owns,available,payment,resale,currentJob} from './career'

export const coins=n=>'<span class="coins" aria-label="'+num(n)+' кредитов">'+ic('Coins',17)+num(n)+'</span>'
const wallet=p=>'<button class="wallet" data-do="tab:3" aria-label="Ангар и баланс">'+coins(p.cash)+'</button>'
const row=(l,r)=>'<div class="quote"><span>'+l+'</span><b>'+r+'</b></div>'
const cover=(i,cls='cover')=>'<img class="'+cls+'" src="./art/'+i+'.webp" alt="'+planes[i].title+'">'
const button=(act,content,cls='primary')=>'<button class="'+cls+'" data-do="'+act+'">'+content+'</button>'
const jobNumber=i=>String(i+1).padStart(2,'0')
const price=(pilot,i)=>owns(pilot,i)?'<span class="owned">'+ic('Check',15)+'В ангаре</span>':coins(planes[i].price)

export function hangar(pilot){
 const count=planes.filter((_,i)=>owns(pilot,i)).length
 return '<div class="fleetTitle"><div><h1>Ангар</h1><small>В парке '+count+' из '+planes.length+'</small></div>'+coins(pilot.cash)+'</div><button data-do="promo" class="promo">'+ic('Ticket')+'Промокод'+ic('ChevronRight',16)+'</button><div class="fleetGrid">'+
 planes.map((p,i)=>button('hangar:'+i,
 '<div class="planePhoto">'+cover(i)+'<span>'+price(pilot,i)+'</span></div><div class="planeInfo"><div><h3>'+p.title+'</h3><small>'+p.type+'</small></div>'+ic('ChevronRight',18)+'</div>',
 'fleetCard glass')).join('')+'</div><p class="fineprint">Кредиты начисляются за задания и успешные посадки в свободном полёте. Покупки и баланс сохраняются в этом браузере.</p>'
}
export function aircraftCard(pilot,i,mission){
 const p=planes[i],owned=owns(pilot,i)
 const back=mission!==null?'job:'+mission:'close'
 show(p.title,'<div class="hangarArt">'+cover(i)+'<button class="inspect" data-do="inspect:'+i+'">'+ic('Box',17)+'3D</button></div>'+
 '<p>'+p.type+'</p><div class="specs">'+[[num(p.cruise),'км/ч · крейсер'],[p.vr,'уз · отрыв'],[p.ref,'уз · заход'],[num(p.runway),'м · полоса']].map(([n,title])=>'<div><b>'+n+'</b><small>'+title+'</small></div>').join('')+'</div>'+
 row('Баланс',coins(pilot.cash))+(owned?
 button('selectPlane:'+i,ic('Plane')+'Выбрать самолёт')+
 (p.price?button('sell:'+i,'Продать за '+coins(resale(i)),'secondary sell'):'<small class="fineprint">Самолёт из стартового парка. Всегда доступен.</small>'):
 (pilot.cash>=p.price?button('buy:'+i,ic('ShoppingCart')+'Купить за '+coins(p.price)):
 row('Стоимость',coins(p.price))+'<p class="shortage">Не хватает '+num(p.price-pilot.cash)+' кр.</p>'+button('earn','Перейти к заданиям '+ic('ArrowRight')))),back)
}
export function confirmation(pilot,i,sell){
 const p=planes[i],amount=sell?resale(i):p.price
 show(sell?'Продать самолёт?':'Купить самолёт?',cover(i)+'<h3 class="confirmName">'+p.title+'</h3>'+
 row('Баланс',coins(pilot.cash))+row(sell?'Возврат · 80% цены':'Стоимость',coins(amount))+
 row('После '+(sell?'продажи':'покупки'),coins(pilot.cash+(sell?amount:-amount)))+
 (sell?'<p>Для новых полётов на этом самолёте его понадобится купить снова.</p>':'')+
 button('confirm:' +i+':'+(sell?'sell':'buy'),(sell?'Продать':'Купить')+' за '+num(amount)+' кр.',sell?'primary sale':'primary')+
 button('hangar:'+i,'Отмена','secondary'),'hangar:'+i)
}
export function campaign(pilot){
 const next=currentJob(pilot)
 const top='<div class="fleetTitle"><div><h1>Задания</h1><small>Пройдено '+pilot.done.length+' из '+jobs.length+'</small></div>'+wallet(pilot)+'</div>'
 const lead=next<0?'<p class="doneAll">Все рейсы выполнены. Их можно проходить снова за 60% награды.</p>':
 '<button class="nextJob" data-do="job:'+next+'">'+ic('Target',22)+'<span><small>Текущее задание · '+jobNumber(next)+'</small><b>'+jobs[next][0]+'</b></span>'+ic('ArrowRight',20)+'</button>'
 return top+lead+'<div class="grid missionGrid">'+jobs.map(([name,,p,,w,h,xp],i)=>{
  const done=pilot.done.includes(i),locked=!available(pilot,i)
  return '<button class="job glass '+(locked?'locked':done?'completed':'current')+'" data-do="job:'+i+'" '+(locked?'disabled':'')+'>'+
   cover(p)+'<div><div class="missionTop"><span>'+ic(locked?'LockKeyhole':done?'Check':'PlaneTakeoff',14)+jobNumber(i)+'</span>'+coins(payment(pilot,i))+'</div>'+
   '<h3>'+name+'</h3><span>'+planes[p].title+' · '+times[h]+'</span>'+
   '<small>'+(locked?'Пройдите задание '+jobNumber(i-1):done?'Повтор · 60% награды':weather[w]+' · +'+xp+' XP')+'</small></div></button>'
 }).join('')+'</div>'
}
export function briefingCard(pilot,i,lookup,level){
 const [title,desc,p,route,w,h,xp,final,maxSink,,manual,lateral]=jobs[i]
 const owned=owns(pilot,p),done=pilot.done.includes(i)
 const extras=[final?'Начало на глиссаде':'Полный маршрут со взлётом',weather[w]+' · '+times[h],
 'Снижение при касании до '+Math.min(maxSink,[5,3.3,1.9][level])+' м/с',
 ...(lateral?['Отклонение от оси до '+lateral+' м']:[]),
 ...(manual||level===2?['Ручной заход ниже '+Math.max(manual||0,level===2?120:0)+' м']:[])]
 show(title,cover(p)+'<div class="briefReward">'+coins(payment(pilot,i))+'<b>+'+xp+' XP</b><small>'+(done?'Повтор · 60%':'№ '+jobNumber(i))+'</small></div>'+
 '<h3>'+planes[p].title+'</h3><p>'+desc+'</p><div class="routingText">'+route.split(' ').map(id=>safe(lookup(id).city)).join(' → ')+'</div>'+
 '<ul class="requirements">'+extras.map(x=>'<li>'+x+'</li>').join('')+'</ul>'+
 (owned?button('accept:'+i,'Начать задание '+ic('ArrowRight')):'<p>Для задания нужен '+planes[p].title+'. На счету '+num(pilot.cash)+' кр.</p>'+button('jobPlane:'+p+':'+i,ic('Warehouse')+'В ангар · '+num(planes[p].price)+' кр.')))
}
