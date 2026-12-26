export const planes=[
 {title:'Airbus A320neo',type:'Пассажирский лайнер', cruise:828,vr:139,stall:119,ref:136,thrust:3.58,fuel:17500,burn:2400,span:35.8,ground:3.8,roll:22,slope:10,gear:true,scale:1,runway:1600},
 {title:'Gulfstream G650',type:'Бизнес-джет',cruise:904,vr:120,stall:103,ref:120,thrust:4.08,fuel:14200,burn:1460,span:30.4,ground:2.61,roll:26,slope:11,gear:true,scale:.82,runway:1250},
 {title:'Cessna 172',type:'Лёгкий самолёт',cruise:222,vr:55,stall:46,ref:62,thrust:2.45,fuel:144,burn:26,span:11.1,ground:1.37,roll:37,slope:8,gear:false,scale:.33,runway:380}
]
export const weather=['Ясно','Облачно','Дождь','Боковой ветер'],times=['Утро','День','Закат','Ночь']
export const jobs=[
 ['Первая посадка','Посадите лёгкий самолёт в Пало-Альто и остановитесь на полосе.',2,'KSQL KPAO',0,1,100,true],
 ['На высоте','Взлетите из Женевы и доставьте пассажиров в Цюрих.',0,'LSGG LSZH',1,0,180],
 ['Ветер с моря','Выполните посадку в Ницце с боковым ветром.',1,'LFML LFMN',3,2,150,true],
 ['Ночная смена','Пройдите маршрут из Москвы в Санкт-Петербург в темноте.',0,'UUEE ULLI',0,3,240],
 ['Кавказский рейс','Доставьте груз из Сочи в Махачкалу с посадкой в Минеральных Водах.',1,'URSS URMM URML',2,1,400],
 ['Альпийский экспресс','Приземлитесь в Инсбруке на закате со скоростью снижения до 2 м/с.',0,'LSZH LOWI',0,2,350,true,2]
]
export const ranks=[['Курсант',0],['Второй пилот',150],['Пилот',450],['Командир',950],['Инструктор',1600]]
export const cities={UUEE:'Москва',UUDD:'Москва',UUWW:'Москва',UUBW:'Жуковский',URSS:'Сочи',URMM:'Минеральные Воды',URML:'Махачкала',ULLI:'Санкт-Петербург',UWKD:'Казань',KJFK:'Нью-Йорк',KLAX:'Лос-Анджелес',KSFO:'Сан-Франциско',KSEA:'Сиэтл',KBFI:'Сиэтл',KSQL:'Сан-Карлос',KPAO:'Пало-Альто',EGLL:'Лондон',EGKK:'Лондон',LFPG:'Париж',LFMN:'Ницца',LFML:'Марсель',LSGG:'Женева',LSZH:'Цюрих',LOWI:'Инсбрук',LOWW:'Вена',EDDF:'Франкфурт',EDDM:'Мюнхен',LIRF:'Рим',LTFM:'Стамбул',OMDB:'Дубай',OMDW:'Дубай',RJTT:'Токио',RJAA:'Токио',VHHH:'Гонконг',VTBS:'Бангкок',WSSS:'Сингапур',USSS:'Екатеринбург',UNNT:'Новосибирск',URKK:'Краснодар',URKA:'Анапа',URMG:'Грозный',UMMS:'Минск',UKBB:'Киев',UFA:'Уфа',UWUU:'Уфа',UWWW:'Самара',UAAA:'Алматы',UACC:'Астана',UGTB:'Тбилиси',UBBB:'Баку',UDYZ:'Ереван',UUDL:'Ярославль',ULAA:'Архангельск',ULMM:'Мурманск',UHWW:'Владивосток',UNKL:'Красноярск',UHHH:'Хабаровск',UMKK:'Калининград',UIII:'Иркутск',USTR:'Тюмень',UUOB:'Белгород',UOOO:'Норильск',USPP:'Пермь',UWGG:'Нижний Новгород',URRP:'Ростов-на-Дону',USCC:'Челябинск',URWW:'Волгоград',UWPS:'Саранск',URMO:'Владикавказ',UNOO:'Омск',UWSG:'Саратов',USRR:'Сургут',UCFM:'Бишкек',UTTT:'Ташкент',YSSY:'Сидней',LEBL:'Барселона',LEMD:'Мадрид',EHAM:'Амстердам',CYYZ:'Торонто',LTAI:'Анталья',LCLK:'Ларнака',EDDB:'Берлин',ZBAA:'Пекин',ZSPD:'Шанхай'}
const names={UUEE:'Шереметьево',UUDD:'Домодедово',UUWW:'Внуково',ULLI:'Пулково',URSS:'Адлер',URML:'Уйташ',UWKD:'Казань',EGLL:'Хитроу',LFPG:'Шарль-де-Голль',KJFK:'Кеннеди',RJTT:'Ханэда',USSS:'Кольцово',UNNT:'Толмачёво'}
export function airport([id,iata,town,name,iso,lat,lon,elev,len,hdg,width,size,l,r]){
 const city=cities[id]||town||name
 return {id,iata,code:iata||id,city,alias:town+' '+name,name:names[id]||name,iso,lat,lon,elev,len:len||[3000,2100,950][size],hdg,width:Math.max(width||[48,40,25][size],18),size,l,r,estimated:!len}
}
export const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[- .,']/g,'')
export const ru= new Intl.DisplayNames(['ru'],{type:'region'})
const country=id=>{try{return ru.of(id)}catch{return id}}
export function search(q,db){
 q=norm(q)
 if(!q)return 'UUEE UUDD UUWW URSS ULLI URML UWKD OMDB LTFM EGLL LFPG KJFK KSFO RJTT LSZH'.split(' ').map(id=>db.get(id)).filter(Boolean)
 const exact=[],prefix=[],rest=[]
 for(const a of db.values()){
  if(a.id.toLowerCase()===q||a.iata.toLowerCase()===q){exact.push(a);continue}
  const keys=a.keys??=norm(a.city+' '+a.alias+' '+a.name+' '+a.iso+' '+country(a.iso))
  if(a.code.toLowerCase().startsWith(q)||a.id.toLowerCase().startsWith(q)||keys.startsWith(q))prefix.push(a)
  else if(keys.includes(q)&&rest.length<70)rest.push(a)
 }
 return [...exact,...prefix,...rest].slice(0,70)
}
export const rad=Math.PI/180, R=6371000,clamp=(x,l,h)=>Math.max(l,Math.min(h,x)), angle=x=>(x%360+540)%360-180
export function distance(a,b){
 let h=Math.sin((a.lat-b.lat)*rad/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((a.lon-b.lon)*rad/2)**2
 return 2*R*Math.asin(Math.min(1,Math.sqrt(h)))
}
export function bearing(a,b){
 let p=a.lat*rad,q=b.lat*rad,d=(b.lon-a.lon)*rad
 return (Math.atan2(Math.sin(d)*Math.cos(q),Math.cos(p)*Math.sin(q)-Math.sin(p)*Math.cos(q)*Math.cos(d))/rad+360)%360
}
export function move(a,h,d){
 const t=d/R,b=h*rad,p=a.lat*rad
 const v=Math.asin(clamp(Math.sin(p)*Math.cos(t)+Math.cos(p)*Math.sin(t)*Math.cos(b),-1,1))
 return {lat:v/rad,lon:angle(a.lon+Math.atan2(Math.sin(b)*Math.sin(t)*Math.cos(p),Math.cos(t)-Math.sin(p)*Math.sin(v))/rad)}
}
export function local(a,b,axis=0){
 const d=distance(a,b),h=(bearing(a,b)-axis)*rad
 return {x:d*Math.sin(h),z:-d*Math.cos(h)}
}
export const km=d=>Math.round(d/1000).toLocaleString('ru-RU')+' км'
export const dir=h=>String(Math.round((h+360)%360)%360).padStart(3,'0')+'°'

