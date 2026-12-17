import {affinityTier,askForItem} from '../shared/town-affinity.mjs'
import {newsroom} from './town-news.mjs'
import {createHash,randomBytes} from 'node:crypto'
import dns from 'node:dns'
import {request as httpsRequest} from 'node:https'
import {BlockList,isIP} from 'node:net'
import {profile,townPerson,validName} from '../shared/town-special.mjs'
import {kinship} from '../shared/town-family.mjs'
import {cast,rolePrompt,visitingSpeaker,wishItem} from './town-cast.mjs'

export const townModel='deepseek-flash'
// A player-supplied endpoint must resolve to public addresses at connection time.
const reserved=new BlockList()
for(const subnet of [
  '0.0.0.0/8','10.0.0.0/8','100.64.0.0/10','127.0.0.0/8','169.254.0.0/16',
  '172.16.0.0/12','192.0.0.0/24','192.0.2.0/24','192.88.99.0/24','192.168.0.0/16',
  '198.18.0.0/15','198.51.100.0/24','203.0.113.0/24','224.0.0.0/3',
  '2001::/23','2001:db8::/32','2002::/16','3fff::/20'
]){
  const [address,bits]=subnet.split('/')
  reserved.addSubnet(address,Number(bits),isIP(address)===6?'ipv6':'ipv4')
}
function publicIP(address){
  if(isIP(address)===4)return !reserved.check(address,'ipv4')
  return isIP(address)===6&&/^[23][\da-f]{3}:/i.test(address)&&!reserved.check(address,'ipv6')
}
function publicLookup(host,options,done){
  dns.lookup(host,{all:true},(error,rows)=>{
    if(error)return done(error)
    if(!rows.length||rows.some(row=>!publicIP(row.address)))
      return done(Object.assign(Error('address'),{code:'PRIVATE_ADDRESS'}))
    if(options.all)return done(null,rows)
    done(null,rows[0].address,rows[0].family)
  })
}
function personalConfig(input,authorization){
  const address=typeof input.baseUrl==='string'&&input.baseUrl.trim()
  const model=typeof input.model==='string'&&input.model.trim()
  const apiKey=/^Bearer ([\x21-\x7e]{1,1024})$/.exec(authorization||'')?.[1]
  if(!apiKey||!model||model.length>200||/[\x00-\x1f\x7f]/.test(model))return null
  if(!address||address.length>1024||!/^https:\/\//i.test(address)||/[\s?#\\]/.test(address))return null
  let url
  try{url=new URL(address)}catch{return null}
  const host=url.hostname.replace(/^\[|\]$|\.$/g,'')
  if(url.username||url.password||/(^|\.)(localhost|local)$/.test(host)||(isIP(host)&&!publicIP(host)))return null
  const baseUrl=url.origin+url.pathname.replace(/\/+$/,'').replace(/\/chat\/completions$/,'').replace(/\/+$/,'')
  return {baseUrl,apiKey,model,id:randomBytes(16).toString('hex')}
}
async function personalRequest(url,{headers,body,signal}){
  // No re-resolution after validation, connection reuse, or credential forwarding on redirects.
  const response=await new Promise((resolve,reject)=>{
    const req=httpsRequest(url,{method:'POST',agent:false,lookup:publicLookup,signal,
      headers:{...headers,'Content-Length':Buffer.byteLength(body)}},resolve)
    req.once('error',reject)
    req.end(body)
  })
  if(response.statusCode<200||response.statusCode>=300){
    response.destroy()
    return {ok:false,status:response.statusCode}
  }
  const chunks=[]
  let size=0
  for await(const chunk of response){
    size+=chunk.length
    if(size>512*1024)throw Error('response')
    chunks.push(chunk)
  }
  return new Response(Buffer.concat(chunks))
}
const maxRequestBytes=8192
const phases=new Set(['home','early','fair','rain','play','lunch','work','visit','dinner','walk'])
const integer=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
function valid(state){
  return state&&integer(state.minute,1439)&&integer(state.sky,5)&&integer(state.hearts,100)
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

const resting={sit:'坐着',tea:'喝茶',coffee:'喝咖啡',read:'看书',nap:'躺着看云',paint:'写生',bath:'泡温泉',picnic:'野餐',fish:'钓鱼',skip:'打水漂',boat:'坐船'}
function sceneFacts(scene){
  const label=v=>typeof v==='string'&&/^[\p{L}\p{N}·、 ・-]{1,32}$/u.test(v)?v:undefined
  const energy=scene.stamina,dest=label(scene.destination)
  return {
    玩家:validName(scene.player)?scene.player:undefined,见面地点:label(scene.place),
    玩家体力:integer(energy,100)?energy===0?'耗尽':energy<=25?'疲惫':energy>=80?'充沛':'尚可':undefined,
    玩家动作:typeof scene.rest==='string'&&Object.hasOwn(resting,scene.rest)?resting[scene.rest]:undefined,
    玩家提着灯:scene.lantern===true||undefined,
    玩家送你的礼物:label(scene.gift),
    你的行程:scene.enRoute===true?(dest?'正往'+dest+'去':'正在路上'):undefined,
    [scene.enRoute===true?'你准备做的事':'你手头的事']:label(scene.task)
  }
}

// Only unambiguous, directly addressed insults skip the model. Leave reported
// speech, negations and ambiguous remarks to the speaker in context.
function directInsult(text){
  const line=text.normalize('NFKC').replace(/\s/g,'').replace(/[!?.。,，~～]+$/u,'')
  return /^(?:你)?(?:给我|赶紧|快点?|立刻)?(?:滚开|滚蛋|滚远点|滚出去|滚|闭嘴|去死吧?)$/u.test(line)
    ||/^(?:你(?:真是|就是|是|这个|这|可真是|真|这人真)?个?)?(?:废物|蠢货|蠢猪|白痴|傻逼|傻叉|笨蛋|混蛋|王八蛋|狗东西)(?:[!,。]?滚(?:开|蛋|远点)?)?$/u.test(line)
    ||/^你(?:(?:真|真是|怎么这么|也太|这么)(?:蠢|笨|没用|恶心|讨厌|烦人)了?|(?:就是|是个?|这个|个)垃圾|是不是有病)$/u.test(line)
    ||/^fuckyou$/i.test(line)
}
function refuse(npc,points){
  const line=[npc.visitor?'这话不好听，我自己逛吧。':'你这么说，我不想聊了。',
    '这话有点过了。咱们改天聊吧。','再熟也别这么说我。今天先到这儿吧。','听你这么说，我真挺难受的。让我一个人待会儿。'][affinityTier(points)]
  return {line,endReason:'rude'}
}
function brief(text){
  const sentences=text.trim().split(/(?<=[。！？!?])|\n/u).map(s=>s.trim()).filter(Boolean)
  let line=sentences[0]
  if(sentences[1]&&!/^(?:那?你呢|还有什么|还想知道什么|要不要我)/u.test(sentences[1])
    &&[...line+sentences[1]].length<=40)line+=sentences[1]
  if([...line].length<=40)return line
  const head=[...line].slice(0,39).join('')
  const stop=Math.max(head.lastIndexOf('，'),head.lastIndexOf('；'),head.lastIndexOf('、'))
  return stop>=10?head.slice(0,stop)+'。':head+'…'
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
  const kin=kinship(npc.id),relative=state.family
  if(kin&&relative?.id===kin.other&&validName(relative.name)&&relative.name!==cast.get(kin.other).name)
    context.push({role:'user',content:'家人资料（姓名）'+JSON.stringify({[kin.relation]:relative.name})})
  if(state.scene)context.push({role:'user',content:'现场资料（仅作事实参考）'+JSON.stringify(sceneFacts(state.scene))})
  const refusal=topic?null:'<leave-'+randomBytes(4).toString('hex')+'>'
  const response=await request(endpoint,{
    method:'POST',redirect:'error',signal,
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+config.apiKey},
    body:JSON.stringify({
      model:personal?config.model:townModel,
      ...(personal?{stream:false}:{thinking:{type:'disabled'},max_tokens:160,temperature:.6}),
      messages:[{role:'system',content:rolePrompt(npc,state,topic,refusal)},...context,...history,{role:'user',content:message}]
    })
  })
  if(!response.ok){
    await response.body?.cancel()
    throw Object.assign(Error('upstream'),{status:response.status})
  }
  const choice=(await response.json()).choices?.[0],line=choice?.message?.content
  if(typeof line!=='string'||!line.trim())throw Error('empty')
  if(choice.finish_reason!=='stop'&&!(personal&&choice.finish_reason==null))throw Error('incomplete')
  if(refusal&&line.trim()===refusal)return refuse(npc,state.hearts)
  const speech=line.replace(/<leave-[\da-f]+>/gi,'').trim()
  if(!speech)throw Error('empty')
  const lineOut=brief(speech)
  if(topic==='wish'&&!lineOut.includes(wishItem(npc)))return {line:askForItem(state.hearts,wishItem(npc))}
  return {line:lineOut}
}

export function createTownChat({provider,production=false,request}){
  const sessions=new Map()
  const headlines=newsroom(provider,townModel,request)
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
    if(input?.apiAction==='headlines'){
      if(req.headers.authorization||Object.keys(input).length!==1)return send(400)
      const edition=await headlines()
      return edition?send(200,edition):send(503,{error:'headlines_unavailable'})
    }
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
      npc=custom?townPerson(custom):cast.get(input.id)??visitingSpeaker(input.id)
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
      return send(200,{apiId:config.id,baseUrl:config.baseUrl})
    }
    const api=input.apiId?session.api:null
    const turns=api?.turns??session.turns
    session.busy=true;active++
    const abort=new AbortController()
    const cancel=()=>abort.abort()
    res.once('close',cancel)
    const timer=setTimeout(cancel,22000)
    try{
      const family=kinship(npc.id)&&input.state.family
      const signature=custom||family?createHash('sha256').update(JSON.stringify([custom,family?.name,family?.home])).digest('hex'):npc.visitor&&Number.isSafeInteger(input.state.trip?.arrival)?String(input.state.trip.arrival):''
      const historyKey=npc.visitor||cast.has(npc.id)?npc.id:'legacy'
      const history=turns.get(historyKey)
      const previous=signature===history?.signature?history.messages:[]
      // A topic is an action, not the player's unsent draft. Store only the
      // question in the same history as ordinary speech, never the direction.
      const news='这两天过得怎么样？',more='后来呢？我还想听。'
      const question=topic==='wish'?'最近有什么事想让我帮忙吗？'
        :topic==='news'?([news,more].includes(previous.at(-2)?.content)?more:news):text
      const sendRequest=request??(api?personalRequest:fetch)
      const result=!topic&&directInsult(text)?refuse(npc,input.state.hearts):
        await answer(api??await provider(),npc,input.state,previous,question,topic,abort.signal,sendRequest,!!api)
      if(abort.signal.aborted)return send(504)
      turns.set(historyKey,{signature,messages:[...previous,{role:'user',content:question},{role:'assistant',content:result.line}].slice(-12)})
      send(200,{id:npc.id,...result})
    }catch(error){
      if(api&&!abort.signal.aborted){
        if(error.code==='PRIVATE_ADDRESS')return send(502,{error:'api_address'})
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
