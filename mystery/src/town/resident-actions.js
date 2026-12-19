import {residents,voices} from '../../shared/town-residents.mjs'
import {hash} from './world.js'
import {ACTOR_SCALE,mealMotionSpeed} from './motion.js'
import {taskPose} from './hero-gestures.js'

// First the main task, then a short related movement between batches. Use
// the current occupation, not the original name or the clothes being worn.
const duties={
  磨坊主:['grain','sack'],老师:['write','read'],旅店老板:['fold','ledger'],
  观星人:['lens','telescope'],木匠:['strike','plane'],面包师:['knead','flour'],
  钟楼管理员:['clock','watch'],邮差:['sort','sack'],医生:['medicine','write'],
  养蜂人:['hive','honey'],花匠:['prune','water'],咖啡师:['pour','grind','wash'],
  图书管理员:['label','read'],杂货店主:['load','ledger'],站长:['schedule','watch'],
  守塔人:['beacon','telescope'],厨师:['rinse','mix','chop'],裁缝:['cut','sew'],
  船工:['caulk','plane'],果农:['fruit','pluck'],滑手:['skate'],画师:['paint','brush'],
  乐手:['music','tune'],球场看守:['ball','load'],寄卖掌柜:['weigh','ledger'],
  学生:['read','write'],上班族:['ledger','sort'],作家:['write','read'],
  摄影师:['develop','camera'],花艺师:['prune','flowers'],运动员:['run'],
  店主:['ledger','load'],护林员:['telescope','write'],自由职业:['write','drink'],
  退休:['chess','drink'],暂时休息:['relax','drink'],镇民:['ledger','sort'],
  浴场掌柜:['fold','rinse'],调酒师:['shake','pour'],奶酪师:['mix','chop'],
  披萨师:['knead','fire'],烧烤师:['grill','fire'],织工:['thread','sew'],
  陶艺师:['pottery','paint'],牧场工:['hay','pet'],制种师:['seeds','sack'],
  矿工:['sift','collect'],车夫:['load','bundle'],糕点师:['knead','flour']
}
const branches={
  canteen:['haul','sack'],lodge:['ledger','keys'],lens:['develop','camera'],
  kiln:['fire','logs'],pizzeria:['knead','fire'],print:['print','sort'],
  bath:['thermometer','fill'],bluehour:['shake','pour'],almanac:['bind','label'],
  fondue:['chop','mix'],quaygrill:['grill','fire'],sails:['sew','fold'],chimes:['chimes','thread']
}
const objects={
  apple:'fruit',orchard:'pluck',wild:'prune',herb:'pick',cat:'pet',lamp:'beacon',
  board:'read',box:'sort',shells:'pick',rack:'boards',well:'fill',pump:'fill',
  hive:'hive',fold:'hay',coop:'scatter',soil:'water',plot:'sow',koi:'scatter',duck:'scatter',
  pond:'scatter',kite:'kite',hayloft:'bundle',bin:'sort',beach:'inspect'
}
const single={pick:'basket',store:'load',prep:'chop',eat:'bite',drink:'drink',read:'read',
  camera:'camera',pour:'pour',cook:'mix',write:'write',fold:'fold',flowers:'flowers',
  gather:'collect',paint:'paint',lute:'music',scope:'telescope',warm:'toast',chess:'chess'}
const cooking={bread:'knead',fish:'grill',apple:'fire'}
const repeats={strike:3,saw:3,grain:3,chop:4,caulk:3,plane:3,prune:2,cut:3,grind:3,
  knead:3,mix:3,sew:3,thread:3,hive:2,rinse:3,beacon:3,lens:3,wash:3,shake:4,write:3,
  music:4,tune:2,drum:3,paint:3,brush:2,sort:2,sift:3,ledger:3,ball:2,grill:2,clock:2}
const habits=new WeakMap()
export function manner(p){
  const previous=habits.get(p)
  if(previous&&previous.profile===p.profile&&previous.job===p.job)return previous
  const voice=voices[residents[p.i]?.name]
  const traits=p.profile?.details?.traits||String(p.profile?.traits||p.personality||voice?.traits||'')
  const quiet=/寡言|慢热|安静|内向|克制|疏离|慢性子/.test(traits)
  const open=!quiet&&(/直率|外向|热闹|幽默|开朗|活泼/.test(traits)||voice?.mbti[0]==='E')
  const quick=/快|利落|急性子|活泼/.test(traits)
  const careful=/稳|细心|缜密|仔细|沉着|慢性子|细致/.test(traits)
  const i=p.i??0,tempo=(quick?1.14:careful?.87:1)*(.94+.12*hash(i,31))
  const style={profile:p.profile,job:p.job,tempo,open,quiet,careful,
    strength:(open?1.05:quiet?.87:.96)*(.97+.06*hash(i,58)),side:hash(i,129)>.73?-1:1}
  habits.set(p,style)
  return style
}

