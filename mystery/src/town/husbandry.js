import {newStock} from './yard-kit.js'
import {fruitSpurs,inLeaves} from './fruit.js'
import * as E from './vendor/engine.js'
import {fadeBetween} from './daylight.js'
import {mix} from './raster.js'
import {color} from './court.js'
import {relative} from './placement.js'
import {sites,site,fieldCount,marketFlags} from './highland.js'
import {crops,harvestable,activeField,dateOf,farmDay,treeState} from './farm.js'

const straw=0xf5b940,beam=0x984f2b,slate=0x265969,white=0xffefc1,inky=0x392634,red=0xcb4424
export function farmScene(view,s,t,night){
  const festival=s.farm.gifts[2]||dateOf(farmDay(s)).date===10
  if(view.game||view.cy> -17)return
  const k=view.scale,f=s.farm,season=dateOf(farmDay(s)).season
  const point=(x,y,z)=>[(x-view.cx)*k,(y-view.cy)*k,z*k]
  const shade=fadeBetween(.22,.94,night)
  const paint=c=>color(shade&&c!==straw?mix(c,((c&0xfefefe)>>1)+0x090d20,shade):c)
  const dot=(x,y,z,r,c,mode='solid')=>E.sphere(...point(x,y,z),r*k,paint(c),mode)
  const box=(x,y,z,w,d,h,c)=>E.box(...point(x-w/2,y-d/2,z),...point(x+w/2,y+d/2,z+h),paint(c))
  const seen=(o,h=5)=>{
    if(o.removed)return false
    const q=view.project(o.x,o.y)
    return q.sx>-65*k&&q.sy>-48*k&&q.sx<E.W+65*k&&q.sy<E.H+h*21*k
  }
  // Keep the stump in the terrain and draw only living growth in the depth buffer.
  function pine(o){
    const {x,y}=o,{stage}=treeState(s,o)
    const hit=(z,r)=>view.playTargets.push({g:o,...view.project(x,y,z),r:r*E.S*k})
    hit(.27,.46)
    if(!stage)return
    const h=stage===1?.86:stage===2?2.16:o.h,r=h*.252
    const bark=stage===3?.44:.16,tip=Math.sin(x*1.7+t*1.3)*.055
    box(x,y,.34,bark,bark,h*.7,0x864828)
    const leaf=stage===1?[0x649837,0x98c947,0xc8e751]:[0x215843,0x347951,0x519952,0x81b959]
    for(let i=0;i<leaf.length;i++){
      const a=i/(leaf.length-1),z=.35+h*(.32+.6*a),w=r*(1-.68*a)
      const u=x+tip*a
      dot(u,y,z,w*.83,leaf[i],'rough')
      for(let j=0;j<7;j++){
        const angle=j*.9+i*1.7
        dot(u+Math.cos(angle)*w*.68,y+Math.sin(angle)*w*.68,z-w*.19,w*.46,leaf[i],'rough')
      }
      if(stage===3&&i===0)dot(x+.38,y+.38,.99,.12,0xf7b93f)
      if(!night)E.castShadow(...point(x+view.sun.x*z,y+view.sun.y*z,0),w*k)
      hit(z,w)
    }
    if(stage===3)hit(.9,.36)
  }
  function plant(x,y,b,i){
    const c=crops[b.key],ripe=harvestable(b),a=ripe?1:(b.growth+1)/(c.days+1)
    const root=['cabbage','turnip','squash','melon'].includes(c.key)
    const grain=c.key==='wheat'||c.key==='corn'
    const h=.33+a*(root?.34:grain?1.09:.78),shift=Math.sin(t*2.7+i*5+x)*.086*a
    for(let j=0;j<3;j++){
      const phase=j*2.1+i,u=x+Math.cos(phase)*.18,v=y+Math.sin(phase)*.18
      dot(u,v,.26+h*.22,.19*a+.075,j===1?0x97bf3b:0x447931,'rough')
      dot(u+.072,v,.38+h*.2,.118,0xb1d948)
    }
    if(!root){
      box(x+shift,y,.2,.084,.094,h-.2,ripe&&grain?straw:0x54852b)
      for(const dir of [-1,1])dot(x+dir*.13+shift,y,h*.74,.114,0x739a25)
    }
    if(ripe){
      if(grain){
        for(let j=0;j<4;j++)dot(x+(j%2-.5)*.135+shift,y,h-.27+j*.11,.123,j%2?0xffe582:c.tint)
      }else if(c.key==='crocus'){
        for(let j=0;j<5;j++)dot(x+Math.cos(j*1.26)*.16+shift,y+Math.sin(j*1.26)*.16,h,.14,c.tint)
        dot(x+shift,y,h+.08,.115,straw)
      }else if(root){
        dot(x,y,.52,.335,c.tint,'rough')
        for(const v of [-1,1])dot(x+.09*v,y,.86,.137,0x739b2e)
        dot(x-.09,y+.18,.74,.077,white)
      }else{
        // Stagger ripe clusters down the stem and tuck each under a leaf.
        const r=c.key==='tomato'?.137:c.key==='berry'?.098:.077
        for(let j=0;j<3;j++){
          const side=(i+j)%2?1:-1,u=x+shift+side*(j===0?.07:.145),v=y+.05*(j-1)
          const z=h-.06-j*.18
          dot(u,v,z,r,c.tint)
          dot(u+.065-side*.044,v+.069,z+r,.096,j===1?0x58842d:0x86aa37,'rough')
        }
      }
    }else if(a>.55&&!grain)dot(x+shift,y,h,.115,0xfff3bf)
  }
  function pet(x,y,hen,phase,roam=1){
    const a=t*.76+phase,peck=Math.max(0,Math.sin(t*2+phase)),bounce=Math.abs(Math.sin(t*4+phase))*.052
    x+=Math.sin(a)*.79*roam;y+=Math.sin(a*1.38)*.29*roam
    const dir=Math.cos(a)>0?1:-1
    for(const j of [-1,1])box(x+j*.14,y,.015,.07,.092,.29,hen?straw:inky)
    const z=(hen?.42:.59)+bounce
    dot(x,y,z,hen?.31:.49,white,'rough')
    dot(x-.28*dir,y,z+.08,hen?.21:.38,hen?0xd89753:white)
    const u=x+(hen?.29:.49)*dir,h=z+(hen?.27:.13)-peck*(hen?.34:.19)
    if(!hen)for(const j of [-1,1])dot(x+j*.24,y-.02,z+.24,.3,0xfff7d9,'rough')
    dot(u,y,h,hen?.217:.306,hen?0xffe3ab:0x623c38)
    for(const j of [-1,1])dot(u+.12*dir,y+j*.153,h+.03,.047,inky)
    if(hen){
      dot(u,y,h+.21,.1,red);dot(u+.17*dir,y,h-.02,.104,straw)
    }else{
      dot(u,y,h+.24,.2,white)
      for(const j of [-1,1])dot(u,y+j*.283,h+.1,.137,0x905444)
      dot(u+.24*dir,y,h-.09,.134,0xd98d76)
    }
  }
  function flock(o){
    const {kind}=o,{w,d}=newStock[kind],n=o.tier+1
    const goose=kind==='goose',duck=kind==='duck'
    for(let j=0;j<n;j++){
      const phase=j*2.7+o.x,tick=t*.72+phase
      const u=((j+.5)/n-.5)*(w+2*(o.tier-1)-.61)+Math.sin(tick)*.14
      const v=d/2-.73+Math.sin(tick*1.42)*.11
      const {x,y}=relative(o,u,v)
      if(kind==='hen'||kind==='sheep'){pet(x,y,kind==='hen',phase,.18);continue}
      const dir=Math.cos(tick)>0?1:-1,r=goose?.33:duck?.285:.205
      const z=r+.17+.04*Math.abs(Math.sin(t*4+phase)),peck=Math.max(0,Math.sin(t*2+phase))
      const neck=(goose?.63:duck?.31:.19)*(1-peck*.94),hx=x+dir*r
      for(const j of [-1,1])box(x+j*.1,y,.05,.063,.073,.22,straw)
      dot(x,y,z,r,goose?white:duck?0xb8ab91:0xab743e,'rough')
      for(const j of [-1,1])dot(x-dir*r*.35,y+r*.63*j,z,.55*r,goose?0xe3e0d4:duck?0x664533:0x68422d)
      if(goose)for(let i=1;i<5;i++)dot(hx,y,z+i*neck/5,.13,white)
      dot(hx,y,z+neck,r*.68,goose?white:duck?0x246452:0x875535)
      for(const j of [-1,1])dot(hx+dir*.06,y+j*r*.56,z+neck+.054,.046,inky)
      dot(hx+dir*r*.68,y,z+neck-.045,r*.37,straw)
    }
  }
  if(f.built.fold&&seen(site.hayloft,15)){
    for(const [x,y,phase] of [[9.1,-99.6,2],[12.7,-103.4,5]]){
      if(!sites.some(o=>o.yardPose&&Math.abs(o.x-x)<(o.yardBox?.w||3)/2+1.2&&Math.abs(o.y-y)<(o.yardBox?.d||3)/2+.8))pet(x,y,false,phase)
    }
  }
  for(const o of sites){
    if(!seen(o))continue
    if(o.kind==='timber'){pine(o);continue}
    const {x,y,id,i}=o
    if(o.kind==='soil'){
      const b=f.soil[i]
      if(!activeField(f,i)){
        for(let n=0;n<12;n++){
          const {x:u,y:v}=relative(o,.29*(n%4*2-3),.72*(Math.floor(n/4)-1))
          dot(u,v,.22,.33,season==='冬'?0xc9dcce:n%3?0x749438:0x96ae3c,'rough')
          if(n%4===0)dot(u,v,.5,.11,i%2?straw:white)
        }
        continue
      }
      if(b.wet)for(let n=-2;n<=2;n++){
        const p=relative(o,n*.45,0)
        box(p.x,p.y,.2,o.turn%2?2.34:.347,o.turn%2?.347:2.34,.024,0x72432d)
      }
      if(b.rich)for(let n=0;n<7;n++)dot(x+Math.sin(n*5),y+Math.cos(n*4),.245,.065,white)
      if(b.key){
        for(let n=0;n<6;n++){
          const p=relative(o,(n%3-1)*.73,n<3?-.55:.55)
          plant(p.x,p.y,b,n)
        }
        if(harvestable(b)){
          const z=1.86+Math.sin(t*3+i)*.09
          for(const j of [-1,1]){dot(x+j*.125,y,z,.06,white);dot(x,y,z+j*.15,.064,white)}
          dot(x,y,z,.095,straw)
        }
      }
      continue
    }
    if(!f.built[id])continue
    if(newStock[o.kind]?.animal)flock(o)
    else if(id==='coop'||id==='fold'){
      const count=(id==='coop'?2:1)+(o.tier||1)-1
      for(let j=0;j<count;j++){
        const at=relative(o,(j-(count-1)/2)*1.27,2.25)
        pet(at.x,at.y,id==='coop',1+j*2,.48)
      }
    }else if(id==='glass'){
      for(const j of [0,1])if(f.soil[fieldCount+j].key){
        const at=relative(o,j*1.97-1,1.9)
        plant(at.x,at.y,f.soil[fieldCount+j],j)
      }
    }else if(id==='hive'){
      for(let j=0;j<4;j++){
        const u=x+Math.cos(j+2*t),v=y+Math.sin(1.7*t+j),h=1.4+.41*Math.sin(j*6+t)
        dot(u,v,h,.084,straw);dot(u,v,h+.086,.061,white)
      }
    }else if(id==='orchard'){
      if(f.stock[id]||season==='春'){
        for(const spot of fruitSpurs(view.art,o))inLeaves(view,E,spot,!f.stock[id])
      }
    }else if(id==='press'){
      for(let j=0;j<f.crates.length;j++){
        const at=relative(o,(j-(f.crates.length-1)/2)*1.16,.72)
        dot(at.x,at.y,1.24,.14,straw)
      }
    }
    if(f.stock[id])dot(x,y,(id==='hive'?2.2:4.4)+Math.sin(t*3)*.09,.15,straw)
  }
  if(f.built.sprinkler&&seen(site.well)){
    const {x,y}=site.well
    for(let j=0;j<8;j++){
      const a=t*1.4+Math.PI*j/4
      for(let n=1;n<=5;n++)dot(x+1.3,y+.22*n*Math.cos(a),1.39+.22*n*Math.sin(a),.13,n===5?0x69bcda:beam)
    }
  }
  if(festival&&seen(site.trade)){
    for(const [x,y,end] of marketFlags){
      for(let j=0;j<=12;j++)dot(x+j*(end-x)/12,y,3.42-.93*Math.sin(Math.PI*j/12),.17+.04*Math.sin(t*2+j),j%2?straw:red)
    }
  }
}
