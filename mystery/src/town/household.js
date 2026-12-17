import {byId,objects,rooms,place,dist,hash,closest,roomAt} from './world.js'
import {crowd,penalty} from './crowding.js'
import {shopPrice,title} from './farm.js'

export const recipes={turnip:'萝卜汤',tomato:'炖番茄',fish:'香煎河鱼',bread:'烤面包',apple:'烤苹果'}
const vendors=[...objects.filter(o=>o.kind==='stall'),byId.shop,byId.bread]
const fresh=['turnip','tomato','apple']
function list(s,p,shop){
  const goods=shop===byId.bread?['bread']:shop.fruit||shop===byId.shop?fresh:['fish']
  return goods.filter(k=>shopPrice(s,k)<=p.book.coins)
}
// Choose an affordable stop on the way home. Count walkers as well as
// people at the counter, and hold the address through checkout and reload.
function market(s,p,people){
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
  const order=need&&market(s,p,people)
  if(order)return {kind,...order,need,stage:'pick',left:4}
  if(kind!=='shop'&&stock)return {kind,key:stock,stage:'prep',left:4}
  return {kind,stage:'empty',task:need?'钱不够，回家休息':'整理家中存粮'}
}

// Only the stage, chosen goods and remaining time go into the save. Rebuild
// world references here, including if a resident moved to another house.
export function household(s,p,row,people){
  const {kind}=row,b=p.book
  if(kind!=='shop'&&!(row.atHome&&(kind==='lunch'||kind==='dinner')))return
  if(b.errand?.kind!==kind){
    if(b.done[kind])return
    b.errand=begin(s,p,kind,people)
  }
  const e=b.errand
  if(row.active?.stage===e.stage)return row.active
  const buying=e.stage==='pick'||e.stage==='pay'
  const item=e.key&&title(e.key)
  if(kind==='shop'&&e.vendor)row.place=place(e.vendor)
  const task={pick:'挑选'+item,pay:'结账买'+item,store:'收好'+item,rest:'在家歇脚',prep:'准备'+item,
    cook:'做'+recipes[e.key],serve:'吃'+recipes[e.key],empty:e.task}[e.stage]
  return row.active={kind,phase:row.phase,atHome:row.atHome,cheap:row.cheap,stage:e.stage,task,place:buying?place(e.vendor):byId[p.home]}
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
  // A person still crossing town must not displace a cook from the hob.
  const others=people.filter(q=>q!==p&&q.to===to&&q.destination&&q.targetLevel===k.level)
  const free=a=>dist(closest(a),closest(k.cook))>.6&&!others.some(q=>dist(closest(q.destination),closest(a))<.7)
  if(stage==='serve'||p.activity==='early')return k.chairs.find(free)||k.chairs.find(a=>!others.some(q=>q.destination===a))||k.chairs[0]
  return [k.prep,...room.seats].filter(free).sort((a,b)=>dist(a,k.prep)-dist(b,k.prep))[0]||k.prep
}

// Time spent travelling and chatting never counts as picking or cooking.
export function workAtStation(s,p,minutes,postEntry,people){
  const b=p.book,e=b.errand
  if(!e||p.stage==='empty'||p.stage==='serve')return true
  if(p.to.type==='house'?roomAt(p)?.house!==p.to||p.level!==p.targetLevel:dist(p,p.to)>3.25)return false
  const room=rooms[byId[p.home].i]
  const target=p.stage==='pick'||p.stage==='pay'?p.to:room.world(room.kitchen.counter)
  p.yaw=Math.atan2(target.y-p.y,target.x-p.x)
  e.left-=minutes
  if(e.left>0)return false
  if(e.stage==='store')e.stage='rest'
  else if(e.stage==='pick')Object.assign(e,{stage:'pay',left:2})
  else if(e.stage==='pay'){
    const price=shopPrice(s,e.key),n=Math.min(e.need,Math.floor(b.coins/price))
    if(n){
      b.stock[e.key]=(b.stock[e.key]||0)+n
      postEntry(p,s.minutes,'买了'+title(e.key)+' × '+n+' · '+p.to.name,-price*n)
    }
    if(e.kind==='shop')b.done.shop=true
    Object.assign(e,{stage:n?e.kind==='shop'?'store':'prep':'empty',paid:n,left:4,task:'钱不够，回家休息'})
  }else if(e.stage==='prep'){
    // The first finished preparation claims this stove, even within a single
    // fast-forward tick. Keep the next person's ingredients on the board.
    const occupied=people.some(q=>q!==p&&q.to===p.to&&
      (q.stage==='cook'||q.stage==='prep'&&q.book.errand?.stage==='cook'))
    if(!occupied)Object.assign(e,{stage:'cook',left:7})
  }else if(e.stage==='cook')e.stage='serve'
  return false
}