// A common start for each conversation, even when one participant is out of
// the camera's field of view. Never attach animation data to a saved chat.
const starts=new WeakMap()
export function residentPairs(life,time,pairs){
  pairs.clear()
  for(const chat of life.conversations){
    if(!starts.has(chat))starts.set(chat,time)
    const elapsed=Math.max(0,time-starts.get(chat))
    pairs.set(chat.p,{other:chat.q,first:true,elapsed})
    pairs.set(chat.q,{other:chat.p,first:false,elapsed})
  }
  for(const p of life.townsfolk){
    if(pairs.has(p)||p.walking||p.path.length||p.actionModel||p===life.speaker||p.bed||p.rest)continue
    if(p.social&&p.friend&&(p.activity==='meet'||p.activity==='outing')){
      const q=life.townsfolk.find(other=>other!==p&&other.to===p.to&&other.name===p.friend)
      if(q&&!pairs.has(q)&&!q.path.length&&!q.walking&&!q.actionModel&&!q.rest&&!q.bed&&q!==life.speaker&&p.level===q.level){
        const first=p.x===q.x?p.i<q.i:p.x<q.x
        pairs.set(p,{other:q,first});pairs.set(q,{other:p,first:!first})
      }
      continue
    }
    if(p.stage!=='pay')continue
    const q=life.keepers.get(p.to.id)
    if(!q||q===p||q.activity!=='work'||q.to!==p.to||q.walking||q.path.length||q.bed||
        q.level!==p.level||q.actionModel||q===life.speaker||q.rest||pairs.has(q))continue
    const distance=Math.hypot(p.x-q.x,p.y-q.y)
    if(distance<.72||distance>3.4)continue
    const reach=distance/(2*ACTOR_SCALE)
    pairs.set(p,{other:q,customer:p,reach})
    pairs.set(q,{other:p,customer:p,reach})
  }
}

function task(motion,u,turn,seed,style){
  // Alternate a favourite grip with one of the other two. The same frame
  // always gets the same result, including a redraw at another zoom.
  const variation=turn%2?1+Math.floor(hash(seed,turn)*2):0
  return {motion,u,cycles:repeats[motion]||1,variation,side:style.side*(variation===1?-1:1),
    timing:(hash(seed+41,turn)-.5)*(style.careful?.14:.39),
    strength:style.strength*(.94+.12*hash(seed-47,turn)),routine:true}
}
function conversation(p,time,pair,style,seed){
  const lead=pair?.first??p.chatter?.started??(p.x<p.to.x)
  const elapsed=pair?.elapsed??time
  const clock=elapsed/1.62,turn=Math.floor(clock),u=clock-turn
  const speak=lead===(turn%2===0)
  const opening=turn===0&&lead
  const motion=opening?'greet':!speak?'listen':style.open&&hash(seed,turn)>.42?'invite':'talk'
  const t=task(motion,u,Math.floor(turn/2),seed,style)
  t.reply=!speak
  const a=taskPose(t)
  const beat=Math.sin(u*Math.PI)
  if(pair)a.yaw=Math.atan2(pair.other.y-p.y,pair.other.x-p.x)
  a.speak=speak
  a.mouth=speak&&u>.15&&u<.85&&Math.sin(elapsed*13.7)>.05
  a.nod+=speak?.027*a.beat*beat:beat*(style.quiet?.13:.094)*a.stroke
  a.lean+=beat*(speak?.036:.077)
  a.twist+=a.weight*style.side*(style.open?.09:.035)*a.follow
  return a
}

function checkout(p,pair,style){
  const buyer=pair?.customer||p
  const u=Math.min(1,Math.max(0,1-(buyer.book.errand?.left??0)/2))
  // The customer and shopkeeper may be on opposite edges of a wide
  // counter. Let the goods slide the remaining distance, not the wrists.
  const reach=pair?Math.min(pair.reach,1.16):undefined
  const a=taskPose({motion:'pay',u,cycles:1,variation:0,side:1,reply:p!==buyer,
    reach,strength:style.strength,timing:0})
  if(pair)a.slide=pair.reach-reach
  if(pair)a.yaw=Math.atan2(pair.other.y-p.y,pair.other.x-p.x)
  return a
}

