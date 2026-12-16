// Surveyed in metres, after the old town's land conversion. The bridge and
// south gate stay fixed, so a single axis joins both halves of North Slope Rd.
export const quay={west:-72,east:72,y:5.5,half:3.2}
export const hill={north:-64.5,south:33.5,x:-1,half:2.5}
export const fountain={x:4.8,y:-4}
export const avenues=[
  [quay.west,quay.y,quay.east,quay.y,quay.half],
  [hill.x,hill.north,hill.x,hill.south,hill.half]
]
export function onAvenue(x,y,margin=0){
  return Math.abs(y-quay.y)<=quay.half+margin&&x>=quay.west-margin&&x<=quay.east+margin||
    Math.abs(x-hill.x)<=hill.half+margin&&y>=hill.north-margin&&y<=hill.south+margin
}
export const junctions=[
  ['滨河大道西口','西门 · 进出小镇',quay.west,quay.y],
  ['滨河大道东口','东门 · 进出小镇',quay.east,quay.y],
  ['农庄南门','北坡路北端 · 露珠农庄',hill.x,hill.north],
  ['南岸街口','北坡路南端 · 通往海滩',hill.x,hill.south],
  ['钟楼广场路口','滨河大道与北坡路',hill.x,quay.y]
].map(([name,street,x,y],i)=>({type:'junction',kind:'walk',id:'junction'+i,name,street,x,y}))

// The original junction is the town threshold. A traveller can use the
// ordinary walking grid between outside, the gate and any street address.
export const gateTag=500
export const townGates=junctions.slice(0,2).map((point,i)=>{
  const side=i?1:-1,start=i?76:80,end=i?92:97
  return Object.assign(point,{kind:'gate',side,start,end,tag:gateTag+i,
    outside:{x:side*(end+2),y:point.y},
    pillars:[-1,1].map(d=>({kind:'lamp',id:point.id+'-'+d,x:point.x,y:point.y+d*2.72,r:.63}))})
})
export const gatePillars=townGates.flatMap(g=>g.pillars)
export const bridgeHalf=2.06
export function gateRoad(x,y){
  if(Math.abs(y-quay.y)>bridgeHalf||x>quay.west&&x<quay.east)return null
  const gate=townGates[x<0?0:1]
  return Math.abs(x)<=Math.abs(gate.outside.x)?gate:null
}
export function deckRise(gate,x){
  const t=(Math.abs(x)-gate.start)/(gate.end-gate.start)
  return t<=0||t>=1?0:.78*Math.sin(t*Math.PI)**2
}
// Continue the paving as a gravel lane beyond the playable landing.
export function laneOffset(x,y){
  const g=townGates[x<0?0:1],d=Math.abs(x)-g.end
  if(d<0)return Infinity
  const bend=Math.max(0,d-2)
  return Math.abs(y-g.y+g.side*(bend*.23-1.4*Math.sin(bend*.16)))
}

// Keep doorway identities and room sizes while making room for the new river bends.
export const waterfront={
  nets:[-67,30],sails:[-50.5,29],beacon:[-31,29.5],fish:[-14.5,29],
  bath:[19.5,31],boat:[32,27.5],lens:[50.5,31.5],ice:[62,30.5]
}
export const frontage={
  ...waterfront,home:[6,27],chimes:[-64.5,-2],bee:[-36.5,-2],flower:[-25.5,-2],cafe:[-15,-2.5],
  books:[18.5,-2.5],shop:[28,-2],station:[38,-2.5],
  school:[-9.5,-42],bread:[-22,-14.5],hall:[-10,-17.5],post:[13.5,-18.5],inn:[9,-31.5],
  ranger:[6.5,-55],shellshop:[-36.5,-26.5]
}
// Keep the original object numbers for picked fruit, errands and light switches.
const verges={
  0:[fountain.x,fountain.y],1:[-6.9,-4.9],2:[12,-10.7],3:[-10,9.6],
  6:[-16.4,-20.5],7:[23.8,1.5],8:[33.6,1.5],9:[-31,.15],11:[-16,-28.25],
  12:[-21.3,9.55],13:[16.3,9.55],16:[-5.3,-25.35],17:[-6.3,.18],18:[9.5,-.4],
  19:[2.9,-23.8],21:[2.9,.95],22:[30.1,9.6],23:[-8.4,.92],26:[-13.8,9.7],
  29:[-19.8,1.6],30:[2.42,32.6],35:[8.8,9.58],
  38:[-4.15,9.24],39:[2.15,9.24],40:[-4.15,20.6],41:[2.15,20.6],
  44:[-4.3,-5.85],45:[2.3,-6.24],46:[-18.8,9.28],47:[12.5,9.23],
  49:[17.6,-10.8],50:[33.17,-6.52],53:[-4.3,-23.2],54:[-34.2,1.64],55:[33.86,9.27],
  58:[7.9,-20.1],65:[-41.9,1.22],67:[-53.3,.21],68:[-46.3,1.4],73:[-47.6,1.67],74:[-40.62,1.71],77:[46.5,.21],
  89:[49,1.55],90:[59,1.05],96:[44.95,1.47],97:[5.5,-60.5],102:[-5.54,-50.6],
  108:[11.38,-55.6],115:[70.2,1.4],117:[-68.3,-7.38],120:[-56,1.25],121:[60.6,9.6],123:[-59.4,-4.5],122:[-48,9.66],125:[62,1.55],
  36:[-28.72,9],37:[-28.4,19],42:[22.5,10],43:[28.6,21],51:[-12.5,33.6],52:[16.3,35.2],161:[48,36.8],
  59:[27.3,31.7],128:[67.5,34.6],129:[-62,33.3],131:[-45.8,39.5],143:[-60.7,25.55],156:[-54.5,22.3],163:[58.55,22.3],
  154:[-64.75,-6.39],155:[-62.5,1.77],164:[55,1.7]
}
export function verge(i,point){
  const p=verges[i]
  return p?{x:p[0],y:p[1]}:point
}

// Lanterns and geranium planters sit just outside the paved edges.
// A pole and its stone foot share the same collision point.
export const standards=[
  ...[-58.4,-29.7,-10.7,11.65,35.12,52.6].map(x=>({x,y:1.65,r:.35})),
  ...[-60.15,-39.67,-16.9,1.52].flatMap(y=>[-1,1].map(side=>({
    x:hill.x+side*3.14,y,side,r:.35
  })))
]

// Lamp centres follow the surveyed curb, outside the walking lanes. The
// existing flag standards have a higher glass chamber than a plain post.
export const curbLights=[
  [-54.8,9.27],[-39,9.27],[-18.2,1.73],[22.5,1.65],[44,9.27],[66,9.34],
  [-4.14,-47.5],[2.07,-31],[-4.07,28.6],
  [-16,-34.31],[24.2,-34.31],[-25.6,-21.21],[15.2,-25.79],[21.8,-21.21],
  [-20.2,-6.64],[-11.8,-11.36],[24,-6.64],[-26.2,30.14],[1.5,37.99],
  [-36.8,-60.73],[19.2,-64.27],[36.2,-64.27],[-55.57,-31],[29.07,-50.4],
  [46,-44.77],[53.6,-25.73],[-19.6,-52.27],[15,-48.73],[68.4,32.23],[-56.4,30.87]
].map(([x,y])=>({x,y,r:.23,z:2.86}))
