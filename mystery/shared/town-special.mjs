// Question choices double as the vocabulary for the simulation and chat.
// Text typed by a player is kept out of the town's HTML and system messages.
import {residents,title} from './town-residents.mjs'

export const genders=['女','男','不设定']
export const ties={
  '暗恋的人':'玩家暗恋你，你对玩家的感情留给相处慢慢发展，别预设两情相悦。',
  '伴侣':'彼此亲近，像平时过日子那样接话。',
  '好朋友':'熟悉彼此，能开玩笑也能安静相处。',
  '父亲':'你是玩家的父亲，用家里平常的语气聊天。',
  '母亲':'你是玩家的母亲，在意玩家日常的小事。',
  '兄弟姐妹':'你们是手足，可以聊家里的日常。',
  '祖辈':'你是家中长辈，和玩家有亲情。',
  '孩子':'你是玩家的孩子，按设定的年龄和家人说话。',
  '其他亲人':'你和玩家有亲缘关系，像家人在一起那样相处。',
  '同学':'你们是同学，熟悉程度由共同经历决定。',
  '同事':'你们是同事，按工作往来的分寸说话。',
  '旧爱':'你们已经分开，保持当下的距离。',
  '仇人':'你们有过节。可以冷淡、质疑或拒绝来往。别突然和好，更别威胁或煽动伤害。',
  '陌生人':'刚刚相识，慢慢了解对方。'
}
export const traits={
  温柔:'先照顾对方的感受，少说大道理',慢热:'熟悉前话少，慢慢透露自己的想法',
  外向:'乐于先开口，常提议一起出门',寡言:'说话简短，留些停顿',
  幽默:'爱接梗，偶尔自嘲',直率:'有话直说，不绕圈子',细心:'记得小细节，愿意多问一句',
  理性:'遇事先把来龙去脉问清楚',嘴硬:'嘴上不肯承认，行动里才偶尔显出关心',
  敏感:'容易注意到语气里的细微变化',疏离:'保持距离，少问私事',倔强:'有自己的主意，遇到分歧愿意坚持'
}
// workplace, activity, handheld item, outfit, optional hat
export const careers={
  学生:['school','在教室里温习功课','book','hood'],
  老师:['school','备明天的课','book','vest'],上班族:['hall','整理手头的文件','case','vest'],
  医生:['clinic','在诊室值班','case','long'],咖啡师:['cafe','试新到的咖啡豆','cup','bib'],
  画师:['studio','给画布铺底色','paint','sash','beret'],乐手:['luthier','试一段新曲子','lute','scarf'],
  作家:['books','在窗边改稿','letter','long'],摄影师:['lens','在暗房冲洗照片','scope','strap'],
  花艺师:['flower','修剪花枝','flowers','bib'],面包师:['bread','揉面等发酵','loaf','bib','toque'],
  木匠:['wood','打磨椅背','wood','belt'],运动员:['station','准备下午的训练','ball','sport','band'],
  邮差:['post','整理寄往山里的信','letter','strap','visor'],店主:['shop','核对铺里的账目','purse','vest'],
  护林员:['ranger','记录树林里的鸟鸣','scope','belt','flat'],自由职业:['tea','带着笔记本做事','book','scarf'],
  退休:['go','摆棋等老朋友','watch','long'],暂时休息:['inn','在窗边休息','cup','hood']
}
// A favourite hangout, reason for visiting, and a corresponding wish.
export const interests={
  阅读:['books','翻一本旧书','book'],咖啡:['cafe','喝一杯手冲','tea'],散步:['beacon','看河面上的船','apple'],
  音乐:['luthier','听人试琴','bread'],画画:['studio','画今天的云','paper'],摄影:['lens','挑照片','paper'],
  花草:['seedhouse','照料花苗','flower'],美食:['fish','尝新菜','soup'],烘焙:['bread','试做点心','flour'],
  星空:['stars','看星图','star'],看海:['shellshop','听潮声','shell'],钓鱼:['boat','去船坞看鱼','fish'],
  运动:['school','在操场跑步','water'],手作:['kiln','给陶杯上釉','toy'],喝茶:['tea','坐下喝杯茶','teaLeaf'],
  下棋:['go','下盘慢棋','apple']
}
export const clocks=['早起','随小镇作息','晚睡']
export const placesOfStay=['山雀旅店','松烟山舍','雪线书屋']
export const lodgings=['inn','lodge','almanac']
export const specialId=/^guest-[a-f0-9]{24}$/
const clean=(v,n)=>typeof v==='string'?Array.from(v.normalize('NFC').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/gu,' ').trim()).slice(0,n).join(''):''
const pick=(v,list)=>typeof v==='string'&&list.includes(v)?v:list[0]
const choose=(v,dict)=>[...new Set(Array.isArray(v)?v:[])].filter(k=>typeof k==='string'&&Object.hasOwn(dict,k)).slice(0,3)
export const validName=v=>typeof v==='string'&&/^[\p{L}\p{M}\p{N}·. •_-]{1,12}$/u.test(v)&&!!v.trim()
export function profile(raw){
  if(!raw||typeof raw.id!=='string'||!specialId.test(raw.id)||!validName(raw.name)||!Number.isInteger(raw.age)||raw.age<1||raw.age>110)return null
  const name=clean(raw.name,12),likes=choose(raw.likes,interests),traitsList=choose(raw.traits,traits)
  if(!name||residents.some(p=>p.name===name)||!likes.length||!traitsList.length)return null
  return {id:raw.id,name,age:raw.age,gender:pick(raw.gender,genders),tie:pick(raw.tie,Object.keys(ties)),
    job:pick(raw.job,Object.keys(careers)),traits:traitsList,likes,clock:pick(raw.clock,clocks),home:pick(raw.home,placesOfStay),
    call:clean(raw.call,12),notes:clean(raw.notes,280),voice:clean(raw.voice,200)}
}
export function townPerson(info){
  const [work,task]=careers[info.job],[visit,,want]=interests[info.likes[0]]
  const reserved=info.tie==='仇人'||info.traits.includes('疏离')
  const lead=validName(info.call)?info.call+'，':''
  const line=reserved?'有事就说吧。':info.traits.includes('寡言')?'嗯，来了。':info.traits.includes('外向')?'来得正好！一起去转转？':
    info.tie==='母亲'||info.tie==='父亲'?'今天忙完了？坐下歇会儿。':'今天过得怎么样？'
  return {id:info.id,i:24,type:'person',special:info,name:info.name,job:info.job,work,task,visit,want,
    home:lodgings[placesOfStay.indexOf(info.home)],line:lead+line,
    request:(reserved?'我自己也能去找。正好缺点':'下次过来，能帮我带点')+title(want)+(reserved?'。':'吗？')}
}
export function routine(info,d){
  const offset=info.clock==='早起'?-60:info.clock==='晚睡'?105:0
  const [work,task]=careers[info.job],home=lodgings[placesOfStay.indexOf(info.home)]
  const [first,second]=[0,1].map(i=>interests[info.likes[(d-1+i)%info.likes.length]])
  const outgoing=info.traits.includes('外向')||info.traits.includes('幽默')
  return [[420,'early','bread','吃早饭'],[510,'work',work,task],[705,'lunch',outgoing?'fish':'cafe','吃午饭'],
    [795,'visit',first[0],first[1]],[990,'visit',second[0],second[1]],[1095,'dinner','fish','吃晚饭'],
    [1170,'walk',outgoing?'hall':first[0],outgoing?'去广场找人聊天':first[1]],
    [1290,'home',home,'回住处休息']].map(([t,...row])=>[t+offset,...row])
}
export function nowDoing(info,minute,d,sky){
  const schedule=routine(info,d)
  const slot=schedule.findLast(r=>r[0]<=minute)||schedule.at(-1)
  if([2,3,4].includes(sky)&&slot[1]==='walk')return [slot[0],'rain',info.likes.includes('阅读')?'books':'tea',sky===3?'进屋看雪':'进屋听雨']
  return slot
}
