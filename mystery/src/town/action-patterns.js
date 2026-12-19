// Milliseconds of visible motion. The farm owns all simulated time, including
// overnight growth, processing queues and the clock cost of each finished job.
export const gestures={
  greet:['打招呼','greet',490],invite:['招呼同伴','invite',490],drink:['端起杯子','drink',790],
  kite:['牵风筝线','kite',560],fish:['甩竿','cast',560],skip:['掷石子','skip',560],
  read:['翻阅','read',350],look:['查看','inspect',310],talk:['交谈','talk',490],
  book:['翻开农事簿','read',590],map:['展开地图','map',530],bag:['打开背包','pack',850],
  sort:['整理背包','sort',520],dress:['整理衣装','dress',730],eat:['吃东西','eat',950],
  sell:['交货收款','trade',1020],buy:['付款取货','pay',910],give:['递交物品','give',820],
  consign:['交给老麦','give',930],take:['收好物品','receive',750],
  sleep:['睡觉','sleep',6000],rest:['休息','rest',790],lamp:['拨动开关','lamp',420],place:['摆放物品','place',820],
  reach:['伸手','reach',560],photo:['举起相机','camera',530],note:['写明信片','write',740],feedFish:['撒下饲料','scatter',850]
}
export const jobs={
  plant:['松土播种','sow',2200,3],water:['浇水','water',1550],all:['浇遍全田','water',3200,3],
  feed:['拌入肥料','spread',1700,2],harvest:['收获作物','pick',1950,2],clear:['拔除旧苗','pull',1550],
  cook:['烹煮','mix',2800,4],knead:['揉面','knead',2350,3],grind:['研磨','grind',2200,4],
  compost:['堆制腐叶肥','compost',2100,3],forge:['锻造','strike',3100,4],sew:['织布','sew',2800,4],
  saw:['锯木','saw',2650,4],make:['制作','strike',2450,3],build:['建造','strike',3600,5],
  mine:['开凿矿石','dig',1750,2],gather:['采集','pick',1700,2],bundle:['捆扎干草','bundle',1800,2],
  collect:['收取出产','collect',1300],hay:['添草料','hay',1450,2],pet:['轻轻抚摸','pet',1250,2],
  coffee:['冲咖啡','pour',1750,3],wash:['清洗杯子','wash',1800,3],
  wait:['照看炉火','fire',1800,2],fill:['打水','fill',1250],pack:['装袋','sack',1700],
  help:['帮工','sort',1950,3]
}

// Each shop keeps its original duration and number of work cycles. The
// second column picks the tools actually used at that counter.
export const workshop={
  lodge:['help','logs'],sugar:['grind','syrup'],print:['make','print'],kiln:['make','pottery'],
  herbal:['help','sortHerbs'],chimes:['help','thread'],nets:['sew','net'],sails:['help','sew'],
  jamhouse:['cook','bottle'],ranger:['help','logs'],tea:['help','pour'],luthier:['help','music'],
  studio:['help','paint'],go:['help','write'],seedhouse:['pack','seeds'],lens:['help','develop'],
  ice:['help','shave'],shellshop:['help','polish'],almanac:['help','bind'],farmstead:['help','logs'],
  forge:['forge','sift'],sawyer:['saw','boards'],fieldlab:['harvest','mushrooms'],canteen:['help','serve'],
  nursery:['plant','seeds'],dairy:['collect','bundle'],loom:['sew','thread'],fairhall:['help','print']
}
export function shopAction(b){
  const [key,motion]=workshop[b.id]||['help','sort']
  return {key,motion,label:b.job}
}

const arrival={person:'greet',visitor:'greet',discussion:'talk',object:'look',acre:'look',furniture:'look'}
const inspect={bench:'reach',cat:'crouch',shells:'crouch',wild:'crouch',herb:'crouch',soil:'crouch',
  plot:'crouch',lamp:'switch',hydrant:'reach',box:'reach',pump:'reach',board:'inspect',apple:'overhead',
  rack:'reach',well:'crouch',castle:'crouch',bin:'reach',kite:'reach',koi:'crouch',duck:'crouch'}
export function arrivalAction(o){
  if(o.kind==='bed'&&o.house?.id==='farmstead')return null
  const key=arrival[o.type]
  if(key!=='look')return key
  return {key,motion:inspect[o.kind]||(o.type==='furniture'?'reach':'inspect')}
}

// This history belongs to the renderer. No game RNG, inventory or save data
// is consumed, and repainting a frame never resamples the action.
export function makeTask(input,history,random=Math.random){
  const key=typeof input==='string'?input:input.key
  const job=jobs[key]
  const [name,defaultMotion,ms,cycles=1]=job||gestures[key]
  const motion=input.motion||defaultMotion,slot=key+'/'+motion
  const previous=history.get(slot)
  const variation=previous==null?Math.floor(random()*3):(previous+1+Math.floor(random()*2))%3
  history.set(slot,variation)
  return {key,name:input.label||name,job:!!job,ms,task:{key,motion,cycles,variation,u:0,
    strength:.91+.16*random(),timing:(random()-.5)*.36,side:variation===1?-1:1}}
}

const replyMotions=new Set(['greet','talk','invite','give','trade','pay','receive'])
export function interactWith(hero,target,task,unit){
  if(!target||target===hero||target.bed||target.flight||target.removed)return
  task.subject=target.kind
  const x=target.x-hero.x,y=target.y-hero.y,dist=Math.hypot(x,y)
  if(!Number.isFinite(dist)||dist<.04||dist>3.4||(target.level??0)!==(hero.level??0))return
  const yaw=Math.atan2(y,x)
  if((target.type==='person'||target.type==='visitor')&&replyMotions.has(task.motion)&&
      !target.actionModel&&!target.rest&&dist<=2.35){
    // Both participants measure the same handover point in actor units.
    task.reach=dist/(2*unit)
    const pose={...target,walking:false,handwork:{...task,reply:true}}
    target.actionModel=pose
    return {yaw,partner:target,pose,start:target.yaw}
  }
  return {yaw}
}

export function turnTo(yaw,goal,u){
  const angle=goal-yaw,t=Math.min(1,u/.22,(1-u)/.2)
  return yaw+Math.atan2(Math.sin(angle),Math.cos(angle))*t*t*(3-2*t)
}
