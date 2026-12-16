// Derive statistics and a small vocabulary of conversational markers, never
// copy a whole message, proper name, phone number or account from the pasted text.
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
