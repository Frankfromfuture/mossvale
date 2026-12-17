import {cream,timber,brass,mix} from './raster.js'
import {pot} from './scenery.js'

export const fabric=[0xbb6650,0x548473,0xd6a15a,0x667da4,0xb97e94]
export const swatches=['柿子','松针','蜂蜜','海蓝','蔷薇']
export const surfaces=['吧台左侧','吧台中间','吧台右侧','墙架左侧','墙架右侧','窗边柜']
export const shelfAt=[[-1.65,-.11,1.34],[0,-.05,1.36],[1.65,-.11,1.34],[3.28,-3.97,1.46],[4.99,-3.97,1.46],[-5.12,-3.14,1.02]]
export const tones={table:['木桌','榉木','胡桃木','白蜡木'],wall:['墙纸',...swatches],rug:['地毯',...swatches],curtains:['窗帘',...swatches],bedding:['床单',...swatches]}

export function cottageWalls(a,c){
  for(let j=0;j<3;j++){
    const y=j*3.44-3.53
    for(const side of [-1,1])for(let i=0;i<3;i++)
      a.box(-6.04+i*.034,y+side*(1.11-i*.12),1,.11,.13,2.59,mix(fabric[c.curtains],cream,i*.13))
    a.box(-6.07,y,3.38,.12,2.73,.26,fabric[c.curtains])
  }
  const wood=[0xc9884b,0x865039,0xe5c999][c.table]
  a.id=301
  for(const x of [-2,2])for(const y of [-1.06,.09])a.box(x,y,.035,.28,.28,1.19,timber)
  a.box(0,-.49,1.02,4.48,1.46,.18,timber)
  a.box(0,-.49,1.18,4.74,1.64,.16,wood)
  a.box(0,-.5,1.34,1.03,1.67,.025,cream)
  // The espresso machine sits on the staff side, clear of the three display spots.
  const enamel=0x24685e,steel=0x4d4540
  a.box(-.33,-.96,1.35,2.14,.71,.11,brass)
  a.box(-.33,-1.18,1.42,2.07,.33,.93,enamel)
  a.box(-.33,-.98,2.04,2.19,.8,.39,enamel)
  a.box(-.33,-.98,2.43,2.25,.84,.07,brass)
  for(const x of [-.86,.2]){
    a.box(x,-.74,1.91,.31,.33,.16,steel)
    a.round(x,-.73,1.47,.2,.25,cream,10,.23)
    a.round(x,-.73,1.72,.17,.02,0x5e3827,9)
    a.box(x,-.56,2.17,.34,.047,.12,brass)
  }
  a.round(1.16,-.89,1.34,.32,.51,steel,10)
  a.round(1.16,-.89,1.85,.21,.57,0x965533,10,.42)
  a.round(1.16,-.89,2.42,.44,.07,brass,10)
  a.id=302
  a.box(-5.12,-3.14,0,1.56,1.24,1.02,wood)
  a.id=0
  a.box(4.15,-4.18,1.32,3.45,1.14,.14,wood)
  for(const x of [2.83,5.46])a.box(x,-4.49,.82,.14,.39,.51,timber)
  // The little picture is sampled from the actual print, not a stock landscape.
  a.box(0,-4.89,1.08,4.32,.22,2.74,timber)
  a.box(0,-4.73,1.23,4.02,.08,2.43,cream)
  if(c.print){
    for(let i=0;i<24*14;i++)a.box(-1.72+i%24*.15,-4.65,3.33-Math.floor(i/24)*.15,.16,.055,.16,c.print[i])
  }else{
    for(let i=-2;i<=2;i++)a.tuft(i*.47,-4.64,2.22+.35*Math.cos(i),.32,0x508674,.09,1.4)
  }
}

