// Agenda and overhead art share the same activity codes and 20-unit drawing grid.
// The pale rim leaves the dark ink readable against roofs and night scenery.
const ivory='#fff1c5',blue='#8bd5ed',navy='#5888bd',red='#f06c52',gold='#ffbf46',
  green='#84c87e',mint='#9ce3c4',rose='#ffabaf',wood='#c88d59',violet='#c7a8e6',ink='#352338'
export const activityColors={ivory,blue,navy,red,gold,green,mint,rose,wood,violet}
const path=(d,fill='none')=>'<path d="'+d+'" fill="'+fill+'"/>'
const dot=(x,y,r,c=ivory)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
const art=(fill,shape,lines='',details='')=>({
  fill,shape,lines,details,
  rim:'<path d="'+shape+'" fill="none" stroke="#fff5cc" stroke-width="3.4"/>',
  body:'<g stroke="'+ink+'" stroke-width="1.45">'+path(shape,fill)+
    '<g stroke-width="1.2">'+(lines?path(lines):'')+details+'</g></g>'
})
const steam='M6 6Q4 5 6 3M10 6Q8 4 10 2M14 6Q12 5 14 3'
const cover='M2 4Q6 2 10 5Q14 2 18 4V16Q14 14 10 17Q6 14 2 16Z'
const paper='M4 3H13L16 6V18H4Z'
const ball=(fill,seams)=>art(fill,'M18 10a8 8 0 1 1-16 0a8 8 0 1 1 16 0',seams)
export const icons={
  chat:art(ivory,'M4 3H16Q18 3 18 5V12Q18 14 16 14H10L6 18V14H4Q2 14 2 12V5Q2 3 4 3Z','', [6,10,14].map(x=>dot(x,8.6,.68,ink)).join('')),
  idle:art(green,'M3 13Q1 5 17 2Q19 17 6 16Z','M2 18L13 7M7 13L6 9M10 10L14 11'),
  pin:art(red,'M10 18Q3 11 3 8A7 7 0 1 1 17 8Q17 11 10 18Z','',dot(10,8,2.8,'#fff')),
  friends:art(blue,'M2 17Q2 9 7 9Q12 9 12 17Z','',path('M10 17Q10 10 14 10Q18 10 18 17Z',gold)+dot(14,7,3,gold)+dot(7,6,3.5,blue)),
  walk:art(gold,'M4 3H10L11 9L17 12Q19 13 17 17H3L2 12L4 10Z','M3 14H17M4 6H10M8 9H11M10 11H14',path('M4 3H10V6H4Z',red)),
  run:art(red,'M5 6L8 9L11 6L14 11L18 13V16H5L2 13Z','M3 13L7 14H17M10 9L12 8M11 11L14 10M2 3H8M2 6H3'),
  stairs:art(wood,'M2 13H7V8H12V3H18V17H2Z','M3 9L9 3M5 3H9V7M7 13H18M12 8H18'),
  sleep:art(gold,'M10 2A8.1 8.1 0 1 0 18 12Q11 15 8.4 9Q7 5 10 2Z','M3.8 10Q4.9 11.8 6.4 10',
    '<path d="M6 14Q9 17 13 15" stroke="#fff3a3" stroke-width="1.7"/>'+
    '<path d="M12 2.6H17.5L12 9H17.5" stroke="#39295c" stroke-width="2.1" fill="none"/>'),
  home:art(ivory,'M2 9L10 2L18 9H16V17H4V9Z','M8 17V11H12V17',path('M2 9L10 2L18 9H15L10 5L5 9Z',red)),
  sit:art(wood,'M3 3H17V10H3ZM2 12H18V15H2Z','M3 6H17M5 10V12M15 10V12M4 15V18M16 15V18'),
  shop:art(gold,'M2 8H18L16 17H4Z','M2 10H18M6 8L9 3M14 8L11 3M7 12V15M10 12V15M13 12V15',dot(6,7,2,red)),
  breakfast:art(ivory,'M2 11Q2 6 7 6Q12 1 16 7Q20 11 16 15Q11 18 7 16Q2 16 2 11Z','',dot(10,10,3.6,gold)),
  meal:art(ivory,'M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0','M2 3V8H5V3M3.5 3V17M18 3V17M18 4L16 10H18',dot(10,10,3.8,gold)+path('M8 10L10 12L12 8')),
  soup:art(red,'M2 8H18Q17 15 13 16L12 18H8L7 16Q3 15 2 8Z',steam+'M3 11H17'),
  coffee:art(ivory,'M3 7H14V9Q20 7 17 13Q16 14 13 13Q12 17 8 17Q3 17 3 11Z','M3 18H16M14 9L13 13M6 5Q4 3 7 2M10 5Q8 4 11 2',path('M3 7H14Q11 11 3 8Z',wood)),
  tea:art(mint,'M5 8Q6 5 12 6L14 8Q19 4 18 11L15 14Q14 17 11 17H7Q4 17 4 12L2 7Z','M14 8L15 14M5 8H14M7 5H12M9 5V3',dot(9,12,2,ivory)),
  book:art(ivory,cover,'M10 5V17M4 7L8 8M4 10L8 11M12 8L16 7M12 11L16 10'),
  teach:art(green,'M2 3H18V15H2Z','M4 18L6 15M16 18L14 15M5 11L7 6L9 11M6 9H8M12 6H15M12 9H15',path('M11 13H16V15H11Z',ivory)),
  files:art(blue,'M3 3H9L11 5H17V16H3Z','',path('M2 8H18L16 16H4Z',gold)+path('M5 6V3H13V6',ivory)),
  health:art(ivory,'M4 6H7V3H13V6H16Q18 6 18 8V16Q18 17 16 17H4Q2 17 2 16V8Q2 6 4 6Z','M7 6H13',path('M9 8H11V10H14V13H11V15H9V13H6V10H9Z',red)),
  paint:art(ivory,'M2 11Q2 2 11 2Q19 2 18 9Q18 12 14 11Q10 11 12 15Q12 19 7 17Q2 16 2 11Z','',dot(6,9,1.6,red)+dot(10,6,1.6,blue)+dot(14,7,1.45,gold)+dot(7,13.5,1.4,green)),
  music:art(blue,'M7 5L17 2V14C17 18 11 18 11 15C11 13 13 12 15 13V7L9 9V15C9 19 2 19 2 16Q2 13 7 14Z','M8 7L16 4'),
  write:art(gold,'M3 13L13 3Q15 1 17 4L18 6L7 17L2 18Z','M4 13L7 16M11 5L15 9M6 14L13 7M10 17H18'),
  camera:art(blue,'M2 6H6L8 3H12L14 6H18V16H2Z','M3 9H17',dot(10,11,4,navy)+dot(9,10,1,ivory)),
  flower:art(rose,'M10 5C13-1 20 5 15 8C21 10 16 16 12 12C11 18 4 15 6 11C0 12 1 5 6 6C4 1 10 1 10 5Z','M10 13V18',dot(10,8.5,2.7,gold)+path('M10 17Q13 14 17 15Q15 18 10 17Z',green)),
  loaf:art(gold,'M2 12Q5 2 14 3Q20 4 17 10Q14 17 6 17Q1 17 2 12Z','M6 6L9 10M10 4L13 8M4 10L7 13'),
  hammer:art(blue,'M3 6L7 2L16 5L18 9L12 8L7 18L4 16L9 7L6 6L5 8Z','',path('M9 7L12 8L7 18L4 16Z',wood)),
  ball:ball(gold,'M4 5Q9 8 6 17M12 3Q9 13 17 14M2 11L18 8M8 3L12 17'),
  letter:art(ivory,'M2 4H18V16H2Z','M2 4L10 11L18 4M2 16L8 10M18 16L12 10',dot(10,10,2,red)),
  cash:art(mint,'M2 5H18V15H2Z','M5 9V11M15 9V11',dot(10,10,3,gold)),
  pine:art(green,'M10 2L16 9H14L18 15H12V18H8V15H2L6 9H4Z','M6 9L10 7L14 9M8 15H12'),
  chess:art(ivory,'M8 3H12L11 6H15L13 11L14 14L17 15V18H3V15L6 14L7 11L5 6H9Z','M7 11H13M6 14H14M10 2V6M8 3H12'),
  grain:art(gold,'M10 9Q6 5 10 2Q14 5 10 9Q13 5 17 6Q17 11 10 12Q13 10 17 11Q17 16 10 16Q3 16 3 11Q7 10 10 12Q3 11 3 6Q7 5 10 9Z','M10 8V18'),
  bed:art(blue,'M2 4H5V10H17L18 12V17H15V15H5V17H2Z','M3 12H17',path('M5 10Q7 4 10 10Z',ivory)+path('M10 10V7H16L18 10Z',rose)),
  scope:art(navy,'M2 10L13 3L17 9L5 13Z','M11 5L14 10M10 12L6 18M10 12L14 18M10 12V17',path('M12 4L15 2L18 8L16 10Z',gold)),
  clock:ball(ivory,'M10 4V5M10 8V11L14 12M5 10H4M16 10H15M10 15V16'),
  bee:art(gold,'M3 11Q3 6 10 6Q16 6 17 12L15 15Q6 19 3 11Z','M8 7V16M11 7V16M5 10H6M17 12L19 11',path('M9 6C3 0 12 0 11 6C16 0 20 7 11 7Z',blue)),
  crate:art(wood,'M2 6L10 2L18 6V15L10 18L2 15Z','M2 6L10 10L18 6M10 10V18M6 4L14 8V12'),
  rail:art(red,'M4 4Q4 2 10 2Q16 2 16 4V14H4Z','M7 14L4 18M13 14L16 18M6 16H14',path('M6 5H14V9H6Z',blue)+dot(7,12,1,ivory)+dot(13,12,1,ivory)),
  lantern:art(gold,'M5 6H15L16 8L14 16H6L4 8Z','M7 6V4Q10 0 13 4V6M5 9H15M5 18H15',path('M10 10Q15 16 10 16Q6 15 10 10Z',ivory)),
  bath:art(blue,'M2 10H18L16 16H4Z',steam+'M3 12H17M6 16L5 18M14 16L15 18'),
  boat:art(red,'M2 12H18L15 17H5Z','M10 2V12',path('M9 2L3 10H9ZM12 4L17 10H12Z',ivory)),
  apple:art(red,'M10 7Q17 3 17 10Q17 19 10 17Q3 19 3 10Q3 3 10 7Z','M10 7L9 2M6 9L5 12',path('M10 6Q11 1 16 3Q15 6 10 6Z',green)),
  board:art(blue,'M2 8L4 10L16 6L18 4V8L4 13Z','',dot(7,15,1.65,gold)+dot(15,12,1.65,gold)),
  cocktail:art(rose,'M2 4H18L10 13Z','M10 13V17M6 18H14M5 7H15M11 9L16 2',dot(14,6,1.5,green)),
  cheese:art(gold,'M2 10L13 3L18 8V16H2Z','M2 10L18 8',dot(7,13,1.3,ivory)+dot(13,12,1,ivory)+dot(12,7,1,ivory)),
  pizza:art(gold,'M3 5Q10 0 17 5L10 18Z','M4 8Q10 3 16 8',dot(8,9,1.4,red)+dot(12,11,1.2,red)),
  grill:art(red,'M2 8H18Q15 16 10 14Q4 14 2 8Z',steam+'M8 14L5 18M12 14L15 18M4 10H16'),
  yarn:art(violet,'M17 11a7 7 0 1 1-14 0a7 7 0 1 1 14 0','M5 2L8 5M16 2L13 6M4 8L13 16M7 6L16 13M4 12L9 17M14 5L10 8M16 8L13 10'),
  pot:art(wood,'M6 2H14L13 6Q20 11 14 17H6Q0 11 7 6Z','M7 5H13M4 9H16M4 14H16',path('M5 11L8 13L10 11L12 13L15 11')),
  sheep:art(ivory,'M4 14C0 13 1 8 4 8C3 4 7 2 9 5C11 1 16 3 15 7C20 7 19 14 15 14Z','M6 14V17M13 14V17',path('M7 8L10 9L15 8L14 13Q10 16 8 13Z',wood)+path('M10 11H10.3M13 11H13.2')),
  seed:art(green,'M10 12Q0 12 2 4Q10 4 10 12Q10 3 18 3Q19 11 10 12Z','M10 10V16M6 8L10 12L14 7',path('M3 18Q10 12 17 18Z',wood)),
  ore:art(blue,'M2 13L5 6L11 3L16 6L18 13L11 18L5 16Z','M2 13L9 11L11 3M9 11L11 18M9 11L16 6M5 6L9 11'),
  case:art(wood,'M3 6H17V16H3Z','M7 6V3H13V6M6 6V16M14 6V16M5 16V18M15 16V18',path('M8 9H12V12H8Z',gold)),
  scissors:art(blue,'M4 2L11 10L16 3L12 12L14 14L10 12L6 14L8 11Z','',dot(6,15,2.6,red)+dot(14,15,2.6,red)+dot(10,10,1,ivory)),
  cake:art(rose,'M3 8H17V17H3Z','M3 14H17M10 8V5',path('M3 8Q6 4 10 7Q14 4 17 8V11L13 10L10 12L7 10L3 11Z',ivory)+dot(10,4,1.6,red)),
  dance:art(rose,'M7 2L11 4L9 11Q17 10 18 14Q14 18 3 16Q2 13 7 2Z','M5 7L10 7M4 10L8 10M4 14L17 14M14 2V8M12 5H17'),
  fire:art(red,'M10 2Q16 7 15 10L17 8Q20 18 10 18Q1 17 4 9L6 11Q10 7 10 2Z','',path('M10 10Q16 17 10 17Q5 16 10 10Z',gold)),
  fish:art(blue,'M2 5L7 8Q13 3 18 10Q12 17 7 12L2 15Z','M13 7Q11 10 13 13M7 8V12',dot(15,9.5,.6,ink)),
  waves:art(mint,'M2 11Q6 13 8 7Q13 1 17 9Q10 7 10 12Q13 15 18 12L17 16H3Z','M4 13Q7 15 9 11'),
  radio:art(navy,'M2 6H18V17H2Z','M4 6L13 2M12 10H16M12 13H16',dot(7,11.5,3.2,ivory)+dot(7,11.5,1,red)),
  flag:art(red,'M4 2Q8 5 12 3L18 4L16 8L18 12L12 11Q7 13 4 10Z','M4 2V18'),
  wait:art(blue,'M5 2H15Q15 7 11 10Q15 14 15 18H5Q5 14 9 10Q5 7 5 2Z','M3 2H17M3 18H17M7 6H13',path('M7 16L10 13L13 16Z',gold))
}
const svg=(w,h,body)=>'<svg class="action-art" viewBox="0 0 '+w+' '+h+'" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">'+body+'</svg>'
const arrow=path('M3.5 5.5L9 10L3.5 14.5Z',ink)
export function actionIcon(code,moving=false){
  const {rim,body}=icons[code]||icons.idle
  return moving?svg(30,20,arrow+'<g transform="translate(10 0)">'+rim+body+'</g>'):svg(20,20,rim+body)
}
// Reuse the town's shared SVG definitions. Only the shell widens on a journey.
export const bubbleWidth=moving=>moving?40:32
const use=(name,x=0,y=0)=>'<use href="#mv-bubble-'+name+'" x="'+x+'" y="'+y+'"/>'
export function headIcon(code,moving,visitor=false){
  const w=bubbleWidth(moving)
  return svg(w,32,use((visitor?'sky':'cream')+w)+(moving?use('arrow',3,3):'')+
    use(Object.hasOwn(icons,code)?code:'idle',moving?14:6,3))
}
const jobs={
  学生:'book',老师:'teach',上班族:'files',医生:'health',咖啡师:'coffee',画师:'paint',乐手:'music',作家:'write',摄影师:'camera',
  花艺师:'flower',面包师:'loaf',木匠:'hammer',运动员:'run',邮差:'letter',店主:'cash',护林员:'pine',自由职业:'write',退休:'chess',
  暂时休息:'sit',镇民:'files',磨坊主:'grain',旅店老板:'bed',观星人:'scope',钟楼管理员:'clock',养蜂人:'bee',花匠:'flower',
  图书管理员:'book',杂货店主:'crate',站长:'rail',守塔人:'lantern',厨师:'soup',浴场掌柜:'bath',船工:'boat',果农:'apple',
  滑手:'board',球场看守:'ball',调酒师:'cocktail',奶酪师:'cheese',披萨师:'pizza',烧烤师:'grill',织工:'yarn',
  陶艺师:'pot',牧场工:'sheep',制种师:'seed',矿工:'ore',车夫:'case',裁缝:'scissors',糕点师:'cake',寄卖掌柜:'cash'
}
const rest={
  sit:['sit','坐着歇脚'],nap:['sleep','小睡'],read:['book','看书'],tea:['tea','喝茶'],home:['tea','在民宿喝茶'],
  coffee:['coffee','喝咖啡'],boat:['boat','坐船看风景'],skip:['waves','打水漂'],picnic:['loaf','野餐'],
  bath:['bath','泡温泉'],paint:['paint','写生'],fish:['fish','钓鱼'],lantern:['lantern','提灯散步'],walk:['walk','散步']
}
export const restIcon=act=>actionIcon(rest[act]?.[0])
const events={band:['music','合奏'],teaTable:['tea','品茶'],chess:['chess','下棋'],sketch:rest.paint,dance:['dance','跳舞'],bonfire:['fire','围炉']}
const stationIcons={pick:'shop',pay:'cash',store:'crate',rest:'sit',rinse:'apple',wash:'meal',queue:'wait',prep:'apple',cook:'grill',serve:'meal',empty:'home'}
const scheduled={night:'sleep',sleep:'sleep',early:'breakfast',lunch:'meal',dinner:'soup',shop:'shop',tour:'walk'}
const interests=[
  [/书|读|故事/,'book'],[/手冲|咖啡/,'coffee'],[/温泉/,'bath'],[/棋|对弈/,'chess'],[/茶/,'tea'],[/爵士/,'radio'],[/听人试琴/,'music'],
  [/看鱼/,'fish'],[/船/,'boat'],[/照料花/,'flower'],[/照片/,'camera'],[/陶杯/,'pot'],[/画/,'paint'],[/点心/,'cake'],[/尝新菜/,'meal'],
  [/潮声/,'waves'],[/星图/,'scope'],[/跑步/,'run'],[/球场/,'ball'],[/花车/,'flag'],[/河灯/,'lantern'],[/集/,'shop'],[/走|散步/,'walk'],
  [/歇脚|门厅小聚/,'sit'],[/串门/,'home']
]
export function plannedIcon(p,kind,place,task){
  if(kind==='barista'||kind==='espresso')return 'coffee'
  if(kind==='departure')return 'flag'
  if(place?.type==='game')return place.id==='mini-ramp'?'board':'ball'
  if(kind==='sight')return destinations[place.id]||'pin'
  if(kind==='work')return jobs[p.job]||'files'
  return scheduled[kind]||events[place?.kind]?.[0]||interests.find(([match])=>match.test(task))?.[1]||'idle'
}
const destinations={
  home:'home',farmstead:'home',mill:'grain',school:'book',inn:'bed',stars:'scope',wood:'hammer',bread:'loaf',
  hall:'clock',post:'letter',clinic:'health',bee:'bee',flower:'flower',cafe:'coffee',books:'book',shop:'shop',
  station:'rail',beacon:'lantern',fish:'meal',bath:'bath',boat:'boat',tea:'tea',studio:'paint',go:'chess',
  seedhouse:'seed',lens:'camera',luthier:'music',bluehour:'cocktail',fondue:'cheese',pizzeria:'pizza',quaygrill:'grill',
  board:'files',box:'letter',bench:'sit',apple:'apple',pier:'fish',plot:'seed',stall:'shop',stop:'rail',wild:'flower',
  rack:'hammer',pump:'waves',ferry:'boat',well:'waves',beach:'waves',picnic:'loaf',koi:'fish',parasol:'sit',lamp:'lantern',
  soil:'seed',porch:'letter',coop:'breakfast',fold:'sheep',hive:'bee',press:'apple',glass:'seed',
  orchard:'apple',lode:'ore',grove:'pine',glen:'seed',hayloft:'grain',seedbar:'seed',trade:'shop',parade:'flag',bistro:'meal'
}
function purpose(life,p,to){
  const self=p===life.hero,trip=self?life.appointment:life.company?.person===p?life.company:null
  if(p.lantern)return 'lantern'
  if(trip)return trip.act==='walk'?'friends':rest[trip.act]?.[0]||'friends'
  if(!self){
    if(life.invite===p.id)return 'friends'
    if(p.stage)return stationIcons[p.stage]
    if(p.stroll)return p.phase==='fair'?'lantern':'pin'
    if(p.activity==='tour')return 'pin'
    const code=plannedIcon(p,p.activity,to,p.task)
    if(code!=='idle'&&code!=='walk')return code
  }
  if(!to)return 'flag'
  if(['person','discussion'].includes(to.type))return 'friends'
  if(to.type==='visitor')return 'shop'
  if(to.type==='game')return 'ball'
  if(to.steps)return 'stairs'
  if(to.kind==='bed')return 'sleep'
  if(to.kind==='meal')return 'meal'
  if(to.type==='furniture'&&to.i===2)return 'book'
  return events[to.kind]?.[0]||destinations[to.house?.id||to.kind||to.id]||'flag'
}
export function action(life,p){
  const hero=p===life.hero
  if(life.speaker&&(hero||p===life.speaker))return ['chat',hero?'和'+life.speaker.name+'聊天':'和你聊天']
  if(p.chatter)return ['chat','和'+p.chatter.name+'聊'+p.chatter.topic]
  if(p===life.target)return ['wait','等你走近']
  if(p.walking||p.path?.length||p.flight){
    const to=hero?life.target:p.to
    const verb=p.flight?(p.flight.to>p.flight.from?'上楼':'下楼'):to?.name?'前往'+to.name:'走路'
    if(p.stage&&!p.flight&&life.company?.person!==p&&life.invite!==p.id){
      if(p.stage==='serve')return ['meal','端菜上桌',true]
      if(p.stage==='wash')return ['meal','把碗筷送回水槽',true]
      if(p.stage==='cook')return ['grill','走到灶台前',true]
      if(p.stage==='store'||p.stage==='rinse'&&p.book.errand?.paid)return ['shop','提菜篮回'+to.name,true]
      if(p.stage==='prep'||p.stage==='rinse')return ['apple','去厨房备菜',true]
    }
    if(!hero&&p.stroll&&!p.flight&&life.company?.person!==p)
      return [purpose(life,p,to),to.name+' · '+p.task,true]
    return [purpose(life,p,to),verb,true]
  }
  if(p.lantern)return rest.lantern
  if(p.rest)return rest[p.rest.act]||rest.sit
  if(p.performing&&events[p.performing])return events[p.performing]
  if(hero)return ['idle','驻足']
  if(life.company?.person===p)return ['idle','和你在一起']
  if(life.invite===p.id)return ['wait','等你赴约']
  if(p.stage)return [stationIcons[p.stage],p.task]
  if(p.stroll)return p.phase==='fair'?['lantern','驻足看河灯']:['sit','停下来歇脚']
  if(p.activity==='meet'&&!p.social)return ['wait','等朋友']
  if(p.to?.event&&events[p.to.kind])return events[p.to.kind]
  if(p.activity==='meet'&&p.to?.id==='inn')return ['sit','在门厅小聚']
  return [plannedIcon(p,p.activity,p.to,p.task),p.task||'歇脚']
}
