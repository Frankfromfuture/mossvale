import {canvas,H} from './vendor/engine.js'

// Only the traveller unpacks. The paper is ready for input from the first frame.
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
  let last=opening?0:1
  const animate=t=>{
    v.workFrame.pose=handwork.u=t
    model.style=t>.09?plain:hero.style
    if(t>=.46&&last<.46||t<.46&&last>=.46)ui.app.packSound('buckle')
    if(t>=.57&&last<.57||t<.85&&last>=.85)ui.app.packSound('zip')
    last=t
  }
  controller.satchel={animate}
  if(opening)controller.slide={start:performance.now(),duration:1220}
  animate(last)
}
