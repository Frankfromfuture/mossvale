import {yardGoods,yieldOf,tierOf,batchSlots} from './yard-kit.js'
import {diningRooms} from './dining.js'
import {fieldCount,halfBeds,timberTrees} from './highland.js'
import {items as basics} from '../../shared/town-residents.mjs'

export const seasons='春夏秋冬'
export const fairs=['花种交换会','夏夜果饮节','丰收长桌宴','冬至织物展']
export const dateOf=day=>({year:Math.floor((day-1)/48)+1,season:seasons[Math.floor((day-1)/12)%4],date:(day-1)%12+1})
const variety=[
 // harvest, name, price, seed, seed cost, planting seasons, wet nights, next flush, fruit colour
 ['wheat','小麦',3,'seed',1,'春夏秋冬',1,0,0xffbe45],
 ['turnip','樱桃萝卜',6,'radishSeed',2,'春秋',2,0,0xf94a61],
 ['pea','甜豌豆',8,'peaSeed',4,'春',3,2,0xb3df48],
 ['berry','红浆果',9,'berrySeed',5,'春夏',3,2,0xd83355],
 ['melon','蜜瓜',16,'melonSeed',5,'夏',4,0,0x9ad398],
 ['tomato','番茄',8,'redSeed',4,'夏秋',3,1,0xff5834],
 ['corn','玉米',10,'cornSeed',5,'夏秋',4,2,0xffd54a],
 ['squash','栗南瓜',19,'goldSeed',6,'秋',4,0,0xff9329],
 ['cabbage','雪松菜',8,'snowSeed',3,'冬春',2,0,0xc4edb2],
 ['crocus','雪番花',12,'budSeed',4,'冬',3,2,0xb697ff]
]
export const crops=Object.fromEntries(variety.map(([key,name,value,seed,cost,season,days,again,tint])=>[key,{key,name,value,seed,cost,season,days,again,tint}]))
export const items={...basics,
 ore:['铜矿',5,'萤石洞、溪铁铺'],rock:['石料',3,'萤石洞'],crystal:['萤晶',14,'萤石洞深处'],bar:['铜锭',13,'工坊熔炼'],
 morel:['羊肚菌',6,'林下菌丛'],hay:['干草',2,'山麓草棚、白绒牧社、松林、割麦'],egg:['鸡蛋',6,'蛋鸡小舍'],fleece:['羊毛',11,'绵羊棚'],
 cloth:['风纹布',24,'工坊织机'],mayo:['蛋黄酱',14,'工坊搅拌器'],juice:['果露',19,'工坊榨汁机'],compost:['腐叶肥',3,'林下菌丛、堆肥'],
 pie:['蜂蜜麦饼',16,'农舍厨房'],omelet:['菌菇煎蛋',20,'农舍厨房'],stew:['丰收炖菜',28,'农舍厨房'],prize:['金穗章',12,'优等收成与节庆']
}
for(const c of Object.values(crops)){
  items[c.key]??=[c.name,c.value,'露珠农庄 · '+c.season+'季种植']
  items[c.seed]??=[c.name+'种',c.cost,'四季种子摊 · '+c.season+'季']
}
export const title=k=>items[k]?.[0]||k
export const energy={apple:5,bread:10,teaLeaf:6,soup:16,berry:6,melon:14,turnip:4,tomato:6,pie:20,omelet:24,stew:36,juice:16}
for(const b of diningRooms)for(const [key,name,price,points] of b.menu){
  items[key]=[name,price,b.name]
  energy[key]=points
}
export const projects={
  furrows:['开北垄',12,{wood:2},'两片田各开 3 块，共 18 块菜畦'],
  coop:['蛋鸡小舍',18,{wood:3},'带两只小母鸡回家，喂食后隔天收蛋'],
  press:['酿造台',25,{wood:3,rock:2},'同时做两批果露、酱料或布匹'],
  can:['长嘴壶',14,{wood:1,bar:1},'一次浇完所有菜畦，只费 2 点体力'],
  hive:['蜂箱',20,{wood:3,flower:2},'每两天收蜜，花期产量翻倍'],
  fold:['绵羊棚',32,{wood:4,rock:3},'领养小羊，连续喂两天剪毛'],
  orchard:['果园',26,{wood:2,compost:2},'每两天结苹果，秋季多结两颗'],
  terrace:['开南垄',24,{rock:4,wood:3},'两片田共开满 24 块菜畦','furrows'],
  pick:['铜镐',24,{bar:2,wood:1},'凿石更省力，每次多得一份石料'],
  sprinkler:['引泉水车',40,{wood:3,bar:2,rock:5},'每天清晨自动浇灌，播种后立即补水','can'],
  glass:['玻璃暖房',56,{wood:5,bar:2,crystal:1},'增添两块全年保温的苗床，自动浇水','terrace']
}
export const recipes={
  flour:[{wheat:2},0,1],compost:[{hay:1,herb:1},0,2],bread:[{flour:1},0,1],soup:[{fish:1,herb:1},0,1],
  pie:[{honey:1,flour:1},0,1],omelet:[{egg:1,morel:1},0,1],stew:[{squash:1,corn:1},0,1],
  bar:[{ore:2,rock:1},60,1],mayo:[{egg:1},100,1,'press'],juice:[{berry:2},120,1,'press'],
  jam:[{apple:2},90,1,'press'],cloth:[{fleece:2},180,1,'press']
}
// The original counter recipes remain available alongside the farm recipes.
export const homeRecipes={soup:[{fish:1},'清鱼汤'],jam:[{apple:2},'手熬果酱'],teaLeaf:[{herb:1,water:1},'薄荷茶']}
export const kitchenFood=k=>Object.hasOwn(homeRecipes,k)||['bread','pie','omelet','stew','juice','mayo'].includes(k)

