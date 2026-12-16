import {builtIn} from './built-ins.js'
import {brass,cream,deep,iron,stone,tint,mix} from './raster.js'
import {pot} from './scenery.js'

// The five bays share their rails. Each inset is shallow enough to stay in
// the depth reserved for the back wall, behind the north aisle.
function bay(a,x,k,p){
  const {wood,cloth,trim,accent}=p
  const panel=(dx,z,w,h,c,y=-4.87,d=.15)=>a.box(x+dx,y,z,w,d,h,c)
  const oak=tint(wood,1.42)
  panel(0,.12,2.49,3.8,wood,-5)
  panel(0,.3,2.18,3.38,tint(wood,.69))
  if(k==='w'||k==='p'){
    const window=k==='w',base=window?.86:1.5
    panel(0,base-.12,2.21,3.64-base,window?cream:brass,-4.76)
    panel(0,base,1.99,3.39-base,0x8cbfd0,-4.67)
    panel(0,base,1.99,.45,0x47776c,-4.61)
    for(const d of [-.43,.45]){
      const at=(u,z)=>[x+u,-4.55,base+z]
      a.tri(at(d-.54,.43),at(d+.56,.43),at(d,1.34),d<0?0x466882:0x608994)
      a.tri(at(d-.23,.98),at(d+.2,.99),at(d,1.34),cream)
    }
    panel(.59,base+1.37,.23,.23,0xffdf88,-4.55,.04)
    if(window){
      panel(0,base,.11,2.53,cream,-4.48)
      panel(0,2.53,2.15,.09,cream,-4.48)
      for(const d of [-1,1]){
        for(let j=0;j<3;j++)panel(d*(1.07-j*.094),.75,.12,2.88,tint(cloth,1.1-j*.21),-4.4-j*.025)
        panel(d*.99,1.58,.38,.13,brass,-4.29)
      }
    }else{
      panel(0,.17,2.33,1.08,oak,-4.6,.68)
      for(const j of [-1,1])panel(j*.54,.63,.21,.1,brass,-4.22)
    }
    panel(0,base-.18,2.44,.12,oak,-4.54,.69)
    return
  }
  if(k==='f'){
    for(const d of [-1,1])for(let j=0;j<4;j++)
      panel(d*.96,.1+.44*j,.45,.42,j%2?0xaba291:0xc5b594,-4.64,.72)
    panel(0,.13,1.6,1.69,deep,-4.7)
    for(let i=-3;i<=3;i++){
      a.tuft(x+.18*i,-4.42,.65,.23,i%2?0xe56825:0xfcac36,.3,1.25+.45*Math.cos(i*3))
      a.tuft(x+.16*i,-4.27,.49,.14,0xffdd82,.12,1.3)
    }
    panel(0,.19,1.69,.23,iron,-4.32)
    panel(0,1.84,2.49,.23,oak,-4.56,.88)
    panel(0,2.07,2,1.72,stone,-4.73,.45)
    for(let j=0;j<4;j++)panel(0,2.31+j*.37,1.96,.045,0x968673,-4.49)
    for(const d of [-1,1]){panel(d*.63,2.07,.14,.45,cream,-4.36);panel(d*.63,2.5,.12,.16,brass,-4.36)}
    return
  }
  if(k==='t'){
    panel(0,.18,1.52,3.32,oak,-4.71,.39)
    panel(0,.43,1.03,1.77,deep,-4.46)
    panel(0,.95,.08,1.34,brass,-4.33)
    for(let i=0;i<12;i++){
      const t=Math.PI*i/6
      panel(.62*Math.cos(t),2.75+.62*Math.sin(t),.22,.22,brass,-4.47)
      panel(.29*Math.cos(t),.82+.29*Math.sin(t),.21,.21,brass,-4.32)
    }
    panel(0,2.32,1.03,1.06,cream,-4.39)
    a.line([x-.42,-4.24,3.02],[x,-4.24,2.8],deep,2)
    a.line([x,-4.24,2.8],[x+.21,-4.24,3.23],deep,2)
    return
  }
  if(k==='k'){
    panel(0,1.22,2.15,2.31,0x284b42,-4.69)
    for(let i=0;i<5;i++)panel(-.25,1.57+i*.37,1.16+.35*Math.cos(i*5),.073,cream,-4.58)
    panel(.78,1.49,.08,1.82,brass,-4.57)
    panel(0,1.08,2.32,.13,oak,-4.57,.64)
    return
  }
  const goods=[cloth,trim,0xffdfa0,0xc55c3b,0x487983,0x95984e]
  const rows=k==='m'?5:k==='o'||k==='g'?3:4
  const pitch=3.47/rows
  for(let i=0;i<rows;i++){
    const z=.19+i*pitch
    panel(0,z,2.34,.125,oak,-4.58,.69)
    if(k==='v'){
      for(let j=-2;j<=2;j++){
        const u=x+j*.41,h=.34+a.r()*.16,c=a.pick([0x43593c,0xab5c34,0x35546a,0x70353e])
        a.round(u,-4.52,z+.13,.155,h,c,7)
        a.round(u,-4.52,z+.13+h,.151,.1,c,7,.064)
        a.round(u,-4.52,z+.23+h,.064,.12,c,7)
        panel(j*.41,z+.23,.22,.18,cream,-4.37,.04)
      }
      panel(0,z+.13,2.3,.065,brass,-4.22,.04)
    }else if(k==='r'){
      for(let j=-2;j<=2;j++)panel(j*.4,z+.14,.29,.46+.17*a.r(),a.pick(goods),-4.53,.45)
      panel(0,z+.36,2.11,.085,brass,-4.25)
    }else if(k==='m'){
      for(const j of [-1,0,1]){
        panel(j*.73,z+.13,.66,.5,a.r()<.22?deep:oak,-4.58,.51)
        panel(j*.73,z+.32,.33,.132,cream,-4.29)
      }
    }else if(k==='b'){
      for(let j=-3;j<=3;j++){
        const u=.289*j,h=.43+.29*a.r()
        panel(u,z+.12,.25,h,a.pick(goods),-4.54,.45)
        if(j%2===0)panel(u,z+.23,.23,.06,brass,-4.29)
      }
    }else if(k==='o'){
      for(const d of [-.59,.45])pot(a,x+d,-4.54,z+.13,a.pick([cloth,cream,accent]))
    }else if(k==='g'){
      for(let j=-1;j<=1;j++){
        a.round(x+j*.64,-4.57,z+.12,.325,.71,0xb07a48,8,.27)
        a.round(x+j*.64,-4.57,z+.67,.31,.085,iron,8)
      }
    }else{
      for(let j=-2;j<=2;j++){
        const u=x+j*.41,h=k==='d'?.34:.27+a.r()*.26,c=k==='d'?a.pick(goods):j%2?cream:trim
        a.round(u,-4.52,z+.12,.16,h,c,7,.21)
        a.round(u,-4.52,z+.12+h,.2,.105,k==='d'?brass:c,7,.14)
      }
    }
  }
}
function carpet(a,{scheme:p,main:m,rug},cloth){
  const x=m.x*.56,y=.82+m.y*.33,edge=0xf4dcad
  if(rug===2){
    for(const [i,c] of [p.trim,edge,cloth,mix(cloth,edge,.39),cloth].entries())
      a.round(x,y,.04+i*.016,[3.01,2.86,2.67,1.36,1.15][i],.015,c,12)
    for(let j=0;j<12;j++){
      const t=j*Math.PI/6
      a.box(x+2.25*Math.cos(t),y+2.25*Math.sin(t),.098,.23,.23,.022,edge)
    }
    return
  }
  const w=rug===1?4.52:6.56,d=rug===3?4.19:5.9
  for(const [j,c] of [p.trim,edge,cloth,mix(cloth,edge,.12)].entries())
    a.box(x,y,.04+j*.019,w-j*.31,d-j*.31,.018,c)
  // A woven alpine star or a chain of lozenges at the exposed foot.
  const v=y+d*.22
  for(const dir of [-1,1])for(const sign of [-1,1]){
    const at=(u,h)=>[x+dir*u,v+sign*h,.117]
    a.quad(at(0,0),at(.49,.08),at(.85,.5),at(.16,.36),rug?edge:p.accent)
    a.quad(at(0,.24),at(.12,.43),at(0,.69),at(-.12,.43),p.trim)
    if(rug!==1)a.quad(at(1.22,0),at(1.69,.33),at(2.18,0),at(1.69,.09),edge)
  }
  for(const sign of [-1,1]){
    for(let i=-4;i<=4;i++){
      const u=x+i*(w-1.6)/9,v=y+sign*(d/2-.63)
      a.quad([u-.21,v,.12],[u,v-.17,.12],[u+.21,v,.12],[u,v+.17,.12],i%2?p.accent:cream)
    }
    for(let j=-9;j<=9;j++)a.box(x+w*j/20,y+sign*d*.5,.044,.115,.39,.018,edge)
  }
}

