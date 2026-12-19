// Layout overrides have their own local slot. Never serialize an editor
// session, password or live scene object with the player's save.
const slot='mossvale.pixel-town.layout.v1'
const original=new WeakMap(),items=new Map()
const changes=new Map()
let saved={}
try{saved=JSON.parse(globalThis.localStorage?.getItem(slot)||'{}')||{}}catch{}

export const editable=o=>original.has(o)
export const descriptor=o=>original.get(o)
export const overrides=()=>new Map(changes)
export function position(o){
  const {room}=original.get(o)
  return {...(room?room.local(o):snap(o)),turn:o.turn||0,removed:!!o.removed}
}
export function rotate(x,y,t){
  return t===1?[-y,x]:t===2?[-x,-y]:t===3?[y,-x]:[x,y]
}
export function relative(o,x,y){
  const [dx,dy]=rotate(x,y,o.turn)
  return {x:o.x+dx,y:o.y+dy}
}
export function sizeAt(o,turn=o.turn||0){
  const {w,d,room}=original.get(o)
  if(room)turn+=room.house.turn||0
  return turn%2?{w:d,d:w}:{w,d}
}
export function localAt(b,p){
  const [x,y]=rotate((p.x-b.x)/b.scale,(p.y-b.y)/b.scale,(4-(b.turn||0))%4)
  return {x,y}
}
const snap=p=>({x:p.x,y:p.y})
function assign(o,pose){
  const b=original.get(o)
  const {room}=b
  Object.assign(o,pose,room&&room.world(pose))
  if(room)Object.assign(o,sizeAt(o,o.turn))
  const origin=room?room.local(o):o
  for(const {point,dx,dy} of b.anchors){
    const [x,y]=rotate(dx,dy,o.turn)
    const at={x:origin.x+x,y:origin.y+y}
    Object.assign(point,room?room.world(at):at)
    if(o.linked)point.removed=pose.removed
  }
}
function register(o,key,w,d,room,level,points=[]){
  const start=room?room.local(o):snap(o)
  const anchors=[...new Set([o.door,...points].filter(Boolean))].map(point=>{
    const at=room?room.local(point):point
    return {point,dx:at.x-start.x,dy:at.y-start.y}
  })
  const base={key,...start,w,d,room,level,anchors}
  original.set(o,base);items.set(key,o)
  const p=saved[key]
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||Math.abs(p.x)>128||Math.abs(p.y)>128||
    ![0,1,2,3].includes(p.turn)||typeof p.removed!=='boolean')return
  if(room&&(Math.abs(p.x)>6.75||Math.abs(p.y)>5.34))return
  const pose={x:p.x,y:p.y,turn:p.turn,removed:p.removed}
  assign(o,pose);changes.set(key,pose)
}
function rebase(b){
  const {roomPlan:room,fixed}=original.get(b)
  for(const [p,local] of fixed)Object.assign(p,room.world(local))
  for(const f of room.floors)for(const o of f.parts.values()){
    const base=original.get(o)
    assign(o,changes.get(base.key)??{...snap(base),turn:0,removed:false})
  }
}
export function applyLayout(layout){
  const affected=new Set()
  for(const key of new Set([...changes.keys(),...layout.keys()])){
    const o=items.get(key),b=original.get(o)
    if(!b||layout.get(key)===changes.get(key))continue
    const next=layout.get(key)
    assign(o,next??{x:b.x,y:b.y,turn:0,removed:false})
    if(next)changes.set(key,next)
    else changes.delete(key)
    affected.add(o)
  }
  for(const o of affected)if(o.type==='house')rebase(o)
  return affected
}
export function saveLayout(){
  if(changes.size)localStorage.setItem(slot,JSON.stringify(Object.fromEntries(changes)))
  else localStorage.removeItem(slot)
}
const footprints={
  bench:[1.86,.63],board:[2.27,.58],well:[1.84,1.84],hydrant:[.79,.5],bin:[.84,.62],
  pump:[.79,.5],rack:[2.14,1.08],box:[.84,.62],spring:[3.72,3.72],plot:[2.56,1.94],
  stall:[2.99,2],stop:[1.12,.3],herb:[1.5,1.2],wild:[1.5,1.2],lamp:[.52,.52],
  parasol:[1.85,1.85],castle:[1.5,1.5],picnic:[2.4,1.9],kite:[1.3,.85]
}
export const outdoorTags=new Map()
// Freestanding scenery has no gameplay ID. Its surveyed centre is stable
// across rebakes, even when an adjacent building is removed.
let nextTag=2000
export function sceneryPiece(name,x,y,w,d,linked=[]){
  const key='detail/'+name+'/'+x.toFixed(3)+'/'+y.toFixed(3)
  if(items.has(key))return items.get(key)
  const o={type:'detail',tag:nextTag++,name,x,y,linked}
  register(o,key,w,d,null,0,linked)
  outdoorTags.set(o.tag,o)
  return o
}
export function dressing(a,name,x,y,w,d,draw){
  if(a.id||!a.crowns)return draw(a)
  const o=sceneryPiece(name,x,y,w,d)
  a.id=o.tag
  if(!o.removed){
    const op={turn:o.turn,point:([u,v,z])=>{
      const [dx,dy]=rotate(u-x,v-y,o.turn)
      return [o.x+dx,o.y+dy,z]
    }}
    draw(o.turn||o.x!==x||o.y!==y?transformArt(a,()=>op):a)
  }
  a.id=0
}
export function registerStreet(objects,posts,trees,palms,sites,houses,rooms){
  for(const b of houses){
    const room=rooms[b.i],points=[room.entry,...room.landings,...room.seats]
    for(const f of room.floors)for(const p of f.fixtures)points.push(p,p.door,p.landing)
    if(room.kitchen)points.push(room.kitchen.prep,room.kitchen.sink,room.kitchen.cook,...room.kitchen.chairs)
    const fixed=new Map(points.filter(p=>p&&p!==b.door).map(p=>[p,room.local(p)]))
    register(b,'house/'+b.id,b.w,b.d)
    Object.assign(original.get(b),{fixed,roomPlan:room})
    if(b.turn||changes.has('house/'+b.id))for(const [p,local] of fixed)Object.assign(p,room.world(local))
    outdoorTags.set(b.i+1,b)
    // The street pass precedes the roof cutaway buffer. Use an alias for
    // planters and firewood so only actual facades reveal the layer below.
    outdoorTags.set(3001+b.i,b)
  }
  for(const o of objects){
    const span=Math.max(o.r*2,.7)
    register(o,'street/'+o.id,...(footprints[o.kind]||[span,span]),null,0,o.event?[o.event,...o.event.seats]:[])
    outdoorTags.set(101+o.i,o)
  }
  for(const [i,o] of sites.entries()){
    const span=Math.max(o.r*2,.75)
    register(o,'farm/'+o.id,...(o.kind==='soil'?[2.44,2.67]:[span,span]))
    outdoorTags.set(600+i,o)
  }
  for(const [kind,list] of [['post',posts],['tree',trees],['palm',palms]]){
    for(const [i,p] of list.entries()){
      const tag=(kind==='post'?700:kind==='palm'?900:1000)+i
      const name=kind==='post'?'路灯':kind==='palm'?'棕榈树':({fir:'冷杉',blossom:'花树',oak:'橡树',cypress:'柏树'})[p.kind]||'景观树'
      Object.assign(p,{tag,name,type:kind})
      const span=Math.max(.54,p.r*2)
      register(p,kind+'/'+i,span,span)
      outdoorTags.set(tag,p)
    }
  }
}