// Use the current floor's actual furniture, including after a house edit.
// The landing can be offset from the advertised door by the walking grid.
export function homeSpot(life,kind,selected){
  const {room,hero}=life
  if(room?.house.id!=='farmstead'||hero.flight||hero.path?.length)return
  return room.floors[hero.level]?.fixtures.find(o=>o.piece&&o.kind===kind&&!o.removed&&
    (!selected||o===selected)&&Math.hypot(o.door.x-hero.x,o.door.y-hero.y)<.72)
}
export const bundles=[
  ['修林间驿道',{wood:5,rock:5,ore:2},'矿洞和林场往返免费，林场多出一块木材'],
  ['摆满长桌',{bread:2,fish:1,egg:2,honey:1},'全镇街坊好感各加 1，每天多 8 点体力'],
  ['点亮夜市',{cloth:1,crystal:2,juice:1,prize:1},'集市亮起花灯，卖货多得两成，夜间也有摊贩']
]
const rand=(a,b)=>{
  let n=Math.imul(a+71,2654435761)^Math.imul(b+29,1597334677)
  n=Math.imul(n^(n>>>16),2246822507)
  return ((n^(n>>>13))>>>0)/4294967296
}
export const harvestable=b=>!!b?.key&&b.growth>=crops[b.key].days
// Both terraces open together. The last two slots belong to the greenhouse.
export const unlocked=f=>f.built.terrace?fieldCount:f.built.furrows?18:12
export const activeField=(f,i)=>i<fieldCount?i%halfBeds<unlocked(f)/2:!!f.built.glass
export const level=x=>Math.min(5,Math.floor(Math.sqrt(x/4)))
export const capacity=f=>36+level(f.xp.farm)*4+(f.gifts[1]?8:0)
export const countDay=t=>Math.floor(t/1440)+1
const allotment=(key,growth,wet=false)=>({key,growth,wet})
const suggested=season=>Object.values(crops).filter(c=>c.key!=='wheat'&&c.season.includes(season))
export const offers=day=>{
  const {season,date}=dateOf(day),choices=suggested(season)
  return [choices[day%choices.length].key,['wheat','egg','morel','fish','bread','apple','honey','wood'][date%8]]
}
export const calendarName=d=>dateOf(d).season+' '+dateOf(d).date+' 日'
export function startFarm(s){
  if(s.farm){
    const f=s.farm
    f.felled??={}
    f.consignment??={}
    f.sold??={}
    f.shopStock??={}
    f.receipts??=[]
    // Retire old deliveries exactly once, preserving their original quotes.
    if(f.shipping){
      for(const [k,lot] of Object.entries(f.shipping))addLot(f.consignment,k,lot.n,lot.amount)
      delete f.shipping
    }
    if(f.report)f.report=f.report.replace('出货到账','寄卖到账')
    // v0.32 put its two greenhouse seedlings immediately after the first 12 plots.
    const {soil}=s.farm
    if(soil.length===halfBeds+2)s.farm.soil=[...soil.slice(0,halfBeds),...Array.from({length:halfBeds},()=>({})),...soil.slice(halfBeds)]
    return
  }
  const {season}=dateOf(countDay(s.minutes)),first=suggested(season)[0]
  s.farm={energy:36,soil:[allotment('wheat',1),allotment(first.key,1),allotment('wheat',0,true),...Array.from({length:fieldCount+2-3},()=>({}))],
    built:{},felled:{},xp:{farm:0,mine:0,forest:0,care:0},gifts:{},stock:{},care:{},orders:0,album:{},consignment:{},sold:{},shopStock:{},receipts:[],crates:[],income:0,depth:0,medals:[],choice:'wheat'}
  for(const [k,n] of Object.entries({[first.seed]:3,seed:4,compost:2,hay:2}))s.bag[k]=(s.bag[k]||0)+n
}
export function rainOn(s){
  for(const b of s.farm.soil)if(b.key)b.wet=true
}
function settle(life,d){
  const {s}=life,f=s.farm,{season}=dateOf(d)
  // The keeper honours yesterday's quote on the entire consignment.
  // Unsold goods remain on his shelves, with no second payout on resale.
  const pay=pending(f)
  for(const [k,r] of Object.entries(f.consignment))f.shopStock[k]=(f.shopStock[k]||0)+r.n
  s.wallet+=pay;f.income+=pay
  f.consignment={};f.sold={}
  let lost=0,ready=0
  for(const [i,b] of f.soil.entries()){
    if(!b.key)continue
    if(!harvestable(b)&&b.wet)b.growth++
    if(harvestable(b))ready++
    else if(i<fieldCount&&!crops[b.key].season.includes(season)){f.soil[i]={};lost++;life.add('compost');continue}
    b.wet=i>=fieldCount||!!f.built.sprinkler
  }
  const put=(id,n)=>{f.stock[id]=Math.min(24,(f.stock[id]||0)+n)}
  const extra=yardGoods(f)
  for(const p of extra)if(!yieldOf(f,p.id).animal)put(p.id,p.tier)
  for(const id of ['coop','fold',...extra.map(p=>p.id)]){
    const animal=f.care[id]
    if(!animal?.fed)continue
    animal.fed=false
    animal.days++
    const def=yieldOf(f,id),days=def?.days||(id==='coop'?1:2)
    const base=def?.count||(id==='coop'?2:1)
    if(animal.days%days===0)put(id,base+tierOf(f,id)-1+(animal.love>=4?1:0)+(level(f.xp.care)>=3?1:0))
  }
  if(f.built.hive&&(d-f.built.hive)%2===0)put('hive',tierOf(f,'hive')+(f.soil.some(b=>b.key==='crocus')?1:0))
  if(f.built.orchard&&(d-f.built.orchard)%2===0)put('orchard',tierOf(f,'orchard')+(season==='秋'?4:2))
  f.energy=capacity(f);delete f.mine
  f.report=calendarName(d)+'，'+(pay?'麦浪寄卖行结清 '+pay+' 币，':'')+ready+' 块菜畦可收。'+(lost?lost+' 株过季苗收作了腐叶肥。':'')
  life.record(f.report)
}
// Every clock source, including time skips in other parts of town, crosses the same boundaries.
export function advanceFarm(life,from,end,isWet){
  if(end<from)return
  if(isWet(from)&&!life.wasWet)rainOn(life.s)
  for(let t=(Math.floor(from/180)+1)*180;t<=end;t+=180){
    if(t%1440===0)settle(life,countDay(t))
    if(isWet(t))rainOn(life.s)
  }
  life.wasWet=isWet(end)
}
export const products={coop:'egg',fold:'fleece',hive:'honey',orchard:'apple'}
export const meal=k=>energy[k]||0
export const farmDay=s=>countDay(s.minutes)
export const logging={energy:4,minutes:25,regrow:7}
// A single day stamp per root survives sleeping, season changes and reloads.
export function treeState(s,tree){
  const f=s.farm,cut=f.felled[tree.id]
  const age=cut==null?logging.regrow:Math.max(0,farmDay(s)-cut)
  const left=Math.max(0,logging.regrow-age)
  const stage=!left?3:age>=4?2:age>=2?1:0
  return {stage,left,label:['树桩','新芽','幼松','成松'][stage],
    wood:left?0:3+Number(tree.h>=4.25)+Number(level(f.xp.forest)>=2)}
}
// Bought goods cannot be resold endlessly at the same day's premium.
export function shopPrice(s,k){
  return crops[k]||['wood','rock','apple','bread','flower','herb','hay','compost','soup','pie'].includes(k)?Math.max(items[k][1],price(s,k)):items[k][1]
}
const seedTypes=new Set(Object.values(crops).map(c=>c.seed))
export const marketable=k=>Object.hasOwn(items,k)&&!seedTypes.has(k)&&!['water','paper','book','toy','star'].includes(k)
// The keeper also takes handmade goods such as wooden boats.
export const consignable=k=>Object.hasOwn(items,k)&&!seedTypes.has(k)&&k!=='water'
export const proceeds=ledger=>Object.values(ledger).reduce((sum,r)=>sum+r.amount,0)
export const pending=f=>proceeds(f.consignment)+proceeds(f.sold)
function addLot(ledger,k,n,amount){
  const lot=ledger[k]??={n:0,amount:0}
  lot.n+=n;lot.amount+=amount
}
export function farmOffer(s,k){
  const f=s.farm,r=f.consignment[k]
  if(r)return {n:r.n,unit:Math.ceil(r.amount/r.n)}
  if(f.shopStock[k]>0)return {n:f.shopStock[k],unit:shopPrice(s,k)}
}
// Payment happens at the counter, never while choosing a destination.
export function buyFromFarm(s,p,k,need){
  const f=s.farm,offer=farmOffer(s,k)
  if(!offer)return
  const n=Math.min(need,offer.n,Math.floor(p.book.coins/offer.unit))
  if(!n)return
  const lot=f.consignment[k],amount=lot&&n===lot.n?lot.amount:n*offer.unit
  if(lot){
    lot.n-=n;lot.amount-=amount
    if(!lot.n)delete f.consignment[k]
    addLot(f.sold,k,n,amount)
  }else if(!(f.shopStock[k]-=n))delete f.shopStock[k]
  f.receipts.unshift({buyer:p.id,k,n,amount,day:farmDay(s)})
  f.receipts.length=Math.min(f.receipts.length,6)
  return {n,amount}
}
export function price(s,k){
  const d=farmDay(s),p=items[k][1]
  return Math.ceil(p*(offers(d).includes(k)?1.5:1)*(s.farm.gifts[2]?1.2:1))
}
const ok=msg=>({ok:true,msg}),fail=msg=>({ok:false,msg})
export class Homestead{
  constructor(life){this.life=life;this.s=life.s;this.f=this.s.farm}
  get d(){return farmDay(this.s)}
  get today(){return dateOf(this.d)}
  work(cost,minutes,skill){
    const f=this.f
    f.energy-=cost
    if(skill)f.xp[skill]++
    this.life.time(minutes)
  }
  tend(i,act,key,wet=false){
    const {f,life}=this,b=f.soil[i]
    if(!b||!activeField(f,i))return fail('先把这片地开出来吧。')
    const fee=act==='all'?2:1
    if(f.energy<fee)return fail('歇一会儿，吃点东西再来。')
    let msg
    if(act==='plant'){
      const c=crops[key]
      if(!c||b.key)return fail('这块地已有作物。')
      if(i<fieldCount&&!c.season.includes(this.today.season))return fail('暖房里可以种过季作物。')
      if(!life.change({[c.seed]:1},{}))return fail('种匣空了，去集市买一包吧。')
      Object.assign(b,allotment(key,0,i>=fieldCount||wet||!!f.built.sprinkler))
      f.choice=key;msg='种下了'+c.name+'。'+(b.wet?'水分正好。':'再浇一次水吧。')
    }else if(act==='water'||act==='all'){
      const rows=act==='all'&&f.built.can?f.soil:[b]
      const dry=rows.filter(r=>r.key&&!r.wet&&!harvestable(r))
      if(!dry.length)return fail('眼下没有缺水的苗。')
      dry.forEach(r=>r.wet=true);msg='浇好了 '+dry.length+' 块地。'
    }else if(act==='feed'){
      if(b.rich||harvestable(b)||!life.change({compost:1},{}))return fail('需要一份腐叶肥，用干草和薄荷就能堆制。')
      b.rich=true;msg='肥料拌好了，收成会多一份。'
    }else if(act==='harvest'&&harvestable(b)){
      const c=crops[b.key],special=rand(this.d,i+f.xp.farm)<.1+level(f.xp.farm)*.06+(b.rich?.36:0)
      const n=2+(b.rich?1:0)+(i>=fieldCount?tierOf(f,'glass')-1:0)
      life.add(b.key,n);if(b.key==='wheat')life.add('hay')
      if(special)life.add('prize')
      f.album[b.key]=(f.album[b.key]||0)+n
      if(c.again&&(i>=fieldCount||c.season.includes(this.today.season))){b.growth=c.days-c.again;b.rich=false}
      else f.soil[i]={}
      msg=c.name+' × '+n+(c.key==='wheat'?'，干草 × 1':'')+(special?'，优等品获金穗章。':'，收进背包了。')
    }else if(act==='clear'&&b.key){life.add('compost');f.soil[i]={};msg='旧苗做成了腐叶肥。'}
    else return fail('还差几个好天气。')
    this.work(fee,5,act==='harvest'?'farm':null)
    return ok(msg)
  }
  build(id){
    const [name,fee,cost,,need]=projects[id],{life,f}=this
    if(f.built[id]||need&&!f.built[need])return fail('先完成前一项工程。')
    if(!life.change(cost,{},-fee))return fail('还缺一些材料或金币。')
    f.built[id]=this.d
    if(id==='coop'||id==='fold')f.care[id]={days:0,love:0,fed:false}
    if(id==='sprinkler')rainOn(this.s)
    this.work(0,30)
    return ok(name+'落成了。')
  }
  buy(k,n=1){
    const cost=shopPrice(this.s,k)*n
    return this.life.change({},{[k]:n},-cost)?ok(title(k)+' × '+n+' 收进背包，花了 '+cost+' 币。'):fail('铜币还差一点。')
  }
  atCounter(){
    const {room,hero}=this.life
    return room?.house.id==='oven'&&hero.level===0&&room.fixtures.slice(0,2).some(o=>
      !o.removed&&Math.hypot(hero.x-o.door.x,hero.y-o.door.y)<1.8)
  }
  consign(k,n){
    if(!this.atCounter())return fail('请到麦浪寄卖行柜台交货。')
    const keeper=this.life.keepers.get('oven')
    if(!keeper||!consignable(k)||!Number.isSafeInteger(n)||n<1||!this.life.change({[k]:n},{}))
      return fail('请再核对一下背包里的货。')
    const value=price(this.s,k)*n
    addLot(this.f.consignment,k,n,value)
    return ok(title(k)+' × '+n+' 已交给'+keeper.name+'，明早收 '+value+' 币。')
  }
  reclaim(k){
    if(!this.atCounter())return fail('请到麦浪寄卖行柜台取货。')
    const ledger=this.f.consignment
    if(!Object.hasOwn(ledger,k))return fail('这批货已经卖完了。')
    const n=ledger[k].n
    delete ledger[k]
    this.life.add(k,n)
    return ok('从寄卖行取回了'+title(k)+' × '+n+'。')
  }
  sell(k,n,unit=price(this.s,k)){
    const value=unit*n
    if(!Number.isSafeInteger(n)||n<1||!this.life.change({[k]:n},{},value))return fail('背包里的数量不够。')
    this.f.income+=value
    return ok('收到 '+value+' 币。')
  }
  care(id,act){
    const {f,life}=this,def=yieldOf(f,id),k=products[id]||def?.product,a=f.care[id]
    if(!k)return fail('请先从仓库放回设施。')
    if(!f.built[id])return fail('先建好'+projects[id][0]+'。')
    if(act==='take'&&f.stock[id]){
      const n=f.stock[id];life.add(k,n);f.stock[id]=0
      f.album[k]=(f.album[k]||0)+n;this.work(0,5,'care')
      return ok('收到了'+title(k)+' × '+n+'。')
    }
    if(act==='feed'&&a&&!a.fed){
      if(!life.change({hay:1},{}))return fail('麦田收割和林场都能拿到干草。')
      a.fed=true;this.work(0,5,'care');return ok('食槽里铺好了干草。')
    }
    if(act==='pet'&&a&&life.once('pat-'+id)){
      a.love=Math.min(5,a.love+1);this.work(0,5,'care')
      return ok(def?def.name+'里的小家伙凑了过来。':id==='coop'?'两只母鸡围着脚尖转个不停。':'小羊把头靠在你手心里。')
    }
    return fail('今天的活儿都做完啦。')
  }
  cook(k,quick=k==='teaLeaf',dine=false){
    const {f,life,s}=this
    if(kitchenFood(k)&&!homeSpot(life,'meal'))return fail('先回露珠农舍，在餐桌旁做饭。')
    const [cost,time,n,need]=quick?[homeRecipes[k][0],0,1]:recipes[k]
    if(need&&!f.built[need])return fail('先建好'+projects[need][0]+'。')
    if(time&&f.crates.length>=batchSlots(f))return fail('等这一批做好，取出来再开工。')
    // Commit the ingredients and the one serving together. A cancelled
    // animation never reaches this point or consumes an older portion.
    const serve=dine&&!time&&kitchenFood(k)&&meal(k)>0
    if(!life.change(cost,time||serve?{}:{[k]:n}))return fail('食材或原料还没备齐。')
    if(time)f.crates.push({k,n,until:s.minutes+time})
    if(!quick)this.work(0,10)
    if(serve){
      const gain=Math.max(0,Math.min(meal(k),capacity(f)-f.energy))
      f.energy+=gain
      return ok('吃完了'+title(k)+'，'+(gain?'恢复 '+gain+' 点体力。':'碗筷也洗好了。'))
    }
    return ok(title(k)+(time?'已开工，'+time+' 分钟后取货。':'做好了。'))
  }
  collect(i){
    const {k,n,until}=this.f.crates[i]
    if(this.s.minutes<until)return fail('还在加工。')
    this.life.add(k,n);this.f.crates.splice(i,1)
    return ok('取出了'+title(k)+'。')
  }
  eat(k){
    const {f}=this,v=Math.min(meal(k),capacity(f)-f.energy)
    if(!v||!this.life.change({[k]:1},{}))return fail('体力已经满了。')
    f.energy+=v;return ok('吃了'+title(k)+'，恢复 '+v+' 点体力。')
  }
  fell(id){
    const tree=timberTrees.find(o=>o.id===id),{hero}=this.life
    if(!tree||tree.removed||Math.hypot(hero.x-tree.x,hero.y-tree.y)>2)return fail('先走到松树旁。')
    const {wood,left}=treeState(this.s,tree)
    if(left)return fail('这棵松树还要长 '+left+' 天。')
    if(this.f.energy<logging.energy)return fail('吃点东西，恢复体力再来。')
    this.f.felled[id]=this.d
    this.life.add('wood',wood)
    this.work(logging.energy,logging.minutes,'forest')
    return ok('木材 +'+wood+'，背包里共有 '+this.s.bag.wood+' 份。')
  }
  forage(id){
    const {f,life}=this,wood=id==='grove',fee=wood?4:2
    if(f.energy<fee)return fail('先补充体力。')
    if(!life.once('gather-'+id))return fail('明天再来看看。')
    const bonus=level(f.xp.forest)>=2?1:0
    if(id==='hayloft'){
      life.add('hay',2);this.work(fee,15,'farm')
      return ok('从草棚捆了两束干草。')
    }
    const gain=wood?{wood:3+bonus+(f.gifts[0]?1:0),hay:2}:{morel:1+bonus,herb:1,compost:1,[['flower','berry','apple','crocus'][seasons.indexOf(this.today.season)]]:1}
    life.change({},gain);this.work(fee,25,'forest')
    return ok(Object.entries(gain).map(([k,n])=>title(k)+' × '+n).join('，'))
  }
  order(i){
    const {d,life}=this,k=offers(d)[i],n=i?3:2,customer=life.people[(d*7+i*5)%24]
    return {k,n,customer,value:n*price(this.s,k)+9,done:life.today('order-'+i)}
  }
  deliver(i){
    const {k,n,customer,value,done}=this.order(i)
    if(done||!this.life.change({[k]:n},{},value))return fail('还差些货，凑齐再来吧。')
    this.life.once('order-'+i);this.life.bond(customer,2);this.f.orders++;this.f.income+=value
    return ok(customer.name+'收下了'+title(k)+'，好感 +2，收到 '+value+' 币。')
  }
  donate(i){
    const {f,life}=this
    if(f.gifts[i]||!life.change(bundles[i][1],{}))return fail('物资还没备齐。')
    f.gifts[i]=true
    if(i===1){for(const p of life.people)life.bond(p,1);f.energy+=8}
    return ok('街坊们一块儿'+bundles[i][0]+'了。'+bundles[i][2]+'。')
  }
  festival(){
    const {f,life}=this,{date,season}=this.today,i=seasons.indexOf(season)
    if(date!==10||life.today('show')||!life.change({[['wheat','berry','apple','fleece'][i]]:1},{prize:1},20))return fail('先备好参展的物件。')
    life.once('show');if(!f.medals.includes(season))f.medals.push(season)
    for(const p of life.people)life.bond(p,1)
    return ok('花车为你停了下来！拿到金穗章、20 币和全镇街坊的好感。')
  }
  sleep(bed,nap=false){
    if(!homeSpot(this.life,'bed',bed))return fail('先回露珠农舍，走到床边。')
    this.life.time(nap?30:1440-this.s.minutes%1440+420)
    if(nap)return ok('小睡了半小时。')
    return ok(this.f.report)
  }
}

