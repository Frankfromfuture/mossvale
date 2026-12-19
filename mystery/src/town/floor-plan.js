import {relative,localAt} from './placement.js'
import {suitePlan,terracePlan} from './hotel.js'
import {guestHouses} from '../../shared/town-visitors.mjs'
import {residentHomes} from '../../shared/town-special.mjs'
import {furnishing} from './interiors.js'

const details={
  home:['咖啡吧台','临窗双人座','从窗边能望见河面，楼上是留给旅客的河景房。'],
  mill:['石磨','麦袋','两种麦粒分格收好，靠窗的格子留给今年的新麦。'],
  school:['讲台','课桌','一张纸条从课本里掉下来，上面写着“放学去后街”。'],
  inn:['登记台','等候区','壁炉旁的沙发留给刚进镇的客人。二到四楼每层四间，沿走廊都能走到木梯。'],
  stars:['星图桌','望远镜','镜筒对着北方，镜头边沿刻着北斗七星。'],
  wood:['木工台','料架','细木条刚好够做两根船桨。'],
  bread:['面包柜','砖炉','炉门微微开着，炉膛里还有几点红光。'],
  hall:['办事台','老钟','铜钟每天敲六次。听见第六次，就该去河边看灯了。'],
  post:['寄信处','分信格','最上边一格单独写着“北山”。'],
  clinic:['药柜','诊床','枕边摆着一杯温水，水面漂着一片薄荷叶。'],
  bee:['蜜罐架','蜂箱','蜂王藏在第二层，靠近点能听见翅膀声。'],
  flower:['花台','插花架','刚剪的枝条斜插在浅口罐里，水还是凉的。'],
  cafe:['吧台','窗边座','杯垫上画着小桥，落款是七月。'],
  books:['借书台','书架','书脊的蓝色圆点代表本镇作者。'],
  shop:['柜台','货架','一小格空了，标签上写着“南岸捡来的贝壳”。'],
  station:['售票处','候车椅','最早的一班车正好能赶上北山的日出。'],
  beacon:['灯室','透镜','镜片把窗外的河面切成一小格一小格的蓝。'],
  fish:['点菜台','汤锅','锅边搭着一柄木勺，勺柄给磨得发亮。'],
  bath:['浴池','衣柜','每个格子里都有一双干净的木屐。'],
  boat:['修船台','船架','上面架着一条还没刷桐油的木船。']
}
const stopSlots=[[0,-3.15],[3,2.25],[-3,1.6],[-3,-3],[3,-2.6],[2,3.6],[-2,3.6],[3.25,-.25],[-3.24,-.34],[0,2.42]]
export function floorPlan(b){
  const [label,side,story]=details[b.id]||[b.counter,b.side,b.story]
  const count=Math.max(1,Math.round(b.h/2.7)),pitch=b.h/count
  const plan=furnishing(b,0),hand=plan.hand
  const note=count>1?{x:5.18*hand,y:0,w:2.1,d:4.32}:plan.desk
  const corners=[-1,1].map(sign=>({x:sign*5,y:3.76,w:1.82,d:1.52}))
  // The same two ground-floor footprints fit a kitchen or a shop's display cabinets.
  const kitchen=residentHomes.includes(b.id)?{
    level:0,
    counter:{x:-4.25*hand,y:3.85,w:3.5,d:1.5},
    table:corners.find(o=>o.x*hand>0)
  }:null
  // Narrow spaces against the back wall fit a freestanding piece only when
  // the adjacent cabinet stops short. Keep the cottage photo and shelves free.
  const niches=b.id==='home'?[]:[plan.side,note].filter(o=>o.y-o.d/2>=-2.43)
    .map(o=>({x:o.x,y:-3.19,w:1.46,d:1.13}))
  const blocks=[plan.main,plan.side,note,...niches,{x:0,y:-4.72,w:13,d:1.22},...corners]
  if(kitchen)blocks.push(kitchen.counter)
  const approach=o=>Math.abs(o.x)>4?{x:Math.sign(o.x)*3.17,y:o.y}:{x:o.x,y:o.y+o.d/2+.85}
  // One world-space floor for collision, furniture, residents and the cutaway.
  const scale=b.scale
  const world=({x,y})=>relative(b,x*scale,y*scale)
  const local=p=>localAt(b,p)
  if(kitchen){
    // Keep all three approaches on the aisle side of the sofa. On a small
    // cottage's walking grid a point behind the sofa can snap outside.
    kitchen.sink=world({x:-1.87*hand,y:4.07})
    kitchen.prep=world({x:-2.45*hand,y:2.33})
    kitchen.cook=world({x:-3.53*hand,y:2.38})
    kitchen.chairs=[world({x:3.32*hand,y:3.76}),world({x:3.66*hand,y:2.31}),world({x:2.15*hand,y:3.7})]
  }
  const entry=world({x:0,y:3.4})
  function passable(x,y){
    const {x:u,y:v}=local({x,y})
    if(v>4.76)return Math.abs(u)<1.29
    if(Math.abs(u)>6.14||v< -4.08)return false
    return !blocks.some(a=>Math.abs(u-a.x)<a.w*.5+.32&&Math.abs(v-a.y)<a.d*.5+.32)
  }
  const seats=stopSlots.map(([x,y])=>world({x,y})).filter(p=>passable(p.x,p.y)).slice(0,8)
  const landings=[2.54,-2.54].map(y=>world({x:3.36*hand,y}))
  const terrace=b.id==='inn'?terracePlan(b,count,world,landings[0]):null
  const flightX=low=>hand*(count>2?(low%2?5.66:4.66):5.18)
  const floors=Array.from({length:count},(_,level)=>{
    const z=level*pitch,decor=level?furnishing(b,level):plan
    const fixtures=[
      {name:label,...decor.main,z:1.49,door:approach(decor.main)},
      {name:side,...decor.side,z:1.54,door:approach(decor.side)},
      {name:'窗边札记',...note,z:1.44,door:approach(note)},
      {name:'出门',x:0,y:5.07,z:.16,w:2.57,d:.63}
    ]
    const props=fixtures.map((o,i)=>({...o,i,type:'furniture',...world(o),id:b.id+'-'+level+'-'+i,level,
      z:z+o.z*scale,w:o.w*scale,d:o.d*scale,door:i===3?b.door:world(o.door),house:b}))
    const stair=(i,dir)=>{
      const up=dir>0,toRoof=up&&level+1===terrace?.level
      props[i]={...props[2],i,id:b.id+'-'+level+'-stair'+dir,kind:'stairs',
        ...world({x:flightX(up?level:level-1),y:up?.65:-.88}),
        z:z+(up?1.74:.52)*scale,steps:dir,name:toRoof?'上阳台':up?'上楼':'下楼',
        door:landings[up?0:1],landing:toRoof?terrace.entry:{...landings[up?1:0],level:level+dir}}
    }
    if(level){
      props[0].name='书桌';props[0].kind='paper'
      props[1].name='休息';props[1].kind='bed'
      if(b.id==='home'){props[0].name='客房书桌';props[1].name='河景房 · 客床'}
      props.pop()
      stair(2,level<count-1?1:-1)
      if(level<count-1)stair(3,-1)
    }else if(count>1)stair(2,1)
    if(kitchen?.level===level){
      const add=(kind,name,spot,door)=>props.push({kind,name,id:b.id+'-'+kind,type:'furniture',house:b,
        i:props.length,level,...world(spot),door,z:z+1.6*scale,w:spot.w*scale,d:spot.d*scale})
      kitchen.tag=301+props.length
      add('kitchen','厨房',kitchen.counter,kitchen.prep)
      add('table','家用餐桌',kitchen.table,kitchen.chairs[0])
    }
    const suites=b.id==='inn'&&level?suitePlan(b,level,z,world,props):null
    // Append the final flight without changing any existing bed or stair ID.
    if(terrace&&level===count-1)stair(props.length,1)
    return {level,z,fixtures:props,decor,suites}
  })
  const fixtures=floors[0].fixtures
  const room={house:b,fixtures,floors,terrace,pitch,landings,flightX,corners,niches,kitchen,story,passable,entry,world,local,seats}
  if(guestHouses.includes(b.id))return room
  const stock=['books','school','post','hall','stars','station','fairhall'].includes(b.id)?'资料室':'仓库'
  // Reuse the registered objects so a move preserves shifts, paths and layout edits.
  room.setResidence=occupied=>{
    if(room.occupied===occupied)return
    room.occupied=occupied
    room.kitchen=occupied?kitchen:null
    if(kitchen){
      const [main,wing,,,hob,table]=fixtures
      Object.assign(main,occupied?{name:'客厅茶几',kind:'living'}:{name:label,kind:undefined})
      Object.assign(wing,occupied?{name:'客厅沙发',kind:'sofa'}:{name:side,kind:undefined})
      Object.assign(hob,occupied?{name:'厨房',kind:'kitchen'}:{name:'陈列柜',kind:'display'})
      Object.assign(table,occupied?{name:'家用餐桌',kind:'table'}:{name:'备品柜',kind:'display'})
      floors[0].decor=occupied?{...plan,display:'tea',feature:'sofa',wall:'bpwwg'}:plan
      floors[0].use=occupied?'客厅和厨房':''
    }
    for(const f of floors){
      f.art=null
      if(!f.level)continue
      const bedroom=occupied&&f.level===1
      f.use=bedroom?'卧室':stock
      f.decor.feature=bedroom?'bed':stock==='资料室'?'books':'pantry'
      Object.assign(f.fixtures[0],bedroom?{name:'书桌',kind:'paper'}:{name:stock==='资料室'?'查阅桌':'理货台',kind:'ledger'})
      Object.assign(f.fixtures[1],bedroom?{name:'卧床',kind:'bed'}:{name:stock==='资料室'?'资料架':'备货架',kind:'stock'})
    }
  }
  return room
}
