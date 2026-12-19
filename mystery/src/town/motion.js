import {look} from './wardrobe.js'

const {PI,min,max,sin,cos,atan2,exp}=Math
// World-space actor size, independent of zoom and pixel density.
export const ACTOR_SCALE=.68
// Interaction and work gestures share a clock, independent of locomotion.
export const interactionMotionSpeed=2
// Only active meal motions use this rate. Keep travel to the house,
// queueing, conversation and the farm clock on their own schedules.
export const mealMotionSpeed=2
const states=new WeakMap()
const clamp=t=>min(1,max(0,t))
export const smooth=t=>t*t*(3-2*t)

// Keep visual inertia out of the route, hit positions and saved game. A turn
// from +π to −π follows the short arc even on a low refresh rate display.
export function motion(p,dt,talking,still=false,facing=p.yaw){
  const walk=Number(p.walking),chat=Number(talking||!!p.chatter)
  const play=Number(!walk&&!chat&&p.phase==='play'&&p.to===p.goal)
  let m=states.get(p)
  if(!m){
    m={step:p.step,yaw:facing,phase:0,baseStride:look(p).stride,walk,chat,play,run:0}
    states.set(p,m)
  }
  const distance=max(0,p.step-m.step)
  const speed=dt>0?distance/dt:0
  const running=smooth(clamp((speed-2.65)/3.3))
  if(p.handwork)m.yaw=p.yaw
  const turn=facing-m.yaw
  const blend=still?1:1-exp(-dt*16)
  m.yaw+=atan2(sin(turn),cos(turn))*(still?1:1-exp(-dt*19))
  m.walk+=(walk-m.walk)*blend
  m.run+=(running-m.run)*blend
  m.chat+=(chat-m.chat)*(still?1:1-exp(-dt*11))
  m.play+=(play-m.play)*blend
  // Lengthen the stride at speed. Limit cadence under fast-forward instead
  // of cycling the legs several times in a single display frame.
  const stride=(1.72+1.64*running)*m.baseStride
  m.phase=(m.phase+min(distance/stride,dt*2.35))%1
  m.step=p.step
  return m
}

// The match owns the stride clock. A sidestep on court must not advance the
// resident's walking route, or inherit a conversation or a seated pose.
export function gameMotion(match,slot,person,at,yaw){
  const baseStride=look(person).stride
  const m=match?.gaits[slot]??{yaw,baseStride,walk:0,run:0,chat:0,play:0,phase:0}
  if(!match)return m
  if(m.at){
    const dt=match.age-m.age
    if(!dt)return m
    const dx=at[0]-m.at[0],dy=at[1]-m.at[1],distance=Math.hypot(dx,dy)
    const speed=distance/dt,amount=1-exp(-dt*22)
    const unit=1/max(distance,dt*.4),fx=cos(yaw),fy=sin(yaw)
    m.along=(m.along??1)*(1-amount)+(distance?(dx*fx+dy*fy)*unit:1)*amount
    m.across=(m.across??0)*(1-amount)+(dy*fx-dx*fy)*unit*amount
    m.run+=(smooth(clamp((speed-2)/3))-m.run)*amount
    m.walk+=(clamp(speed*1.2)-m.walk)*amount
    m.phase=(m.phase+min(distance/((1.72+1.64*m.run)*baseStride),dt*2.35))%1
  }
  m.yaw=yaw;m.at=at;m.age=match.age
  match.gaits[slot]=m
  return m
}

// During stance, move the shoe backwards at ground speed. During swing,
// the heel rises before the toe, then levels out just before touchdown.
export function footfall(m,side,scale,rest){
  const phase=(m.phase+(side===1?0:.5))%1
  const contact=.57-.215*m.run
  const u=clamp((phase-contact)/(1-contact))
  const arc=sin(PI*u)**2
  const travel=u>0?2*smooth(u)-1-2*(1-contact)/contact*u*(1-u)*(1-2*u):1-2*phase/contact
  const stride=(1.72+1.64*m.run)*m.baseStride
  const reach=min(.73,stride*contact/(2*scale))
  const lift=arc*(.19+m.run*.15)*m.walk
  return {
    forward:side*rest*(1-m.walk)+travel*reach*m.walk,
    heel:lift*(1.22-.62*u),
    toe:lift*(.45+u)
  }
}
