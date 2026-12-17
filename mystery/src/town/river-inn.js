import {byId,roomAt,mod} from './world.js'
import {farmDay} from './farm.js'
import {postEntry} from './livelihood.js'

export const roomPrice=12,cupPrice=5,dayWage=8
export const eligible=p=>p.job!=='学生'&&(p.profile?.age==null?!['p19','p20'].includes(p.id):p.profile.age>=18)
export const shiftOpen=s=>{
  const t=mod(s.minutes,1440)
  return t>=540&&t<720||t>=840&&t<1080
}
const job={phase:'work',kind:'barista',place:byId.home,task:'在河畔民宿冲咖啡'}
const stop={phase:'visit',kind:'espresso',place:byId.home,task:'在河畔民宿喝咖啡'}
export const payKey=p=>'barista-'+p.id
export function ledger(s){
  const book=s.riverInn,day=farmDay(s)
  if(book.day!==day)Object.assign(book,{day,cups:0,nights:0,wages:0})
  return book
}
function post(life,kind,n,text){
  const b=ledger(life.s)
  b[kind]+=kind==='wages'?-n:1
  b.balance+=n
  life.s.wallet+=n
  life.record('河畔民宿 · '+text+'　'+(n>0?'+':'')+n+' 铜币')
}
export function shift(life,p){
  const s=life.s
  if(s.riverInn.worker===p.id&&eligible(p)&&shiftOpen(s)&&!byId.home.removed&&
    (s.wallet>=dayWage||life.today(payKey(p))))return job
}
// Guests alternate short visits, leaving time for the walk from the far bank.
const starts=[558,630,852,924,996]
export function coffeeStop(s,p){
  if(byId.home.removed||(p.book.coins<cupPrice&&!p.book.done.espresso))return
  const t=mod(s.minutes,1440),slot=mod(p.i-28-(farmDay(s)-1)*4,12)
  if(slot>=5&&p.home!=='home'&&!p.likes.includes('咖啡')&&(slot+farmDay(s))%3===0)return
  const at=starts[slot%5]+(slot>=5?18:0)
  if(t>=at&&t<Math.min(at+80,at<720?720:1080))return stop
}
export function atCafe(p){
  return p&&!p.level&&!p.flight&&!p.path.length&&roomAt(p)?.house===byId.home
}
export function working(life,p){
  return p?.activity==='barista'&&shift(life,p)&&life.today(payKey(p))&&atCafe(p)&&!p.chatter&&p!==life.company?.person
}
export const waiting=p=>p.activity==='espresso'&&!p.book.done.espresso&&atCafe(p)
export function serve(life,p){
  if(!waiting(p)||p.book.coins<cupPrice)return false
  p.book.coins-=cupPrice
  p.book.done.espresso=true
  p.book.lastStop='home';p.book.lastPurchase={id:'home',item:'tea'}
  post(life,'cups',cupPrice,p.name+' 点了一杯咖啡')
  return true
}
export function workCounter(life,p){
  if(!atCafe(p)||!shift(life,p)||!life.once(payKey(p)))return
  post(life,'wages',-dayWage,'付给'+p.name+'日薪')
  postEntry(p,life.s.minutes,'河畔民宿日薪',dayWage)
}
export function guestService(life,p){
  if(p.activity==='espresso'){
    if(waiting(p)&&working(life,life.people.find(q=>q.id===life.s.riverInn.worker)))serve(life,p)
    return
  }
  // A stay spans midnight. Use the evening's date for both halves of the night.
  if(p.home!=='home'||!p.bed||p.level!==1||roomAt(p)?.house!==byId.home)return
  const night=Math.floor((life.s.minutes-720)/1440)
  if(night<Math.floor(p.arrival/1440)||p.book.lastNight===night||p.book.coins<roomPrice)return
  p.book.lastNight=night
  p.book.coins-=roomPrice
  post(life,'nights',roomPrice,p.name+' 入住二楼河景房')
}