export function registerRooms(rooms){
  for(const room of rooms)for(const floor of room.floors){
    const {level,decor,fixtures,suites}=floor,b=room.house
    if(floor.farm)continue
    const groups=floor.parts=new Map()
    function extra(tag,name,rect){
      const size=b.scale
      const o={...room.world(rect),w:rect.w*size,d:rect.d*size,z:floor.z+size,name,
        i:tag-301,level,type:'decor',house:b,door:room.world({x:rect.x,y:rect.y+rect.d*.5+.52})}
      groups.set(tag,o)
    }
    for(const o of fixtures){
      if(o.steps||!level&&o.i===3||o.kind==='suite')continue
      groups.set(301+o.i,o)
    }
    if(suites){
      for(const o of suites){
        extra(330+o.i,o.name+' 床',o.cabin.bed)
        extra(340+o.i,o.name+' 床头柜',o.cabin.cabinet)
      }
    }else{
      if(room.kitchen?.level!==level)room.corners.forEach((p,i)=>extra(320+i,'角落陈设',p))
      room.niches.forEach((p,i)=>extra(323+i,'靠墙陈设',p))
      if(decor.cabinet)extra(327,'边柜',decor.cabinet)
    }
    for(const [tag,o] of groups){
      const anchors=o.kind==='kitchen'?[room.kitchen.prep,room.kitchen.sink,room.kitchen.cook]:o.kind==='table'?room.kitchen.chairs:[]
      register(o,'room/'+b.id+'/'+level+'/'+tag,o.w,o.d,room,level,anchors)
    }
    floor.edited=floorChanged(floor)
  }
}
export function floorChanged(floor){
  return Array.from(floor.parts.values()).some(o=>changes.has(original.get(o).key))
}
export function blocks(o,x,y,pad){
  if(o.removed)return false
  const {w,d}=sizeAt(o)
  return Math.abs(o.x-x)<w*.5+pad&&Math.abs(o.y-y)<d*.5+pad
}

