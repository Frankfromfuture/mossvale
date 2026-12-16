// The opaque connection ID also needs the chat service's HttpOnly cookie.
// Only a newly entered key is sent, once, when the player applies it.
const slot='mossvale.town-api.v1'
let current
try{
  const value=JSON.parse(sessionStorage.getItem(slot))
  if(/^[a-f0-9]{32}$/.test(value?.apiId))current=value
}catch{}
export const personalId=()=>current?.apiId

export const apiErrors={
  api_expired:'个人 API 已过期，请在「游戏设置」重新接入或恢复默认。',
  api_key:'密钥验证失败，请检查 Base URL 和 API Key。',
  api_model:'请检查接口路径、模型名和访问权限。',
  api_quota:'请检查个人 API 的余额和调用频率。',
  api_address:'请填写可从公网访问的 HTTPS 地址。',
  api_unavailable:'个人 API 暂时没有回应，请检查 Base URL 或稍后再试。'
}

export function apiPane(){
  if(location.protocol==='file:')return '<p>网页版支持接入自己的 OpenAI 兼容接口。</p><p><a href="https://www.iambrizo.com/mossvale/" target="_blank" rel="noopener noreferrer">打开在线小镇</a></p>'
  return '<p class="api-state" role="status"></p>'+
    '<form class="api-form" autocomplete="off">'+
    '<label>Base URL<input name="baseUrl" type="url" inputmode="url" maxlength="1024" placeholder="https://api.example.com/v1" required spellcheck="false" autocapitalize="none"></label>'+
    '<label>模型名<input name="model" maxlength="200" placeholder="填写接口提供的模型名" required spellcheck="false" autocapitalize="none"></label>'+
    '<label>API Key<input data-api-key type="password" autocomplete="new-password" placeholder="粘贴个人密钥" maxlength="1024" required spellcheck="false" autocapitalize="none"></label>'+
    '<p>支持 OpenAI 兼容接口，自动补齐 /chat/completions。小镇会向该地址发送角色资料和对话。恢复默认或闲置两小时后，服务器会清除密钥。</p>'+
    '<div class="actions"><button type="submit" class="strong">启用个人 API</button>'+
    '<button type="button" data-default hidden>恢复默认 API</button></div></form>'
}

export function bindAPI(root){
  const form=root.querySelector('.api-form')
  if(!form)return
  const {baseUrl,model}=form.elements,key=form.querySelector('[data-api-key]')
  const reset=form.querySelector('[data-default]'),status=root.querySelector('.api-state')
  let saving=false
  function sync(){
    status.textContent=current?(current.baseUrl?'当前使用个人 API · '+current.model:apiErrors.api_expired)
      :'当前使用青苔镇默认接口 · DeepSeek Flash'
    status.classList.remove('error')
    baseUrl.value=current?.baseUrl||''
    model.value=current?.model||''
    key.value=''
    reset.hidden=!current
    form.querySelector('[type=submit]').textContent=current?'更新个人 API':'启用个人 API'
    key.placeholder=current?'重新输入密钥以更新':'粘贴个人密钥'
  }
  function error(message){
    status.classList.add('error')
    status.textContent=message
    status.scrollIntoView({block:'nearest'})
  }
  async function apply(next){
    if(saving)return
    saving=true
    const headers={'Content-Type':'application/json'}
    if(next)headers.Authorization='Bearer '+key.value.trim()
    key.value=''
    const controls=[...form.elements]
    controls.forEach(el=>el.disabled=true)
    status.textContent='正在应用…'
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),10000)
    try{
      const response=await fetch('./api/town-chat',{method:'POST',credentials:'same-origin',redirect:'error',
        headers,signal:abort.signal,body:JSON.stringify(next?{apiAction:'set',...next}:{apiAction:'clear',apiId:current.apiId})})
      if(response.status===429)return error('请稍后再试。')
      if(response.status===400)return error('请检查公网 HTTPS 地址、模型名和 API Key。')
      if(!response.ok)throw Error('settings')
      const result=await response.json()
      if(next?!/^[a-f0-9]{32}$/.test(result.apiId):!result.cleared)throw Error('settings')
      current=next?{baseUrl:result.baseUrl,model:next.model,apiId:result.apiId}:null
      try{
        if(current)sessionStorage.setItem(slot,JSON.stringify(current))
        else sessionStorage.removeItem(slot)
      }catch{}
      sync()
    }catch{
      error('设置未生效，请检查网络后重试。')
    }finally{
      clearTimeout(timer);saving=false
      controls.forEach(el=>el.disabled=false)
    }
  }
  sync()
  reset.onclick=()=>apply(null)
  form.onsubmit=e=>{
    e.preventDefault()
    const address=baseUrl.value.trim()
    let url
    try{url=new URL(address)}catch{}
    if(!url||!/^https:\/\//i.test(address)||url.username||url.password||/[\s?#\\]/.test(address)){
      baseUrl.focus();return error('请填写公网 HTTPS 地址，去掉账号、查询参数和片段。')
    }
    if(!model.value.trim()){model.focus();return error('请填写模型名。')}
    if(!/^[\x21-\x7e]+$/.test(key.value.trim())){key.focus();return error('请填写完整的 API Key。')}
    apply({baseUrl:address,model:model.value.trim()})
  }
  return ()=>{key.value=''}
}
