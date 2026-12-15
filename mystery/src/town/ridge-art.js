import {roof} from './architecture.js'
import {rails,sites,beds,ridgeTag} from './highland.js'
import {tint} from './raster.js'
import {hash,street,edge,inside,houses,onField} from './world.js'

const wood=0x96532e,dark=0x572e28,gold=0xf0ab37,linen=0xffebb1,iron=0x43505a,green=0x34756a
function canopy(A,x,y,z,w,d,c){
  const n=9
  for(let j=0;j<n;j++){
    const u=x-w/2+(j+.5)*w/n,col=j%2?linen:c
    for(const s of [-1,1]){
      const a=u-w/n/2,b=u+w/n/2,v=y+s*d/2
      A.quad([a,v,z],[b,v,z],[b,y,z+.58],[a,y,z+.58],tint(col,s<0?1.08:.95))
      A.box(u,v,z-.18,w/n,.11,.21,col)
      A.box(u,v,z-.27,w/n*.65,.11,.13,col)
    }
  }
  A.box(x,y,z+.57,w+.2,.14,.13,wood)
}
function stand(A,o,pot,crate){
  const {x,y,id}=o,c={seedbar:green,bistro:0xb34939,trade:0x346893,parade:0xd77135}[id]
  for(const j of [-1,1])for(const k of [-1,1]){
    A.box(x+j*1.3,y+k*.65,.12,.14,.14,2.55,wood)
    A.box(x+j*1.3,y+k*.65,.92,.18,.18,.12,gold)
    if(id==='parade')A.tuft(x+j*1.31,y+k*.82,.38,.36,iron,.04)
  }
  A.box(x,y,.27,2.84,1.53,.75,wood)
  A.box(x,y,1,3.05,1.76,.13,linen)
  for(let j=-3;j<=3;j++){
    A.box(x+j*.37,y+.79,.51,.36,.11,.58,j%2?c:tint(c,1.2))
    A.box(x+j*.37,y+.84,.54,.27,.06,.065,linen)
  }
  for(let j=-1;j<=1;j++){
    const u=x+j*.86
    A.box(u,y,1.14,.81,1.21,.17,dark)
    for(let i=0;i<8;i++)A.tuft(u+(i%2-.5)*.34,y-.43+Math.floor(i/2)*.29,1.38,.18,
      (id==='bistro'?[0xd08646,0xf1bb65,linen]:[0xe95136,0x9db843,gold])[j+1],.18)
  }
  canopy(A,x,y,2.63,3.38,2.22,c)
  for(const j of [-1,1]){
    A.line([x+j*1.54,y+.95,2.63],[x+j*1.54,y+.95,2],dark)
    A.round(x+j*1.54,y+.95,1.85,.18,.44,gold,8,.23)
    A.round(x+j*1.54,y+.95,1.8,.16,.065,0xbd4034)
  }
  if(id==='parade'){
    for(let j=-2;j<=2;j++)pot(A,x+j*.6,y+.72,1.14,j%2?0xff9095:0xffcd49)
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4
      A.tuft(x+Math.cos(a)*.5,y,3.96+Math.sin(a)*.5,.27,0xffcb3e,.18)
    }
    A.tuft(x,y+.08,3.96,.37,0x87392a,.14)
  }else {crate(A,x+1.9,y-.5,0,.72);pot(A,x+1.9,y-.5,.66,c)}
}
// The hay rack is open on the front, with a tiled gable and a loft door.
function hayloft(A,x,y,pot){
  A.box(x,y,0,4.14,3.14,.32,0xa9a28b)
  A.box(x,y-1.39,.32,3.91,.16,2.7,dark)
  for(let k=-1;k<=1;k+=2){
    for(let n=0;n<8;n++)A.box(x+k*1.89,y-1.23+n*.34,.32,.15,.328,2.59,n%2?wood:0xa4653b)
    A.box(x+k*1.86,y+1.34,.2,.23,.22,2.84,dark)
    A.line([x+k*1.84,y+1.32,1.82],[x+k*1.02,y+1.32,2.72],wood,3)
    A.box(x+k*1.84,y+1.53,1.61,.13,.1,.3,0xffcc6b)
    pot(A,x+k*1.85,y+1.72,.1,k<0?0xdf5741:linen)
  }
  for(let k=0;k<3;k++)for(let j=0;j<3-k%2;j++){
    const u=x+(j-1+(k%2)*.5)*1.07,v=y+(k===2?.53:.74),z=.34+k*.62
    A.box(u,v,z,1.04,1.11,.59,k===1?0xe1a347:0xefbc55)
    for(const t of [-1,1])A.box(u+t*.33,v,z,.065,1.14,.613,0x9d5827)
    for(let i=0;i<8;i++)A.line([u-.47,v+.57,z+.06*i],[u+.48,v+.57,z+.06*i+.07],i%2?0xffde88:0xcb8731)
  }
  A.box(x,y,2.7,4.14,3.1,.32,wood)
  A.tri([x-2.1,y+1.55,3],[x+2.1,y+1.55,3],[x,y+1.55,4.54],wood)
  roof(A,x,y,3.02,4.93,3.96,1.76,0xad4933,true)
  A.box(x,y+1.61,2.95,1.15,.11,1,linen)
  A.box(x,y+1.71,3,.93,.1,.81,dark)
  for(const s of [-1,1])A.line([x+s*.43,y+1.78,3.05],[x-s*.43,y+1.78,3.8],0xe9a856,2)
}
function pasture(A){
  // Low fieldstone walls and bands of wildflowers along the hay meadow.
  for(let i=0;i<63;i++){
    const x=-14.85+i*.247,y=-109.18+.59*Math.sin(i*.14)
    A.tuft(x,y,.22,.246+A.r()*.15,i%3?0x989483:0xb9b6a0,.39,.77)
    if(i%5<2)A.tuft(x,y-.25,.4,.31,0x668035,.53)
  }
  for(let i=0;i<560;i++){
    const x=6.08+8.86*hash(i,902),y=-105.86+11.94*hash(i,77)
    const bloom=hash(i,80)
    A.tuft(x,y,.06,.125+bloom*.091,i%4?0x8eb14d:0xadbe5e,.74,.69)
    if(bloom>.81)A.tuft(x,y,.235,.086,[0xf5dc77,0xfff5ce,0xe4b4cb][i%3],.23)
  }
  // Two herb gardens occupy the old fairground between the workshops.
  for(const x of [32.7,39.9])for(let k=0;k<4;k++)for(let i=0;i<14;i++){
    const u=x+k*.87,v=-74.35+i*.36
    A.tuft(u,v,.21,.37,k%2?0x708743:0x607844,.48)
    A.tuft(u,v,.5,.25,[0x9978b9,0xbaa3ce,0xffda7c,0xdf9367][k],.46)
  }
}
function cave(A,x,y){
  for(let k=0;k<32;k++){
    const a=k*2.4,r=.74+hash(51,k)*.79
    const u=x+Math.cos(a)*(1.8+hash(1,k)),v=y+Math.sin(a)*1.65
    if(v>y+.25&&Math.abs(x-u)<1.86)continue
    A.tuft(u,v,r*.56,r,[0x626674,0x807876,0x4c5565,0x737475][k%4],.26,1.05)
    A.tuft(u,v,r*1.37,r*.72,0x738442,.38,.47)
  }
  A.box(x,y,.07,3.85,1.95,3.6,0x383643)
  A.box(x,y+1,.12,2.65,.6,2.95,0x222130)
  for(let i=0;i<7;i++)A.box(x,y+1.49+i*.45,.05,1.85,.22,.1,wood)
  for(let s of [-1,1]){
    A.box(x+s*.58,y+2.87,.16,.098,3.04,.12,iron)
    A.box(x+s*1.48,y+1.43,.14,.39,.46,3.11,wood)
    A.line([x+s*1.48,y+1.77,2.05],[x+s*.54,y+1.77,3.1],dark,4)
    for(let j=0;j<4;j++)A.box(x+s*1.48,y+1.43,.2+j*.92,.46,.5,.14,iron)
    A.box(x+s*1.89,y+1.77,1.5,.34,.34,.59,0xffcc57)
    for(const z of [1.45,2.09])A.box(x+s*1.89,y+1.77,z,.41,.41,.12,iron)
    for(let j=0;j<4;j++)A.round(x+s*(2.3+j*.29),y+2-j*.18,.04,.24,1+hash(j,s),j%2?0x748dc8:0x66cfcd,5,.035)
  }
  A.box(x,y+1.46,3.07,4.31,.54,.49,wood)
  A.box(x,y+1.45,3.53,4.54,.71,.11,0xd19059)
  A.tuft(x,y,3.5,1.74,0x697658,.5,.46)
}
export function ridgeArt(A,{fence,pot,pennants,crate}){
  const farm=houses.find(b=>b.id==='farmstead')
  for(const row of rails)fence(A,...row)
  pasture(A)
  // Mown paths, granite edging and drifts of geraniums along the sunny fence.
  for(const [x,y,n,dy] of [[-15.3,-64.85,16,0],[-6.4,-64.87,6,0],[.2,-64.87,7,0],[5,-64.89,16,0],
     [-15.62,-90,12,1],[15.2,-89.8,19,1],[-8.7,-89.68,29,0],[-8.7,-105.43,29,0],[-15.5,-115.6,32,0],[14.9,-113.8,19,1],[4.83,-75.3,18,0],
     [-15.8,-75.45,11,1],[5.16,-105.9,18,1],[-15.6,-89.7,16,1]]){
    for(let j=0;j<n;j++){
      const u=x+(dy?0:j*.32),v=y+(dy?j*.32:0)
      A.tuft(u,v,.06,.226,0xb8ae8b,.31,.53)
      A.tuft(u,v,.27,.294,j%3?0x68862f:0x435e31,.57,.85)
      const col=[0xcf333b,0xea6d67,0xfff1ce,0xe9bf4e][Math.floor(j/4)%4]
      for(let k=0;k<4;k++)A.tuft(u+A.r()*.37-.19,v+A.r()*.33-.16,.48+A.r()*.19,.103,col,.51)
    }
  }
  for(const [x,y,n] of [...[0,4,8,12,16,20].map(i=>[beds[i].x-.94,beds[i].y+1.75,24]),[-14.6,-84,6],[4.7,-80.7,11]]){
    for(let j=0;j<n;j++){
      const u=x+j*.48,v=y+.07*Math.sin(j*3.45)
      A.round(u,v,.01,.25+A.r()*.05,.045,j%3?0xd2b993:0xe4cc9e,6)
    }
  }
  for(const s of [-1,1]){
    const x=farm.x+s*1.43
    A.round(x,farm.y+3.94,.03,.39,.67,0xb36539,8,.51)
    A.round(x,farm.y+3.94,.6,.55,.16,0xe29761,9)
    for(let j=0;j<3;j++)A.tuft(x,farm.y+3.94,.91+j*.42,.64-j*.125,j===2?0x698c3e:0x316149,.49,1.32)
  }
  // Split pine under a pitched rain cover beside the chalet.
  for(let j=-2;j<=2;j++)for(let k=0;k<4;k++){
    const y=farm.y-.7+j*.38,z=.27+k*.36
    A.box(farm.x+4.86,y,z-.14,1.13,.34,.34,wood)
    A.tuft(farm.x+5.45,y,z,.178,k%2?0xc7935b:0xdfb178,.08)
  }
  A.box(farm.x+4.87,farm.y-.7,1.6,1.48,2.23,.15,green)
  for(const [u,v,x,y] of [[-14.82,-12.33,-4.56,-12.33],[2.39,-13.77,10.47,-13.77],[-14.6,-39.8,-3.7,-39.8],[-4.34,-63.8,2.49,-63.8],[-49,-63.8,-35,-63.8]])pennants(A,u,v,x,y)
  for(let i=0;i<3400;i++){
    const x=hash(i,32)*120-60,y=-61-hash(i,33)*55
    if(edge(x,y)<.4||street(x,y)<.31||onField(x,y,1.16)||houses.some(b=>inside(b,x,y,.4))||sites.some(o=>Math.hypot(x-o.x,y-o.y)<1.8+o.r))continue
    const bright=hash(i,37),h=.16+bright*.13
    for(const j of [-1,1])A.line([x,y,0],[x+.11*j,y+.08*j,h],bright>.4?0x739139:0x547a41,2)
    if(bright>.67)A.tuft(x+.11,y+.07,h+.04,.105,[0xffdc53,0xfff0c6,0xdf7166,0xe2aeeb][i%4],.23)
  }
  for(const [i,o] of sites.entries()){
    const {x,y,id,kind}=o
    A.id=ridgeTag+i
    if(kind==='soil'){
      A.box(x,y,.02,2.44,2.67,.095,0x74462e)
      A.box(x,y,.105,2.31,2.51,.046,0xac663a)
      for(let n=-2;n<=2;n++){
        A.box(x+n*.45,y,.14,.31,2.39,.052,0xc08149)
        for(let k=-3;k<=3;k++){
          const v=hash(n+k*13,i)
          A.tuft(x+n*.45+.13-v*.22,y+k*.35,.189,.061+.048*v,v>.47?0xe39b56:0x935232,.34,.57)
        }
      }
    }else if(id==='lode')cave(A,x,y)
    else if(o.market)stand(A,o,pot,crate)
    else if(id==='hayloft')hayloft(A,x,y,pot)
    else if(id==='well'){
      A.round(x,y,0,1.09,.89,0xa59379,12)
      A.round(x,y,.9,.86,.03,0x387281,12)
      for(let j=0;j<14;j++){
        const a=j*Math.PI/7
        A.round(x+Math.cos(a)*.95,y+Math.sin(a)*.95,.9,.238,.23,j%2?0xd7c298:0xbbaa94,6)
      }
      for(const j of [-1,1])A.box(x+j*.94,y,1,.18,.16,1.63,wood)
      A.box(x,y,2.04,2.67,.14,.17,dark)
      A.line([x,y,2.05],[x,y,1],gold,2)
      A.round(x,y,1.1,.25,.51,wood,8,.3)
      canopy(A,x,y,2.71,2.69,1.53,0xc35331)
    }else if(id==='ship'){
      for(const j of [-1,1]){
        A.tuft(x+j*1.05,y,.39,.43,iron,.02)
        A.tuft(x+j*1.13,y+.13,.39,.23,gold,.12)
      }
      A.box(x,y,.46,2.28,1.69,.42,wood)
      for(const j of [-1,1])crate(A,x+j*.51,y,.8,.84)
      for(let j=0;j<3;j++)A.box(x,y+.9,.53+j*.21,2.31,.07,.14,0xce8343)
      A.box(x,y+.94,.84,.77,.05,.47,linen)
      A.line([x-.32,y+.99,1.02],[x,y+.99,.82],0xb94227,2)
      A.line([x+.32,y+.99,1.02],[x,y+.99,.82],0xb94227,2)
    }else if(id==='porch'){
      A.box(x,y,0,.18,.18,1.45,wood);A.box(x,y,1.4,.75,.67,.54,green)
      A.box(x,y,1.94,.89,.78,.1,0xc33826);A.box(x,y+.35,1.67,.51,.05,.11,linen)
      A.box(x+.41,y,1.7,.09,.08,.7,dark);A.box(x+.53,y,2.21,.31,.08,.22,gold)
    }else if(id==='grove'){
      for(let j=0;j<3;j++){
        A.round(x+(j-1)*1.01,y-(j%2),0,.55,.82,wood,9,.47)
        for(let k=4;k>0;k--)A.round(x+(j-1)*1.01,y-(j%2),.83+(4-k)*.018,k*.1,.02,k%2?0xd68b49:linen)
      }
      crate(A,x-1.43,y-1.3,0,.71)
    }else if(id==='glen'){
      for(let j=0;j<12;j++){
        const u=x+hash(i,j)*2.6-1.3,v=y+hash(j,i)*1.61-.88,z=.26+j%4*.11
        A.round(u,v,0,.11,z,linen,6)
        A.round(u,v,z,.34,.29,j%3?0xc0482c:0xb8864b,8,.11);A.tuft(u,v,z+.27,.09,linen)
      }
    }else{
      const r=o.r
      A.box(x,y,.03,r*1.88,r*1.52,.093,0xcfa067)
      for(const s of [-1,1])for(const t of [-1,1]){
        A.box(x+s*r*.84,y+t*r*.65,0,.15,.15,.76,wood)
        A.box(x+s*r*.84,y+t*r*.65,.62,.19,.19,.19,linen)
      }
      if(id==='glass'||id==='orchard'){
        for(let j=-1;j<=1;j++)pot(A,x+j*.56,y-.23,.12,j===0?gold:0xde675e)
      }else if(id==='coop'||id==='fold'){
        for(let j=-1;j<=1;j+=2){
          A.box(x+j*.63,y,.13,1.22,1.12,.61,0xe5b455)
          for(const k of [-1,1])A.box(x+j*.63+k*.35,y,.14,.077,1.17,.64,wood)
        }
      }else crate(A,x-.31,y,.12,.74)
      A.box(x+.34,y+.18,.12,.093,.1,1.12,wood)
      A.box(x+.54,y+.18,1,.49,.09,.34,0xde563e)
    }
  }
  A.id=0
  // A stuffed scarecrow, patched coat and straw hat.
  const x=beds[7].x+1.85,y=beds[7].y+.13
  A.box(x,y,0,.18,.17,2.41,wood);A.box(x,y,1.49,1.89,.19,.13,dark)
  A.round(x,y,.93,.58,.85,0x477586,7,.31)
  A.box(x+.25,y+.37,1.19,.2,.06,.22,gold)
  A.tuft(x,y,2.11,.43,linen,.07)
  for(const s of [-1,1])A.tuft(x+s*.16,y+.36,2.21,.058,dark)
  A.round(x,y,1.68,.41,.19,0xbf4027);A.round(x,y,2.44,.68,.09,gold);A.round(x,y,2.53,.43,.4,0xf1bd5d,8,.27)
}
