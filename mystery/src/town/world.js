import {registerStreet,registerRooms,blocks,floorChanged,descriptor,localAt,sceneryPiece} from './placement.js'
import {guestFloors} from '../../shared/town-visitors.mjs'
import {suiteSpace,terraceSize} from './hotel.js'
import {pipe,rampRise} from './venues.js'
import {crossings,bridges,bank,bridgeHeight,northBank,southBank,riversideWalk} from './river.js'
export {bridges,bank,bridgeHeight,stream} from './river.js'
import {avenues,frontage,waterfront,verge,onAvenue,quay,hill,standards,curbLights,gateRoad,deckRise,gatePillars,bridgeHalf} from './avenues.js'
import {half,blockX,blockY,survey,parkShift,roadBounds} from './survey.js'
import {sites,posts,rails,farmGate,pathLights,upperRoads,farmBounds,inFarm,snowfield,market} from './highland.js'
import {neighbourhoods,extensions,events,additions} from './districts.js'
import {diningRooms} from './dining.js'
import {farmPlan} from './farm-plan.js'
import {floorPlan} from './floor-plan.js'
import {residents} from '../../shared/town-residents.mjs'
// In metres. Positive X goes down-right, positive Y down-left.
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const mod=(x,n)=>((x%n)+n)%n
export function random(seed){
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}
export function hash(x,y){
  let n=Math.imul(x|0,1597334677)^Math.imul(y|0,3812015801)
  n=Math.imul(n^(n>>>16),2246822507)
  return ((n^(n>>>13))>>>0)/4294967296
}
export function noise(x,y) {
  const i=Math.floor(x),j=Math.floor(y)
  let u=x-i,v=y-j
  u*=u*(3-2*u);v*=v*(3-2*v)
  return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v
}
// Scale land area by 30%, while keeping the sprites, rooms and sports gear
// in metres. Door centres must stay aligned to the half-metre walking grid.
export const landScale=Math.sqrt(1.30)
export const lot=n=>Math.round(n*landScale*2)/2
export const riverY=crossings[1].mid,railX=39.4+parkShift
export function districtPoint(x,y){
  if(y>=32)return {x:x+(x<0?-1:2),y:y+5}
  return {x:x*landScale,y:y*landScale}
}
// The inn and its flat roof share one footprint. Keep the existing floor
// scale and front step while extending the two side walls to the parapet.
export {terraceSize}
// Public entrances always face the quay (+Y). The id also binds interior, services and jobs.
export const houses=[
 ['home','河畔民宿',4,23,5.4,4.2,5.4,0xf6dbab,0xad5032,'一楼是咖啡馆，沿木梯上楼就是河景客房。'],
 ['mill','风车磨坊',-19,-19,5,5,5.5,0xede1c6,0x863e28,'风轮带动石磨，面粉从楼板的缝里簌簌往下落。'],
 ['school','杉树小学',-7,-24,7,4.6,5.6,0xf2cf8e,0x87513b,'讲台上放着一颗红苹果，黑板上的三角形和圆还没擦掉。'],
 ['inn','山雀旅店',5,-25,6,5.5,(guestFloors+1)*2.7,0xfdf1cf,0x9b4635,'一楼办理入住，二到四楼是客房。顶楼上方是风铃晒台。'],
 ['stars','北山天文台',17,-23,6,5.4,4.5,0xe6ddc4,0x468481,'圆顶旁贴着昨晚画的星图。'],
 ['wood','榉木工坊',-27,-10,6.4,5,3.6,0xc6996b,0x43575e,'窗边挂着一排大小不同的刨子。'],
 ['bread','麦穗面包房',-15,-10,5.4,5,5.5,0xf3c59a,0xb54e2e,'刚出炉的面包还在噼啪作响。'],
 ['hall','钟楼市政厅',-3,-12,8.5,5.6,6.4,0xf6dea1,0xa54631,'墙上那张老照片里，河上还只有一座木桥。'],
 ['post','青鸟邮局',10,-12,5.4,4.6,4,0xe39b79,0x465564,'分信架上有一格写着“等人来认领”。'],
 ['clinic','白桦诊所',22,-13,6.8,5,5.8,0xf7fafc,0xbfc4cb,'门口的药草正在晾干，薄荷味飘到了街对面。'],
 ['bee','蜂蜜小院',-29,0,4.5,4,3.3,0xe4ac57,0x94412d,'一排蜂箱朝着日出，屋里散着椴花蜜的甜味。'],
 ['flower','铃兰花铺',-19,0,5.5,4,3.5,0xf3d1c4,0x506e65,'花瓶底下压着一封没署名的信。'],
 ['cafe','桥头咖啡馆',-10,0,5.6,4.4,5.3,0xf6dcae,0xac4529,'吧台的收音机里放着老唱片。'],
 ['books','旧河图书馆',11,0,6.2,5,6.2,0xdfad83,0x476474,'借书卡的背面有人画了一只戴帽子的猫。'],
 ['shop','三桥杂货店',21,0,5.6,4.5,4,0xedd58b,0x9e4029,'玻璃糖罐一字排开。店里也收河鱼和新鲜果子。'],
 ['station','东门车站',30,-2,5.2,5,4.8,0xffebc0,0x4a736b,'黄铜铃响两声，小巴就要开了。'],
 ['beacon','白石灯塔',-24,22,3.5,3.5,7.8,0xf5e6cb,0xb2382a,'一行小字刻在旋梯上。“河里起雾，就替我点灯。”'],
 ['fish','鲈鱼食堂',-11,23,6,4.4,4.5,0xabc4c2,0x8d4532,'灶上炖着鱼汤，墙上记着本月钓到的最大一条鱼。'],
 ['bath','暖泉浴场',15,23,6.5,4.6,3.8,0xf1cea5,0x3f6069,'换衣篮里叠着晒得蓬松的白毛巾。'],
 ['boat','小舟船坞',25,22,5.5,4.6,3.4,0xb58154,0x69584a,'木材上画着弧线，正好够做一条小船。']
].map(([id,name,x,y,w,d,h,wall,roof,desc],i)=>{
  x=lot(x);y=id==='mill'?-24:lot(y)
  const scale=(id==='beacon'?7:Math.min(9,Math.max(7.5,Math.round((w+1.95)*2)*.5)))/13.5
  d=10.84*scale
  w=id==='inn'?terraceSize.width*(d/terraceSize.depth):13.5*scale
  return {id,name,x,y,w,d,scale,h,wall,roof,desc,i,type:'house',door:{x,y:y+d/2+1}}
})
for(const site of [...neighbourhoods,...diningRooms]){
  const {w,x,y}=site,scale=w/13.5,d=10.84*scale
  houses.push({h:4,...site,scale,d,i:houses.length,type:'house',door:{x,y:y+d/2+1}})
}
// Keep the farm's purchased floors independent from town buildings.
for(const b of houses)if(b.id!=='farmstead'&&Math.round(b.h/2.7)<2)b.h=5.4
// Keep the street address in survey coordinates until the approaches are joined.
const addresses=houses.map(b=>({x:b.x,y:b.y}))
for(const b of houses){
  if(b.menu)continue
  const lot=frontage[b.id]
  b.x=lot?.[0]??half(blockX(b.x))
  b.y=lot?.[1]??half(blockY(b.y))
  b.door={x:b.x,y:b.y+b.d/2+1}
}
// Entrances in older saves are in street coordinates. Inside a house the
// save already has the room id and local coordinates, which take priority.
export function oldFrontage(p,waterOnly=false){
  for(const b of houses){
    if(!frontage[b.id]||waterOnly&&!waterfront[b.id])continue
    const a=addresses[b.i],x=half(blockX(a.x)),y=half(blockY(a.y))
    if(Math.abs(p.x-x)<1.18&&Math.abs(p.y-y-b.d/2-1)<1.02)return b.door
  }
  return p
}
export const rooms=houses.map(b=>b.id==='farmstead'?farmPlan(b):floorPlan(b))
export function roomAt(p){
  return rooms.find(({house:b})=>!b.removed&&inside(b,p.x,p.y))
}
export function entrance(p){
  // Uncover the room just before the player steps over the sill.
  return roomAt(p)||rooms.find(({house:b})=>{
    if(b.removed||Math.abs(p.x-b.x)>9||Math.abs(p.y-b.y)>9)return false
    const q=localAt(b,p)
    return Math.abs(q.x*b.scale)<1.32&&Math.abs(q.y*b.scale-b.d/2)<.67
  })
}
export const byId=Object.fromEntries(houses.map(b=>[b.id,b]))
// The side streams meander past both quays and empty into the bay. The
// western half of the beach curves around the original skating ramp.
const beachWave=x=>.88*Math.sin((x-2)*.32)+.45*Math.sin((x-2)*.74)
export function shore(x){
  const t=clamp((Math.abs(x-14)-11)/13,0,1)
  return 46.8+.118*(x-13)*(1-t)+t*(5.4+1.5*Math.cos(.18*x))+beachWave(x)
}
const originalSand=(x,y)=>y>34.35&&(y>shore(x)-10.2+.74*Math.sin(x*.35)||
  ((x-15)/18.2)**2+((y-44.5)/11.6)**2<1+.054*Math.sin(y*1.4+x*.86))
