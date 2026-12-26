import {Coins,ShoppingBag,Warehouse,LockKeyhole,ShoppingCart,Box,Plane,PlaneTakeoff,PlaneLanding,Volume2,VolumeX,Settings,ChevronLeft,ChevronRight,ChevronDown,ArrowRight,ArrowLeftRight,Plus,Clock3,Route,Sun,Sunrise,Sunset,Moon,Cloud,CloudRain,Wind,BriefcaseBusiness,Target,Globe2,X,Search,Check,Trash2,Play,Pause,Camera,FastForward,SlidersHorizontal,Map,RotateCcw,House,Medal,Trophy,Star,Info,CircleHelp,Disc3,Navigation,ChevronsUp,Maximize2,Minimize2,BookOpen,Gamepad2,MoveHorizontal,RadioTower,Headset,ParkingCircle,MapPinned,Ticket} from 'lucide'
const icons={Coins,ShoppingBag,Warehouse,LockKeyhole,ShoppingCart,Box,Plane,PlaneTakeoff,PlaneLanding,Volume2,VolumeX,Settings,ChevronLeft,ChevronRight,ChevronDown,ArrowRight,ArrowLeftRight,Plus,Clock3,Route,Sun,Sunrise,Sunset,Moon,Cloud,CloudRain,Wind,BriefcaseBusiness,Target,Globe2,X,Search,Check,Trash2,Play,Pause,Camera,FastForward,SlidersHorizontal,Map,RotateCcw,House,Medal,Trophy,Star,Info,CircleHelp,Disc3,Navigation,ChevronsUp,Maximize2,Minimize2,BookOpen,Gamepad2,MoveHorizontal,RadioTower,Headset,ParkingCircle,MapPinned,Ticket}
export const $=s=>document.querySelector(s)
export const safe=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export function ic(name,size=20){
 return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+icons[name].map(([tag,attr])=>'<'+tag+' '+Object.entries(attr).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>'
}
export const btn=(cmd,icon,label,cls='round')=>'<button class="'+cls+'" data-do="'+cmd+'" aria-label="'+label+'" title="'+label+'">'+ic(icon)+'</button>'
export const modal=$('#modal')
export function show(title,body,close='close'){
 modal.innerHTML='<div class="sheet"><div class="sheetTitle"><h2>'+title+'</h2>'+(close?btn(close,'X','Закрыть'):'')+'</div>'+body+'</div>'
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
let timeout
export function notify(msg){
 const el=$('#notice')
 el.textContent=msg
 el.classList.add('visible')
 clearTimeout(timeout)
 timeout=setTimeout(()=>el.classList.remove('visible'),1850)
}
export const num=n=>Math.round(n).toLocaleString('ru-RU')
export const get=(k,fallback)=>{try{return JSON.parse(localStorage['fedya-'+k])??fallback}catch{return fallback}}
export const set=(k,v)=>{try{localStorage['fedya-'+k]=JSON.stringify(v);return true}catch{notify('На этом устройстве прогресс не сохраняется');return false}}
