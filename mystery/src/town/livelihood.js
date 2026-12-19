// Everyone keeps a separate purse, cupboard and record of friendships.
// The day planner is shared by the street, the profile and fast-forward.
import {careers,interests,timeOffset} from '../../shared/town-special.mjs'
import {residents,workLines,originalCount} from '../../shared/town-residents.mjs'
import {byId,rooms,gatherings,hash,mod,clamp,dist,roomAt} from './world.js'
import {shopPrice,title,dateOf,farmDay,energy} from './farm.js'
import {site} from './highland.js'
import {menus} from './dining.js'
import {crowd,penalty,spreadAgenda,outing,afterMeal} from './crowding.js'
import {casualPlay} from './practice.js'
import {habits,stroll} from './stroll.js'
import {household,workAtStation,kitchenStep,busy,recipes} from './household.js'

const pay={学生:18,退休:21,暂时休息:16,医生:36,旅店老板:35,站长:32,老师:30,调酒师:31,矿工:32,
  厨师:29,奶酪师:30,披萨师:29,烧烤师:31,守塔人:30,观星人:32,摄影师:29,磨坊主:30,面包师:27,
  邮差:25,滑手:24,店主:30,杂货店主:30,护林员:29,木匠:30,咖啡师:26,球场看守:24,乐手:28}
