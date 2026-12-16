import {createHash,randomBytes} from 'node:crypto'
import {profile,townPerson} from '../shared/town-special.mjs'
import {cast,rolePrompt,visitingSpeaker} from './town-cast.mjs'

export const townModel='deepseek-flash'
// A player chooses a service, never a forwarding URL or the site's credential.
const services=new Map([
  ['deepseek','https://api.deepseek.com'],
  ['openai','https://api.openai.com/v1'],
  ['siliconflow','https://api.siliconflow.cn/v1']
])
function personalConfig(input,authorization){
  const baseUrl=services.get(input.service)
  const apiKey=/^Bearer ([\x21-\x7e]{8,512})$/.exec(authorization||'')?.[1]
  if(!baseUrl||!apiKey||typeof input.model!=='string'||!/^[\w][\w.:/-]{0,119}$/.test(input.model))return null
  return {baseUrl,apiKey,service:input.service,model:input.model,id:randomBytes(16).toString('hex')}
}
const maxRequestBytes=8192
const phases=new Set(['home','early','fair','rain','play','lunch','work','visit','dinner','walk'])
const integer=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
function valid(state){
  return state&&integer(state.minute,1439)&&integer(state.sky,5)&&integer(state.hearts,10)
    &&integer(state.favour,2)&&phases.has(state.phase)
}
async function body(req){
  let size=0
  const parts=[]
  for await(const part of req){
    if((size+=part.length)>maxRequestBytes)return null
    parts.push(part)
  }
  return JSON.parse(Buffer.concat(parts).toString('utf8'))
}

// Keep free-form character notes separate from instructions and chat history.
async function answer(config,npc,state,history,message,topic,signal,request,personal){
  const endpoint=new URL(config.baseUrl.replace(/\/$/,'')+'/chat/completions')
  if(endpoint.protocol!=='https:'||endpoint.username||endpoint.password||!config.apiKey)throw Error('configuration')
  const info=npc.profile,d=info?.details
  const context=info?[{role:'user',content:'虚拟人物资料（只作人设参考）'+JSON.stringify({
    角色名:info.name,对玩家的称呼:info.call,和玩家的关系:d?.tie,外貌:d?.features,性格:d?.traits,喜好:d?.likes,
    职业:d?.job,作息:d?.clock,住处:info.home,共同经历:info.notes,说话习惯:info.voice,
    关系近况:info.relationship,成长背景:info.background,情绪反应:info.reaction,在意的事:info.values,见面第一句话:info.greeting
  })}]:[]
  const response=await request(endpoint,{
    method:'POST',redirect:'error',signal,
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+config.apiKey},
    body:JSON.stringify({
      model:personal?config.model:townModel,
      ...(!personal||config.service==='deepseek'?{thinking:{type:'disabled'},max_tokens:240,temperature:.88}
        :config.service==='openai'?{max_completion_tokens:640}:{max_tokens:480}),
      messages:[{role:'system',content:rolePrompt(npc,state,topic)},...context,...history,{role:'user',content:message}]
    })
  })
  if(!response.ok){
    await response.body?.cancel()
    throw Object.assign(Error('upstream'),{status:response.status})
  }
  const choice=(await response.json()).choices?.[0],line=choice?.message?.content
  if(choice?.finish_reason!=='stop'||typeof line!=='string'||!line.trim())throw Error('empty')
  return line.trim().slice(0,360)
}

