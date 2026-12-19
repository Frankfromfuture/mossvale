import {taskPose,taskHands} from './hero-gestures.js'
import {residentPose} from './resident-actions.js'
import {plannedIcon} from './action-icons.js'
import {smooth,interactionMotionSpeed,mealMotionSpeed} from './motion.js'

const {sin,cos,PI,max}=Math
const gold=0xffce42,cream=0xffedc8,wood=0xb0713d,ink=0x322840
const interests={
  book:'read',coffee:'drink',tea:'drink',chess:'chess',radio:'listen',music:'listen',
  paint:'paint',camera:'camera',scope:'scope',lantern:'lamp',flag:'flag',ball:'catch',
  shop:'pick',meal:'eat',soup:'drink',pizza:'eat',cheese:'eat',grill:'eat',cake:'eat',
  flower:'flowers',seed:'gather',run:'run',bath:'bathe',fire:'warm',dance:'dance',
  fish:'watch',waves:'watch',boat:'watch',sit:'stretch',friends:'talk'
}
const props={
  drink:'cup',eat:'loaf',read:'book',pick:'basket',pay:'purse',cook:'spoon',
  prep:'produce',paint:'paint',lute:'lute',flowers:'flowers',lamp:'lamp',
  flag:'flag',fold:'linen',stack:'stack',sort:'letter',scope:'scope',store:'basket'
}
const games={'tie-break':'racket',frescobol:'racket',cricket:'bat','mini-ramp':'skate',
  'snowball-fight':'throw',balote:'throw','stari-most':'dive',laundry:'fold'}
const rest={read:'read',paint:'paint',picnic:'eat',tea:'drink',coffee:'drink',home:'drink',bath:'bathe',boat:'watch',sit:'relax',skip:'skip',fish:'fish'}
function activity(p,talking){
  if(talking||p.chatter)return 'talk'
  if(p.walking||p.path?.length||p.flight||p.lantern)return
  if(p.rest)return rest[p.rest.act]
  if(p.activity==='barista')return 'pour'
  if(p.activity==='espresso')return p.book.done.espresso?'drink':'watch'
  const event=p.performing||p.to?.event&&p.to.kind
  if(event)return ({band:'lute',teaTable:'drink',chess:'chess',sketch:'paint',bonfire:'warm',dance:'dance'})[event]
  if(!p.activity||p.phase==='home'||!p.to?.type&&!p.stroll&&!p.to?.kind)return
  if(p.stage==='rest'||p.stage==='empty')return 'stretch'
  if(p.stage&&p.stage!=='serve')return p.stage
  if(['early','lunch','dinner'].includes(p.activity)){
    if(!p.mealProp&&p.book?.done?.[p.activity]&&p.type!=='visitor')return 'stretch'
    return p.mealProp==='cup'||p.to?.id==='fish'?'drink':'eat'
  }
  if(p.to?.type==='game')return games[p.to.id]||'catch'
  if(p.stroll)return p.phase==='fair'?'lamp':'watch'
  if(p.activity==='meet'&&!p.social)return 'watch'
  if(p.activity==='work')return 'work'
  const icon=plannedIcon(p,p.activity,p.to,p.task)
  if(p.to?.id==='bluehour')return 'listen'
  return interests[icon]||(p.social?'talk':'watch')
}