export function ornaments(a,c){
  c.shelf.forEach((kind,i)=>{
    if(!kind)return
    const [x,y,z]=shelfAt[i]
    a.id=i<3?301:i===5?302:0
    switch(kind){
      case 'flower':pot(a,x,y,z,0xf291ac);break
      case 'herb':
        a.round(x,y,z,.29,.43,0xb35b42,8,.4)
        for(let j=-2;j<=2;j++)a.tuft(x+j*.12,y,z+.49+.08*Math.cos(j),.26,0x6a9e51,.22,1+c.growth*.37)
        break
      case 'lamp':
        a.round(x,y,z,.32,.14,timber);a.round(x,y,z+.14,.081,.61,brass)
        a.round(x,y,z+.66,.57,.65,c.dark?0x9c7760:0xffda72,10,.33)
        a.round(x,y,z+1.31,.13,.11,brass);break
      case 'shell':
        a.round(x,y,z,.28,.12,timber);a.round(x,y,z,.048,1.57,brass)
        a.round(x,y,z+1.4,.48,.26,0x449ca6,9,.15)
        for(let j=-1;j<=1;j++){
          a.line([x+j*.32,y,z+1.4],[x+j*.32,y,z+.37+.2*Math.abs(j)],brass)
          a.round(x+j*.32,y,z+.32+.2*Math.abs(j),.16,.29,cream,7,.04)
        }break
      case 'toy':
        a.box(x,y,z,.98,.38,.32,0x9f5038)
        a.box(x,y,z+.32,.08,.08,.87,timber)
        for(let j=0;j<5;j++)a.box(x+.16,y,z+.39+.16*j,.69-j*.132,.07,.16,cream)
        break
      case 'book':
        for(let j=0;j<3;j++)a.box(x,y,z+j*.134,.93,.73,.13,[0xaf5640,cream,0x426873][j]);break
      case 'apple':
        a.round(x,y,z,.46,.37,brass)
        for(let j=-1;j<=1;j++)a.round(x+j*.24,y,z+.32+.08*Math.cos(j),.23,.42,0xce4839)
        break
      case 'star':
        a.box(x,y,z,1,.12,1.07,0x38516f)
        for(let j=0;j<5;j++)a.box(x+j*.17-.36,y+.12,z+.47+.27*Math.sin(j*4),.11,.12,.13,cream)
        break
      case 'tea':
        a.round(x,y,z,.43,.55,0x4f8b8c);a.round(x,y,z+.54,.3,.14,cream)
        a.round(x,y,z+.68,.12,.14,brass);a.line([x,y,z+.27],[x+.57,y,z+.55],cream,3)
    }
  })
  a.id=0
}

export function showInterior(canvas,art){
  const {w,h,z,color}=art,ctx=canvas.getContext('2d')
  canvas.width=w;canvas.height=h
  const data=ctx.createImageData(w,h)
  for(let i=0;i<z.length;i++)if(z[i]>=-.4){
    const j=i*4,c=color[i]
    data.data[j]=c>>16;data.data[j+1]=(c>>8)&255;data.data[j+2]=c&255;data.data[j+3]=255
  }
  ctx.putImageData(data,0,0)
}

// Project the six occupied surfaces into the exact same room as the preview.
// A tap selects a spot. Dragging exchanges two objects without touching stock.
export function arrange(canvas,art,selected,move){
  const ctx=canvas.getContext('2d')
  const points=shelfAt.map(([x,y,z])=>art.at(x,y,z+.35))
  const paint=(hover,drag)=>{
    showInterior(canvas,art)
    for(const [i,[u,v]] of points.entries()){
      ctx.fillStyle='#48292a';ctx.fillRect(u-8,v-8,16,16)
      ctx.fillStyle=i===hover?'#ffd061':'#fff1c1';ctx.fillRect(u-6,v-6,12,12)
      ctx.fillStyle='#48292a';ctx.font='700 12px "Mossvale Autumn", sans-serif';ctx.textAlign='center'
      ctx.fillText(String(i+1),u,v+4)
    }
    if(drag){
      ctx.strokeStyle='#ffd061';ctx.lineWidth=2;ctx.setLineDash([3,3])
      ctx.beginPath();ctx.moveTo(...points[drag.from]);ctx.lineTo(drag.x,drag.y);ctx.stroke()
    }
  }
  const at=e=>{
    const r=canvas.getBoundingClientRect(),k=Math.min(r.width/art.w,r.height/art.h)
    const x=(e.clientX-r.left-r.width/2)/k+art.w/2,y=(e.clientY-r.top-r.height/2)/k+art.h/2
    let i=-1,d=24/k
    for(const [n,[u,v]] of points.entries()){
      const value=Math.hypot(u-x,v-y)
      if(value<d){i=n;d=value}
    }
    return {x,y,i}
  }
  paint(selected)
  let from=-1
  canvas.style.touchAction='none'
  canvas.onpointerdown=e=>{
    from=at(e).i
    if(from>=0){canvas.setPointerCapture(e.pointerId);paint(from)}
  }
  canvas.onpointermove=e=>{
    if(from<0)return
    const {x,y,i}=at(e)
    paint(i,{x,y,from})
  }
  canvas.onpointercancel=()=>{from=-1;paint(selected)}
  canvas.onpointerup=e=>{
    if(from<0)return
    const {i}=at(e)
    if(i>=0)move(from,i)
    else paint(selected)
    from=-1
  }
}