// The eastern cove reaches up to the former shell shop. Keep the shore
// and the promenade north of the pennants at their surveyed positions.
const shellLot=addresses[byId.shellshop.i]
const eastBeach={x:half(blockX(shellLot.x)),y:half(blockY(shellLot.y))}
export const sand=(x,y)=>originalSand(x,y)||(
  y>34.35&&Math.abs(x-eastBeach.x)<12&&
  ((x-eastBeach.x)/11.4)**4+((y-eastBeach.y-6)/10.1)**2<1+.038*Math.sin(x*1.72+y*.74))
export const ocean=(x,y)=>y>43&&y>shore(x)
const oldRidge=x=>-66+1.35*Math.sin(x*.27)+1.03*Math.sin(x*.12)-.44*Math.cos(x*.54)
export function foothill(x){
  // Round off the two shoulders of the northern pasture below the ridgeline.
  const side=Math.max(-x-2,x-13),t=clamp((39-side)/18,0,1)
  return oldRidge(x)-29*clamp((72-Math.abs(x))/18,0,1)-27*t*t*(3-2*t)
}
export function riverside(x,y){
  const t=x<0?1:-1
  return 79+1.73*Math.sin(y*.21+t*1.35)+.68*Math.cos(y*.53-t*.34)
    -.018*Math.min(23,Math.max(0,-y-41))**2-Math.abs(x)
}
export function edge(x,y){
  return Math.min(riverside(x,y),y-foothill(x),y>42?shore(x)+6.8-y:80)
}
export const eastRadius=(x,y)=>Math.sqrt(((x-parkShift-53)/13.7)**2+((y+9)/16)**2)
export const eastPark=(x,y)=>x>39+parkShift&&y>=-25&&y<=7&&eastRadius(x,y)<1
export const koiPool=(x,y)=>Math.hypot((x-parkShift-60.3)/3.5,(y+12.5)/3.4)+.11*Math.cos((x-parkShift)*1.15+y*.4)-1
export function musicWalk(x,y){
  const r=eastRadius(x,y)
  if(r>1.14)return 5
  x-=parkShift
  const stage=Math.hypot((x-52)*.85,y+11)
  return Math.min(Math.abs(r-.866)*14-.88,stage-4.6,
    Math.max(Math.abs(x-52)-1.2,Math.abs(y+3)-9),
    Math.max(Math.abs(y+5)-1.1,Math.abs(x-54)-11),
    Math.max(Math.abs(x-46)-.91,Math.abs(y+9)-11.5),
    Math.max(Math.abs(y+12)-1.09,Math.abs(x-49)-8),
    Math.max(Math.abs(y+18)-1,Math.abs(x-53)-9),
    Math.max(Math.abs(x-52)-.88,Math.abs(y+17)-5.6))
}
// The western park wraps around the old bowls lawn. Water, deck and path
// masks are shared by the rasteriser, movement and the resident schedule.
export const parkRadius=(x,y)=>Math.hypot((x+parkShift+43.65)/7.93,(y+3.48)/13.5)
export const inPark=(x,y)=>parkRadius(x,y)<1
export const pond=(x,y)=>Math.hypot((x+parkShift+46.83)/2.62,(y+5.62)/4.09)+.056*Math.sin(y*1.67+(x+parkShift)*.44)-1
export const footbridge=(x,y)=>Math.abs(x+parkShift+46.8)<3.39&&Math.abs(y+5.55)<.87
export const deckHeight=x=>.13+.46*Math.max(0,1-((x+parkShift+46.8)/3.39)**2)
export function gardenWalk(x,y){
  const r=parkRadius(x,y)
  if(r>1.2)return 10
  x+=parkShift
  return Math.min(Math.abs(r-.832)*9-.69,
    Math.max(Math.abs(x+43.66)-1.02,Math.abs(y+5)-9),
    Math.max(Math.abs(y-3.42)-.96,Math.abs(x+40.3)-4.26),
    Math.max(Math.abs(y+5.55)-.82,Math.abs(x+46.9)-3.59))
}
export function rampHeight(x,y){
  const g=fields[4]
  if(Math.abs(x-g.x)>pipe.w/2||Math.abs(y-g.y)>pipe.d/2)return 0
  return pipe.z+rampRise(x-g.x)
}
export function ground(x,y){
  const gate=gateRoad(x,y)
  if(gate)return deckRise(gate,x)
  if(edge(x,y)<0)return -8
  if(x< -42-parkShift){
    if(footbridge(x,y))return deckHeight(x)
    if(pond(x,y)<.08)return -.09
  }
  if(x>56+parkShift&&x<65+parkShift&&y< -8&&y> -17&&koiPool(x,y)<.1)return -.12
  if(ocean(x,y))return -.13
  if(bank(x,y)>=0)return rampHeight(x,y)
  const i=bridges.findIndex(v=>Math.abs(v-x)<1.95)
  if(i<0)return -1.15
  return bridgeHeight(y,i)
}
export const plaza=(x,y)=>((x-.5)/12.2)**2+((y+4.38)/8.1)**2<1
export const roads=[
 [-36,5,-30,5,1.22],[-33,3,-33,5,1.1],[-37,-10,-32,-10,.92],[-33,-21,-33,-6,1],
 [-34,-17,-22,-17,1.05],[-26,-26,-26,-17,1.16],[-29,-21,-26,-21,1.1],
 [-26,-29,21,-29,1.18],[-15,-29,-15,-17,1],[-6,-30,-6,-28,.96],[10,-31,10,-28,1],[21,-29,21,-17,1],
 [-20,30,23,30,1.12],[-19,27,-19,30,.92],[-6,30,-6,33,.9],[13,30,13,33,1],[20,27,20,31,.97],
 [32,5,38,5,1],[38,-12,38,6,1],
 [-30,-7,31,-7,1.3],[-22,-19,21,-19,1.25],
 [-25,27,23,27,1.3],
 [-23,-14,-23,8,1],
 [16,-21,16,5,1.06],[26,-10,26,7,.9]
].map(([x1,y1,x2,y2,r])=>[lot(x1),lot(y1),lot(x2),lot(y2),Math.round(r*1.375*100)/100])
roads.push([-46,-15,-38,-15,1.08],[-44,-20,-44,-14,.92],[-44,-20,-37,-20,.9],
  [42,-12,46,-12,1.05],
  [18,34,28,34,1.18],[-26,34,-21,34,1.08],[-26,30,-26,34,1.1])
