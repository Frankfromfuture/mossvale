// The opaque selection also needs the chat service's HttpOnly cookie.
// Only a newly entered key is sent, once, when the player applies it.
const slot='mossvale.town-api.v1'
const services=new Map([
  ['deepseek',['DeepSeek','deepseek-flash']],
  ['openai',['OpenAI','gpt-4.1-mini']],
  ['siliconflow',['硅基流动','']]
])
let current
try{
  const value=JSON.parse(sessionStorage.getItem(slot))
  if(services.has(value?.service)&&/^[a-f0-9]{32}$/.test(value.apiId))current=value
}catch{}
export const personalId=()=>current?.apiId

export const apiErrors={
  api_expired:'个人 API 已过期，请在「游戏设置」重新接入或切回默认。',
  api_key:'密钥验证失败，请检查服务商和 API Key。',
  api_model:'模型不可用，请检查模型名称和访问权限。',
  api_quota:'请检查个人 API 的余额和调用频率。',
  api_unavailable:'个人 API 暂时没有回应，请稍后再试。'
}

export function apiPane(){
  if(location.protocol==='file:')return '<p>在线版可选择青苔镇默认接口或接入自己的 API。</p><p><a href="https://www.iambrizo.com/mossvale/" target="_blank" rel="noopener noreferrer">打开在线小镇</a></p>'
  return '<div class="api-choice">'+
    '<label><input type="radio" name="access" value="site">青苔镇默认<small>DeepSeek Flash</small></label>'+
    '<label><input type="radio" name="access" value="personal">使用自己的 API</label></div>'+
    '<form class="api-form" hidden autocomplete="off">'+
    '<label>服务商<select name="service">'+[...services].map(([id,[name]])=>'<option value="'+id+'">'+name+'</option>').join('')+'</select></label>'+
    '<label>模型名称<input name="model" maxlength="120" placeholder="填写模型 ID" required spellcheck="false" autocapitalize="none"></label>'+
    '<label>API Key<input data-api-key type="password" autocomplete="new-password" placeholder="粘贴个人密钥" maxlength="512" required spellcheck="false" autocapitalize="none"></label>'+
    '<p>角色资料和对话会发给所选服务商。密钥临时保存在小镇服务器，切回默认或会话闲置两小时后清除。</p>'+
    '<div class="actions"><button type="submit" class="strong">启用个人 API</button></div></form>'+
    '<p class="api-state" role="status"></p>'
}

export function bindAPI(root){
  const form=root.querySelector('.api-form')
  if(!form)return
  const {service,model}=form.elements,key=form.querySelector('[data-api-key]')
  const [site,personal]=root.querySelectorAll('[name=access]')
  const status=root.querySelector('.api-state')
  let saving=false
  function choose(own){
    site.checked=!own;personal.checked=own
    form.hidden=!own
    status.textContent=current?'当前使用 '+services.get(current.service)[0]+' · '+current.model:'当前使用青苔镇提供的接口。'
    status.classList.remove('error')
    key.value=''
    form.querySelector('button').textContent=current?'更新个人 API':'启用个人 API'
    key.placeholder=current?'输入新密钥可替换':'粘贴个人密钥'
    service.value=current?.service||'deepseek'
    model.value=current?.model||services.get(service.value)[1]
  }
  function error(message){
    status.classList.add('error')
    status.textContent=message
  }
  async function apply(next){
    if(saving)return
    saving=true
    const headers={'Content-Type':'application/json'}
    if(next)headers.Authorization='Bearer '+key.value.trim()
    key.value=''
    const controls=[site,personal,...form.elements]
    controls.forEach(el=>el.disabled=true)
    status.textContent='正在应用…'
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),10000)
    try{
      const response=await fetch('./api/town-chat',{method:'POST',credentials:'same-origin',redirect:'error',
        headers,signal:abort.signal,body:JSON.stringify(next?{apiAction:'set',...next}:{apiAction:'clear',apiId:current.apiId})})
      if(response.status===429)throw Error('busy')
      if(!response.ok)throw Error('settings')
      const result=await response.json()
      if(next?!/^[a-f0-9]{32}$/.test(result.apiId):!result.cleared)throw Error('settings')
      current=next?{...next,apiId:result.apiId}:null
      try{
        if(current)sessionStorage.setItem(slot,JSON.stringify(current))
        else sessionStorage.removeItem(slot)
      }catch{}
      choose(!!current)
    }catch(e){
      choose(!!next||!!current)
      error(e.message==='busy'?'请稍后再试。':'设置未生效，请检查网络后重试。')
    }finally{
      clearTimeout(timer);saving=false
      controls.forEach(el=>el.disabled=false)
    }
  }
  choose(!!current)
  site.onchange=()=>current?apply(null):choose(false)
  personal.onchange=()=>choose(true)
  service.onchange=()=>{
    model.value=services.get(service.value)[1]
    key.value=''
    key.placeholder='粘贴该服务商的密钥'
  }
  form.onsubmit=e=>{
    e.preventDefault()
    if(!/^[\w][\w.:/-]{0,119}$/.test(model.value.trim())){model.focus();return error('请检查模型名称。')}
    if(!/^[\x21-\x7e]{8,512}$/.test(key.value.trim())){key.focus();return error('请填写完整的 API Key。')}
    apply({service:service.value,model:model.value.trim()})
  }
  return ()=>{key.value=''}
}
