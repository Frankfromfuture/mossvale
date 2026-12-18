import {unfold} from './satchel-camera.js'
import {canvas,W,H} from './vendor/engine.js'
import {ACTOR_SCALE} from './motion.js'
import {makeTask,interactWith,turnTo} from './action-patterns.js'
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
export class HeroActions{
  constructor(ui,view){
    this.ui=ui
    this.view=view
    this.history=new Map()
    const bar=this.bar=document.createElement('div')
    bar.id='hero-action'
    bar.hidden=true
    bar.innerHTML='<div><b></b><output></output><progress max="1" value="0" aria-label="动作进度"></progress></div>'+
      '<button type="button" aria-label="停手">停手</button>'
    document.body.append(bar)
    this.label=bar.querySelector('b')
    this.progress=bar.querySelector('progress')
    this.counter=bar.querySelector('output')
    this.stop=bar.querySelector('button')
    this.stop.onclick=()=>this.finish(false)
    // Keep the current panel, its draft, focus and scroll position intact.
    // In particular a second tap must never start a duplicate transaction.
    const guard=e=>{
      if(!this.current||e.target===this.stop&&e.type!=='keydown')return
      if(e.type==='keydown'&&(e.ctrlKey||e.metaKey||e.altKey))return
      e.preventDefault()
      e.stopImmediatePropagation()
      if(e.code==='Escape'||e.target===this.stop&&['Space','Enter'].includes(e.code))this.finish(false)
    }
    for(const type of ['click','pointerdown','keydown','wheel','submit'])
      window.addEventListener(type,guard,{capture:true,passive:false})
    document.addEventListener('visibilitychange',()=>{this.previous=null})
  }
  // Reserve a strip of the existing map. Camera and layout share the same
  // anchor on every screen, even when the new page has a different width.
  layout(){
    const {ui}=this,v=this.view()
    if(!v)return
    if(ui.layer.inert)return this.resetFrame()
    const open=ui.open&&!ui.app.atTitle
    const side=innerWidth>=740&&innerWidth>innerHeight*.92
    const panel=ui.layer.firstElementChild
    const entering=open&&!ui.layer.classList.contains('by-hero')
    const sheet=open&&panel.classList.contains('hero-sheet')
    const bag=open&&panel.classList.contains('trail-bag')
    const newBag=bag&&!this.satchel
    ui.layer.classList.toggle('trail-open',bag)
    this.satchel=null
    const turns=ui.layer.querySelector('.hero-turns')
    ui.layer.classList.toggle('by-hero',open)
    ui.layer.classList.toggle('beside',open&&side)
    ui.layer.classList.toggle('close-up',sheet)
    document.body.classList.toggle('map-panel',open)
    this.sheet=null
    if(open){
      if(sheet||bag)panel.style.transform=''
      const rect=panel.getBoundingClientRect(),z=rect.width/panel.offsetWidth
      v.fitting=turns?.preview
      if(bag)unfold(this,panel,side,newBag)
      else if(sheet&&turns){
        const box=turns.getBoundingClientRect()
        const height=Math.min(316,box.height*.73,(box.width-94)*1.36)
        const x=box.left+box.width/2,y=box.top+box.height/2+height*.45
        // A standing adult spans about 29 samples at unit actor scale.
        const unit=v.actorUnit*canvas.getBoundingClientRect().height/H
        const zoom=height/(29*unit)
        panel.style.transformOrigin=100*(x-rect.left)/rect.width+'% '+100*(y-rect.top)/rect.height+'%'
        this.sheet={panel,x,y,z,zoom}
        this.frame(x,y,entering,zoom)
        this.alignSheet()
      }else{
        const edge=panel.offsetLeft*z,top=panel.offsetTop*z
        this.frame(side?edge-Math.min(144,edge*.48):innerWidth/2,side?innerHeight*.54:top-47,entering)
      }
    }else if(!this.current)this.resetFrame()
    if(open||this.current)this.draw()
  }
  // The transparent opening and the map share a pivot at the player's feet.
  // Drive both from one camera sample, including an interrupted close.
  alignSheet(){
    const {panel,x,y,z,zoom}=this.sheet
    const pos=this.view().workFrame,r=canvas.getBoundingClientRect()
    const dx=(r.left+pos.x*r.width-x)/z,dy=(r.top+pos.y*r.height-y)/z
    panel.style.transform=this.slide?'translate('+dx+'px,'+dy+'px) scale('+pos.zoom/zoom+')':''
    panel.style.opacity=String(clamp((pos.pose??1)*1.5,0,1))
  }
  frame(x,y,entering=false,zoom){
    const v=this.view(),r=canvas.getBoundingClientRect()
    const hero=this.ui.life.hero,foot=v.heads.get(hero)?.foot??v.project(hero.x,hero.y,v.height(hero))
    const from={x:foot.sx/W,y:foot.sy/H,zoom:v.workFrame?.zoom??v.mapZoom}
    if(!v.workFrame){
      const {cx,cy,lookingAtRoof}=v
      this.camera={cx,cy,lookingAtRoof}
      this.origin=from
      v.lookingAtRoof=false
    }
    const to={x:(x-r.left)/r.width,y:(y-r.top)/r.height,zoom}
    const transition=!!zoom!==!!v.workFrame?.zoom
    this.slide=null
    if((entering||transition)&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      this.slide={start:performance.now(),from,to,duration:transition?440:205,transition}
      v.workFrame={...from,zoom:transition?from.zoom:undefined,pose:zoom?0:1}
    }else v.workFrame=to
  }
  glide(now){
    const {start,from,to,duration,transition,closing}=this.slide,v=this.view()
    const u=clamp((now-start)/duration,0,1),ease=transition?u*u*(3-2*u):1-(1-u)**3
    const pos=v.workFrame
    pos.x=from.x+(to.x-from.x)*ease
    pos.y=from.y+(to.y-from.y)*ease
    if(transition)pos.zoom=from.zoom+((to.zoom??v.mapZoom)-from.zoom)*ease
    if(transition)pos.pose=closing?(from.pose??1)*(1-ease):ease
    if(u===1){
      this.slide=null
      if(closing)return this.resetFrame(true)
      v.workFrame=to
    }
    if(this.sheet)this.alignSheet()
    if(this.satchel)this.satchel.animate()
    if(!this.current)this.ui.app.render()
  }
  resetFrame(immediate=false){
    const v=this.view()
    if(!v.workFrame)return
    if(!immediate&&v.workFrame.zoom&&(this.satchel||Math.abs(v.workFrame.zoom-v.mapZoom)>.01)&&
        !matchMedia('(prefers-reduced-motion: reduce)').matches){
      this.slide={start:performance.now(),from:{...v.workFrame},to:this.origin,duration:this.satchel?910:350,transition:true,closing:true}
      document.body.classList.add('map-panel')
      return
    }
    this.slide=null
    this.sheet=this.satchel=null
    if(this.ui.layer.inert){
      this.ui.hideLayer()
      this.ui.layer.classList.remove('by-hero','beside','close-up','trail-open')
    }
    v.workFrame=v.fitting=null
    Object.assign(v,this.camera)
    this.camera=this.origin=null
    if(!this.ui.open)document.body.classList.remove('map-panel')
    this.ui.app.render()
  }
  start(input,done,target){
    if(this.current)return
    const {ui,bar}=this,hero=ui.life.hero
    if(!input||ui.app.atTitle)return done()
    const {key,name,ms,job,task}=makeTask(input,this.history)
    const v=this.view(),head=v.heads.get(hero)
    const encounter=interactWith(hero,target||ui.life.speaker||ui.anchor||(ui.open&&ui.actionTarget),task,ACTOR_SCALE)
    // A pose lives only for this action. Keep the real path, worn clothes,
    // seats, route and save data unchanged until the command commits.
    const model={...hero,...v.fitting?.model,walking:false,rest:null,lantern:false,handwork:task}
    if(ui.life.speaker&&encounter)model.yaw=encounter.yaw
    if(task.motion==='pack'&&hero.style.coat==='pack')model.style={...hero.style,coat:'plain',prop:null,kit:null}
    hero.actionModel=model
    this.current={task,ms,done,hero,yaw:model.yaw,encounter}
    ui.app.release()
    document.body.classList.add('acting')
    bar.dataset.action=key
    bar.hidden=false
    this.label.textContent=name
    this.stop.hidden=this.counter.hidden=!job
    this.previous=null
    if(!ui.open&&!v.arrangement){
      const x=head?.sx/W,y=head?.sy/H
      if(!head||x<.2||x>.8||y<.23||y>.76)
        this.frame(innerWidth/2,innerHeight*.56)
    }
    this.tick(performance.now())
  }
  draw(){
    const {ui,current}=this
    ui.app.render()
    if(!current)return
    const head=this.view().heads.get(current.hero)
    if(!head)return
    const r=canvas.getBoundingClientRect(),{bar}=this
    const x=r.left+head.sx*r.width/W,y=r.top+head.sy*r.height/H
    const feet=r.top+head.foot.sy*r.height/H
    // Anchor above the standing height, so the meter stays steady as the
    // shoulders dip. A speech balloon can occupy that space instead.
    const width=bar.offsetWidth,height=bar.offsetHeight
    const left=clamp(x-width/2,5,innerWidth-width-5)
    let top=Math.min(y-12,feet-40*head.sz*r.height/H)-height
    if(ui.anchor&&!ui.speech.hidden){
      const speech=ui.speech,box=speech.getBoundingClientRect()
      const above=feet>innerHeight*.5
      const edge=above?y-22:feet+25
      if(box.right>x-64&&box.left<x+64&&box.top<feet+25&&box.bottom>y-22){
        speech.style.top=Math.round(above?Math.max(6,edge-box.height):edge)+'px'
        speech.classList.toggle('below',!above)
      }
      const next=speech.getBoundingClientRect()
      if(next.bottom>top&&next.top<top+height&&next.right>left&&next.left<left+width)top=feet+25
    }
    bar.style.transform='translate('+Math.round(left)+'px,'+Math.round(clamp(top,4,innerHeight-height-4))+'px)'
  }
  tick(now){
    const {task,ms,hero,yaw,encounter}=this.current
    if(task.u>=1)return this.finish(true)
    const dt=this.previous==null?0:clamp(now-this.previous,0,100)
    this.previous=now
    task.u=Math.min(1,task.u+dt/ms)
    // Keep the hands visible when the command came from a menu.
    const facing=encounter?.yaw??(this.view().fitting?yaw:.04+task.side*.09)
    hero.actionModel.yaw=turnTo(yaw,facing,task.motion==='greet'?Math.min(.8,task.u):task.u)
    if(encounter?.pose){
      const {pose,start}=encounter
      pose.handwork.u=task.u
      pose.yaw=turnTo(start,facing+Math.PI,task.u)
    }
    this.ui.app.advanceMotion(dt/1000)
    this.progress.value=task.u
    if(!this.counter.hidden)this.counter.textContent=(Math.ceil((1-task.u)*ms/100)/10).toFixed(1)+' 秒'
    this.draw()
  }
  finish(commit){
    const active=this.current
    if(!active)return
    this.current=null
    delete active.hero.actionModel
    const pair=active.encounter
    if(pair?.pose&&pair.partner.actionModel===pair.pose)delete pair.partner.actionModel
    document.body.classList.remove('acting')
    this.bar.hidden=true
    if(!this.ui.open)this.resetFrame()
    if(commit)active.done()
    this.ui.app.render()
  }
}
