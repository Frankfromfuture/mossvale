import * as E from './vendor/engine.js'
import {stream} from './world.js'
import {color} from './court.js'

// The route to the landing stays on the navigation grid. The skiff and its
// occupants share a moving local origin until the player steps ashore.
export function riversideRest(view,life,time){
  const h=life.hero,act=h.rest?.act,k=view.scale
  if(act!=='boat'&&act!=='skip')return
  const t=time-(h.rest.start??=time)
  const dot=(x,y,z,r,c)=>E.sphere((x-view.cx)*k,(y-view.cy)*k,z*k,r*k,color(c),'solid')
  if(act==='skip'){
    const u=t%3,index=Math.floor(u/.55),frac=u/.55-index
    if(index>3)return
    const x=h.x+u*.6,y=stream(x)-3.6+u*1.68
    dot(x,y,-.02+4*frac*(1-frac)*.83/(index+1),.1,0x564440)
    for(let j=0;j<16;j++){
      const angle=j*Math.PI/8
      dot(x-frac*.33+Math.cos(angle)*frac*.52,y-frac*.92+Math.sin(angle)*frac*.52,-.03,.068-.043*frac,0xebffeb)
    }
    return
  }
  const x=h.x-3.1*(1-Math.cos(t*.23)),y=stream(x)+2.26*Math.cos(t*.21),z=.1+.048*Math.sin(t*2.2)
  for(let i=-9;i<=9;i++){
    const dx=.2*i,r=.77-.55*(i/9)**4
    for(let j=-2;j<=2;j++)dot(x+dx,y+j*r*.43,z-.16,.224,0xa46540)
    for(const side of [-1,1])dot(x+dx,y+side*r,z+.15+.12*(i/9)**4,.15,0x613c34)
  }
  return {x,y,rise:z+.14}
}

export function cottageWeather(view,life,t,wet){
  if(!view.room?.cottage)return
  const k=view.scale,b=view.room.house
  const dot=(x,y,z,r,c)=>E.sphere((b.x+x*b.scale-view.cx)*k,(b.y+y*b.scale-view.cy)*k,z*b.scale*k,r*b.scale*k,color(c),'solid')
  if(wet)for(let j=0;j<3;j++)for(let i=0;i<7;i++){
    const z=3.21-((t*(.23+i*.03)+.31*i+j)%2.06)
    dot(-6.12,j*3.44-4.32+i*.26,z,.061,0xdaf5ef)
  }
  if(!wet&&life.s.minutes%1440<1020)return
  // A visitor curls up on the rug on rainy afternoons and after sundown.
  const cat=(x,y,z,r,c)=>dot(x-2.65,y+2.63,z,r,c)
  cat(0,0,.47,.51+.017*Math.sin(t*2),0xd68139)
  cat(.43,.12,.53,.38,0xe99a4e)
  for(const j of [-1,1]){
    cat(.44+j*.21,.13,.83,.143,0xc66d37)
    cat(.47+j*.12,.44,.59,.045,0x56312a)
  }
  for(let i=0;i<=8;i++)cat(-.49+.079*i,.14+.25*Math.sin(i*.28),.32,.143,i<7?0xc66d37:0xffe2b1)
}
