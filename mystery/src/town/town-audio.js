import {talkSamples} from './dialogue-sound.js'
import {Soundscape} from './soundscape.js'

export const defaults={volume:1,music:.35,nature:.75,effects:.8}

// Skip the recording's silent lead-in. Blend the opening notes into
// the last 1.5 seconds of the decaying chord, then resume after those notes.
const leadIn=1.1
export function joinTheme(buffer){
  const start=Math.round(leadIn*buffer.sampleRate)
  const overlap=Math.round(1.5*buffer.sampleRate)
  const tailStart=buffer.length-overlap
  if(start+overlap>=tailStart)throw Error('Invalid town theme length')
  const attack=Math.min(overlap-1,Math.round(.32*buffer.sampleRate))
  for(let c=0;c<buffer.numberOfChannels;c++){
    const samples=buffer.getChannelData(c)
    for(let i=0;i<overlap;i++){
      const tail=Math.cos(i/(overlap-1)*Math.PI/2)
      const head=i>=attack?1:Math.sin(i/attack*Math.PI/2)
      samples[tailStart+i]=samples[tailStart+i]*tail+samples[start+i]*head
    }
  }
  return (start+overlap)/buffer.sampleRate
}

async function themeData(){
  const inline=document.getElementById('local-theme')
  if(inline)return Uint8Array.from(atob(inline.textContent),ch=>ch.charCodeAt(0)).buffer
  const file=await fetch('./town-theme.m4a')
  if(!file.ok)throw Error('Town theme unavailable')
  return file.arrayBuffer()
}

function channel(context,output){
  const gain=context.createGain()
  gain.gain.value=0
  gain.connect(output)
  return gain
}

function fade(node,value){
  const t=node.context.currentTime,param=node.gain
  param.cancelScheduledValues(t)
  param.setValueAtTime(param.value,t)
  param.linearRampToValueAtTime(value,t+.045)
}

export class TownAudio{
  constructor(state,notify){
    this.s=state
    this.notify=notify
    for(const [k,v] of Object.entries(defaults)){
      if(!Number.isFinite(state[k])||state[k]<0||state[k]>1)state[k]=v
    }
  }
  unlock(){
    if(!this.s.sound||document.hidden)return
    if(!this.ctx){
      try{
        const a=this.ctx=new AudioContext()
        this.main=channel(a,a.destination)
        this.music=channel(a,this.main)
        this.effects=channel(a,this.main)
        this.ambience=new Soundscape(a,this.main)
        this.apply()
      }catch{this.notify('浏览器暂时打不开声音。');return}
    }
    if(this.ctx.state!=='running')this.ctx.resume().catch(()=>{})
  }
  async startTheme(){
    this.loading=true
    try{
      const a=this.ctx,buffer=await a.decodeAudioData(await themeData())
      const source=a.createBufferSource()
      source.buffer=buffer
      source.loop=true
      source.loopStart=joinTheme(buffer)
      source.loopEnd=buffer.duration
      source.connect(this.music)
      source.start(0,leadIn)
      this.theme=source
    }catch{
      this.notify('背景音乐加载失败，调节音乐音量可重试。')
    }finally{this.loading=false}
  }
  apply(){
    if(!this.ctx)return
    const s=this.s
    if(!s.sound||!s.volume||!s.effects)this.stopVoice?.()
    fade(this.main,s.sound?s.volume:0)
    fade(this.effects,s.effects)
    // Leave headroom for the existing rain, bells and game cues.
    fade(this.music,s.music*.5)
    this.ambience.volume(s.sound?s.nature:0)
    if(s.sound&&s.music&&!this.theme&&!this.loading)this.startTheme()
  }
  visibility(){
    if(!this.ctx)return
    if(document.hidden)this.ctx.suspend().catch(()=>{})
    else this.unlock()
  }
  voice(...lines){
    this.stopVoice?.()
    const a=this.ctx,s=this.s
    if(!a||!s.sound||!s.volume||!s.effects||!s.speed||document.hidden)return
    const pcm=talkSamples(a.sampleRate,lines)
    const node=a.createBufferSource(),amp=a.createGain()
    node.buffer=a.createBuffer(1,pcm.length,a.sampleRate)
    node.buffer.copyToChannel(pcm,0)
    node.connect(amp);amp.connect(this.effects)
    const stop=()=>{
      if(this.stopVoice!==stop)return
      this.stopVoice=null
      amp.gain.setTargetAtTime(0,a.currentTime,.002)
      node.stop(a.currentTime+.012)
    }
    this.stopVoice=stop
    node.onended=()=>{
      node.disconnect();amp.disconnect()
      if(this.stopVoice===stop)this.stopVoice=null
    }
    node.start()
    return stop
  }
  packSound(kind){
    const a=this.ctx
    if(!this.s.sound||!this.s.effects||!a||document.hidden)return
    const noise=kind==='cloth'||kind==='zip'
    const notes={buckle:[580,390],glass:[1230,1810],coin:[950,1450,1880]}
    const freqs=notes[kind]||[0],duration=noise?(kind==='zip'?.295:.195):.17
    for(const [i,hz] of freqs.entries()){
      const at=a.currentTime+i*.047,g=a.createGain()
      const src=a.createBufferSource(),buf=a.createBuffer(1,Math.ceil(a.sampleRate*duration),a.sampleRate),data=buf.getChannelData(0)
      let low=0
      for(let j=0;j<data.length;j++){
        const t=j/a.sampleRate,u=t/duration
        low=low*.78+(Math.random()-.5)*.44
        data[j]=noise?low*Math.sin(Math.PI*u)*(kind==='zip'?.25+.75*Math.abs(Math.sin(260*t+490*t*t)):.55):
          (Math.sin(hz*t*6.283)+.34*Math.sin(hz*14*t)+low)*Math.exp(-7*u)*Math.min(1,t*520)
      }
      src.buffer=buf;g.gain.value=noise?.25:.054
      src.connect(g);g.connect(this.effects);src.start(at)
    }
  }
  beep(hz,duration=.095){
    const a=this.ctx
    if(!this.s.sound||!this.s.effects||!a||document.hidden)return
    const at=a.currentTime,o=a.createOscillator(),g=a.createGain()
    o.type='triangle';o.frequency.value=hz;g.gain.setValueAtTime(.001,at)
    g.gain.exponentialRampToValueAtTime(.062,at+.009)
    g.gain.exponentialRampToValueAtTime(.0001,at+duration)
    o.connect(g);g.connect(this.effects);o.start(at);o.stop(at+duration+.01)
  }
}