export const occupations=Object.keys(careers).filter(k=>!['镇民','暂时休息'].includes(k))
export function contract(p){
  const role=p.profile?.job||p.job
  const late=['调酒师','守塔人','观星人'].includes(role)
  const early=['面包师','磨坊主','牧场工','糕点师','邮差','果农'].includes(role)
  return {rate:pay[role]??27,shift:late?'晚班':early?'早班':'日班',late,early,
    income:({学生:'助学金',退休:'退休金',暂时休息:'生活补贴'})[role]||'工资'}
}
export function openBook(s,p){
  const day=farmDay(s)
  const a=s.accounts[p.id]??={day,coins:32+p.i%7*2,stock:mod(s.minutes,1440)>=450?{apple:1}:{apple:1,bread:1},full:66,mood:68,
    done:{},worked:0,links:{},history:[]}
  p.book=a
  a.job=p.job
}
export function purchaseFromPlayer(p,minute,k,cost){
  const b=p.book
  if(b.coins<cost)return false
  if(p.type==='visitor'){
    b.coins-=cost;b.fromPlayer=k
    return true
  }
  if(food.includes(k))b.stock[k]=(b.stock[k]||0)+1
  else b.mood=Math.min(100,b.mood+6)
  postEntry(p,minute,'向你买了'+title(k),-cost)
  return true
}
export function postEntry(p,minute,what,amount=0){
  const b=p.book
  b.coins+=amount
  b.history.unshift({at:Math.floor(minute),what,amount})
  if(b.history.length>18)b.history.pop()
}
const count=b=>Object.values(b.stock).reduce((s,n)=>s+n,0)
const food=Object.keys(recipes)
const restaurants=['fish','pizzeria','fondue','quaygrill','bread']
const dishes={...menus,fish:['soup'],bread:['bread']}
const outings=[[0,1,3],[2,4,1],[0,2,3],[4,5,0]]
const indoor=['books','tea','go','cafe','inn','bath']
const meetingTime=[450,630,810,1050]
const pastimes=['听人读故事','围坐喝茶','对弈','喝一杯咖啡','在门厅小聚','泡温泉']
function diner(p,day,meal){
  const origin=byId[meal?p.home:p.work]
  const choices=restaurants.map(id=>byId[id]).sort((a,b)=>dist(origin,a)-dist(origin,b))
  const near=choices.filter(b=>dist(b,origin)<79)
  const options=near.length?near:choices.slice(0,2)
  return options[(p.i+day+meal)%options.length]
}
const dailyKey=(p,d)=>mod(p.i-(d-1)*5,24)
const extra=p=>p.i>=originalCount
// Partners leave together. The legacy resident joins the bonfire pair
// (their indoor gathering on rainy days) instead of waiting in an empty group.
function rendezvous(p,d,wet){
  const seat=extra(p)?19:dailyKey(p,d),slot=Math.floor(seat/6)
  const i=seat%6<3?seat%3:(seat+d-1)%3
  const k=outings[slot][i],place=wet?byId[indoor[k]]:gatherings[k]
  return {slot,place,lag:6*((i+Math.floor(hash(d,slot)*3))%3),group:'p'+slot+'-'+i,task:wet?pastimes[k]:place.event.activity}
}
function leisure(s,p,d,wet){
  const i=p.i+d
  if(p.profile&&(!p.profile.details||p.profile.details.likes)){
    const [id,task]=interests[p.profile.likes[(d-1)%p.profile.likes.length]]
    return ['leisure','visit',byId[id],task]
  }
  if(p.book?.mood<42)return ['leisure','visit',byId.bath,'泡温泉放松']
  if(wet)return ['leisure','rain',byId[p.visit],'在屋里歇脚']
  if(dateOf(d).date===10)return ['leisure','visit',i%2?site.parade:site.trade,'去风谷集看花车']
  if(i%4===1){
    const origin=byId[i%3?'shop':'bread']
    const nearby=['sawyer','fieldlab','dairy','oven','loom','fairhall'].map(id=>byId[id]).filter(v=>dist(origin,v)<85)
    if(nearby.length)return ['leisure','visit',nearby[i%nearby.length],'逛风谷集']
  }
  return ['leisure','visit',byId[p.visit],'去串门']
}
export function itinerary(s,p,wet){
  const day=farmDay(s),c=p.agenda
  if(c&&c.day===day&&c.wet===wet&&c.festival===s.festival)return c
  const home=byId[p.home],job=contract(p),meet=rendezvous(p,day,wet)
  const i=p.i+day,lag=(p.i%6)*6,offset=timeOffset(p.profile?.clock)
  const wake=clamp(354+lag+offset+(job.late?54:job.early?-36:0),288,meet.slot===0?408:468)
  const rows=[],seed=day*100+p.i,{likes,outgoing}=habits(p)
  const stagger=(key,n)=>6*Math.floor(hash(seed,key)*n)
  const add=(t,kind,phase,place,task,atHome=false)=>rows.push({t,kind,phase,place,task,atHome})
  const branch=p.work===residents[p.i]?.work&&p.branch
  const duty=(t,second=false)=>second&&branch?add(t,'work','work',byId[branch[0]],branch[1]):
    add(t,'work','work',byId[p.work],p.workTask||workLines[p.i])
  const free=t=>{
    const likes=p.profile?.likes
    if(!wet&&likes&&(!p.profile.details||p.profile.details.likes)&&['散步','闲逛'].includes(likes[(day-1)%likes.length]))
      rows.push({t,kind:'leisure',phase:'walk',...stroll(p,seed+17,byId[p.work])})
    else add(t,...leisure(s,p,day,wet))
  }
  const shop=t=>add(t,'shop','visit',byId.shop,'买菜')
  const sleep=t=>add(t,'sleep','home',home,'回家休息')
  add(0,'night','home',home,'在家休息')
  add(wake,'early','early',home,'在家吃早饭',true)
  add((wet&&meet.slot===1?552:meetingTime[meet.slot])+(meet.lag||0),'meet',wet?'rain':'play',meet.place,'和朋友'+meet.task)
  const start=meet.slot===0?552:wake+54
  const noon=meet.slot===1?708+stagger(1,9):666+stagger(1,11)
  if(job.late)free(start)
  else duty(start)
  const lunchHome=hash(seed,2)<(outgoing ? .16 : .32)
  add(noon,'lunch','lunch',lunchHome?home:diner(p,day,0),lunchHome?'在家做午饭':'吃午饭',lunchHome)
  if(job.late){
    shop(meet.slot===2?906:noon+84)
    duty(meet.slot===2?1002:906+lag,!!branch)
  }else{
    if(meet.slot!==2||branch){
      if(p.i===residents.length)free(noon+84)
      else duty(noon+84,true)
    }
    shop(p.work==='oven'?984:900+stagger(3,9))
    if(meet.slot!==3)free(1008+lag)
  }
  // Allow for the detour around the farm and a chance conversation after
  // unloading groceries. Visitors can have a full town crossing ahead.
  const outing=!job.late&&meet.slot!==3?rows.at(-1):null
  const trip=outing?dist(home,outing.place):0
  const tourEnd=outing?outing.t+Math.max(66+stagger(11,3),6*Math.ceil((trip*.55+18)/6)):0
  const family=p.kin?.family
  const supper=family?family.dinner:meet.slot===3?1128+stagger(4,8):Math.max(1068+stagger(4,14),tourEnd)
  const cook=!!family||hash(seed,5)<(/烘焙|做饭|厨师|面包师/.test(likes) ? .76 : outgoing ? .32 : .55)
  const dinner=cook?home:diner(p,day,1)
  add(supper,'dinner','dinner',dinner,family?'和'+p.kin.relation+'在家吃晚饭':cook?'在家做晚饭':'吃晚饭',cook)
  const evening=supper+Math.max(family?96:0,72+stagger(6,4),cook&&trip?6*Math.ceil((trip*.5+30)/6):0)
  const bedtime=job.late?1332+lag:clamp(1296+stagger(7,10)+offset,1272,1362)
  const walkAt=(t,from)=>rows.push({t,kind:'evening',phase:s.festival?'fair':'walk',...stroll(p,seed,from,s.festival)})
  if(job.late)duty(supper+84)
  else if(wet){
    const k=Math.floor(hash(seed,8)*indoor.length)
    add(evening,'evening','rain',byId[indoor[k]],pastimes[k])
  }else if(s.festival)walkAt(evening,dinner)
  else if(meet.slot===3)free(evening)
  else{
    const jazz=hash(seed,9)<(/音乐|爵士|乐手/.test(likes) ? .64 : outgoing ? .31 : .09)
    const leave=evening+48+stagger(10,4)
    if(jazz&&leave+36<=bedtime){
      add(evening,'evening','visit',byId.bluehour,'听爵士唱片')
      walkAt(leave,byId.bluehour)
    }else walkAt(evening,dinner)
  }
  sleep(bedtime)
  rows.sort((a,b)=>a.t-b.t)
  const end=rows[rows.findLastIndex(r=>r.kind==='work')+1].t
  return p.agenda={day,wet,festival:s.festival,rows,end,meet,job}
}
// Decide when leaving, counting people on the way as well as those seated.
// Hold the choice until the next activity so two diners never chase a vacancy.
function reserve(s,p,row,people){
  const home=byId[p.home],b=p.book
  if(row.kind==='meet'||row.kind==='leisure'||row.kind==='evening'){
    const play=casualPlay(s,p,row,people)
    if(play||row.kind==='meet')return play
    return outing(p,row,people)
  }
  if(!['lunch','dinner'].includes(row.kind))return
  const done=b.done[row.kind]
  if(done?.shop)return {place:byId[done.shop],atHome:done.home,cheap:done.cheap,task:done.task}
  if(b.errand?.kind===row.kind)return {place:home,atHome:true}
  if(row.atHome)return
  const busy=new Map()
  const load=place=>{
    if(!busy.has(place))busy.set(place,crowd(people,p,place))
    return busy.get(place)
  }
  const space=place=>load(place)<Math.min(5,rooms[place.i].seats.length-2)
  const affordable=place=>dishes[place.id].some(k=>shopPrice(s,k)<=b.coins)
  const cheap=!affordable(row.place)
  if(cheap&&!count(b)&&affordable(byId.bread)&&space(byId.bread))
    return {place:byId.bread,cheap:true,task:'买个面包吃'}
  if(!cheap){
    const options=restaurants.map(id=>byId[id]).filter(place=>space(place)&&affordable(place))
    const score=place=>dist(p,place)+penalty(load(place))-(place===row.place?25:0)+hash(b.day*100+p.i,place.i)*8
    const choice=options.sort((a,b)=>score(a)-score(b))[0]
    if(choice&&dist(p,choice)<112)return {place:choice}
  }
  return {place:home,atHome:true,cheap,task:row.kind==='lunch'?'在家做午饭':'在家做晚饭'}
}
export function current(s,p,wet,people){
  const a=itinerary(s,p,wet),t=mod(s.minutes,1440)
  if(people)spreadAgenda(p,people)
  let row=a.rows.findLast(r=>r.t<=t)
  // If the stove was busy, finish the meal before the following outing.
  // A later appointment or bedtime still clears an interrupted errand.
  const meal=p.book?.errand?.kind
  const tidying=meal&&['serve','wash'].includes(p.book.errand.stage)
  if((meal==='dinner'||meal==='lunch'||meal==='early'&&tidying)&&row.kind!==meal&&row.kind!=='sleep'&&
    (!p.book.done[meal]||tidying)){
    const previous=a.rows[a.rows.indexOf(row)-1]
    if(previous?.kind===meal)row=previous
  }
  if(people&&!row.settled){
    Object.assign(row,reserve(s,p,row,people))
    row.settled=true
  }
  if(!people)return row
  return household(s,p,row,people)||afterMeal(s,p,row,people)
}

