// All dimensions are in the room's own coordinates. Fixtures still use
// the fitted rectangles and interaction ids from the floor plan.
import {tint} from './raster.js'
import {tube} from './venue-light.js'

const white=0xf8fdff,steel=0x8296a6,silver=0xc6d5dd,ink=0x45596c
const gold=0xe9ad5d,lightGold=0xffdfa0,plum=0x3c163a,glass=0x201a3c

function clinicWall(a){
  // Frosted glass divided by a fine aluminium grid.
  for(let j=-1;j<=1;j++){
    const y=3.35*j
    a.box(-6.4,y,1.08,.15,2.87,2.48,steel)
    a.box(-6.29,y,1.19,.1,2.67,2.26,0xc7e5f0)
    for(const h of [1.21,1.5,1.79])a.box(-6.21,y,h,.08,2.63,.2,0xeaf7fb)
    a.box(-6.19,y,1.1,.13,.11,2.4,white)
    a.box(-6.18,y,2.31,.14,2.81,.1,white)
    a.box(-6.23,y,1,.53,3.02,.14,silver)
    a.box(-6.21,y,3.56,.28,2.97,.13,white)
  }
  // Central medical emblem, two banks of labelled drawers and glass shelves.
  a.box(0,-4.99,1.27,2.69,.2,2.61,silver)
  a.box(0,-4.84,1.39,2.47,.14,2.37,white)
  a.box(0,-4.72,2.32,1.68,.13,.51,0xd83d50)
  a.box(0,-4.71,1.73,.51,.14,1.69,0xd83d50)
  for(const side of [-1,1]){
    const x=side*3.85
    a.box(x,-4.78,.08,4.63,.7,3.65,white)
    a.box(x,-4.39,1.44,4.39,.09,2.12,0x98b1bd)
    for(let j=-2;j<=2;j++){
      const u=x+j*.87
      for(const h of [.17,.76]){
        a.box(u,-4.34,h,.81,.15,.54,0xe2edf2)
        a.box(u,-4.25,h+.29,.34,.08,.082,steel)
      }
      for(let row=0;row<2;row++){
        const z=1.59+row*.98
        a.box(u,-4.29,z,.51,.36,.58,white)
        a.box(u,-4.08,z+.34,.51,.04,.14,[0x74a8bf,0x98bcaa,0xc6a594][(row+j+3)%3])
      }
    }
    for(const z of [1.33,2.46,3.55])a.box(x,-4.35,z,4.6,.61,.12,white)
    a.box(x,-4.09,1.48,.1,.12,2.1,silver)
  }
}

export function dispensary(m){
  m.box(0,0,.08,4.13,1.83,1.14,silver)
  for(const d of [-1,1]){
    for(let j=-1;j<=1;j++){
      const x=j*1.34
      m.box(x,d*.91,.17,1.26,.12,.99,white)
      m.box(x,d*.99,.91,.46,.075,.081,steel)
    }
  }
  m.box(0,0,1.19,4.4,2,.16,white)
  m.box(0,0,1.34,4.42,2.02,.055,0xd6eff3)
  m.box(-.73,0,1.4,.57,.47,.34,steel)
  m.box(-.73,0,1.68,1.44,.19,.92,ink)
  m.box(-.73,.11,1.76,1.25,.07,.74,0x88c1d3)
  for(let j=0;j<3;j++)m.box(-.83,.16,1.9+j*.17,.79,.04,.056,white)
  m.box(-.7,.53,1.42,1.26,.42,.062,silver)
  for(let j=0;j<3;j++){
    const x=.52+j*.53,h=.46+.14*(j%2)
    m.round(x,-.24,1.4,.203,h,white)
    m.round(x,-.24,1.4+h,.17,.127,j===1?0xd35a67:0x6198ad)
    m.round(x,-.24,1.53,.21,.12,0x95c0c7)
  }
}

export function examBed(m){
  for(const x of [-1.7,1.7])for(const y of [-.78,.78]){
    m.round(x,y,.05,.14,.16,ink)
    m.box(x,y,.18,.16,.15,.61,steel)
  }
  m.box(0,0,.55,4.25,1.93,.23,silver)
  m.box(0,0,.77,4.15,1.92,.29,white)
  m.box(-1.49,0,1.06,.84,1.54,.23,0xe4f0f7)
  m.box(.74,0,1.06,2.53,1.98,.13,0xcddfe9)
  m.box(-.47,0,1.17,.34,2,.07,white)
  for(const x of [-2.06,2.06])m.box(x,0,.55,.15,2,x<0?1.01:.73,white)
  for(const y of [-.94,.94]){
    for(const x of [-1.64,.14])m.box(x,y,.74,.09,.1,.7,steel)
    m.box(-.75,y,1.41,1.93,.1,.1,silver)
  }
  // A saline stand attached to the headboard stays clear of the aisle.
  m.round(-1.98,-.84,.72,.055,2.42,steel)
  m.box(-1.98,-.53,3.07,.095,.72,.085,steel)
  m.box(-1.98,-.27,2.26,.24,.46,.76,white)
  m.box(-1.98,-.27,2.25,.26,.48,.33,0x91c6d8)
  m.line(-1.98,-.27,2.26,-1.56,-.84,1.29,steel,1)
}

