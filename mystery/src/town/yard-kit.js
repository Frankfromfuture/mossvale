import {farmBounds} from './highland.js'

export const yardEast=y=>Math.floor(y<=farmBounds.ridgeSouth?farmBounds.ridgeEast:farmBounds.east)
export const yardNorth=Math.ceil(farmBounds.north),yardSouth=Math.floor(farmBounds.south)
export const yardWest=Math.ceil(farmBounds.west)
// One yard cell is one world unit. Original facilities keep their old IDs,
// including the indices of all 24 beds. A purchase owns its own permanent ID.
const pen=(name,price,wood,w,d,days,count,product='egg')=>({name,price,wood,w,d,days,count,product,animal:true,expand:true})
export const newStock={
  hen:pen('蛋鸡栏',16,3,3,3,1,2),
  duck:pen('绿头鸭栏',20,4,4,3,1,2),
  goose:pen('白鹅栏',25,5,4,4,1,3),
  quail:pen('鹌鹑栏',12,2,3,2,1,1),
  sheep:pen('绵羊栏',32,5,4,4,2,1,'fleece'),
  silo:{name:'青贮草仓',price:22,wood:4,w:3,d:3,product:'hay',expand:true},
  mill:{name:'风车磨坊',price:42,wood:6,w:4,d:4,product:'flour',expand:true},
  fence:{name:'白木篱笆',price:3,wood:1,w:2,d:1},
  flowers:{name:'雏菊花圃',price:4,wood:1,w:2,d:1},
  paving:{name:'石板路',price:1,wood:1,w:1,d:1,flat:true},
  cedar:{name:'雪松',price:6,wood:1,w:2,d:2}
}
const plot=(w,d,expand=false)=>({w,d,expand})
export const originalStock={
  soil:plot(3,3),well:plot(3,3),porch:plot(1,1),hayloft:plot(5,4),
  coop:plot(4,4,true),fold:plot(5,4,true),glass:plot(5,4,true),press:plot(3,2,true),
  hive:plot(2,2,true),orchard:plot(4,4,true)
}
export const yardStock={...originalStock,...newStock}
export const yardLimit=48 // The farm picking range ends before the street lamps (700).
export const front=(turn=0)=>[[0,1],[-1,0],[0,-1],[1,0]][turn]
export function footprint({kind,turn,tier=1}){
  const def=yardStock[kind],w=def.w+2*(tier-1),d=def.d
  return turn%2?{w:d,d:w}:{w,d}
}
export const tierOf=(f,id)=>f.yard?.[id]?.tier||1
export const yardGoods=f=>Object.values(f.yard||{}).filter(p=>!p.stored&&newStock[p.kind]?.product)
export function yieldOf(f,id){
  const p=f.yard?.[id]
  return p&&!p.stored?newStock[p.kind]:null
}
export function restoreYard(raw,originals){
  const yard={}
  for(const [id,p] of Object.entries(raw||{})){
    if(!p||typeof p!=='object'||!Number.isFinite(p.x)||!Number.isFinite(p.y))continue
    const base=originals.get(id),extra=/^yard(0|[1-9]\d?)$/.test(id)&&Number(id.slice(4))<yardLimit
    if(!base&&(!extra||!Object.hasOwn(newStock,p.kind)))continue
    const kind=base?.kind||p.kind
    const tier=yardStock[kind].expand&&[2,3].includes(p.tier)?p.tier:1
    const item={id,kind,x:p.x,y:p.y,turn:[1,2,3].includes(p.turn)?p.turn:0,tier,stored:extra&&p.stored===true}
    if(!inBounds(item)&&!(base&&base.x===p.x&&base.y===p.y))continue
    yard[id]=item
  }
  return yard
}
export function inBounds(p){
  const {w,d}=footprint(p)
  return p.x-w/2>=yardWest&&p.x+w/2<=yardEast(p.y+d/2)&&p.y-d/2>=yardNorth&&p.y+d/2<=yardSouth
}
export const batchSlots=f=>f.built.press?1+tierOf(f,'press'):1
export function stockNote(p){
  const def=newStock[p.kind]
  const per=def.count+p.tier-1
  if(def.animal)return (def.days===1?'每天喂一捆干草，隔天收':'喂两天干草，收')+per+' 份'+(def.product==='egg'?'蛋':'羊毛')
  if(def.product)return '每天清晨收 '+p.tier+' 份'+(p.kind==='silo'?'干草':'面粉')
  return def.flat?'铺好后可以走过':'装饰庭院'
}
export const stockName=p=>newStock[p.kind].name+' '+(Number(p.id.slice(4))+1)+' 号'
