import {actions} from './panels.js'

const time=new Intl.DateTimeFormat('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Asia/Shanghai'})
export function television(ui,index){
  const offline=location.protocol==='file:'
  const mast='<div class="station-id"><b>MOSSVALE</b> 电视台 <span>新闻频道</span></div>'
  ui.push(()=>({
    title:'头条新闻',badge:'tv',kind:'telecast',
    html:mast+'<div class="broadcast" aria-live="polite">正在接收新闻…</div>'+
      actions(ui.btn('重新收看',()=>ui.show(),'retune')+ui.btn('移动电视',()=>ui.app.house.open(index))),
    ready(root){
      const screen=root.querySelector('.broadcast'),retry=root.querySelector('.retune')
      retry.hidden=true
      if(offline){
        screen.innerHTML='电视新闻需要联网。<a href="https://www.iambrizo.com/mossvale/" target="_blank" rel="noopener noreferrer">前往在线小镇</a>'
        return
      }
      const controller=new AbortController()
      const timer=setTimeout(()=>controller.abort(),25000)
      let closed=false
      async function tune(){
        const response=await fetch('./api/town-chat',{method:'POST',signal:controller.signal,
          credentials:'omit',redirect:'error',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({apiAction:'headlines'})})
        if(!response.ok)throw Error()
        const {at,items,replay}=await response.json()
        if(closed)return
        if(!items?.length)throw Error()
        const stamp=document.createElement('p')
        stamp.textContent=(replay?'上期回放':'本期更新')+' · '+time.format(at)+' 北京时间 · '+items.length+' 条'
        const list=document.createElement('ol')
        for(const [i,item] of items.entries()){
          const row=document.createElement('li'),link=document.createElement('a'),num=document.createElement('span')
          const label=document.createElement('b'),info=document.createElement('small')
          num.textContent=String(i+1).padStart(2,'0')
          label.textContent=item.title
          info.textContent=item.source+' · '+time.format(item.published)+'　原文 ↗'
          const url=new URL(item.url)
          if(!['https:','http:'].includes(url.protocol))throw Error()
          link.href=url.href;link.target='_blank';link.rel='noopener noreferrer'
          link.append(num,label,info);row.append(link);list.append(row)
        }
        screen.replaceChildren(stamp,list)
        retry.hidden=!replay
      }
      tune().catch(()=>{
        if(closed)return
        screen.textContent='暂时没收到新闻，稍后再试。'
        retry.hidden=false
      }).finally(()=>clearTimeout(timer))
      return ()=>{closed=true;controller.abort();clearTimeout(timer)}
    }
  }))
}
