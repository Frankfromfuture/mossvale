import {detailLimits,editDetails,genders,interpret,profile,routine,validName} from '../../shared/town-special.mjs'
import {memoryText,residents} from '../../shared/town-residents.mjs'
import {byId,roomAt,mod} from './world.js'
import {clock,day} from './life.js'
import {face} from './wardrobe.js'
import {appearance,options,preset} from './guest-look.js'
import {analyse,readShots} from './speech-style.js'
import {forgetTalk} from './conversation.js'
import {memories} from './company.js'
import {icon} from './sprites.js'
import {$,actions,head,meta,para} from './panels.js'

const escape=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const names=['相识','日常','模样','口吻']
const fresh=()=>({
  id:'guest-'+Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join(''),
  name:'',age:26,gender:'女',call:'',notes:'',voice:'',look:{}
})
const field=(title,id,value,length,placeholder='',multi=false)=>{
  const attr=' data-field="'+id+'" maxlength="'+length+'" placeholder="'+escape(placeholder)+'" autocomplete="off"'
  return '<label class="guest-field">'+title+(multi?'<textarea rows="3"'+attr+'>'+escape(value)+'</textarea>':
    '<input type="text"'+attr+' value="'+escape(value)+'">')+'</label>'
}
const detail=(d,key,label,hint,multi=false)=>field(label,key,d.details[key],detailLimits[key],hint,multi)
const select=(title,id,list,value)=>'<label class="guest-field">'+title+'<select data-look="'+id+'">'+
  list.map((v,i)=>'<option'+(i===value?' selected':'')+'>'+v+'</option>').join('')+'</select></label>'
