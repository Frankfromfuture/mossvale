// A local exchange, separate from the player's private dialogue.
import {byId,dist,roomAt,canWalk,closest} from './world.js'
import {befriend} from './livelihood.js'

const everyday=[
  ['石桥下的鱼','桥下那条红尾巴的鱼，你见过吗？','见过。它一到下午就躲在桥墩背面。',
    ['它有名字吗？','我管它叫小灯笼。傍晚游起来，一闪一闪的。'],
    ['我也见过，它还跟着一条小鱼。','原来是两条！我还以为是水里的倒影呢。']],
  ['面包房的香味','你从西街过来的？身上有股烤面包的香味。','刚买的麦饼还热着，分你一半。',
    ['抹点莓果酱怎么样？','好啊，麦饼掰开，正好能夹一层。'],
    ['哪一炉最香？','开门头一炉。黄油在炉边滋滋响，半条街都闻得到。']],
  ['钟楼的报时','今天钟楼是不是快了两分钟？','我也正想问。刚才害我一路小跑。',
    ['我来对对表。','瞧，你的表跟我的一样。这下该去问问管钟的人了。'],
    ['说不定是催大家去吃饭。','那它可太懂我了，我刚刚就饿了。']],
  ['橘猫的午觉','阿团最近换地方睡午觉了。','上次我在农场井边见到它，枕着一只空花盆。',
    ['那花盆装得下它吗？','只能装下脑袋，四只爪子全在外面。'],
    ['昨天它还霸占了农舍门口的垫子。','你没跟它抢吧？它一翻身就能占去大半张。']],
  ['想寄的明信片','要寄一张小镇的照片，你挑哪张？','雪山倒映在河里的那张，正好能看见两座山。',
    ['我会选钟楼落雪的那张。','背面正好写一句，等雪停了，我们在钟楼见。'],
    ['你打算寄给谁？','寄给小时候的邻居。她总问我山上的雪化了没有。']],
  ['集市的果酱','上次在集市买的莓果酱，吃完了吗？','还留了一勺，打算拌进明早的酸奶。',
    ['草莓和蓝莓，你们更喜欢哪种？','蓝莓，带那么一点酸，抹在热吐司上刚好。'],
    ['我想学着自己熬一罐。','记得留几颗整果子，咬到的时候特别香。']],
  ['窗台上的薄荷','我的薄荷长得挤出花盆了。','给我一小枝吧，刚好拿来泡茶。',
    ['薄荷也能插在水里养吗？','能呀，剪下带两节叶子的枝，几天就冒白根。'],
    ['我喜欢在薄荷茶里加柠檬。','再放两块冰，坐在窗边慢慢喝。']],
  ['山路上的脚印','北坡小路上有一串小脚印。','一双一双挨着的？那多半是野兔。',
    ['脚印往哪儿去了？','绕过一棵大杉树，到了树根下面就没了。'],
    ['会不会是松鼠？','有可能！树下还散着一地啃过的松果。']],
  ['温泉的好时辰','你一般几点去泡温泉？','刚开门的时候。水面上的雾还没散。',
    ['傍晚去能看见落日吗？','能，坐最外面那池，山尖会一点点变红。'],
    ['早上去，水会不会太烫？','靠松树那池温一些，我每次先去那儿。']],
  ['湖蓝色的围巾','我想学织一条围巾，什么颜色好？','挑湖蓝吧。衬着雪地特别好看。',
    ['围巾两头加点白流苏吧。','好主意，走起路来像湖面上翻的小浪。'],
    ['打算织多长？','绕两圈，还能把鼻尖藏进去那么长。']],
  ['晒台的风铃','旅店屋顶那串风铃，远远就听见了。','西风一起，它就比钟楼还准。',
    ['风铃是什么做的？','几片旧铜片。下雨时还会多一个低音。'],
    ['哪儿听得最清楚？','旅店后门那排台阶，刚好避开街上的脚步声。']],
  ['果园的苹果','做苹果派该挑脆的还是软的？','挑带点酸味的脆苹果，烤完还有口感。',
    ['派里放肉桂吗？','我只放一小撮，刚好能闻到苹果香。'],
    ['边角料也别浪费呀。','对，派皮边角裹上苹果丁，还能烤几颗小点心。']],
  ['花廊下的长椅','公园里哪张长椅最舒服？','花廊最里头那张。能看见鸭子，又晒不到太阳。',
    ['那儿适合看书吗？','很合适。不过鸭子一上岸，我就忘了翻页。'],
    ['鸭子肯靠近人吗？','有只白脖子的胆子最大，还啄过我的鞋带。']],
  ['山谷里的回声','你试过在山脚喊自己的名字吗？','试过，最后一个字能听到三遍。',
    ['两个人一起喊会怎样？','我们试过，回来像一整队人在唱歌。'],
    ['哪儿的回声最清楚？','杉林上头那道弯，面对着石壁喊。']]
]
const supper=[
  ['今晚吃什么','今天想吃点热的。你呢？','我想喝鱼汤，再蘸两片烤面包。',
    ['我想添一碗蘑菇汤。','那我把面包多切两片，两种汤都蘸蘸看。'],
    ['鱼汤里放什么香草？','一点莳萝。起锅的时候撒，香气刚好。']],
  ['切披萨的规矩','一张披萨最后一块留给谁？','留给洗盘子的人，怎么样？',
    ['最后一块再切成三份吧。','那得挑把快刀，三份都要带上奶酪。'],
    ['那我来洗盘子。','成交！最后那片带焦边的归你了。']],
  ['奶酪锅底','奶酪锅底那层脆壳，你吃过吗？','那可是我最喜欢的一口。',
    ['怎么才能铲出完整的一片？','等边缘翘起来，用木勺从旁边轻轻一推。'],
    ['我喜欢拿土豆蘸着吃。','下回试试带皮的小土豆，锅底的脆片也能粘上去。']]
]
const hills=[
  ['山脚的雪','早上滑雪场开门时，你去过吗？','去过一次。刚压过的雪像条灯芯绒围巾。',
    ['第一道滑痕是谁留下的？','一个戴红帽子的小姑娘，转弯比我还稳。'],
    ['我只敢在缓坡练习。','北边那段又宽又平，慢慢滑还能看看山谷。']],
  ['风谷的种子摊','种子摊那几包小蓝花，你试过吗？','播在朝南的窗台上，才几天就冒芽了。',
    ['种子要埋多深？','浅浅盖一层土就够了，别压得太紧。'],
    ['我想把它和白花种在一起。','蓝白相间，一开花就像山脚那条小溪。']]
]
const night=[
  ['今晚的星空','你认得北边那几颗亮星吗？','我只认得北斗。下次一起去天文台问问。',
    ['先从哪颗星找起？','从勺口那两颗往外看，我记得那边就是北极星。'],
    ['河边能看清吗？','过了桥往西走几步，背对着路灯就看得清了。']],
  ['傍晚的唱片','昨晚从酒吧传出来的曲子真好听。','那张唱片我也有，改天来家里听。',
    ['唱片里那段是小号吗？','对，后面还跟了一小段钢琴，我最喜欢那里。'],
    ['酒吧什么时候放这张？','天刚擦黑的时候，通常是第二首。']]
]
const weather=[
  ['檐下躲雨','你听，雨落在铜屋顶上像不像打鼓？','石板路上的声音轻一点，像在伴奏。',
    ['要不要猜猜雨什么时候停？','我猜再过两声钟。看，西边的云已经薄了。'],
    ['我听见水槽里也在打拍子。','还真是，一快一慢，刚好凑成一支小乐队。']],
  ['雪后的早晨','雪一厚，街上连脚步声都轻了。','倒是扫雪的木铲，隔半条街都听得到。',
    ['谁家门口最先扫干净？','面包房。第一炉出炉前，门前的小路就扫好了。'],
    ['我喜欢在新雪上踩第一脚。','那你得赶在阿团前面，它天没亮就出门了。']]
]
const free=new Set(['meet','outing','leisure','tour','evening','shop','lunch','dinner'])
function available(life,p){
  return free.has(p.activity)&&(!p.stage||p.stage==='serve'||p.stage==='rest')&&!p.flight&&!p.rest&&!p.chatter&&p!==life.speaker&&p!==life.target&&
    p!==life.hovered&&p!==life.company?.person&&p.id!==life.invite&&(!p.path.length||['tour','leisure','evening'].includes(p.activity))
}
function nearby(p,q){
  if(p.level!==q.level||dist(p,q)>2.85||roomAt(p)!==roomAt(q))return false
  return roomAt(p)||canWalk((p.x+q.x)/2,(p.y+q.y)/2)
}
function location(p){
  const house=roomAt(p)?.house
  if(house)return house.name+(p.level?' '+(p.level+1)+' 层':'')
  if(!p.path.length&&p.to?.name)return p.to.name
  let near=byId.hall
  for(const b of Object.values(byId))if(dist(p,b)<dist(p,near))near=b
  return near.name+'附近'
}
function streetTopic(p,q,at,sky,random){
  const dining=who=>['lunch','dinner'].includes(who.activity)
  const choices=[...everyday]
  if(dining(p)||dining(q))choices.push(...supper)
  if(p.y< -54)choices.push(...hills)
  if(at%1440>=1080)choices.push(...night)
  if(sky===2||sky===4)choices.push(weather[0])
  if(sky===3)choices.push(weather[1])
  const fresh=choices.filter(([topic])=>![p,q].some(a=>a.book.chats?.slice(0,4).some(c=>c.topic===topic)))
  return fresh[Math.floor(random()*fresh.length)]
}
function begin(life,p,q,at,sky,random){
  const family=p.kin?.other===q.id?p.kin.family:null
  if(family&&p.id===family.members[0])[p,q]=[q,p]
  const index=family?((p.book.familyTalk?.index??-1)+1)%family.talks.length:0
  const [topic,first,reply,...options]=family?family.talks[index]:streetTopic(p,q,at,sky,random)
  if(family)options.push(['你们住哪儿？','我们一起住在'+byId[p.home].name+'楼上。'],
    ['你们是一家人？','是呀，'+p.name+'是我'+q.kin.relation+'。'])
  const place=location(p),until=at+7+Math.floor(random()*6)
  for(const [who,other] of [[p,q],[q,p]]){
    const entry={at,partner:other.id,name:other.name,topic,place,first,reply,started:who===p}
    if(family)who.book.familyTalk={day:who.book.day,other:other.id,index}
    const chats=who.book.chats??=[]
    chats.unshift(entry)
    if(chats.length>12)chats.length=12
    who.chatter=entry
    who.walking=false
    who.yaw=Math.atan2(other.y-who.y,other.x-who.x)
  }
  befriend(p,q,at,place)
  life.conversations.push({p,q,until,options})
}
export function endChat(life,person){
  if(!person?.chatter)return
  const i=life.conversations.findIndex(c=>c.p===person||c.q===person)
  if(i<0)return
  const {p,q}=life.conversations.splice(i,1)[0]
  p.chatter=q.chatter=null
}
// A shared dinner only counts once both people have reached their own chairs.
function familySuppers(life,sky,random){
  const seated=p=>p?.activity==='dinner'&&p.atHome&&p.stage==='serve'&&p.book.done.dinner?.home&&
    p.level===p.targetLevel&&roomAt(p)?.house.id===p.home&&available(life,p)
  for(const p of life.people){
    if(!p.kin||p.id!==p.kin.family.members[0]||p.book.familyMeal?.day===p.book.day||!seated(p))continue
    const q=life.people.find(other=>other.id===p.kin.other)
    if(!seated(q)||p.home!==q.home||p.level!==q.level)continue
    for(const who of [p,q]){
      who.book.familyMeal={day:who.book.day,other:who.kin.other}
      who.book.errand.left=8
    }
    if(life.s.smallTalk!==false)begin(life,p,q,Math.floor(life.s.minutes),sky,random)
  }
}
// One roll per game-time interval, independent of display refresh rate.
export function smallTalk(life,sky,random=Math.random){
  const {s,conversations}=life
  for(let i=conversations.length-1;i>=0;i--){
    if(life.target?.conversation===conversations[i])continue
    const {p,q,until}=conversations[i]
    if(s.minutes>=until||[p,q].some(a=>a===life.target||a===life.speaker||a===life.company?.person))
      endChat(life,p)
  }
  const tick=Math.floor(s.minutes/3)
  if(tick===life.chatTick)return
  life.chatTick=tick
  familySuppers(life,sky,random)
  if(s.smallTalk!==false)pairUp(life,sky,random,false)
}
export function randomChat(life,sky){
  return pairUp(life,sky,Math.random,true)
}
function pairUp(life,sky,random,manual){
  const at=Math.floor(life.s.minutes)
  const people=life.townsfolk.filter(p=>available(life,p)&&!(p.kin&&p.activity==='dinner'&&p.stage==='serve')&&at-(p.book.chats?.[0]?.at??-Infinity)>=42)
  if(manual)for(let i=people.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1)),tmp=people[i]
    people[i]=people[j];people[j]=tmp
  }
  for(let i=0;i<people.length;i++){
    const p=people[i]
    if(p.chatter)continue
    for(let j=i+1;j<people.length;j++){
      const q=people[j]
      if(q.chatter||!nearby(p,q)||p.book.chats?.some(c=>c.partner===q.id&&at-c.at<360))continue
      const meeting=p.to===q.to&&p.activity==='meet'&&q.activity==='meet'
      if(!manual&&random()>(meeting ? .58 : .22))continue
      begin(life,p,q,at,sky,random)
      if(manual)return true
      break
    }
  }
}

// Only the pending walk holds a conversation open. A new destination,
// keyboard movement or Escape releases both neighbors to their schedules.
export function meetingSpot(life,conversation){
  const {p,q}=conversation,room=roomAt(p)
  const x=(p.x+q.x)/2,y=(p.y+q.y)/2
  let best=p,score=Infinity
  for(let i=0;i<12;i++){
    const angle=i*Math.PI/6
    const spot=closest({x:x+1.35*Math.cos(angle),y:y+1.35*Math.sin(angle)})
    if(roomAt(spot)!==room)continue
    const a=dist(spot,p),b=dist(spot,q)
    if(Math.min(a,b)<.85||Math.max(a,b)>2.35)continue
    const cost=Math.abs(a-b)+.25*dist(spot,life.hero)
    if(cost<score){best=spot;score=cost}
  }
  return {type:'discussion',x:best.x,y:best.y,level:p.level,name:p.name+'和'+q.name+'身边',conversation}
}
export function speakUp(life,conversation,index){
  if(!life.conversations.includes(conversation))return
  const {p,q,options}=conversation
  const [line,answer]=options[index]
  const response={line,answer,by:index===0?p.name:q.name}
  p.chatter.response=q.chatter.response=response
  endChat(life,p)
}
