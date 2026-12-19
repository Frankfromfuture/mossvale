import * as E from './vendor/engine.js'
import {color,skateboard} from './court.js'
import {look} from './wardrobe.js'
import {faceExpression} from './portraits.js'
import {tailor,drawQuilt,taperedStroke} from './tailor.js'
import {modelFace,travelCap,travelPack,walkingShoe,garmentDetails} from './traveller-detail.js'
import {mealHands,snackHands} from './tableware.js'
import {bedLeg} from './bedtime.js'
import {activityPose,activityHands} from './daily-actions.js'
import {motion,footfall,smooth,interactionMotionSpeed} from './motion.js'

const ink=0x302536,navy=0x283850,leather=0x68402c,wood=0xb0713d,cream=0xffedc8,gold=0xffcc4f
const {sin,cos,abs,max}=Math

const stationProps={pick:'basket',pay:'purse',prep:'produce',cook:'spoon'}

// Personal belongings stay in world space after release. Use the character's
// own pack, shoulder bag or hand prop, even when their body turns away.
function placedGear(style,shirt,pack,x,y,z,k){
  const {build,trim}=style,{item,handle}=pack
  const height=item==='pack'?style.height:1,fx=cos(pack.yaw),fy=sin(pack.yaw)
  x+=pack.x*k;y+=pack.y*k;z+=pack.z*k;k*=pack.size
  const fine=k>=1.1
  const shape=tailor(x,y,z,k,height,fx,fy,false,null,fine)
  const at=([f,s,h])=>[x+(fx*f-fy*s)*k,y+(fy*f+fx*s)*k,z+h*height*k]
  const line=(a,b,r,c,end=r)=>taperedStroke(at(a),at(b),r*k,end*k,color(c),0,fine)
  const dot=(f,s,h,r,c)=>{
    const point=at([f,s,h])
    taperedStroke(point,point,r*k,r*k,color(c),0,fine)
  }
  if(item==='pack'){
    const back=.322*build,hip=-.091*.94
    travelPack(style,shirt,{back,chest:back,hip,sh:hip+.94,shift:0,sway:0,roll:0,loose:true},
      {shape,line,dot,k,fine})
  }else if(item==='satchel'){
    shape(0,0,0,[[0,.12,.19],[.07,.18,.26,leather],[.28,.18,.25,leather],
      [.354,.17,.27,trim],[.39,0,0,trim]],.32)
    for(const side of [-1,1])line([0,side*.2,.33],[.04,0,.46],.028,leather)
    dot(.177,0,.25,.048,gold)
    if(style.prop==='letter')line([.07,-.12,.36],[.07,.12,.36],.055,cream)
  }else if(item==='board'){
    const pitch=(1-pack.lower)*Math.PI/2,yaw=.57+pack.lower*(Math.PI/2-.57)
    skateboard((u,v,w)=>{
      const along=u*cos(yaw)-v*sin(yaw),across=u*sin(yaw)+v*cos(yaw)
      return [1.57*along,1.57*(cos(pitch)*across-sin(pitch)*w),
        handle+1.57*(sin(pitch)*across+cos(pitch)*w)]
    },line)
  }else{
    carry(item,[0,0,handle],[0,.36,handle],{dot,line,trim,fine,shape:fine?shape:null,
      idle:0,step:0,beat:0,t:0,pause:0,chat:0})
  }
  const middle=at([0,0,Math.min(.42,handle+.12)])
  E.pendingShadows.push(middle,.18*k,middle,.18*k)
}