function paving(a,p){
  const {floor,material,trim,accent}=p
  // Flush seams. Slabs and woven mats have no raised lips to cast little shadows.
  const top=(x,y,w,d,c,z=.03)=>a.box(x,y,z,w,d,0,c)
  if(material==='tatami'){
    for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
      const x=i*2.69,y=j*3.59
      top(x,y,2.61,3.52,tint(floor,(i+j)%2?1.04:.96))
      for(const d of [-1,1])top(x+d*1.23,y,.13,3.51,trim,.039)
      for(let s=-4;s<=4;s++)top(x,y+s*.37,2.24,.06,tint(floor,.87),.039)
    }
  }else if(material==='parquet'){
    for(let i=-4;i<=4;i++)for(let j=-3;j<=3;j++)for(let n=-1;n<=1;n++){
      const across=(i+j)%2===0,c=tint(floor,.87+.23*a.r())
      top(i*1.5+(across?0:n*.5),j*1.52+(across?n*.51:0),across?1.49:.49,across?.49:1.51,c)
    }
  }else if(material==='brick'||material==='slate'){
    const brick=material==='brick',rows=brick?16:9,w=brick?1.35:2.25,d=10.8/rows
    for(let j=0;j<rows;j++)for(let x=-6.75-(j%2)*w/2;x<6.74;x+=w){
      const l=Math.max(-6.75,x),r=Math.min(6.75,x+w)
      top((l+r)/2,(j+.5)*d-5.4,r-l-.045,d-.045,tint(floor,.88+.18*a.r()))
    }
    for(const side of [-1,1])top(5.86*side,0,.14,10.72,mix(floor,accent,.55),.038)
  }else if(p.tile){
    for(let j=-5;j<=5;j++)for(let i=-6;i<=6;i++){
      const alt=(i+j)%2===0,check=material==='check'
      top(i*1.04,j*.98,1.01,.956,check&&alt?mix(floor,trim,.52):tint(floor,alt?.96:1.04))
      if(!check&&alt)top(i*1.04,j*.98,.21,.21,trim,.038)
    }
    if(material==='mosaic')for(const d of [-1,1]){
      top(5.77*d,0,.15,9.02,trim,.038)
      top(0,4.5*d,11.7,.15,trim,.038)
    }
  }else{
    for(let j=0;j<24;j++){
      const y=-5.16+j*.45
      top(0,y,13.46,.43,tint(floor,.92+.15*a.r()))
      for(let i=-2;i<=2;i++)top(i*3.1+j%2*1.4-.8,y,.039,.41,p.wood,.037)
    }
  }
}

