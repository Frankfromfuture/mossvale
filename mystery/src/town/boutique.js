import {wardrobe,traveller,dyes} from './player.js'

// Stable slot/index pairs match the outfit indices already written by v0.9.
const styles={
  coat:[
    ['河畔连帽衫',12,9],['初雪围巾衫',24,6],['林场工装',10,8],['山雾长外套',88,7],
    ['铃兰半裙',28,0],['面包房围裙',8,1],['钟楼马甲',46,11],['花朝系带裙',96,4],
    ['邮差挎包衫',38,5],['球场短衫',18,3],['白帆水手衫',52,2],['旅行装',0,12]
  ],
  hat:[
    ['摘下帽子',0],['鸭舌帽',0],['松针毛线帽',10],['画家贝雷帽',24],['麦田草帽',12],
    ['山茶呢帽',42],['反戴棒球帽',16],['花间发带',6],['蓝靛头巾',8],['烘焙师高帽',36],['金边制服帽',68]
  ],
  specs:[['摘下眼镜',0],['圆框眼镜',20]],
  shoes:[0,8,20,28,44,72].map((price,i)=>[wardrobe.shoes[i+1],price])
}
export const bands=['随身','日常','精选','匠制','典藏']
export const garments=Object.entries(styles).flatMap(([slot,rows])=>rows.map(([name,price,color],index)=>({
  key:slot+'-'+index,slot,index,name,price,color,remove:index===0&&(slot==='hat'||slot==='specs'),group:slot==='specs'?'hat':slot,
  band:price===0?0:price<=12?1:price<=28?2:price<=52?3:4
})))
const products=new Map(garments.map(row=>[row.key,row]))
const validColor=n=>Number.isInteger(n)&&n>=0&&n<dyes.length
export function readCloset(player,raw){
  const owned={}
  for(const item of garments){
    const {key,slot,index,price,color}=item
    const wearing=player.outfit[slot]===index
    const saved=raw?.[key]
    if(!price||wearing||saved===true||validColor(saved)){
      // Store the last dye of each garment, including the originally equipped one.
      owned[key]=slot==='coat'?(wearing?player.outfit.color:validColor(saved)?saved:color):true
    }
  }
  return owned
}
export function tryOn(player,item,color){
  const outfit={...player.outfit,[item.slot]:item.index}
  if(item.slot==='coat')outfit.color=validColor(color)?color:item.color
  return {...player,outfit}
}
export const inBoutique=life=>life.room?.house.id==='cloth'&&life.hero.level===0
export function wear(life,key,color){
  const {s}=life,item=products.get(key)
  if(!item)return
  const price=Object.hasOwn(s.closet,key)?0:item.price
  const next=tryOn(s.player,item,color)
  if(price&&(!inBoutique(life)||!life.change({},{},-price)))return
  s.closet[key]=item.slot==='coat'?next.outfit.color:true
  s.player=next
  Object.assign(life.hero,traveller(next))
  if(price)life.record('在蓝靛服装店买了'+item.name+'，花了 '+price+' 枚铜币。')
  return price
}
