import {canvas,W,H} from './vendor/engine.js'
import {clock,day,weather,climate,title} from './life.js'
import {icon} from './sprites.js'
import {actions,para,head,meta,grid} from './panels.js'
import {corner,remember,memories} from './company.js'
import {corners,memoryText} from '../../shared/town-residents.mjs'

// Keep image bytes apart from the frequently written movement save. One
// photograph is shared between the album, its postcard and the wall frame.
const key=(s,id)=>'mossvale.print.v1.'+(s.saveId?s.saveId+'.':'')+id
const read=(s,id)=>{
  try{
    const data=localStorage.getItem(key(s,id))
    if(/^data:image\/(webp|png|jpeg);base64,[a-zA-Z0-9+/=]+$/.test(data))return data
  }catch{}
  return ''
}
const date=p=>'第 '+Number(p.day)+' 天 · '+clock(p.minute)+' · '+weather[p.sky]
const replies=[
 '你的照片正好能当书签，夹进我的磨坊账本了。','孩子们拿着照片猜了半节课，这是在镇上的哪一头。','我摆在旅店前台了。刚才有客人问怎么走。','放大看了好久，光从画面这边照进来，真漂亮。',
 '我锯了一圈细木条，给它配了个框。','我把它贴在烤箱边上了。醒面时抬头就能看见。','钟楼上望出去，和你拍的角度真不一样。','欸，今天这袋信里还有我的！我在桥上就拆开看了。',
 '这张照片搁在候诊室很合适。','我夹进了花期记录本，记下你寄信的日子了。','我给它配了一束浅色的小花。','我把它压在蓝杯底下了。喝完那一口，正好再看一眼。',
 '借书卡后面多了一张我最喜欢的风景。','我裁了块硬纸板，把它立在柜台上。','我把它夹在时刻表里，下趟车还要一会儿。','收到。今晚值班，带到塔顶了。',
 '我给食堂靠窗那桌添了件摆设。','隔着热气看，像一幅水彩画。','我带去船上了。等靠岸我也想去走走。','照片旁边放了颗苹果，我给它们起了个名字，叫“好天气”。',
 '给它留了个好位置，就在滑板旁边。','我照着画了一张。最浅的地方，留了点纸白。','这张照片有个小节拍。等下次见面，敲给你听。','球场歇下来，我和孩子们围着看了一圈。'
]
function wallPrint(image){
  const a=document.createElement('canvas');a.width=24;a.height=14
  const ctx=a.getContext('2d'),w=image.naturalWidth,h=image.naturalHeight,k=Math.max(24/w,14/h)
  ctx.drawImage(image,(24-w*k)/2,(14-h*k)/2,w*k,h*k)
  const pixels=ctx.getImageData(0,0,24,14).data
  return Array.from({length:336},(_,i)=>(pixels[4*i]<<16)+(pixels[4*i+1]<<8)+pixels[4*i+2])
}
function sketch(image,art){
  art.width=160;art.height=Math.max(1,Math.round(160*image.naturalHeight/image.naturalWidth))
  const ctx=art.getContext('2d')
  ctx.drawImage(image,0,0,art.width,art.height)
  const raw=ctx.getImageData(0,0,art.width,art.height),a=raw.data
  for(let i=0;i<a.length;i+=4){
    const edge=Math.abs(a[i]-(a[i+4]??a[i]))+Math.abs(a[i+1]-(a[i+641]??a[i+1]))
    const ink=edge>100?.61:1
    for(let j=0;j<3;j++)a[i+j]=ink*(Math.floor(a[i+j]/28)*22+[72,65,52][j]+Math.sin(i)*6)
  }
  ctx.putImageData(raw,0,0)
}
export function takePhoto(slow){
  const {life,ui,s}=slow
  const a=document.createElement('canvas'),k=Math.min(1,680/Math.max(canvas.width,canvas.height))
  a.width=Math.round(canvas.width*k);a.height=Math.round(canvas.height*k)
  a.getContext('2d').drawImage(canvas,0,0,a.width,a.height)
  const bytes=a.toDataURL('image/webp',.91)
  const view=slow.view(),visible=p=>{
    const q=view.heads.get(p)
    return q&&q.sx>0&&q.sx<W&&q.foot.sy<H&&q.foot.sy>0
  }
  const friends=life.people.filter(visible).map(p=>p.i)
  const entry={id:Date.now(),place:corner(life),day:day(s),minute:s.minutes,sky:climate(s),friends}
  try{
    localStorage.setItem(key(s,entry.id),bytes)
    s.album.unshift(entry)
    if(!ui.app.save())throw Error('full')
  }catch{
    if(s.album[0]===entry)s.album.shift()
    try{localStorage.removeItem(key(s,entry.id))}catch{}
    ui.app.toast('照片没存下。请检查浏览器存储空间，或先导出几张旧照。')
    return
  }
  const p=life.company?.person
  if(p&&life.company.joined&&visible(p)&&visible(life.hero))remember(life,p,'photo')
  ui.app.save()
  ui.app.beep(970,.062)
  slow.exitMode()
  showPrint(slow,entry)
}
export function album(slow,tab='photos'){
  const {s,ui,life}=slow
  ui.push(()=>{
    const pages=[['photos','照片'],['friends','街坊'],['letters','回信']]
    const nav=actions(pages.map(([id,label])=>ui.btn(label,()=>{tab=id;ui.show()},id===tab?'strong':'')).join(''))
    let content=''
    const prints=s.album.filter(m=>tab==='photos'||m.mail)
    if(tab==='friends'){
      const list=life.people.filter(p=>memories(s,p).length)
      content=list.map(p=>ui.personRow(p,memoryText(memories(s,p)[0]),'翻看',()=>{
        ui.push(()=>({title:'我和'+p.name,badge:'heart',html:memories(s,p).map(m=>para(memoryText(m))).join('')+
          actions(ui.btn('约来坐坐',()=>slow.start('sit',p))+ui.go(p,'去找'+p.name))}))
      })).join('')||para('约位街坊来坐坐。你们一起做过的事会留在这里。')
    }else if(prints.length){
      content='<div class="prints">'+prints.map(p=>{
        const mail=p.mail?life.people[p.mail.who].name+(p.mail.due<=day(s)?'的回信':' · 已寄出'):corners[p.place]
        return ui.btn('<img loading="lazy" alt="" src="'+read(s,p.id)+'"><span>'+mail+'</span><small>'+date(p)+'</small>',()=>showPrint(slow,p),'print')
      }).join('')+'</div>'
    }else content=para(tab==='photos'?'挑一处喜欢的风景，拍下第一张照片。':'把照片寄给街坊，第二天来这里拆信。')
    return {title:'回忆册',badge:'book',kind:'memories',html:nav+content+actions(ui.btn('拿起相机',()=>slow.camera())+ui.btn('看足迹',()=>ui.log()))}
  })
}
function showPrint(slow,p){
  const {s,ui,life}=slow
  let confirm=false
  ui.push(()=>{
    const data=read(s,p.id),person=p.mail&&life.people[p.mail.who],arrived=person&&day(s)>=p.mail.due
    const who=p.friends.map(i=>life.people[i].name).join('、')
    const onWall=s.cottage.frame===p.id
    const send=()=>ui.push(()=>({title:'寄给哪位街坊？',badge:'paper',html:meta('用一张明信片，明天到回忆册收信。')+grid(life.people.map(v=>ui.personRow(v,v.job,'寄出',()=>{
      if(p.mail||!life.change({paper:1},{}))return
      p.mail={who:v.i,due:day(s)+1};life.bond(v,2);remember(life,v,'mail')
      ui.stack.pop();ui.done('寄给了'+v.name+'。明天来收信吧。')
    })).join(''))}))
    const hang=()=>{
      const img=ui.layer.querySelector('.snapshot')
      if(!img?.naturalWidth&&!onWall)return
      if(onWall){delete s.cottage.frame;delete s.cottage.print}
      else{s.cottage.print=wallPrint(img);s.cottage.frame=p.id}
      slow.refurnish();ui.show(onWall?'照片收好了。':'照片已挂在一楼咖啡馆的墙上。')
    }
    const remove=()=>{
      if(!confirm){confirm=true;ui.show('取下照片并删除这页回忆？');return}
      if(onWall){delete s.cottage.frame;delete s.cottage.print;slow.refurnish()}
      s.album.splice(s.album.indexOf(p),1)
      localStorage.removeItem(key(s,p.id));ui.app.save();ui.back()
    }
    const drawing=arrived&&person.i===21
    const mail=person?head(person.name+(arrived?'的回信':' · 路上的信'))+para(arrived?(person.i>=replies.length?(person.profile?.tie==='仇人'?'照片收到了。先放我这儿。':'收到你寄的照片了。下次一起去看看？'):replies[person.i]):'明天再翻到这一页看看。')+(drawing?'<canvas class="study" aria-label="街坊寄回的画"></canvas>':''):''
    return {title:corners[p.place]+' · '+weather[p.sky],badge:'paper',kind:'memories',
      html:meta(date(p))+'<img class="snapshot" alt="小镇照片" src="'+data+'">'+(who?meta('镜头里有'+who):'')+mail+
        actions(ui.btn(onWall?'从墙上取下':'挂在咖啡馆',hang,'strong',false,'place')+
        (person?'':s.bag.paper?ui.btn('寄明信片',send,'',false,'note'):ui.btn('买明信片',()=>ui.item('paper')))+
        ui.btn('再拍一张',()=>slow.camera())+ui.btn(confirm?'确认删除':'删除照片',remove)+
        (confirm?ui.btn('保留',()=>{confirm=false;ui.show()}):''))+
        '<a download="Mossvale-'+Number(p.id)+'.'+(data.includes('image/webp')?'webp':'png')+'" href="'+data+'">保存原图</a>',
      ready(root){
        const img=root.querySelector('.snapshot'),art=root.querySelector('.study')
        if(art)img.onload=()=>sketch(img,art)
      }}
  })
}
