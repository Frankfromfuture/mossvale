import {face} from './wardrobe.js'
import {traveller} from './player.js'
import {drawActor} from './actors.js'
import {portraitFrame,unproject} from './vendor/engine.js'

export function playerBadge(hero){
  document.getElementById('my-face').innerHTML=face(hero)
}
// Two samples per axis in the still portrait, keeping the 136×164 framing.
const density=2
export const turntable='<div class="my-land"><canvas width="'+136*density+'" height="'+164*density+'" aria-label="人物全身像，左右拖动旋转"></canvas>'+
  '<button type="button" data-turn="-1" aria-label="向左转">‹</button><button type="button" data-turn="1" aria-label="向右转">›</button></div>'

// Every turn redraws the real actor, including the back of the bag and hat.
export function fittingMirror(root,view){
  const canvas=root.querySelector('.my-land canvas'),portrait=root.querySelector('.my-portrait')
  canvas.parentElement.style.backgroundImage='url("'+view.backdrop+'")'
  const paint=portraitFrame(canvas)
  let model,drag
  const rotate=turn=>{
    view.turn=(turn%8+8)%8
    const p={...model,i:25,step:0,walking:false,yaw:Math.PI/4*(1+view.turn)}
    paint(()=>{
      const {x,y}=unproject(canvas.width/2,143*density)
      drawActor(p,x,y,0,4.15*density,0,false,false,0,4.15*density)
    })
  }
  for(const el of root.querySelectorAll('[data-turn]'))el.onclick=()=>rotate(view.turn+Number(el.dataset.turn))
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,turn:view.turn,step:0}
  }
  canvas.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    const step=Math.round((e.clientX-drag.x)/22)
    if(step!==drag.step){drag.step=step;rotate(drag.turn+step)}
  }
  canvas.onlostpointercapture=()=>{drag=null}
  return player=>{
    model=traveller(player)
    if(portrait)portrait.innerHTML=face(model)
    rotate(view.turn)
  }
}
