import {site} from './highland.js'
import {survey} from './survey.js'
import {closest,route} from './world.js'
import {look} from './wardrobe.js'
import {residents,dayVisitors,anecdotes} from '../../shared/town-residents.mjs'
import {farmDay,dateOf} from './farm.js'

// These are day visitors, outside the permanent roster and its photo slots.
// Each loop has multiple stops on actual streets, shared with the player.
const rounds=[
  [[28,-68],'seedbar','trade',[39,-68],[39,-59],'bistro','parade',[28,-61]],
  [[21,-70],[28,-72],[34,-70],[42,-70],[40,-63],[34,-63],[33,-68]],
  [[-45,-70],[-36,-70],[-32,-63],[-30,-57],[-23,-58],[-17,-70],[-30,-70]],
  [[-15,-56],[-8,-55.5],[-1,-56],[11,-55.5],[17,-57],[25,-56]],
  [[-7,-5],[4,-5],[7,1],[1,5],[-7,4],[-10,-4]],
  [[-20,32],[-13,35],[-5,34],[4,35],[14,34],[22,32]],
  [[39,-5],[46,-5],[52,-6],[51,5],[41,5],[35,3]]
].map(loop=>loop.map(stop=>{
  const p=typeof stop==='string'?site[stop].door:survey(...stop)
  return [p.x,p.y]
}))
const colors=[0x309789,0xc65539,0xe5a328,0x47718d,0xe8806b,0x876498,0x80a850,0x614764]
// Their routes and photo indices stay independent of the resident cast.
const lodgings=['inn','lodge','almanac','bee','bath','station','flower','books','boat','beacon','shop','fish']
const lanes=['风谷集','种子摊','矿场','山道','钟楼广场','椰湾沙滩','东街']
export function visitors(s){
  return dayVisitors.map(({name,id,job,lane},i)=>{
    const base=look(residents[(i*7+4)%24]),r=rounds[lane],index=(i*3+farmDay(s))%r.length
    const [x,y]=r[index],q=closest({x:x+(i%3-1)*.6,y:y+(i%4-2)*.5},true)
    return {name,id,job,type:'visitor',line:anecdotes[lane][1],want:anecdotes[lane][2],i:i+28,style:{...base,trim:colors[(i+2)%8],hatColor:colors[(i+5)%8]},color:colors[i%8],
      ...q,lane,index,level:0,yaw:i,step:0,rise:0,path:[],wait:i%5*.7,walking:false,
      home:lodgings[i%lodgings.length],trail:{...q,name:lanes[lane]}}
  })
}
export function wander(life,dt,walk){
  const {s}=life,festival=dateOf(farmDay(s)).date===10
  for(const p of life.visitors){
    if(p===life.speaker||p===life.company?.person||p.chatter||p.activity!=='tour'||!p.book.done.tour)continue
    if(life.target===p){p.walking=false;continue}
    if(p.path.length){walk(p,dt*(1.36+p.i%5*.17));continue}
    p.walking=false;p.wait-=dt
    if(p.wait>0)continue
    const trip=rounds[festival&&p.lane>1&&p.i%2===0?1:p.lane]
    p.index=(p.index+(p.i%3===0?-1:1)+trip.length)%trip.length
    const [x,y]=trip[p.index]
    p.path=route(p,{x:x+(p.i%4-1.5)*.57,y:y+((p.i+p.index)%3-1)*.61},true)
    p.wait=1.5+(p.i+p.index)%5
  }
}
