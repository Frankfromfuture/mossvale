import {sunIndex} from './solar.js'
import {mod,clamp} from './world.js'
import {raining} from './life.js'

export function fadeBetween(a,b,x){
  const t=clamp((x-a)/(b-a),0,1)
  return t*t*(3-2*t)
}

// Sample in game minutes. Night and overhead sun meet at zero at both
// horizons, so a change of shadow length never flips the colour of the sky.
export function lightAt(minutes,sky,lastRain){
  const hour=mod(minutes,1440)/60
  const night=1-fadeBetween(4.9,7.5,hour)+fadeBetween(17,20.2,hour)
  const noon=fadeBetween(7.5,12.5,hour)*(1-fadeBetween(12.5,17,hour))
  const wet=raining(sky)?1:sky===3||lastRain==null?0:1-fadeBetween(0,45,minutes-lastRain)
  return {night,noon,wet,sky,dawn:hour<12,solar:sunIndex(hour)}
}
const key=p=>[p.night,p.solar,p.wet,p.sky,p.dawn&&p.night>0&&p.night<1].join(':')
const lerp=(a,b,f)=>a+(b-a)*f

// Cache two lighting passes for the same surfaces. The clock drives the
// mix, independent of frame rate. Only explicit skips and changes of sky
// use real seconds, so "wait until" also fades while the clock is paused.
export class Daylight{
  sample(s,sky,dt,playing=false){
    const {minutes,lastRain}=s,at=t=>lightAt(t,sky,lastRain)
    if(this.current&&(Math.abs(minutes-this.minutes)>4||sky!==this.sky)){
      const duration=1.65
      this.skip={from:this.current,to:at(minutes+duration*1.6*s.speed),elapsed:0,duration}
    }
    this.minutes=minutes;this.sky=sky
    let a,b,f
    if(this.skip){
      const jump=this.skip
      jump.elapsed+=dt
      a=jump.from;b=jump.to
      f=fadeBetween(0,jump.duration,jump.elapsed)
      if(f>=1)this.skip=null
    }else{
      const t=mod(minutes,1440)
      const span=t>=450&&t<1020?30:10
      // Both spans divide a day. Subtracting a wrapped remainder can
      // differ by an ulp every frame, invalidating the entire street.
      const start=Math.floor(minutes/span)*span
      a=at(start);b=at(start+span);f=(minutes-start)/span
    }
    const night=lerp(a.night,b.night,f),noon=lerp(a.noon,b.noon,f),wet=lerp(a.wet,b.wet,f)
    const solar=lerp(a.solar,b.solar,f)
    this.current={night,noon,wet,sky,solar,dawn:f<.5?a.dawn:b.dawn}
    // While playing, keep the same pair of baked directions until the
    // sun actually crosses a sample. Only the blend changes each frame.
    if(playing&&!a.night&&!b.night&&a.wet===b.wet&&a.sky===b.sky){
      const start=Math.min(5,Math.floor(solar))
      a={...a,solar:start};b={...b,solar:start+1};f=solar-start
    }
    const first=key(a),second=key(b)
    return {...this.current,a,b,dual:first!==second,key:first+'/'+second,alpha:Math.round(f*256)}
  }
}
