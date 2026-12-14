import {careers,clocks,genders,interests,placesOfStay,profile,routine,ties,traits,validName} from '../../shared/town-special.mjs'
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
  name:'',age:26,gender:'女',tie:'暗恋的人',call:'',traits:['温柔'],likes:['阅读'],job:'画师',clock:'随小镇作息',
  home:placesOfStay[0],notes:'',voice:'',look:{}
})
const field=(title,id,value,length,placeholder='',multi=false)=>{
  const attr=' data-field="'+id+'" maxlength="'+length+'" placeholder="'+escape(placeholder)+'" autocomplete="off"'
  return '<label class="guest-field">'+title+(multi?'<textarea rows="3"'+attr+'>'+escape(value)+'</textarea>':
    '<input type="text"'+attr+' value="'+escape(value)+'">')+'</label>'
}
const select=(title,id,list,value,look=false)=>'<label class="guest-field">'+title+'<select data-'+(look?'look':'field')+'="'+id+'">'+
  list.map((v,i)=>'<option'+((look?i:v)===value?' selected':'')+'>'+v+'</option>').join('')+'</select></label>'
function chips(title,id,list,value){
  const isMany=Array.isArray(value)
  return '<fieldset class="guest-options" data-choices="'+id+'"><legend>'+title+(isMany?'<small>最多 3 项</small>':'')+'</legend>'+
    list.map(v=>'<button type="button" aria-pressed="'+(isMany?value.includes(v):v===value)+'">'+v+'</button>').join('')+'</fieldset>'
}
function where(life,p){
  if(life.company?.person===p)return life.company.joined?'和你在一起':'正往你这边来'
  if(p.path.length)return '正去'+p.to.name
  const room=roomAt(p)
  return (room?room.house.name+(p.level?' '+(p.level+1)+' 层':''):p.to.name+'附近')+' · '+(p.social>0?'和'+p.friend+'聊天':p.task)
}
function banner(info,build){
  const d=info
  return '<div class="guest-banner"><div class="guest-face">'+face(build)+'</div><div><b data-name>'+escape(d.name||'特别的人')+'</b>'+
    '<small data-bio>'+escape(d.tie)+' · '+escape(d.age)+' 岁 · '+escape(d.job)+'</small><small data-traits>'+escape(d.traits.join('、'))+'　喜欢'+escape(d.likes.join('、'))+'</small></div></div>'
}
function identity(d){
  return '<div class="guest-fields">'+field('怎么称呼这个人','name',d.name,12,'填个名字或昵称')+
    field('这个人怎么叫你','call',d.call,12,'比如“小林”')+'</div>'+
    '<div class="guest-pair">'+chips('性别','gender',genders,d.gender)+
    '<label class="guest-field">年龄<input type="number" inputmode="numeric" min="1" max="110" data-field="age" value="'+escape(d.age)+'"></label></div>'+
    chips('和你的关系','tie',Object.keys(ties),d.tie)+field('你们之间的事','notes',d.notes,280,'比如，我们高中同桌。每次我紧张，阿澈都会先讲个冷笑话。',true)
}
function daily(d){
  return chips('性格','traits',Object.keys(traits),d.traits)+chips('喜好','likes',Object.keys(interests),d.likes)+
    '<div class="guest-fields">'+select('职业','job',Object.keys(careers),d.job)+select('住处','home',placesOfStay,d.home)+'</div>'+
    chips('作息','clock',clocks,d.clock)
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
    const sample={sides:['','',''],text:'',side:0}
    let tab=0,page=0
    const notice=t=>{const el=ui.layer.querySelector('.guest-warning');el.textContent=t;el.hidden=!t}
    const display=()=>appearance(d,d.look)
    const paint=()=>{
      const frame=ui.layer.querySelector('.guest-banner')
      frame.outerHTML=banner(d,display())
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
    const wardrobe=()=>{
      const a=display().choices
      const variants=Array.from({length:12},(_,n)=>{
        const i=page*12+n,look=preset(i)
        return '<button type="button" data-variant="'+i+'" aria-label="造型 '+(i+1)+'">'+face(appearance(d,look))+'</button>'
      }).join('')
      return '<div class="guest-pages">'+ui.btn('上一组',()=>{page=(page+7)%8;ui.show()})+'<b>造型 '+(page+1)+' / 8</b>'+ui.btn('下一组',()=>{page=(page+1)%8;ui.show()})+'</div>'+
        '<div class="guest-faces">'+variants+'</div>'+actions(ui.btn('按问卷搭配',()=>{d.look={};ui.show()}))+meta('换一套造型后，还可以单独调发型、神情和衣着。')+
        '<div class="guest-fields">'+Object.entries(options).map(([id,[label,...list]])=>select(label,id,list,a[id],true)).join('')+'</div>'
    }
    const ready=root=>{
      for(const el of root.querySelectorAll('[data-field]'))el.oninput=()=>{
        const k=el.dataset.field
        d[k]=k==='age'?el.valueAsNumber:el.value
        if(['notes','voice','call'].includes(k))return
        if(k==='name')root.querySelector('[data-name]').textContent=d.name||'特别的人'
        else paint()
        notice('')
      }
      for(const group of root.querySelectorAll('[data-choices]'))group.onclick=e=>{
        const b=e.target.closest('button')
        if(!b)return
        const k=group.dataset.choices,v=b.textContent
        notice('')
        if(Array.isArray(d[k])){
          if(d[k].includes(v)){
            if(d[k].length===1){notice('请先选另一项，再取消这一项。');return}
            d[k]=d[k].filter(x=>x!==v)
          }else if(d[k].length<3)d[k].push(v)
          else{notice('最多选 3 项。点已选项可以取消。');return}
        }else d[k]=v
        for(const option of group.querySelectorAll('button'))
          option.setAttribute('aria-pressed',String(Array.isArray(d[k])?d[k].includes(option.textContent):d[k]===option.textContent))
        paint()
      }
      for(const el of root.querySelectorAll('[data-look]'))el.onchange=()=>{
        d.look[el.dataset.look]=el.selectedIndex;paint()
      }
      for(const el of root.querySelectorAll('[data-variant]'))el.onclick=()=>{
        d.look=preset(Number(el.dataset.variant))
        for(const b of root.querySelectorAll('[data-variant]'))b.setAttribute('aria-pressed',String(el===b))
        for(const v of root.querySelectorAll('[data-look]'))v.selectedIndex=d.look[v.dataset.look]
        paint()
      }
      if(tab===3)return connectReader(root,sample,d)
    }
    ui.push(()=>({title:existing?'编辑人物':'特别的人',badge:'star',kind:'guest-editor',ready,
      html:banner(d,display())+'<div class="guest-tabs">'+names.map((name,i)=>ui.btn(name,()=>go(i),tab===i?'chosen':'')).join('')+'</div>'+
        '<div class="guest-questions">'+[()=>identity(d),()=>daily(d),wardrobe,()=>voicePage(d,sample)][tab]()+'</div>'+
        '<div class="guest-warning" role="alert" hidden></div><div class="actions guest-steps">'+
          (tab?ui.btn('上一步',()=>go(tab-1)):'')+
          (existing||tab===3?ui.btn(existing?'保存修改':'搬进青苔镇',save,'strong'):'')+
          (tab<3?ui.btn('下一步',()=>go(tab+1),existing?'':'strong'):'')+'</div>'}))
  }
}