function genderOptions(gender){
  return '<fieldset class="guest-options"><legend>性别</legend>'+genders.map(v=>
    '<button type="button" aria-pressed="'+(gender===v)+'">'+v+'</button>').join('')+'</fieldset>'
}
function where(life,p){
  if(life.company?.person===p)return life.company.joined?'和你在一起':'正往你这边来'
  if(p.path.length)return '正去'+p.to.name
  const room=roomAt(p)
  return (room?room.house.name+(p.level?' '+(p.level+1)+' 层':''):p.to.name+'附近')+' · '+(p.social>0?'和'+p.friend+'聊天':p.task)
}
function banner(d,build){
  const t=editDetails(d)
  const bio=[t.tie,Number.isFinite(d.age)?d.age+' 岁':'',t.job].filter(Boolean).join(' · ')
  const about=[t.traits,t.likes].filter(Boolean).join(' · ')||t.features
  return '<div class="guest-banner"><div class="guest-face">'+face(build)+'</div><div><b data-name>'+escape(d.name||'特别的人')+'</b>'+
    '<small data-bio>'+escape(bio)+'</small>'+(about?'<small data-traits>'+escape(about)+'</small>':'')+'</div></div>'
}
function identity(d){
  return '<div class="guest-fields">'+field('怎么称呼这个人','name',d.name,12,'填个名字或昵称')+
    field('这个人怎么叫你','call',d.call,12,'比如“小林”')+'</div>'+
    '<div class="guest-pair">'+genderOptions(d.gender)+
    '<label class="guest-field">年龄<input type="number" inputmode="numeric" min="1" max="110" data-field="age" value="'+escape(d.age)+'"></label></div>'+
    detail(d,'tie','和你的关系','比如，暗恋的人、外婆、曾经的室友')+
    detail(d,'features','长什么样 · 边写边看头像','比如，栗色长发，戴圆框眼镜，爱穿浅蓝色卫衣，笑起来很温柔。',true)+
    field('你们之间的事','notes',d.notes,280,'比如，我们高中同桌。每次我紧张，阿澈都会先讲个冷笑话。',true)
}
function dayHint(d,today){
  const rows=routine(d,today)
  return [clock(rows[0][0])+' 吃早饭',byId[rows[1][2]].name,byId[rows[3][2]].name,'住在'+d.home].join(' · ')
}
function daily(d,today){
  return detail(d,'traits','性格','比如，刚认识时话少，熟了以后爱开玩笑。',true)+
    detail(d,'likes','喜好','比如，喜欢拍照、养花，雨天会窝在窗边看小说。',true)+
    detail(d,'job','职业','比如，儿科护士、独立插画师')+
    '<div class="guest-fields">'+detail(d,'clock','作息','比如，早起，午后小睡')+
    detail(d,'home','住处','比如，山脚下的小木屋')+'</div>'+
    '<div class="guest-day"><b>在镇上的一天</b><span data-plan>'+dayHint(d,today)+'</span></div>'
}
function voicePage(d,sample){
  return field('说话习惯','voice',d.voice,200,'可以自己写，也可以用下面的聊天记录提炼。比如，回话很短，习惯先说“嗯嗯”，很少用句号。',true)+
    head('从聊天里找口吻')+
    '<div class="actions reader-actions"><button type="button" data-pick>选择聊天截图</button><input type="file" accept="image/png,image/jpeg,image/webp" multiple hidden>'+
    '<label>读哪一侧<select data-side>'+['左侧','右侧','全部'].map((v,i)=>'<option'+(i===sample.side?' selected':'')+'>'+v+'</option>').join('')+'</select></label></div>'+
    meta('可选 1–4 张。图片只在本机识别，原图和下方原话会在退出编辑时清除。')+
    '<div class="guest-status" role="status"></div>'+
    '<label class="guest-field">校对原话，也可以粘贴，每条一行<textarea rows="4" data-lines maxlength="6000" placeholder="只留下这个人说的话，删去时间和昵称。">'+escape(sample.text)+'</textarea></label>'+
    '<div class="actions reader-actions"><button type="button" data-read>提炼口吻</button><button type="button" data-clear>清空原话</button></div>'+
    '<div class="guest-extract" hidden><b>提炼结果</b><p></p><div class="actions"><button type="button" data-use class="strong">采用并编辑</button></div></div>'+
    meta('在线交谈时，游戏会把人物设定和你确认的说话习惯交给 AI，用来生成台词。')
}
function connectReader(root,sample,d){
  const ctrl=new AbortController(),get=s=>root.querySelector(s),pick=get('[data-pick]'),files=get('[type=file]'),area=get('[data-lines]')
  const panel=get('.guest-extract'),msg=get('.guest-status'),voice=get('[data-field=voice]')
  const showText=()=>{
    sample.text=area.value=sample.sides[sample.side]||''
    panel.hidden=true
  }
  const extract=()=>{
    const v=analyse(area.value)
    panel.hidden=!v
    if(!v){msg.textContent='先选一侧发言，或粘贴几句原话。';area.focus();return}
    panel.querySelector('p').textContent=v
  }
  area.oninput=()=>{sample.text=sample.sides[sample.side]=area.value;panel.hidden=true}
  get('[data-side]').onchange=e=>{sample.side=e.target.selectedIndex;showText();if(area.value)extract()}
  get('[data-read]').onclick=()=>{extract();if(!panel.hidden)panel.scrollIntoView({block:'nearest'})}
  get('[data-use]').onclick=()=>{
    voice.value=d.voice=panel.querySelector('p').textContent
    voice.focus();voice.scrollIntoView({block:'center'});panel.hidden=true;msg.textContent='已填入说话习惯，可以继续修改。'
  }
  get('[data-clear]').onclick=()=>{
    sample.sides=['','',''];showText();msg.textContent='';files.value=''
  }
  pick.onclick=()=>files.click()
  files.onchange=async()=>{
    const selected=Array.from(files.files)
    if(!selected.length)return
    files.value='';pick.disabled=true
    const status=v=>{msg.textContent=v}
    try{
      const rows=await readShots(selected,ctrl.signal,status)
      if(ctrl.signal.aborted)return
      if(!rows.length){status('没读到文字。试试裁出聊天气泡，或粘贴原话。');return}
      sample.sides=['left','right',null].map(side=>rows.filter(r=>!side||r.side===side).map(r=>r.text).join('\n').slice(0,6000))
      if(!sample.sides[sample.side])sample.side=2
      get('[data-side]').selectedIndex=sample.side;showText();extract()
      status('读到 '+rows.length+' 行。请核对说话人和文字，再选「采用并编辑」。')
    }catch(e){
      if(!ctrl.signal.aborted)status(e.name==='Error'?e.message:'图片读取失败。可以改用 PNG 截图或粘贴文字。')
    }finally{pick.disabled=false}
  }
  return ()=>ctrl.abort()
}

