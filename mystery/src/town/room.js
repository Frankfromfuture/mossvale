import {placedArt,turnArt} from './placement.js'
import {placeLights} from './room-light.js'
import {venueShell} from './venue-decor.js'
import {finishVenue} from './venue-light.js'
import {cottageWalls,ornaments,fabric} from './cottage.js'
import {Art,brass,cream,deep,timber,stone,tint,mix} from './raster.js'
import {interiorShell,lightRoom} from './joinery.js'
import {furnish} from './furniture.js'

function staircase(a,room,level){
  const {scheme,hand}=room.floors[level].decor
  const clinic=room.house.id==='clinic',post=clinic?scheme.trim:timber
  const paired=level>0&&(level<room.floors.length-1||room.terrace)
  for(const spot of room.floors[level].fixtures){
    if(!spot.steps)continue
    a.id=301+spot.i
    const x=room.local(spot).x,w=(paired||room.floors[level].farm&&room.floors.length>2)?.97:1.97,up=spot.steps>0
    const rail=x+hand*w*.48
    const height=spot.landing.level===room.terrace?.level?room.terrace.z-level*room.pitch:room.pitch
    const rise=up?height/room.house.scale:0
    a.box(x,0,.04,w+.14,4.36,.08,deep)
    for(let j=0;j<10;j++){
      const y=1.925-.428*j,h=rise*(j+1)/10
      if(up)a.box(x,y,.1,w,.429,h,scheme.wood)
      const edge=up?mix(scheme.floor,cream,.25):tint(scheme.floor,.31+j*.067)
      a.box(x,y,h+.127,w+.04,.389,.074,edge)
      a.box(x,y+.192,h+.142,w+.06,.044,.045,tint(edge,.76))
      a.box(x,y,h+.204,w*.55,.36,.016,tint(scheme.cloth,up?1:.31+j*.067))
      if(j%3===0)a.box(rail,y,h+.16,.098,.1,.73,post)
    }
    a.line([rail,1.96,.9+.1*rise],[rail,-1.98,rise+.9],timber,3)
    a.line([rail,1.96,1+.1*rise],[rail,-1.98,rise+1],0xd79b53,1)
    a.round(rail,1.96,1+.1*rise,.14,.15,clinic?scheme.wood:brass,8)
  }
}

export function makeRoom(room,level=0){
  const {decor}=room.floors[level]
  const home=!level&&room.house.id==='home'?(room.cottage??{shelf:[],table:0,wall:2,rug:0,curtains:1,bedding:1}):null
  const a=new Art(380,248,147,room.house.i+1041+level*83)
  a.captureFloor()
  const shell=turnArt(a,room.house),layer=placedArt(shell,room.floors[level].parts,room)
  const bar=!level&&room.house.id==='bluehour',clinic=!level&&!room.occupied&&room.house.id==='clinic'
  if(clinic||bar)venueShell(shell,decor.scheme,bar)
  else interiorShell(shell,decor,home&&{rug:fabric[home.rug],wall:fabric[home.wall]},!!room.floors[level].suites||room.floors[level].farm)
  if(home)cottageWalls(layer,home)
  furnish(layer,room,level,level&&room.cottage?fabric[room.cottage.bedding]:null)
  if(home)ornaments(layer,home)
  if(room.floors.length>1)staircase(shell,room,level)
  a.id=0
  const {wood,trim}=decor.scheme
  if(level){
    shell.box(0,5.24,.02,13.45,.25,.34,wood)
    for(const i of [-6,-3,0,3,6])shell.box(i,5.26,.3,.21,.22,.71,wood)
    shell.box(0,5.24,.99,13.45,.16,.12,trim)
  }else{
    for(const i of [-1,1]){
      shell.box(i*4.12,5.27,0,5.16,.27,.36,wood)
      shell.box(i*1.53,5.22,0,.22,.28,1.31,trim)
    }
    a.id=304
    shell.box(0,5.05,.02,2.77,1.05,.11,bar?0xa12556:clinic?0xc5d6e0:0xd4bd8e)
    shell.box(0,5.72,-.32,2.98,.47,.27,stone)
  }
  a.id=0
  // A hanging shade is above its bulb. Do not turn it into a solid
  // floor-to-ceiling column in the furniture height field.
  a.retainFloor()
  placeLights(layer,room,level,home)
  return bar||clinic?finishVenue(a,bar):lightRoom(a,decor)
}
