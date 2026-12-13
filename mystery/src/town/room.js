import {walkingGrid,dist} from './world.js'
import {walk} from './life.js'
import {Art,brass,cream,deep,timber,iron,stone,tint,mix} from './raster.js'
import {pot,crate,seat} from './scenery.js'

const icons={
 bag:'M5 3V1H11V3H9V2H7V3M3 3H13V5H14V14H12V15H4V14H2V5H3ZM5 5V6H11V5ZM5 8V13H11V8ZM6 9H10V12H6Z',
 help:'M4 1H12V2H14V4H15V12H14V14H12V15H4V14H2V12H1V4H2V2H4ZM4 3V4H3V12H4V13H12V12H13V4H12V3ZM6 4H10V5H11V8H9V10H7V8H9V6H7V7H5V5H6ZM7 11H9V12H7Z',
 map:'M1 3H3V2H5V1H6V2H8V3H11V2H13V1H15V13H13V14H11V15H9V14H7V13H5V14H3V15H1ZM3 5V12H5V4H4V5ZM7 4V11H8V12H9V5H8V4ZM11 5V13H12V12H13V4H12V5Z',
 people:'M4 1H9V2H10V7H9V8H4V7H3V2H4ZM5 3V6H8V3ZM3 9H10V10H11V11H12V15H10V12H9V11H4V12H3V15H1V11H2V10H3ZM11 3H14V4H15V8H14V9H12V7H13V5H11ZM13 10H15V12H16V15H14V12H13Z',
 jobs:'M5 1H11V3H14V15H2V3H5ZM6 3V4H10V3ZM4 5V13H12V5H11V6H5V5ZM5 8H11V9H5ZM5 11H9V12H5Z',
 games:'M3 3H13V4H14V6H15V13H12V12H11V11H5V12H4V13H1V6H2V4H3ZM3 6V11H4V9H12V11H13V6H12V5H4V6ZM5 5H6V6H7V7H6V8H5V7H4V6H5ZM9 7H10V8H9ZM11 6H12V7H11Z',
 minus:'M2 7H14V9H2Z',plus:'M2 7H7V2H9V7H14V9H9V14H7V9H2Z',
 focus:'M7 0H9V2H12V3H13V4H14V7H16V9H14V12H13V13H12V14H9V16H7V14H4V13H3V12H2V9H0V7H2V4H3V3H4V2H7ZM5 4V5H4V11H5V12H11V11H12V5H11V4ZM6 6H10V10H6Z',
 on:'M1 6H4V5H5V4H6V3H8V13H6V12H5V11H4V10H1ZM9 5H11V6H12V10H11V11H9V10H10V6H9ZM12 2H13V3H14V5H15V11H14V13H13V14H12V11H13V5H12Z',
 off:'M1 6H4V5H5V4H6V3H8V13H6V12H5V11H4V10H1ZM10 5H12V7H13V5H15V7H14V9H15V11H13V9H12V11H10V9H11V7H10Z',
 sun:'M7 0H9V3H7ZM7 13H9V16H7ZM0 7H3V9H0ZM13 7H16V9H13ZM5 4H11V5H12V11H11V12H5V11H4V5H5ZM2 2H4V4H2ZM12 12H14V14H12ZM12 2H14V4H12ZM2 12H4V14H2Z',
 cloud:'M0 7H2V5H4V3H6V2H10V3H12V5H14V7H16V11H15V12H1V11H0Z',
 rain:'M0 6H2V4H5V2H10V3H12V5H14V6H16V10H0ZM3 11H5V14H3ZM7 12H9V16H7ZM11 11H13V14H11Z',
 snow:'M7 0H9V6H10V5H12V4H14V6H12V7H11V9H12V10H14V12H12V11H10V10H9V16H7V10H6V11H4V12H2V10H4V9H5V7H4V6H2V4H4V5H6V6H7Z',
 moon:'M6 1H9V3H7V7H8V9H10V10H14V12H13V13H11V14H5V13H3V11H2V5H3V3H5V2H6Z'
}
export const icon=(k,c='currentColor')=>'<svg class="px" viewBox="0 0 16 16" fill="'+c+'" fill-rule="evenodd" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
export function face(p){
  const hair=['#633d2d','#87442c','#322728','#b6a593','#51332d'][p.i%5]
  const skin=['#e9ae78','#be784b','#f4c293','#d39058','#f1bc88'][p.i%5]
  const shirt='#'+p.color.toString(16).padStart(6,'0')
  return '<svg viewBox="0 0 20 24" class="face" shape-rendering="crispEdges" aria-hidden="true">'+
    '<path fill="'+hair+'" d="M6 2H14V3H16V5H17V15H3V5H4V3H6Z"/>'+
    '<path fill="'+skin+'" d="M6 6H12V7H15V9H17V12H15V14H13V16H12V19H8V16H7V14H5V12H3V9H5V7H6Z"/>'+
    '<path fill="#362c29" d="M7 9H8V11H7ZM12 9H13V11H12ZM9 13H12V14H9Z"/>'+
    '<path fill="'+shirt+'" d="M7 16H8V17H12V16H13V17H16V18H18V20H19V23H1V20H2V18H4V17H7Z"/>'+
    (p.i%4===0?'<path fill="#efc981" d="M4 2H15V5H18V7H2V5H4Z"/>':'')+'</svg>'
}
function shelves(a,x,y,z,goods){
  a.box(x,y,z,2.2,.62,2.62,timber)
  for(let i=0;i<3;i++){
    a.box(x,y+.42,z+i*.8+.08,2.31,.56,.09,0xce965c)
    for(let j=0;j<6;j++){
      const u=x-1+j*.35,h=z+i*.8+.17,c=a.pick(goods)
      a.box(u,y+.44,h,.26,.33,.41+a.r()*.29,c)
    }
  }
}

