import {hash} from './world.js'
import {TREE,blendPixel} from './raster.js'
import {sites,ridgeTag} from './highland.js'

// Find pockets of real foliage once on the finished map, after roofs and
// street lamps have covered parts of the tree. Keep the branch depth for play.
const pockets=[[-15,-37],[-7,-51],[-3,-27],[6,-40],[14,-46],[12,-29]]
export function fruitSpurs(art,o){
  const cache=art.fruitSpurs??=new Map()
  if(cache.has(o))return cache.get(o)
  const farm=o.kind==='orchard'
  const tag=farm?ridgeTag+sites.indexOf(o):TREE+art.crowns.findIndex(c=>c.tag===101+o.i)
  const [x,y]=art.at(o.x,o.y),w=art.w,points=[]
  for(const [j,[dx,dy]] of pockets.entries()){
    const sx=Math.round(x+dx+(hash(tag,j)-.5)*7)
    const sy=Math.round(y+dy+(hash(j,tag)-.5)*10)
    let best=196,spot
    for(let v=sy-13;v<=sy+13;v++)for(let u=sx-13;u<=sx+13;u++){
      const d=(u-sx)**2+(v-sy)**2,i=u+v*w
      if(d>=best||art.tag[i]!==tag||art.mat[i]!==3||art.z[i]<1.6)continue
      if(art.tag[i-3]!==tag||art.tag[i+3]!==tag||art.tag[i-3*w]!==tag||art.tag[i+3*w]!==tag)continue
      if(points.some(p=>(p.u-u)**2+(p.v-v)**2<100))continue
      best=d
      const z=art.z[i],p=art.world(u+.5,v+.5,z)
      spot={u,v,tag,z,p:[p.x-o.x,p.y-o.y,z],r:1.96+.68*hash(u,v),side:hash(v,u)<.5?-1:1}
    }
    if(spot)points.push(spot)
  }
  points.sort((a,b)=>a.u-b.u)
  cache.set(o,points)
  return points
}

// Tint only the leaf surface. Keep its light, moving silhouette and hit mask.
// A nearby leaf cuts into the shoulder of the fruit, alternating sides.
export function inLeaves(view,E,spot,bloom=false){
  const {u,v,r,side,tag,z}=spot,{step,x,y}=view.cache
  const tree=view.art.crowns[tag-TREE]
  const h=tree?(tree.v-v)/tree.height:0
  const offset=tree?(u-tree.u)/tree.height:0
  const dx=tree?.dx||0,dy=tree?.dy||0
  const cx=(u+.5)/step-x+h*(dx*(.48+.52*h)+dy*offset*.35)
  const cy=(v+.5)/step-y+h*(dy*h+dx*offset*.75)
  const radius=(bloom?r*.74:r)/step
  for(let j=Math.max(0,Math.ceil(cy-radius));j<=cy+radius&&j<E.H;j++){
    for(let i=Math.max(0,Math.ceil(cx-radius));i<=cx+radius&&i<E.W;i++){
      const k=i+j*E.W
      if(view.tag[k]!==tag||view.material[k]!==3)continue
      // Keep nearer tufts intact, including the slope of the leaf surface.
      if(view.heights[k]>z-(j-cy)*step/19+.14)continue
      const a=(i-cx)/radius,b=(j-cy)/radius
      if(a*a+b*b>1||b<side*a*.66-.54)continue
      const leaf=E.pix[k],light=Math.min(1,.18+(leaf>>8&255)/154)
      const f=light*(a+b<-.24?1:a+b<.48?.81:.58)
      const c=bloom?E.rgb(255*f,200*f,157*f):E.rgb(236*f,71*f+10,34*f+14)
      E.pix[k]=blendPixel(leaf,c,224)
    }
  }
}