// Coordinates are forward, sideways, up, in the walker's frame. Only the
// skeleton casts shadows. Small seams and props use the same depth buffer.
export function drawActor(p,x,y,z,k,time,talking,rain,dt,scale,sport=null,bed=null,peer=null,pair=null,meal=null){
  const covered=bed?.cover===1&&!bed.pull
  const outfit=look(p)
  let style=outfit
  if(bed?.unhat){
    const [eyes,slant,smile,mark]=faceExpression(outfit)
    style={...outfit,hat:null,specs:false,prop:null,
      expression:[eyes==='happy'?'round':eyes,slant,bed.closed?'calm':smile,mark]}
  }
  const gear=bed?.pack||meal?.pack
  const wearingPack=(!bed&&!meal)||gear?.slip===0
  if(gear&&(!wearingPack||!['pack','satchel'].includes(gear.item)))
    placedGear(outfit,p.color,gear,x,y,z,k)
  const pose=meal||(sport||bed||rain?null:activityPose(p,time,talking,peer,pair))
  const m=sport?.motion??motion(p,dt,talking,E.STILL,pose?.yaw)
  const yaw=meal?.yaw??(peer?Math.atan2(peer.y-p.y,peer.x-p.x):bed?.yaw??m.yaw)
  const {height,build:w,stance,stride,skin,coat,trim,prop}=style
  const shirt=p.color,fx=cos(yaw),fy=sin(yaw),fine=k>=1.1
  // k is the projected scale. At 0.5× a resident stays below 1.1 even
  // on dense displays. At 1× use the continuous limbs, at 2× add fine trim.
  const resident=p.type==='person',refined=style.traveller||(resident||bed)&&fine
  const close=resident&&!bed&&k>=2.1
  const act=sport||meal?null:p.rest?.act,lying=act==='nap',seated=act&&!lying
  const tilt=bed?bed.tilt:sport?.turn?{c:cos(sport.turn),s:sin(sport.turn),pivot:1.28}:null
  const rounded=!!style.traveller||!!(bed||meal)&&fine
  const shape=tailor(x,y,z,k,height,fx,fy,lying,tilt,rounded)
  const P=(f,s,h)=>{
    const up=h*height
    const forward=tilt?f*tilt.c+(up-tilt.pivot)*tilt.s:lying?1.45-up:f
    const rise=tilt?tilt.pivot+(up-tilt.pivot)*tilt.c-f*tilt.s:lying?f+.44:up
    return [x+(fx*forward-fy*s)*k,y+(fy*forward+fx*s)*k,z+rise*k]
  }
  const dot=(f,s,h,r,c)=>{
    const at=P(f,s,h)
    if(rounded)return taperedStroke(at,at,r*k,r*k,color(c),0,true)
    E.sphere(...at,r*k,color(c),'solid')
  }
  // Taper the limbs around the joints. Short bones only need one
  // sample per screen pixel, with the same two endpoints for shadows.
  function bone(a,b,r,end,c,fullness=0){
    const from=P(...a),to=P(...b),paint=color(c)
    E.pendingShadows.push(from,r*k,to,end*k)
    if(refined)return taperedStroke(from,to,r*k,end*k,paint,fullness*k,rounded)
    const dx=to[0]-from[0],dy=to[1]-from[1],dz=to[2]-from[2]
    const spacing=max(1.04/E.S,Math.min(r,end)*k*.68)
    const n=Math.ceil(Math.hypot(dx,dy,dz)/spacing)||1
    for(let i=0;i<=n;i++){
      const u=i/n,radius=r+(end-r)*u+4*u*(1-u)*fullness
      E.sphere(from[0]+dx*u,from[1]+dy*u,from[2]+dz*u,radius*k,paint,'solid')
    }
  }
  // A single band of small overlapping samples is enough for a buckle or strap.
  function line(a,b,r,c,end=r){
    if(refined)return taperedStroke(P(...a),P(...b),r*k,end*k,color(c),0,rounded)
    const df=b[0]-a[0],ds=b[1]-a[1],dh=b[2]-a[2]
    const n=Math.ceil(Math.hypot(df,ds,dh)/max(.075,Math.min(r,end)*.82))||1
    for(let i=0;i<=n;i++){
      const u=i/n
      dot(a[0]+df*u,a[1]+ds*u,a[2]+dh*u,r+(end-r)*u,c)
    }
  }

  const walk=bed?0:meal?.walk??m.walk,run=bed||meal?0:m.run,chat=bed||pose?0:m.chat,play=bed||pose?0:m.play
  const dance=pose?.dance||0
  const cycle=(meal?.stride??m.phase)*Math.PI*2,step=cos(cycle-.22)*walk
  const t=time*(.9+stride*.12)+p.i*2.37
  const beat=sin(t*4),idle=(1-walk)*(1-chat)*(1-play)
  const pause=idle*max(0,cos(t*1.36))**3
  const skate=!sport&&!pose&&!bed&&prop==='board',breath=sin((bed?1.6:2.2)*t)*(1-walk)
  // The pelvis settles over one leg. The shoulders counterbalance it,
  // independently of the hand targets on instruments and sports gear.
  const relaxed=bed||meal||sport||act?0:idle
  const weight=relaxed*(.62*sin(.86*t)+.32)
  const shift=sin(cycle)*(.061-.022*run)*walk+.076*weight
  const roll=.043*step-.038*weight+(pose?.roll||0)
  const sway=shift*.66+.021*breath+.13*dance+(pose?.sway||0)
  const crouch=pose?pose.dip:sport?sport.bend*.4:.14*abs(dance)+(skate?.16+.04*beat:play*.15*(1+beat))
  const dip=crouch+walk*(.045+.034*run)*(.94+cos(2*cycle-.83))
  const standing=refined&&!skate&&!bed&&!sport&&!act&&(!pose||pose.kind==='manual')
  const skullRadius=(refined?.336:.29)*k
  const sit=meal?.sit||0
  const hip=sit?1.24+(.77*meal.table+.151-1.24)*sit:sport?.seat ? .17 : seated?(p.rest.seat?1.06:.31):1.23-dip+(standing?.018*(1-walk):-.035*relaxed)
  const back=seated?0:skate?-.11:standing?-.018*relaxed:-.054*relaxed
  const lean=bed ? .027*breath*bed.recline : pose||sport ? style.lean*.5+(pose||sport).lean :
    style.lean+(refined?.009:.041)*relaxed+.048*walk+.113*run+.029*chat*beat+((prop==='book'||prop==='paint')?.115*pause:0)
  const chest=back+sin(lean)*.94,sh=hip+cos(lean)*.94+.021*breath+dip*.18
  const nod=bed?.nod||pose?.nod||0
  const jaw=chest+.045+sin(lean)*.33+nod,head=sh+(refined?.42:.46)+.038*chat*beat-.77*nod+(prop==='scope'?.06*pause:0)
  const shoulder=.316*w,twist=step*(.062+.046*run)+weight*.025+(pose?.twist||0)
  // Once tucked in, the quilt replaces the covered limbs and clothing.
  // The projected end of the bed still belongs to the sleeper for picking.
  if(covered){
    const h=bed.tilt.pivot*k
    bone([0,-shoulder*.86,sh-.074],[0,shoulder*.86,sh-.074],.13,.13,shirt)
    bone([chest,sway,sh],[jaw,sway,head-.146],.109,.124,skin)
    const top=drawHead(style,jaw,sway,head,{dot,line,shape,fine,beat,run,k,refined,closed:bed.closed??true,lids:bed.lids})
    const skull=P(jaw,sway,head)
    E.pendingShadows.push(skull,skullRadius,skull,skullRadius)
    drawQuilt(x,y,z,k,fx,fy,height,bed,breath)
    const mark=E.project(...P(jaw,sway,head+top))
    mark.feet=E.project(x+fx*1.1*height*k,y+fy*1.1*height*k,z+h)
    return mark
  }
  const pants=coat==='bib'||coat==='belt'||coat==='vest'?0x483634:navy
  let feet
  for(const side of [-1,1]){
    if(bed){
      const [knee,ankle,toe]=bedLeg(bed,side,stance,height)
      bone([0,stance*side,hip],knee,.153,.126,pants)
      if(bed.cover<.43)bone(knee,ankle,.124,.097,pants)
      if(bed.cover<.17)bone(ankle,toe,.109,.096,cream)
      const pt=P(...ankle)
      if(!feet)feet=pt
      else feet=E.project(...pt.map((v,i)=>(feet[i]+v)/2))
      continue
    }
    if(sport?.seat){
      // Sit on the middle thwart, knees up and both shoes below the gunwale.
      const knee=[.51,.24*side,hip+.31],ankle=[1.05,.21*side,-.09]
      bone([0,side*.16,hip],knee,.157,.126,pants)
      bone(knee,ankle,.124,.095,pants)
      bone(ankle,[1.19,side*.21,.045],.112,.106,style.shoes||ink)
      continue
    }
    if(sit){
      const leg=side*stance,forward=.515*sit
      const ankle=[forward+.037*side,leg*1.08,.14]
      const knee=[forward+.067,leg,hip-(1-sit)*.507-.035*sit]
      bone([back,leg,hip],knee,.16,.128,pants)
      bone(knee,ankle,.128,.1,pants)
      walkingShoe(style,ankle[0],ankle[1],.02,.025,side,{shape,line,k})
      E.pendingShadows.push(P(...ankle),.108*k,P(forward+.204,leg,.14),.1*k)
      continue
    }
    if(seated){
      const leg=side*stance,bench=!!p.rest.seat
      const knee=[.48,leg,bench?hip:hip+.31],ankle=[bench?.52:1,leg*1.1,.16+(bench?.06*(1+sin(t*2+side)):.0)]
      bone([back,leg,hip],knee,.16,.128,pants)
      bone(knee,ankle,.128,.1,pants)
      if(resident&&fine){
        walkingShoe(style,ankle[0],ankle[1],ankle[2]-.12,.05,side,{shape,line,k})
        E.pendingShadows.push(P(...ankle),.108*k,P(ankle[0]+.204,ankle[1],.14),.101*k)
      }else bone(ankle,[ankle[0]+.19,leg*1.1,.14],.129,.1,style.shoes||ink)
      continue
    }
    const gait=meal?.stride!=null?{...m,walk,run,phase:meal.stride}:m
    let {forward,heel,toe}=footfall(gait,side,scale,sport?.stance??(skate?.32:standing?.045:.075))
    if(pose?.step)forward+=side*pose.step
    if(pose?.kind==='dance'||pose?.kind==='run'){
      const step=side*(pose.dance??pose.beat)
      forward+=step*.31
      heel+=max(0,step)*.31;toe+=max(0,step)*.26
    }
    let f=forward*(m.along??1),s=side*stance+forward*(m.across??0)
    if(pose?.kind==='skate'){
      // Keep each sole above its axle as the skater shifts their weight.
      f=side*.313-.092;s=side*.053
      heel=toe=pose.deck+.046+s*pose.bank
    }
    const kneel=pose?.kneel||0
    if(kneel)f+=((side===1?-.42:.49)-f)*kneel
    const foot=[f,s,.12+heel]
    // Find a forward-facing knee between the hip and planted heel. The
    // extra bend on toe-off comes from the changing hip–ankle distance.
    const df=f-back,dh=hip-foot[2],span=Math.hypot(df,dh)
    // Straighten the supporting leg at rest and release the knee on lift.
    const length=standing?.58-.014*(1-walk):.58
    const bend=Math.sqrt(max(standing?.002:.006,length**2-.25*span*span))/span
    const knee=[back+df*.5+dh*bend,(s+side*stance+shift)*.5,hip-dh*.5+df*bend]
    if(kneel&&side===1){
      knee[0]+=(.15-knee[0])*kneel
      knee[2]+=(.135-knee[2])*kneel
    }
    bone(foot,knee,.084,rounded?.121:.116,coat==='sport'?skin:pants,rounded?.014:.022)
    bone(knee,[back+side*twist*.45,.162*w*side+shift,hip],.121,.161*w,pants,.019)
    if(refined){
      walkingShoe(style,f,s,heel,toe,side,{shape,line,k})
      E.pendingShadows.push(P(...foot),.108*k,P(f+.204,s,.089+toe),.101*k)
      continue
    }
    bone(foot,[f+.204,s*1.11,.089+toe],.111,.093,style.shoes||ink,.01)
    if(fine){
      dot(f,s,.217+heel,.095,style.shoes?shirt:leather)
      line([f-.018,s,.053+heel],[f+.217,s*1.11,.041+toe],.059,style.shoes?0xc29d79:ink,.074)
    }
  }
  if(pose?.kind==='skate')skateboard((f,s,h)=>[f,s,h+pose.deck+s*pose.bank],line)
  const wide=coat==='skirt'||coat==='sash',long=coat==='long'
  const low=wide?hip-.31:long?hip-.17:hip-.012
  const fab=style.fabric,neck=coat==='sport'||coat==='sailor'?trim:shirt
  const apron=coat==='bib',suit=coat==='vest',belt=coat==='belt'||coat==='sash'
  const skirt=wide||long,bottom=skirt?.438:apron?.354:.329
  const bodyColor=front=>{
    if(apron&&front>.42)return trim
    if(suit&&front>-.36)return trim
    if(long&&front>.94)return fab
    return shirt
  }
  // The hem swings about the hips, while the shoulder seam moves with the
  // chest. Leave the arm sockets clear, even on the broadest coat.
  const hem=wide?trim:apron||long?bodyColor:shirt-((shirt&0xf8f8f8)>>3)
  const waist=back+sin(lean)*.22-.03
  const torso=[
    [low,.25*w,bottom*w,null,back,shift,-roll],
    [low+.064,.272*w,bottom*w,hem,back,shift,-roll],
    [hip+.121,.249*w,.31*w,bodyColor,back+sin(lean)*.12,shift*.91,-roll],
    [hip+.274,.215*w,.278*w,belt?(wide?trim:leather):bodyColor,waist,shift*.8,-roll*.42],
    [sh-.306,.261*w,.339*w,bodyColor,chest-sin(lean)*.25+.009,sway,roll*.48],
    [sh-.112,.234*w,.371*w,suit?((front)=>front>.85?shirt:front>-.36?trim:shirt):shirt,chest,sway,roll],
    [sh+.014,.182*w,.258*w,shirt,chest-.02,sway,roll],
    [sh+.081,.133,.145,neck,chest+.006,sway,roll]
  ]
  if(coat==='sailor'){
    torso.splice(4,0,[hip+.318,.24*w,.324*w,cream,back+sin(lean)*.32,sway*.5],
      [hip+.45,.25*w,.334*w,shirt,back+sin(lean)*.45,sway*.7],
      [hip+.54,.25*w,.337*w,cream,back+sin(lean)*.54,sway*.8])
  }
  shape(0,0,0,torso)
  E.pendingShadows.push(P(back,0,hip),.31*w*k,P(chest,sway,sh),.32*w*k)
  bone([chest+twist,sway-shoulder*.84,sh-.1-roll],[chest-twist,sway+shoulder*.84,sh-.1+roll],.127,.127,shirt)
  bone([chest,sway,sh+.005],[jaw,sway,head-.146],.107,.119,skin)
  if(apron){
    // Two straps continue across the shoulders to the low back tie.
    for(const side of [-1,1]){
      const clasp=[chest+.226*w,sway+side*.137*w,sh-.274]
      const top=[chest,sway+side*.211*w,sh+.045]
      if(close){
        const seam=sh-.103+side*roll*.55
        const front=[chest+.198*w,sway+side*.184*w,seam]
        const rear=[chest-.198*w,sway+side*.184*w,seam]
        line(top,front,.041,trim)
        line(front,clasp,.041,trim)
        line(top,rear,.041,trim)
        line(rear,[waist-.19*w,shift*.8+side*.146*w,hip+.274],.036,trim)
      }else{
        line(top,clasp,.042,trim)
        line(top,[back-.202*w,side*.16*w,hip+.22],.042,trim)
      }
      if(fine)dot(...clasp,.043,gold)
    }
    if(fine&&!close)line([back+.24*w,-.13*w,hip+.18],[back+.24*w,.13*w,hip+.18],.024,fab)
  }else if(coat==='hood'||coat==='scarf'||long||wide){
    const hood=coat==='hood'
    shape(chest,sway,sh,[
      [hood?-.27:-.06,.225,.248,null,-.082],
      [.03,hood?.283:.254,hood?.34:.283,trim,hood?-.104:-.035],
      [.116,.208,.25,trim,-.044],[.135,.126,.135,fab]])
    if(long||coat==='scarf'){
      line([chest+.226,sway+.14,sh+.032],[chest+.268,sway+.112,sh-.29],.063,trim,.084)
      if(coat==='scarf')line([chest-.21,sway+.159,sh],[chest-.32-.11*run,sway+.196+.055*beat,sh-.51],.081,trim)
    }
    if(hood&&fine&&!close)for(const i of [-1,1])line([chest+.16,i*.098,sh+.07],[chest+.252,i*.11,sh-.32],.022,cream)
  }else if(refined&&wearingPack&&coat==='pack'){
    travelPack(style,shirt,{back,chest,hip,sh,shift,sway,roll,waist,torso},{shape,line,dot,k,fine})
  }else if(wearingPack&&(coat==='strap'||coat==='pack')){
    const pack=coat==='pack',u=back+(pack?-.32:-.04),v=pack?0:-.355
    shape(u,v,hip,[[.046,.106,.189],[.122,.181,.258,leather],
      [pack?.633:.39,.176,.255,pack?trim:leather,chest*.5],
      [pack?.72:.47,.183,.274,pack?cream:trim,chest*.56],
      [pack?.767:.493,0,0,pack?trim:leather,chest*.58]])
    if(pack){
      for(const i of [-1,1])line([chest+.08,i*.203,sh+.06],[back+.202,i*.179,hip+.22],.052,leather)
      if(fine)dot(u-.167+chest*.5,v,hip+.561,.048,gold)
    }else if(!close){
      line([chest+.116,.217,sh+.05],[chest+.258,0,sh-.26],.047,trim)
      line([chest+.258,0,sh-.26],[back+.14,-.35,hip+.35],.052,trim)
    }
  }else{
    for(const i of [-1,1]){
      line([chest+.107,sway+i*.161,sh+.065],[chest+.224,sway+i*.064,sh-.128],.051,coat==='sport'||coat==='sailor'?trim:cream,.028)
    }
    if(belt&&!close)dot(back+.264*w,0,hip+.18,.062,gold)
    if(coat==='sailor'||prop==='flag')line([chest+.226,sway,sh-.12],[chest+.27,sway,sh-.313],.056,0xc54838,.037)
  }
  if(style.kit&&wearingPack&&coat!=='pack'&&(style.kit.rank||style.kit.pockets||style.kit.tool||style.kit.charm||style.kit.dye||style.kit.fabric))
    travelPack(style,shirt,{back,chest,hip,sh,shift,sway,roll,waist,torso},{shape,line,dot,k,fine})
  if(close)garmentDetails(style,torso,{line,dot})
  else if(fine&&(belt||suit||long)){
    for(let j=1;j<=3;j++)dot(chest+(back-chest)*j*.176+.245*w,sway*.65,sh-.169*j,.032,prop==='case'?trim:gold)
    if(prop==='case'||prop==='flag')line([chest+.237*w,sway+.105,sh-.212],[chest+.213*w,sway+.226,sh-.212],.038,prop==='flag'?gold:trim)
  }
  const hatTop=drawHead(style,jaw,sway,head,{dot,line,shape,fine,beat,run,k,refined,closed:bed?.closed??(bed?.recline>.77||(!sport&&time>0&&(time+p.i*.87)%4.76<.115)),mouth:pose?.mouth})
  const skull=P(jaw,sway,head)
  E.pendingShadows.push(skull,skullRadius,skull,skullRadius)

  // The left arm is free to gesture unless both hands support the prop.
  const reach=.4*w,body=chest+.44*w,lift=.08*step,handle=sh-.55
  const swing=side=>{
    if(standing){
      const angle=.045+.23*run-side*step*(.46+.24*run)+side*weight*.046+.013*breath
      const length=.973-.087*walk-.115*run
      return [chest+sin(angle)*length,sway+side*(reach+.033),sh+side*roll-cos(angle)*length]
    }
    const swingBy=.133+run*.21-side*step*(.5+.22*run)+side*weight*.073+.017*breath
    return [chest+sin(swingBy)*.86,sway+side*(reach+.017),sh+side*roll-cos(swingBy)*(.874-run*.168)]
  }
  let right=swing(-1),left=swing(1)
  const carrying=(p.stage==='store'||p.stage==='rinse')&&p.book.errand?.paid&&p.walking
  const kitchen=p.stage==='serve'&&p.walking?'tray':carrying?'basket':null
  const daily=kitchen||(!p.walking&&(p.mealProp||stationProps[p.stage]))
  const item=sport||bed?null:pose?pose.item:p.lantern?'lamp':act?({home:'cup',tea:'cup',coffee:'cup',read:'book',paint:'paint',picnic:'loaf'})[act]:rain||play>.5?null:daily||prop
  switch(item){
    case 'spoon':
      right=[chest+.64+.13*cos(4*t),-.14+.18*beat,sh-.19+.05*beat]
      left=[chest+.61,.28,sh-.44]
      break
    case 'produce':
      right=[chest+.56+.12*beat,-.12,sh-.57+.13*cos(t*8)]
      left=[chest+.59,.17,sh-.64]
      break
    case 'tray':
      right=[body+.18,-.28,handle];left=[body+.18,.28,handle];break
    case 'book':case 'scope':case 'watch':case 'cup':case 'letter':
      right=[body+.067,-.23,handle+.17+pause*(item==='book'?.29:.56)]
      break
    case 'stack':case 'linen':case 'loaf':case 'sack':
      right=[body+.06,-.23,handle+lift]
      left=[body+.1,.235,handle+lift+.05]
      break
    case 'flowers':case 'flag':case 'pan':case 'rope':
      right=[body,-reach-.08,handle+.14+lift+.19*pause];break
    case 'case':case 'basket':case 'lamp':
      right=[chest+.15-.18*step,-reach-.132,sh-.826+.06*pause];break
    case 'wood':case 'board':
      right=[chest+.16,-reach-.04,sh-.7];break
    case 'keys':case 'purse':
      right=[body,-.23,handle-.09+.29*pause];break
    case 'cane':
      right=[chest+.18-.23*step,-reach-.07,1.32+max(0,step)*.11];break
    case 'paint':
      right=[body+.13,-.29+.09*beat,handle+.23+.19*beat]
      left=[body,.33,handle+.12];break
    case 'lute':
      right=[body+.14,-.14,handle+.16+.095*sin(7*t)]
      left=[body,.59,handle+.43];break
    case 'ball':
      right=[body,-reach-.13,handle+.13+.16*pause];break
  }
  function gesture(hand,f,s,h,amount){
    hand[0]+=(f-hand[0])*amount;hand[1]+=(s-hand[1])*amount;hand[2]+=(h-hand[2])*amount
  }
  if(chat>.001&&item!=='lute')gesture(left,chest+.49,reach+.17+.11*beat,sh+.035+.2*sin(4*t-.45),smooth(chat))
  if(play>.001)gesture(right,chest+.54,-reach,sh+.43*beat,smooth(play))
  if(seated&&!item){
    right=[.48,-.27,hip+.36];left=[.48,.27,hip+.36]
  }
  if(bed||lying){
    for(const side of [-1,1]){
      const hand=side<0?right:left
      gesture(hand,chest,sway+side*(shoulder+.036),sh-.967,1)
      if(!bed)continue
      const {handle,sit,recline,pull,cover,footEnd,lead,habit,waking,brace,seated}=bed
      if(handle?.side===side)gesture(hand,handle.f,handle.l,handle.h,handle.grip)
      gesture(hand,.36,side*.275,hip+.22,sit*(1-recline))
      // Take weight on the mattress with the free hand. On the way up,
      // the other hand can rub an eye, stretch, or smooth the bedding.
      if(side!==lead||habit==='brace')gesture(hand,-.09,side*.43,hip+.024,brace)
      if(waking&&habit==='stretch')gesture(hand,.13,side*(.68+.06*lead*side),sh+.56,seated)
      if(side===lead){
        if(waking&&habit==='rub')gesture(hand,chest+.36,side*.15,sh+.365,seated)
        else if(habit==='smooth')gesture(hand,.5,side*.26,hip+.015,seated)
        else if(!waking&&habit!=='brace')gesture(hand,.14,side*.29,hip+.42,seated)
      }
      // The leading hand folds the top edge away from the chin on waking.
      const edge=footEnd-(footEnd+.84*height)*cover
      const lift=waking&&side===lead ? .105 : .015
      gesture(hand,.43+lift,side*.304,hip+Math.max(-.15,-edge/height),pull)
      if(waking&&bed.adjust){
        if(bed.pack?.item==='pack')gesture(hand,chest+.24,side*.195,sh-.21,bed.adjust)
        else if(side!==handle?.side&&(style.hat||style.specs))
          gesture(hand,chest+.28,side*.217,sh+(style.hat ? .62 : .42),bed.adjust)
      }
    }
  }else if(meal)mealHands(meal,{right,left,gesture,chest,sh,jaw,head,sway,dot,line,shape,fine,trim})
  else if(pose?.motion==='eat'&&pose.food||p.mealDish&&p.mealProp&&
    (pose?.motion==='bite'||pose?.motion==='drink'))
    snackHands(pose,p.mealDish||pose.food,{right,left,gesture,chest,sh,jaw,head,sway,dot,line,shape,fine,trim})
  else if(pose)activityHands(pose,{right,left,chest,sh,reach,dot,line,height})
  if(act==='fish'){
    const bob=time*interactionMotionSpeed*(.9+stride*.12)+p.i*2.37
    const tip=[2.7,-.3,hip+1.72+.16*sin(bob*2)]
    line(right,tip,.048,wood)
    line(tip,[3.6,-.3,0],.02,cream)
    dot(3.6,-.3,.04,.107,0xf05637)
  }
  if(sport){
    // Use the same shoulders and sleeves as the street figure. Return the
    // actual wrist below so a racket or pole follows any resident's reach.
    const reachTo=(side,a)=>[chest+.88*sin(a),sway+side*(reach+.038),sh-.05-.88*cos(a)]
    right=reachTo(-1,sport.arm+.18)
    left=reachTo(1,sport.other+.19-.3*step)
    // Convert from town metres into the resident's own shoulder frame.
    function grip(hand,target){
      if(!target||!sport.weight)return
      const [u,v,z]=target
      const f=(u*fx+v*fy)/scale,h=z/scale
      const forward=tilt?tilt.c*f-tilt.s*(h-tilt.pivot):f
      const up=tilt?tilt.pivot+tilt.s*f+tilt.c*(h-tilt.pivot):h
      gesture(hand,forward,(v*fx-u*fy)/scale,up/height,sport.weight)
    }
    grip(right,sport.right);grip(left,sport.left)
  }
  if(rain)right=[chest+.25,-reach,sh-.38]
  const sleeve=coat==='sport'||coat==='belt'||coat==='bib'||coat==='sailor'
  function arm(side,hand){
    const base=[chest-side*twist,sway+side*shoulder,sh-.079+side*roll]
    if(lying){
      // Keep the elbow on the shoulder-to-wrist line, including sit-up.
      const mid=[chest,sway+side*(shoulder+.018),sh-.523]
      bone(base,mid,.13*w,.104,shirt)
      bone(mid,hand,.104,.073,sleeve?skin:shirt)
      dot(...hand,.094,skin)
      return
    }
    const df=hand[0]-base[0],dh=hand[2]-base[2],span=Math.hypot(df,dh)
    const bend=Math.sqrt(max(.004,.449**2-.25*span*span))/max(.22,span)
    const spread=refined?.042:.061
    const elbow=[base[0]+df*.5+dh*bend,(base[1]+hand[1])*.5+side*spread,base[2]+dh*.5-df*bend]
    if(bed?.pull)gesture(elbow,.31,side*.38,sh-.38,bed.pull)
    const gripWeight=bed?.handle?.side===side?bed.handle.grip:pose?.kind==='manual'?pose.weight:sport?.weight&&(side<0?sport.right:sport.left)?sport.weight:0
    if(gripWeight){
      // Bend the elbow down and outward on the circle between shoulder
      // and wrist, including when both hands share a moving handle.
      const ds=hand[1]-base[1],d2=max(.0001,span*span+ds*ds)
      const along=(side*.55*ds-dh)/d2
      const u=-df*along,v=side*.55-ds*along,h=-1-dh*along
      const radius=Math.sqrt(max(0,.46**2-d2*.25))/max(.001,Math.hypot(u,v,h))
      gesture(elbow,base[0]+df*.5+u*radius,base[1]+ds*.5+v*radius,base[2]+dh*.5+h*radius,gripWeight)
    }
    bone(base,elbow,(refined?.119:.132)*w,.103,shirt,.014)
    bone(elbow,hand,rounded?.103:.097,.068,sleeve?skin:shirt,rounded?.009:.016)
    if(sport?.band){
      const point=u=>base.map((v,j)=>v+(elbow[j]-v)*u)
      bone(point(.42),point(.58),.144*w,.138*w,sport.band)
    }
    if(fine){
      const u=sleeve?.036:.78
      const cuff=elbow.map((v,j)=>v+(hand[j]-v)*u)
      const edge=elbow.map((v,j)=>v+(hand[j]-v)*(u+.137))
      line(cuff,edge,sleeve?.118:.095,coat==='sport'||coat==='sailor'?trim:fab,sleeve?.109:.091)
    }
    if(refined){
      const palm=u=>elbow.map((v,j)=>v+(hand[j]-v)*u)
      line(palm(.956),palm(1.095),.085,skin,.079)
      if(fine){
        const thumb=palm(.972)
        line([thumb[0]+.055,thumb[1]-side*.045,thumb[2]],
          [hand[0]+.064,hand[1]-side*.062,hand[2]-.025],.042,skin,.032)
      }
    }else{
      dot(...hand,.102,skin)
      if(k>=2)dot(hand[0]+.058,hand[1]-side*.071,hand[2]+.041,.048,skin)
    }
  }
  arm(-1,right);arm(1,left)
  if(bed?.cover)drawQuilt(x,y,z,k,fx,fy,height,bed,breath)
  if(sport)return P(...right)
  if(item)carry(item,right,left,{dot,line,fine,idle,step,beat,t,pause,chat,trim,shape:close?shape:null})

  if(rain){
    if(carrying&&!act)carry('basket',left,right,{dot,line})
    const canopy=head+hatTop+.27
    line(right,[jaw,-.36,canopy],.045,leather)
    for(let j=0;j<8;j++)dot(jaw+cos(j*Math.PI/4)*.39,sin(j*Math.PI/4)*.39,canopy,.355,shirt)
    dot(jaw,0,canopy+.16,.32,shirt)
    return E.project(...P(jaw,0,canopy+.53))
  }
  const top=E.project(...P(jaw,sway,head+hatTop))
  if(feet)top.feet=feet
  return top
}