roads.push(...extensions)
for(let i=0;i<roads.length;i++)roads[i]=roadBounds(roads[i])
roads.push(...upperRoads,...avenues)
for(const b of houses){
  const {x,y:base}=addresses[b.i],y=base+b.d/2+1
  if(b.menu){
    roads.push([b.x,Math.min(b.door.y-1,b.lane),b.x,Math.max(b.door.y,b.lane),1.16])
    continue
  }
  if(frontage[b.id]){
    const lane=b.id==='school'?-36.5:b.id==='shellshop'?-21.5:waterfront[b.id]?34:b.id==='home'?32.5:base>=-3?quay.y:b.id==='ranger'?-50.5:b.id==='inn'?-24:-9
    roads.push([b.x,Math.min(b.door.y-1,lane),b.x,Math.max(b.door.y,lane),1.3])
    continue
  }
  if(b.style){
    const lane=base< -71?-70:base< -58?-57:base< -47?-46:base< -40?(x<0?-36:-39):base< -27?-25:base< -19?-21:base< -14?-12:base<0?-5:base<10?6:base<34?32:42
    roads.push(roadBounds([x,Math.min(y-1,lane),x,Math.max(y,lane),1.12]))
    continue
  }
  const lane=lot(base< -19?-19:base< -6?-7:base<10?5:27)
  roads.push(roadBounds([x,Math.min(y-1,lane),x,Math.max(y,lane),1.27]))
}
// The terrain asks for the nearest kerb at each pixel. Index the same
// expanded road rectangles used below in eight-metre squares.
const roadCells=new Map()
const cell=(x,y)=>Math.floor(x/8)+32*Math.floor(y/8)
for(const road of roads){
  const [x1,y1,x2,y2,r]=road
  for(let j=Math.floor((y1-r-1)/8);j<=Math.floor((y2+r+1)/8);j++){
    for(let i=Math.floor((x1-r-1)/8);i<=Math.floor((x2+r+1)/8);i++){
      const key=i+j*32
      if(!roadCells.has(key))roadCells.set(key,[])
      roadCells.get(key).push(road)
    }
  }
}
export function street(x,y,original=false) {
  if(!original&&gateRoad(x,y))return -1
  let m=x< -34?gardenWalk(x,y):x>38&&y> -26&&y<9?musicWalk(x,y):5
  if(y>=7&&y<=36)m=Math.min(m,riversideWalk(x,y))
  const nearby=roadCells.get(cell(x,y))
  if(!nearby)return m
  for(let i=0;i<nearby.length;i++){
    const [x1,y1,x2,y2,r]=nearby[i]
    if(original&&y1< -56)continue
    if(x<x1-r-1||x>x2+r+1||y<y1-r-1||y>y2+r+1)continue
    m=Math.min(m,Math.max(x1-x,x-x2,y1-y,y-y2)-r)
  }
  return m
}
const fixtures=[
 ['spring','许愿喷泉',0,-1,1.77],['board','广场告示栏',-4,-3,.7],['box','蓝色邮筒',9,-7.5,.43],
 ['bench','河畔长椅',-6,7,.65],['bench','杉树长椅',12,-18.6,.65],['bench','南岸长椅',8.8,18.7,.65],
 ['well','石井',-13,-14.7, .85],['hydrant','消防栓',18,3.92,.35],['bin','回收箱',25.5,3.7,.4],
 ['apple','苹果树',-26,4.1,.8],['apple','苹果树',-17,21,.8],['apple','苹果树',-12.8,-19.6,.8],
 ['pier','西岸钓台',-17,7.8,.46],['pier','柳荫钓台',13,7.9,.44],
 ['plot','河畔菜圃',9.5,23,.92],['plot','风车菜圃',-24,-17,.9],['plot','学校菜圃',-1,-23,.9],
 ['stall','果蔬摊',-4.7,1.6,.85],['stall','河鲜摊',5.2,1.1,.84],
 ['stop','北山站牌',1,-19,.4],['stop','南岸站牌',-4,26,.42],['stop','广场站牌',2.8,3,.4],
 ['bell','码头铜钟',24,7,.53],['cat','福宝',-5.64,2.51,.37,'银渐层'],
 ['rack','木材堆',-30,-5.5,.72],['wild','野花坡',22,-19,.66],['wild','河岸花丛',-11,7.6,.6],
 ['bench','灯塔长椅',-17.45,24,.61],['pump','手压水泵',9.8,25.5,.41],
 ['bin','回收箱',-12,3.95,.4],['box','河畔邮筒',.8,26.95,.43],
 ['herb','薄荷丛',-21.5,-12.6,.58],['herb','薄荷丛',28,-10,.58],
 ['board','河岸告示栏',17,18.6,.69],['ferry','南岸渡口',-7,17.7,.49],['ferry','北岸渡口',7,8.1,.49]
]
for(const [x,y] of [[-24.9,8],[-21.1,18],[-3,8],[1,8],[-3,18],[1,18],[18,8],[20.99,18.4],[-5.4,-4],[5,-3],[-15,6.9],[10,6.9],[-22,-6.6],[14,-7],[25.55,-4],[-10,26.8],[13,28.4],[-2,-18.5],[-27,6],[27,6.9],[-14,-15],[25,-17.4],[7,-16],[22,26],[-8.65,18.46]])fixtures.push(['lamp','铸铁路灯',x,y,.22])
fixtures.push(['beach','椰湾沙滩',18.8,35.7,.54],['shells','潮间带',15.8,40.2,.29],['castle','沙堡',6.2,39.2,.71],['parasol','条纹遮阳伞',21.2,39.2,.75])
export const seaside=fixtures.findIndex(a=>a[0]==='beach')
// Append to preserve every older object ID in saves.
export const parkIndex=fixtures.length
fixtures.push(['park','榉树公园',-38.75,5.43,.32],['duck','睡莲池',-44.06,-3.71,.35],
  ['picnic','草地野餐',-45,4.78,.96],['kite','风筝架',-41.95,5.66,.38],
  ['bench','池畔长椅',-46.95,.86,.62],['bench','花廊长椅',-42.45,-12.42,.6],
  ['lamp','花廊路灯',-44.75,-11,.18],['lamp','湖边路灯',-49.86,-4.25,.18],
  ['lamp','草坪路灯',-43.08,2.16,.18],['lamp','公园门灯',-37.68,4.08,.18],
  ['bench','东堤长椅',38.25,22.9,.65],['wild','山坡野花',-19.5,-35,.55])
