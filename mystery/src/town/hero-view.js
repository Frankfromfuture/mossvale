import {face} from './wardrobe.js'
import {traveller} from './player.js'

export function playerBadge(hero){
  document.getElementById('my-face').innerHTML=face(hero)
}

// Only the buttons and drag surface live in the UI. The street renderer
// borrows this draft for the existing player, keeping their path and save.
export function fittingMirror(root,view,app){
  const portrait=root.querySelector('.my-portrait')
  const turns=document.createElement('div')
  turns.className='hero-turns'
  turns.setAttribute('role','group')
  turns.setAttribute('aria-label','拖动主角转身')
  turns.innerHTML='<button type="button" data-turn="-1" aria-label="向左转">‹</button>'+
    '<span class="turn-dial" aria-hidden="true">'+'<i></i>'.repeat(8)+'</span>'+
    '<button type="button" data-turn="1" aria-label="向右转">›</button>'
  root.querySelector('.hero-sheet').append(turns)
  const dial=turns.querySelector('.turn-dial').children
  turns.preview=view
  let drag,ready=false
  const rotate=turn=>{
    dial[view.turn].classList.remove('lit')
    view.turn=(turn%8+8)%8
    dial[view.turn].classList.add('lit')
    view.model={...view.model,yaw:Math.PI/4*(1+view.turn)}
    if(ready)app.render()
  }
  for(const el of turns.querySelectorAll('[data-turn]'))el.onclick=()=>rotate(view.turn+Number(el.dataset.turn))
  turns.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||e.target!==turns)return
    turns.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,turn:view.turn,step:0}
  }
  turns.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    const step=Math.round((e.clientX-drag.x)/26)
    if(step!==drag.step){drag.step=step;rotate(drag.turn+step)}
  }
  turns.onlostpointercapture=()=>{drag=null}
  return player=>{
    view.model={...traveller(player),i:25,step:0,walking:false}
    if(portrait)portrait.innerHTML=face(view.model)
    rotate(view.turn)
    ready=true
  }
}
