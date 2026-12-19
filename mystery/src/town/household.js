import {byId,objects,rooms,place,dist,hash,closest,roomAt} from './world.js'
import {interactionMotionSpeed,mealMotionSpeed} from './motion.js'
import {manner} from './resident-actions.js'
import {crowd,penalty} from './crowding.js'
import {shopPrice,title,farmOffer,buyFromFarm} from './farm.js'

export const recipes={turnip:'萝卜汤',tomato:'炖番茄',fish:'香煎河鱼',bread:'烤面包',apple:'烤苹果',
  wheat:'麦粥',pea:'甜豌豆汤',berry:'浆果碗',melon:'蜜瓜拼盘',corn:'煮玉米',squash:'南瓜汤',cabbage:'炒雪松菜',
  egg:'煎蛋',morel:'煎羊肚菌',flour:'面饼',honey:'蜂蜜吐司',jam:'果酱面包',mayo:'拌沙拉',
  pie:'蜂蜜麦饼',omelet:'菌菇煎蛋',stew:'丰收炖菜',juice:'果露',soup:'鱼汤',teaLeaf:'薄荷茶',tea:'茶'}
// Supplies bought for work do not count as meals in the pantry.
const supplies={裁缝:['cloth','fleece'],木匠:['wood','bar'],花匠:['flower','crocus','compost'],果农:['compost'],船工:['wood','cloth'],画师:['cloth','crystal'],养蜂人:['flower','crocus'],矿工:['bar','rock']}
const vendors=[...objects.filter(o=>o.kind==='stall'),byId.shop,byId.bread]
const fresh=['turnip','tomato','apple']
function list(s,p,shop){
  const goods=shop===byId.bread?['bread']:shop.fruit||shop===byId.shop?fresh:['fish']
  return goods.filter(k=>shopPrice(s,k)<=p.book.coins)
}
// Choose an affordable stop on the way home. Count walkers as well as
// people at the counter, and hold the address through checkout and reload.
function market(s,p,people,kind,need){
  const f=s.farm
  if(!byId.oven.removed){
    // Prefer current consignments, then yesterday's stock. Subtract other
    // shoppers' plans without charging them or locking the owner's goods.
    for(const shelf of [f.consignment,f.shopStock]){
      const choices=Object.keys(shelf).filter(k=>recipes[k]||kind==='shop'&&(p.want===k||supplies[p.job]?.includes(k)))
      const first=choices.indexOf(p.want)
      if(first>0)choices.unshift(...choices.splice(first,1))
      for(const key of choices){
        const {unit,n}=farmOffer(s,key)
        if(unit>p.book.coins)continue
        let available=n
        for(const q of people){
          const e=q.book?.errand
          if(q!==p&&q.book?.day===p.book.day&&q.activity===e?.kind&&e?.vendor==='oven'&&e.key===key&&
            (e.stage==='pick'||e.stage==='pay'))available-=e.need
        }
        if(available>0)return {vendor:'oven',key,need:Math.min(available,recipes[key]?need:1,Math.floor(p.book.coins/unit))}
      }
    }
  }
  const home=byId[p.home],seed=p.book.day*100+p.i
  let best=Infinity,order
  for(const shop of vendors){
    const goods=list(s,p,shop)
    if(!goods.length)continue
    const waiting=crowd(people,p,shop)
    const score=dist(p,shop)+dist(shop,home)*.65+penalty(waiting)*1.5+hash(seed,shop.i)*17
    if(score<best){
      const key=goods[Math.floor(hash(seed,72)*goods.length)]
      best=score
      order={vendor:shop.id,key}
    }
  }
  return order
}
function begin(s,p,kind,people){
  const b=p.book,stock=Object.keys(recipes).find(k=>b.stock[k]>0)
  const portions=Object.values(b.stock).reduce((n,v)=>n+v,0)
  const need=kind==='shop'?Math.max(0,2-portions):Number(!stock)
  const order=kind!=='early'&&need&&market(s,p,people,kind,need)
  if(order)return {kind,need,...order,stage:'pick',left:4}
  if(kind!=='shop'&&stock)return kitchenStep(p,{kind,key:stock},'rinse')
  return {kind,stage:'empty',task:need?'钱不够，回家休息':'整理家中存粮'}
}

// Durations use game minutes. The same clock drives both the station and
// the hands, so a conversation, pause or reload keeps the current beat.
export function kitchenStep(p,e,stage){
  const seed=hash(p.book.day*100+p.i,{early:1,lunch:2,dinner:3}[e.kind])
  const pace=(.9+.2*seed)/manner(p).tempo/mealMotionSpeed
  const span=({rinse:4.8,prep:3.2,cook:5.6,serve:9,wash:5.6})[stage]*pace
  const wait=stage==='serve'&&e.kind==='dinner'&&p.kin?39:0
  return Object.assign(e,{stage,span,left:span+wait,seed})
}

export const busy=(p,people,...stages)=>people.some(q=>q!==p&&q.home===p.home&&
  q.book?.errand&&q.activity===q.book.errand.kind&&stages.includes(q.book.errand.stage))