function drawHead(style,f,s,h,tools){
  if(!tools.refined)return headModel(style,f,s,h,tools)
  // Keep every haircut and hat in the same head-local frame as the face.
  const size=1.16,point=([x,y,z])=>[f+size*x,s+size*y,h+size*z]
  const local={
    ...tools,
    dot:(x,y,z,r,c)=>tools.dot(...point([x,y,z]),r*size,c),
    line:(a,b,r,c,end=r)=>tools.line(point(a),point(b),r*size,c,end*size),
    shape:(x,y,z,rows,boxy,pitch)=>tools.shape(...point([x,y,z]),rows.map(
      ([up,rf,rs,paint,df=0,ds=0])=>[up*size,rf*size,rs*size,paint,df*size,ds*size]),boxy,pitch)
  }
  return size*headModel(style,0,0,0,local)
}

function headModel(style,f,s,h,tools){
  const {dot,line,shape,fine,beat,run,closed,mouth,k}=tools
  const {cut,hair,locks,glint,beard,skin,specs,hat,hatColor:c,trim}=style
  const r=.273+(style.build-1)*.063
  const band=hat==='band'||hat==='wrap',covered=hat&&!band
  const long=cut==='long',bob=cut==='bob'||cut==='flower'||long
  // Cheek, brow and jaw have different widths. Hair wraps around the ear
  // and stops at the temples, with room underneath a close-fitting cap.
  const jaw=style.traveller?[
    [-.304,0,0,null,.062],[-.29,.114,r*.452,skin,.059],[-.26,.166,r*.64,skin,.05],
    [-.217,.211,r*.795,skin,.041],[-.146,.248,r*.925,skin,.025]
  ]:[[-.289,.12,r*.49,null,.066],[-.217,.211,r*.795,skin,.041]]
  shape(f,s,h,[...jaw,
    [-.068,.274,r*1.015,skin,.014],[.092,.28,r,skin],[.214,.231,r*.84,skin],
    [.293,0,0,skin,-.025]])
  const back=front=>front<.38?locks:null
  shape(f,s,h,[
    [long?-.55:bob?-.307:-.182,bob?.257:.18,bob?r+.061:r*.77,null,long?-.17:-.085],
    [-.052,.299,bob?r+.073:r+.022,back,-.049],
    [.115,.315,r+.045,front=>front<(cut==='receding'?.23:bob?.58:.44)?hair:null,-.041],
    [covered?.209:.257,.297,r+.018,front=>cut==='receding'&&front>.39?null:hair,-.035],
    [covered?.255:.345,.158,.157,hair,-.049],
    [covered?.26:.38,0,0,hair,-.057]])
  if(cut==='bun'){
    dot(f-.224,s,h+.312,.171,locks)
    dot(f-.232,s,h+.369,.15,hair)
    line([f-.19,s-.184,h+.31],[f-.19,s+.196,h+.391],.034,trim)
    dot(f-.204,s-.173,h+.32,.055,cream)
  }else if(cut==='braid'||cut==='pony'){
    const braid=cut==='braid',tail=braid?6:4,swish=beat*(.018+.012*run)
    dot(f-.323,s,h+.107,.104,trim)
    for(let i=0;i<tail;i++){
      const u=f-.379-(.023+.018*run)*i,v=s+swish*i+(braid?(i%2-.5)*.069:0)
      dot(u,v,h+.091-i*.106,(braid?.11:.136)-.008*i,i%2&&braid?locks:hair)
      if(braid&&fine)dot(u-.03,v+(i%2?.065:-.065),h+.129-i*.106,.038,glint)
    }
    if(braid)dot(f-.51-.09*run,s+swish*5,h-.489,.055,trim)
  }else if(cut==='curls'){
    for(let i=0;i<9;i++){
      const a=i*.698
      dot(f-.049+.22*cos(a),s+.229*sin(a),h+.168+.056*(i%2),.134+(i%3)*.017,i%3?hair:locks)
    }
  }
  if(bob){
    for(const side of [-1,1]){
      line([f+.063,s+side*r,h+.137],[f-(long?.092:.023),s+side*(r+.012),h-(long?.486:.235)],.101,hair,.077)
      if(fine)line([f+.01,s+side*(r+.082),h+.095],[f-.035,s+side*(r+.089),h-.106],.022,glint)
    }
    if(cut==='flower'){
      for(let i=0;i<5;i++)dot(f+.153+.076*cos(i*1.257),s+.302,h+.141+.076*sin(i*1.257),.065,0xff7662)
      dot(f+.17,s+.347,h+.141,.044,gold)
    }
  }
  if(!covered&&cut!=='receding'&&cut!=='curls'){
    const part=cut==='part'||cut==='bun'
    line([f+.133,s-.216,h+.1],[f+.211,s+.059,h+.247],.07,hair,.103)
    line([f+.192,s+.1,h+.217],[f+.145,s+.223,h+.114],.085,hair,.045)
    if(fine&&part)line([f+.185,s-.185,h+.206],[f+.21,s+.014,h+.316],.025,glint)
  }
  if(beard==='full'){
    shape(f,s,h,[[-.36,.128,.107,null,.099],[-.277,.23,r*.85,locks,.075],
      [-.135,.279,r*.98,front=>front>-.45?hair:null,.032],
      [-.042,.266,r+.027,front=>front<.54&&front>-.33?hair:null,.02]])
  }
  if(beard==='chin')line([f+.222,s,h-.193],[f+.151,s,h-.313],.098,hair,.062)
  if(tools.refined)modelFace(style,r,tools)
  else if(fine){
    for(const side of [-1,1]){
      if(!bob)dot(f+.01,s+side*r,h-.035,.057,skin)
      const eye=s+side*.123
      if(specs){
        dot(f+.264,eye,h+.008,.095,ink)
        dot(f+.289,eye,h+.008,.078,0x9fc0be)
        line([f+.25,eye,h+.048],[f+.041,s+side*r,h+.027],.022,ink)
      }
      if(closed)line([f+.274,eye-.058,h+.012],[f+.272,eye+.058,h+.012],.021,ink)
      else{
        const eyeFront=f+(specs?.35:.263)
        dot(eyeFront,eye,h+.016,.041,ink)
        if(k>=2.15)dot(eyeFront+.032,eye-.013,h+.036,.014,cream)
      }
      if(!specs&&!covered)line([f+.272,s+side*.072,h+.091],[f+.219,s+side*.174,h+.104],.021,locks)
    }
    if(specs)line([f+.315,s-.056,h+.031],[f+.315,s+.056,h+.031],.019,ink)
    dot(f+.281,s,h-.053,.044,skin)
    if(mouth)dot(f+.267,s,h-.136,.047,0x793839)
    else if(!beard)line([f+.268,s-.046,h-.143],[f+.267,s+.045,h-.144],.021,0x934e40)
  }
  if(beard==='moustache'||beard==='full'){
    for(const i of [-1,1])line([f+.281,s+i*.016,h-.098],[f+.225,s+i*.16,h-.139],.055,hair,.032)
  }
  if(!hat)return cut==='bun'?.56:.44
  if(tools.refined&&hat==='visor')return travelCap(style,tools)
  // Crown profiles follow the actual hat. The bill projects out of the
  // crown, rather than thickening the band that sits above the eyebrows.
  const seam=style.seam
  const form=rows=>shape(f,s,h,rows)
  if(hat==='straw'){
    form([[.226,.555,.566],[.265,.575,.586,seam],[.241,.372,.377,c],
      [.263,.336,.338,c],[.341,.321,.327,0x99482e],[.48,.27,.277,c],[.516,.23,.24,c],[.527,0,0,c]])
    return .558
  }
  if(hat==='toque'){
    form([[.133,.333,.326],[.19,.347,.342,seam],[.364,.334,.332,c],
      [.465,.394,.394,c],[.61,.31,.31,c],[.685,0,0,c]])
    for(let i=0;i<6;i++)dot(f+.239*cos(i*1.047),s+.239*sin(i*1.047),h+.525,.161,c)
    dot(f,s,h+.614,.16,c)
    return .79
  }
  if(hat==='wool'){
    form([[.126,.341,.334],[.153,.362,.355,seam],[.257,.358,.35,c],
      [.261,.329,.324,seam],[.441,.269,.27,c,-.03],[.543,.128,.13,c,-.063],[.566,0,0,c,-.066]])
    if(style.prop==='lamp')dot(f-.063,s,h+.589,.087,cream)
    return style.prop==='lamp'?.706:.611
  }
  if(hat==='beret'){
    form([[.136,.321,.317],[.206,.329,.332,seam],[.257,.402,.416,c,-.037,.067],
      [.365,.326,.33,c,-.051,.102],[.446,0,0,c,-.042,.06]])
    dot(f-.052,s+.058,h+.461,.04,seam)
    return .52
  }
  if(band){
    form([[.09,.339,.34],[.119,.35,.352,seam],[hat==='wrap'?.296:.225,.35,.348,c]])
    if(hat==='wrap'){
      form([[.284,.354,.351],[.385,.271,.276,c,-.031],[.412,0,0,c]])
      dot(f-.352,s+.16,h+.163,.096,c)
      line([f-.344,s+.149,h+.17],[f-.395,s+.235,h-.095],.058,c,.026)
    }
    return .47
  }
  const peak=hat==='peak',flat=hat==='flat',backwards=hat==='back'
  const brim=peak?navy:c,offset=backwards?-.31:.31
  form([[.182,.194,.264,null,offset],[.213,.201,.271,peak?navy:seam,offset],[.223,0,0,brim,offset*.8]])
  if(peak)form([[.142,.334,.324],[.202,.352,.341,navy],[.279,.349,.342,trim],
    [.404,.412,.393,c],[.458,.373,.362,c],[.478,0,0,c]])
  else if(flat)form([[.142,.354,.333],[.207,.379,.344,seam],[.281,.411,.367,c,.044],
    [.391,.257,.28,c,-.056],[.421,0,0,c,-.105]])
  else form([[.138,.332,.329],[.198,.351,.341,seam],[.337,.317,.305,c],
    [.45,.208,.205,c],[.502,0,0,c]])
  if(!flat&&!peak)dot(f,s,h+.502,.036,seam)
  if(peak||hat==='visor')dot(f+(peak?.393:.322),s,h+.309,.056,peak?gold:cream)
  if(backwards)line([f+.334,s-.098,h+.17],[f+.334,s+.098,h+.17],.037,ink)
  return flat?.46:.57
}

