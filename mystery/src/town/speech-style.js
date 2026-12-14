// Derive statistics and a small vocabulary of conversational markers, never
// copy a whole message, proper name, phone number or account from a screenshot.
const particles=['嗯嗯','哈哈哈','哈哈','嘿嘿','哎呀','天哪','好呀','好吧','好的','好啊','行吧','行呀','好哒','没事','收到','确实','真的','其实','就是','所以','然后','那个','有点','感觉','对了','我觉得','怎么说','没关系','没问题','可以呀','晚安','早呀']
export function analyse(text){
  const rows=text.split(/\n+/).map(t=>t.trim()).filter(Boolean).slice(0,250)
  if(!rows.length)return ''
  const n=rows.length,count=re=>rows.filter(t=>re.test(t)).length
  const avg=Math.round(rows.reduce((a,b)=>a+Array.from(b).length,0)/n)
  const facts=[avg<9?'喜欢用短句接话':avg<22?'句子长短适中':'常把想法说得比较完整','平均每条约'+avg+'字']
  if(count(/[?？]/)/n>=.25)facts.push('常用问句回应')
  if(count(/[！!]/)/n>=.2)facts.push('常用感叹号')
  if(count(/[~～]/)/n>=.18)facts.push('爱用波浪号收尾')
  if(count(/…|\.{3}/)/n>=.16)facts.push('有时用省略号停顿')
  if(count(/[\p{Extended_Pictographic}]/u)/n>=.15)facts.push('常带表情')
  if(count(/[\p{L}\p{N}]$/u)/n>.64)facts.push('句尾常省去标点')
  const words=particles.map(w=>[w,rows.filter(t=>t.includes(w)).length]).filter(([,f])=>f>=2)
    .sort((a,b)=>b[1]-a[1]).filter(([w],i,all)=>!all.slice(0,i).some(([v])=>v.includes(w))).slice(0,4)
  if(words.length)facts.push('常说「'+words.map(([w])=>w).join('」「')+'」')
  const ends=[...'啦呢呀嘛哦噢吧啊诶呗哟哈哒哇'].filter(c=>rows.filter(t=>t.replace(/[\p{P}\p{S}\s]+$/gu,'').endsWith(c)).length>=2)
  if(ends.length)facts.push('喜欢用「'+ends.slice(0,3).join('」「')+'」收尾')
  if(count(/哈哈|嘿嘿|嘻嘻|笑死/)/n>=.22)facts.push('说话带点笑意')
  return facts.join('，')+'。'
}

async function frame(file){
  if(!/^image\/(png|jpe?g|webp)$/i.test(file.type)||file.size>16*1024*1024)throw Error('请选用 16 MB 以内的 PNG、JPEG 或 WebP 截图。')
  const source=await createImageBitmap(file)
  const k=Math.min(2.5,1250/source.width,3400/source.height)
  const width=Math.round(source.width*k),height=Math.round(source.height*k)
  if(width<90||height<32){source.close();throw Error('请截取聊天气泡所在的区域。')}
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height)
  ctx.drawImage(source,0,0,width,height);source.close()
  const rgba=ctx.getImageData(0,0,width,height).data
  const gray=new Uint8Array(width*height)
  let sum=0
  for(let i=0;i<gray.length;i++){
    const p=i*4
    gray[i]=(rgba[p]*3+rgba[p+1]*6+rgba[p+2])/10;sum+=gray[i]
  }
  // Suppress the bubble background on light and dark chat themes.
  const dark=sum/gray.length<130
  for(let i=0;i<gray.length;i++){
    const v=dark?255-gray[i]:gray[i]
    gray[i]=Math.max(0,Math.min(255,(v-48)*2.2))
  }
  return {pixels:gray,width,height}
}

export async function readShots(files,signal,status){
  if(files.length>4)throw Error('一次最多选 4 张聊天截图。')
  const offline=document.getElementById('local-reader')
  const url=offline?URL.createObjectURL(new Blob([offline.textContent],{type:'text/javascript'})):null
  let worker
  const result=[]
  try{
    worker=new Worker(url||'./town-ocr.js')
    for(const [j,file] of files.entries()){
      status('正在本机读图 · '+(j+1)+' / '+files.length)
      const job=await frame(file)
      if(signal.aborted)break
      const rows=await new Promise((resolve,reject)=>{
        const end=value=>{
          clearTimeout(timer);signal.removeEventListener('abort',abort)
          if(value)resolve(value)
          else reject(Error('这张图没读清。可以裁掉头像和顶栏再试，也可以粘贴原话。'))
        }
        const abort=()=>end([])
        const timer=setTimeout(()=>end(),50000)
        signal.addEventListener('abort',abort,{once:true})
        worker.onmessage=e=>end(e.data.result)
        worker.onerror=e=>{e.preventDefault();end()}
        worker.postMessage(job,[job.pixels.buffer])
      })
      if(signal.aborted)break
      result.push(...rows)
    }
    return result
  }finally{worker?.terminate();if(url)URL.revokeObjectURL(url)}
}
