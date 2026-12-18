import {readKit} from './pack-kit.js'
import {validName} from '../../shared/town-special.mjs'
import {options,appearance,colors} from './guest-look.js'
import {look} from './wardrobe.js'
import {mix} from './raster.js'

// The original traveller remains an outfit, including the gold visor and red shirt.
export const dyes=[...colors,0xed4c29]
export const footwear=[0xffefd3,0x303249,0xac542f,0x2a8b80,0xde4655,0xf6b735]
export const wardrobe={...options,coat:[...options.coat,'旅行装'],color:[...options.color,'朱红'],shoes:['鞋履','米白布鞋','墨蓝布鞋','栗色皮鞋','松石球鞋','莓红皮鞋','金穗礼鞋']}
export const defaultPlayerName='Frankie'
const defaults={cut:0,hair:1,skin:1,hat:1,specs:0,beard:0,mood:0,build:1,coat:11,color:12,shoes:0}
export function playerProfile(raw){
  const outfit={...defaults}
  for(const key in defaults){
    const i=raw?.outfit?.[key]
    if(Number.isInteger(i)&&i>=0&&i<wardrobe[key].length-1)outfit[key]=i
  }
  // Older saves wrote the placeholder as a name. An explicit rename wins, even to 旅人.
  const nameSet=raw?.nameSet===true
  const saved=validName(raw?.name)?raw.name.trim():''
  const name=saved&&(saved!=='旅人'||nameSet)?saved:defaultPlayerName
  return {name,nameSet,pack:readKit(raw?.pack),gender:raw?.gender==='女'?'女':'男',
    age:Number.isInteger(raw?.age)&&raw.age>=1&&raw.age<=110?raw.age:22,outfit}
}
export function traveller({name,age,gender,outfit:a,pack:kit}){
  const base=look({}),red=a.color===12,pack=a.coat===11
  const dress=appearance({age,gender,job:'镇民',traits:[],likes:[]},a)
  const style=dress.style,color=red?0xed4c29:dress.color
  // Presentation only. Keep it on the outfit so copies for activities and
  // the fitting room use the same figure, independent of name or actor index.
  style.traveller=true
  style.kit=kit
  if(pack)style.coat=base.coat
  style.prop=pack?'pack':null
  style.shoes=footwear[a.shoes]
  if(red){
    style.trim=base.trim
    style.fabric=base.fabric
    style.hatColor=a.hat===1?base.hatColor:a.hat===9?0xffefcf:mix(color,0xffecb0,.15)
    style.seam=mix(style.hatColor,0x2e1a30,.29)
  }
  if(a.skin===defaults.skin)style.skin=base.skin
  if(a.hair===defaults.hair)for(const k of ['hair','glint','locks'])style[k]=base[k]
  if(a.build===defaults.build){style.build=base.build;style.stance=base.stance}
  if(age>=16&&age<60){style.height=gender==='女'?.96:base.height;style.stride=base.stride}
  if(a.mood===0&&age<60)style.expression=base.expression
  return {name,gender,age,style,color}
}