// Room coordinates are local. Low walls on the two open sides leave the entrance visible.
const details={
  home:['小灶','窗边的床','收好的果子就放在床脚的篮子里。'],
  mill:['石磨','麦袋','两种麦粒分格收好，靠窗的格子留给今年的新麦。'],
  school:['讲台','课桌','一张纸条从课本里掉下来，上面写着“放学去后街”。'],
  inn:['登记台','客床','楼梯拐角挂着一串木夹子，一路向上就是晒台。'],
  stars:['星图桌','望远镜','镜筒对着北方，镜头边沿刻着北斗七星。'],
  wood:['木工台','料架','细木条刚好够做两根船桨。'],
  bread:['面包柜','砖炉','炉门微微开着，炉膛里还有几点红光。'],
  hall:['办事台','老钟','铜钟每天敲六次。听见第六次，就该去河边看灯了。'],
  post:['寄信处','分信格','最上边一格单独写着“北山”。'],
  clinic:['药柜','诊床','枕边摆着一杯温水，水面漂着一片薄荷叶。'],
  bee:['蜜罐架','蜂箱','蜂王藏在第二层，靠近点能听见翅膀声。'],
  flower:['花台','插花架','刚剪的枝条斜插在浅口罐里，水还是凉的。'],
  cafe:['吧台','窗边座','杯垫上画着小桥，落款是七月。'],
  books:['借书台','书架','书脊的蓝色圆点代表本镇作者。'],
  shop:['柜台','货架','一小格空了，标签上写着“南岸捡来的贝壳”。'],
  station:['售票处','候车椅','最早的一班车正好能赶上北山的日出。'],
  beacon:['灯室','透镜','镜片把窗外的河面切成一小格一小格的蓝。'],
  fish:['点菜台','汤锅','锅边搭着一柄木勺，勺柄给磨得发亮。'],
  bath:['浴池','衣柜','每个格子里都有一双干净的木屐。'],
  boat:['修船台','船架','上面架着一条还没刷桐油的木船。']
}
const bedIds=['home','inn','clinic']
const stopSlots=[[0,-2.65],[3,2.25],[-2.8,1.6],[-2.6,-3],[3,-2.6],[2,3.6],[-2,3.6],[3.68,-.25]]
export function floorPlan(b){
  const [label,side,story]=details[b.id]
  const bath=b.id==='bath'
  const fixtures=[
    {name:label,x:0,y:-.5,z:1.49,w:4.72,d:bath?3.65:1.64,door:{x:0,y:bath?2.21:1.12}},
    {name:side,x:-5.07,y:.05,z:1.54,w:2.21,d:4.45,door:{x:-3.25,y:.16}},
    {name:b.id==='inn'?'上屋顶':'窗边札记',x:5.18,y:.24,z:1.44,w:1.95,d:3.44,door:{x:3.52,y:.55}},
    {name:'出门',x:0,y:5.07,z:.16,w:2.57,d:.63,door:{x:0,y:4.75}}
  ].map((o,i)=>({...o,i,id:'r'+i,type:'furniture'}))
  const blocks=[...fixtures.slice(0,3),{x:0,y:-4.72,w:13,d:1.22},{x:4.93,y:3.84,w:1,d:1}]
  const grid=walkingGrid(8,4,(x,y)=>{
    if(Math.abs(x)>6.1||y< -4.08||y>4.82)return 0
    return !blocks.some(a=>Math.abs(x-a.x)<a.w*.5+.31&&Math.abs(y-a.y)<a.d*.5+.31)?1:0
  })
  return {grid,fixtures,story}
}
function bed(a,x,y,c){
  a.box(x,y,.12,2.12,4.25,.49,timber)
  a.box(x,y,.63,2.12,4.21,.28,cream)
  a.box(x,y+.62,.93,2.1,2.83,.19,c)
  for(let j=0;j<3;j++)a.box(x,y+1.24+j*.26,1.13,2.06,.09,.02,cream)
  a.box(x,y-1.4,.93,1.73,.8,.19,0xfff7d9)
}
function detailsAtLeft(a,b){
  const {id,roof:c}=b,x=-5.07,y=.05
  if(bedIds.includes(id))return bed(a,x,y,id==='clinic'?0x8fb6ad:c)
  if(['cafe','school','station'].includes(id)){
    seat(a,x,-1.42);seat(a,x,1.84)
    a.round(x,y,0,.16,.82,timber,8);a.round(x,y,.83,1,.14,0xbf935b)
    a.round(x,y,.98,.28,.34,cream);return
  }
  if(id==='stars'||id==='beacon'){
    a.round(x,0,0,.52,.32,iron);a.round(x,0,.3,.137,1.4,brass)
    for(let j=0;j<13;j++)a.round(x,j*.18-.98,2.15-j*.07,j<2?.48:.36,.51,j%4?iron:brass)
    a.tuft(x,1.24,1.56,.33,0x568489,.02);return
  }
  if(id==='bread'||id==='fish'){
    a.box(x,0,0,2,3,1.14,0x99573a);a.box(x,0,1.13,2.14,3.13,.17,iron)
    a.box(x+1,0,.19,.07,1.8,.74,deep)
    for(let i=-2;i<=2;i++)a.tuft(x+1,.24*i,.4,.17,0xff9433,.25,1.4)
    if(id==='fish'){a.round(x,0,1.35,.69,.78,iron);a.round(x,0,2.15,.57,.07,brass)}
    else for(let j=-1;j<=1;j++)a.tuft(x,j,1.46,.39,brass,.14,.65)
    return
  }
  if(id==='mill'||id==='wood'||id==='boat'){
    for(let j=0;j<4;j++){
      if(id==='mill')a.round(x,j-1.5,0,.51,1.03,0xc29c5a,8,.36)
      else crate(a,x,j-1.5,.1,.96)
    }
    if(id==='boat')for(let j=-8;j<=8;j++)a.box(x,y+j*.24,1.05,.35+1.54*(1-(j/8)**2),.24,.24,0xaf723e)
    return
  }
  for(let j=-1;j<=1;j++){
    a.box(x,j*1.44,0,1.94,1.35,1.15,timber)
    if(['bee','hall'].includes(id)){
      a.box(x,j*1.44,1.15,1.91,1.35,.93,0xd4923e)
      a.box(x+1,j*1.44,1.47,.11,.32,.24,iron)
    }else if(id==='flower')pot(a,x,j*1.44,1.19,[0xd24536,0xf2b446,cream][j+1])
    else for(let k=0;k<5;k++)a.box(x,j*1.44-.51+.25*k,1.18,.87,.21,.51+a.r()*.43,a.pick([c,0x456264,brass,cream]))
  }
}
function makeRoom(b,fixtures){
  const a=new Art(380,248,147,b.i+1041),{id,roof:c}=b
  const stocks=[c,b.wall,0x56806b,0xb05839,0xe1a249,cream]
  a.box(0,0,-.45,13.5,10.84,.45,timber)
  for(let i=0;i<24;i++){
    const y=-5.16+i*.45
    a.box(0,y,-.01,13.46,.43,.023,tint(id==='bath'?0x967f72:0xb9895e,.9+.22*a.r()))
    for(let j=-2;j<=2;j++)a.box(j*3.1+i%2*1.4-.8,y,.014,.036,.41,.013,timber)
  }
  a.box(-6.6,0,0,.31,10.73,4.06,b.wall);a.box(0,-5.24,0,13.37,.31,4.06,b.wall)
  for(const h of [.06,3.94]){
    a.box(-6.58,0,h,.38,10.78,.25,timber);a.box(0,-5.23,h,13.41,.36,.25,timber)
  }
  for(let j=0;j<3;j++){
    const y=j*3.44-3.53
    a.box(-6.39,y,1,.14,2.25,2.48,timber)
    a.box(-6.26,y,1.13,.11,2.05,2.14,0x94c6c6)
    a.box(-6.16,y,1.15,.11,.12,2.2,cream);a.box(-6.16,y,2.23,.12,2.05,.12,cream)
    a.box(-6.18,y,.93,.51,2.31,.17,timber)
  }
  for(let j=-2;j<=2;j++)shelves(a,j*2.54,-5,.19,stocks)
  a.box(.14,1.1,.03,6.85,5.6,.02,c);a.box(.14,1.1,.05,6.45,5.2,.013,mix(c,cream,.54))
  a.box(.14,1.1,.07,6.13,4.87,.014,mix(c,cream,.17))
  for(let i=-3;i<=3;i++)a.box(i*.81,3.14,.09,.35,.16,.01,cream)
  a.id=301
  if(id==='bath'){
    for(let j=0;j<3;j++)a.round(0,-.5,.12+.24*j,2.16-.12*j,.24,stone,14)
    a.round(0,-.5,.86,1.78,.029,0x70c2b7,14)
  }else{
    a.box(0,-.5,.09,4.52,1.47,1.09,timber)
    for(let j=-4;j<=4;j++)a.box(j*.48,.236,.2,.42,.09,.84,0x95694b)
    a.box(0,-.5,1.16,4.76,1.64,.17,0xd4a46a)
    for(let j=-2;j<=2;j++){
      const u=j*.83
      if(id==='flower')pot(a,u,-.51,1.34,a.pick(stocks))
      else if(id==='bread')a.tuft(u,-.51,1.56,.34,brass,.08,.72)
      else if(id==='mill')a.round(u,-.51,1.35,.42,.36,stone)
      else if(['bee','cafe','fish','clinic','home'].includes(id))a.round(u,-.51,1.35,.23,.55,id==='bee'?brass:a.pick(stocks))
      else a.box(u,-.54,1.35,.71,.83,.06+a.r()*.29,a.pick(stocks))
    }
  }
  a.id=302;detailsAtLeft(a,b)
  a.id=303
  if(id==='inn'){
    for(let i=0;i<7;i++)a.box(5.19,1.64-i*.42,0,1.85,.42,.4*(i+1),i%2?timber:0x995d3d)
  }else{
    a.box(5.18,.24,0,1.65,2.82,.94,timber)
    a.box(5.18,.24,.94,1.85,2.99,.17,0xd1a572)
    a.box(5.17,.25,1.11,1.19,.92,.12,cream)
    a.box(5.18,.25,1.25,.075,.86,.01,timber)
    pot(a,5.18,-.71,1.12)
  }
  a.id=0;pot(a,4.93,3.84,.01)
  for(const i of [-1,1]){
    a.box(i*4.12,5.27,0,5.16,.27,.36,timber)
    a.box(i*1.53,5.22,0,.22,.28,1.31,0x855439)
  }
  a.id=304;a.box(0,5.05,.02,2.77,1.05,.11,0xd4bd8e)
  a.box(0,5.72,-.32,2.98,.47,.27,stone)
  return a.finish()
}

