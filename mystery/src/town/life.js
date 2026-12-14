import {landScale,districtPoint,rooms,roomAt,byId,objects,fields,closest,route,dist,clamp,mod,canWalk,random} from './world.js'
export const weather=['晴天','多云','阵雨','落雪','雷雨','海雾']
export const raining=sky=>sky===2||sky===4
export const shelter=sky=>sky===3||raining(sky)
export const clock=t=>[Math.floor(mod(t,1440)/60),Math.floor(mod(t,60))].map(i=>String(i).padStart(2,'0')).join(':')
export const items={
 apple:['苹果',3,'苹果树、果园接苹果'],wheat:['小麦',3,'菜圃、三桥杂货店'],flour:['面粉',5,'风车磨坊'],bread:['面包',7,'麦穗面包房'],
 tea:['咖啡',5,'桥头咖啡馆'],flower:['鲜花',4,'河岸花丛、铃兰花铺'],herb:['薄荷',4,'薄荷丛、白桦诊所'],honey:['蜂蜜',5,'蜂蜜小院'],
 fish:['河鱼',7,'河湾垂钓、河鲜摊'],soup:['鱼汤',11,'鲈鱼食堂'],wood:['木料',4,'木料堆、榉木工坊'],paper:['明信片',3,'青鸟邮局'],
 book:['故事书',4,'旧河图书馆'],seed:['麦种',1,'果蔬摊、三桥杂货店'],water:['清水',1,'石井、手压水泵'],shell:['贝壳',5,'椰湾潮间带、河道划艇、小舟船坞'],
 star:['星图',6,'北山天文台'],jam:['苹果酱',9,'河畔小屋'],teaLeaf:['薄荷茶',7,'白桦诊所'],toy:['木船',10,'榉木工坊']
}
export const title=k=>items[k]?.[0]||k
export const residents=[
 ['石叔','磨坊主','mill','bread','bread','第一袋新麦磨出来，总要留一捧做酵头。','想尝尝阿梨今天烤的面包，能替我捎一个吗？',0x97603b],
 ['小陶','老师','school','books','book','今天教孩子们量影子。大家都挑了钟楼，没人肯量自己。','学校缺一本能读给一年级听的故事书。',0x377b74],
 ['方婶','旅店老板','inn','bath','flower','要住阁楼吗？天一亮，燕子就贴着窗子飞。','有对新婚夫妇傍晚到，想给床头添朵花。',0x9f4151],
 ['林遥','观星人','stars','beacon','tea','满月适合散步。要找暗星，得挑没月亮的夜晚。','今晚要守一夜的望远镜，想喝杯咖啡提神。',0x4b547c],
 ['陈榫','木匠','wood','boat','wood','木头也有脾气。顺着年轮推刨子，声音就变轻了。','西桥有块板松了，帮我带一份木料来吧。',0x9d5231],
 ['阿梨','面包师','bread','mill','flour','黑麦那炉刚出。掰开闻闻，有股烤坚果味。','明早要多做二十个小圆面包，还差一袋面粉。',0xe78737],
 ['闻舟','钟楼管理员','hall','post','paper','镇上几只表都比钟楼快半分。大家怕赶不上车。','想给搬去海边的朋友寄张镇上的明信片。',0x4c6852],
 ['小满','邮差','post','station','apple','邮袋最沉的日子？每个月发杂志那天。','爬完北坡我就想吃个酸脆的苹果。',0x286388],
 ['顾宁','医生','clinic','flower','herb','桥边那条小路很适合饭后走一圈，来回刚好。','药柜只剩半把干叶子，有新鲜薄荷吗？',0xd4d9cf],
 ['岑爷爷','养蜂人','bee','mill','flower','离开花丛的蜜蜂会绕两个圈。你看，它在认路。','想看看南岸的花开到哪一步了，带一枝来吧。',0xdaa035],
 ['夏青','花匠','flower','bee','water','花茎斜着剪，放水里能多挺两天。','窗边这盆铃兰渴了，能帮我打壶水吗？',0xa64962],
 ['乔木','咖啡师','cafe','fish','honey','今天这壶带点橘皮味。等凉一点更明显。','冰咖啡换个配方试试，正好缺一罐蜂蜜。',0x654338],
 ['苏页','图书管理员','books','school','star','窗边那张椅子一直空着，太阳到三点才照过去。','孩子们总问北斗在哪，借我张星图好不好？',0x5a7192],
 ['钱多','杂货店主','shop','post','wheat','货架上有个小抽屉，专放客人落下的纽扣。','下回进货想对对麦粒大小，帮我带一把小麦。',0xc4523b],
 ['老路','站长','station','inn','teaLeaf','列车进站以前，铁轨会先响。','昨天喊站名喊哑了，想喝杯薄荷茶。',0x304866],
 ['南星','守塔人','beacon','stars','soup','夜里河面黑得很，只有桥上的灯看着像星星。','换班时想喝口热的，帮我捎碗鱼汤吧。',0xdd6b3e],
 ['鱼伯','厨师','fish','boat','fish','小鱼先煎再下锅，汤就白了。','今天客人多，厨房还缺一条河鱼。',0x458e96],
 ['温棠','浴场掌柜','bath','clinic','herb','靠窗那个池子水浅，傍晚能看见燕子喝水。','想试一池薄荷浴，帮我摘一把嫩叶吧。',0x8665a1],
 ['阿汀','船工','boat','wood','toy','风从东边来时，贴着北岸划最省力。','妹妹过生日，想送她一条巴掌大的木船。',0x336067],
 ['果果','果农','home','bee','jam','苹果转半圈再摘，明年枝头还会结果。','想尝尝今年头一锅苹果酱，家里有吗？',0xb8433a],
 ['冬仔','滑手','school','station','shell','半管边上那道白印是我练了两周才滑出来的。','打算拿贝壳给滑板做个挂件。',0x47733a],
 ['七月','画师','inn','books','tea','老桥一到傍晚就变成粉红色，你留意过吗？','再画十分钟就收笔，来杯咖啡刚刚好。',0xdd9c42],
 ['莫笛','乐手','hall','cafe','bread','码头那四口钟，敲得好能跟汽笛和声。','排练赶不上吃饭，给我留个面包吧。',0x8a3740],
 ['周圆','球场看守','station','school','apple','刮风时把球打低一点，过网就好。','跟孩子们跑了一下午，嘴里干得能冒火，来个苹果吧。',0x2d84a2]
].map(([name,job,work,visit,want,line,request,color],i)=>({i,name,job,work,visit,want,line,request,color,type:'person',id:'p'+i,
  home:['inn','home','bath','bee','inn','home','books','station','clinic','bee','flower','cafe','books','shop','station','beacon','fish','bath','boat','home','inn','home','inn','shop'][i]}))
