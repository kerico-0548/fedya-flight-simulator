import {jobs,planes} from './data.js'
export const resale=i=>Math.floor((planes[i]?.price||0)*.8)
const valid=(x,limit)=>Number.isInteger(x)&&x>=0&&x<limit
const unique=x=>[...new Set(Array.isArray(x)?x:[])]
const count=x=>Number.isFinite(x)?Math.max(0,Math.floor(x)):0
export function loadPilot(saved={}){
 const done=unique(saved.done).filter(i=>valid(i,jobs.length)).sort((a,b)=>a-b)
 const owned=unique(saved.owned).filter(i=>valid(i,planes.length)&&planes[i].price)
 const flights=count(saved.flights)
 // Previously all six missions were independent. Keep recorded completions and
 // credit these pilots once for the landings they made before the store existed.
 const legacy=done.reduce((sum,i)=>sum+jobs[i][9],0)+Math.max(0,flights-done.length)*750
 return {xp:count(saved.xp),done,flights,km:Math.max(0,Number(saved.km)||0),
  log:Array.isArray(saved.log)?saved.log.slice(0,40):[],owned,
  promo5m:saved.promo5m===true,cash:saved.cash===undefined?legacy:count(saved.cash)}
}
export function redeem(pilot,code){
 if(String(code).trim().toUpperCase()!=='FEDYA5M')return {error:'Проверьте промокод и попробуйте ещё раз.'}
 if(pilot.promo5m)return {error:'Вы уже активировали этот промокод.'}
 return {profile:{...pilot,promo5m:true,cash:pilot.cash+5000000}}
}
export const owns=(pilot,i)=>valid(i,planes.length)&&(!planes[i].price||pilot.owned.includes(i))
export const currentJob=pilot=>jobs.findIndex((j,i)=>!pilot.done.includes(i))
export const available=(pilot,i)=>valid(i,jobs.length)&&(i===currentJob(pilot)||pilot.done.includes(i))
export const payment=(pilot,i)=>Math.round(jobs[i][9]*(pilot.done.includes(i)?.6:1))
export function trade(pilot,i,sell=false){
 const price=planes[i]?.price
 if(!price||owns(pilot,i)!==sell||!sell&&pilot.cash<price)return null
 return {...pilot,cash:pilot.cash+(sell?resale(i):-price),
  owned:sell?pilot.owned.filter(v=>v!==i):[...pilot.owned,i]}
}
export function completionError(s,mission){
 if(!s.end?.ok)return s.end?.reason||'Полёт не завершён'
 if(mission===null)return ''
 const j=jobs[mission]
 if(!j[7]&&(s.skipped||!s.departed))return 'Выполните весь этап со взлётом'
 if(s.touch>j[8])return 'Снижение '+s.touch.toFixed(2)+' м/с · Цель до '+j[8]+' м/с'
 if(j[11]&&Math.abs(s.impact.offset)>j[11])return 'Отклонение от оси '+Math.abs(s.impact.offset).toFixed(1)+' м · Цель до '+j[11]+' м'
 if(j[10]&&s.autoTouch)return 'Завершите заход вручную с высоты '+j[10]+' м'
 return ''
}
export function reward(pilot,s,mission,last,day=new Date().toLocaleDateString('ru-RU')){
 const plane=planes.indexOf(s.p)
 if(!owns(pilot,plane)||completionError(s,mission))return null
 const task=mission!==null
 if(task&&(!available(pilot,mission)||jobs[mission][2]!==plane))return null
 const first=task&&last&&!pilot.done.includes(mission)
 const xp=task&&last?jobs[mission][6]:Math.max(20,Math.round(75-10*s.touch))
 const distance=Math.max(0,Math.round(s.flown/1000))
 const landing=400+Math.round(100*Math.max(0,3-s.touch))+Math.min(distance,1500)
 const earned=task?(last?payment(pilot,mission):0):Math.round(landing*[.8,1,1.5][s.difficulty??1])
 const entry={route:s.from.code+' → '+s.to.code,plane:s.p.title,date:day,xp,rate:s.touch.toFixed(1),earned}
 return {xp,earned,first,profile:{...pilot,cash:pilot.cash+earned,xp:pilot.xp+xp,flights:pilot.flights+1,km:pilot.km+distance,
  log:[entry,...pilot.log].slice(0,40),done:first?[...pilot.done,mission]:pilot.done}}
}