export class Interior{
  constructor(life,b,restored){
    this.life=life;this.s=life.s;this.house=b
    Object.assign(this,floorPlan(b))
    this.art=makeRoom(b,this.fixtures)
    this.hero={...life.hero,...this.grid.closest(restored||{x:0,y:4.26}),path:[],walking:false,yaw:-1.6}
    this.people=[]
    this.sync()
    this.persist()
  }
  persist(){this.s.interior={id:this.house.id,x:this.hero.x,y:this.hero.y}}
  sync(){
    const present=this.life.people.filter(p=>p.to===this.house&&(p.inside||p===this.life.guest||p===this.life.speaker))
    const slots=new Set()
    this.people=present.map((p,i)=>{
      const old=this.people.find(q=>q.person===p)
      let n=old?.slot??(i%stopSlots.length)
      for(let j=0;j<stopSlots.length&&slots.has(n);j++)n=(n+1)%stopSlots.length
      slots.add(n)
      const [x,y]=stopSlots[n]
      return {...p,...this.grid.closest({x,y}),slot:n,inside:false,person:p,yaw:1.06,walking:false,step:0}
    })
  }
  get targets(){return [...this.fixtures,...this.people]}
  visit(t){
    const actor=t.type==='person'?this.people.find(p=>p.id===t.id):null
    this.target=actor||t
    this.life.guest=actor?.person
    const goal=actor?{x:actor.x,y:actor.y+.96}:t
    this.hero.path=this.grid.route(this.hero,goal)
  }
  update(dt,dx,dy){
    this.life.stepTown(dt);this.sync()
    const h=this.hero
    if(dx||dy){
      const k=dt*4.15/Math.max(1,Math.hypot(dx,dy)),n=Math.ceil(dt*32)||1
      this.target=null;h.path=[];h.walking=true;h.yaw=Math.atan2(dy,dx);h.step+=4.15*dt
      for(let i=0;i<n;i++){
        if(this.grid.canWalk(h.x+dx*k/n,h.y))h.x+=dx*k/n
        if(this.grid.canWalk(h.x,h.y+dy*k/n))h.y+=dy*k/n
      }
      if(h.y>4.61&&Math.abs(h.x)<1.35&&dy>0)return this.fixtures[3]
    }else walk(h,dt*4.65)
    this.persist()
    if(this.target&&!h.path.length){
      const t=this.target;this.target=null;h.walking=false
      if(t.type&&dist(h,t.door||t)>1.7)return {type:'blocked'}
      h.yaw=Math.atan2(t.y-h.y,t.x-h.x)
      return t
    }
  }
}