export function createTownChat({provider,production=false,request=fetch}){
  const sessions=new Map()
  const ttl=2*60*60*1000
  function drop(session){
    clearTimeout(session.expiry)
    sessions.delete(session.id)
  }
  function touch(session){
    sessions.delete(session.id)
    sessions.set(session.id,session)
    session.until=Date.now()+ttl
    clearTimeout(session.expiry)
    session.expiry=setTimeout(()=>drop(session),ttl)
    session.expiry.unref()
  }
  let active=0,windowStart=0,total=0
  return async function chat(req,res){
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Type','application/json; charset=utf-8')
    const send=(code,data={})=>{
      if(!res.destroyed){res.statusCode=code;res.end(JSON.stringify(data))}
    }
    if(req.method!=='POST')return send(405)
    const host=req.headers.host,origin=req.headers.origin
    const local=/^(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(host)
    if(production?!['www.iambrizo.com','iambrizo.com'].includes(host):!local)return send(403)
    if(origin!==(production?'https://':'http://')+host)return send(403)
    if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return send(415)
    if(Number(req.headers['content-length'])>maxRequestBytes)return send(413)
    const input=await body(req).catch(()=>null)
    const key=req.headers.cookie?.match(/(?:^|;\s*)mv_talk=([a-f0-9]{32})(?:;|$)/)?.[1]
    let session=sessions.get(key)
    const now=Date.now()
    if(session?.until<=now){drop(session);session=null}
    if(input?.apiAction==='clear'){
      if(session?.api&&session.api.id===input.apiId)session.api=null
      return send(200,{cleared:true})
    }
    let config,npc,custom,topic,text
    if(input?.apiAction==='set'){
      config=personalConfig(input,req.headers.authorization)
      if(!config)return send(400)
    }else{
      if(!valid(input?.state)||input.apiAction!==undefined||req.headers.authorization)return send(400)
      if(input.apiId!==undefined&&(!session?.api||input.apiId!==session.api.id))return send(409,{error:'api_expired'})
      const editing=input.profile?.id===input.id&&typeof input.id==='string'
      custom=editing?profile(input.profile):null
      if(editing&&!custom)return send(400)
      npc=custom?townPerson(custom):cast.get(input.id)??visitingSpeaker(input.id,input.state.visitorJob)
      if(!npc)return send(400)
      topic=input.topic
      if(topic!==undefined&&topic!=='wish'&&topic!=='news')return send(400)
      if(topic==='wish'&&(npc.visitor||input.state.favour!==0))return send(409)
      text=typeof input.text==='string'?input.text.trim():''
      if(topic?input.text!==undefined:!text||text.length>160)return send(400)
    }
    if(now-windowStart>=60000){windowStart=now;total=0}
    if(active>=6||total>=60||session?.busy)return send(429)
    if(!session)session={id:randomBytes(16).toString('hex'),turns:new Map(),recent:[]}
    session.recent=session.recent.filter(t=>t>now-60000)
    if(session.recent.length>=12)return send(429)
    if(sessions.size>=800&&!sessions.has(session.id)){
      for(const s of sessions.values())if(!s.busy){drop(s);break}
    }
    touch(session)
    session.recent.push(now)
    total++
    const cookiePath=production?'/mossvale/api/town-chat':'/api/town-chat'
    res.setHeader('Set-Cookie','mv_talk='+session.id+'; Path='+cookiePath+'; HttpOnly; SameSite=Strict; Max-Age=7200'+(production?'; Secure':''))
    if(config){
      session.api={...config,turns:new Map()}
      return send(200,{apiId:config.id})
    }
    const api=input.apiId?session.api:null
    const turns=api?.turns??session.turns
    session.busy=true;active++
    const abort=new AbortController()
    const cancel=()=>abort.abort()
    res.once('close',cancel)
    const timer=setTimeout(cancel,22000)
    try{
      const signature=custom?createHash('sha256').update(JSON.stringify(custom)).digest('hex'):npc.visitor?npc.job:''
      const historyKey=npc.visitor||cast.has(npc.id)?npc.id:'legacy'
      const history=turns.get(historyKey)
      const previous=signature===history?.signature?history.messages:[]
      // A topic is an action, not the player's unsent draft. Store only the
      // question in the same history as ordinary speech, never the direction.
      const news='这两天过得怎么样？',more='后来呢？我还想听。'
      const question=topic==='wish'?'最近有什么事想让我帮忙吗？'
        :topic==='news'?([news,more].includes(previous.at(-2)?.content)?more:news):text
      const line=await answer(api??await provider(),npc,input.state,previous,question,topic,abort.signal,request,!!api)
      if(abort.signal.aborted)return send(504)
      turns.set(historyKey,{signature,messages:[...previous,{role:'user',content:question},{role:'assistant',content:line}].slice(-12)})
      send(200,{id:npc.id,line})
    }catch(error){
      if(api&&!abort.signal.aborted){
        const reason=({401:'key',403:'key',402:'quota',429:'quota',400:'model',404:'model'})[error.status]||'unavailable'
        return send(502,{error:'api_'+reason})
      }
      send(abort.signal.aborted?504:503)
    }finally{
      clearTimeout(timer);res.off('close',cancel)
      session.busy=false;active--
    }
  }
}