// The two seats at a public activity use one clock. Each player keeps
// their own movement style, but the roles reverse on the same beat.
function gathering(p,event,time,style,seed,pair){
  const left=pair?.first??(p.x<p.to.x)
  const clock=time/(event==='band'?1.8:2.46)+hash(p.to.event?.i??p.to.i,p.book?.day||0)
  const turn=Math.floor(clock),u=clock-turn,active=left===(turn%2===0)
  let motion
  switch(event){
    case 'chess':motion=active?'chess':'ponder';break
    case 'teaTable':motion=active?'pour':'drink';break
    case 'band':motion=left?'drum':'music';break
    case 'sketch':motion=active?'paint':'brush';break
    case 'bonfire':motion=active?'toast':'bite';break
    case 'dance':{
      const angle=clock*4*Math.PI,step=Math.sin(angle)*(left?1:-1)
      return {kind:'dance',dance:step,t:time,beat:step,wave:.5+.5*step,slow:.5-.5*Math.cos(angle),
        lift:0,dip:.16*Math.abs(step),lean:.05,nod:.036*step,sway:.11*step,roll:.045*step,
        twist:.1*Math.cos(angle),accent:style.strength*step}
    }
    default:return
  }
  const t=task(motion,u,Math.floor(turn/2),seed,style)
  t.light=left
  const a=taskPose(t)
  if(p.to.event&&(event==='chess'||event==='teaTable'||event==='bonfire'))
    a.yaw=Math.atan2(p.to.y-p.y,p.to.x-p.x)
  if(event==='band')a.sway+=.09*Math.sin(clock*6*Math.PI)
  return a
}

// Practice on the walking grid uses a single ball. The match engine owns
// all strokes and scoring as soon as the player enters a game.
function rally(p,kind,time,pair,style){
  const q=pair.other,distance=Math.hypot(q.x-p.x,q.y-p.y)/ACTOR_SCALE
  const flight=time/(kind==='throw'?1.24:.94)
  const u=flight%1,serve=pair.first===(Math.floor(flight)%2===0)
  const swing=Math.cos(Math.PI*(serve?u:1-u))
  return {kind,t:time,beat:swing,wave:(swing+1)*.5,slow:u,lift:0,accent:0,
    lean:.12+.19*swing,dip:.14*(1-swing),sway:style.strength*.09*swing,
    twist:.15*swing,roll:.056*swing,nod:.05*u,yaw:Math.atan2(q.y-p.y,q.x-p.x),
    volley:{distance,u,serve}}
}

export function residentPose(p,kind,time,pair){
  const style=manner(p),seed=(p.i??0)*1031+(p.book?.day||0)*73
  if(p.chatter||kind==='talk')return conversation(p,time,pair,style,seed)
  if(pair?.customer||kind==='pay')return checkout(p,pair,style)
  if(!p.rest&&p.to?.event)return gathering(p,p.to.kind,time,style,seed,pair)
  if(pair){
    if(kind==='chess'||kind==='drink')return gathering(p,kind==='drink'?'teaTable':'chess',time,style,seed,pair)
    if(kind==='stretch')return conversation(p,time,pair,style,seed)
    if(kind==='throw'||kind==='racket'||kind==='bat')return rally(p,kind,time,pair,style)
  }

  // Preserve the time on the shop and kitchen clocks. Quicker characters
  // complete a little more handwork without changing inventory or pay.
  const dining=kind==='eat'||kind==='drink'&&p.mealProp
  const pace=time*style.tempo*(dining?mealMotionSpeed:1)/2.84+hash(seed,802)
  const clock=pace+.093*Math.sin(3.1*pace+seed)
  const turn=Math.floor(clock),u=clock-turn
  const alternate=turn%3===Math.floor(hash(seed,88+Math.floor(turn/3))*2)
  let motion=single[kind]
  if(kind==='work'){
    const branch=p.branch&&p.to.id===p.branch[0]&&p.task===p.branch[1]&&branches[p.to.id]
    const duty=branch||duties[p.job]||duties[p.profile?.job]||duties.镇民
    const index=alternate&&duty.length>1?1+Math.floor(hash(seed,turn+769)*(duty.length-1)):0
    motion=duty[index]
    if(motion==='skate'||motion==='run'||motion==='relax')return {kind:motion,tempo:style.tempo}
  }else if(kind==='prep'||kind==='cook'){
    const key=p.book?.errand?.key
    motion=kind==='cook'?cooking[key]||'mix':key==='bread'?'flour':alternate?'rinse':'chop'
  }else if(kind==='pour'&&alternate)motion=hash(seed,turn)<.5?'grind':'wash'
  else if((p.activity==='sight'||p.activity==='leisure'||p.activity==='tour')&&p.to?.type!=='house')
    motion=objects[p.to?.kind]||motion
  if(!motion)return
  const t=task(motion,u,turn,seed,style)
  t.subject=p.to?.kind
  t.planter=kind==='work'&&motion==='water'
  t.food=p.book?.errand?.key
  const a=taskPose(t)
  if((p.to?.type==='object'||p.to?.type==='acre')&&!p.rest&&Math.hypot(p.to.x-p.x,p.to.y-p.y)>.15)
    a.yaw=Math.atan2(p.to.y-p.y,p.to.x-p.x)
  return a
}
