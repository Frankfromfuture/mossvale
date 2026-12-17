import {mix} from './raster.js'
import {portrait} from './portraits.js'

// The street figures and the 40×48 portraits share their palette and silhouettes.
// Build changes the shoulders and hips independently of leg length and stride.
const profiles={
  石叔:{height:.96,build:1.26,lean:.14,stride:.83,stance:.26,skin:0xcf895b,hair:0x948379,cut:'crop',beard:'moustache',hat:'flat',hatColor:0x74614a,coat:'bib',trim:0xebd8a0,prop:'sack'},
  小陶:{height:1.02,build:.88,lean:.02,stride:.89,stance:.15,skin:0xf1bc85,hair:0x422b2a,cut:'bun',specs:true,coat:'skirt',trim:0xffdb88,prop:'book'},
  方婶:{height:.93,build:1.28,lean:-.04,stride:.8,stance:.23,skin:0xe9a26f,hair:0x5a352c,cut:'curls',coat:'skirt',trim:0xf8cab4,prop:'keys'},
  林遥:{height:1.14,build:.82,lean:-.1,stride:1.13,stance:.17,skin:0xde9a6a,hair:0x2c2336,cut:'braid',specs:true,coat:'long',trim:0xac99ec,prop:'scope'},
  陈榫:{height:1.08,build:1.27,lean:.1,stride:1.17,stance:.29,skin:0xbe764c,hair:0x452728,cut:'crop',beard:'full',coat:'belt',trim:0x624331,prop:'wood'},
  阿梨:{height:.9,build:1.05,lean:.04,stride:.78,stance:.18,skin:0xf5bc8b,hair:0x8f4428,cut:'bob',hat:'toque',hatColor:0xfff4d9,coat:'bib',trim:0xffedc8,prop:'loaf'},
  闻舟:{height:1.1,build:.89,lean:.05,stride:1.04,stance:.14,skin:0xe7ab76,hair:0x392828,cut:'part',coat:'vest',trim:0xd5a753,prop:'watch'},
  小满:{height:.91,build:.91,lean:.19,stride:1.1,stance:.19,skin:0xe69a5c,hair:0x562e21,cut:'pony',hat:'visor',hatColor:0x3182b3,coat:'strap',trim:0xd99742,prop:'letter'},
  顾宁:{height:1.06,build:.92,lean:0,stride:.97,stance:.16,skin:0xf5c796,hair:0x2d2631,cut:'bob',specs:true,coat:'long',trim:0x248b83,prop:'case'},
  岑爷爷:{height:.95,build:1.03,lean:.32,stride:.66,stance:.24,skin:0xcd8d62,hair:0xe8dcc6,cut:'crop',beard:'full',hat:'straw',hatColor:0xf1cd73,coat:'vest',trim:0x674a35,prop:'cane'},
  夏青:{height:.97,build:.91,lean:.07,stride:.93,stance:.16,skin:0xf1ae83,hair:0x733924,cut:'flower',coat:'bib',trim:0x739444,prop:'flowers'},
  乔木:{height:1.09,build:1.05,lean:.07,stride:1.06,stance:.22,skin:0xaa6848,hair:0x32262a,cut:'curls',beard:'chin',coat:'bib',trim:0xc59461,prop:'cup'},
  苏页:{height:.94,build:.84,lean:.11,stride:.74,stance:.15,skin:0xe9b580,hair:0x3a2935,cut:'bob',specs:true,coat:'skirt',trim:0xe6cba0,prop:'stack'},
  钱多:{height:.92,build:1.33,lean:-.08,stride:.76,stance:.27,skin:0xe6a06a,hair:0x3e2a2a,cut:'receding',beard:'moustache',coat:'vest',trim:0x493447,prop:'purse'},
  老路:{height:1.04,build:1.08,lean:-.04,stride:.95,stance:.2,skin:0xc98b58,hair:0xc5b7a0,cut:'part',beard:'moustache',hat:'peak',hatColor:0x33476a,coat:'belt',trim:0xd44831,prop:'flag'},
  南星:{height:1.13,build:1.01,lean:.1,stride:1.18,stance:.24,skin:0xd9935f,hair:0x442a26,cut:'pony',hat:'wool',hatColor:0x263b58,coat:'long',trim:0x294463,prop:'lamp'},
  鱼伯:{height:.97,build:1.19,lean:.08,stride:.85,stance:.25,skin:0xc98351,hair:0x827369,cut:'crop',beard:'chin',hat:'wrap',hatColor:0xc34934,coat:'bib',trim:0xe9e1bb,prop:'pan'},
  温棠:{height:1.01,build:1.07,lean:-.06,stride:.81,stance:.14,skin:0xeeb88e,hair:0x302533,cut:'bun',coat:'sash',trim:0xf3b875,prop:'linen'},
  阿汀:{height:1.1,build:1.23,lean:.12,stride:1.21,stance:.3,skin:0xad6a4b,hair:0x442d28,cut:'crop',beard:'full',hat:'wool',hatColor:0xb94a28,coat:'sailor',trim:0xefe6c8,prop:'rope'},
  果果:{height:.87,build:.96,lean:.08,stride:.82,stance:.19,skin:0xe9a269,hair:0x733b2a,cut:'braid',hat:'straw',hatColor:0xe6aa47,coat:'skirt',trim:0xf7d992,prop:'basket'},
  冬仔:{height:.86,build:.96,lean:.23,stride:1.12,stance:.33,skin:0xce8651,hair:0x332529,cut:'crop',hat:'back',hatColor:0xe36d33,coat:'hood',trim:0x92be52,prop:'board',shoes:0xffeac8},
  七月:{height:.99,build:.85,lean:.09,stride:.94,stance:.2,skin:0xe8a679,hair:0x4b3028,cut:'bob',hat:'beret',hatColor:0x993947,coat:'sash',trim:0x31686e,prop:'paint'},
  莫笛:{height:1.06,build:.9,lean:.03,stride:1.07,stance:.23,skin:0xb17451,hair:0x30232b,cut:'curls',specs:true,coat:'scarf',trim:0xf6bb55,prop:'lute'},
  老麦:{height:1.04,build:1.16,lean:.06,stride:.95,stance:.23,skin:0xe8a973,hair:0x543524,cut:'part',specs:true,beard:'moustache',hat:'flat',hatColor:0xb27834,coat:'vest',trim:0xffd785,prop:'purse'},
  周圆:{height:1.11,build:1.16,lean:.12,stride:1.24,stance:.28,skin:0xe09660,hair:0x3b2724,cut:'pony',hat:'band',hatColor:0xffefd1,coat:'sport',trim:0xffdf67,prop:'ball',shoes:0xf3eee0}
}
const traveller={height:1,build:1,lean:.035,stride:1,stance:.21,skin:0xffbe80,hair:0x502b22,cut:'crop',hat:'visor',hatColor:0xffbd25,coat:'pack',trim:0x347773,prop:'pack',shoes:0xffefd3}
export const look=p=>p.style||profiles[p.name]||traveller

for(const profile of [...Object.values(profiles),traveller]){
  profile.locks=mix(profile.hair,0x27192b,.42)
  profile.glint=mix(profile.hair,0xffca8c,.27)
  profile.seam=mix(profile.hatColor||profile.hair,0x2e1a30,.29)
  profile.fabric=mix(profile.trim,0x2a1c33,.34)
}

const faces=new WeakMap()
export function face(p){
  const style=look(p)
  if(!faces.has(style))faces.set(style,portrait(style,p.color))
  return faces.get(style)
}
