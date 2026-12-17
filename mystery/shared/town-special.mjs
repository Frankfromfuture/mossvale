// The simulation uses known places and actions. Keep the player's own words
// separately for the editor, display and the user message in a conversation.
import {guestHouses} from './town-visitors.mjs'
import {items,residents,title,voices,workLines} from './town-residents.mjs'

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
  退休:['go','摆棋等老朋友','watch','long'],暂时休息:['inn','在窗边休息','cup','hood'],
  镇民:['hall','整理街坊登记簿','book','vest'],
  磨坊主:['mill','筛麦子','sack','bib','flat'],旅店老板:['inn','整理客房','keys','vest'],
  观星人:['stars','校准望远镜','scope','long'],钟楼管理员:['hall','校钟','watch','vest'],
  养蜂人:['bee','照看蜂箱','sack','bib'],花匠:['flower','剪花枝','flowers','bib'],
  图书管理员:['books','整理书架','book','vest'],杂货店主:['shop','理货','purse','vest'],
  站长:['station','核对时刻表','watch','vest','visor'],守塔人:['beacon','检查航标灯','scope','long'],
  厨师:['fish','熬鱼汤','loaf','bib','toque'],浴场掌柜:['bath','清点浴巾','keys','vest'],
  船工:['boat','修补船板','wood','belt'],果农:['shop','分拣鲜果','apple','bib'],
  滑手:['school','练滑板','ball','sport','band'],球场看守:['station','清点球具','ball','sport'],
  调酒师:['bluehour','调制黑醋栗特饮','cup','vest'],奶酪师:['fondue','调配两种山地奶酪','loaf','bib','toque'],
  披萨师:['pizzeria','照看砖窑火候','loaf','bib','toque'],烧烤师:['quaygrill','炭烤鳟鱼','loaf','bib','toque'],
  织工:['loom','织山纹披肩','wood','sash'],陶艺师:['kiln','给陶盘上釉','paint','bib'],
  牧场工:['dairy','给小羊添草料','sack','belt'],制种师:['nursery','分装菜种','flowers','bib'],
  矿工:['forge','分拣铜矿石','sack','belt','flat'],车夫:['station','运送行李','case','strap'],
  裁缝:['cloth','裁剪蓝靛布','linen','sash'],糕点师:['bread','烤蜂蜜麦饼','loaf','bib','toque'],
  寄卖掌柜:['oven','过秤记账','purse','vest']
}
// A favourite hangout, reason for visiting, and a corresponding wish.
export const interests={
  阅读:['books','翻一本旧书','book'],咖啡:['cafe','喝一杯手冲','tea'],散步:['beacon','看河面上的船','apple'],
  音乐:['luthier','听人试琴','bread'],画画:['studio','画今天的云','paper'],摄影:['lens','挑照片','paper'],
  花草:['seedhouse','照料花苗','flower'],美食:['fish','尝新菜','soup'],烘焙:['bread','试做点心','flour'],
  星空:['stars','看星图','star'],看海:['shellshop','听潮声','shell'],钓鱼:['boat','去船坞看鱼','fish'],
  运动:['school','在操场跑步','water'],手作:['kiln','给陶杯上釉','toy'],喝茶:['tea','坐下喝杯茶','teaLeaf'],
  下棋:['go','下盘慢棋','apple'],闲逛:['beacon','沿着河岸走走','apple']
}
export const clocks=['早起','随小镇作息','晚睡']
// Keep former addresses readable. The editor only offers vacant private homes.
export const homes={
  inn:'山雀旅店',lodge:'松烟山舍',almanac:'雪线书屋',school:'杉树小学',bath:'暖泉浴场',bee:'蜂蜜小院',
  bread:'麦穗面包房',books:'旧河图书馆',station:'东门车站',clinic:'白桦诊所',flower:'铃兰花铺',
  cafe:'桥头咖啡馆',shop:'三桥杂货店',beacon:'白石灯塔',fish:'鲈鱼食堂',boat:'小舟船坞',
  mill:'风车磨坊',stars:'北山天文台',wood:'榉木工坊',hall:'钟楼市政厅',post:'青鸟邮局',
  nursery:'青穗种行',go:'松下棋社',studio:'云影画室',cloth:'蓝靛服装店',ranger:'北岭护林站',
  sugar:'枫糖作坊',fieldlab:'蕨叶标本所',jamhouse:'杏色果酱屋',forge:'溪铁铺',sawyer:'锯木场',seedhouse:'春芽花房',
  ice:'海盐冰室',shellshop:'潮音贝铺',tea:'泉水茶寮',nets:'鱼篓工坊',dairy:'白绒牧社',loom:'风纹织坊',
  herbal:'百草香铺',luthier:'山谷琴行'
}
export const residentHomes=Object.keys(homes).filter(id=>!guestHouses.includes(id))
export const placesOfStay=Object.values(homes)
export const lodgings=Object.keys(homes)
export const specialId=/^guest-[a-f0-9]{24}$/
const clean=(v,n)=>typeof v==='string'?Array.from(v.normalize('NFC').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/gu,' ').trim()).slice(0,n).join(''):''
const pick=(v,list)=>typeof v==='string'&&list.includes(v)?v:list[0]
const choose=(v,dict)=>[...new Set(Array.isArray(v)?v:[])].filter(k=>typeof k==='string'&&Object.hasOwn(dict,k)).slice(0,3)
export const validName=v=>typeof v==='string'&&/^[\p{L}\p{M}\p{N}·. •_-]{1,12}$/u.test(v)&&!!v.trim()
export const detailLimits={tie:30,features:120,traits:100,likes:100,job:40,clock:60,home:50}
export const storyLimits={relationship:100,background:160,reaction:100,values:100,greeting:80}
const originals=new Map(residents.map(p=>[p.id,p]))
export const original=id=>originals.get(id)
export function residentDraft(p){
  const base=original(p.id),v=voices[base.name]
  const details={tie:'街坊',features:'',traits:v.traits,likes:'',job:base.job,clock:'随小镇作息',home:homes[p.home||base.home]}
  return {id:p.id,name:base.name,age:null,gender:'不设定',call:'',notes:'',voice:v.speech,details,
    background:v.habit,greeting:base.line,relationship:'',reaction:'',values:'',look:{},...interpret(details)}
}
const aliases={
  母亲:/妈妈|老妈|养母/,父亲:/爸爸|老爸|养父/,祖辈:/爷爷|奶奶|外公|外婆/,兄弟姐妹:/哥哥|姐姐|弟弟|妹妹/,
  好朋友:/好友|挚友|发小|闺蜜|死党/,伴侣:/爱人|丈夫|妻子|男友|女友|恋人/,仇人:/死对头|宿敌/,暗恋的人:/暗恋|单恋/,
  寡言:/话少|不爱说话|沉默/,外向:/活泼|健谈|开朗|热情/,慢热:/害羞|内向|腼腆/,幽默:/搞笑|风趣|爱开玩笑/,细心:/细致|体贴/,
  阅读:/看书|读书|小说|图书/,音乐:/弹琴|吉他|唱歌|听歌|钢琴/,摄影:/拍照|拍摄|拍片|相机|胶片/,
  画画:/绘画|素描|水彩|速写/,花草:/种花|养花|花园|园艺/,烘焙:/做蛋糕|烤面包/,手作:/手工|陶艺|陶瓷|编织/,
  运动:/跑步|游泳|打球|健身|骑行/,星空:/观星|星星|天文/,散步:/散心|漫步|遛狗/,喝茶:/品茶|泡茶/,下棋:/围棋|象棋/,
  医生:/医师|护士|护理|大夫|医院|诊所/,老师:/教师|教授|任教|教书/,学生:/在读|读研|研究生/,画师:/画家|插画|绘师/,
  乐手:/音乐人|琴师|歌手|乐队/,作家:/作者|写作|编辑|写手/,花艺师:/花匠|园丁|花店/,面包师:/甜点师|烘焙师/,
  摄影师:/摄像师|摄影工作/,木匠:/木工/,店主:/开店|店长|店员/,咖啡师:/咖啡店|咖啡馆/,邮差:/邮递员/,
  早起:/早睡|晨型|清晨|[四五六456]点起/,晚睡:/熬夜|夜猫|晚起|夜班|凌晨|夜里|睡得晚/,
  松烟山舍:/山舍|山里|山上|山脚|山间|木屋/,雪线书屋:/书屋|书店|雪线|图书馆/,山雀旅店:/旅店|旅馆|客栈/
}
function match(text,keys){
  if(keys.includes(text))return [text]
  const hits=[]
  for(const key of keys){
    const i=text.indexOf(key),j=aliases[key]?text.search(aliases[key]):-1
    const at=i<0?j:j<0?i:Math.min(i,j)
    if(at>=0&&!/(?:不爱|不喜欢|讨厌|不是|不再|不|没)$/.test(text.slice(0,at)))hits.push([key,at])
  }
  return hits.sort((a,b)=>a[1]-b[1]).map(([key])=>key)
}
export function interpret(details){
  const likes=match(details.likes,Object.keys(interests))
  return {tie:match(details.tie,Object.keys(ties))[0]||'',job:match(details.job,Object.keys(careers))[0]||'镇民',
    traits:match(details.traits,Object.keys(traits)),likes:likes.length?likes:['闲逛'],
    clock:match(details.clock,clocks)[0]||'随小镇作息',home:match(details.home,placesOfStay)[0]||placesOfStay[0]}
}
export function editDetails(p){
  if(p?.details)return {...p.details}
  return Object.fromEntries(Object.keys(detailLimits).map(k=>[k,Array.isArray(p?.[k])?p[k].join('、'):p?.[k]||'']))
}
// Older character sheets store the display name of the residence, not its lot ID.
const residence=name=>name==='蓝靛染坊'?homes.cloth:name
export function profile(raw){
  if(!raw||typeof raw.id!=='string'||!validName(raw.name))return null
  const resident=original(raw.id)
  if(!resident&&!specialId.test(raw.id))return null
  if(raw.age!==null&&(!Number.isInteger(raw.age)||raw.age<1||raw.age>110))return null
  const name=clean(raw.name,12)
  if(!name||residents.some(p=>p!==resident&&p.name===name))return null
  const base={id:raw.id,name,age:raw.age,gender:pick(raw.gender,genders),
    call:clean(raw.call,12),notes:clean(raw.notes,280),voice:clean(raw.voice,200)}
  for(const [k,n] of Object.entries(storyLimits))base[k]=clean(raw[k],n)
  if(!resident&&typeof raw.errand==='string'&&Object.hasOwn(items,raw.errand))base.errand=raw.errand
  if(raw.details&&typeof raw.details==='object'&&!Array.isArray(raw.details)){
    const details=Object.fromEntries(Object.entries(detailLimits).map(([k,n])=>[k,clean(raw.details[k],n)]))
    details.home=residence(details.home)
    if(resident&&!placesOfStay.includes(details.home))return null
    return {...base,details,...interpret(details)}
  }
  if(resident)return null
  const likes=choose(raw.likes,interests),traitsList=choose(raw.traits,traits)
  if(!likes.length||!traitsList.length)return null
  return {...base,tie:pick(raw.tie,Object.keys(ties)),job:pick(raw.job,Object.keys(careers)),traits:traitsList,
    likes,clock:pick(raw.clock,clocks),home:pick(residence(raw.home),placesOfStay)}
}
export function townPerson(info){
  const base=original(info.id)
  const [work,task]=careers[info.job],[visit,,preferred]=interests[info.likes[0]]
  const want=base?.want||info.errand||preferred
  const reserved=info.tie==='仇人'||info.traits.includes('疏离')
  const lead=validName(info.call)?info.call+'，':''
  const line=reserved?'有事就说吧。':info.traits.includes('寡言')?'嗯，来了。':info.traits.includes('外向')?'来得正好！一起去转转？':
    info.tie==='母亲'||info.tie==='父亲'?'今天忙完了？坐下歇会儿。':'今天过得怎么样？'
  const usualJob=base&&(!info.details.job||info.details.job===base.job)
  const usualVisit=base&&!info.details.likes
  const greeting=reserved&&info.greeting===base?.line?line:info.greeting||line
  return {id:info.id,i:base?.i??residents.length,type:'person',profile:info,name:info.name,job:info.details?.job||base?.job||info.job,
    work:usualJob?base.work:work,workTask:usualJob?workLines[base.i]:task,
    visit:usualVisit?base.visit:visit,want,
    home:lodgings[placesOfStay.indexOf(info.home)],line:lead+greeting,
    request:base?.request||(reserved?'我自己也能去找。正好缺点':'下次过来，能帮我带点')+title(want)+(reserved?'。':'吗？')}
}
export const timeOffset=clock=>clock==='早起'?-60:clock==='晚睡'?105:0
export function routine(info,d){
  const offset=timeOffset(info.clock)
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
