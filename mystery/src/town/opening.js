import {STILL,W,H,ctx} from './vendor/engine.js'
import {DENSITY,streetUnit,resizeViewport,present} from './frame.js'

export const randomPan=()=>({x:(Math.random()-.5)*1.7,y:(Math.random()-.5)*1.7})
const panX=x=>345*Math.sin(x)
const panY=y=>148*Math.sin(y)

// The bundled still is the town at 1x, centered on the opening pan at
// (1920,1068) in the street atlas. Match the live camera's pixel snapping.
export function drawStill(still,pan){
  if(!still.naturalWidth)return
  resizeViewport(false)
  const offset=(origin,delta,size,span)=>{
    const center=Math.round((origin+delta)*DENSITY/streetUnit)
    const first=Math.round(origin/streetUnit)-size/2
    return span/2-center+.5+(first-.5)*DENSITY
  }
  const x=offset(1920,panX(pan.x),still.naturalWidth,W)
  const y=offset(1068,panY(pan.y),still.naturalHeight,H)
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
    // A match can still be easing back to the street when settings opens.
    view.game=view.origin=view.gameZoom=view.returnPoint=null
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
    const left=Math.round((art.ox+panX(this.x))/step)
    const top=Math.round((art.oy-48+panY(this.y))/step)
    if(this.left===left&&this.top===top)return
    this.left=left;this.top=top
    const center=art.world(left*step,top*step)
    view.cx=center.x;view.cy=center.y
    view.draw(this.life,this.time)
  }
  close(){
    this.view.mapZoom=this.zoom
    this.view.hideMarker=!!this.life.hero.rest
    this.view.focus(this.life.hero)
  }
}