// All joints use the simulation's animation clock. Partners alternate on
// one beat, while independent gestures keep each resident's own cadence.
export function activityPose(p,time,talking,peer,pair){
  if(p.handwork)return taskPose(p.handwork)
  let kind=peer?'talk':activity(p,talking)
  if(!kind)return null
  // Scripted handwork already has a normalized progress value. For ambient
  // actions scale elapsed time before applying the individual's own tempo.
  const dining=kind==='eat'||kind==='drink'&&p.mealProp
  time*=dining?mealMotionSpeed:interactionMotionSpeed
  let tempo=1
  if(!talking&&!peer&&(p.type==='person'||p.type==='visitor')){
    const pose=residentPose(p,kind,time,pair)
    if(pose?.tempo){kind=pose.kind;tempo=pose.tempo}
    else if(pose)return pose
  }
  // A smooth pause and a new emphasis every few beats. Idle workers do
  // not allocate tasks or roll random choices on the render loop.
  const i=p.i||0,clock=time*tempo*(.94+(i%5)*.036)+i*1.73
  const t=clock+.18*sin(1.35*clock)+.1*sin(2.19*clock)
  const phrase=t*.38,emphasis=sin(PI*phrase)**2
  const accent=emphasis*sin(Math.floor(phrase)*2.4+i)
  const first=p.x<(p.to?.x??0)
  const beat=sin(4.3*t),wave=.5+.5*beat,slow=.5-.5*cos(t*2.05)
  const lift=smooth(Math.max(0,(slow-.17)/.83))
  const a={kind,item:props[kind],t,beat,wave,slow,lift,accent,dip:0,lean:0,nod:0,sway:0,roll:accent*.046,twist:accent*.073}
  switch(kind){
    case 'talk':
      a.speak=!peer&&(talking||((time%3.6<1.8)===first))
      a.nod=a.speak?.028*beat:.098*max(0,sin(5.1*t))**2
      a.lean=a.speak?.055*wave:.062+.042*emphasis
      a.mouth=a.speak&&sin(14*t)>0
      break
    case 'skip':case 'fish':case 'relax':
      a.nod=.027+.056*lift;a.lean=.06+.11*lift
      a.twist+=kind==='skip'?.16*sin(2.05*t):.027*beat
      break
    case 'eat':case 'drink':
      a.nod=lift*(kind==='eat'?.055:-.045)+.024*max(0,sin(11*t))
      a.mouth=kind==='eat'&&lift>.7&&sin(11*t)>0
      a.lean=.06*(1-lift)
      break
    case 'chess':
      a.turn=max(0,sin(time*1.94+(first?0:PI)))**2
      a.lean=.08+.26*a.turn;a.nod=.057
      break
    case 'dance':
      a.dance=sin(t*5);a.dip=.17*wave;a.sway=.16*a.dance
      break
    case 'skate':
      a.dance=sin(t*3.5);a.dip=.14*wave;a.sway=.1*a.dance
      a.deck=.19+.051*accent;a.bank=.108*a.dance
      a.lean=.045+.16*wave;a.twist=.107*a.dance
      break
    case 'lute':case 'listen':
      a.sway=.115*sin(t*3.3);a.nod=.068*wave
      break
    case 'hammer':case 'repair':case 'knead':case 'prep':case 'sift':
      a.lean=.08+.15*wave;a.dip=.105*wave
      break
    case 'store':case 'pick':case 'stack':case 'gather':
      a.lean=.31*lift;a.dip=.28*lift
      break
    case 'bat':case 'racket':case 'throw':case 'catch':case 'run':case 'dive':
      a.lean=.13*wave;a.dip=.22*slow;a.sway=.115*beat
      break
    case 'read':case 'sew':case 'sort':case 'write':
      a.nod=.068+.035*beat;a.lean=.06*slow
      break
    default:a.lean=.066*wave;a.sway=.049*cos(2*t)
  }
  return a
}