const eastIndex=fixtures.length
fixtures.push(...additions,['cat','元宝',-5.5,-77.5,.45,'三花猫'])
// Keep public landings with their piers, lamps and activity markers.
const northQuay=new Set([3,12,13,22,26,35,36,38,39,42,46,47,55,121,122])
const southQuay=new Set([5,33,34,37,40,41,43,60,75,156,163])
export const objects=fixtures.map(([kind,name,x,y,r,breed],i)=>{
  const q=i>=parkIndex||kind==='spring'?{x,y}:districtPoint(x,y)
  const pt=verge(i,survey(q.x,q.y))
  if(northQuay.has(i))pt.y=Math.max(9.12,northBank(pt.x)-(kind==='lamp'||kind==='apple'?1.17:.79))
  if(southQuay.has(i))pt.y=southBank(pt.x)+(kind==='ferry'?.81:1.18)
  const obj={kind,name,...pt,r,id:'o'+i,i,type:'object',fruit:kind==='stall'&&name.includes('果')}
  if(kind==='cat')Object.assign(obj,{breed,calico:breed==='三花猫'})
  return obj
})
export const parkGate=objects[parkIndex],windPark=objects[eastIndex]
export const gatherings=events.map(event=>{
  const site=objects.find(o=>o.kind===event.kind)
  const move=p=>({x:site.x+(p.x-event.x),y:site.y+(p.y-event.y)})
  const door=move(event.door),seats=event.seats.map(move)
  return Object.assign(site,{event:{...event,x:site.x,y:site.y,door,seats},door})
})
export const koi=objects[eastIndex+1]
// The games occupy the park, rooftops and waterfront, not a separate menu map.
export const games=[
 ['balote','林荫地掷球',-40,-4, '向后拖动蓄力，松开滚球。让球停在小目标球旁，先拿 5 分。'],
 ['stari-most','老桥跳水',-1,13,'按住下蹲，松开起跳。空中再按住翻身，松开伸直，五跳比总分。'],
 ['laundry','屋顶收衣',5,-25,'把衣物拖进藤篮，风吹走的也能在半空接住。','inn'],
 ['tie-break','红土网球',11,-34,'点击或按空格回球。击球早晚决定方向，和对手打一次抢七。'],
 ['mini-ramp','半管滑板',-6,35,'限时 60 秒。下坡时按住加速，上坡时松开，腾空后按住抓板。'],
 ['frescobol','沙滩板球',12,36,'轻点回球，按住松开扣杀，双击挑高球。试着和搭档多打几轮。'],
 ['cricket','街巷板球',eastBeach.x,eastBeach.y,'用方向键瞄准空隙，按空格挥棒。五轮内追上对手，留意三次出局的限制。'],
 ['snowball-fight','雪地双打',snowfield.x,snowfield.y,'一局 60 秒，两人一队。用 WASD 移动，鼠标或空格蓄力投球。二号玩家用方向键和回车键。'],
 ['angle','河湾垂钓',-17,7.8,'浮漂沉下去再按一下。三条鱼就能装满鱼篓。'],
 ['orchard','果园接苹果',-26,4.1,'左右移动篮子，接住红苹果，避开青果。'],
 ['slalom','河道划艇',-7,17.7,'左右掌舵，穿过成对的红黄浮标。'],
 ['chime','码头听音',24,7,'看清铜钟亮起的次序，照着敲一遍。每轮多响一声。']
].map(([id,name,x,y,help,roof],i)=>{
  const surveyed=id==='cricket'||id==='snowball-fight'
  const pt=i===0||surveyed?{x,y}:i===1?{x:bridges[1],y:riverY}:roof?byId[roof]:i>=8||y>=32?districtPoint(x,y):{x:lot(x),y:lot(y)}
  const linked={angle:12,orchard:9,slalom:34,chime:22}[id]
  const spot=linked?objects[linked]:i===1||roof||surveyed?pt:survey(pt.x,pt.y)
  return {id,name,x:spot.x,y:spot.y,help,roof,i,type:'game',r:0,door:roof?byId[roof].door:null}
})
// Half extents, open approach and the street that leads to the playing surface.
const courts=[
 [3.6,6.2,0,4,'榉树公园'],[2.1,4.1,0,0,'三桥河'],
 // This is the planting exclusion on the ground. The hotel walls are
 // checked separately, and the playable roof is sized by terraceSize.
 [3.25,2.95,0,0,'山雀旅店 · 风铃晒台'],[7.5,4.5,-5,0,'北山俱乐部'],
 [5.75,3.3,0,0,'南堤滑板公园'],[6.8,4.3,-3.9,0,'椰湾沙滩'],
 [6.7,3.35,-4.3,0,'椰湾东滩'],[6.45,4.7,3.9,2.3,'杉林雪场']
]
// Each landing and tree owns one interaction, including the alternatives
// reached from its ordinary town menu. Keep the directory's default sites.
const siteRules={pier:'angle',apple:'orchard',ferry:'slalom',bell:'chime'}
export const playSites=new Map()
for(const o of objects){
  if(!Object.hasOwn(siteRules,o.kind))continue
  const g=games.find(g=>g.id===siteRules[o.kind])
  const site=g.x===o.x&&g.y===o.y?g:{...g,x:o.x,y:o.y}
  site.fixture=o
  playSites.set(o,site)
}
export const fields=games.slice(0,8)
export const playSpots=[...fields,...playSites.values()]
export const northFence={x:fields[3].x,y:fields[3].y-4.5,half:6.98}
for(const [i,g] of fields.entries()){
  const [rx,ry,dx,dy,district]=courts[i]
  Object.assign(g,{rx,ry,district})
  if(g.roof)g.z=byId[g.roof].h+5.7
  g.door??={x:g.x+dx,y:g.y+dy}
}
const onPlot=(plots,x,y,pad)=>plots.some(g=>Math.abs(g.x-x)<g.rx+pad&&Math.abs(g.y-y)<g.ry+pad)
export const onField=(x,y,pad=0)=>onPlot(fields,x,y,pad)
export const places=[...houses,...objects]
export const place=id=>byId[id]||objects.find(a=>a.id===id)
export function inside(a,x,y,pad=0){
  if(a.removed)return false
  return a.type==='house'? Math.abs(a.x-x)<(a.turn%2?a.d:a.w)/2+pad&&Math.abs(a.y-y)<(a.turn%2?a.w:a.d)/2+pad
    :(x-a.x)**2+(y-a.y)**2<(a.r+pad)**2
}
export function garden(x,y){
  x/=1.1;y=y<0?y/1.1:y
  return (x+58)**2/27+(y+33)**2/12<1 || (x-41)**2/32+(y+28)**2/8<1 || (x+39)**2/15+(y-26)**2/16<1 || (x+18.2)**2/45+(y+27.4)**2/16<1 || (x-31)**2/39+(y+18.4)**2/19<1
}
// Keep the crowns off the batter and the far wicket in the isometric view.
export const palms=[-63,-55,-45,-39,-31,-21,-16,31,36,48,53,58,64].map(x=>({
  x,y:shore(x)-(x===36?3.2:7.88)+Math.sin(x*1.4),r:.27
}))
export const trees=[]
// Keep the original planting survey independent of the new northern roads.
// Run the seeded survey against its original lots before clearing the
// new beach. Otherwise moving a single building reshuffles distant trees.
const oldPlaces=places.filter(p=>p.y>=-61).map(p=>{
  if(p===byId.shellshop)return {...p,...eastBeach}
  if(p===byId.school)return {...p,x:byId.fondue.x,y:byId.fondue.y}
  if(p===byId.fondue)return {...p,x:byId.school.x,y:byId.school.y}
  if(p===objects[11]){
    const q=districtPoint(fixtures[11][2],fixtures[11][3])
    return {...p,...survey(q.x,q.y)}
  }
  return p
})
const plantedFields=fields.map(g=>g.id==='cricket'?{...g,...survey(lot(-29),lot(-21))}:g)
const rng=random(807)
for(let i=0;i<9600;i++){
  const x=rng()*162-81,y=rng()*123-68
  const e=Math.min(edge(x,y),y-oldRidge(x)),a=bank(x,y)
  if(originalSand(x,y)||ocean(x,y)||eastPark(x,y)||onPlot(plantedFields,x,y,1.26)||Math.abs(x-railX)<1.73&&Math.abs(y)<14||parkRadius(x,y)<1.05)continue
  if(e<.38||a<.56||plaza(x,y)||street(x,y,true)<.75||garden(x,y))continue
  if(e>5.5&&a>2.2&&rng()<(y< -33?.41:Math.abs(x)>33||y>32?.64:.89))continue
  if(gatherings.some(o=>dist(o,{x,y})<4.1)||Math.abs(x-railX)<2&&Math.abs(y)<13)continue
  if(oldPlaces.some(b=>inside(b,x,y,1.23))||trees.some(t=>inside(t,x,y,1.25)))continue
  const k=rng(),h=(e<6?3.5:2.6)+rng()*2.9
  trees.push({x,y,r:.38,h,kind:y<-30||k<.2?'fir':k<.35?'cypress':k<.47?'amber':k<.54?'blossom':'oak'})
}

