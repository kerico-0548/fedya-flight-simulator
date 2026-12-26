export const planes=[
 {title:'Airbus A320neo',type:'Пассажирский лайнер', cruise:828,vr:139,stall:119,ref:136,thrust:3.58,fuel:17500,burn:2400,span:35.8,ground:3.8,roll:22,slope:10,gear:true,scale:1,runway:1600},
 {title:'Gulfstream G650',type:'Бизнес-джет',cruise:904,vr:120,stall:103,ref:120,thrust:4.08,fuel:14200,burn:1460,span:30.4,ground:2.61,roll:26,slope:11,gear:true,scale:.82,runway:1250},
 {title:'Cessna 172',type:'Лёгкий самолёт',cruise:222,vr:55,stall:46,ref:62,thrust:2.45,fuel:144,burn:26,span:11.1,ground:1.37,roll:37,slope:8,gear:false,scale:.33,runway:380},
 {title:'Boeing 747-8',type:'Дальнемагистральный лайнер',price:20000,engines:4,cruise:915,vr:157,stall:132,ref:150,thrust:3.14,fuel:176000,burn:10600,span:68.4,ground:5.46,roll:15,slope:6.4,gear:true,scale:1.98,runway:2550,tail:11.4},
 {title:'Airbus A380-800',type:'Двухпалубный лайнер',price:32000,engines:4,cruise:903,vr:154,stall:130,ref:147,thrust:3.01,fuel:250000,burn:14100,span:79.8,ground:6.4,roll:15,slope:5.7,gear:true,scale:2.24,runway:2700,tail:12.3},
 {title:'Airbus A340-600',type:'Дальнемагистральный лайнер',price:15000,engines:4,cruise:881,vr:153,stall:131,ref:148,thrust:2.98,fuel:155000,burn:8100,span:63.45,ground:5.12,roll:16,slope:5.8,gear:true,scale:1.93,runway:2600,tail:10.1},
 {title:'F-16C',type:'Лёгкий истребитель',price:12000,fighter:true,engines:1,cruise:1410,vr:143,stall:119,ref:148,thrust:8.1,fuel:3960,burn:2480,span:9.96,ground:1.82,roll:122,slope:31,gear:true,scale:.39,runway:1080,tail:15.5},
 {title:'Су-35С',type:'Тяжёлый истребитель',price:22000,fighter:true,engines:2,cruise:1560,vr:138,stall:111,ref:142,thrust:9.2,fuel:11500,burn:5100,span:15.3,ground:2.04,roll:106,slope:30,gear:true,scale:.56,runway:1020,tail:14.5}
]
export const weather=['Ясно','Облачно','Дождь','Боковой ветер'],times=['Утро','День','Закат','Ночь']
// Mission IDs are persistent. Name, briefing, aircraft, route, weather, hour, XP,
// starts on final, max sink rate, first payout, manual final height, lateral limit.
export const jobs=[
 ['Первая посадка','Посадите лёгкий самолёт в Пало-Альто и остановитесь на полосе.',2,'KSQL KPAO',0,1,100,true,5,1500],
 ['На высоте','Взлетите из Женевы и доставьте пассажиров в Цюрих.',0,'LSGG LSZH',1,0,180,false,5,2200],
 ['Ветер с моря','Выполните посадку в Ницце с боковым ветром.',1,'LFML LFMN',3,2,150,true,5,2900],
 ['Ночная смена','Пройдите маршрут из Москвы в Санкт-Петербург в темноте.',0,'UUEE ULLI',0,3,240,false,4,3600],
 ['Кавказский рейс','Доставьте груз из Сочи в Махачкалу с посадкой в Минеральных Водах.',1,'URSS URMM URML',2,1,400,false,3,4500],
 ['Альпийский экспресс','Приземлитесь в Инсбруке на закате со скоростью снижения до 2 м/с.',0,'LSZH LOWI',0,2,350,true,2,5300],
 ['Первый «Джамбо»','Перегоните новый 747 из Франкфурта в Мюнхен. Следите за углом подъёма носа.',3,'EDDF EDDM',1,1,440,false,3,6000],
 ['Тяжёлый борт','Посадите 747 в Токио на мокрую полосу до рассвета.',3,'RJBB RJTT',2,3,480,true,2.4,6800],
 ['Над пустыней','Поднимите F-16 из Лос-Анджелеса и пройдите через горы до Лас-Вегаса.',6,'KLAX KLAS',0,2,510,false,2.5,7500],
 ['Тихий океан','Выполните два коротких перелёта между Гавайскими островами при боковом ветре.',6,'PHNL PHOG PHTO',3,0,550,false,2.5,8200],
 ['Дальний борт','Доставьте пассажиров из Парижа в Лондон на A340. Остановитесь на мокрой полосе.',5,'LFPG EGLL',2,2,600,false,2.3,9000],
 ['Ветер с залива','Выдержите ось полосы в Дубае при порывистом ветре.',5,'OTHH OMDB',3,3,630,true,1.9,9800,0,9],
 ['Через Северное море','Пройдите три столицы с промежуточной посадкой в Амстердаме.',3,'EGLL EHAM LFPG',2,3,700,false,2,10600,0,9],
 ['Горы на рассвете','Перегоните Су-35С из Минеральных Вод в Сочи. Держитесь выше перевалов.',7,'URMM URSS',1,0,740,false,2,11400,0,8],
 ['Северные фьорды','Посадите самолёт в Бергене. На мокрой полосе удерживайте ось.',7,'ENGM ENBR',2,2,800,true,1.8,12200,0,7],
 ['Ночной экспресс','Пройдите две ночные посадки в Казани и Москве на тяжёлом лайнере.',3,'UUEE UWKD UUDD',1,3,850,false,1.8,13000,0,7],
 ['Над Адриатикой','Завершите заход в Венеции вручную. Снижайте тягу плавно.',1,'LIRF LIPZ',0,2,900,true,2.2,14000,65,8],
 ['Две палубы','Впервые посадите A380 в Гонконге вручную над водой.',4,'WSSS VHHH',1,1,960,true,2,15000,85,8],
 ['Золотое побережье','Доставьте пассажиров из Мельбурна в Сидней при боковом ветре.',4,'YMML YSSY',3,0,1050,false,2,16000,95,8],
 ['Чёрная вода','Завершите ночной заход над океаном на короткую полосу Сен-Мартена.',0,'TJSJ TNCM',1,3,1120,true,1.9,17500,110,7],
 ['Между скал','Пройдите заход между склонами в Куинстауне. Не пролетите зону касания.',1,'NZCH NZQN',1,2,1260,true,1.7,19000,130,6],
 ['Остров под дождём','Выполните точную посадку в дождь на Мадейре.',5,'LPPT LPMA',2,0,1350,true,1.6,20500,150,6],
 ['Большая дуга','Пролетите два этапа в Японии. Оба захода завершите вручную.',4,'RJBB RJTT RJAA',2,2,1480,false,1.6,22500,160,6],
 ['Горный капитан','Посадите лайнер в Инсбруке на закате при боковом ветре. Прицеливайтесь в центр полосы.',0,'LSZH LOWI',3,2,1800,true,1.4,25000,190,5]
]
export const ranks=[['Курсант',0],['Второй пилот',150],['Пилот',450],['Командир',950],['Инструктор',1600],['Шеф-пилот',3500],['Испытатель',7000],['Мастер полёта',12000],['Легенда неба',18000]]
export const cities={ENBR:'Берген',ENGM:'Осло',NZCH:'Крайстчерч',NZQN:'Куинстаун',LPMA:'Фуншал',LPPT:'Лиссабон',RJBB:'Осака',PHTO:'Хило',PHOG:'Кахулуи',PHNL:'Гонолулу',KLAS:'Лас-Вегас',TNCM:'Синт-Мартен',YMML:'Мельбурн',LIPZ:'Венеция',OTHH:'Доха',UUEE:'Москва',UUDD:'Москва',UUWW:'Москва',UUBW:'Жуковский',URSS:'Сочи',URMM:'Минеральные Воды',URML:'Махачкала',ULLI:'Санкт-Петербург',UWKD:'Казань',KJFK:'Нью-Йорк',KLAX:'Лос-Анджелес',KSFO:'Сан-Франциско',KSEA:'Сиэтл',KBFI:'Сиэтл',KSQL:'Сан-Карлос',KPAO:'Пало-Альто',EGLL:'Лондон',EGKK:'Лондон',LFPG:'Париж',LFMN:'Ницца',LFML:'Марсель',LSGG:'Женева',LSZH:'Цюрих',LOWI:'Инсбрук',LOWW:'Вена',EDDF:'Франкфурт',EDDM:'Мюнхен',LIRF:'Рим',LTFM:'Стамбул',OMDB:'Дубай',OMDW:'Дубай',RJTT:'Токио',RJAA:'Токио',VHHH:'Гонконг',VTBS:'Бангкок',WSSS:'Сингапур',USSS:'Екатеринбург',UNNT:'Новосибирск',URKK:'Краснодар',URKA:'Анапа',URMG:'Грозный',UMMS:'Минск',UKBB:'Киев',UFA:'Уфа',UWUU:'Уфа',UWWW:'Самара',UAAA:'Алматы',UACC:'Астана',UGTB:'Тбилиси',UBBB:'Баку',UDYZ:'Ереван',UUDL:'Ярославль',ULAA:'Архангельск',ULMM:'Мурманск',UHWW:'Владивосток',UNKL:'Красноярск',UHHH:'Хабаровск',UMKK:'Калининград',UIII:'Иркутск',USTR:'Тюмень',UUOB:'Белгород',UOOO:'Норильск',USPP:'Пермь',UWGG:'Нижний Новгород',URRP:'Ростов-на-Дону',USCC:'Челябинск',URWW:'Волгоград',UWPS:'Саранск',URMO:'Владикавказ',UNOO:'Омск',UWSG:'Саратов',USRR:'Сургут',UCFM:'Бишкек',UTTT:'Ташкент',YSSY:'Сидней',LEBL:'Барселона',LEMD:'Мадрид',EHAM:'Амстердам',CYYZ:'Торонто',LTAI:'Анталья',LCLK:'Ларнака',EDDB:'Берлин',ZBAA:'Пекин',ZSPD:'Шанхай'}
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

