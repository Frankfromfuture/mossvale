import {chatFacts} from './company.js'
import {climate} from './life.js'

// The last exchange and unsent drafts belong to this tab only. Neither is
// added to the save file or inserted as markup.
const quill='<svg class="quill" viewBox="0 0 18 18" shape-rendering="crispEdges" aria-hidden="true"><path fill="#593632" d="M12 1h5v6h-2v3h-3v2H8v1H6v2H4v2H1v-2h2v-2h2V8h2V5h2V3h3z"/><path fill="#4c9682" d="M12 3h3v2h-2v2h-2v2H9v2H7V8h2V6h3z"/><path fill="#f4cf73" d="M11 9h2V7h2v2h-2v1h-2z"/></svg>'
const sendIcon='<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path fill="#663819" d="M1 2h3v1h3v1h3v1h3v1h2v4h-2v1h-3v1H7v1H4v1H1v-2h1V9h2V7H2V4H1z"/><path fill="#fff8ce" d="M3 4h2v1h3v1h3v1H5V6H4V5H3zM5 9h6v1H8v1H5v1H3v-1h1v-1h1z"/></svg>'
const drafts=new Map(),last=new Map()
export function forgetTalk(id){drafts.delete(id);last.delete(id)}
const node=(name,style,text='')=>{
  const el=document.createElement(name)
  el.className=style;el.textContent=text
  return el
}

export function attachTalk(box,p,life,app,resume,onTopic){
  const words=box.querySelector('.words'),greeting=words.querySelector('p')
  const history=node('div','talk-lines'),status=node('div','talk-notice')
  greeting.replaceWith(history)
  history.append(greeting)
  const previous=last.get(p.id)
  const showQuestion=text=>{
    const line=node('div','my-line')
    line.append(node('b','','我'),document.createTextNode(text))
    history.replaceChildren(line)
  }
  if(resume&&previous&&Date.now()-previous.at<7200000){
    showQuestion(previous.text);history.append(node('p','',previous.line))
  }
  if(location.protocol==='file:'){
    const live=node('a','talk-offline','去线上小镇，和街坊自由交谈')
    live.href='https://www.iambrizo.com/mossvale/';live.target='_blank';live.rel='noopener noreferrer'
    words.append(live)
    return
  }
  const form=node('form','talk-ink')
  form.innerHTML='<label>'+quill+'<input type="text" maxlength="160" autocomplete="off" enterkeyhint="send" spellcheck="false"></label><button type="submit">说出'+sendIcon+'</button>'
  const input=form.querySelector('input'),send=form.querySelector('button')
  input.placeholder='对'+p.name+'说点什么…'
  input.setAttribute('aria-label','对'+p.name+'说话')
  input.value=drafts.get(p.id)||''
  status.hidden=true
  status.setAttribute('role','status')
  words.append(status,form)
  const actions=words.querySelector('.actions')
  let request,frame,complete,composing=false
  const edit=()=>{
    if(input.value)drafts.set(p.id,input.value)
    else drafts.delete(p.id)
    send.disabled=!!request||!input.value.trim()
    status.hidden=true
  }
  const locked=busy=>{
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
  const reveal=(reply,line)=>{
    const chars=Array.from(line)
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){reply.textContent=line;return}
    // Reserve the complete line first so the balloon never jumps between glyphs.
    const said=node('span',''),rest=node('span','unsaid',line)
    reply.setAttribute('aria-label',line)
    reply.append(said,rest)
    const start=performance.now(),delay=Math.min(33,1350/chars.length)
    let shown=0
    complete=()=>{
      cancelAnimationFrame(frame);reply.textContent=line;complete=null
    }
    const step=now=>{
      const n=1+Math.floor((now-start)/delay)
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
  history.addEventListener('click',()=>complete?.())
  async function speak(topic){
    const text=topic==='wish'?'问心愿':topic==='news'?'聊聊近况':input.value.trim()
    if(request||composing||!text)return
    complete?.()
    const controller=request=new AbortController()
    const timer=setTimeout(()=>controller.abort(),25000)
    const {s}=life
    const state={...chatFacts(life,p),minute:Math.floor(s.minutes%1440),sky:climate(s),phase:p.phase||'walk',hearts:s.hearts[p.id]||0,favour:s.favours[p.id]||0}
    const old=[...history.childNodes]
    showQuestion(text)
    const waiting=node('p','talk-wait',p.name+'在想')
    waiting.append(node('i',''),node('i',''),node('i',''))
    history.append(waiting);history.scrollTop=0
    status.hidden=true
    if(!topic){input.value='';app.beep(508,.045)}
    locked(true)
    try{
      const response=await fetch('./api/town-chat',{method:'POST',credentials:'same-origin',signal:controller.signal,
        headers:{'Content-Type':'application/json'},body:JSON.stringify({id:p.id,state,...(p.special?{profile:p.special}:{}),...(topic?{topic}:{text})})})
      if(!response.ok)throw Error(String(response.status))
      const data=await response.json()
      if(request!==controller)return
      if(data.id!==p.id||typeof data.line!=='string'||!data.line.trim())throw Error('empty')
      if(!topic)drafts.delete(p.id)
      last.set(p.id,{text,line:data.line,at:Date.now()})
      const reply=node('p','town-answer')
      waiting.replaceWith(reply)
      reveal(reply,data.line)
      if(topic)onTopic(topic)
      if(topic!=='wish'&&life.once('chat'+p.id)){
        life.bond(p,1);app.save()
        const heart=box.querySelector('.caption em')
        if(heart)heart.lastChild.textContent=String(s.hearts[p.id])
      }
      app.beep(714,.052)
    }catch(error){
      if(request!==controller)return
      history.replaceChildren(...old)
      if(!topic)input.value=text
      status.textContent=error.message==='429'?'歇一会儿再聊吧。':topic?'没听清，点「'+text+'」再问一次吧。':'没听清，再说一次吧。'
      status.hidden=false
    }finally{
      clearTimeout(timer)
      if(request===controller){request=null;locked(false)}
    }
  }
  form.addEventListener('submit',e=>{e.preventDefault();speak()})
  return {
    ask:speak,
    dispose(){
      const pending=request;request=null;pending?.abort()
      cancelAnimationFrame(frame)
    }
  }
}
