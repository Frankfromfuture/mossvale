import {hill,quay} from './avenues.js'

// Survey in metres. Each row gives the north and south bank separately.
// Bridge sites are also control points, with a short straight seat on each bank.
const survey=[
  [-98,11,20],[-78,10.1,19.4],[-72,13.4,23.4],[-66,14.6,22.9],[-62,13.7,21.5],
  [-57.5,13.1,20.3],[-51,9.9,18.4],[-47,10.6,19.1],[-43,14.9,24.3],
  [-40,17.6,27.5],[-36,16.1,25.1],[-31,11.9,20.4],[-25.5,10.1,17.6],
  [-19,11.4,18.7],[-14,12.5,22.4],[-8,10.6,21.5],[hill.x,10.5,19.5],
  [5,9.9,17.2],[9,12,20.7],[13,16.7,24.5],[17,15.8,23.9],
  [21,13.2,21.9],[25.5,12.3,20.9],[32,9.8,17.1],[36,11.5,20.6],
  [40,17.6,27.1],[43,18.2,27.7],[48,13.8,23.4],[51,11,19.4],
  [55.5,10,17.2],[62,12.3,22.8],[69,16.9,24.9],[73,14,21.2],[80,10,19],[98,11,20]
]
// Preserve the old bridge's index for the diving game.
export const bridges=[-25.5,hill.x,25.5,-57.5,55.5]
export const crossings=bridges.map(x=>{
  const [,north,south]=survey.find(p=>p[0]===x)
  return {x,north,south,mid:(north+south)/2,radius:(south-north)/2}
})
export function bridgeHeight(y,i){
  const {mid,radius}=crossings[i]
  return Math.max(0,1-((y-mid)/radius)**2)*(i===1?2.22:.48)
}
const ease=t=>t*t*(3-2*t)
function ripple(x,seed){
  const n=Math.floor(x),t=ease(x-n)
  const value=i=>Math.sin(i*174.37+seed)*Math.cos(i*54.39-seed)
  return value(n)*(1-t)+value(n+1)*t
}
// Bake the two profiles once. Sprites, shore pixels, water and pathfinding all
// sample the same section, even where one edge cuts sharply into a cove.
const scale=48,origin=96*scale
function profile(k){
  let j=0
  return Float64Array.from({length:2*origin+1},(_,i)=>{
    const x=(i-origin)/scale
    while(survey[j+1][0]<x)j++
    const a=survey[j],b=survey[j+1],before=survey[j-1]||a,after=survey[j+2]||b
    const span=b[0]-a[0],t=(x-a[0])/span
    const u=span*(b[k]-before[k])/(b[0]-before[0]),v=span*(after[k]-a[k])/(after[0]-a[0])
    let y=a[k]+(b[k]-a[k])*ease(t)+t*(1-t)*(u*(1-t)-v*t)
    y+=.61*ripple(x*.42,k*7)+.22*ripple(x*1.35,k*41)+.075*ripple(x*3.9,k*12)
    for(const c of crossings){
      const d=Math.abs(x-c.x)
      if(d<4.2){
        const seat=k===1?c.north:c.south
        y=seat+(y-seat)*ease(Math.max(0,(d-2)/2.2))
      }
    }
    return k===1?Math.max(9.72,y):y
  })
}
const north=profile(1),south=profile(2)
const section=x=>Math.max(0,Math.min(2*origin,origin+Math.round(x*scale)))
export const northBank=x=>north[section(x)]
export const southBank=x=>south[section(x)]
export function stream(x){
  const i=section(x)
  return (north[i]+south[i])*.5
}
export function halfWidth(x){
  const i=section(x)
  return (south[i]-north[i])*.5
}
export function bank(x,y){
  const i=section(x)
  return Math.max(north[i]-y,y-south[i])
}

// Average out small rock outcrops along the paths, leaving space for reeds.
// The south exits bend into the gaps between buildings on the way to the beach.
const exits=[-24,hill.x,25,-58.5,56.5]
const paths=Array.from({length:2*origin+1},(_,i)=>{
  const x=(i-origin)/scale
  const smooth=f=>(f(x-1.6)+2*f(x)+f(x+1.6))*.25
  return {upper:smooth(northBank)-2.05,lower:smooth(southBank)+1.95,
    slope:Math.hypot(1,(southBank(x+1.1)-southBank(x-1.1))/2.2)}
})
export function riversideWalk(x,y){
  if(y<7||y>36||Math.abs(x)>73)return 5
  const {upper,lower,slope}=paths[section(x)]
  let m=Math.min(Math.abs(y-lower)/slope-1.01,Math.abs(y-upper)-.86)
  for(let i=0;i<crossings.length;i++){
    const b=crossings[i],dx=x-b.x
    if(Math.abs(dx)>6)continue
    const above=y<b.mid,d=above?b.north-y:y-b.south
    if(d<0)continue
    // Round paved aprons join the continuous waterfront path tangentially.
    const reach=i===1?3.28:2.58
    m=Math.min(m,Math.hypot(dx,(d-1.46)*1.13)-reach)
    const t=ease(Math.min(1,d/(above?b.north-quay.y:9)))
    const offset=above?0:(exits[i]-b.x)*t
    m=Math.min(m,Math.max(Math.abs(dx-offset)-(1.22+.73*(1-t)),y-34))
  }
  return m
}