export function activityHands(a,body){
  if(a.kind==='manual')return taskHands(a,body)
  const {right:r,left:l,chest,sh,reach,dot,line}=body
  const {kind,t,beat:b,wave:w,slow:u,lift:v,accent:g}=a
  const put=(hand,f,s,h)=>{hand[0]=chest+f;hand[1]=s;hand[2]=sh+h}
  const rod=(p,x,y,z,radius,col)=>line(p,[p[0]+x,p[1]+y,p[2]+z],radius,col)
  switch(kind){
    case 'talk':
      if(a.speak){
        put(l,.46+.18*w,reach+.11+.17*b-.21*g,-.17+.38*w-.23*g)
        put(r,.36+.17*u,-reach-.1+.23*g,-.56+.29*u+.48*max(0,g))
      }else{
        put(r,.25+.12*u,-.23+.09*g,-.53+.61*v)
        put(l,.18+.21*max(0,g),.39,-.74+.32*max(0,g))
      }
      break
    case 'relax':
      put(r,.4,-.27,-.63+.61*max(0,g));put(l,.36,.28,-.58+.51*max(0,-g))
      break
    case 'fish':
      put(r,.52,-.29,-.61+.21*v);put(l,.42,.04,-.55+.15*v+.06*b)
      break
    case 'skip':{
      const phase=t*2.05/(2*PI)%1,flight=max(0,(phase-.45)/.55)
      put(r,.17+.59*v,-.52+.49*v,-.49+.29*u)
      put(l,.25,.42,-.62+.16*v)
      if(phase<=.45)dot(...r,.082,ink)
      if(flight>0)dot(.76+2.2*flight,-.03,Math.max(.07,(sh-.23)*(1-flight)**3+.14*Math.abs(sin(flight*PI*3))),.067,ink)
      break
    }
    case 'eat':
      put(r,.59-.19*v,-.26,-.52+.66*v)
      put(l,.56-.16*v,.28,-.39+.67*v)
      break
    case 'drink':
      put(r,.57-.16*v,-.13,-.48+.61*v)
      put(l,.51-.18*v,.16,-.58+.62*v)
      break
    case 'pick':case 'store':case 'gather':{
      put(r,.25,-reach-.13,-.73+.24*v)
      put(l,.29+.47*v,.07+.23*v,-.28-.32*v)
      const [x,y,z]=l
      dot(x,y,z,.147,kind==='gather'?0xe94a33:0xf1a23a)
      dot(x,y,z+.145,.069,0x659238)
      break
    }
    case 'pay':
      put(r,.4,-.16,-.41+.06*b)
      put(l,.42+.46*w,-.04+.29*w,-.37+.25*w)
      dot(l[0]+.08,l[1],l[2]+.066,.108,gold)
      break
    case 'read':case 'write':case 'sew':
      put(l,.57,.24,-.29+.04*b)
      put(r,.55,-.21+.3*v,-.33+.22*v)
      if(kind!=='read'){
        rod(l,0,-.46,0,.081,kind==='sew'?0x69a9bd:cream)
        rod(r,.05,0,.31,.039,kind==='sew'?cream:wood)
      }
      break
    case 'chess':
      put(l,.31,.27,-.55)
      put(r,.32+.58*a.turn,-.26+.21*a.turn,-.13-.51*a.turn)
      dot(r[0]+.024,r[1],r[2]-.102,.105,cream)
      break
    case 'warm':case 'bathe':case 'stretch':case 'dive':
      for(const side of [-1,1]){
        const high=kind==='stretch'||kind==='dive'
        put(side<0?r:l,high?.19:.59+.12*b,side*(.32+.27*u),high?-.53+1.38*v:-.44+.31*u)
      }
      break
    case 'knead':case 'sift':case 'fold':case 'stack':
      for(const side of [-1,1])put(side<0?r:l,.41+.26*w,side*(.25+.08*b)+.135*g,-.28-.36*w+.065*g)
      if(kind==='knead'||kind==='sift')rod(r,0,l[1]-r[1],0,.149,kind==='sift'?0xdfa753:cream)
      break
    case 'hammer':case 'repair':
      put(r,.49+.093*g,-.26,.23-.64*w+.083*g);put(l,.59,.24,-.54)
      rod(r,.08+.26*w,0,.38-.55*w,.05,wood)
      line([r[0]+.08+.26*w,-.43,r[2]+.38-.55*w],[r[0]+.08+.26*w,-.09,r[2]+.38-.55*w],.101,ink)
      break
    case 'camera':case 'polish':case 'scope':
      put(r,.46,-.17,-.51+.82*v);put(l,.53,.21,-.46+.71*v)
      if(kind!=='scope'){
        rod(r,0,.36,0,.132,kind==='camera'?ink:gold)
        dot(r[0]+.133,r[1]+.18,r[2],.11,0x83d3ec)
      }
      break
    case 'pour':
      put(l,.54,.23,-.52);put(r,.53,-.18,-.23+.44*v)
      rod(l,0,0,.17,.146,cream);rod(r,.02,.14,.06,.166,wood)
      if(v>.18)line([r[0],.003,r[2]],[l[0],l[1],l[2]+.13],.031,0x764026)
      break
    case 'listen':case 'skate':case 'dance':case 'run':
      for(const side of [-1,1]){
        const high=kind==='dance',wide=kind==='skate'
        put(side<0?r:l,wide?.16:.38+side*.18*b,side*(wide?1.09:reach+.18),
          (high||wide ? .04 : -.41)+side*(high?.52:.27)*b)
      }
      break
    case 'watch':case 'lamp':case 'flag':
      put(r,.37,-.33,-.71+.96*v)
      break
    case 'catch':case 'throw':case 'racket':case 'bat':{
      const paddle=kind==='racket'||kind==='bat'
      put(r,.43+.24*w,-.39-.13*b,-.46+.49*w)
      put(l,.32,.46,-.27+.17*b)
      if(paddle)rod(r,.47,-.13,.43,.102,wood)
      if(kind==='racket')dot(r[0]+.47,r[1]-.13,r[2]+.43,.21,cream)
      if(a.volley){
        const {serve,distance,u}=a.volley
        if(serve){
          const reach=paddle?1.21:.85,arc=4*u*(1-u)
          const height=(paddle?2.54:2.1)+arc*Math.min(2.68,distance*.17)
          dot(reach+(distance-2*reach)*u,(paddle?.68:.43)*(2*u-1),height/(body.height||1),
            paddle?.113:.154,kind==='throw'?cream:0xf58937)
        }
        break
      }
      const flight=(t%1.44)/1.44,arc=4*flight*(1-flight)
      dot(r[0]+(paddle?.57:0)+.26*arc,r[1],r[2]+(paddle?.57:.19)+arc*1.06,
        paddle?.113:.192,kind==='throw'?cream:0xf58937)
      break
    }
    case 'sort':case 'flowers':
      put(l,.51,.28,-.46);put(r,.59,-.26+.23*u,-.45+.32*w)
      break
  }
}