// Only the stage, chosen goods and remaining time go into the save. Rebuild
// world references here, including if a resident moved to another house.
export function household(s,p,row,people){
  const {kind}=row,b=p.book
  if(kind==='early'&&!rooms[byId[p.home].i].kitchen)return
  if(kind!=='shop'&&!(row.atHome&&(kind==='early'||kind==='lunch'||kind==='dinner')))return
  if(b.errand?.kind!==kind){
    if(b.done[kind])return
    b.errand=begin(s,p,kind,people)
  }
  const e=b.errand
  if(e.stage==='rinse'&&p.stage!=='rinse'&&people.some(q=>q!==p&&q.home===p.home&&
      (q.stage==='rinse'||q.stage==='wash')))e.stage='queue'
  if(row.active?.stage===e.stage&&row.active.key===e.key&&row.active.vendor===e.vendor)return row.active
  const buying=e.stage==='pick'||e.stage==='pay'
  const item=e.key&&title(e.key)
  if(kind==='shop'&&e.vendor)row.place=place(e.vendor)
  const task={pick:'挑选'+item,pay:'结账买'+item,store:'收好'+item,rest:'在家歇脚',queue:'等水槽空出来',rinse:'清洗'+item,prep:'处理'+item,wash:'洗碗筷',
    cook:'做'+recipes[e.key],serve:'吃'+recipes[e.key],empty:e.task}[e.stage]
  return row.active={kind,key:e.key,vendor:e.vendor,phase:row.phase,atHome:row.atHome,cheap:row.cheap,stage:e.stage,task,place:buying?place(e.vendor):byId[p.home]}
}

export function station(p,people){
  const {stage,to}=p
  if(stage==='pick'||stage==='pay'){
    if(to.type==='house')return rooms[to.i].fixtures[0].door
    const slots=[0,-1,1,-2,2].map(i=>closest({x:to.x+i,y:to.y+to.r+1-.25*Math.abs(i)},true))
    return slots.find(a=>!people.some(q=>q!==p&&q.to===to&&q.destination&&dist(q.destination,a)<.7))||slots[p.i%slots.length]
  }
  const room=rooms[to.i],k=room.kitchen
  if(stage==='cook')return k.cook
  if(stage==='rinse'||stage==='wash')return k.sink
  if(stage==='prep')return k.prep
  // A person still crossing town must not displace a cook from the hob.
  const others=people.filter(q=>q!==p&&q.to===to&&q.destination&&q.targetLevel===k.level)
  const free=a=>dist(closest(a),closest(k.cook))>.6&&!others.some(q=>dist(closest(q.destination),closest(a))<.7)
  if(stage==='serve')return k.chairs.find(free)||k.chairs.find(a=>!others.some(q=>q.destination===a))||k.chairs[0]
  return room.seats.filter(free).sort((a,b)=>dist(a,k.prep)-dist(b,k.prep))[0]||k.prep
}

// Time spent travelling and chatting never counts as picking or cooking.
export function workAtStation(s,p,minutes,postEntry,people){
  const b=p.book,e=b.errand
  if(!e||p.stage==='empty'||p.stage==='serve')return true
  if(p.to.type==='house'?roomAt(p)?.house!==p.to||p.level!==p.targetLevel:dist(p,p.to)>3.25)return false
  const room=rooms[byId[p.home].i]
  if(e.stage==='queue'){
    if(!busy(p,people,'rinse','wash'))kitchenStep(p,e,'rinse')
    return false
  }
  const target=p.stage==='pick'||p.stage==='pay'?p.to:room.fixtures.find(o=>o.kind==='kitchen')||room.world(room.kitchen.counter)
  p.yaw=Math.atan2(target.y-p.y,target.x-p.x)
  // Both sides of a sale read the buyer's remaining work. The kitchen
  // already applies its own rate when assigning a station.
  const shopping=e.stage==='pick'||e.stage==='pay'||e.stage==='store'
  e.left-=minutes*(shopping?interactionMotionSpeed:1)
  if(e.left>0)return false
  if(e.stage==='store')e.stage='rest'
  else if(e.stage==='pick')Object.assign(e,{stage:'pay',left:2})
  else if(e.stage==='pay'){
    let n,amount
    const local=p.to===byId.oven
    if(local){
      const sale=buyFromFarm(s,p,e.key,e.need)
      if(!sale){
        // A lot may have been reclaimed or sold during the walk.
        b.errand=begin(s,p,e.kind,people)
        return false
      }
      n=sale.n;amount=sale.amount
    }else{
      const price=shopPrice(s,e.key)
      n=Math.min(e.need,Math.floor(b.coins/price))
      amount=n*price
    }
    if(n){
      if(recipes[e.key])b.stock[e.key]=(b.stock[e.key]||0)+n
      else b.mood=Math.min(100,b.mood+6)
      postEntry(p,s.minutes,(local?'买了你寄卖的':'买了')+title(e.key)+' × '+n+' · '+p.to.name,-amount)
    }
    if(e.kind==='shop')b.done.shop=true
    Object.assign(e,{stage:n?'store':'empty',paid:n,left:4,task:'钱不够，回家休息'})
    if(n&&e.kind!=='shop')kitchenStep(p,e,'rinse')
  }else if(e.stage==='rinse'){
    if(!busy(p,people,'prep'))kitchenStep(p,e,'prep')
  }else if(e.stage==='prep'){
    // The first finished preparation claims this stove, even within a single
    // fast-forward tick. Keep the next person's ingredients on the board.
    if(!busy(p,people,'cook'))kitchenStep(p,e,'cook')
  }else if(e.stage==='cook')kitchenStep(p,e,'serve')
  else if(e.stage==='wash')e.stage='rest'
  return false
}
