import {STILL} from './vendor/engine.js'

// Pan the ordinary outdoor camera. Only its position changes while the
// menu is open, so the clock, weather and people stay at the saved instant.
export class Opening {
  constructor(view,life,time){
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
    this.x=(Math.random()-.5)*1.7
    this.y=(Math.random()-.5)*1.7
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
    const left=Math.round((art.ox+345*Math.sin(this.x))/step)
    const top=Math.round((art.oy-48+148*Math.sin(this.y))/step)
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
