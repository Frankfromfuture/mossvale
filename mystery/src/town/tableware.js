// All utensils and fingertips use forward / lateral / height coordinates
// in the actor's own frame. Only the supporting surfaces use furniture scale.
const {PI,sin,cos}=Math
const mix=(a,b,t)=>a+(b-a)*t
const ramp=(x,a,b)=>{
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
  return t*t*(3-2*t)
}
const wood=0x95512a,honey=0xe8a455,rim=0x367f89,china=0xfff2cf,iron=0x443841
const water=0x6cced3,light=0xd5ffff,green=0x76ad45,gold=0xffc032,red=0xdc5531
const ingredients={omelet:[0xb17446,china,gold],egg:[china,gold,china],morel:[0xae6334,china,0xad774d],
  soup:[0xe89d74,0x8db159,china],fish:[0x8ea4ae,0xe7946d,china],stew:[0xf8912b,gold,green],
  jam:[red,0xbf294c,red],apple:[red,0xffce87,red],berry:[0xaf325a,0x72376e,0xe2526c],
  teaLeaf:[green,0x437e3f,green],bread:[0xb97335,honey,china],pie:[0xb67631,gold,honey]}
const liquid=new Set(['turnip','tomato','soup','stew','squash','wheat','pea'])

export function mealHands(m,tools){
  const {phase,u,key,seed,beat,swing,cycle,table,side,dough,drink,mode,handle}=m
  const {right,left,chest,sh,jaw,head,sway,dot,line,shape,fine,gesture,trim}=tools
  const hand=side<0?right:left,other=side<0?left:right
  const colors=ingredients[key]||[green,red,gold]
  const reach=(arm,f,s,h,t=1)=>gesture(arm,f,s,h,t)
  const top=(mode?1.31:1.56)*table
  const f=mode?.83:.87
  const time=cycle+seed*PI
  function dish(x,y,z,r,depth,paint,edge,fill){
    shape(x,y,z,[[0,r*.59,r*.59],[.026,r*.74,r*.74,paint],
      [depth*.83,r*.97,r*.97,paint],[depth,r,r,edge],[depth+.017,r*.9,r*.9,edge],
      [depth-.013,r*.76,r*.76,paint],[depth-.012,0,0,fill]])
  }
  function steam(x,y,z){
    if(!fine)return
    for(let j=0;j<3;j++){
      const a=(u*2.8+j/3)%1,dx=.11*sin(a*6+j),start=z+a*.35
      const q=y+(j-1)*.116
      line([x+dx,q,start],[x+dx+.035*cos(a*6+j),q,start+.064],.019*(1-a*.63),0xffedca,.009)
    }
  }
  function food(x,y,z,r,amount=1){
    if(amount<=0)return
    const n=Math.ceil(7*amount)
    for(let i=0;i<n;i++){
      const a=i*2.4,d=i===0?0:r*(i%2?.52:.68)
      dot(x+d*cos(a),y+d*sin(a),z+(i?.012:.047),r*(i?.21:.32),colors[i%3])
    }
  }
  if(phase==='down'||phase==='up'){
    if(handle){
      const arm=handle.side<0?right:left
      reach(arm,handle.f,handle.s,handle.h,handle.grip)
      reach(arm===right?left:right,chest+.29,-handle.side*.26,sh-.51,.52*sin(PI*u))
    }
    return
  }
  if(phase==='walk')return
  if(phase==='rinse'||phase==='wash'){
    const washing=phase==='wash',rub=ramp(u,.08,.25)*(1-ramp(u,.76,.96))
    const z=mode?top+.19:1.57*table
    const x=f+.075*beat* rub,y=side*.108*swing*rub
    if(mode){
      dish(f,0,top,.396,.19,0x387786,0xadede1,water)
      line([f+.25,-.28,top],[f+.25,-.28,z+.36],.035,honey)
      line([f+.25,-.28,z+.36],[f+.03,-.11,z+.36],.036,honey)
      line([f+.03,-.11,z+.36],[f+.03,-.11,z+.299],.036,honey)
    }
    if(rub>.02){
      line([f+.03,-.11,z+.3],[f+.03,-.11,z+.018],.021*rub,light)
      if(fine)for(let j=0;j<7;j++){
        const a=(u*5+j*.36)%1,b=j*2.41
        dot(f+cos(b)*(.16+.19*a),sin(b)*(.16+.19*a),z+.025+.13*sin(a*PI),(.034-.019*a)*rub,j%2?light:water)
      }
    }
    const dip=sin(u*PI)**2,arc=1-dip
    if(washing){
      const drop=ramp(u,0,.2),lift=ramp(u,.75,.94)
      const h=mix(sh-.61,z+.027+.026*beat,drop)+.175*lift
      const xf=mix(chest+.52,x,drop)
      dish(xf,y,h,.242,.135,china,rim,light)
      reach(other,xf-.065,y-side*.213,h+.112)
      const sx=xf-.03+.105*beat*rub,sy=y+side*(.07+.089*swing*rub)
      const pick=ramp(u,.04,.21)
      reach(hand,mix(xf-.04,sx-.05,pick),mix(side*.24,sy,pick),h+.18+.06*pick)
      shape(sx,sy,h+.138,[[0,.088,.062],[.046,.104,.078,gold],[.069,0,0,china]],.35)
      for(const d of [-1,1])line([f-.18,side*.313+d*.029,z+.026],[f+.22,side*.313+d*.029,z+.035],.016,wood)
      if(fine)for(let j=0;j<4;j++)dot(xf+.11*cos(j*1.7+time),y+.11*sin(j*1.7+time),h+.152,.037*rub,light)
    }else{
      const h=z+.066+.143*arc+.056*beat
      reach(hand,x-.124,y+side*.124,h)
      reach(other,x-.074,y-side*.14,h-.035)
      if(!dough){
        dot(x,y,h,.117,colors[0])
        dot(x+.047,y+.07,h+.068,.085,colors[1])
        line([x,y,h+.103],[x+.056,y-.03,h+.188],.046,green,.025)
      }
    }
    return
  }
  if(phase==='ingredients'){
    const x=chest+.55,z=sh-.59
    dish(x,0,z,.27,.119,honey,wood,china)
    for(let d of [-1,1])reach(d<0?right:left,x-.045,d*.259,z+.077)
    food(x,0,z+.143,.214)
    return
  }
  if(phase==='prep'){
    const z=mode?top+.071:top+.016
    if(mode)shape(f,0,top,[[0,.29,.438],[.054,.302,.45,wood],[.073,.29,.434,0xebba76],[.074,0,0,0xeebc79]],.39)
    if(dough||drink){
      const push=.082*beat,x=f+push
      const squash=.052*(1+swing),height=.21-squash
      shape(x,0,z,[[.01,.17,.238],[height*.44,.18+squash,.26,drink?green:0xebbc77],
        [height,.076,.16,drink?0xb0ce6d:china],[height+.012,0,0,drink?green:china]])
      reach(hand,x-.05,side*.131,z+height+.047)
      reach(other,x-.055,-side*.124,z+height+.052-.027*beat)
    }else{
      const chop=(1-swing)*.5,y=side*(.147-.24*u)
      const h=z+.073+.27*chop
      // The guide hand stays behind the blade as the cut pieces separate.
      reach(other,f-.054,y-side*.171,z+.145)
      line([f,y-side*.085,z+.084],[f,-side*.32,z+.084],.09,colors[0])
      for(let j=0;j<Math.floor(u*5);j++){
        const a=side*(.318-j*.086)
        line([f-.054,a,z+.068],[f+.065,a,z+.068],.047,colors[j%3])
      }
      reach(hand,f-.263,y+side*.098,h+.111)
      line(hand,[f-.121,y,h+.088],.043,wood)
      for(const d of [0,.054,.092])
        line([f-.126,y,h+d],[f+.178,y,h+d-.061*chop],.036,d?0x97a6b2:0xeaf3e9)
      dot(f-.15,y+side*.035,h+.085,.022,gold)
    }
    return
  }
  const cooking=phase==='cook'
  if(cooking||phase==='store'){
    const h=mode?top+.205:1.888*table
    if(mode){
      dish(f,0,top,.34,.087,iron,0xdc7137,0xffc446)
      dish(f,0,top+.094,.386,.124,0xb55b33,iron,0x5b3722)
    }
    const flip=dough||key==='omelet'||key==='egg'||key==='fish'
    const toss=flip&&cooking?Math.max(0,1-Math.abs(u-.63)*6):0
    const lift=.29*sin(toss*PI/2)
    if(flip){
      const radius=.264*(1-.72*sin(PI*toss))
      shape(f,0,h+lift,[[.002,radius,.23],[.065,radius,.238,dough?honey:china],[.076,0,0,dough?0xf0bf70:0xffdf67]])
      dot(f,0,h+lift+.067,.083,key==='fish'?0xe47e59:gold)
    }else{
      dish(f,0,h-.03,.311,.048,iron,0xda7b35,drink?0x84ab5f:0xec8733)
      food(f,0,h+.024,.269)
    }
    steam(f,0,h+.15+lift)
    const handle=[f-.29,-side*.31,h+.004]
    line([f-.15,-side*.23,h-.022],handle,.051,wood)
    reach(other,...handle)
    const x=f+.137*swing,y=side*(.06+.135*beat)
    const tip=[x,y,h+.06+lift]
    reach(hand,x-.236,y+side*.156,h+.386+lift+.059*beat)
    line([hand[0]-.055,hand[1]+side*.04,hand[2]+.105],tip,.028,wood)
    if(flip)line(tip,[x+.16,y,h+.052+lift],.047,iron,.075)
    else dot(...tip,.069,honey)
    if(phase==='store'){
      reach(hand,f-.1,side*.225,h+.112)
      dish(f,0,h+.023,.315,.11,china,rim,colors[0])
    }
    return
  }

  // Set the bowl down before lowering the hips. When clearing, gather both
  // sticks, stand, then lift the empty bowl at the same two contact points.
  const seated=!m.snack&&(phase==='sit'||phase==='clear'||phase==='eat')
  const dirty=phase==='return'||phase==='clear'
  const placing=m.snack?0:phase==='sit'?ramp(u,0,.42):phase==='clear'?1-ramp(u,.58,.96):phase==='eat'?1:0
  const tableTop=(mode?1.37:1.274)*table
  if(seated&&!mode){
    // Town homes use low backless stools, tucked under the table between meals.
    const seat=.77*table
    for(const a of [-1,1])for(const b of [-1,1])line([a*.223,b*.266,.045],[a*.205,b*.241,seat],.045,wood)
    shape(0,0,seat-.1,[[0,.272,.32],[.084,.31,.36,wood],[.11,.296,.344,honey],[.112,0,0,honey]],.38)
  }
  const plate=phase==='plate'?ramp(u,0,.94):1
  const eating=phase==='eat'
  const soup=liquid.has(key)
  const sip=drink||soup&&seed>.68
  const lift=eating?m.lift:0
  const raise=lift*(sip?1:seed<.31?.41:.14)
  const trayZ=mix(mode?top+.02:1.89*table,sh-.622,plate)+.094*sin(PI*plate)
  const x=mix(mix(mix(f,chest+.531,plate),.718,placing),jaw+.418,raise)
  const y=mix(0,sway,raise)
  const z=mix(mix(trayZ,tableTop,placing)+.074*sin(placing*PI),head-.364,raise)
  const portion=dirty?0:eating?1-Math.floor(u*m.bites+.43)/m.bites:1
  dish(x,y,z,.256,.142,china,trim,portion>0?(drink?0x81a05a:soup?0xd77b39:0xffdeb3):china)
  if(!drink)food(x,y,z+.144,.202,portion)
  if(!dirty&&portion>0)steam(x,y,z+.22)
  reach(other,x-.064,y-side*.228,z+.121)
  reach(hand,x-.062,y+side*.227,z+.114)
  const grip=phase==='sit'?ramp(u,.6,1):phase==='clear'?1-ramp(u,0,.3):eating?1:0
  const pick=lift*(sip?0:1)
  const tip=[mix(x-.033,jaw+.335,pick),mix(y+side*.071,sway+side*.021,pick),mix(z+.179,head-.14,pick)]
  if(!sip)reach(hand,tip[0]-.051,tip[1]+side*.264,tip[2]+.14+.039*beat,grip)
  if(!drink){
    const spread=.043-.032*pick
    for(const d of soup?[0]:[-1,1]){
      const a=[mix(x-.203,hand[0]-.04,grip),mix(y+side*.11+d*.026,hand[1]+side*.127+d*.037,grip),mix(z+.181,hand[2]+.069,grip)]
      const b=[mix(x+.208,tip[0]+d*spread,grip),mix(y+side*.11+d*.026,tip[1],grip),mix(z+.181,tip[2],grip)]
      line(a,b,soup?.027:.017,wood,soup?.028:.013)
      if(soup)dot(...b,.053,honey)
    }
    if(pick>.13&&m.bite<.52)dot(...tip,.056,colors[Math.floor(u*m.bites)%3])
  }
}

