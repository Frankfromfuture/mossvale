import {lineSeconds} from './dialogue-sound.js'
import {chatFacts} from './company.js'
import {climate} from './life.js'
import {personalId,apiErrors} from './town-api.js'

// Keep typed drafts and the last exchange per speaker in this tab.
const drafts=new Map(),last=new Map()
export function forgetTalk(id){drafts.delete(id);last.delete(id)}
const node=(name,style,text='')=>{
  const el=document.createElement(name)
  el.className=style;el.textContent=text
  return el
}

export function attachTalk(box,p,life,app,onTopic,savedLines,closeTalk){
  const words=box.querySelector('.words'),greeting=words.querySelector('p')
  const history=node('div','talk-lines'),status=node('div','talk-notice')
  history.setAttribute('role','log')
  greeting.replaceWith(history)
  history.append(greeting)
  const showQuestion=text=>{
    const line=node('div','my-line')
    line.append(node('b','',life.hero.name||'我'),document.createTextNode(text))
    history.append(line)
    while(history.childElementCount>11)history.firstChild.remove()
  }
  let stopVoice
  const previous=last.get(p.id)
  if(savedLines){
    history.replaceChildren(...savedLines)
    history.scrollTop=history.scrollHeight
  }else if(previous&&Date.now()-previous.at<7200000){
    history.replaceChildren()
    showQuestion(previous.text);history.append(node('p','',previous.line))
  }else stopVoice=app.voice([p,greeting.textContent])
  const offline=location.protocol==='file:'
  const form=node('form','talk-ink')
  form.innerHTML='<label><input type="text" maxlength="160" autocomplete="off" enterkeyhint="send" spellcheck="false"></label><button type="submit">发送</button>'
  const input=form.querySelector('input'),send=form.querySelector('button')
  input.placeholder='说点什么…'
  input.setAttribute('aria-label','对'+p.name+'说话')
  input.value=drafts.get(p.id)||''
  status.hidden=true
  status.setAttribute('role','status')
  words.append(status)
  if(offline){
    const live=node('a','talk-offline','去线上小镇，和街坊自由交谈')
    live.href='https://www.iambrizo.com/mossvale/';live.target='_blank';live.rel='noopener noreferrer'
    words.append(live)
  }else words.append(form)
  const actions=words.querySelector('.actions')
  let request,frame,complete,composing=false,busy=false,closed=false
  // Dialogue and the action following it use the same clock as the town.
  function later(ms,fn){
    const end=app.elapsed+ms/1000
    const tick=()=>{
      if(life.s.speed&&app.elapsed>=end)fn()
      else frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
  }
  const edit=()=>{
    if(input.value)drafts.set(p.id,input.value)
    else drafts.delete(p.id)
    send.disabled=busy||!input.value.trim()
    status.hidden=true
  }
  const locked=value=>{
    busy=value
    input.readOnly=busy
    send.disabled=busy||!input.value.trim()
    actions.inert=busy
    form.classList.toggle('waiting',busy)
    form.setAttribute('aria-busy',String(busy))
  }
  edit()
  input.addEventListener('input',edit)
  input.addEventListener('compositionstart',()=>{composing=true})
  input.addEventListener('compositionend',()=>{composing=false})
  form.addEventListener('keydown',e=>{
    e.stopPropagation()
    if(e.isComposing||composing||e.keyCode===229)return
    if(e.key==='Escape'){e.preventDefault();input.blur();app.release()}
    if(e.key==='Enter'&&e.repeat)e.preventDefault()
  })
  send.addEventListener('pointerdown',e=>{if(input===document.activeElement)e.preventDefault()})
  const reveal=(reply,line,done)=>{
    const chars=Array.from(line)
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){reply.textContent=line;done();return}
    const said=node('span',''),rest=node('span','unsaid',line)
    reply.setAttribute('aria-label',line)
    reply.append(said,rest)
    const start=app.elapsed,delay=lineSeconds(chars.length)*1000/chars.length
    let shown=0
    complete=()=>{
      cancelAnimationFrame(frame);reply.textContent=line;complete=null;done()
    }
    const step=()=>{
      const n=1+Math.floor((app.elapsed-start)*1000/delay)
      if(n>=chars.length){complete();return}
      if(n>shown){
        said.textContent=chars.slice(0,n).join('')
        rest.textContent=chars.slice(n).join('');shown=n
        if(reply.offsetTop+said.offsetHeight>history.scrollTop+history.clientHeight)
          history.scrollTop+=24
      }
      frame=requestAnimationFrame(step)
    }
    frame=requestAnimationFrame(step)
  }
  history.addEventListener('click',()=>{stopVoice?.();complete?.()})
  function begin(text){
    stopVoice?.()
    locked(true)
    status.hidden=true
    showQuestion(text)
    const reply=node('p','talk-wait',p.name+'在想')
    reply.append(node('i',''),node('i',''),node('i',''))
    history.append(reply)
    history.scrollTop=history.scrollHeight
    return reply
  }
  // Scripted offers and free speech share the balloon. Only the selected
  // button supplies a game action. Closing this conversation cancels it.
  function updateHeart(){
    const heart=box.querySelector('.caption em')
    if(heart)heart.lastChild.textContent=String(life.s.hearts[p.id]||0)
  }
  function answer(reply,text,line,after,depart=false){
    if(!life.s.speed)return later(0,()=>answer(reply,text,line,after,depart))
    reply.className='town-answer'
    reply.replaceChildren()
    stopVoice=app.voice([p,line])
    reveal(reply,line,()=>{
      history.scrollTop=history.scrollHeight
      later(depart?820:120,()=>{
        if(closed||life.speaker!==p)return
        locked(false)
        last.set(p.id,{text,line,at:Date.now()})
        const note=after?.()
        if(closed)return
        updateHeart()
        if(note){status.textContent=note;status.hidden=false}
        app.save();app.refresh()
      })
    })
  }
  function exchange(text,line,after,depart){
    if(closed||busy)return
    const reply=begin(text)
    later(230,()=>answer(reply,text,line,after,depart))
  }
  async function speak(topic,fallback,followUp=false){
    const text=topic==='wish'?'最近有什么我能帮忙的吗？':topic==='news'?(followUp?'后来呢？我还想听。':'这两天过得怎么样？'):input.value.trim()
    if(closed||busy||composing||!text)return
    const after=()=>{
      if(topic)onTopic(topic)
      if(topic!=='wish'&&life.once('chat'+p.id))life.bond(p,1)
    }
    if(offline)return exchange(text,fallback,after)
    const apiId=personalId()
    const controller=request=new AbortController()
    const timeout=setTimeout(()=>controller.abort(),25000)
    const {s}=life
    const prev=last.get(p.id)
    const prior=!topic&&prev&&Date.now()-prev.at<7200000?prev.text+prev.line:''
    const state={...chatFacts(life,p,text,prior),minute:Math.floor(s.minutes%1440),sky:climate(s),phase:p.phase||'walk',hearts:s.hearts[p.id]||0,favour:s.favours[p.id]||0}
    if(p.type==='visitor')state.bought=life.today('sale-'+p.id)
    const old=[...history.childNodes],reply=begin(text)
    if(!topic){input.value='';app.beep(508,.045)}
    try{
      const response=await fetch('./api/town-chat',{method:'POST',credentials:'same-origin',redirect:'error',signal:controller.signal,
        headers:{'Content-Type':'application/json'},body:JSON.stringify({id:p.id,state,apiId,...(p.profile?{profile:p.profile}:{}),...(topic?{topic}:{text})})})
      if(!response.ok){
        const info=apiId?await response.json().catch(()=>null):null
        throw Error(info?.error||String(response.status))
      }
      const data=await response.json()
      if(request!==controller)return
      if(data.id!==p.id||typeof data.line!=='string'||!data.line.trim())throw Error('empty')
      if(!topic)drafts.delete(p.id)
      if(!topic&&data.endReason==='rude'){
        const lost=s.hearts[p.id]>0
        if(lost)life.bond(p,-1)
        forgetTalk(p.id)
        updateHeart()
        app.save()
        return answer(reply,text,data.line,()=>{
          forgetTalk(p.id)
          closeTalk()
          app.toast(p.name+'结束了交谈'+(lost?'，好感 −1':''))
        },true)
      }
      answer(reply,text,data.line,after)
    }catch(error){
      if(request!==controller)return
      if(topic&&fallback&&!apiId)return answer(reply,text,fallback,after)
      history.replaceChildren(...old)
      if(!topic)input.value=text
      status.textContent=error.message==='429'?'歇一会儿再聊吧。'
        :apiId?(apiErrors[error.message]||apiErrors.api_unavailable):'没听清，再说一次吧。'
      status.hidden=false
      locked(false)
    }finally{
      clearTimeout(timeout)
      if(request===controller)request=null
    }
  }
  form.addEventListener('submit',e=>{e.preventDefault();if(!busy&&!composing&&input.value.trim())app.perform('talk',()=>speak())})
  return {
    ask:speak,exchange,
    get lines(){return busy?null:[...history.childNodes]},
    dispose(){
      closed=true;stopVoice?.()
      const pending=request;request=null;pending?.abort()
      cancelAnimationFrame(frame)
    }
  }
}
