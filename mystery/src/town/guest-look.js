import {careers,original} from '../../shared/town-special.mjs'
import {look} from './wardrobe.js'
import {mix} from './raster.js'

// Keep the 96 original combinations stable when adding new custom cuts.
const presetCuts=['crop','bob','part','curls','bun','pony','braid','flower','receding']
const cuts=[...presetCuts,'long']
const hats=[null,'visor','wool','beret','straw','flat','back','band','wrap','toque','peak']
const beards=[null,'chin','moustache','full']
const coats=['hood','scarf','belt','long','skirt','bib','vest','sash','strap','sport','sailor']
const moods=[['round',1,'smile','blush'],['happy',0,'laugh'],['steady',0,'calm'],['narrow',-1,'smile'],['round',-1,'grin','freckles'],['steady',-1,'calm']]
const tones=[0xffdab6,0xf2bb89,0xe1a66f,0xc98452,0xa76848,0x804836]
const hair=[0x2d2331,0x4c302a,0x814532,0xab6432,0xe7ba66,0xb7a698,0xeee4d5,0x4a4466]
export const colors=[0x337674,0xdb9750,0x5164a3,0xb84540,0x9273b0,0x49834c,0xcb6c8e,0x33415b,0x975336,0x609dc6,0xf4d8a9,0x5d465a]
export const options={
  cut:['发型','短发','齐耳','侧分','卷发','发髻','马尾','麻花辫','花饰','高发际','披肩长发'],
  hair:['发色','墨黑','深棕','栗色','赤茶','蜂蜜','花白','银白','紫黑'],
  hat:['帽子','不戴','鸭舌帽','毛线帽','贝雷帽','草帽','呢帽','反戴帽','发带','头巾','厨师帽','制服帽'],
  specs:['眼镜','不戴','圆框'],beard:['胡须','清爽','短须','小胡子','络腮胡'],
  skin:['肤色','浅杏','暖杏','麦色','蜜棕','棕褐','深棕'],
  mood:['神情','温和','大笑','平静','浅笑','俏皮','严肃'],build:['身形','轻盈','匀称','宽肩'],
  coat:['衣着','连帽衫','围巾','腰带','长外套','半裙','围裙','马甲','系带','挎包','运动服','水手衫'],
  color:['衣色','松绿','琥珀','靛蓝','枣红','紫藤','草木','蔷薇','藏青','栗棕','天蓝','米白','梅子']
}
export function overrides(raw={}){
  return Object.fromEntries(Object.keys(options).filter(k=>Number.isInteger(raw?.[k])&&raw[k]>=0&&raw[k]<options[k].length-1).map(k=>[k,raw[k]]))
}
const hue={阅读:8,咖啡:1,散步:0,音乐:4,画画:6,摄影:7,花草:5,美食:3,烘焙:10,星空:2,看海:9,钓鱼:7,运动:3,手作:8,喝茶:0,下棋:11}
// Order matters: specific phrases (including negatives) win over generic ones.
const descriptions={
  cut:{马尾:/马尾/,麻花辫:/辫/,发髻:/发髻|丸子头|盘发/,卷发:/卷发|卷毛|自然卷|波浪|烫发|微卷/,齐耳:/齐耳|波波头/,
    侧分:/侧分|中分|偏分/,高发际:/发际线高|秃顶|谢顶/,花饰:/戴花|花饰/,短发:/短发|短头发|寸头|平头/,披肩长发:/披肩|长发|长直发|长头发|长黑发|黑长直|及腰|及肩/},
  hair:{花白:/花白|灰白|银灰|灰/,银白:/银|白|雪/,紫黑:/紫/,赤茶:/赤茶|红|橘/,栗色:/栗/,
    蜂蜜:/金|黄|蜂蜜/,深棕:/棕|褐|咖啡/,墨黑:/黑|乌/},
  specs:{不戴:/(?:不戴|没戴|没有|无|摘下|不带)[^，。、]{0,4}眼镜|隐形眼镜/,圆框:/眼镜|圆框|黑框|金丝框|近视/},
  hat:{不戴:/(?:不戴|没戴|无|不带).{0,3}帽/,鸭舌帽:/棒球帽|鸭舌/,毛线帽:/针织帽|毛帽/,贝雷帽:/贝雷/,草帽:/草帽|遮阳帽/,呢帽:/礼帽/},
  beard:{清爽:/没有?.{0,2}胡|无胡|不留胡|刮干净/,络腮胡:/络腮|大胡|浓密的?胡/,小胡子:/小胡|八字胡/,短须:/胡子|胡茬|短须|胡须/},
  skin:{浅杏:/白皙|皮肤白|白皮|肤色白/,麦色:/小麦|麦色/,蜜棕:/晒黑|古铜/,深棕:/黑皮|黝黑|深色皮肤/},
  mood:{严肃:/严肃|冷峻|高冷|不苟言笑/,大笑:/大笑|开朗|笑口常开/,浅笑:/微笑|浅笑|爱笑|笑眯眯/,俏皮:/俏皮|可爱|调皮/,平静:/冷静|沉稳|安静/,温和:/温柔|温和/},
  build:{轻盈:/瘦|纤细|苗条|小巧|娇小/,宽肩:/宽肩|肩宽|健壮|壮实|魁梧|微胖|结实/,匀称:/匀称|中等/},
  coat:{连帽衫:/卫衣|连帽/,围巾:/围巾/,围裙:/围裙/,长外套:/外套|大衣|风衣|白大褂/,半裙:/裙子|长裙|连衣裙/,马甲:/背心/,挎包:/背包|斜挎/,运动服:/球衣|运动装/,水手衫:/水手服/},
  color:{藏青:/藏青|深蓝|黑色|海军蓝/,天蓝:/浅蓝|天蓝|淡蓝/,靛蓝:/蓝/,蔷薇:/粉/,枣红:/红/,米白:/白|米色/,松绿:/墨绿|松绿/,草木:/绿/,琥珀:/黄|橙/,紫藤:/紫/,栗棕:/棕|咖啡色/}
}
export function describeLook(text){
  const result={}
  if(!text)return result
  // Use the colour next to the feature. A dark coat should not recolour white hair.
  const parts=text.split(/[，。、；,;\s]/)
  const sources={
    hair:parts.map(s=>s.match(/(?:花白|灰白|银灰|赤茶|蜂蜜|咖啡|[银白雪紫红橘栗金黄棕褐黑乌灰])色?的?(?:长|短|直|卷|头|披肩|波浪|乌){0,3}(?:发|马尾|辫|长直)|(?:头发|发色|长发|短发)(?:是|偏|染成|有点)?(?:深|浅)?[银白灰棕褐黑红紫金黄栗]|花白|金毛/)?.[0]).join('，'),
    color:parts.filter(s=>/穿|衣|衫|裙|外套|大褂|马甲|围巾|运动服|夹克|风衣|T恤/.test(s))
      .map(s=>s.replace(/^.*(?:穿着?|身着|头发|长发|短发|眼镜|马尾)/,'')).join('，'),
    skin:parts.filter(s=>/肤|皮|麦|晒|古铜|白皙|黝黑/.test(s)).join('，')
  }
  for(const [key,rules] of Object.entries(descriptions)){
    const source=sources[key]??text
    const name=Object.keys(rules).find(k=>rules[k].test(source))||
      options[key].slice(1).find(k=>k!=='不戴'&&source.includes(k))
    if(name)result[key]=options[key].indexOf(name)-1
  }
  if(result.cut!=null&&result.hat==null)result.hat=0
  return result
}
function nearest(palette,value){
  const distance=c=>[0,8,16].reduce((n,i)=>n+(((c>>i)&255)-((value>>i)&255))**2,0)
  return palette.indexOf(palette.reduce((a,b)=>distance(a)<=distance(b)?a:b))
}
export function appearance(info,custom){
  const {age,gender,job,traits,likes}=info
  const female=gender==='女',senior=age>=60,young=age!=null&&age<16
  const base=original(info.id),native=base&&look(base)
  const keep=native&&age==null&&gender==='不设定'&&(!info.details.job||base.job===info.details.job)
  const edits={...describeLook(info.details?.features),...overrides(custom)}
  const [,,prop,coat,hat]=careers[job]
  const mood=({温柔:0,慢热:3,外向:1,寡言:2,幽默:4,直率:2,细心:0,理性:2,嘴硬:5,敏感:3,疏离:5,倔强:5})[traits[0]]??0
  const adjusted={
    cut:female?(senior?4:young?6:age>38?1:5):gender==='男'?(senior?8:young?0:2):3,
    hair:age>74?6:senior?5:female?1:0,hat:Math.max(0,hats.indexOf(hat)),beard:senior&&gender==='男'?1:0,
    specs:Number(['老师','作家','医生'].includes(job)||senior),skin:1,build:young?0:gender==='男'?2:1,
    mood,coat:coats.indexOf(coat),color:hue[likes[0]]??0
  }
  if(keep)Object.assign(adjusted,{
    cut:cuts.indexOf(native.cut),hat:hats.indexOf(native.hat??null),beard:beards.indexOf(native.beard??null),
    specs:Number(!!native.specs),skin:nearest(tones,native.skin),hair:nearest(hair,native.hair),color:nearest(colors,base.color),
    build:native.build<1?0:native.build>1.14?2:1,coat:Math.max(0,coats.indexOf(native.coat))
  })
  const a={...adjusted,...edits}
  if(keep&&!Object.keys(edits).length)return {style:native,color:base.color,choices:a,native:true}
  const shirt=keep&&edits.color==null?base.color:colors[a.color],accent=colors[(a.color+5)%colors.length]
  const expression=[...moods[a.mood]]
  if(senior)expression[3]='lines'
  const style={skin:tones[a.skin],hair:hair[a.hair],cut:cuts[a.cut],beard:beards[a.beard],specs:!!a.specs,
    hat:hats[a.hat],hatColor:hats[a.hat]==='toque'?0xffefcf:mix(shirt,0xffecb0,.15),
    coat:coats[a.coat],prop:base&&base.job===info.details.job?native.prop:prop,trim:mix(accent,0xffe6a7,.4),expression,build:[.89,1.04,1.19][a.build],
    height:young?.78:senior?.95:gender==='男'?1.08:1,lean:senior?.16:traits.includes('外向')?.1:.035,
    stride:senior?.76:traits.includes('外向')?1.16:.98,stance:[.15,.19,.23][a.build]}
  if(keep){
    for(const k of ['skin','hair','coat','build','height','lean','stride','stance'])if(edits[k]==null)style[k]=native[k]
    if(edits.mood==null)style.expression=native.expression
    if(edits.color==null)style.trim=native.trim
    if(edits.hat==null&&edits.color==null)style.hatColor=native.hatColor||native.hair
  }
  style.locks=mix(style.hair,0x27192b,.42);style.glint=mix(style.hair,0xffca8c,.27)
  style.seam=mix(style.hatColor,0x2e1a30,.29);style.fabric=mix(style.trim,0x2a1c33,.34)
  return {style,color:shirt,choices:a}
}
// Eight pages of twelve combinations. Each row varies silhouette, clothes,
// face and palette, and keeps the resident's age, gait and work prop.
export function preset(i){
  const page=Math.floor(i/12),j=i%12
  return {cut:(i+page*4)%presetCuts.length,hair:(page+j*3)%hair.length,hat:j%3===0?0:(i+3*page)%10+1,
    specs:Number((j+page)%4===0),beard:(i+page)%7===0?1+page%3:0,skin:(page+Math.floor(j/2))%tones.length,
    mood:(page+j)%6,build:(j+page)%3,coat:(j+page*3)%coats.length,color:(j*5+page)%colors.length}
}