// Props follow the wrist, including when a stride lifts the shoulders.
function carry(item,[f,s,h],left,{dot,line,fine,idle,step,beat,t,pause,chat,trim,shape}){
  const bead=(a,b,c,r,col)=>dot(f+a,s+b,h+c,r,col)
  const bar=(a,b,c,d,e,g,r,col,end)=>line([f+a,s+b,h+c],[f+d,s+e,h+g],r,col,end)
  const book=(z,c)=>{
    if(shape){
      const single=item==='book',linen=item==='linen',centre=single?.117:.226
      const w=single?.219:.277,d=single?.164:.154
      shape(f+.048,s+centre,h+z,[
        [-.082,d,w],[-.06,d,w,c],[-.053,d-.016,w-.012,c],
        [.053,d-.016,w-.012,linen?c:cream],[.061,d,w,c],
        [.082,d,w,c],[.085,0,0,c]
      ],.39)
      if(linen)bar(.193,centre-w*.76,z,.193,centre+w*.76,z,.014,trim)
      else{
        bar(.121,centre-w+.008,z,.121,centre-w+.008,z+.038,.057,c)
        if(single)bar(.175,centre+.048,z+.076,.235,centre+.048,z+.026,.021,gold)
      }
      return
    }
    bar(.04,.016,z,.04,.45,z,.1,c)
    if(fine)bar(.115,.03,z,.115,.4,z,.046,cream)
  }
  switch(item){
    case 'sack':
      bead(.012,.23,.21,.311,trim)
      bead(.012,.23,.47,.119,leather)
      bead(.012,.23,.566,.132,cream)
      break
    case 'book':
      if(shape){book(.07,0x993931);break}
      bar(.05,-.052,.014,.05,.285,.128,.114,0x993931)
      bar(.04,-.052,.086,.04,.285,.199,.096,cream)
      break
    case 'keys':
      bead(.091,0,-.117,.114,gold)
      for(const side of [-1,1]){
        const end=side*.096+step*.082
        bar(.1,0,-.158,.1,end,-.334,.042,gold)
        if(shape)bar(.1,end,-.322,.11,end+side*.069,-.322,.026,gold)
      }
      break
    case 'scope':
      bar(-.08,.1,.09,.35,-.34,.19+.29*pause,.095,leather,.134)
      bead(.35,-.34,.19+.29*pause,.14,gold)
      bead(.413,-.4,.2+.29*pause,.1,0x6ea8c3)
      break
    case 'produce':
      bead(.072,.067,-.056,.165,0xe05934)
      bead(.054,.136,.116,.099,0x559340)
      break
    case 'spoon':
      bar(-.06,0,.18,.23,.064,-.48,.036,wood)
      bead(.24,.066,-.47,.094,wood)
      for(let i=0;i<3;i++){
        const u=(t*1.1+i/3)%1
        bead(.41+.11*sin(u*7+i),.09+i*.072,-.21+u*.89,.081-.049*u,cream)
      }
      break
    case 'tray':
      bar(.03,-.035,.035,.03,.605,.035,.138,cream)
      bar(.04,.106,.146,.04,.462,.146,.123,0xd58332)
      bead(.044,.281,.271,.071,0x76a847)
      break
    case 'wood':
      for(const v of [0,.22]){
        bar(-.69,-.156,v,.577,-.156,v,.116,wood)
        bead(.58,-.156,v,.116,0xe7b478)
        if(shape)bead(.679,-.156,v,.042,wood)
      }
      break
    case 'loaf':
      bar(.048,-.124,.046,.028,.639,.282,.148,0xe39039,.165)
      if(fine)for(let j=0;j<3;j++)bead(.133,.083+j*.174,.214+j*.052,.072,cream)
      break
    case 'watch':
      bar(-.127,.116,-.34,0,0,0,.033,gold)
      bead(.09,0,.12,.144,gold)
      bead(.147,0,.17,.099,cream)
      if(shape){
        bar(.232,0,.212,.197,-.036,.251,.014,ink)
        bar(.232,0,.212,.226,.061,.173,.013,ink)
      }else if(fine)bead(.225,0,.213,.034,ink)
      break
    case 'letter':
      if(shape){
        shape(f+.055,s,h,[[.019,.033,.183],[.218,.033,.183,cream],[.221,0,0,cream]],.4)
        for(const side of [-1,1])bar(.091,.168*side,.209,.093,0,.107,.012,0xc49362)
        bead(.099,0,.114,.037,0xb64031)
        break
      }
      bar(.055,-.148,.115,.055,.159,.115,.109,cream)
      bead(.156,0,.113,.049,0xb64031)
      break
    case 'case':
      bar(0,0,-.04,0,0,-.242,.067,leather)
      bar(-.162,0,-.308,.173,0,-.308,.211,0x853634)
      for(const side of [-1,1]){
        bar(.009,.19*side,-.42,.009,.19*side,-.209,.046,cream)
        bar(-.094,.19*side,-.318,.106,.19*side,-.318,.046,cream)
      }
      break
    case 'cane':
      bar(.05,0,.09,.18-.21*step,0,-h+.048,.055,leather)
      bar(-.059,0,.026,.162,0,.026,.071,wood)
      break
    case 'flowers':
      bar(0,0,-.14,0,-.145,.34,.078,0x557c34,.15)
      bead(-.068,-.25,.393,.132,0xffc832)
      bead(.097,-.102,.41,.144,0xff7264)
      bead(.056,-.26,.535,.111,cream)
      break
    case 'cup':
      if(shape){
        shape(f+.043,s+.144,h,[[.001,.1,.1],[.217,.145,.145,cream],
          [.232,.143,.143,cream],[.236,.117,.117,cream],[.228,0,0,leather]])
        bar(.063,-.04,.057,.063,-.04,.182,.038,cream)
        bar(.063,-.04,.182,.063,.042,.182,.03,cream)
        break
      }
      bar(.022,.105,.04,.022,.105,.205,.137,cream,.157)
      bead(.022,.105,.261,.105,leather)
      break
    case 'stack':case 'linen':
      book(.098,item==='stack'?0xac4e38:cream)
      book(.274,item==='stack'?0x3d745d:0x9cd7cb)
      if(item==='stack')book(.45,0xe3a343)
      break
    case 'purse':
      bead(.027,.009,-.161,.192,0x603336)
      bead(.11,0,.028,.099,gold)
      break
    case 'flag':
      bar(.03,.02,-.129,.07,-.165,.79,.047,wood)
      for(let j=0;j<3;j++)bar(.07,-.168,.744-j*.107,.09,-.5,.72-j*.107+.067*beat,.08,0xdf4132)
      break
    case 'lamp':
      bar(0,0,0,0,0,-.208,.049,navy)
      bead(0,0,-.213,.144,navy)
      bead(0,0,-.38,.176,0xffdd65)
      bead(0,0,-.547,.143,navy)
      if(shape)for(const side of [-1,1])bar(0,side*.131,-.222,0,side*.131,-.521,.023,navy)
      break
    case 'pan':
      bar(0,0,0,.4,-.125,.145,.07,leather)
      bar(.448,-.292,.14,.448,.016,.14,.142,navy)
      bead(.449,-.12,.255,.106,0xf1c277)
      break
    case 'rope':
      for(let j=0;j<12;j++)bead(.235*sin(j*.524),-.084,-.204+.255*cos(j*.524),.093,0xdea95f)
      break
    case 'basket':
      for(const i of [-1,1])bar(0,0,0,.233*i,0,-.333,.041,wood)
      bar(-.118,0,-.457,.118,0,-.457,.217,wood)
      bead(-.132,-.047,-.26,.129,0xdc4731)
      bead(.112,.02,-.251,.119,0x9fb832)
      break
    case 'board':
      skateboard((u,v,w)=>[f+1.32*u-.85*v,s-.074+1.5*w,h+.85*u+1.32*v],line)
      break
    case 'paint':
      bar(-.063,-.082,-.162,.073,.104,.341,.037,wood)
      bead(.076,.104,.372,.081,0xd3443e)
      if(chat<.5){
        const [x,y,z]=left
        line([x,y-.094,z+.026],[x,y+.188,z+.026],.126,cream)
        dot(x,y-.048,z+.141,.059,0x318297)
        dot(x,y+.13,z+.141,.062,0xdf5a32)
      }
      break
    case 'lute':{
      const [x,y,z]=left,v=z-.3
      line([x,y-.78,v],[x,y+.14,z+.05],.083,leather)
      dot(x,y-.73,v,.258,wood)
      dot(x,y-.484,v+.095,.19,0xcf8140)
      dot(x+.225,y-.63,v+.086,.09,ink)
      dot(x,y+.161,z+.05,.105,wood)
      break
    }
    case 'ball':{
      const flight=idle*(1-(t%1.56/.78-1)**2)
      bead(.019,-.077,.26+.79*flight,.258,0xf78232)
      if(fine)bar(.209,-.173,.26+.79*flight,.214,.032,.26+.79*flight,.044,leather)
      break
    }
  }
}
