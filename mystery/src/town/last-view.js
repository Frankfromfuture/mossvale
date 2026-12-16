import {canvas,W,H} from './vendor/engine.js'

// Keep the replaceable picture out of the frequently written game save.
const key='mossvale.pixel-town.last-view.v1'

export function lastView(s){
  const p=s.lastView
  if(!p||![.5,1,2].includes(p.zoom)||!Number.isFinite(p.u)||!Number.isFinite(p.v)||
    p.u<0||p.u>3840||p.v<0||p.v>2048||!Number.isFinite(p.time))return null
  return p
}

export function forgetPhoto(){
  try{localStorage.removeItem(key)}catch{}
}

export function captureView(s,view,time){
  const frame=view?.cache
  if(!frame||view.game)return
  // Record the grid actually drawn, including a drag that hasn't settled.
  const {x,y,step}=frame
  const id=s.saveId?s.saveId+'.'+Date.now():Date.now()
  s.lastView={id,u:(x+W/2)*step,v:(y+H/2)*step,zoom:view.streetStep/step,
    roof:!!view.lookingAtRoof,time}
  try{
    let photo=canvas.toDataURL('image/webp',.88)
    if(photo.startsWith('data:image/png'))photo=canvas.toDataURL('image/jpeg',.9)
    localStorage.setItem(key,JSON.stringify({id,photo}))
  }catch{forgetPhoto()}
}

export function loadPhoto(p){
  if(!p)return
  try{
    const item=JSON.parse(localStorage.getItem(key))
    if(item?.id===p.id&&/^data:image\/(webp|jpeg);base64,/.test(item.photo))return item.photo
  }catch{}
}
