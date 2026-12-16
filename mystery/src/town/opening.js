import {STILL,W,H,ctx,canvas} from './vendor/engine.js'
import {DENSITY,streetUnit,resizeViewport,present} from './frame.js'
import {setTitleFocus} from './title-focus.js'

// Street life at 08:24, in pixels of the 1040 × 780 sunny opening still.
// The bridge, stalls, clock tower, fountain and inn all fit the live pan.
const corners=[[389,436],[459,375],[542,333],[582,418],[653,342]]
const spanX=345,spanY=148
const panX=x=>spanX*Math.sin(x)
const panY=y=>spanY*Math.sin(y)
export function randomPan(){
  const [u,v]=corners[Math.floor(Math.random()*corners.length)]
  // Start both renderers at the same point on the slow, continuous pan.
  const phase=(offset,span)=>Math.asin((offset+Math.random()*12-6)*streetUnit/span)
  return {x:phase(u-520,spanX),y:phase(v-390,spanY)}
}

// Street geometry stays snapped to its pixel grid. Move the finished frame
// (including both soft edges) by the remaining fraction on every refresh.
function positionFrame(x,y){
  if(STILL)return
  const dx=100*(Math.round(x)-x)/W,dy=100*(Math.round(y)-y)/H
  canvas.style.transform='translate3d('+dx+'%,'+dy+'%,0)'
}

// The bundled still is the town at 1x, centered on the opening pan at
// (1920,1068) in the street atlas. Match the live camera's pixel snapping.
export function drawStill(still,pan,photo){
  if(!still.naturalWidth)return
  if(photo){
    resizeViewport(photo.zoom===.5,photo.zoom===2)
    const w=still.naturalWidth,h=still.naturalHeight
    const scale=Math.max((W-4)/w,(H-4)/h)
    // Fill the overscan, then align the saved pixels exactly for an unchanged viewport.
    ctx.drawImage(still,0,0,W,H)
    ctx.drawImage(still,(W-w*scale)/2,(H-h*scale)/2,w*scale,h*scale)
    present(ctx.getImageData(0,0,W,H))
    document.body.classList.remove('preparing')
    return
  }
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

// Move the camera while the clock, weather and people stay at the saved instant.
export class Opening {
  constructor(view,life,time,pan=randomPan(),saved){
    this.view=view
    this.life=life
    this.time=time
    this.zoom=saved?.zoom??view.mapZoom
    view.mapZoom=saved?.zoom??1
    view.follow=false
    view.followAt=null
    view.lookingAtRoof=saved?.roof??true
    view.hideMarker=true
    view.game=view.returnPoint=null
    this.baseU=saved?.u??view.art.ox
    this.baseV=saved?.v??view.art.oy-48
    this.x=saved?0:pan.x
    this.y=saved?0:pan.y
    this.dx=(Math.random()<.5?-1:1)*(.027+Math.random()*.016)
    this.dy=(Math.random()<.5?-1:1)*(.036+Math.random()*.021)
    this.layout()
  }
  layout(){
    this.view.layout(this.view.mapZoom===.5)
    this.left=null
    this.draw(0)
  }
  glide(){
    if(STILL)return false
    const {view,life}=this
    // Resolve the regular follow target once, including stairs and room framing.
    view.follow=true
    view.track(life,0)
    view.follow=false
    const [u,v]=view.art.at(view.cx,view.cy)
    const du=u-this.u,dv=v-this.v
    const distance=Math.hypot(du/W,dv/H)*view.mapZoom/view.streetStep
    this.trip={u:this.u,v:this.v,du,dv,age:0,duration:Math.min(1.8,.55+distance*1.25)}
    this.left=null
    return true
  }
  draw(dt){
    if(STILL&&this.left!==null)return
    const {view,trip}=this,{art,mapZoom}=view
    if(trip){
      trip.age+=dt
      const t=Math.min(1,trip.age/trip.duration)
      if(t===1)return true
      const k=t*t*(3-2*t)
      this.u=trip.u+trip.du*k
      this.v=trip.v+trip.dv*k
      setTitleFocus(1-k)
    }else{
      this.x+=this.dx*dt
      this.y+=this.dy*dt
      this.u=this.baseU+panX(this.x)/mapZoom
      this.v=this.baseV+panY(this.y)/mapZoom
    }
    const step=view.streetStep/mapZoom
    const u=this.u/step,v=this.v/step
    const left=Math.round(u),top=Math.round(v)
    positionFrame(u,v)
    if(!trip&&this.left===left&&this.top===top)return
    this.left=left;this.top=top
    const center=art.world(left*step,top*step)
    view.cx=center.x;view.cy=center.y
    view.draw(this.life,this.time)
  }
  close(){
    setTitleFocus(1)
    canvas.style.removeProperty('transform')
    this.view.mapZoom=this.zoom
    this.view.hideMarker=!!this.life.hero.rest
    this.view.focus(this.life.hero)
  }
}