function inlay(a,decor,cottage,hotel){
  const {scheme:p}=decor
  if(hotel)return
  if(cottage||p.material==='kilim'||p.material==='bedroom'){
    carpet(a,decor,cottage?.rug??p.cloth)
  }else if(p.material==='runner'){
    for(const [i,c] of [p.trim,p.accent,p.cloth].entries())
      a.box(0,1.32,.04+i*.016,3.2-i*.23,7.19-i*.14,.015,c)
    for(let i=-3;i<=3;i++)for(const x of [-1.02,1.02])
      a.box(x,1.43+i*.96,.09,.16,.29,.012,p.accent)
  }else if(p.material==='compass'){
    const at=(t,r,z)=>[r*Math.cos(t),1+r*Math.sin(t),z]
    for(const [i,c] of [p.accent,p.trim,p.floor].entries())a.round(0,1,.04+i*.012,3.29-i*.12,.012,c,32)
    for(let i=0;i<8;i++){
      const t=i*Math.PI/4,tip=at(t,i%2?1.72:2.86,.09)
      a.tri(at(0,0,.09),at(t-.39,.84,.09),tip,p.accent)
      a.tri(at(0,0,.09),at(t+.39,.84,.09),tip,p.trim)
    }
  }
}

export function interiorShell(a,decor,cottage,hotel=false){
  const {scheme:p,wall}=decor
  const plaster=cottage?mix(cottage.wall,cream,.63):p.plaster
  a.box(0,0,-.45,13.5,10.84,.45,p.wood)
  paving(a,p)
  inlay(a,decor,cottage,hotel)
  a.box(-6.6,0,0,.31,10.73,4.06,plaster)
  a.box(0,-5.24,0,13.37,.31,4.06,plaster)
  for(const h of [.06,3.94]){
    a.box(-6.58,0,h,.38,10.78,.25,p.wood)
    a.box(0,-5.23,h,13.41,.36,.25,p.wood)
  }
  const slats=['boards','slate','brick'].includes(p.material)
  const screen=p.material==='tatami'
  if(!cottage){
    a.box(-6.39,0,.12,.18,10.66,.78,p.trim)
    a.box(-6.26,0,.86,.19,10.66,.091,p.accent)
  }
  for(const j of [-1,0,1]){
    const y=j*3.44-.09
    a.box(-6.39,y,1,.14,2.33,2.56,p.wood)
    a.box(-6.26,y,1.13,.11,2.05,2.14,0x92c6d2)
    a.box(-6.2,y,1.15,.08,2.04,.61,0x669085)
    a.box(-6.16,y,1.15,.11,.12,2.2,cream)
    a.box(-6.16,y,2.23,.12,2.05,.12,cream)
    a.box(-6.18,y,.93,.51,2.31,.17,p.wood)
    if(!cottage){
      if(slats){
        for(let i=0;i<4;i++)a.box(-6.09,y,2.72+i*.18,.14,2.32,.12,i%2?p.trim:p.wood)
      }else if(screen){
        for(const d of [-1,1]){
          a.box(-6.12,y+d*.56,1.15,.1,.07,2.2,p.wood)
          a.box(-6.12,y,2.23+d*.57,.1,2.09,.066,p.wood)
        }
      }else for(const d of [-1,1]){
        a.box(-6.13,y+d*1.12,.78,.24,.4,2.83,p.cloth)
        a.box(-6.11,y+d*1.12,1.74,.29,.41,.127,brass)
      }
      a.box(-6.16,y,3.42,.29,2.8,.26,p.trim)
      if(j<1){
        a.box(-6.28,y+1.7,.23,.27,.16,3.8,p.wood)
        a.box(-6.05,y+1.7,2.28,.34,.38,.61,0xffd977)
        for(const z of [2.2,2.89])a.box(-6.05,y+1.7,z,.45,.45,.1,iron)
      }
    }
  }
  for(let j=0;j<5;j++)if(wall[j]!=='#'&&(!cottage||j===0||j===4))bay(a,(j-2)*2.5,wall[j],p)
  const start=wall.indexOf('#'),end=wall.lastIndexOf('#')
  if(start>=0)builtIn(a,decor,(start+end-4)*1.25,(end-start+1)*2.5)
  // Small entry runner. Leave the threshold and stair treads uncovered.
  if(hotel||p.material==='runner'||p.material==='compass')return
  for(let j=-1;j<=1;j++)a.box(j*.53,4.08,.065,.49,.83,.034,j?p.trim:p.accent)
  for(const i of [-1,1])a.box(0,4.08+i*.31,.101,1.61,.056,.01,cream)
}

// Keep a faint skylight tint in the furnishing preview.
export function lightRoom(a,decor){
  a.finish()
  const glow=(x,y,z,r,c,power)=>{
    const [u,v]=a.at(x,y,z)
    for(let j=Math.max(0,Math.floor(v-r));j<Math.min(v+r,a.h);j++){
      for(let i=Math.max(0,Math.floor(u-r));i<Math.min(u+r,a.w);i++){
        const k=j*a.w+i
        if(a.z[k]<-.03)continue
        const f=1-((i-u)**2+(j-v)**2)/(r*r)
        if(f>0)a.color[k]=mix(a.color[k],c,f*f*power)
      }
    }
  }
  for(let i=-1;i<=1;i++)glow(-6.12,i*3.44,2.2,28,0xc3ebe7,.22)
  return a
}
