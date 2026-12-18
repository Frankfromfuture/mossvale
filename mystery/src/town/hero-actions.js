import {unfold} from './satchel-camera.js'
import {canvas,W,H} from './vendor/engine.js'
import {ACTOR_SCALE} from './motion.js'
import {makeTask,interactWith,turnTo} from './action-patterns.js'
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
// Menu navigation has no action timer. World interactions can still use
// a specific pose on arrival, and only actual work gets a progress meter.
const instant=new Set(['look','read','book','map','bag','sort','photo','lamp','dress','talk','invite'])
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
    const sheet=open&&panel.classList.contains('hero-sheet')
    const bag=open&&panel.classList.contains('inventory')
    const newBag=bag&&!this.satchel
    ui.layer.classList.toggle('trail-open',bag)
    this.satchel=null
    const turns=ui.layer.querySelector('.hero-turns')
    ui.layer.classList.toggle('by-hero',open)
    ui.layer.classList.toggle('beside',open&&side)
    ui.layer.classList.toggle('close-up',sheet)
    document.body.classList.toggle('map-panel',open)
    if(open){
      if(bag)panel.style.transform=''
      v.fitting=turns?.preview
      if(bag)unfold(this,panel,side,newBag)
      else if(sheet&&turns){
        const box=turns.getBoundingClientRect()
        const height=Math.min(316,box.height*.73,(box.width-94)*1.36)
        const x=box.left+box.width/2,y=box.top+box.height/2+height*.45
        // A standing adult spans about 29 samples at unit actor scale.
        const unit=v.actorUnit*canvas.getBoundingClientRect().height/H
        const zoom=height/(29*unit)
        this.frame(x,y,zoom)
      }else{
        const rect=panel.getBoundingClientRect()
        this.frame(side?rect.left-Math.min(144,rect.left*.48):innerWidth/2,side?innerHeight*.54:rect.top-47)
      }
    }else if(!this.current)this.resetFrame()
    if(open||this.current)this.draw()
  }
  // Set the final projection before the first paint. The map and the
  // character share that view for the whole time the panel is open.
  frame(x,y,zoom){
    const v=this.view(),r=canvas.getBoundingClientRect()
    if(!v.workFrame){
      const {cx,cy,lookingAtRoof}=v
      this.camera={cx,cy,lookingAtRoof}
      v.lookingAtRoof=false
    }
    this.slide=null
    v.workFrame={x:(x-r.left)/r.width,y:(y-r.top)/r.height,zoom}
  }
  glide(now){
    const {start,duration,from,closing}=this.slide
    const u=clamp((now-start)/duration,0,1),ease=u*u*(3-2*u)
    const t=closing?from*(1-ease):ease
    this.satchel.animate(t)
    if(u===1){
      this.slide=null
      if(closing)return this.resetFrame(true)
    }
    if(!this.current)this.ui.app.render()
  }
  resetFrame(immediate=false){
    const v=this.view()
    if(!v.workFrame)return
    if(!immediate&&this.satchel&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const from=v.workFrame.pose??1
      if(from>0){
        this.slide={start:performance.now(),duration:910*from,from,closing:true}
        document.body.classList.add('map-panel')
        return
      }
    }
    this.slide=this.satchel=null
    if(this.ui.layer.inert){
      this.ui.hideLayer()
      this.ui.layer.classList.remove('by-hero','beside','close-up','trail-open')
    }
    v.workFrame=v.fitting=null
    Object.assign(v,this.camera)
    this.camera=null
    if(!this.ui.open)document.body.classList.remove('map-panel')
    this.ui.app.render()
  }
  start(input,done,target){
    if(this.current)return
    const {ui,bar}=this,hero=ui.life.hero
    if(!input||ui.app.atTitle||instant.has(input))return done()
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
    bar.hidden=!job
    if(job){
      bar.dataset.action=key
      this.label.textContent=name
    }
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
    if(!current||this.bar.hidden)return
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
    if(!this.bar.hidden){
      this.progress.value=task.u
      this.counter.textContent=(Math.ceil((1-task.u)*ms/100)/10).toFixed(1)+' 秒'
    }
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
