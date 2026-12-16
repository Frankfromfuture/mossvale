// Everyone keeps a separate purse, cupboard and record of friendships.
// The day planner is shared by the street, the profile and fast-forward.
import {careers,interests,timeOffset} from '../../shared/town-special.mjs'
import {residents,workLines} from '../../shared/town-residents.mjs'
import {byId,objects,fields,gatherings,mod,clamp,dist,roomAt} from './world.js'
import {shopPrice,title,dateOf,farmDay,energy} from './farm.js'
import {site} from './highland.js'
import {menus} from './dining.js'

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
export function setTrade(p,job){
  if(!occupations.includes(job))return
  const [work,workTask,prop,coat,hat]=careers[job]
  Object.assign(p,{job,work,workTask,agenda:null,style:{...p.style,prop,coat,hat}})
  p.book.job=job
}
export function openBook(s,p){
  const day=farmDay(s)
  const a=s.accounts[p.id]??={day,coins:32+p.i%7*2,stock:mod(s.minutes,1440)>=450?{apple:1}:{apple:1,bread:1},full:66,mood:68,
    done:{},worked:0,links:{},history:[]}
  p.book=a
  if(p.type==='visitor')setTrade(p,occupations.includes(a.job)?a.job:p.job)
  a.job=p.job
}
export function purchaseFromPlayer(p,minute,k,cost){
  const b=p.book
  if(b.coins<cost)return false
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
const food=['bread','apple','turnip']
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
const extra=p=>p.i>=residents.length
// Six neighbours per session, with new pairs each morning. Visitors meet
// in twos at a public venue. A legacy custom resident joins the last group.
function rendezvous(p,d,wet){
  if(extra(p)){
    const pair=p.type==='visitor'?Math.floor((p.i-28)/2):15
    const club=(pair+d)%indoor.length
    return {slot:pair%4,place:byId[indoor[club]],task:pastimes[club],group:'v'+pair}
  }
  const seat=dailyKey(p,d),slot=Math.floor(seat/6)
  const i=seat%6<3?seat%3:(seat+d-1)%3
  const k=outings[slot][i],place=wet?byId[indoor[k]]:gatherings[k]
  return {slot,place,group:'p'+slot+'-'+i,task:wet?pastimes[k]:place.event.activity}
}
function leisure(s,p,d,wet){
  const i=p.i+d
  if(p.type==='visitor')return ['tour','visit',p.trail,'沿街逛逛']
  if(p.profile&&(!p.profile.details||p.profile.details.likes)){
    const [id,task]=interests[p.profile.likes[(d-1)%p.profile.likes.length]]
    return ['leisure','visit',byId[id],task]
  }
  if(p.book?.mood<42)return ['leisure','visit',byId.bath,'泡温泉放松']
  if(wet)return ['leisure','rain',byId[p.visit],'在屋里歇脚']
  if(dateOf(d).date===10)return ['leisure','visit',i%2?site.parade:site.trade,'去风谷集看花车']
  if(i%4===0)return ['leisure','play',fields[i%fields.length],'去球场活动']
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
  const rows=[]
  const add=(t,kind,phase,place,task,atHome=false)=>rows.push({t,kind,phase,place,task,atHome})
  const duty=t=>add(t,'work','work',byId[p.work],p.workTask||workLines[p.i])
  const free=t=>add(t,...leisure(s,p,day,wet))
  const shop=t=>add(t,'shop','visit',byId[i%3?'shop':'bread'],i%3?'采购苹果':'采购面包')
  const sleep=t=>add(t,'sleep','home',home,'回家休息')
  add(0,'night','home',home,'在家休息')
  add(wake,'early','early',home,'在家吃早饭',true)
  add(wet&&meet.slot===1?552:meetingTime[meet.slot],'meet',wet?'rain':extra(p)?'visit':'play',meet.place,'和朋友'+meet.task)
  const start=meet.slot===0?552:wake+54
  const noon=meet.slot===1?726:684+lag
  if(job.late)free(start)
  else duty(start)
  add(noon,'lunch','lunch',diner(p,day,0),'吃午饭')
  if(job.late){
    shop(meet.slot===2?906:noon+84)
    duty(meet.slot===2?1002:906+lag)
  }else{
    if(meet.slot!==2){
      if(p.i===residents.length)free(noon+84)
      else duty(noon+84)
    }
    shop(912+lag)
    if(meet.slot!==3)free(1008+lag)
  }
  const supper=meet.slot===3?1140:1080+lag
  add(supper,'dinner','dinner',i%3===0?home:diner(p,day,1),i%3===0?'在家吃晚饭':'吃晚饭',i%3===0)
  if(job.late)duty(supper+84)
  else if(s.festival&&!wet)add(1218,'evening','fair',objects[0],'参加河灯会')
  else if(meet.slot===3)free(1218)
  else if(!wet&&i%3===1)add(1182+lag,'evening','visit',byId.bluehour,'听爵士唱片')
  else add(1182+lag,'evening',wet?'rain':'walk',wet?byId.tea:objects[0],wet?'听雨喝茶':'在喷泉边散步')
  sleep(job.late?1332+lag:clamp(1296+lag+offset,1272,1362))
  rows.sort((a,b)=>a.t-b.t)
  const end=rows[rows.findLastIndex(r=>r.kind==='work')+1].t
  return p.agenda={day,wet,festival:s.festival,rows,end,meet,job}
}
export function current(s,p,wet){
  const a=itinerary(s,p,wet),t=mod(s.minutes,1440)
  const row=a.rows.findLast(r=>r.t<=t)
  // A lean purse changes both the destination and the meal, before setting off.
  if((row.kind==='dinner'||row.kind==='lunch')&&p.book&&!row.atHome){
    const b=p.book,done=b.done[row.kind]
    const cheap=done?done.cheap:b.coins<Math.min(...dishes[row.place.id].map(k=>shopPrice(s,k)))
    if(cheap){
      const home=done?done.home:count(b)>0||b.coins<shopPrice(s,'bread')
      return {...row,place:byId[home?p.home:'bread'],atHome:home,cheap:true,task:home?'回家吃点东西':'买个面包吃'}
    }
  }
  return row
}

function consume(b){
  const k=food.find(k=>b.stock[k]>0)
  if(k&&!--b.stock[k])delete b.stock[k]
  return k
}
function meal(s,p,kind){
  const b=p.book,shop=p.to.id,label={early:'早饭',lunch:'午饭',dinner:'晚饭'}[kind]
  const home=p.atHome
  b.done[kind]={home,cheap:p.cheap}
  const list=home?[]:dishes[shop]||[]
  const choice=list.filter(k=>shopPrice(s,k)<=b.coins)
  const ordered=choice.length?choice[(p.i+b.day)%choice.length]:null
  const cost=ordered?shopPrice(s,ordered):0
  const k=ordered||consume(b)
  p.mealProp=k?(k==='soup'?'cup':'loaf'):null
  if(k)b.full=Math.min(100,b.full+19+(energy[k]||4))
  else b.mood=Math.max(0,b.mood-12)
  postEntry(p,s.minutes,label+' · '+(k?title(k):'没吃上')+' · '+p.to.name,-cost)
}
function groceries(s,p){
  const b=p.book,k=p.to.id==='shop'?'apple':'bread'
  const price=shopPrice(s,k),n=Math.max(0,Math.min(2-count(b),Math.floor(b.coins/price)))
  if(n)b.stock[k]=(b.stock[k]||0)+n
  postEntry(p,s.minutes,n?'买了'+title(k)+' × '+n+' · '+p.to.name:count(b)>=2?'家中存粮充足':'钱不够，改天再买',-price*n)
}
export function befriend(p,q,minute,place){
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
  b.day=d;b.done={};b.worked=0;delete b.shift
}
export function attend(life,p,minutes){
  const s=life.s,b=p.book,kind=p.activity
  if(kind==='night'||(p.to.type==='house'&&roomAt(p)?.house!==p.to))return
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
  if(b.done[kind])return
  b.done[kind]=true
  if(kind==='work')postEntry(p,s.minutes,'到岗 · '+p.to.name)
  else if(kind==='shop')groceries(s,p)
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
