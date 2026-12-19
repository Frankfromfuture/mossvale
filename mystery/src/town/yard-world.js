import {sites,site,farmEntry,upperEntry,timberTrees,posts,pathLights,farmGate} from './highland.js'
import {byId,objects,trees,inside,ground,street,closest,route,dist,refreshYard} from './world.js'
import {originalStock,newStock,footprint,front,yardEast,yardNorth,yardSouth,yardWest,inBounds,restoreYard,stockName} from './yard-kit.js'

const originalCount=sites.length
const original=new Map()
const permanent=sites.filter(o=>Object.hasOwn(originalStock,o.kind))
const resetPose=o=>({id:o.id,kind:o.kind,x:o.x,y:o.y,turn:o.turn||0,tier:1,stored:false})
export function yardPieces(f){
  return [...permanent.filter(o=>!o.removed).map(o=>f.yard[o.id]||resetPose(o)),
    ...Object.values(f.yard).filter(p=>!p.stored&&newStock[p.kind])]
}
function doorAt(p){
  const {w,d}=footprint(p),[dx,dy]=front(p.turn)
  return {x:p.x+dx*(w/2+.65),y:p.y+dy*(d/2+.65)}
}
function configure(o,p){
  const box=footprint(p)
  Object.assign(o,p,{yardPose:true})
  if(p.kind==='soil'||newStock[p.kind]?.flat)return
  o.yardBox=box
  o.door=doorAt(p)
}
export function loadYard(f){
  if(!original.size)for(const o of permanent)original.set(o.id,{...resetPose(o),door:o.door})
  f.yard=restoreYard(f.yard,original)
  syncYard(f,false)
}
export function syncYard(f,refresh=true){
  for(const extra of sites.splice(originalCount)){
    delete site[extra.id]
    refresh=true
  }
  for(const o of permanent){
    const p=f.yard[o.id]
    if(!p&&!o.yardPose)continue
    if(p)configure(o,p)
    else{
      Object.assign(o,original.get(o.id))
      delete o.yardPose;delete o.yardBox
    }
    refresh=true
  }
  for(const p of Object.values(f.yard)){
    const def=newStock[p.kind]
    if(!def||p.stored)continue
    const o={name:stockName(p),type:'acre',extra:true,z:def.flat?.1:def.animal?2:2.6,r:def.flat?0:1}
    configure(o,p)
    site[o.id]=o;sites.push(o)
    refresh=true
  }
  if(refresh)refreshYard()
}
export function snapped(piece,x,y){
  const {w,d}=footprint(piece)
  return {...piece,x:Math.round(x-w/2)+w/2,y:Math.round(y-d/2)+d/2}
}
export function contains(p,x,y,margin=0){
  const {w,d}=footprint(p)
  return Math.abs(p.x-x)<w/2+margin&&Math.abs(p.y-y)<d/2+margin
}
const obstacles=[...timberTrees,...posts,...farmGate,...pathLights,...objects.filter(o=>o.kind!=='cat'),...trees]
const arrivals=[farmEntry,upperEntry,...timberTrees.map(t=>t.door),{x:2.25,y:-83.87}]
function protectedCell(x,y,flat){
  if(ground(x,y)<0||inside(byId.farmstead,x,y,.55))return true
  if(!flat&&(street(x,y)<.16||arrivals.some(o=>Math.abs(o.x-x)<1&&Math.abs(o.y-y)<1)))return true
  return obstacles.some(o=>!o.removed&&Math.abs(x-o.x)<o.r+.38&&Math.abs(y-o.y)<o.r+.38)
}
// Row widths differ above the new eastern fence. Index only the actual farm tiles.
const rows=[]
let offset=0
for(let y=yardNorth;y<yardSouth;y++){
  rows.push({y,start:offset,end:yardEast(y+1)})
  offset+=yardEast(y+1)-yardWest
}
export function yardGrid(){
  const tiles=[]
  for(const {y,end} of rows)for(let x=yardWest;x<end;x++){
    const u=x+.5,v=y+.5
    tiles.push({x,y,lock:protectedCell(u,v,true)?2:protectedCell(u,v,false)?1:0})
  }
  return tiles
}
const solid=p=>p.kind!=='soil'&&!newStock[p.kind]?.flat
export const needsDoor=p=>solid(p)&&(!newStock[p.kind]||!!newStock[p.kind].product)
export function placementError(p,pieces,grid){
  if(!inBounds(p))return '移到农庄边界内'
  const {w,d}=footprint(p),flat=!!newStock[p.kind]?.flat
  for(const o of pieces){
    if(o.id===p.id)continue
    const size=footprint(o)
    if(Math.abs(o.x-p.x)<(w+size.w)/2-.01&&Math.abs(o.y-p.y)<(d+size.d)/2-.01)return '这里已有设施或菜畦'
    if(!flat&&needsDoor(o)){
      const at=site[o.id].door
      if(contains(p,at.x,at.y,.23))return '请给旁边的入口留一格'
    }
  }
  for(let j=0;j<d;j++)for(let i=0;i<w;i++){
    const x=Math.floor(p.x-w/2+i+.5),y=Math.floor(p.y-d/2+j+.5)
    if((grid[rows[y-yardNorth].start+x-yardWest]?.lock??2)>(flat?1:0))return '避开房屋、道路和围栏'
  }
  if(needsDoor(p)){
    const at=doorAt(p)
    if(at.x<yardWest+.2||at.x>yardEast(at.y)+.2||at.y<yardNorth+.3||at.y>yardSouth+.2||inside(byId.farmstead,at.x,at.y,.35)||
      pieces.some(o=>p.id!==o.id&&solid(o)&&contains(o,at.x,at.y,.29))||
      obstacles.some(o=>!o.removed&&dist(o,at)<o.r+.3))return '入口不通，试试旋转'
  }
  return ''
}
// Test the real half-unit navigation grid before spending anything.
export function routesOpen(){
  const start=closest(farmEntry)
  for(const o of [byId.farmstead,upperEntry,...timberTrees,...permanent,...sites.slice(originalCount)]){
    if(o.removed||o.extra&&!needsDoor(o))continue
    const goal=o.door||o,at=closest(goal)
    if(dist(at,goal)>.94||dist(start,at)>.01&&!route(start,at).length)return false
  }
  return true
}
