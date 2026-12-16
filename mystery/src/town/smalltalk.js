// A local exchange, separate from the player's private dialogue.
import {byId,dist,roomAt,canWalk} from './world.js'
import {befriend} from './livelihood.js'

const everyday=[
  ['石桥下的鱼','桥下那条红尾巴的鱼，你见过吗？','见过。它一到下午就躲在桥墩背面。'],
  ['面包房的香味','你从西街过来的？身上有股烤面包的香味。','刚买的麦饼还热着，分你一半。'],
  ['钟楼的报时','今天钟楼是不是快了两分钟？','我也正想问。刚才害我一路小跑。'],
  ['橘猫的午觉','阿团最近换地方睡午觉了。','上次我在花铺门口见到它，枕着一只空花盆。'],
  ['想寄的明信片','要寄一张小镇的照片，你挑哪张？','雪山倒映在河里的那张，正好能看见两座山。'],
  ['集市的果酱','上次在集市买的莓果酱，吃完了吗？','还留了一勺，打算拌进明早的酸奶。'],
  ['窗台上的薄荷','我的薄荷长得挤出花盆了。','给我一小枝吧，刚好拿来泡茶。'],
  ['山路上的脚印','北坡小路上有一串小脚印。','一双一双挨着的？那多半是野兔。'],
  ['温泉的好时辰','你一般几点去泡温泉？','刚开门的时候。水面上的雾还没散。'],
  ['湖蓝色的围巾','我想学织一条围巾，什么颜色好？','挑湖蓝吧。衬着雪地特别好看。'],
  ['晒台的风铃','旅店屋顶那串风铃，远远就听见了。','西风一起，它就比钟楼还准。'],
  ['果园的苹果','做苹果派该挑脆的还是软的？','挑带点酸味的脆苹果，烤完还有口感。'],
  ['花廊下的长椅','公园里哪张长椅最舒服？','花廊最里头那张。能看见鸭子，又晒不到太阳。'],
  ['山谷里的回声','你试过在山脚喊自己的名字吗？','试过，最后一个字能听到三遍。']
]
const supper=[
  ['今晚吃什么','今天想吃点热的。你呢？','我想喝鱼汤，再蘸两片烤面包。'],
  ['切披萨的规矩','一张披萨最后一块留给谁？','留给洗盘子的人，怎么样？'],
  ['奶酪锅底','奶酪锅底那层脆壳，你吃过吗？','那可是我最喜欢的一口。']
]
const hills=[
  ['山脚的雪','早上滑雪场开门时，你去过吗？','去过一次。刚压过的雪像条灯芯绒围巾。'],
  ['风谷的种子摊','种子摊那几包小蓝花，你试过吗？','播在朝南的窗台上，才几天就冒芽了。']
]
const night=[
  ['今晚的星空','你认得北边那几颗亮星吗？','我只认得北斗。下次一起去天文台问问。'],
  ['傍晚的唱片','昨晚从酒吧传出来的曲子真好听。','那张唱片我也有，改天来家里听。']
]
const weather=[
  ['檐下躲雨','你听，雨落在铜屋顶上像不像打鼓？','石板路上的声音轻一点，像在伴奏。'],
  ['雪后的早晨','雪一厚，街上连脚步声都轻了。','倒是扫雪的木铲，隔半条街都听得到。']
]
const free=new Set(['meet','outing','leisure','tour','evening','shop','lunch','dinner'])
function available(life,p){
  return free.has(p.activity)&&!p.flight&&!p.rest&&!p.chatter&&p!==life.speaker&&p!==life.target&&
    p!==life.company?.person&&p.id!==life.invite&&(!p.path.length||['tour','leisure','evening'].includes(p.activity))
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
function begin(life,p,q,at,sky,random){
  const dining=who=>['lunch','dinner'].includes(who.activity)
  const choices=[...everyday]
  if(dining(p)||dining(q))choices.push(...supper)
  if(p.y< -54)choices.push(...hills)
  if(at%1440>=1080)choices.push(...night)
  if(sky===2||sky===4)choices.push(weather[0])
  if(sky===3)choices.push(weather[1])
  const fresh=choices.filter(([topic])=>![p,q].some(a=>a.book.chats?.slice(0,4).some(c=>c.topic===topic)))
  const [topic,first,reply]=fresh[Math.floor(random()*fresh.length)]
  const place=location(p),until=at+7+Math.floor(random()*6)
  for(const [who,other] of [[p,q],[q,p]]){
    const entry={at,partner:other.id,name:other.name,topic,place,first,reply,started:who===p}
    const chats=who.book.chats??=[]
    chats.unshift(entry)
    if(chats.length>12)chats.length=12
    who.chatter=entry
    who.walking=false
    who.yaw=Math.atan2(other.y-who.y,other.x-who.x)
  }
  befriend(p,q,at,place)
  life.conversations.push({p,q,until})
}
export function endChat(life,person){
  if(!person?.chatter)return
  const i=life.conversations.findIndex(c=>c.p===person||c.q===person)
  if(i<0)return
  const {p,q}=life.conversations.splice(i,1)[0]
  p.chatter=q.chatter=null
}
// One roll per game-time interval, independent of display refresh rate.
export function smallTalk(life,sky,random=Math.random){
  const {s,conversations}=life
  for(let i=conversations.length-1;i>=0;i--){
    const {p,q,until}=conversations[i]
    if(s.minutes>=until||[p,q].some(a=>a===life.target||a===life.speaker||a===life.company?.person))
      endChat(life,p)
  }
  const tick=Math.floor(s.minutes/3)
  if(s.smallTalk===false||tick===life.chatTick)return
  life.chatTick=tick
  pairUp(life,sky,random,false)
}
export function randomChat(life,sky){
  return pairUp(life,sky,Math.random,true)
}
function pairUp(life,sky,random,manual){
  const at=Math.floor(life.s.minutes)
  const people=life.townsfolk.filter(p=>available(life,p)&&at-(p.book.chats?.[0]?.at??-Infinity)>=42)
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
