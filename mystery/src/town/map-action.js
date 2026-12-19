// Decide on arrival, not on tap. Only the animation's completion callback
// may spend energy, advance the clock, take items or mark a daily visit.
import {activeField,crops,harvestable,logging,products,title,treeState} from './farm.js'
import {climate,raining,shelter} from './life.js'
import {yieldOf} from './yard-kit.js'
import {halfBeds} from './highland.js'

const task=(motion,finish)=>({motion,finish})
const notice=msg=>({msg})
const done=msg=>({ok:true,msg})

function fieldAction(game,i){
  const {s,f}=game,b=f.soil[i]
  if(!activeField(f,i))return notice('这块地还没开垦，去农事簿扩建'+(i%halfBeds<9?'北垄':'南垄')+'。')
  if(b.key&&!harvestable(b)){
    const c=crops[b.key]
    return notice(c.name+' · 还有 '+(c.days-b.growth)+' 天可收获'+(b.wet?'':' · 今天缺水'))
  }
  if(!f.energy)return notice('体力不足，吃点东西再来。')
  if(b.key)return task('harvest',()=>game.tend(i,'harvest'))
  const c=crops[f.choice]||crops.wheat
  if(!c.season.includes(game.today.season))return notice(c.name+'已经过季，去农事簿换种子。')
  if(!s.bag[c.seed])return notice(c.name+'种子用完了，去农事簿换种子。')
  return task('plant',()=>game.tend(i,'plant',c.key,raining(climate(s))))
}

function farmAction(game,o){
  const {life,f,s}=game,{id,kind}=o
  if(kind==='soil')return fieldAction(game,o.i)
  if(kind==='timber'){
    const {left,label}=treeState(s,o)
    if(left)return notice(label+' · 还有 '+left+' 天可砍伐')
    if(f.energy<logging.energy)return notice('砍树需要 '+logging.energy+' 点体力。')
    return task('saw',()=>game.fell(id))
  }
  if(id==='grove'||id==='glen'||id==='hayloft'){
    if(life.today('gather-'+id))return notice('今天已经采过了，明天再来。')
    const cost=id==='grove'?4:2
    if(f.energy<cost)return notice('还需要 '+(cost-f.energy)+' 点体力。')
    return task(id==='grove'?'saw':id==='glen'?'gather':'bundle',()=>game.forage(id))
  }
  if(id==='well'){
    if(!f.built.can)return fill(life)
    if(!f.soil.some(b=>b.key&&!b.wet&&!harvestable(b)))return notice('田里都浇好了。')
    if(f.energy<2)return notice('浇遍全田需要 2 点体力。')
    return task('all',()=>game.tend(0,'all'))
  }
  const product=products[id]||yieldOf(f,id)?.product
  if(product&&f.built[id]){
    if(f.stock[id])return task('collect',()=>game.care(id,'take'))
    if(!f.care[id]){
      const days=id==='orchard'||id==='hive'?2-(game.d-f.built[id])%2:1
      return notice(title(product)+' · 还有 '+days+' 天可收取')
    }
  }
}

// Town allotments use their own 90-minute clock and water from the bag.
function townPlot(life,id){
  const {s}=life,crop=s.plots[id]
  if(!crop){
    if(!s.bag.seed)return notice('麦种用完了，去杂货店补货。')
    return task('plant',()=>{
      if(!life.change({seed:1},{}))return notice('麦种用完了。')
      life.time(5);s.plots[id]={watered:null}
      return done('种下了小麦，再浇一次水。')
    })
  }
  if(crop.watered==null){
    if(!s.bag.water)return notice('缺水，去井边打水。')
    return task('water',()=>{
      if(!life.change({water:1},{}))return notice('缺水，去井边打水。')
      life.time(5);crop.watered=s.minutes
      return done('浇好了，还有 90 分钟可收获。')
    })
  }
  const minutes=Math.ceil(crop.watered+90-s.minutes)
  if(minutes>0)return notice('小麦 · 还有 '+minutes+' 分钟可收获')
  return task('harvest',()=>{
    delete s.plots[id];life.time(5);life.add('wheat',3)
    return done('小麦 × 3，收进背包了。')
  })
}

const fill=life=>task('fill',()=>{life.add('water',2);return done('装了两壶清水。')})
const gathering={shells:['shell',2],rack:['wood',2],wild:['flower',1],herb:['herb',1]}
function objectAction(life,o){
  const {kind,id}=o,{s}=life
  const daily=(motion,effect,used='今天已经取过了，明天再来。')=>{
    if(life.today(id))return notice(used)
    return task(motion,()=>life.once(id)?done(effect()):notice(used))
  }
  if(gathering[kind]){
    const [key,n]=gathering[kind]
    return daily({key:'gather',motion:kind==='rack'?'boards':'pick'},()=>{
      life.add(key,n)
      return title(key)+' × '+n+'，收进背包了。'
    })
  }
  switch(kind){
    case 'plot':return townPlot(life,id)
    case 'well':case 'pump':return fill(life)
    case 'castle':return daily({key:'make',motion:'sand'},()=>{
      life.time(12);life.add('shell')
      return '插好了小旗，还从沙里翻出一枚贝壳。'
    },'沙堡已经堆好了。')
    case 'bin':return daily({key:'gather',motion:'sort'},()=>{
      life.add('wood');s.wallet+=2
      return '回收木材 × 1，金币 +2。'
    })
    case 'hydrant':return daily('all',()=>{
      for(const crop of Object.values(s.plots))crop.watered??=s.minutes
      s.wallet+=3
      return '水压正常，菜圃浇好了。金币 +3。'
    },'今天已检查过水压。')
    case 'koi':case 'duck':return daily('feedFish',()=>{
      if(kind==='koi'){s.koiUntil=s.minutes+50;return '锦鲤游到岸边了。'}
      s.ducksUntil=s.minutes+55
      return '绿头鸭带着两只小鸭游过来了。'
    },'今天已经喂过了。')
    case 'kite':
      if(shelter(climate(s)))return notice('等天放晴再来放风筝。')
      return task('kite',()=>{
        const flying=s.kiteUntil>s.minutes
        s.kiteUntil=flying?0:s.minutes+120
        return done(flying?'风筝收好了。':'风筝飞过树梢了。')
      })
  }
}

// Undefined lets the regular shop, conversation or choice screen take over.
export function mapAction(game,o){
  if(o.type==='acre')return farmAction(game,o)
  if(o.type==='object'&&!o.event)return objectAction(game.life,o)
}
