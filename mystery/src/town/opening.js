import {STILL,W,H,ctx,canvas} from './vendor/engine.js'
import {DENSITY,streetUnit,resizeViewport,present} from './frame.js'

export const randomPan=()=>({x:(Math.random()-.5)*1.7,y:(Math.random()-.5)*1.7})
const panX=x=>345*Math.sin(x)
const panY=y=>148*Math.sin(y)

// Street geometry stays snapped to its pixel grid. Move the finished frame
// (including both soft edges) by the remaining fraction on every refresh.
function positionFrame(x,y){
  if(STILL)return
  const dx=100*(Math.round(x)-x)/W,dy=100*(Math.round(y)-y)/H
  canvas.style.transform='translate3d('+dx+'%,'+dy+'%,0)'
}

// The bundled still is the town at 1x, centered on the opening pan at
// (1920,1068) in the street atlas. Match the live camera's pixel snapping.
export function drawStill(still,pan){
  if(!still.naturalWidth)return
  resizeViewport(false)
  const offset=(origin,coord,size,span)=>{
    const center=Math.round(coord)
    const first=Math.round(origin/streetUnit)-size/2
    return span/2-center+.5+(first-.5)*DENSITY
  }
  const u=(1920+panX(pan.x))*DENSITY/streetUnit
  const v=(1068+panY(pan.y))*DENSITY/streetUnit
  const x=offset(1920,u,still.naturalWidth,W)
  const y=offset(1068,v,still.naturalHeight,H)
  positionFrame(u,v)
  ctx.drawImage(still,x,y,still.naturalWidth*DENSITY,still.naturalHeight*DENSITY)
  present(ctx.getImageData(0,0,W,H))
  document.body.classList.remove('preparing')
}

// Pan the ordinary outdoor camera. Only its position changes while the
// menu is open, so the clock, weather and people stay at the saved instant.
export class Opening {
  constructor(view,life,time,pan=randomPan()){
    this.view=view
    this.life=life
    this.time=time
    this.zoom=view.mapZoom
    view.mapZoom=1
    view.follow=false
    view.followAt=null
    view.lookingAtRoof=true
    view.hideMarker=true
    view.game=view.gameZoom=view.returnPoint=null
    this.x=pan.x
    this.y=pan.y
    this.dx=(Math.random()<.5?-1:1)*(.027+Math.random()*.016)
    this.dy=(Math.random()<.5?-1:1)*(.036+Math.random()*.021)
    this.layout()
  }
  layout(){
    this.left=null
    this.draw(0)
  }
  draw(dt){
    if(STILL&&this.left!==null)return
    this.x+=this.dx*dt
    this.y+=this.dy*dt
    const {view}=this,{art,streetStep:step}=view
    const u=(art.ox+panX(this.x))/step
    const v=(art.oy-48+panY(this.y))/step
    const left=Math.round(u),top=Math.round(v)
    positionFrame(u,v)
    if(this.left===left&&this.top===top)return
    this.left=left;this.top=top
    const center=art.world(left*step,top*step)
    view.cx=center.x;view.cy=center.y
    view.draw(this.life,this.time)
  }
  close(){
    canvas.style.removeProperty('transform')
    this.view.mapZoom=this.zoom
    this.view.hideMarker=!!this.life.hero.rest
    this.view.focus(this.life.hero)
  }
}
