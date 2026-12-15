import {bank,sand,eastPark,inPark} from './world.js'
import {raining} from './life.js'

// Continuous beds crossfade at the door and shoreline. Accent sounds are short
// envelopes on the same bus, so muting also catches the tail of a chime.
export class Soundscape{
  constructor(context,output=context.destination){
    const a=this.a=context
    const master=this.master=a.createGain()
    master.gain.value=0;master.connect(output)
    this.next=0;this.soon=0;this.thunder=0
    const noise=a.createBuffer(2,Math.round(a.sampleRate*5.4),a.sampleRate)
    for(let i=0;i<2;i++){
      const channel=noise.getChannelData(i)
      for(let j=0;j<channel.length;j++)channel[j]=Math.random()*2-1
    }
    this.noise=noise
    this.beds=[460,1750,6100,880,2450,220].map((hz,i)=>{
      const f=a.createBiquadFilter(),gain=a.createGain(),source=a.createBufferSource()
      f.type=i===2||i===4?'bandpass':'lowpass'
      f.frequency.value=hz;f.Q.value=i===4?2:.47;gain.gain.value=0
      source.loop=true;source.buffer=noise;source.playbackRate.value=.82+i*.069
      source.connect(f).connect(gain).connect(master);source.start(0,i*.73)
      return gain.gain
    })
  }
  volume(v){
    if(this.v===v)return
    this.v=v
    this.master.gain.setTargetAtTime(v,this.a.currentTime,v?.28:.024)
  }
  accent(t,hz,end,duration,peak,noise=false){
    const a=this.a,o=noise?a.createBufferSource():a.createOscillator(),g=a.createGain()
    let tone=o
    if(noise){o.buffer=this.noise;tone=a.createBiquadFilter();tone.Q.value=.66;o.connect(tone)}
    tone.frequency.setValueAtTime(hz,t);tone.frequency.exponentialRampToValueAtTime(end,t+duration*.8)
    g.gain.setValueAtTime(.00001,t)
    g.gain.exponentialRampToValueAtTime(peak,t+Math.min(.055,duration*.19))
    g.gain.exponentialRampToValueAtTime(.00001,t+duration)
    tone.connect(g).connect(this.master)
    if(noise)o.start(t,Math.random()*2);else o.start(t)
    o.stop(t+duration+.01)
  }
  update(life,sky){
    const {s,hero:{x,y},room}=life,t=this.a.currentTime
    this.volume(!s.sound||document.hidden?0:(s.nature??.75))
    if(!this.v||t<this.next)return
    this.next=t+.19
    const hour=s.minutes%1440/60,night=hour<5.5||hour>18.7
    const out=room?.house.id,wet=raining(sky),open=out?.18:1
    const shore=sand(x,y)||y>39
    const water=shore?0:Math.max(0,1-Math.max(0,bank(x,y))/6)
    const trees=inPark(x,y)||eastPark(x,y)||y< -28
    const swell=(.5+.5*Math.cos(t*.87+.48*Math.sin(t*.49)))**2
    const levels=[(trees?.055:.024)*(1+.29*Math.sin(t*.42))*open,
      wet?(out?.024:.033):0,wet?(sky===4?.022:.011)*open:0,
      shore?(.018+.076*swell)*open:0,
      (.024*water+.006*swell*Number(shore))*open,
      out==='bath'?.058:out?.021:0]
    this.beds.forEach((gain,i)=>gain.setTargetAtTime(levels[i],t,.47))
    const tone=(...args)=>this.accent(...args),r=Math.random
    if(sky===4&&t>this.thunder){
      this.thunder=t+13+r()*10;tone(t,205,72,3,.19*open,true)
    }
    if(t>this.soon){
      this.soon=t+.6+r()*1.25
      if(wet&&r()<.68){
        const f=out?810:1180
        tone(t,f+r()*360,f*.72,.085,.004)
        tone(t+.023,4100,2190,.086,.008,true)
      }else if(out==='cafe'||out==='home'&&s.cottage.shelf.includes('shell')){
        const f=[523.25,659.25,784,987.77][Math.floor(r()*4)]
        tone(t,f,f,1.86,.009);tone(t+.026,f*2.01,f*2,1.2,.003)
        this.soon+=5+r()*7
      }else if(out==='bath'||water>.39){
        const f=420+r()*500
        tone(t,f,f*1.63,.2,.004);tone(t+.14,f*.78,f*1.5,.14,.003)
      }else if(out&&['home','lodge','inn'].includes(out)){
        tone(t,1840,384,.086,.022,true);tone(t+.12,820,316,.15,.016,true)
      }else if(!out&&!wet&&sky!==3&&!shore){
        if(night){
          for(let j=0;j<4;j++)tone(t+j*.092,3150,3320,.088,.0019)
        }else{
          const f=1410+r()*800
          tone(t,f,f*1.53,.26,.005);tone(t+.23,f*1.35,f*.9,.21,.004)
          if(r()<.52)tone(t+.48,f,f*1.32,.17,.003)
        }
        this.soon+=trees?1.2:3.4
      }else if(shore){
        tone(t,233,230,1.93,.009);tone(t,349,344,1.82,.005);this.soon+=14
      }
    }
  }
}
