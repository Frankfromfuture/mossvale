import {impressions,hotelKeys} from '../../shared/town-visitors.mjs'
import {byId,closest,dist,roomAt,mod,inPark,eastPark,sand,bank} from './world.js'
import {townGates} from './avenues.js'
import {look} from './wardrobe.js'
import {residents,dayVisitors} from '../../shared/town-residents.mjs'
import {farmDay,shopPrice} from './farm.js'
import {menus} from './dining.js'
import {crowd,penalty,spreadAgenda,outing,afterMeal} from './crowding.js'
import {coffeeStop} from './river-inn.js'
import {stroll} from './stroll.js'

const colors=[0x309789,0xc65539,0xe5a328,0x47718d,0x80a850,0x614764]
const cycle=8*1440
// Four staggered arrivals per day, with a mix of hotel and guest-house stays.
const bookings=dayVisitors.map((guest,i)=>({
  guest,i,offset:Math.floor(i/4)*1440+456+(i%4)*90+(i%7)*6,
  gate:townGates[(i+Math.floor(i/4))%2]
}))
export function checkIns(life){
  const {s}=life
  if(s.minutes<life.nextArrival)return
  life.nextArrival=Infinity
  // On upgrade, restore valid keys before relocating former fifth-floor guests.
  const retired=({guest})=>(s.visits[guest.id]?.room??0)>hotelKeys.at(-1)
  const arrivals=!life.visitors.length&&bookings.some(retired)?
    [...bookings].sort((a,b)=>retired(a)-retired(b)):bookings
  for(const {guest,i,offset,gate} of arrivals){
    const arrival=offset+Math.floor((s.minutes-offset)/cycle)*cycle
    life.nextArrival=Math.min(life.nextArrival,arrival+cycle)
    const departure=arrival+guest.nights*1440+108+(i%3)*42
    if(s.minutes>=departure+180||life.visitors.some(p=>p.id===guest.id))continue
    let book=s.visits[guest.id]
    if(book?.arrival!==arrival){
      if(s.minutes>=departure)continue
      book=s.visits[guest.id]={arrival,day:farmDay(s),coins:(guest.nights+1)*(18+guest.stars*7),done:{}}
    }
    if(book.left)continue
    // Hold the key until the guest actually leaves. Preserve it across reloads.
    // Keep existing hotel keys. Each new booking may take the single river room.
    if(guest.home==='inn'&&book.riverside==null){
      book.riverside=!book.room&&!byId.home.removed&&s.minutes<departure&&
        !life.visitors.some(p=>p.home==='home')&&
        !Object.values(s.visits).some(b=>b.riverside&&!b.left&&b.until>s.minutes)
      if(book.riverside)book.until=departure
    }
    const home=book.riverside?'home':guest.home
    const suite=home==='inn'
    const free=key=>hotelKeys.includes(key)&&!life.visitors.some(p=>p.room===key)
    const room=suite?(free(book.room)?book.room:free(guest.room)?guest.room:hotelKeys.find(free)):null
    if(suite&&!room)continue
    if(book.room!==room&&book.position?.level)delete book.position
    book.room=room
    const bedroom=room?Math.floor(room/100)-1:1
    const models=guest.gender==='女'?[1,3,5,7,8,10,12,17,19,21]:[4,6,11,13,15,18,20,22]
    const model=guest.age>=60?(guest.gender==='女'?2:9):models[i%models.length]
    const outfit=look(residents[model])
    // A fresh game can start partway through a stay.
    const start=s.minutes-arrival>75?byId[home].door:gate.outside
    const p={...guest,home,i:i+28,room,bedroom,type:'visitor',book,arrival,departure,gate,
      style:{...outfit,hat:guest.age>=60?outfit.hat:i%3===0?'visor':null,hatColor:colors[(i+2)%colors.length],
        coat:i%2?'pack':'scarf',prop:guest.age>=60?'cane':'pack',trim:colors[(i+3)%colors.length]},color:colors[i%colors.length],...closest(start,true),
      level:0,rise:0,path:[],wait:0,walking:false,step:0,yaw:1}
    life.visitors.push(p)
    life.townsfolk.push(p)
  }
}
export function checkOut(life,p){
  if(dist(p,p.gate.outside)>1.5)return
  p.book.left=true
  delete p.book.position
  life.departed=true
}
const cafes=['bread','fish','fondue','pizzeria','quaygrill']
const prices={...menus,fish:['soup'],bread:['bread'],cafe:['tea'],flower:['flower'],books:['book']}
// Prices, crowding and preferences affect the destination. A booking
// belongs to this stay, independently of a resident's job and pantry.
function dining(s,p,people,meal){
  const start=(p.i+farmDay(s)+meal)%cafes.length
  const limit=p.stars<2?8:p.stars<4?12:16
  let best=Infinity,choice
  for(let i=0;i<cafes.length;i++){
    const id=cafes[(start+i)%cafes.length],place=byId[id]
    const guests=crowd(people,p,place)
    if(guests>=5)continue
    const food=prices[id].filter(k=>shopPrice(s,k)<=Math.min(limit,p.book.coins))
    if(!food.length)continue
    const score=dist(p,place)*.3+penalty(guests)+i*7-(p.stars>=4&&place.menu?14:0)
    if(score<best){
      best=score
      choice={place,item:food[(p.i+meal)%food.length]}
    }
  }
  return choice
}
export function visitPlan(s,p,wet,people){
  if(s.minutes>=p.departure){
    p.exit??={phase:'walk',kind:'departure',task:'离开小镇',place:{...p.gate.outside,name:p.gate.name}}
    return p.exit
  }
  const day=farmDay(s),t=mod(s.minutes,1440),lag=p.i%6*12
  const home=byId[p.home],seed=day*100+p.i
  if(p.agenda?.day!==day||p.agenda.wet!==wet||p.agenda.festival!==s.festival){
    const rows=[]
    const add=(t,kind,phase,place,task)=>rows.push({t,kind,phase,place,task})
    const walk=(at,fair=false)=>rows.push({t:at,kind:'leisure',phase:fair?'fair':'walk',...stroll(p,seed+at,home,fair)})
    add(0,'night','home',home,'在客房休息')
    if(wet)add(456+lag,'leisure','rain',byId[p.visit],p.interestTask)
    else walk(456+lag)
    add(660+lag,'lunch','lunch',null,'吃午饭')
    add(780+lag,'sight','visit',byId[p.visit],p.interestTask)
    if(!wet)walk(930+lag)
    add(1068+lag,'dinner','dinner',null,'吃晚饭')
    if(s.festival&&!wet)walk(1194,true)
    else if(!wet&&p.likes.includes('音乐'))add(1194,'evening','visit',byId.bluehour,'听爵士唱片')
    else if(!wet)walk(1194)
    else add(1194,'evening','rain',home,'在客厅听雨')
    add(1272+lag,'sleep','home',home,'回客房休息')
    p.agenda={day,rows,wet,festival:s.festival}
  }
  spreadAgenda(p,people)
  const coffee=coffeeStop(s,p)
  if(coffee)return coffee
  const row=p.agenda.rows.findLast(a=>a.t<=t)
  if(!row.settled){
    if(!row.place){
      const saved=p.book.meals?.[row.kind]
      const order=saved?{place:byId[saved.id],item:saved.item}:dining(s,p,people,row.kind==='lunch'?0:1)
      if(order){
        Object.assign(row,order)
        const meals=p.book.meals??={}
        meals[row.kind]={id:order.place.id,item:order.item}
      }else Object.assign(row,{place:home,task:'回住处吃点心'})
    }else if(['sight','leisure','evening'].includes(row.kind)){
      Object.assign(row,outing(p,row,people))
      if(row.kind==='sight'||row.place===byId.bluehour)row.item=prices[row.place.id]?.[0]
    }
    row.settled=true
  }
  return afterMeal(s,p,row,people)
}
export function guestArrival(life,p){
  const {book:b,activity:kind}=p
  if(kind==='departure'){checkOut(life,p);return}
  if(!p.to||p.to.type!=='house'||roomAt(p)?.house!==p.to||p.level!==p.targetLevel||b.done[kind])return
  b.done[kind]=true
  if(kind==='night'||kind==='sleep')return
  const item=p.agenda.rows.find(row=>row.kind===kind&&row.place===p.to)?.item
  const cost=item&&shopPrice(life.s,item)
  b.lastStop=p.to.id
  if(cost&&b.coins>=cost){
    b.coins-=cost
    b.lastPurchase={id:p.to.id,item}
  }
}

export function tripFacts(life,p){
  const {x,y}=p,room=roomAt(p)
  const scene=room?(p.level&&room.house.id===p.home?7:6):
    inPark(x,y)||eastPark(x,y)?3:sand(x,y)?2:y< -37.4?4:bank(x,y)<4?1:Math.hypot(x,y)<8?5:0
  const busy=life.townsfolk.filter(q=>q!==p&&p.level===q.level&&dist(q,p)<6&&roomAt(q)===room).length>=3
  const stop=p.book.lastStop
  return {scene,busy,stop,riverside:p.home==='home',room:p.room,festival:!!life.s.festival,arrival:p.arrival,departure:p.departure,
    paid:p.book.lastPurchase?.id===stop&&!!stop}
}
export function guestThought(life,p,sky){
  const trip=tripFacts(life,p)
  const {here,last,air,feeling}=impressions(p,{trip,sky,minute:mod(life.s.minutes,1440)})
  return (last||here)+'。'+air+'，'+feeling
}
