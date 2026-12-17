import {rise} from './bedtime.js'
import {tripFacts} from './caravans.js'
import {closest,roomAt,byId,dist,inPark,eastPark,bank,sand,objects} from './world.js'
import {day,climate,pathTo,walk} from './life.js'
import {capacity,items} from './farm.js'
import {inFarm} from './highland.js'
import {endChat} from './smalltalk.js'
import {residents,pastimes,corners,keepsakes,memoryText} from '../../shared/town-residents.mjs'

export function corner(life){
  const {x,y}=life.hero,b=life.room?.house.id
  if(b)return ({home:6,cafe:7,books:8,bath:9})[b]||10
  return inPark(x,y)?3:eastPark(x,y)?4:sand(x,y)?2:y< -37.4?5:bank(x,y)<4?1:Math.hypot(x,y)<8?11:0
}
export const homeDetail=s=>s.cottage.frame?'photo':s.cottage.shelf.find(Boolean)||''
export const memories=(s,p)=>s.friends[p.id]?.events||[]
export function remember(life,p,act,detail='',sms=false){
  const {s}=life,d=day(s)
  const book=s.friends[p.id]??={events:[]}
  const place=corner(life),last=book.events[0]
  if(!sms&&last?.day===d&&last.act===act&&last.place===place)return
  const entry={who:p.id,act,day:d,place,sky:climate(s),detail}
  book.events.unshift(entry);book.events.length=Math.min(12,book.events.length)
  if(!['gift','wish','mail','party'].includes(act)){
    // A first meeting and a text invitation can describe the same encounter.
    if(life.once('together'+p.id)||sms)life.bond(p,1)
    life.record(p.name+'和我 · '+corners[place]+' · '+pastimes[act])
    if(!book.present)book.present=d+1
  }
}
export function greeting(life,p){
  const {s}=life,book=s.friends[p.id],m=book?.events[0]
  if(p.profile?.tie==='仇人')return m?'上次的事我还记得。这回又找我做什么？':p.line
  const nick=p.profile?(p.line.startsWith(p.profile.call+'，')?p.profile.call+'，':''):s.hearts[p.id]>=4?['老朋友','搭档','小邻居','知己'][p.i%4]+'，':''
  if(life.company?.person===p&&life.company.joined&&corner(life)===6){
    const detail=homeDetail(s)
    return nick+(detail==='photo'?'刚进门就看见墙上那张照片了。是你拍的吧？':detail?'店里这件'+keepsakes[detail]+'摆得正合适。':'从这扇窗正好能看见河。')
  }
  if(m){
    const then=day(s)-m.day>=3?'好几天没见啦。':''
    const line={mail:'你寄来的那张明信片，我收在抽屉里了。',gift:'你上回送我的礼物，我一直记着呢。',wish:'多亏你上回帮忙。',home:'我还记得河畔民宿那扇窗。',photo:'那张合照洗出来了吗？',party:'上回在'+corners[m.place]+'碰见你，真巧。'}[m.act]
    return nick+then+(line||'上次咱们在'+corners[m.place]+pastimes[m.act]+'。今天想去哪儿？')
  }
  return p.profile?p.line:nick
}
// Search this pair's album before limiting the context. Ties stay newest first.
const recallWords={
  sit:/坐坐|长椅|并肩/,tea:/喝茶/,coffee:/咖啡/,read:/看书|读书/,nap:/看云|午睡/,
  paint:/写生|画画/,bath:/泡汤|温泉/,picnic:/野餐/,walk:/散步/,lantern:/提灯|河灯/,
  fish:/钓鱼|垂钓/,boat:/坐船|划船/,skip:/水漂/,home:/做客|我家/,photo:/拍照|合照|照片/,
  mail:/明信片|寄给/,party:/聚会|小聚/,wish:/心愿|帮.*忙/,gift:/礼物|送(过|了|给|的|你|我)/
}
function recall(s,p,text,prior){
  const history=memories(s,p).filter(m=>m?.who===p.id&&m.day<=day(s)&&memoryText(m))
  const targetDay=text.includes('昨天')?day(s)-1:text.includes('前天')?day(s)-2:0
  const matches=(m,q)=>(recallWords[m.act]?.test(q)?2:0)+(q.includes(corners[m.place])?1:0)+
    (m.act==='gift'&&Object.hasOwn(items,m.detail)&&q.includes(items[m.detail][0])?3:0)
  const score=m=>(matches(m,text)+(m.day===targetDay?4:0))*10+matches(m,prior)
  return history.sort((a,b)=>score(b)-score(a)).slice(0,5)
}
export function chatFacts(life,p,text='',prior=''){
  const {s,company:c,hero:h}=life
  const place=corner(life),together=c?.person===p&&c.joined?c.act:undefined
  const shared=recall(s,p,text,prior)
  const enRoute=!together&&!!p.path?.length
  const gift=shared.find(m=>m.act==='gift'&&Object.hasOwn(items,m.detail))
  const common={day:day(s),routine:p.activity,shared,together,scene:{
    player:h.name,place:life.room?.house.name||(inFarm(h.x,h.y)?'露珠农庄':corners[place]),
    stamina:Math.round(s.farm.energy*100/capacity(s.farm)),rest:h.rest?.act,lantern:!!h.lantern,
    task:together?undefined:p.task,enRoute,destination:enRoute?p.to?.name:undefined,
    gift:gift?items[gift.detail][0]:undefined
  }}
  if(p.type==='visitor')return {...common,trip:tripFacts(life,p)}
  const relative=p.kin&&life.people.find(q=>q.id===p.kin.other)
  const family=relative?{id:relative.id,name:relative.name,home:p.home,mealDay:p.book.familyMeal?.day,
    talkDay:p.book.familyTalk?.day,topic:p.book.familyTalk?.index}:undefined
  return {...common,family,paid:!!p.book?.done.pay,hungry:p.book?.full<25,
    ...(place===6?{here:'home',decor:homeDetail(s)}:{})}
}

