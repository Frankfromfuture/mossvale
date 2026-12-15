import {bank,sand,eastPark,inPark} from './world.js'
import {fadeBetween} from './daylight.js'
import {raining,shelter} from './life.js'

// Continuous beds crossfade at the door and shoreline. Accent sounds are short
// envelopes on the same bus, so muting also catches the tail of a chime.
export class Soundscape{
  constructor(context,output=context.destination){
    const a=this.a=context
    const master=this.master=a.createGain()
    master.gain.value=0;master.connect(output)
    this.next=0;this.soon=0;this.thunder=0
    this.voices=[]
    this.played=new WeakSet()
    this.nextWing=0;this.nextSong=a.currentTime+1+Math.random()*2.6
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
  accent(t,hz,end,duration,peak,noise=false,output=this.master,bend=0){
    const a=this.a,o=noise?a.createBufferSource():a.createOscillator(),g=a.createGain()
    let tone=o
    if(noise){o.buffer=this.noise;tone=a.createBiquadFilter();tone.Q.value=.66;o.connect(tone)}
    if(noise&&bend){tone.type='bandpass';tone.Q.value=.86}
    tone.frequency.setValueAtTime(hz,t)
    if(bend)tone.frequency.exponentialRampToValueAtTime(bend,t+duration*.36)
    tone.frequency.exponentialRampToValueAtTime(end,t+duration*.8)
    g.gain.setValueAtTime(.00001,t)
    g.gain.exponentialRampToValueAtTime(peak,t+Math.min(.055,duration*.19))
    g.gain.exponentialRampToValueAtTime(.00001,t+duration)
    tone.connect(g).connect(output)
    if(noise)o.start(t,Math.random()*2);else o.start(t)
    o.stop(t+duration+.01)
  }
  // Each short phrase follows its own bird. A flight gets one cluster of
  // wingbeats even if the camera tracks it across the whole town.
  birdSound(t,source,wing,level){
    const {bird,pan,depth}=source,a=this.a,r=Math.random
    const gain=a.createGain(),stereo=a.createStereoPanner()
    stereo.pan.value=pan*.83
    gain.gain.value=level*(.68+.32*depth)*(1-.3*Math.abs(pan))
    gain.connect(stereo).connect(this.master)
    const voice={bird,gain,stereo,end:t}
    this.voices.push(voice)
    if(wing){
      const pace=.17+r()*.045,count=3+Math.floor(r()*3)
      for(let j=0;j<count;j++){
        const at=t+j*pace,peak=.043*(.65+.35*Math.sin(Math.PI*(j+.5)/count))
        const f=620+r()*220
        this.accent(at,f,f*.74,.139,peak,true,gain,f*2.65)
        this.accent(at+.08,f*2.9,f*1.5,.09,peak*.29,true,gain,f*4.8)
        voice.end=at+.2
      }
      return
    }
    // Vary the contour as well as the pitch: quick paired calls, a clear
    // rising whistle, and a three-note reply from the lighter birds.
    const calls=[
      [[0,1,1.5,.94,.155],[.19,1.14,1.48,.85,.17]],
      [[0,.81,1.29,1.55,.24],[.31,1.36,1.5,.9,.22]],
      [[0,1.12,1.48,1.2,.12],[.15,1,1.36,.92,.11],[.32,.93,1.25,.72,.2]]
    ]
    const f=[1820,1390,2110][bird.kind]*(.9+r()*.22),pace=.88+r()*.26
    const phrase=calls[bird.kind],count=phrase.length-(r()<.23?1:0)
    for(let j=0;j<count;j++){
      const [delay,start,peak,end,len]=phrase[j],at=t+delay*pace
      const volume=(.007+r()*.004)*(bird.flight?.84:1)
      this.accent(at,f*start,f*end,len*pace,volume,false,gain,f*peak)
      this.accent(at,f*start*2,f*end*2,len*pace,volume*.09,false,gain,f*peak*2)
      voice.end=at+len*pace+.03
    }
  }
  birds(t,visible,level){
    for(let i=this.voices.length-1;i>=0;i--){
      const v=this.voices[i],source=level&&visible?.find(q=>q.bird===v.bird)
      if(t>=v.end){
        v.stereo.disconnect()
        this.voices.splice(i,1)
      }else if(!source){
        v.gain.gain.setTargetAtTime(0,t,.026)
      }else v.stereo.pan.setTargetAtTime(source.pan*.83,t,.065)
    }
    if(!level||!visible?.length)return
    const r=Math.random
    if(t>=this.nextWing){
      const source=visible.find(({bird:b,pan})=>b.flight&&Math.abs(pan)<.83&&
        b.flight.t<.56&&!this.played.has(b.flight))
      if(source){
        this.played.add(source.bird.flight)
        this.nextWing=t+2.7+r()*3.6
        this.birdSound(t,source,true,level)
      }
    }
    if(t>=this.nextSong){
      this.nextSong=t+3.2+r()*6.4
      this.birdSound(t,visible[Math.floor(r()*visible.length)],false,level)
    }
  }
  update(life,sky,visible){
    const {s,hero:{x,y},room}=life,t=this.a.currentTime
    this.volume(!s.sound||document.hidden?0:(s.nature??.75))
    const hour=s.minutes%1440/60,night=hour<5.5||hour>18.7
    const openAir=this.v&&s.volume!==0&&!room&&!shelter(sky)&&!document.hidden
    const birds=openAir?fadeBetween(5,6.1,hour)*(1-fadeBetween(18,19.4,hour)):0
    this.birds(t,visible,birds)
    if(!this.v||t<this.next)return
    this.next=t+.19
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
      }else if(!out&&!wet&&sky!==3&&!shore&&night){
        for(let j=0;j<4;j++)tone(t+j*.092,3150,3320,.088,.0019)
        this.soon+=trees?1.2:3.4
      }else if(shore){
        tone(t,233,230,1.93,.009);tone(t,349,344,1.82,.005);this.soon+=14
      }
    }
  }
}
