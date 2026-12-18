import {canvas,W,H} from './vendor/engine.js'
import {beds} from './highland.js'
import {activeField} from './farm.js'

const curve=(t,a,b)=>{
  const u=Math.min(1,Math.max(0,(t-a)/(b-a)))
  return u*u*(3-2*u)
}

// One clock for shoulder, knee, buckle and both leaves of the satchel.
export function unfold(controller,panel,side,entering){
  const {ui}=controller,v=controller.view(),hero=ui.life.hero
  const rect=panel.getBoundingClientRect(),r=canvas.getBoundingClientRect()
  const x=side?rect.left*.52:innerWidth*.5,y=side?innerHeight*.57:rect.top*.81
  const unit=v.actorUnit*r.height/H
  const zoom=Math.max(v.mapZoom,Math.min(178,side?rect.left*.52:rect.top*.69)/(25*unit))
  const handwork={motion:'unpack',u:0,cycles:1,side:1,tint:hero.style.kit}
  const model={...hero,yaw:.1,walking:false,rest:null,handwork}
  const plain={...hero.style,kit:null,prop:null,coat:hero.style.coat==='pack'?'plain':hero.style.coat}
  const preview=v.fitting={model}
  controller.frame(x,y,entering,zoom)
  if(controller.slide){
    v.workFrame.zoom=controller.slide.from.zoom
    controller.slide.duration=1220
    controller.slide.transition=true
  }
  let last=entering?0:1
  const animate=()=>{
    const pos=v.workFrame,t=pos.pose??1
    handwork.u=t
    model.style=t>.09?plain:hero.style
    const opening=curve(t,.53,1)
    const dx=r.left+pos.x*r.width+unit*pos.zoom*6-(rect.x+rect.width/2)
    const dy=r.top+pos.y*r.height-(rect.y+rect.height/2)
    const scale=.042+.958*opening
    panel.style.transform=opening===1?'':'translate('+dx*(1-opening)+'px,'+dy*(1-opening)+'px) scale('+scale+')'
    panel.style.opacity=curve(t,.54,.68)
    panel.style.setProperty('--lid',((1-opening)*-94)+'deg')
    panel.style.setProperty('--fold',((1-opening)*74)+'deg')
    panel.inert=t<.985
    if(t>=.46&&last<.46||t<.46&&last>=.46)ui.app.packSound('buckle')
    if(t>=.57&&last<.57||t<.85&&last>=.85)ui.app.packSound('zip')
    last=t
  }
  controller.satchel={animate,preview}
  animate()
}

// While an item is held, reveal the same world at its walking zoom. Drop
// targets follow projected feet and actual plots, including indoor floors.
export function packTargets(controller,on){
  const v=controller.view(),bag=controller.satchel
  if(!bag)return []
  const {app,life,s}=controller.ui
  if(!on){
    if(bag.previous){
      v.workFrame=bag.previous;bag.previous=null
      v.fitting=bag.preview;app.render()
    }
    return []
  }
  bag.previous??=v.workFrame
  v.workFrame={x:.5,y:.46,zoom:v.mapZoom}
  v.fitting=null
  app.render()
  const r=canvas.getBoundingClientRect(),targets=[]
  function add(o,point,dy){
    const x=r.left+point.sx*r.width/W,y=r.top+point.sy*r.height/H-dy
    if(x>12&&x<innerWidth-12&&y>22&&y<innerHeight-52)targets.push({o,x,y})
  }
  for(const [p,h] of v.heads)if(p===life.hero||p.type==='person'||p.type==='visitor')
    add(p,h.foot,(h.foot.sy-h.sy)*r.height/H*.5)
  if(!life.room)for(const b of beds)if(activeField(s.farm,b.i))
    add(b,v.project(b.x,b.y,v.height(b)),0)
  return targets
}