for(const [x,y,h,kind] of [[43,-8,5.3,'blossom'],[43,-13.6,4.6,'amber'],[47.5,-19.6,5.1,'blossom'],[51,-21.5,4.4,'fir'],[55,-22,5.3,'fir'],
  [56,-15.7,4.8,'blossom'],[62.1,-18.5,4.6,'amber'],[64.4,-13.9,5,'cypress'],[65,-7.7,4.5,'blossom'],[62.4,-2.4,3.6,'oak'],
  [56.5,-2.8,3.1,'blossom'],[53.8,3,3.35,'blossom'],[47,2.9,3.8,'oak'],[48.2,-3.1,3.2,'blossom'],[48,-14.9,4.4,'cypress'],
  [-49.36,1.7,5.5,'oak'],[-45.78,-11.4,4.88,'blossom'],[-43.12,-14.6,5.61,'oak'],
  [-49.62,-10.97,4.18,'cypress'],[-49.88,-8.41,5.14,'amber'],[-47.45,3.42,4.14,'blossom'],
  [-43.91,7.41,3.52,'oak'],[-41.17,7.1,3.45,'blossom'],[-37.41,2.15,3.51,'cypress'],
  [-41.65,-11.18,4.35,'blossom'],[-8.9,-4.08,3.85,'blossom'],[8.72,3.77,3.8,'blossom'],
  [-16,8.27,4.11,'blossom'],[16.88,8.52,4.06,'oak'],[-2,22.95,4.12,'blossom']]){
  trees.push({...survey(x,y),h,r:.36,kind})
}