const workLines=['筛麦子','备课','换床单','擦镜片','修椅子','揉面','校钟','分信','整理药柜','照看蜂箱','剪花枝','煮咖啡','给书贴签','理货','查时刻表','擦灯罩','洗菜','叠毛巾','补船缝','挑果子','练滑板','画速写','排练','捡球']
const stops=objects.filter(o=>['stall','pier','spring','bench','apple','board','wild','cat','park','duck','picnic','kite'].includes(o.kind))
export const fresh=()=>({minutes:8*60+24,mode:-1,wallet:28,bag:{seed:2,apple:2,bread:1},hero:{x:0,y:2},hearts:{},favours:{},used:{},plots:{},records:{},log:[],lamps:{},festival:false,speed:1,sound:true})
const blank=()=>({path:[],yaw:1,walking:false,step:0})
export const pathTo=(a,b)=>{a.path=route(a,b);a.walking=!!a.path.length}
export function walk(a,amount){
  a.walking=!!a.path.length
  while(a.path.length&&amount>0){
    const p=a.path[0],d=dist(a,p)
    if(d<.0001){a.path.shift();continue}
    const step=Math.min(d,amount)
    a.yaw=Math.atan2(p.y-a.y,p.x-a.x)
    a.x+=(p.x-a.x)*step/d;a.y+=(p.y-a.y)*step/d;a.step+=step;amount-=step
    if(step>=d)a.path.shift()
  }
}
export const jobsDone=s=>Object.values(s.favours).filter(n=>n===2).length
export const climate=(s,min=s.minutes)=>s.mode>=0?s.mode:[1,5,0,1,2,0,1,0,0,1,3,1,0,1,4,2][Math.floor(min/180)%16]
export const day=s=>Math.floor(s.minutes/1440)+1
export function plan(s,p){
  const h=mod(s.minutes-p.i%6*6,1440)/60,storm=shelter(climate(s))
  if(h<5.7||h>=21.4)return ['home','回家休息',byId[p.home]]
  if(s.festival&&h>=18&&!storm)return ['fair','参加灯会',objects[0]]
  if(h<7)return ['early','吃早饭',byId[p.i%2?'bread':'cafe']]
  if(storm)return ['rain','进屋避'+(raining(climate(s))?'雨':'雪'),h>17?byId[p.visit]:byId[p.work]]
  if((p.i>=20&&h>=8&&h<11.5)||h>=15.4&&h<17&&p.i%3===0){
    const game=fields[(day(s)+p.i+Math.floor(h/2))%fields.length]
    return ['play','去'+game.name,game]
  }
  if(h>=11.5&&h<13)return ['lunch','吃午饭',byId[['cafe','fish','inn','bread'][p.i%4]]]
  if(h<15.4&&!(p.i%4===1&&h>9&&h<10))return ['work',workLines[p.i],byId[p.work]]
  if(h<17.5)return ['visit','串门',byId[p.visit]]
  if(h<19)return ['dinner','吃晚饭',byId[['fish','home','inn','cafe'][p.i%4]]]
  return ['walk','散步',stops[p.i%stops.length]]
}
export class Life {
  constructor(data){
    this.s={...fresh(),...data};const s=this.s
    this.r=random(309+day(s))
    const saved=s.interior,room=rooms.find(r=>r.house.id===saved?.id)
    const outside=data?.hero&&!data.mapScale?districtPoint(s.hero.x,s.hero.y):s.hero
    s.mapScale=landScale
    const start=room&&Number.isFinite(saved.x)&&Number.isFinite(saved.y)?room.world(saved):outside
    this.hero={...blank(),...(canWalk(start.x,start.y)?{x:start.x,y:start.y}:closest(start)),color:0xed4c29,i:25}
    this.locate()
    this.people=residents.map(p=>{
      const target=plan(s,p)[2].door||plan(s,p)[2]
      const start=p.i%3===0?target:stops[(p.i*3+1)%stops.length]
      return {...p,...closest({x:start.x+this.r()*2-1,y:start.y+this.r()*2-1}),...blank(),wait:0,social:0,inside:false}
    })
    this.routeNPCs(true)
    for(const p of this.people)if(p.phase==='home'){Object.assign(p,closest(p.destination));p.path=[];p.inside=true;p.walking=false}
  }
  record(msg){
    const s=this.s
    s.log.unshift({t:clock(s.minutes),d:day(s),msg});s.log.length=Math.min(s.log.length,20)
  }
  add(k,n=1){
    this.s.bag[k]=(this.s.bag[k]||0)+n
    if(!this.s.bag[k])delete this.s.bag[k]
  }
  change(cost,earn,reward=0){
    const s=this.s
    if(s.wallet+reward<0)return false
    for(const [k,n] of Object.entries(cost))if((s.bag[k]||0)<n)return false
    for(const [k,n] of Object.entries(cost))this.add(k,-n)
    for(const [k,n] of Object.entries(earn))this.add(k,n)
    s.wallet+=reward;return true
  }
  today(k){return this.s.used[k]===day(this.s)}
  once(k){if(this.today(k))return false;this.s.used[k]=day(this.s);return true}
  bond(p,n){const h=this.s.hearts;h[p.id]=Math.min(10,(h[p.id]||0)+n)}
  deliver(p){
    if(this.s.favours[p.id]!==1||!this.change({[p.want]:1},{},12))return false
    this.s.favours[p.id]=2;this.bond(p,3)
    const n=jobsDone(this.s)
    this.record('帮'+p.name+'找到了'+title(p.want)+'，收到 12 枚铜币。')
    if(n===6){this.s.festival=true;this.record('河灯会筹备好了。晴朗的傍晚六点，大家在喷泉边碰头。')}
    return true
  }
  time(n){
    const s=this.s,old=s.minutes
    s.minutes+=n
    for(const crop of Object.values(s.plots)){
      if(crop.watered!=null)continue
      for(let t=Math.floor(old/180)*180;t<=s.minutes;t+=180){
        if(raining(climate(s,Math.max(old,t)))){crop.watered=Math.max(old,t);break}
      }
    }
    if(n>=30)this.routeNPCs(true)
  }
  routeNPCs(reset=false){
    for(const p of this.people){
      if(this.target===p||this.speaker===p)continue
      if(this.invite===p.id){
        if(this.s.minutes<this.inviteUntil&&!shelter(climate(this.s)))continue
        this.invite=null;p.phase=null
      }
      const [phase,task,goal]=plan(this.s,p)
      if(!reset&&p.phase===phase&&p.task===task)continue
      p.phase=phase;p.task=task;p.goal=goal;p.wait=0;p.social=0;p.inside=false;p.friend=''
      this.go(p,goal)
    }
  }
  go(p,dest){
    const to=dest.door||dest
    const enter=dest.type==='house'&&(p.phase==='rain'||p.phase==='home'||p.phase==='work'&&p.i<20&&p.i!==7)
    const angle=this.r()*Math.PI*2,r=.52+this.r()*1.12
    p.to=dest;p.wait=0;p.indoorUntil=0
    if(enter){
      const slots=rooms[dest.i].seats
      const used=new Set(this.people.filter(q=>q!==p&&q.to===dest).map(q=>q.destination))
      p.destination=slots.find(v=>!used.has(v))||slots[p.i%slots.length]
    }else p.destination={x:to.x+r*Math.cos(angle),y:to.y+r*Math.sin(angle)}
    p.inside=false;pathTo(p,p.destination)
  }
  visit(dest){
    this.target=dest
    let goal=dest
    if(dest.type==='house')goal=rooms[dest.i].entry
    if(dest.type==='person'){
      const d=dist(this.hero,dest)
      const indoor=roomAt(dest)
      if(indoor&&roomAt(this.hero)!==indoor)goal={x:dest.x,y:dest.y+.79}
      if(roomAt(this.hero)===indoor){
        if(d<1.55){this.hero.path=[];return}
        if(d>1.7)goal={x:dest.x+(this.hero.x-dest.x)/d,y:dest.y+(this.hero.y-dest.y)/d}
      }
    }
    pathTo(this.hero,goal)
    if(dest.type==='person'&&roomAt(this.hero.path.at(-1)||this.hero)!==roomAt(dest))pathTo(this.hero,dest)
  }
  locate(){
    const {hero,s}=this
    this.room=roomAt(hero)
    s.hero={x:hero.x,y:hero.y}
    if(this.room)s.interior={id:this.room.house.id,...this.room.local(hero)}
    else if(s.interior)delete s.interior
  }
  manual(dx,dy,dt){
    const speed=this.room?3.15:6.6,p=this.hero,k=dt*speed/Math.max(.01,Math.hypot(dx,dy))
    this.target=null;p.path=[]
    const x=p.x,y=p.y,steps=Math.ceil(dt*25)||1
    for(let j=0;j<steps;j++){
      if(canWalk(p.x+dx*k/steps,p.y))p.x+=dx*k/steps
      if(canWalk(p.x,p.y+dy*k/steps))p.y+=dy*k/steps
    }
    const distance=Math.hypot(p.x-x,p.y-y)
    p.step+=distance
    p.walking=distance>.0001
    p.yaw=p.walking?Math.atan2(p.y-y,p.x-x):Math.atan2(dy,dx)
  }
  stepTown(dt){
    const s=this.s,sim=dt*s.speed
    if(sim){
      this.time(sim*1.6)
      this.routeNPCs()
      for(const p of this.people){
        if(this.target===p||this.speaker===p){p.walking=false;continue}
        if(p.inside){
          p.walking=false
          if(!p.indoorUntil||p.indoorUntil>s.minutes)continue
          this.go(p,stops[Math.floor(this.r()*stops.length)])
          continue
        }
        if(p.social>0){p.social-=sim;p.walking=false;continue}
        if(p.path.length){walk(p,sim*(1.54+p.i%5*.18));continue}
        p.walking=false
        if(this.invite===p.id){p.wait=2;continue}
        if(p.phase==='home'||p.phase==='rain'){p.inside=true;continue}
        if(p.to===p.goal&&p.phase==='work'&&p.i<20&&p.i!==7&&!p.wait){
          p.inside=true;p.indoorUntil=s.minutes+18+this.r()*23;continue
        }
        if(!p.wait){
          p.wait=3+this.r()*10
          const other=this.people.find(q=>q!==p&&q!==this.target&&!q.inside&&!q.walking&&q.social<=0&&dist(p,q)<2.7)
          if(other){
            p.yaw=Math.atan2(other.y-p.y,other.x-p.x);other.yaw=p.yaw+Math.PI
            p.social=other.social=2.6;p.friend=other.name;other.friend=p.name
          }
        }
        p.wait-=sim
        if(p.wait<=0){
          if(p.to!==p.goal)this.go(p,p.goal)
          else if(this.r()<.58)this.go(p,stops[Math.floor(this.r()*stops.length)])
          else this.go(p,p.goal)
        }
      }
    }
  }
  update(dt,dx=0,dy=0){
    this.stepTown(dt)
    if(dx||dy)this.manual(dx,dy,dt)
    else walk(this.hero,dt*(this.room?3.95:7.6))
    this.locate()
    if(this.target&&!this.hero.path.length){
      const dest=this.target;this.target=null
      this.hero.walking=false
      const b=dest.type==='house'?rooms[dest.i].entry:dest
      if(dist(this.hero,closest(b.door||b))>(dest.type==='person'?2.25:.95))return {type:'blocked'}
      if(dest.type==='person')dest.yaw=Math.atan2(this.hero.y-dest.y,this.hero.x-dest.x)
      return dest
    }
    return null
  }
}
