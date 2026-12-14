// The street figures and the 20×24 portraits share their palette and silhouettes.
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
  周圆:{height:1.11,build:1.16,lean:.12,stride:1.24,stance:.28,skin:0xe09660,hair:0x3b2724,cut:'pony',hat:'band',hatColor:0xffefd1,coat:'sport',trim:0xffdf67,prop:'ball',shoes:0xf3eee0}
}
const traveller={height:1,build:1,lean:.035,stride:1,stance:.21,skin:0xffbe80,hair:0x502b22,cut:'crop',hat:'visor',hatColor:0xffbd25,coat:'pack',trim:0x347773,prop:'pack',shoes:0xffefd3}
export const look=p=>profiles[p.name]||traveller

const ink=0x382535,linen=0xfff1cf,gold=0xffd153
const patch=(colour,d)=>'<path fill="#'+colour.toString(16).padStart(6,'0')+'" d="'+d+'"/>'
const hats={
  flat:'M4 4H6V3H14V4H16V5H18V7H2V5H4Z',
  visor:'M5 2H14V3H16V6H18V8H3V4H5Z',
  peak:'M3 2H17V3H18V5H16V8H4V5H2V3H3Z',
  wool:'M8 0H12V2H15V3H16V5H17V8H3V5H4V3H5V2H8Z',
  back:'M5 3H7V2H13V3H16V5H18V7H3V5H5Z M8 5V7H12V5Z',
  wrap:'M4 4H6V3H14V4H16V5H17V8H16V7H5V8H3V10H1V7H3V5H4Z',
  band:'M3 6H17V8H3Z',
  straw:'M6 1H14V2H15V5H18V6H20V8H0V6H2V5H5V2H6Z',
  toque:'M4 1H8V0H12V1H16V2H18V5H16V8H4V5H2V2H4Z',
  beret:'M10 0H12V2H16V3H18V6H14V7H6V8H2V5H3V4H5V3H10Z'
}
const haircuts={
  bun:'M9 0H14V1H15V4H13V5H9V4H8V1H9Z',
  bob:'M3 6H17V17H14V19H6V17H3Z',
  pony:'M13 3H17V5H19V12H18V15H16V11H14Z',
  braid:'M14 5H17V11H18V16H17V19H15V21H13V16H14Z',
  curls:'M2 5H4V3H6V2H8V1H12V2H15V4H17V5H18V9H17V13H16V15H4V13H3V10H2Z'
}
export function face(p){
  const {hair,skin,cut,hat,hatColor,beard,specs,trim,coat,build}=look(p)
  let svg='<svg viewBox="0 0 20 24" class="face" shape-rendering="crispEdges" aria-hidden="true">'
  const draw=(c,d)=>{svg+=patch(c,d)}
  draw(ink,'M6 3H14V4H16V6H17V9H18V13H16V15H14V17H17V18H19V20H20V24H0V20H1V18H3V17H6V15H4V13H2V9H3V6H4V4H6Z')
  draw(hair,'M6 3H14V4H16V6H17V12H3V6H4V4H6Z')
  if(haircuts[cut])draw(hair,haircuts[cut])
  draw(skin,build>1.13?'M5 7H15V10H17V13H16V15H14V16H12V19H8V16H6V15H4V13H3V10H5Z':'M6 6H13V7H15V10H17V12H15V14H14V15H12V19H8V15H6V14H5V12H3V10H5V7H6Z')
  draw(hair,cut==='receding'?'M4 5H6V8H4ZM14 5H16V8H14Z':cut==='curls'?'M4 5H16V9H14V8H12V7H10V8H8V7H7V9H4Z':cut==='bob'?'M4 5H15V8H11V7H10V8H6V12H4Z':'M4 5H14V6H10V7H8V8H6V9H4Z')
  draw(0xc26848,'M5 12h2v1H5ZM13 12h2v1h-2ZM9 14h2v1H9Z')
  draw(ink,'M7 10h1v2H7ZM12 10h1v2h-1Z')
  if(specs)svg+='<path fill="none" stroke="#372939" d="M5.5 9.5h4v3h-4ZM10.5 9.5h4v3h-4ZM9 10.5h2"/>'
  if(beard==='moustache'||beard==='full')draw(hair,'M8 13H12V14H14V15H11V14H9V15H6V14H8Z')
  if(beard==='full')draw(hair,'M4 12H6V14H7V15H13V14H14V12H16V15H14V17H12V18H8V17H6V15H4Z')
  if(beard==='chin')draw(hair,'M8 15H12V17H11V18H9V17H8Z')
  if(hat){
    draw(hatColor,hats[hat])
    if(hat==='straw'||hat==='peak')draw(hat==='peak'?trim:0x9a482e,'M5 4H15V6H5Z')
    if(hat==='visor'||hat==='peak')draw(gold,'M9 3H11V5H9Z')
    if(hat==='toque'||hat==='wool')draw(0xd6b988,'M4 6H16V7H4Z')
  }
  if(cut==='flower'||cut==='bun'){
    draw(cut==='flower'?0xff7370:trim,'M3 6H4V5H6V6H7V8H6V9H4V8H3Z')
    draw(linen,'M4 6H6V8H4Z')
  }
  draw(p.color,build>1.13?'M4 17H8V18H12V17H16V18H19V20H20V24H0V20H1V18H4Z':'M6 17H8V18H12V17H14V18H16V19H18V21H19V24H1V21H2V19H4V18H6Z')
  if(coat==='bib'||coat==='pack')draw(trim,'M5 18H7V21H13V18H15V24H5Z')
  else if(coat==='strap')draw(trim,'M14 17H17V19H15V20H13V21H11V22H9V23H7V24H4V22H6V21H8V20H10V19H12V18H14Z')
  else if(coat==='sailor'||coat==='sport')draw(trim,'M3 20H17V21H3ZM1 23H19V24H1Z')
  else if(coat==='vest'||coat==='long')draw(trim,'M5 18H7V19H8V20H9V21H11V20H12V19H13V18H15V24H5Z')
  else draw(trim,'M5 17H8V18H12V17H15V19H13V20H11V22H9V20H7V19H5Z')
  draw(linen,'M9 18H11V19H9ZM10 22H11V23H10Z')
  return svg+'</svg>'
}