// Geometry and walking use the same grid outdoors and in the cutaway rooms.
export function walkingGrid(limit,resolution,weight,privateAt){
  const origin=limit*resolution+1,W=2*origin+1,count=W*W,cost=new Float32Array(count)
  const dir=[1,-1,W,-W,W+1,W-1,1-W,-W-1]
  const nx=i=>(i%W-origin)/resolution,ny=i=>((i/W|0)-origin)/resolution
  const index=(x,y)=>(Math.round(y*resolution)+origin)*W+Math.round(x*resolution)+origin
  const point=i=>({x:nx(i),y:ny(i)})
  const restricted=new Uint8Array(count)
  function refresh(){
    for(let i=0;i<count;i++)if(Math.abs(nx(i))<limit&&Math.abs(ny(i))<limit){
      const x=nx(i),y=ny(i)
      cost[i]=weight(x,y)
      if(privateAt)restricted[i]=+privateAt(x,y)
    }
  }
  refresh()
  function canWalk(x,y){return Math.abs(x)<limit&&Math.abs(y)<limit&&!!cost[index(x,y)]}
  function closest({x,y},publicOnly=false){
    const i=index(clamp(x,-limit,limit),clamp(y,-limit,limit))
    if(cost[i]&&!(publicOnly&&restricted[i]))return point(i)
    let nearest=-1,best=Infinity
    const cx=i%W,cy=i/W|0
    for(let r=1;r<W;r++){
      const top=Math.max(1,cy-r),bottom=Math.min(W-2,cy+r)
      for(let row=top;row<=bottom;row++){
        const step=Math.abs(row-cy)===r?1:2*r
        for(let col=cx-r;col<=cx+r;col+=step){
          if(col<1||col>=W-1)continue
          const j=row*W+col
          if(!cost[j]||publicOnly&&restricted[j])continue
          const d=(nx(j)-x)**2+(ny(j)-y)**2
          if(d<best||d===best&&j<nearest){nearest=j;best=d}
        }
      }
      if(best<((r+.5)/resolution)**2)break
    }
    return point(nearest)
  }
  const prev=new Int32Array(count),price=new Float32Array(count),visited=new Uint8Array(count)
  // Reuse the indexed heap for every resident in a shift change. Each cell
  // has one entry, so a cheaper path only needs to move up the heap.
  const scores=new Float64Array(count),heap=new Int32Array(count),position=new Int32Array(count)
  let size=0
  const put=(i,v)=>{heap[i]=v;position[v]=i}
  function raise(i,v){
    while(i>0){
      const parent=(i-1)>>1
      if(scores[v]>=scores[heap[parent]])break
      put(i,heap[parent]);i=parent
    }
    put(i,v)
  }
  function pop(){
    const best=heap[0],tail=heap[--size]
    let i=0
    while(2*i+1<size){
      let child=2*i+1
      if(child+1<size&&scores[heap[child+1]]<scores[heap[child]])child++
      if(scores[tail]<=scores[heap[child]])break
      put(i,heap[child]);i=child
    }
    if(size)put(i,tail)
    return best
  }
  function route(a,b,publicOnly=false) {
    const to=closest(b.door||b,publicOnly),end=index(to.x,to.y),start=index(a.x,a.y)
    if(!cost[start]||start===end)return []
    size=1;put(0,start)
    price.fill(Infinity);visited.fill(0);price[start]=0
    scores[start]=0
    while(size){
      const here=pop()
      if(here===end){
        const path=[]
        for(let j=end;j!==start;j=prev[j])path.push(point(j))
        return path.reverse()
      }
      visited[here]=1
      // A dismissed guest may walk out, but cannot re-enter or cut across
      // a private corner diagonally. Public routes share the same grid.
      const outside=publicOnly&&!restricted[here]
      for(const offset of dir){
        const j=here+offset,diag=Math.abs(offset)>W/2&&offset%W!==0
        if(visited[j]||!cost[j]||outside&&restricted[j])continue
        if(diag){
          const step=offset<0?-W:W,a=here+step,b=j-step
          if(!cost[a]||!cost[b]||outside&&(restricted[a]||restricted[b]))continue
        }
        const v=price[here]+(diag?1.41421356:1)*cost[j]
        if(v>=price[j])continue
        const slot=price[j]===Infinity?size++:position[j]
        price[j]=v;prev[j]=here
        const dx=Math.abs(j%W-end%W),dy=Math.abs((j/W|0)-(end/W|0))
        scores[j]=price[j]+Math.max(dx,dy)+.41421356*Math.min(dx,dy)
        raise(slot,j)
      }
    }
    return []
  }
  return {canWalk,closest,route,refresh}
}
const beachObstacles=[
  [6.55,32.61,.28],[17.45,32.61,.28],[12.6,32.67,.23],[22.5,34.2,.28],[2.4,36.6,.28],
  [4.3,34.2,1.04],[18.65,39.5,.52],[23.6,39,.61],[8.1,40,.61]
].map(([x,y,r])=>({...districtPoint(x,y),r}))
// Index static footprints once. Doubling the number of destinations should
// not triple the cost of testing every half-metre cell on a phone.
// Shelter belts, orchard borders and shaded clearings on the new hillside.
for(let i=trees.length-1;i>=0;i--){
  const t=trees[i]
  if(t.y< -61||t.y<-49&&(street(t.x,t.y)<.6||objects.some(o=>o.y<-61&&dist(o,t)<1.45)))trees.splice(i,1)
}
for(const [x,y,h,kind] of [
  [-14.65,-74.5,5.3,'fir'],[-13.82,-67.2,3.4,'blossom'],[-2.84,-72,3.25,'cypress'],
  [1.32,-88.95,3.1,'cypress'],[9.35,-89.25,4.37,'fir'],[14.38,-81.41,3.7,'blossom'],
  [14.2,-66.67,3.75,'fir'],[7.73,-68.3,3.13,'blossom'],[.17,-66.5,3.65,'oak'],
  [-15.25,-79.5,3.1,'cypress'],[-15.3,-84.3,3.32,'blossom'],[-5.2,-89.86,3.54,'fir'],
  [20.3,-73.5,4.4,'fir'],[28,-75,3.52,'blossom'],[46.2,-74.4,4.7,'cypress'],
  [53,-78.8,3.35,'blossom'],[-20.4,-73.8,5.4,'fir'],[-30.6,-74.3,4.56,'fir'],[-41.5,-65.9,3.65,'amber']
])trees.push({x,y,h,r:.35,kind})
const ridgeRandom=random(537)
for(let i=0;i<1450;i++){
  const x=ridgeRandom()*128-64,y=-61-ridgeRandom()*33
  if(edge(x,y)<.5||street(x,y)<1||places.some(b=>inside(b,x,y,1.6)))continue
  if(y>(Math.abs(x)<18?-92:-88)&&Math.abs(x)<57&&!(x<-34&&x>-45&&y<-68||x<-19&&y<-79||Math.abs(x)>16&&y>-64))continue
  if(sites.some(o=>dist(o,{x,y})<3.2)||trees.some(o=>dist(o,{x,y})<1.95))continue
  trees.push({x,y,r:.38,h:3.2+ridgeRandom()*2.75,kind:x< -20||y< -81?'fir':['blossom','oak','amber'][i%3]})
}
// Keep tree trunks and crowns off the new gate, crop beds and stands.
for(let i=trees.length-1;i>=0;i--){
  const t=trees[i]
  const pasture=t.y< -89.5&&t.x>farmBounds.west-2&&t.x<farmBounds.ridgeEast+2
  if(pasture||t.y< -89&&onField(t.x,t.y,2.2)||market.some(s=>dist(t,s)<3.35))trees.splice(i,1)
}
for(const [x,y,h,kind='fir'] of [
  [-14,-112,4.9],[-11,-114,5.3],[-6.8,-113.9,4.7],[-1,-114,4.4],[3.1,-113.5,5.3],[13.4,-114,5.6],
  [-14.6,-104,3.7,'blossom'],[-14.6,-100.4,3.8,'cypress'],[1.39,-105.47,3.5,'cypress'],
  [13.74,-107.9,3.6,'blossom'],[14.1,-94.6,4.5],[5,-91.2,3.5,'blossom'],
  [-19.8,-102.42,5.1],[-24.2,-102.5,4.5],[-31.9,-94.4,4.97],
  [-18.6,-90.1,3.95],[-26.2,-90.35,3.34],[-15.97,-97.8,3.8]
])trees.push({x,y,h,r:.36,kind})
const belt=random(973)
for(let i=0;i<510;i++){
  const x=belt()*65-34,y=-94-belt()*30
  if(edge(x,y)<.71||x>farmBounds.west-1.7&&x<farmBounds.ridgeEast+1.7&&y>farmBounds.north-1.3||onField(x,y,2.7)||
     street(x,y)<.94||trees.some(t=>dist(t,{x,y})<2.12))continue
  trees.push({x,y,r:.38,h:3.2+belt()*2.75,kind:'fir'})
}
// Hand-planted trees share the same setback as the procedural tree belt.
for(let i=trees.length-1;i>=0;i--){
  const t=trees[i]
  // The camera sees over the south bank. Leave the nearer row farther back
  // so a crown cannot cover either lantern or a traveller at the threshold.
  if(sand(t.x,t.y)||onAvenue(t.x,t.y,.66)||Math.abs(t.x)>67&&Math.abs(t.y-quay.y-1.1)<bridgeHalf+2.5||
     standards.some(p=>dist(t,p)<1.38)||houses.some(b=>frontage[b.id]&&inside(b,t.x,t.y,.55)))trees.splice(i,1)
}
// At 30 degrees a metre of height projects 1.225 m back along both map
// axes. Trim only the near-side crowns whose tips cross a playing surface.
for(const t of trees)for(const g of fields){
  if(g.roof)continue
  const x=t.x-g.x,y=t.y-g.y,d=Math.max(x-g.rx,y-g.ry)
  if(d>0&&x-d>=-g.rx&&y-d>=-g.ry)t.h=Math.min(t.h,Math.max(1.2,d*.66))
}
registerStreet(objects.filter(o=>o.kind!=='cat'),[...standards,...curbLights,...farmGate,...pathLights],trees,palms,sites,houses,rooms)
registerRooms(rooms)
for(const room of rooms)room.setResidence?.(residents.some(p=>p.home===room.house.id))
let railIndex=0
for(const [x,y,n,along] of rails){
  sceneryPiece('木栅栏',x+(along?0:(n-1)*.28),y+(along?(n-1)*.28:0),along?.16:n*.56,along?n*.56:.16,posts.slice(railIndex,railIndex+n))
  railIndex+=n
}
function syncActivities(){
  for(const [o,g] of playSites)Object.assign(g,{x:o.x,y:o.y,removed:o.removed})
  const roof=fields[2],hotel=byId[roof.roof]
  Object.assign(roof,{x:hotel.x,y:hotel.y,removed:hotel.removed})
}
syncActivities()
function roomSpace(room,level,u,v){
  const f=room.floors[level]
  if(f.suites){
    if(!suiteSpace(u,v,true))return 0
  }else{
    if(v>4.76)return !level&&Math.abs(u)<1.29?1:0
    if(Math.abs(u)>6.14||v< -4.08)return 0
  }
  const {x,y}=room.world({x:u,y:v})
  for(const o of f.parts.values())if(blocks(o,x,y,.28*room.house.scale))return 0
  return 1
}
// The owned floor is separate from the test editor's layout overrides.
export function syncFarmhouse(house){
  const b=byId.farmstead,room=rooms[b.i]
  Object.assign(room,farmPlan(b,house))
  const {fixed}=descriptor(b)
  fixed.clear()
  for(const p of [room.entry,...room.landings,...room.seats,...room.floors.flatMap(f=>f.fixtures.flatMap(o=>[o,o.door,o.landing]))]){
    if(p&&p!==b.door)fixed.set(p,room.local(p))
  }
  for(const f of room.floors)if(f.level)f.grid=walkingGrid(7,5,f.clear)
  refreshGrid()
  return room
}
function refreshFloor(room,floor){
  if(floor.farm)return
  floor.edited=floorChanged(floor)
  floor.grid=floor.level&&floor.edited?walkingGrid(7,5,(x,y)=>roomSpace(room,floor.level,x,y)):null
}
for(const r of rooms)for(const f of r.floors)if(f.edited)refreshFloor(r,f)
const solids=new Map()
function buildSolids(){
  solids.clear()
  for(const b of [...objects,...sites.filter(o=>o.r),...posts,...standards,...gatePillars,...curbLights,...farmGate,...pathLights,...trees,...beachObstacles,...palms]){
    if(b.removed||b.kind==='cat')continue
    const base=descriptor(b)
    const box=base&&b.type==='object'&&(b.turn||base.x!==b.x||base.y!==b.y)
    const pad=b.h ? .1 : (b.type==='object'||b.type==='acre') ? .3 : .23
    const r=b.yardBox?Math.max(b.yardBox.w,b.yardBox.d)/2+pad:box?Math.max(base.w,base.d)/2+pad:b.r+pad
    for(let i=Math.floor((b.x-r)/8);i<=Math.floor((b.x+r)/8);i++)
      for(let j=Math.floor((b.y-r)/8);j<=Math.floor((b.y+r)/8);j++){
        const key=i+j*32
        if(!solids.has(key))solids.set(key,[])
        solids.get(key).push(b.yardBox?{yard:b}:box?{box:b}:{x:b.x,y:b.y,rr:r*r})
      }
  }
}
buildSolids()
export function refreshYard(){buildSolids();refreshGrid()}
export function layoutChanged(affected){
  let street=false,groundFloor=false
  const floors=new Set()
  for(const o of affected){
    const {room,level}=descriptor(o)
    if(room){
      floors.add(room.floors[level])
      if(!level)groundFloor=true
    }else{
      street=true
      if(o.type==='house')for(const f of rooms[o.i].floors)floors.add(f)
    }
  }
  for(const f of floors){
    f.art=null
    refreshFloor(rooms[f.fixtures[0].house.i],f)
  }
  if(street){buildSolids();syncActivities()}
  if(street||groundFloor)refreshGrid()
  return street
}
export const {canWalk,closest,route,refresh:refreshGrid}=walkingGrid(128,2,(x,y)=>{
  if(gateRoad(x,y))return Math.abs(y-quay.y)<=bridgeHalf-.45?1:0
  if(edge(x,y)<1.25||ground(x,y)<0)return 0
  if(Math.abs(y-northFence.y)<.3&&Math.abs(x-northFence.x)<northFence.half+.22)return 0
  if(bank(x,y)<.32&&bridges.every(b=>Math.abs(b-x)>1.5))return 0
  for(const room of rooms)if(inside(room.house,x,y,.2)){
    if(!room.floors[0].edited)return room.passable(x,y)?1:0
    const p=room.local({x,y})
    return roomSpace(room,0,p.x,p.y)
  }
  const obstacles=solids.get(cell(x,y))
  if(obstacles)for(const o of obstacles)if(o.yard?Math.abs(x-o.yard.x)<o.yard.yardBox.w/2+.24&&Math.abs(y-o.yard.y)<o.yard.yardBox.d/2+.24:o.box?blocks(o.box,x,y,.27):(x-o.x)**2+(y-o.y)**2<o.rr)return 0
  if(onAvenue(x,y))return 1
  return street(x,y)<.1||plaza(x,y)||bank(x,y)<.25?1.09:1.38
},inFarm)