export class SpecialUI{
  constructor(ui){this.ui=ui;this.life=ui.life;this.refresh()}
  refresh(){
    const p=this.life.special,button=$('special')
    const label=p?where(this.life,p):'创建虚拟街坊'
    if(this.icon!==p?.style||!button.firstChild){
      button.innerHTML=(p?face(p):icon('star'))+'<span><b>'+escape(p?.name||'特别的人')+'</b><small></small></span>'
      this.icon=p?.style;this.label=null
    }
    if(this.label!==label){
      button.querySelector('small').textContent=label
      button.setAttribute('aria-label',p?'特别的人 · '+p.name:'创建特别的人')
      this.label=label
    }
  }
  row(){
    const p=this.life.special
    return '<div class="guest-row">'+this.ui.row(p?.name||'特别的人',p?where(this.life,p):'让一个你惦记的人住进小镇',p?'去看看':'创建',()=>this.open(),p?face(p):icon('star'))+'</div>'
  }
  open(){
    if(!this.life.special)return this.edit()
    const {ui,life}=this
    ui.push(()=>{
      const p=life.special,d=p.special
      const time=mod(life.s.minutes,1440),agenda=routine(d,day(life.s)),active=agenda.findLast(r=>r[0]<=time)||agenda.at(-1)
      const recent=memories(life.s,p).slice(0,3)
      return {title:'特别的人',badge:'star',kind:'guest-card',
        html:banner(d,p)+meta('现在　'+where(life,p))+
        actions(ui.btn('去找'+p.name,()=>ui.app.go(p),'strong')+ui.btn('一起散步',()=>ui.app.slow.start('walk',p))+ui.btn('请来喝茶',()=>ui.app.slow.trip('home',p,byId.home)))+
        head('今天的打算')+'<div class="guest-agenda">'+agenda.map(r=>'<div class="'+(r===active?'now':'')+'"><time>'+clock(r[0])+'</time><b>'+byId[r[2]].name+'</b><span>'+r[3]+'</span></div>').join('')+'</div>'+
        (recent.length?head('一起做过的事')+recent.map(m=>meta(memoryText(m))).join(''):'')+
        actions(ui.btn('编辑人物',()=>this.edit())+ui.btn('移出小镇',()=>this.remove(p)))}
    })
  }
  remove(p){
    const {ui,life}=this
    ui.push(()=>({title:'告别'+p.name,badge:'leaf',html:para('移出后，人物设定、好感、共同回忆和回信会清除。已拍的照片和足迹会保留。')+
      actions(ui.btn('再想想',()=>ui.back(),'strong')+ui.btn('确认移出',()=>{
        forgetTalk(p.id);life.removeSpecial();this.refresh();ui.close();ui.app.toast('特别的位置空出来了。')
      }))}))
  }
  edit(){
    const {ui,life}=this,existing=life.special
    const d=existing?structuredClone(life.s.special):fresh()
    d.details=editDetails(existing?d:null)
    Object.assign(d,interpret(d.details))
    const sample={sides:['','',''],text:'',side:0}
    let tab=0,page=0
    const notice=t=>{const el=ui.layer.querySelector('.guest-warning');el.textContent=t;el.hidden=!t}
    const display=()=>appearance(d,d.look)
    const paint=()=>{
      const frame=ui.layer.querySelector('.guest-banner')
      frame.outerHTML=banner(d,display())
      const hint=ui.layer.querySelector('[data-plan]')
      if(hint)hint.textContent=dayHint(d,day(life.s))
    }
    const go=i=>{tab=i;ui.show()}
    const save=()=>{
      const info=profile({...d,name:d.name.trim()})
      if(!info){
        go(0)
        const dup=residents.some(p=>p.name===d.name.trim())
        const key=validName(d.name.trim())&&!dup?'age':'name'
        notice(dup?'镇上已经有人叫这个名字了，换个昵称吧。':key==='name'?'请填 1 到 12 个字的昵称，可用中文、字母、数字和间隔号。':'请填 1 到 110 之间的整数年龄。')
        ui.layer.querySelector('[data-field='+key+']').focus();return
      }
      if(existing)forgetTalk(existing.id)
      const person=life.setSpecial(info,d.look)
      this.refresh()
      const stored=ui.app.save()
      ui.close()
      this.open()
      if(!stored)ui.show('浏览器存储已满，这次设置暂时保留在本页。')
      else ui.show(person.name+(existing?'的设定更新了。':'搬到了'+info.home+'。'))
    }
    const isAuto=()=>!Object.keys(d.look).length
    const selected=look=>Object.keys(options).every(k=>d.look[k]===look[k])
    const wardrobe=()=>{
      const auto=appearance(d),a=display().choices
      const summary=['hair','cut','specs','color','coat'].filter(k=>k!=='specs'||auto.choices.specs)
        .map(k=>options[k][auto.choices[k]+1]).join(' · ')
      const variants=Array.from({length:12},(_,n)=>{
        const i=page*12+n,look=preset(i)
        return '<button type="button" data-variant="'+i+'" aria-pressed="'+selected(look)+'" aria-label="造型 '+(i+1)+'">'+face(appearance(d,look))+'</button>'
      }).join('')
      return '<button type="button" data-auto class="guest-auto" aria-pressed="'+isAuto()+'">'+face(auto)+
        '<span><b>按描述搭配</b><small>'+summary+'</small></span><em>'+(isAuto()?'已选用':'重新选用')+'</em></button>'+
        '<div class="guest-pages">'+ui.btn('上一组',()=>{page=(page+7)%8;ui.show()})+'<b>造型 '+(page+1)+' / 8</b>'+ui.btn('下一组',()=>{page=(page+1)%8;ui.show()})+'</div>'+
        '<div class="guest-faces">'+variants+'</div>'+head('微调模样')+
        '<div class="guest-fields">'+Object.entries(options).map(([id,[label,...list]])=>select(label,id,list,a[id])).join('')+'</div>'
    }
    const ready=root=>{
      for(const el of root.querySelectorAll('[data-field]'))el.oninput=()=>{
        const k=el.dataset.field
        if(Object.hasOwn(detailLimits,k)){
          d.details[k]=el.value
          Object.assign(d,interpret(d.details))
          if(k==='features')d.look={}
        }else d[k]=k==='age'?el.valueAsNumber:el.value
        if(['notes','voice','call'].includes(k))return
        if(k==='name')root.querySelector('[data-name]').textContent=d.name||'特别的人'
        else paint()
        notice('')
      }
      for(const b of root.querySelectorAll('.guest-options button'))b.onclick=()=>{
        d.gender=b.textContent
        for(const option of root.querySelectorAll('.guest-options button'))
          option.setAttribute('aria-pressed',String(option===b))
        paint()
      }
      if(tab===2){
        const auto=root.querySelector('[data-auto]')
        const refresh=()=>{
          auto.setAttribute('aria-pressed',String(isAuto()))
          auto.querySelector('em').textContent=isAuto()?'已选用':'重新选用'
          for(const b of root.querySelectorAll('[data-variant]'))
            b.setAttribute('aria-pressed',String(selected(preset(Number(b.dataset.variant)))))
          const choices=display().choices
          for(const el of root.querySelectorAll('[data-look]'))el.selectedIndex=choices[el.dataset.look]
          paint()
        }
        auto.onclick=()=>{d.look={};refresh()}
        for(const el of root.querySelectorAll('[data-look]'))el.onchange=()=>{
          d.look[el.dataset.look]=el.selectedIndex;refresh()
        }
        for(const el of root.querySelectorAll('[data-variant]'))el.onclick=()=>{
          d.look=preset(Number(el.dataset.variant));refresh()
        }
      }
      if(tab===3)return connectReader(root,sample,d)
    }
    ui.push(()=>({title:existing?'编辑人物':'特别的人',badge:'star',kind:'guest-editor',ready,
      html:banner(d,display())+'<div class="guest-tabs">'+names.map((name,i)=>ui.btn(name,()=>go(i),tab===i?'chosen':'')).join('')+'</div>'+
        '<div class="guest-questions">'+[()=>identity(d),()=>daily(d,day(life.s)),wardrobe,()=>voicePage(d,sample)][tab]()+'</div>'+
        '<div class="guest-warning" role="alert" hidden></div><div class="actions guest-steps">'+
          (tab?ui.btn('上一步',()=>go(tab-1)):'')+
          (existing||tab===3?ui.btn(existing?'保存修改':'搬进青苔镇',save,'strong'):'')+
          (tab<3?ui.btn('下一步',()=>go(tab+1),existing?'':'strong'):'')+'</div>'}))
  }
}