// Transform primitives before rasterization. This rotates geometry, lighting,
// material, picking ids and shadows together, including non-square furniture.
export function placedArt(art,parts,room){
  const transforms=new Map()
  for(const [tag,o] of parts){
    const b=original.get(o)
    if(!b||o.type==='detail'||!o.yardPose&&!changes.has(b.key))continue
    const from=room?b:o,to=room?room.local(o):o
    const point=([x,y,z])=>{
      const [u,v]=rotate(x-from.x,y-from.y,o.turn)
      return [to.x+u,to.y+v,z]
    }
    transforms.set(tag,{point,turn:o.turn,hidden:o.removed})
  }
  if(!transforms.size)return art
  return transformArt(art,()=>transforms.get(art.id)??transforms.get(art.crowns?.[art.id-0x8000]?.tag))
}
export function turnArt(art,o,cx=0,cy=0){
  if(!o.turn&&!cx&&!cy)return art
  const op={turn:o.turn,point:([x,y,z])=>{
    const [u,v]=rotate(x,y,o.turn)
    return [u+cx,v+cy,z]
  }}
  return transformArt(art,()=>op)
}
export function attached(o,x,y){
  const b=original.get(o)
  if(!b?.room)return relative(o,x,y)
  const [dx,dy]=rotate(x-b.x,y-b.y,o.turn)
  const at=b.room.local(o)
  return b.room.world({x:at.x+dx,y:at.y+dy})
}
function transformArt(art,current){
  const proxy=Object.create(art)
  for(const key of ['id','fx','mill'])Object.defineProperty(proxy,key,{get:()=>art[key],set:v=>{art[key]=v}})
  proxy.at=(x,y,z=0)=>art.at(...(current()?.point([x,y,z])??[x,y,z]))
  for(const name of ['box','round','tuft','line','tri','quad','lampGlass']){
    proxy[name]=(...args)=>{
      const op=current()
      if(op?.hidden)return
      if(op){
        const n=name==='line'?2:name==='tri'?3:name==='quad'?4:0
        if(n)for(let j=0;j<n;j++)args[j]=op.point(args[j])
        else{
          const pos=op.point(args)
          args[0]=pos[0];args[1]=pos[1]
          if(op.turn%2&&(name==='box'||name==='lampGlass'))[args[3],args[4]]=[args[4],args[3]]
        }
      }
      return art[name](...args)
    }
  }
  for(const key of ['windows','perches','chimneys'])if(art[key])proxy[key]={push(p){
    const op=current()
    if(!op)return art[key].push(p)
    if(op.hidden)return
    const [x,y]=op.point([p.x,p.y,p.z])
    if(key==='windows'&&op.turn%2)p.side=!p.side
    art[key].push({...p,x,y})
  }}
  if(art.bulbs)proxy.bulbs={get length(){return art.bulbs.length},set length(n){art.bulbs.length=n},push(l){
    const op=current()
    if(!op?.hidden)art.bulbs.push(op?{...l,at:op.point(l.at)}:l)
  }}
  return proxy
}