// Upper hotel floors use a finer indoor grid, independent of the lobby.
const inn=rooms[byId.inn.i]
const corridor=walkingGrid(7,5,suiteSpace)
inn.terrace.grid=walkingGrid(10,5,inn.terrace.clear)
export const hotelDeck=(point,level)=>level>0&&inside(inn.house,point.x,point.y)
function floorGrid(p,level){
  if(!level)return
  const room=roomAt(p)
  if(room===inn&&level===inn.terrace.level)return {room,grid:inn.terrace.grid}
  const grid=room?.floors[level]?.grid??(room===inn?corridor:null)
  if(grid)return {room,grid}
}
export function canStand(point,level){
  const f=floorGrid(point,level)
  if(!f)return canWalk(point.x,point.y)
  const {x,y}=f.room.local(point)
  return f.grid.canWalk(x,y)
}
export function floorPoint(point,level,publicOnly=false){
  const f=floorGrid(point,level)
  return f?f.room.world(f.grid.closest(f.room.local(point))):closest(point,publicOnly)
}
export function floorPath(from,to,level,publicOnly=false){
  const f=floorGrid(from,level)
  if(!f)return route(from,to,publicOnly)
  return f.grid.route(f.room.local(from),f.room.local(to.door||to)).map(f.room.world)
}
