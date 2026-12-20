export const lineSeconds=n=>Math.min(1.35,n*.033)

// Only one participant has the floor. Use game seconds, so pausing freezes
// the gesture, the speech tail and the line reveal together.
export function talkMotion(hero,person,now,random=Math.random){
  const nextPause=()=>5+random()*6
  let actor=person,from=now,until=now,idleAt=now+nextPause(),idle
  return {
    get actor(){return actor},
    get replyAt(){return actor===hero?until:0},
    speak(who,text,time){
      actor=who;from=time
      const duration=lineSeconds(Array.from(text).length)
      until=time+(who===hero?Math.min(.5,Math.max(.23,duration)):Math.max(.18,duration))
      idle=null;idleAt=until+nextPause()
    },
    stop(time){until=time},
    frame(p,time){
      if(p!==hero&&p!==person)return null
      const other=p===hero?person:hero
      const speaking=p===actor&&time>=from&&time<until
      const strength=speaking?Math.min(1,(time-from)/.09,(until-time)/.13):0
      if(time>=idleAt){
        idle={who:random()<.5?hero:person,at:time,scratch:random()<.5,side:random()<.5?-1:1}
        idleAt=time+1.5+nextPause()
      }
      const u=idle?.who===p?(time-idle.at)/1.5:1
      const amount=u>=1?0:Math.sin(Math.PI*u)**2
      const scratch=idle?.scratch?amount:0
      const glance=amount&&!scratch?idle.side*.63*amount:0
      // drawActor faces this gaze point. The simulation and foot positions stay put.
      const dx=other.x-p.x,dy=other.y-p.y,c=Math.cos(glance),s=Math.sin(glance)
      return {x:p.x+dx*c-dy*s,y:p.y+dx*s+dy*c,speaking,strength,
        time:time-from,scratch,rub:scratch*Math.sin(u*26),glance}
    }
  }
}
