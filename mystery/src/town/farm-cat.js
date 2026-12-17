import {canWalk,closest,dist,mod,objects,roomAt,route} from './world.js'
import {inFarm,farmEntry} from './highland.js'

// Keep the familiar map object and its interaction ID as the cat moves.
export const cat=objects.find(o=>o.kind==='cat')
const haunts=[[-5,-78],[-11,-81],[-4,-84],[2,-81],[5,-78],[2,-72],[-2,-67],[-7,-68],[8,-70],[-12,-75]]
const safe=p=>inFarm(p.x,p.y)&&canWalk(p.x,p.y)&&!roomAt(p)
const napTime=s=>{
  const h=mod(s.minutes,1440)/60
  return h>=11.5&&h<15.5||h>=22||h<6
}
export function settleCat(s){
  const pos=s.farmCat
  const {x,y}=pos&&safe(pos)?pos:closest({x:farmEntry.x+1.5,y:farmEntry.y+1})
  Object.assign(cat,{x,y,step:0,yaw:1,walking:false,path:[],wait:4,nap:napTime(s)})
}
export function roam(life,minutes,walk){
  cat.nap=napTime(life.s)
  if(cat.nap||life.target===cat){
    cat.walking=false
    return
  }
  if(!cat.path.length){
    cat.wait-=minutes
    if(cat.wait>0)return
    const [x,y]=haunts[Math.floor(Math.random()*haunts.length)]
    const goal=closest({x:x+Math.random()*2-1,y:y+Math.random()*2-1})
    cat.wait=5+Math.random()*12
    if(!safe(goal)||dist(goal,cat)<1.5)return
    const path=route(cat,goal)
    if(!path.every(safe))return
    cat.path=path
  }
  walk(cat,minutes*.86)
  cat.walking=!!cat.path.length
}
