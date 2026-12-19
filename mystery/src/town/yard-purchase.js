import {newStock,yardStock,yardLimit,tierOf} from './yard-kit.js'
import {projects,items,farmDay} from './farm.js'
import {site} from './highland.js'
import {shortage} from './materials.js'
import {placementError,yardPieces} from './yard-world.js'

export function nextId(f){
  for(let n=0;n<yardLimit;n++)if(!f.yard['yard'+n])return 'yard'+n
}
export function readyPrice(kind){
  if(newStock[kind])return newStock[kind].price
  const [,price,cost]=projects[kind]
  // Craftspeople supply the other materials. Wood comes from the player.
  return price+Object.entries(cost).reduce((sum,[k,n])=>sum+(k==='wood'?0:n*items[k][1]),0)
}
export const readyWood=kind=>newStock[kind]?.wood??projects[kind][2].wood
export const adding=(f,p)=>p.tier>tierOf(f,p.id)
export const buying=(f,p)=>newStock[p.kind]?!f.yard[p.id]:!!projects[p.kind]&&!f.built[p.id]
export function quote(f,p,price=readyPrice){
  if(p.stored)return 0
  if(adding(f,p))return Math.ceil(price(p.kind)*(p.tier===2?.6:.9))
  return buying(f,p)?price(p.kind):0
}
export function checkPlacement(f,p,grid){
  const def=yardStock[p.kind],old=f.yard[p.id]
  if(!def||!Number.isInteger(p.turn)||p.turn<0||p.turn>3)return '重新选择设施'
  if(newStock[p.kind]){
    if(old?p.kind!==old.kind:p.id!==nextId(f))return '请重新选择空位'
  }else if(site[p.id]?.kind!==p.kind||site[p.id].removed)return '设施已移走'
  if(p.stored)return old&&newStock[p.kind]&&!old.stored?'':'只可收起院内的购置品'
  const tier=tierOf(f,p.id)
  if(!Number.isInteger(p.tier)||p.tier<tier||p.tier>3||p.tier>tier+1||
    (p.tier>tier&&(!def.expand||buying(f,p))))return '请逐级加盖'
  const need=projects[p.kind]?.[4]
  if(buying(f,p)&&need&&!f.built[need])return '先完成'+projects[need][0]
  return placementError(p,yardPieces(f),grid)
}
// Prepare a new ledger first. The caller checks walking routes and the
// save before switching the displayed town to this revision.
export function purchase(s,p,grid){
  const f=s.farm,error=checkPlacement(f,p,grid)
  if(error)return {error}
  const fee=quote(f,p),wood=quote(f,p,readyWood),lack=shortage(s,fee,wood)
  if(lack)return {error:lack}
  const next={...f,yard:{...f.yard,[p.id]:p.stored?{...f.yard[p.id],stored:true}:{...p,stored:false}}}
  if(buying(f,p)){
    next.built={...f.built,[p.id]:farmDay(s)}
    if(newStock[p.kind]?.animal||p.kind==='coop'||p.kind==='fold')
      next.care={...f.care,[p.id]:{days:0,love:0,fed:false}}
  }
  return {next,fee,wood}
}