function consume(b,preferred){
  const k=b.stock[preferred]>0?preferred:food.find(k=>b.stock[k]>0)
  if(k&&!--b.stock[k])delete b.stock[k]
  return k
}
function meal(s,p,kind){
  const b=p.book,shop=p.to.id,label={early:'早饭',lunch:'午饭',dinner:'晚饭'}[kind]
  const home=p.atHome
  b.done[kind]={home,cheap:p.cheap,shop,task:p.task}
  const list=home?[]:dishes[shop]||[]
  const choice=list.filter(k=>shopPrice(s,k)<=b.coins)
  const ordered=choice.length?choice[(p.i+b.day)%choice.length]:null
  const cost=ordered?shopPrice(s,ordered):0
  const k=ordered||consume(b,p.stage==='serve'?b.errand.key:null)
  p.mealDish=k
  p.mealProp=k?(['soup','turnip','tomato'].includes(k)?'cup':'loaf'):null
  if(p.stage==='serve'){
    kitchenStep(p,b.errand,'serve')
    const r=rooms[p.to.i],table=r.fixtures.find(o=>o.kind==='table')||r.world(r.kitchen.table)
    p.yaw=Math.atan2(table.y-p.y,table.x-p.x)
  }
  if(k)b.full=Math.min(100,b.full+19+(energy[k]||4))
  else b.mood=Math.max(0,b.mood-12)
  const cooked=p.stage==='serve'&&recipes[k]
  postEntry(p,s.minutes,label+' · '+(cooked?'自制'+cooked:k?title(k):'没吃上')+' · '+p.to.name,-cost)
}
export function befriend(p,q,minute,place){
  if(p.type==='visitor'||q.type==='visitor')return
  const a=p.book,b=q.book
  if(a.done['talk-'+q.id]||b.done['talk-'+p.id])return
  for(const [who,friend] of [[p,q],[q,p]]){
    const book=who.book
    book.done['talk-'+friend.id]=true
    book.links[friend.id]=Math.min(100,(book.links[friend.id]||0)+3)
    book.mood=Math.min(100,book.mood+9)
    postEntry(who,minute,'和'+friend.name+'在'+(place||who.to.name)+'相聚')
  }
}
function social(life,p){
  const q=life.townsfolk.find(q=>q!==p&&q.activity==='meet'&&p.agenda.meet.group===q.agenda?.meet.group&&
    q.to===p.to&&!q.path.length&&q!==life.company?.person&&!q.chatter&&q!==life.target&&q!==life.speaker&&
    roomAt(q)===roomAt(p)&&q.level===p.level)
  if(!q)return
  p.friend=q.name;p.social=1;p.yaw=Math.atan2(q.y-p.y,q.x-p.x)
  q.friend=p.name;q.social=1;q.yaw=p.yaw+Math.PI
  befriend(p,q,life.s.minutes)
}
export function rollDay(s,p){
  const b=p.book,d=farmDay(s)
  if(b.day===d)return
  b.day=d;b.done={};b.worked=0;delete b.shift;delete b.errand
}
export function attend(life,p,minutes){
  const s=life.s,b=p.book,kind=p.activity
  if(kind==='night'||(p.to.type==='house'&&(roomAt(p)?.house!==p.to||p.level!==p.targetLevel)))return
  if(kind==='meet'){if(!p.social)social(life,p);return}
  if(kind==='work'){
    b.shift??={...p.agenda.job,name:p.job,end:p.agenda.end}
    b.worked+=minutes
    b.full=Math.max(0,b.full-minutes*.095)
    b.mood=Math.max(0,b.mood-minutes*.075)
    if(b.full<25&&count(b)){
      const snack=consume(b)
      b.full+=22+(energy[snack]||4)
      postEntry(p,s.minutes,'工间加餐 · '+title(snack))
    }
  }
  if(b.done[kind]&&p.stage!=='store'){
    // Only arriving at the table settles a meal. Returning the dishes to
    // the sink is another real walk, never a second serving.
    if(p.stage==='serve'&&(b.errand.left-=minutes)<=0){
      if(!busy(p,life.townsfolk,'rinse','wash'))kitchenStep(p,b.errand,'wash')
    }else if(p.stage==='wash')workAtStation(s,p,minutes,postEntry,life.townsfolk)
    return
  }
  if(p.stage&&!workAtStation(s,p,minutes,postEntry,life.townsfolk))return
  b.done[kind]=true
  if(kind==='work')postEntry(p,s.minutes,'到岗 · '+p.to.name)
  else if(kind==='shop')postEntry(p,s.minutes,p.task)
  else if(['early','lunch','dinner'].includes(kind))meal(s,p,kind)
  else if(kind==='sleep'){
    b.full=Math.max(0,b.full-30)
    b.mood=Math.min(100,b.mood+8)
    postEntry(p,s.minutes,'回到'+p.to.name+'休息')
  }else{
    b.mood=Math.min(100,b.mood+14)
    b.full=Math.max(0,b.full-12)
    postEntry(p,s.minutes,p.task+' · '+p.to.name)
  }
}
// Settle the first contract actually worked today. An interrupted shift
// earns a portion of the rate. Changing occupations never pays a second time.
export function payroll(p,minute){
  const b=p.book,job=b.shift
  if(!job||b.done.pay||minute<(b.day-1)*1440+job.end)return
  b.done.pay=true
  const n=Math.round(job.rate*Math.min(1,b.worked/120))
  postEntry(p,minute,job.name+job.income,n)
}