// A snack on the road stays in hand. At an inn the same bowl and utensils
// can be used without inventing a kitchen or moving the diner off their path.
export function snackHands(pose,key,tools){
  const {u,side,stroke,beat,variation}=pose
  const {right,left,chest,sh,jaw,head,dot,line,gesture}=tools
  const lift=ramp(u,.12,.43)*(1-ramp(u,.56,.91))
  if(['apple','bread','berry','melon','pie','turnip','tomato'].includes(key)){
    const hand=side<0?right:left,other=hand===right?left:right
    const x=mix(chest+.51,jaw+.34,lift),y=side*(.186-.14*lift),z=mix(sh-.47,head-.154,lift)
    gesture(hand,x-.074,y+side*.061,z-.087,1)
    gesture(other,chest+.414,-side*.218,sh-.56+.095*stroke,.84)
    const r=.155-.05*ramp(u,.45,.62)
    dot(x,y,z,r,ingredients[key]?.[0]||red)
    if(key==='bread'||key==='pie')line([x,y-.087,z],[x,y+.087,z],r*.82,honey)
    else line([x,y,z+r*.77],[x+.032,y+.058,z+r+.037],.027,green)
    return
  }
  mealHands({phase:'eat',snack:true,table:1,side,seed:variation/3,beat,u,key,bites:1,bite:u,lift,
    drink:['tea','teaLeaf','juice'].includes(key)},tools)
}
