import {canvas,H} from './vendor/engine.js'

const curve=(t,a,b)=>{
  const u=Math.min(1,Math.max(0,(t-a)/(b-a)))
  return u*u*(3-2*u)
}

// Animate the pose and panel from the same clock, at a fixed map zoom.
export function unfold(controller,panel,side,entering){
  const {ui}=controller,v=controller.view(),hero=ui.life.hero
  const rect=panel.getBoundingClientRect(),r=canvas.getBoundingClientRect()
  const x=side?rect.left*.52:innerWidth*.5,y=side?innerHeight*.57:rect.top*.81
  const unit=v.actorUnit*r.height/H
  const zoom=Math.max(v.mapZoom,Math.min(178,side?rect.left*.52:rect.top*.69)/(25*unit))
  const handwork={motion:'unpack',u:0,cycles:1,side:1,tint:hero.style.kit}
  const model={...hero,yaw:.1,walking:false,rest:null,handwork}
  const plain={...hero.style,kit:null,prop:null,coat:hero.style.coat==='pack'?'plain':hero.style.coat}
  v.fitting={model}
  controller.frame(x,y,zoom)
  const opening=entering&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  const dx=x+unit*zoom*6-(rect.x+rect.width/2),dy=y-(rect.y+rect.height/2)
  let last=opening?0:1
  const animate=t=>{
    v.workFrame.pose=handwork.u=t
    model.style=t>.09?plain:hero.style
    const progress=curve(t,.53,1),offset=1-progress
    panel.style.transform=progress===1?'':'translate('+dx*offset+'px,'+dy*offset+'px) scale('+(.042+.958*progress)+')'
    panel.style.opacity=curve(t,.54,.68)
    panel.inert=t<.985
    if(t>=.46&&last<.46||t<.46&&last>=.46)ui.app.packSound('buckle')
    if(t>=.57&&last<.57||t<.85&&last>=.85)ui.app.packSound('zip')
    last=t
  }
  controller.satchel={animate}
  if(opening)controller.slide={start:performance.now(),duration:1220}
  animate(last)
}
