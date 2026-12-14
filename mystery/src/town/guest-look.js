import {careers} from '../../shared/town-special.mjs'
import {mix} from './raster.js'

const cuts=['crop','bob','part','curls','bun','pony','braid','flower','receding']
const hats=[null,'visor','wool','beret','straw','flat','back','band','wrap','toque','peak']
const beards=[null,'chin','moustache','full']
const coats=['hood','scarf','belt','long','skirt','bib','vest','sash','strap','sport','sailor']
const moods=[['round',1,'smile','blush'],['happy',0,'laugh'],['steady',0,'calm'],['narrow',-1,'smile'],['round',-1,'grin','freckles'],['steady',-1,'calm']]
const tones=[0xffdab6,0xf2bb89,0xe1a66f,0xc98452,0xa76848,0x804836]
const hair=[0x2d2331,0x4c302a,0x814532,0xab6432,0xe7ba66,0xb7a698,0xeee4d5,0x4a4466]
const colors=[0x337674,0xdb9750,0x5164a3,0xb84540,0x9273b0,0x49834c,0xcb6c8e,0x33415b,0x975336,0x609dc6,0xf4d8a9,0x5d465a]
export const options={
  cut:['发型','短发','齐耳','侧分','卷发','发髻','马尾','麻花辫','花饰','高发际'],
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
export function appearance(info,custom){
  const {age,gender,job,traits,likes}=info
  const female=gender==='女',senior=age>=60,young=age<16
  const [,,prop,coat,hat]=careers[job]
  const mood=({温柔:0,慢热:3,外向:1,寡言:2,幽默:4,直率:2,细心:0,理性:2,嘴硬:5,敏感:3,疏离:5,倔强:5})[traits[0]]??0
  const adjusted={
    cut:female?(senior?4:young?6:age>38?1:5):gender==='男'?(senior?8:young?0:2):3,
    hair:age>74?6:senior?5:female?1:0,hat:Math.max(0,hats.indexOf(hat)),beard:senior&&gender==='男'?1:0,
    specs:Number(['老师','作家','医生'].includes(job)||senior),skin:1,build:young?0:gender==='男'?2:1,
    mood,coat:coats.indexOf(coat),color:hue[likes[0]]??0,...overrides(custom)
  }
  const a=adjusted,shirt=colors[a.color],accent=colors[(a.color+5)%colors.length]
  const expression=[...moods[a.mood]]
  if(senior)expression[3]='lines'
  const style={skin:tones[a.skin],hair:hair[a.hair],cut:cuts[a.cut],beard:beards[a.beard],specs:!!a.specs,
    hat:hats[a.hat],hatColor:hats[a.hat]==='toque'?0xffefcf:mix(shirt,0xffecb0,.15),
    coat:coats[a.coat],prop,trim:mix(accent,0xffe6a7,.4),expression,build:[.89,1.04,1.19][a.build],
    height:young?.78:senior?.95:gender==='男'?1.08:1,lean:senior?.16:traits.includes('外向')?.1:.035,
    stride:senior?.76:traits.includes('外向')?1.16:.98,stance:[.15,.19,.23][a.build]}
  style.locks=mix(style.hair,0x27192b,.42);style.glint=mix(style.hair,0xffca8c,.27)
  style.seam=mix(style.hatColor,0x2e1a30,.29);style.fabric=mix(style.trim,0x2a1c33,.34)
  return {style,color:shirt,choices:a}
}
// Eight pages of twelve combinations. Each row varies silhouette, clothes,
// face and palette, and keeps the resident's age, gait and work prop.
export function preset(i){
  const page=Math.floor(i/12),j=i%12
  return {cut:(i+page*4)%cuts.length,hair:(page+j*3)%hair.length,hat:j%3===0?0:(i+3*page)%10+1,
    specs:Number((j+page)%4===0),beard:(i+page)%7===0?1+page%3:0,skin:(page+Math.floor(j/2))%tones.length,
    mood:(page+j)%6,build:(j+page)%3,coat:(j+page*3)%coats.length,color:(j*5+page)%colors.length}
}
