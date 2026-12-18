import {affinityTier} from '../../shared/town-affinity.mjs'
import {rise} from './bedtime.js'
import {tripFacts} from './caravans.js'
import {closest,roomAt,byId,dist,inPark,eastPark,bank,sand,objects} from './world.js'
import {day,climate,pathTo,walk} from './life.js'
import {capacity,items,title} from './farm.js'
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
export function giveGift(life,p,k){
  const {s}=life
  if(!s.bag[k]||!life.once('gift'+p.id))return
  const birthday=p.type!=='visitor'&&(day(s)-1)%48===p.i*2
  const affection=Math.min(birthday||k===p.want?3:1,100-(s.hearts[p.id]||0))
  life.add(k,-1);life.bond(p,affection)
  remember(life,p,'gift',k);life.record('送给'+p.name+'一份'+title(k)+'。')
  return (birthday?'生日礼物　':'')+(affection?'好感 +'+affection:'好感已满')
}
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
export function greeting(life,p,welcome=p.line){
  const {s}=life,m=memories(s,p)[0],tier=affinityTier(s.hearts[p.id])
  const pick=(...lines)=>lines[tier]
  const call=p.profile?.call,lead=call&&p.line.startsWith(call+'，')?call+'，':''
  if(p.profile?.tie==='仇人')return pick(m?'上次的事我还记得。这回又找我做什么？':p.line,
    '有事就说，我听着。','你倒是敢来。坐吧，咱们好好说。','有些话我只肯跟你挑明。你先说吧。')
  if(life.company?.person===p&&life.company.joined&&corner(life)===6){
    const detail=homeDetail(s)
    const view=detail==='photo'?'进门就看见墙上那张照片了。':detail?'这件'+keepsakes[detail]+'摆得正合适。':'从这扇窗正好能看见河。'
    return lead+view+pick('谢谢招待。','我挺喜欢这里。','来，挨着我坐。','跟你这么坐着，心里就踏实了。')
  }
  if(m){
    const place=corners[m.place]
    const line={mail:'你寄的明信片我收到了。',gift:'上回的礼物，谢谢啦。',wish:'多亏你上回帮忙。',
      home:'我还记得河畔民宿那扇窗。',photo:'那张合照洗出来了吗？',party:'上回在'+place+'碰见你，真巧。'}[m.act]
    const recall=line||'上次我们在'+place+pastimes[m.act]+'。'
    return lead+pick(recall,recall+'今天过得怎么样？',
      (day(s)-m.day>=3?'可算见到你了！':'来得正好！')+recall+'今天一起去哪儿？',
      recall+'今天换我陪你。想聊什么都行。')
  }
  if(p.profile?.greeting)return p.line
  return pick(welcome,'又碰上啦。'+welcome,
    lead+['正想找你呢，陪我聊两句？','来，跟我说说今天有什么趣事。','忙完啦？一起出去透口气吧。'][p.i%3],
    lead+['你来了，我就能松口气了。','在我这儿不用撑着。今天过得好不好？','今天就想跟你待会儿，安安静静的也好。'][p.i%3])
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
  ['coffee',['方便去桥头咖啡馆坐会儿吗？','我想去桥头咖啡馆，给你留个靠窗的位子？','桥头咖啡馆见？咱俩抢个靠窗的座。','想找个懂我的人说说话。桥头咖啡馆，等你。'],byId.cafe],
  ['paint',['有空去北山写生吗？','北山的云散了，带上画板一起去写生吧。','快带上画板！咱俩去北山追那片云。','心里有点乱，陪我去北山画会儿画吧。'],objects.find(o=>o.kind==='sketch')],
  ['picnic',['榉树公园有片草地适合野餐，一起去吗？','我带了面包，来榉树公园野餐吗？','榉树公园野餐去！我带面包，你挑地方。','想跟你躲半天清静。面包带好了，榉树公园见。'],objects.find(o=>o.kind==='picnic')],
  ['sit',['方便到河边小坐一会儿吗？','我想去河边吹吹风，你也来吗？','走啊，去河边吹吹风，聊聊你最近的事。','想和你去河边坐会儿，什么都不说也好。'],objects.find(o=>o.kind==='bench')],
  ['home',['方便到河畔民宿喝杯茶吗？','今天有空吗？一起去河畔民宿喝杯茶吧。','河畔民宿喝茶去？咱俩好好聊聊。','有件事只想跟你说。来河畔民宿陪我喝杯茶吧。'],byId.home]
]
export function invitationText(p,plan,tier=0){
  const lines=p.profile?.tie==='仇人'?['到河边说两句？','河边见吧，我想听你说。','河边碰头，这次咱们把话说开。','去河边吧。有些话我只敢当面跟你说。']:invitations[plan][1]
  return '收到 '+p.name+' 的短信：'+lines[tier]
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
  s.note={who:p.i,plan,tier:affinityTier(s.hearts[p.id]),day:d,gift:present?['flower','shell','book','teaLeaf','apple'][p.i%5]:null}
  life.notice=invitationText(p,plan,s.note.tier)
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
  const arrived=c.act==='walk'?['走吧，你带路。','走吧，我跟着你。','来，今天想往哪儿走？','慢慢走，我一直陪着你。']:
    ['你好，我到了。',p.i===15?'听，船靠岸了。':'我来啦。','来啦！咱们开始吧。','见到你，心里就安静了。']
  c.murmur=p.profile?.tie==='仇人'?'我来了。说吧。':detail?greeting(life,p):arrived[affinityTier(before)]
}