// Dig orthogonally from the entrance. A map lasts until midnight; each third
// landing is a permanent lift stop. The ore veins are stable across reloads.
export const neighbours=i=>[i-5,i+5,...(i%5?[i-1]:[]),...(i%5<4?[i+1]:[])].filter(j=>j>=0&&j<25)
export function chamber(f){
  return f.mine??={floor:Math.min(15,1+3*Math.floor((f.depth||0)/3)),open:[22]}
}
export function seam(d,floor,i){
  if(i===22)return 'door'
  const salt=d*37+floor*937
  if(i===Math.floor(rand(salt,81)*5))return floor===15?'treasure':'stairs'
  if(i===12)return 'ore'
  if(i===7&&floor%3===0)return 'crystal'
  const n=rand(salt,i)
  return n<.08?'spring':n<.19?'scree':n<.42?'ore':n<.42+floor*.012?'crystal':'rock'
}
export function dig(farm,i){
  const {f,d,life}=farm,m=chamber(f),type=seam(d,m.floor,i)
  if(!neighbours(i).some(j=>m.open.includes(j))||m.open.includes(i))return fail('从已经凿开的格子向四周挖。')
  const fee=Math.max(1,3-(f.built.pick?1:0)-(level(f.xp.mine)>=2?1:0))+(type==='scree'?2:0)
  if(f.energy<fee)return fail('体力不够，吃些东西再来。')
  m.open.push(i)
  let result
  if(type==='stairs'||type==='treasure'){
    f.depth=Math.max(f.depth,m.floor)
    if(type==='treasure'){
      f.vault=true;life.change({},{crystal:3,prize:1},45);result='打开洞底的矿工木箱，找到萤晶 × 3、金穗章和 45 币。'
    }else{
      m.floor++;m.open=[22]
      result='沿石阶下到第 '+m.floor+' 层。'+(m.floor%3===1?'升降机已接通。':'')
    }
  }else if(type==='spring'){
    f.energy=Math.min(capacity(f)+fee,f.energy+6);result='喝了一捧泉水，体力 +6。'
  }else{
    const k=type==='scree'?'rock':type,n=type==='scree'?3:k==='rock'&&f.built.pick?2:1
    life.add(k,n);result=title(k)+' × '+n
  }
  farm.work(fee,8,'mine')
  return ok(result)
}