export const invitations=[
  ['coffee','我想去桥头咖啡馆，给你留个靠窗的位子？',byId.cafe],
  ['paint','北山的云散了，带上画板一起去写生吧。',objects.find(o=>o.kind==='sketch')],
  ['picnic','我带了面包，来榉树公园野餐吗？',objects.find(o=>o.kind==='picnic')],
  ['sit','我想去河边吹吹风，你也来吗？',objects.find(o=>o.kind==='bench')],
  ['home','今天有空吗？一起去河畔民宿喝杯茶吧。',byId.home]
]
export function invitationText(p,plan){
  return '收到 '+p.name+' 的短信：'+(p.profile?.tie==='仇人'?'到河边说两句？':invitations[plan][1])
}
export function letters(life){
  const {s}=life,d=day(s)
  if(s.note||s.lastNote===d||s.minutes<s.postAt||life.company||life.hero.flight)return
  const people=life.people.filter(p=>s.hearts[p.id]||s.friends[p.id]||p.profile&&p.profile.tie!=='仇人')
  if(!people.length)people.push([...life.people].sort((a,b)=>dist(a,life.hero)-dist(b,life.hero))[0])
  const p=people.sort((a,b)=>(s.friends[a.id]?.asked||0)-(s.friends[b.id]?.asked||0)||
    (s.hearts[b.id]||0)-(s.hearts[a.id]||0))[0]
  const book=s.friends[p.id]??={events:[]}
  const present=book.present&&d>=book.present&&!book.given
  const visit=life.room?.house===byId.home&&!!memories(s,p).length
  const plan=p.profile?.tie==='仇人'?3:visit?4:book.asked?(book.plan+1)%5:({七月:1,乔木:0,小满:3,南星:3,果果:2,咖啡:0,画画:1,花草:2,散步:3})[(p.profile?.details?.likes?p.profile.likes[0]:residents[p.i]?.name)||p.name]??p.i%4
  s.lastNote=book.asked=d;book.plan=plan
  s.note={who:p.i,plan,day:d,gift:present?['flower','shell','book','teaLeaf','apple'][p.i%5]:null}
  life.notice=invitationText(p,plan)
}
export function releaseFriend(life){
  const c=life.company
  if(c){
    const p=c.person
    p.lantern=false;p.rest=null;p.phase=null;p.social=0;p.walking=false
    life.company=null
    life.routeNPCs()
  }
}
function nearby(hero){
  let best=null,score=Infinity
  for(let i=0;i<12;i++){
    const t=i*Math.PI/6,q=closest({x:hero.x+1.32*Math.cos(t),y:hero.y+1.32*Math.sin(t)})
    if(roomAt(q)!==roomAt(hero)||dist(q,hero)<.86)continue
    const value=Math.abs(dist(q,hero)-1.32)+.47*Math.abs(q.x-hero.x+q.y-hero.y)
    if(value<score){score=value;best=q}
  }
  return best||closest(hero)
}
export function partner(life,p,act,sms=false){
  releaseFriend(life)
  endChat(life,p)
  life.company={person:p,act,retarget:0,joined:false,sms}
  if(life.invite===p.id)life.invite=null
  p.outing=null;p.social=0;p.inside=false;p.friend=''
  p.berth=null
  p.to=p.goal={name:'你身边'};p.phase='walk';p.task='和你一起散步'
}
export function rest(life,act,seat){
  const h=life.hero
  if(h.flight)return
  life.target=null;h.path=[];h.walking=false;h.performing=null;delete life.s.playing
  h.rest={act,seat}
  h.yaw=seat||act==='fish'||act==='skip'?Math.PI/2:Math.PI*.32
}
export function together(life,dt){
  const c=life.company
  if(!c)return
  const p=c.person,h=life.hero,following=c.act==='walk'||c.act==='lantern'
  if(p===life.hovered){p.walking=false;return}
  if(p===life.speaker||p===life.target||h.flight)return
  if(p.bed&&!rise(p,dt*1.6))return
  if(c.act==='lantern')p.lantern=true
  c.retarget-=dt
  if(!c.goal||c.level!==h.level||c.retarget<=0&&dist(c.origin,h)>.78){
    c.retarget=.47;c.origin={x:h.x,y:h.y};c.level=h.level
    c.goal=nearby(h)
    p.rest=null
    pathTo(p,c.goal,h.level)
  }
  if(p.path.length)walk(p,dt*(following?8.2:6.6))
  if(p.path.length)return
  p.walking=false
  if(dist(p,h)>2.25||roomAt(p)!==life.room||p.level!==h.level)return
  if(!following&&!p.rest){
    p.rest={act:c.act==='home'?'tea':c.act,seat:h.rest?.seat,guest:true}
    p.yaw=h.yaw
  }else if(following)p.yaw=Math.atan2(h.y-p.y,h.x-p.x)
  if(c.joined){
    c.wait+=dt
    if(c.wait>16&&!c.spoke){
      c.spoke=true
      c.murmur=(p.profile?.tie==='仇人'?'就坐一会儿。':climate(life.s)===2?'雨落在树叶上，听着比瓦上轻。':p.i===11?'你慢慢坐，我不赶时间。':p.i===21?'刚才那片云的边上有一点橙。':life.room?'在这儿坐着，连钟都走得慢。':'再待一会儿吧。')
    }
    return
  }
  c.joined=true;c.wait=0
  const detail=corner(life)===6?homeDetail(life.s):''
  const before=life.s.hearts[p.id]||0
  remember(life,p,c.act,detail,c.sms)
  c.bonus=c.sms&&life.s.hearts[p.id]>before
  c.murmur=(p.profile?.tie==='仇人'?'我来了。说吧。':detail?greeting(life,p):c.act==='walk'?'走吧，你带路。':p.i===15?'听，船靠岸了。':'我来啦。')
}
