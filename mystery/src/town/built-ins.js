import {brass,cream,deep,iron,tint,mix} from './raster.js'

// Back wall display, between the original posts. All ledges end behind the
// north aisle (y = -4.1). Coordinates are local to the centre of this run.
export function builtIn(a,{address:id,scheme:p},cx,w){
  const {wood,trim,cloth,accent}=p
  const edge=w/2-.22
  const block=(x,z,width,height,c,y=-4.64,d=.11)=>a.box(cx+x,y,z,width,d,height,c)
  const mark=(x,z,u,v,c,n=2)=>a.line([cx+x,-4.49,z],[cx+u,-4.49,v],c,n)
  const panel=c=>block(0,.24,w-.31,3.49,c,-4.8,.18)
  const shelf=z=>block(0,z,w-.16,.13,tint(wood,1.48),-4.59,.8)
  const dot=(x,z,r,c)=>a.tuft(cx+x,-4.45,z,r,c,0)
  const ring=(x,z,r,c,n=2)=>{
    const u=t=>x+r*Math.cos(t*Math.PI/10),v=t=>z+r*Math.sin(t*Math.PI/10)
    for(let j=0;j<20;j++)mark(u(j),v(j),u(j+1),v(j+1),c,n)
  }
  const frame=(x,z,width,h,c)=>{
    block(x,z,width,h,wood)
    block(x,z+.09,width-.19,h-.18,c,-4.55,.054)
  }
  block(0,.06,w,3.91,wood,-4.98,.2)
  panel(tint(wood,.68))
  shelf(.16)
  block(0,3.79,w,.18,tint(wood,1.38),-4.65,.68)
  if(id==='school'){
    panel(trim)
    for(const x of [-1.18,1.22])block(x,.36,.076,3.29,0x518077)
    for(let j=0;j<4;j++){
      const z=1.29+j*.49
      mark(-3.16,z,-1.78+.25*Math.cos(j*2),z,cream,1)
    }
    mark(-.84,1.34,-.28,2.92,cream)
    mark(-.28,2.92,.79,1.34,cream)
    mark(.79,1.34,-.84,1.34,cream)
    ring(2.34,2.18,.71,0xfbe292)
    mark(1.63,2.18,3.06,2.18,cream,1)
    shelf(.83)
    block(-1.82,.97,.52,.16,accent,-4.4,.32)
    block(.42,.97,.38,.1,cream,-4.43,.12)
  }else if(id==='stars'){
    panel(0x101f42)
    for(const r of [.56,1.04,1.5])ring(-.87,2,r,0x668fb0,1)
    dot(-.87,2,.31,accent)
    for(const [x,z,r] of [[-.45,1.62,.11],[-1.82,2.43,.17],[.57,2.34,.2]])dot(x,z,r,cream)
    for(let i=0;i<27;i++)block(a.r()*6.7-3.35,.57+2.83*a.r(),.075,.085,cream)
    const stars=[[1.14,2.67],[1.62,2.55],[1.96,2.21],[2.12,1.79],[2.28,1.02],[3.17,1.08],[3.16,1.91],[2.12,1.79]]
    stars.forEach(([x,z],i)=>{if(i)mark(...stars[i-1],x,z,0x82add1,1);dot(x,z,.094,0xffe8a7)})
  }else if(id==='station'||id==='fairhall'){
    panel(id==='station'?0x202b36:trim)
    for(let i=0;i<5;i++){
      const z=.63+i*.6
      for(let j=-2;j<=2;j++){
        const x=j*edge*.39
        block(x,z,edge*.37,.49,tint(trim,1.32))
        const c=j===2?i%2?accent:0x7cd2a0:cream
        for(let k=0;k<3;k++)mark(x-.34+k*.23,z+.1,x-.34+k*.23,z+.17+.13*a.r(),c,1)
      }
    }
    for(const x of [-edge,edge])block(x,.32,.09,3.4,brass)
  }else if(id==='post'||id==='inn'||id==='shop'||id==='nursery'){
    const keys=id==='inn',envelopes=id==='post'
    panel(keys?trim:tint(wood,.81))
    for(let i=0;i<3;i++){
      const z=.37+i*1.09
      shelf(z)
      for(let j=-2;j<=2;j++){
        const x=j*.88
        if(keys){
          block(x,z+.63,.34,.21,brass)
          if((j+i)%4){
            ring(x,z+.57,.13,cream,1)
            mark(x,z+.47,x,z+.19,brass)
            mark(x,z+.22,x+.13,z+.22,brass)
          }
        }else if(envelopes){
          block(x,z+.14,.08,.98,wood,-4.63,.71)
          if(j<2&&(i-j)!==1){
            block(x+.44,z+.14,.72,.52,cream,-4.42)
            for(const s of [-1,1])a.line([cx+x+.44,-4.31,z+.34],[cx+x+.44+s*.34,-4.31,z+.62],i?trim:cloth,1)
          }
        }else if(id==='nursery'){
          block(x,z+.14,.81,.85,(j+i)%2?trim:wood,-4.53,.62)
          block(x,z+.52,.46,.24,cream,-4.19,.05)
          block(x,z+.31,.23,.12,brass,-4.16,.09)
        }else{
          const c=[cloth,cream,trim,accent,0x85ad6b][(j+2+i)%5]
          block(x,z+.14,.73,.76,c,-4.54,.55)
          block(x,z+.39,.43,.18,cream,-4.23,.07)
        }
      }
    }
  }else if(id==='hall'||id==='lodge'||id==='ranger'){
    const civic=id==='hall'
    panel(civic?trim:0x88b0ae)
    for(let j=-2;j<=2;j++){
      const x=j*edge*.32,z=1.48+1.26*Math.cos(j*2.61)**2
      const point=(dx,dz)=>[cx+x+dx,-4.57+j*.013,dz]
      a.tri(point(-1.03,.33),point(1.03,.33),point(0,z),j%2?0x377072:0x619296)
      a.tri(point(-.32,z*.7),point(.32,z*.7),point(0,z),cream)
    }
    if(civic){
      for(const x of [-2.89,2.89]){
        block(x,.82,.82,2.79,cloth,-4.4)
        block(x,.92,.84,.13,accent,-4.32)
      }
      ring(0,2.03,1.41,brass)
    }else for(let j=-2;j<=2;j++){
      const x=j*.71
      for(let k=0;k<3;k++)a.tri([cx+x-.47,-4.32,.32+k*.39],[cx+x+.47,-4.32,.32+k*.39],[cx+x,-4.32,1.3+k*.39],k===1?trim:0x37624a)
    }
  }else if(id==='bee'){
    panel(0x643e22)
    for(let j=-3;j<=3;j++)for(let i=0;i<3;i++){
      const x=j*.86,z=.87+i*.93+Math.abs(j%2)*.43
      for(let k=0;k<6;k++){
        const u=t=>x+.57*Math.cos(t*Math.PI/3),v=t=>z+.55*Math.sin(t*Math.PI/3)
        mark(u(k),v(k),u(k+1),v(k+1),accent)
      }
      if((i+j)%3)dot(x,z,.32,(i+j)%2?cloth:0xd07a24)
    }
  }else if(['fish','boat','beacon','sails','quaygrill','shellshop','bath'].includes(id)){
    panel(0x4a8e9b)
    for(let j=0;j<4;j++)for(let i=-6;i<=6;i++){
      const h=.41+j*.43+.18*Math.sin(i+j)
      block(i*edge/6.5,h,edge*.19,.4,j%2?trim:0x70c6c7,-4.68+j*.02)
    }
    if(id==='boat'||id==='sails'){
      mark(0,.86,0,3.48,wood,3)
      for(const d of [-1,1])a.tri([cx+d*.12,-4.43,1.34],[cx+d*1.94,-4.43,1.34],[cx+d*.12,-4.43,d<0?3.41:2.97],d<0?cream:accent)
      block(0,.84,4,.38,wood,-4.34)
    }else if(id==='beacon'){
      for(const d of [-1,1]){
        ring(d*1.09,2,.94,cream,4)
        for(const s of [-1,1]){block(d*1.09+s*.91,1.83,.32,.41,cloth,-4.33);block(d*1.09,1.88+s*.94,.39,.33,cloth,-4.33)}
      }
    }else if(id==='bath'){
      dot(1.24,2.8,.43,0xffba74)
      a.tri([cx-2.2,-4.5,1.16],[cx+1.12,-4.5,1.16],[cx-.52,-4.5,3.45],0x436f86)
      a.tri([cx-1.15,-4.43,2.61],[cx+.07,-4.43,2.61],[cx-.52,-4.43,3.45],cream)
    }else if(id==='shellshop'){
      for(let j=-5;j<=5;j++){
        const t=j*.232
        mark(0,.56,2.68*Math.sin(t),.56+2.68*Math.cos(t),j%2?cloth:cream,6)
      }
    }else{
      for(const [x,z,c] of [[-1.66,2.61,cream],[1.21,1.74,accent],[-1.28,.91,0x82e3dd]]){
        for(let j=-3;j<=3;j++)block(x+j*.24,z-.38+.038*j*j,.28,.82-.079*j*j,c,-4.4)
        a.tri([cx+x-.68,-4.41,z],[cx+x-1.32,-4.41,z+.44],[cx+x-1.32,-4.41,z-.44],c)
        block(x+.49,z+.05,.14,.14,deep,-4.28)
      }
    }
  }else if(id==='wood'){
    panel(tint(wood,1.15))
    for(const z of [1.15,2.49])block(0,z,w-.46,.18,trim)
    for(let i=-4;i<=4;i++){
      const x=i*.71
      block(x,1.02+.4*(i%2),.17,1.98,accent,-4.47)
      block(x,2.83+.4*(i%2),i%2?.34:.61,.34,iron,-4.38)
    }
  }else if(['mill','sawyer','forge'].includes(id)){
    const mill=id==='mill',steel=id==='forge'
    panel(steel?iron:tint(wood,.77))
    const x=mill?0:-edge+1.21,r=mill?1.44:1.04
    ring(x,2,r,mill?accent:0xb3bbbd,4)
    for(let j=0;j<12;j++){
      const t=j*Math.PI/6,u=Math.cos(t),v=Math.sin(t)
      mark(x,2,x+r*u,2+r*v,mill?wood:iron,3)
      block(x+r*u,1.91+r*v,.24,.23,mill?brass:cream,-4.39)
    }
    dot(x,2,.34,accent)
    if(!mill){
      block(edge-1.05,2.77,2.22,.19,tint(wood,1.7))
      for(let j=0;j<4;j++){
        const u=edge-1.91+.52*j
        block(u,1+j*.18,.12,1.83-j*.18,steel?0xabc1ce:accent,-4.46)
        block(u,2.61,.39,.39,steel?brass:iron,-4.37)
      }
    }
  }else if(['print','studio','lens','fieldlab','almanac','go'].includes(id)){
    const photos=id==='lens',plant=id==='fieldlab',grid=id==='go',book=id==='almanac'
    panel(book?trim:mix(p.plaster,wood,.2))
    if(photos)mark(-edge,3.3,edge,3.3,iron)
    const n=book||grid?2:3,span=(w-.38)/n
    for(let j=0;j<n;j++){
      const x=span*(j-(n-1)/2)
      if(book){
        for(let row=0;row<3;row++){
          const z=.32+row*1.06
          if(!j)shelf(z)
          for(let k=-3;k<=3;k++)block(x+.27*k,z+.14,.25,.72+((k+3)%3)*.08,[cloth,accent,p.plaster][(k+3+row+j)%3],-4.54,.52)
        }
      }else if(grid){
        frame(x,.98,2.12,2.12,0xddad74)
        for(let k=-3;k<=3;k++){
          mark(x-.85,2+k*.26,x+.85,2+k*.26,wood,1)
          mark(x+k*.26,1.15,x+k*.26,2.85,wood,1)
          dot(x+.26*(k%3),2+.26*k,.115,(k+j)%2?iron:cream)
        }
      }else{
        const sky=photos?0x7a8490:[0x8cc9cb,0xdb9779,0x6487aa][j]
        frame(x,.91,1.97,2.35,plant?cream:sky)
        if(plant){
          mark(x,1.27,x-.16,2.92,trim)
          for(let i=0;i<5;i++)mark(x-.02*i,1.43+.27*i,x+(i%2?.48:-.48),1.79+.27*i,i%2?cloth:trim,4)
        }else{
          dot(x+.42,2.76,.17,photos?cream:0xffdb71)
          for(const d of [-1,1])a.tri([cx+x+d*.85,-4.35,1.12],[cx+x+d*.36,-4.35,2.04+.28*d],[cx+x-d*.43,-4.35,1.12],photos?d<0?iron:deep:d<0?trim:cloth)
          if(photos)block(x,3.08,.19,.38,accent,-4.36)
        }
      }
    }
  }else if(['cloth','loom','chimes','luthier','nets','farmstead'].includes(id)){
    const bells=id==='chimes',strings=id==='luthier',basket=id==='nets',woven=id==='cloth'||id==='loom'
    panel(mix(p.plaster,wood,.18))
    block(0,3.47,w-.19,.15,wood,-4.58,.31)
    const count=Math.floor((w-1)/2)
    for(let i=-count;i<=count;i++){
      const x=i*edge/(count+.51),h=1.24+.32*Math.cos(i*1.42)
      const c=[cloth,trim,accent][(i+count)%3]
      if(woven){
        block(x,h,.81,3.5-h,c)
        for(let j=0;j<3;j++)block(x,h+.16+j*.18,.82,.066,cream,-4.53)
        for(let k=-2;k<=2;k++)block(x+k*.16,h-.23,.09,.29,c)
      }else if(bells){
        mark(x,3.51,x,h,wood,1)
        a.round(cx+x,-4.48,h,.37,.61,c,10,.13)
        block(x,h-.51,.16,.49,accent,-4.46)
      }else if(strings){
        for(let k=0;k<=5;k++)mark(x-.36+k*.14,1.07,x-.36+k*.14,3.42-.31*k,k%2?wood:brass,1)
        block(x,.96,.82,.16,trim)
      }else{
        mark(x,3.49,x,h+.3,wood)
        if(basket||i%2){
          ring(x,2,.41,wood)
          for(let k=0;k<4;k++)block(x,1.38+.17*k,.72+k*.06,.16,k%2?accent:wood)
        }else for(let k=-2;k<=2;k++)mark(x,2.35,x+.16*k,1.08,cloth,3)
      }
    }
  }else if(['flower','seedhouse','herbal','tea'].includes(id)){
    const herbs=id==='herbal',tea=id==='tea'
    panel(tea?p.plaster:0x9fced2)
    for(let j=-2;j<=2;j++)block(j*.88,.39,.074,3.25,cream)
    for(let j=0;j<2;j++){
      const z=.39+j*1.69
      shelf(z)
      for(let k=-2;k<=2;k++){
        const x=k*(w-.99)/4,c=(k+j)%2?cloth:accent
        if(tea){
          a.round(cx+x,-4.5,z+.14,.35,.68,k%2?trim:wood,8)
          a.round(cx+x,-4.5,z+.81,.38,.12,brass,8)
          block(x,z+.29,.28,.32,cream,-4.16,.05)
        }else{
          const base=herbs?z+1.44:z+.53,dir=herbs?-1:1
          if(herbs)block(x,base,.25,.25,brass,-4.44)
          else a.round(cx+x,-4.54,z+.13,.24,.43,k%2?wood:cream,8,.36)
          for(let i=-1;i<=1;i++){
            const y=base+dir*(.69-.18*i*i)
            mark(x,base,x+.29*i,y,trim)
            dot(x+.29*i,y,.19,herbs||id==='seedhouse'?i?0x749c47:trim:i?c:cream)
          }
        }
      }
    }
  }else if(['cafe','ice','fondue','pizzeria','canteen'].includes(id)){
    const light=id==='ice'
    panel(light?trim:0x263d37)
    const radius=id==='pizzeria'?1: .79
    ring(-.89,2.12,radius,cream,2)
    if(id==='pizzeria'){
      for(let i=0;i<8;i++)mark(-.89,2.12,-.89+Math.cos(i*.785),2.12+Math.sin(i*.785),0xffbf64,1)
    }else if(light){
      a.tri([cx-1.23,-4.43,2.1],[cx-.56,-4.43,2.1],[cx-.89,-4.43,1.45],accent)
      dot(-.89,2.27,.37,cloth)
    }else{
      block(-.97,1.65,.81,.48,cream,-4.37)
      for(const i of [-1,0,1])mark(-.99+i*.21,2.22,-.91+i*.21,2.52,accent,1)
    }
    for(let i=0;i<5;i++){
      const z=1.05+i*.51
      mark(.27,z,1.25+.18*Math.cos(i),z,cream)
      mark(1.72,z,1.98,z,accent)
    }
  }else{
    // Bakery baskets, copper pans, crocks and preserving jars.
    const pans=id==='sugar'||id==='oven',loaves=id==='bread',jam=id==='jamhouse',milk=id==='dairy'
    for(let j=0;j<3;j++){
      const z=.32+1.12*j
      shelf(z)
      for(let k=-2;k<=2;k++){
        const x=k*.89,c=k%2?cloth:accent
        if(pans){
          mark(x,z+.74,x,z+1.17,iron)
          dot(x,z+.54,.36,k%2?0xc6743c:brass)
        }else if(loaves){
          for(let i=-1;i<=1;i++)mark(x+i*.18,z+.27,x+i*.27,z+.98,0xffbe64,4)
          block(x,z+.14,.83,.36,wood,-4.27,.27)
        }else if(milk){
          a.round(cx+x,-4.54,z+.14,.37,.47,0xffca50,10)
          a.round(cx+x,-4.54,z+.61,.37,.12,0xf4a635,10)
        }else{
          a.round(cx+x,-4.55,z+.14,.29,.43,c,10,.38)
          a.round(cx+x,-4.55,z+.57,.38,.32,c,10,jam?.33:.18)
          a.round(cx+x,-4.55,z+.89,jam?.36:.21,.11,jam?cream:trim,10)
          if(jam)block(x,z+.32,.31,.28,cream,-4.18,.052)
        }
      }
    }
  }
}
