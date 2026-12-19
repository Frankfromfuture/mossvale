import {canvas,W,H} from './vendor/engine.js'
import {bedMotionSpeed} from './bedtime.js'
import {homeMeal,sampleMeal} from './mealtime.js'
import {ACTOR_SCALE,interactionMotionSpeed,mealMotionSpeed} from './motion.js'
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
  // The camera reads the fixed paper frame after the shared layout is in place.
  layout(){
    const {ui}=this,v=this.view()
    if(!v)return
    const bed=this.current?.hero.actionModel?.bed
    const meal=this.current?.hero.actionModel?.meal
    if(meal){this.mealFrame(meal);this.draw();return}
    if(bed?.home){this.bedFrame(bed);this.draw();return}
    const open=ui.open&&!ui.app.atTitle
    const side=innerWidth>=740&&innerWidth>innerHeight*.92
    const panel=ui.layer.firstElementChild
    const sheet=open&&panel.classList.contains('hero-sheet')
    const turns=ui.layer.querySelector('.hero-turns')
    ui.layer.classList.toggle('by-hero',open)
    ui.layer.classList.toggle('beside',open&&side)
    ui.layer.classList.toggle('close-up',sheet)
    document.body.classList.toggle('map-panel',open)
    if(open){
      v.fitting=turns?.preview
      if(sheet&&turns){
        const box=turns.getBoundingClientRect()
        const height=Math.min(316,box.height*.73,(box.width-94)*1.36)
        const x=box.left+box.width/2,y=box.top+box.height/2+height*.45
        // A standing adult spans about 29 samples at unit actor scale.
        const unit=v.actorUnit*canvas.getBoundingClientRect().height/H
        const zoom=height/(29*unit)
        this.frame(x,y,zoom)
      }else{
        const rect=panel.getBoundingClientRect()
        this.frame(side?rect.left-Math.min(144,rect.left*.48):innerWidth/2,side?innerHeight*.54:rect.top-9)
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
    v.workFrame={x:(x-r.left)/r.width,y:(y-r.top)/r.height,zoom}
  }
  mealFrame(meal){
    const v=this.view(),unit=v.actorUnit*canvas.getBoundingClientRect().height/H
    const height=Math.min(273,innerWidth*.42,innerHeight*.39)
    this.frame(innerWidth*.5,innerHeight*.63,height/(29*unit))
    v.workFrame.focus=meal.focus
  }
  bedFrame(bed){
    const v=this.view(),unit=v.actorUnit*canvas.getBoundingClientRect().height/H
    const height=Math.min(285,innerWidth*.58,innerHeight*.49)
    this.frame(innerWidth*.5,innerHeight*.58,height/(29*unit))
    v.workFrame.focus=bed.focus
  }
  resetFrame(){
    const v=this.view()
    if(!v.workFrame)return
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
    if(input.food)task.food=input.food
    const v=this.view(),head=v.heads.get(hero)
    const encounter=interactWith(hero,target||ui.life.speaker||ui.anchor||(ui.open&&ui.actionTarget),task,ACTOR_SCALE)
    // A pose lives only for this action. Keep the real path, worn clothes,
    // seats, route and save data unchanged until the command commits.
    const model={...hero,...v.fitting?.model,walking:false,rest:null,lantern:false,handwork:task}
    if(ui.life.speaker&&encounter)model.yaw=encounter.yaw
    if(task.motion==='pack'&&hero.style.coat==='pack')model.style={...hero.style,coat:'plain',prop:null,kit:null}
    if(input.berth)model.bed=input.berth
    if(input.meal){
      model.meal=homeMeal(ui.life.room,hero,input.meal,task)
      document.body.classList.add('dining')
    }
    hero.actionModel=model
    // Bedtime has separate entry and wake durations in tick(). A partner
    // uses this same task progress, so a handover only speeds up once.
    const rate=model.bed?.home?1:model.meal||key==='eat'?mealMotionSpeed:interactionMotionSpeed
    this.current={task,ms:(model.meal?.ms??ms)/rate,done,hero,yaw:model.yaw,encounter,rest:input.rest}
    ui.app.release()
    document.body.classList.add('acting')
    bar.hidden=!job
    if(job){
      bar.dataset.action=key
      this.label.textContent=name
    }
    this.previous=null
    if(model.meal)this.mealFrame(model.meal)
    else if(model.bed?.home)this.bedFrame(model.bed)
    else if(!ui.open&&!v.arrangement){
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
    if(current.hero.actionModel.meal){
      bar.style.transform='translate('+Math.round((innerWidth-width)/2)+'px,'+Math.round(innerHeight*.065)+'px)'
      return
    }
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
    const bed=hero.actionModel.bed
    if(task.u>=1){
      if(!bed?.home||bed.waking)return this.finish(true)
      if(!this.current.rest())return this.finish(false)
      bed.waking=true
      task.u=0
      this.previous=null
    }
    const dt=this.previous==null?0:clamp(now-this.previous,0,100)
    this.previous=now
    const duration=bed?.home?(bed.waking?5400:ms)*(bed.bag?1:.84)/bedMotionSpeed:ms
    task.u=Math.min(1,task.u+dt/duration)
    if(hero.actionModel.meal){
      const meal=hero.actionModel.meal
      sampleMeal(meal,task.u)
      if(this.label.textContent!==meal.label)this.label.textContent=meal.label
    }
    if(bed?.home){
      bed.t=bed.waking?1-task.u:task.u
      if(bed.t>.95)canvas.style.filter='brightness('+clamp((1-bed.t)*20,0,1)+')'
      else if(bed.waking&&canvas.style.filter)canvas.style.removeProperty('filter')
    }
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
    const {bed,meal}=active.hero.actionModel
    delete active.hero.actionModel
    const pair=active.encounter
    if(pair?.pose&&pair.partner.actionModel===pair.pose)delete pair.partner.actionModel
    document.body.classList.remove('acting')
    this.bar.hidden=true
    if(meal){
      document.body.classList.remove('dining')
      this.layout()
    }
    if(!this.ui.open)this.resetFrame()
    if(bed?.home)canvas.style.removeProperty('filter')
    // Escape before sleep cancels. Once the day has advanced it just
    // skips the remaining movement, without running the settlement again.
    if(commit||bed?.waking)active.done()
    this.ui.app.render()
  }
}