function barWall(a){
  // Brass fanlights and deeply upholstered panels behind the booths.
  for(let j=-1;j<=1;j++){
    const y=j*3.39
    a.box(-6.39,y,.15,.21,3.25,3.83,plum)
    for(const k of [-1,1])a.box(-6.23,y+1.53*k,.14,.13,.094,3.85,gold)
    for(let i=-4;i<=4;i++){
      const end=[-6.19,y+i*.335,3.69-i*i*.072]
      a.line([-6.19,y,1.09],end,i%2?gold:0xbc426a,2)
    }
    tube(a,j===0?1:0,()=>a.line([-6.12,y-1.1,3.72],[-6.12,y+1.1,3.72],white,3))
    a.round(-6.04,y,2.13,.28,.65,lightGold,8,.18)
    for(const z of [2.03,2.78])a.round(-6.04,y,z,.32,.09,gold,8)
  }
  // Bottle glass sits in front of luminous shelves with a brass arch.
  for(const d of [-1,1]){
    const x=4.05*d
    a.box(x,-4.88,.1,4.4,.45,3.82,gold)
    a.box(x,-4.58,.23,4.17,.21,3.52,glass)
    for(let j=0;j<3;j++){
      const z=.4+j*1.09
      a.box(x,-4.42,z,4.18,.6,.12,gold)
      tube(a,(j+(d>0?1:0))%2,()=>a.box(x,-4.1,z+.1,4.07,.064,.107,white))
      for(let i=0;i<7;i++){
        const u=x+(i-3)*.54,c=[0x37b6ae,0xd75789,0xeea549,0x6b65ce,0x69ced7][(i+2*j)%5]
        const h=.31+.085*((i+3*j)%4)
        a.round(u,-4.36,z+.16,.149,h,c,6)
        a.round(u,-4.36,z+.16+h,.13,.21,c,6,.058)
        a.round(u,-4.36,z+.36+h,.067,.1,lightGold,6)
        a.round(u,-4.36,z+.23,.16,.125,0xffdac4,6)
      }
    }
    a.box(x,-4.12,.28,.079,.09,3.61,gold)
  }
  a.box(0,-4.74,.16,3.63,.44,3.81,glass)
  const line=(p,q,color,w=2)=>a.line([p[0],-4.39,p[1]],[q[0],-4.39,q[1]],color,w)
  for(let i=0;i<16;i++){
    const point=t=>[1.6*Math.cos(t),2.04+1.72*Math.sin(t)]
    line(point(i*Math.PI/8),point((i+1)*Math.PI/8),gold)
  }
  // Martini glass, olive and pick.
  tube(a,0,()=>{
    line([-1.15,2.84],[1.15,2.84],white,3)
    for(const d of [-1,1])line([d*1.15,2.84],[0,1.78],white,3)
    line([0,1.78],[0,.99],white,3);line([-.68,.99],[.68,.99],white,3)
  })
  tube(a,1,()=>{line([-.6,2.54],[.6,2.54],white,3);line([.35,2.56],[.89,3.41],white)})
  a.round(.64,-4.25,2.91,.18,.27,lightGold,8)
  for(const z of [.15,3.88])a.box(0,-4.63,z,12.88,.29,.085,gold)
}

export function velvetBooth(m){
  for(const d of [-1,1]){
    m.box(1.61*d,0,.11,1.13,1.86,.14,gold)
    m.box(1.61*d,0,.26,1.15,1.92,.56,0xa02359)
    for(let j=-3;j<=3;j++)m.box(2*d,j*.27,.41,.32,.26,1.23,j%2?0x93204c:0xbe376d)
    m.box(2*d,0,1.64,.32,1.9,.068,gold)
    m.box(1.53*d,0,.83,.78,1.69,.096,0xd4457d)
  }
  m.round(0,0,.09,.46,.14,gold)
  m.round(0,0,.19,.16,.79,gold)
  m.round(0,0,.92,.92,.17,gold)
  m.round(0,0,1.09,.85,.05,glass)
  m.round(0,0,1.14,.18,.41,lightGold,.1)
}

export function venueShell(a,p,bar){
  a.box(0,0,-.45,13.5,10.84,.45,p.wood)
  for(let j=-5;j<=5;j++)for(let i=-6;i<=6;i++){
    const c=bar?((i+j)%2?0x2f2142:0x1c1c38):((i+j)%2?0xe8f0f5:0xfafdff)
    a.box(i,j,0,.977,.977,.043,c)
    if(bar&&(i+j)%2===0)a.box(i,j,.043,.109,.109,.017,gold)
  }
  for(const k of [-1,1]){
    a.box(0,k*4.65,.046,12.52,.067,.018,bar?gold:silver)
    a.box(k*6.21,0,.046,.067,9.31,.018,bar?gold:silver)
  }
  a.box(-6.6,0,0,.31,10.74,4.06,p.plaster)
  a.box(0,-5.24,0,13.37,.31,4.06,p.plaster)
  for(const z of [.08,3.97]){
    const trim=bar?gold:tint(p.wood,1.09)
    a.box(-6.58,0,z,.42,10.76,.21,trim)
    a.box(0,-5.21,z,13.44,.45,.21,trim)
  }
  if(bar)barWall(a)
  else clinicWall(a)
}
