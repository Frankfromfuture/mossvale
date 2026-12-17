import {canWalk,closest,dist,mod,objects,roomAt,route} from './world.js'
import {inFarm,farmEntry} from './highland.js'

export const catSize=.78
export const cats=objects.filter(o=>o.kind==='cat')
const haunts=[[-5,-78],[-11,-81],[-4,-84],[2,-81],[5,-78],[2,-72],[-2,-67],[-7,-68],[8,-70],[-12,-75]]
const safe=p=>inFarm(p.x,p.y)&&canWalk(p.x,p.y)&&!roomAt(p)
function napTime(s,cat){
  const h=mod(s.minutes,1440)/60
  return cat.calico?h>=11.5&&h<15.5||h>=21.5||h<6.5:h>=12&&h<14||h>=22||h<6
}
export function settleCats(s){
  // The original object's ID, position and once-per-day reward stay with Fubao.
  const placed=[]
  for(const cat of cats){
    const pos=s.farmCats?.[cat.id]??(!cat.calico&&s.farmCat)
    const clear=p=>p&&safe(p)&&placed.every(q=>dist(p,q)>1.3)
    const spawn=side=>closest({x:farmEntry.x+side*1.5,y:farmEntry.y+1})
    const start=spawn(cat.calico?-1:1)
    const {x,y}=clear(pos)?pos:clear(start)?start:spawn(1)
    Object.assign(cat,{x,y,step:0,yaw:cat.calico?.34:1.25,walking:false,path:[],wait:cat.calico?12:6,nap:napTime(s,cat)})
    placed.push(cat)
  }
}
export function saveCats(s){
  s.farmCats=Object.fromEntries(cats.map(({id,x,y})=>[id,{x,y}]))
  delete s.farmCat
}
export function roam(life,minutes,walk){
  for(const cat of cats){
    cat.nap=napTime(life.s,cat)
    if(cat.nap||life.target===cat){
      cat.walking=false
      continue
    }
    if(!cat.path.length){
      cat.walking=false
      cat.wait-=minutes
      if(cat.wait>0)continue
      const [x,y]=haunts[Math.floor(Math.random()*haunts.length)]
      const goal=closest({x:x+Math.random()*2-1,y:y+Math.random()*2-1})
      cat.wait=(cat.calico?8:4)+Math.random()*10
      if(!safe(goal)||dist(goal,cat)<1.5)continue
      if(cats.some(q=>q!==cat&&(dist(goal,q)<1.5||dist(goal,q.path.at(-1)||q)<1.5)))continue
      const path=route(cat,goal)
      if(!path.every(safe))continue
      cat.path=path
    }
    walk(cat,minutes*(cat.calico?.7:.94))
    cat.walking=!!cat.path.length
  }
}
