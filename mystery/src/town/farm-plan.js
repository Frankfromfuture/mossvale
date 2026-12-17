import {relative,localAt} from './placement.js'
import {furnishing} from './interiors.js'
import {rect,stock,newHouse} from './farm-house.js'

export function farmPlan(b,house=newHouse()){
  const {levels,items}=house,scale=b.scale,pitch=2.8
  b.h=levels*pitch
  const world=({x,y})=>relative(b,x*scale,y*scale),local=p=>localAt(b,p)
  const entry=world({x:0,y:3.86}),landings=[2.7,-2.7].map(y=>world({x:3.4,y}))
  const flightX=low=>levels>2?(low%2?5.66:4.66):5.18
  const floors=Array.from({length:levels},(_,level)=>{
    const z=level*pitch,decor=furnishing(b,level),fixtures=[],blocks=[]
    Object.assign(decor,{wall:'gwwww',cabinet:null,display:'farm'})
    const add=(spot,name,kind,extra)=>{
      const i=fixtures.length
      fixtures.push({type:'furniture',house:b,name,kind,i,level,id:'farmstead-'+level+'-'+i,
        ...world(spot),w:spot.w*scale,d:spot.d*scale,z:z+1.53*scale,...extra})
    }
    const pieces=items.map((p,index)=>({...p,index,box:rect(p)})).filter(p=>p.level===level)
    for(const p of pieces)if(p.kind!=='rug')blocks.push(p.box)
    const clear=(x,y)=>{
      if(y>4.76)return !level&&Math.abs(x)<1.29
      if(x< -6.14||x>6.14||y< -4.08||x>3.95&&Math.abs(y)<2.44)return false
      return !blocks.some(r=>Math.abs(x-r.x)<r.w/2+.16&&Math.abs(y-r.y)<r.d/2+.16)
    }
    function door(p){
      const {x,y,w,d}=p.box
      // Try the front edge first, including either end of a two-tile piece.
      const sides=[[[x,y+d/2+.67],w,0],[[x-w/2-.67,y],0,d],[[x,y-d/2-.67],w,0],[[x+w/2+.67,y],0,d]]
      for(let n=0;n<4;n++){
        const [[u,v],dx,dy]=sides[(p.turn+n)%4]
        for(const shift of [0,.25,-.25])if(clear(u+dx*shift,v+dy*shift))return world({x:u+dx*shift,y:v+dy*shift})
      }
      return entry
    }
    for(const p of pieces){
      add(p.box,stock[p.kind][0],p.kind,{piece:p,door:door(p)})
      if(!level&&fixtures.length===3)add({x:0,y:5.07,w:2.57,d:.63},'出门','exit',{door:b.door,z:.16*scale})
    }
    for(const dir of [1,-1]){
      const target=level+dir,up=dir===1
      if(target<0||target>=levels)continue
      add({x:flightX(up?level:target),y:up?.65:-.88,w:1.8,d:4.32},up?'上楼':'下楼','stairs',
        {steps:dir,z:z+(up?1.74:.52)*scale,door:landings[up?0:1],landing:{...landings[up?1:0],level:target}})
    }
    return {farm:true,decor,level,z,fixtures,clear,parts:new Map()}
  })
  function passable(x,y){
    const p=local({x,y})
    return floors[0].clear(p.x,p.y)
  }
  const seats=[entry,...landings, ...floors[0].fixtures.filter(o=>o.piece).map(o=>o.door)]
  return {house:b,floors,fixtures:floors[0].fixtures,world,local,entry,landings,flightX,pitch,seats,passable,story:b.story}
}
