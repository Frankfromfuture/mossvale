import {residents,voices} from '../../shared/town-residents.mjs'
import {byId,bridges,closest,dist,hash,mod,roomAt,shore} from './world.js'
import {northBank,southBank} from './river.js'

// All routes are loops on the public walking grid. A river loop crosses at
// the two bridges bounding that reach, never in the middle of a bend.
const loops=[]
function loop(area,name,points){
  const stops=points.map(([x,y])=>closest({x,y},true)).filter(q=>!roomAt(q))
    .map(q=>({...q,name,area}))
  loops.push({area,stops})
}
loop('街道','滨河大道西段',[[-39,5],[-31,4],[-20,6],[-12,4],[-12,-7],[-23,-7],[-37,-7]])
loop('街道','滨河大道东段',[[12,5],[24,4],[35,6],[43,4],[42,-7],[29,-7],[17,-7]])
loop('街道','北坡路',[[-1,-8],[-1,-20],[-1,-31],[11,-32],[24,-31],[23,-21],[9,-21],[8,-15]])
loop('公园','榉树公园',[[-42,2],[-41,-6],[-44,-12],[-49,-14],[-54,-7],[-53,0],[-47,6]])
loop('公园','风铃公园',[[47,-5],[50,-12],[51,-18],[58,-21],[65,-17],[67,-7],[61,-4],[56,3]])
const crossings=[...bridges].sort((a,b)=>a-b)
for(const [i,name] of ['西堤','柳荫河岸','石桥河岸','东堤'].entries()){
  const a=crossings[i],b=crossings[i+1],xs=[a+2.5,(2*a+b)/3,(a+2*b)/3,b-2.5]
  loop('河边',name,[...xs.map(x=>[x,northBank(x)-2]),...xs.reverse().map(x=>[x,southBank(x)+2])])
}
for(const [name,x] of [['西湾拾贝滩',-63],['椰湾沙滩',-8],['东湾拾贝滩',41]]){
  const xs=[x,x+8,x+16,x+25]
  loop('海滩',name,[...xs.map(x=>[x,shore(x)-2.5]),...xs.reverse().map(x=>[x,shore(x)-7])])
}

export function habits(p){
  const info=p.profile,traits=p.personality||info?.details?.traits||info?.traits?.join(' ')||''
  const likes=[info?.details?.likes,info?.likes?.join(' '),p.likes,p.visit,p.want,p.job].join(' ')
  const outgoing=/外向|活泼|热闹|健谈|幽默/.test(traits)?true:/安静|内向|寡言|慢热|疏离/.test(traits)?false:
    voices[residents[p.i]?.name]?.mbti.startsWith('E')??hash(p.i,37)<.5
  return {outgoing,likes}
}
const affinities={
  街道:/闲逛|咖啡|美食|手作|烘焙|购物|街|cafe|shop|bread|station|乐手/,
  河边:/散步|钓鱼|画画|摄影|河|桥|船|fish|boat|beacon/,
  公园:/运动|阅读|音乐|花草|下棋|喝茶|公园|books|flower|bee|school|护林/,
  海滩:/看海|海边|沙滩|贝壳|星空|冲浪|shell|stars|摄影师/
}
export function stroll(p,seed,from,fair=false,people=[]){
  const {outgoing,likes}=habits(p)
  // Seed once per person, day and outing. Weather checks and UI refreshes
  // must not roll a different walk, or a walker will turn back every frame.
  let best=Infinity,plan
  for(const [i,{area,stops}] of loops.entries()){
    if(fair&&area!=='河边')continue
    const social=area==='街道'||area==='公园'
    const weight=(affinities[area].test(likes)?4:1)*(social===outgoing?1.7:1)
    let index=0,near=Infinity
    for(const [j,q] of stops.entries()){
      const cost=dist(from,q)+hash(seed,i*16+j)*24
      if(cost<near){near=cost;index=j}
    }
    const load=people.filter(q=>q!==p&&q.stroll?.stops===stops).length
    const score=-Math.log(1-hash(seed,300+i))*(1+near/48)/weight+load*load*.12
    if(score<best){
      best=score
      plan={seed,stops,index,dir:hash(seed,120)<.5?1:-1,pace:1.22+hash(seed,121)*.65}
    }
  }
  const place=plan.stops[plan.index]
  return {place,task:fair?'沿岸看河灯':'散步',walk:plan}
}

// Reserve only the next stop. Skip a busy spot instead of sending the
// whole loop to stand on one tile. A conversation keeps this leg intact.
export function nextStop(life,p,first=false){
  const w=p.stroll,{stops,dir}=w
  let index=mod(w.index+(first?0:dir),stops.length)
  for(let skip=0;skip<stops.length-2;skip++){
    const q=stops[index]
    if(!life.townsfolk.some(o=>o!==p&&(o.destination&&dist(o.destination,q)<1.9||dist(o,q)<1.5)))break
    index=mod(index+dir,stops.length)
  }
  w.index=index
  p.wait=3+Math.floor(hash(w.seed,500+w.leg++)*6)
  return stops[index]
}
