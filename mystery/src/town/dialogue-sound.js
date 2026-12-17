// Casting for the original roster. These are sound presets only. A player's
// edits and the visitors' own profiles take precedence over either column.
const cast={
  p0:'m',p1:'f',p2:'f2',p3:'f',p4:'m',p5:'f',p6:'m',p7:'f',
  p8:'f',p9:'m2',p10:'f',p11:'m',p12:'f',p13:'m',p14:'m2',p15:'f',
  p16:'m2',p17:'f',p18:'m',p19:'f1',p20:'m1',p21:'f',p22:'m',p23:'f',p24:'m'
}
// Fundamental, pulse interval, pulse length and strength of the odd harmonics.
const registers={
  m:[[320,.087,.052,.31],[552,.066,.038,.24],[232,.112,.071,.19]],
  f:[[460,.073,.045,.26],[646,.062,.035,.21],[357,.103,.061,.17]],
  n:[[390,.082,.048,.27],[592,.064,.037,.22],[292,.108,.065,.18]]
}
export function talkVoice(person){
  const base=cast[person.id]||'n'
  const {age,gender}=person.profile||person
  const sound=gender==='男'?'m':gender==='女'?'f':base[0]
  const band=Number.isFinite(age)?age<18?1:age>=60?2:0:Number(base[1]||0)
  const [pitch,gap,length,edge]=registers[sound][band]
  const shift=((person.i||0)*7%13-6)/105
  return {hz:pitch*(1+shift),gap:gap*(1-shift),length,edge}
}

export const lineSeconds=n=>Math.min(1.35,n*.033)
const syllable=/[\p{L}\p{N}]/u
const pause=/[，。！？、；：,.?!…\n]/u
const tau=Math.PI*2

// Render each exchange as one short clip. Scheduling by audio sample keeps
// the syllables even on slow frames and makes the entire line cancellable.
export function talkSamples(rate,lines){
  const phrases=lines.map(([p,line])=>{
    const chars=Array.from(line)
    return {chars,voice:talkVoice(p),span:Math.max(.18,lineSeconds(chars.length))}
  })
  const samples=new Float32Array(Math.ceil(rate*(phrases.reduce((s,r)=>s+r.span+.12,0)-.12)))
  let start=0
  for(const {chars,voice,span} of phrases){
    const {hz,gap,length,edge}=voice,step=span/chars.length
    let next=0,beat=0
    for(let j=0;j<chars.length;j++){
      const ch=chars[j],at=step*j
      if(pause.test(ch)){next=Math.max(next,at+gap*.86);beat=0;continue}
      if(at+.006<next||!syllable.test(ch))continue
      const end=chars[j+1],lift=end==='?'||end==='？'?2:end==='。'?-2:0
      const note=hz*2**((ch.codePointAt(0)%5-2+lift)/14)
      const first=Math.round((start+at)*rate),count=Math.round(Math.min(length,span-at)*rate)
      const volume=beat%4===0?.075:.061
      let phase=0
      for(let i=0;i<count;i++){
        const u=i/count
        // Short attack and a rounded tail on a stepped, band-limited pulse.
        phase+=tau*note*(1.04-.12*u)/rate
        const wave=Math.sin(phase)+edge*(Math.sin(3*phase)+.46*Math.sin(5*phase))
        const envelope=Math.min(1,i/(rate*.003))*(1-u*u)**2
        samples[first+i]=Math.round(wave*12)/12*volume*envelope
      }
      next=Math.max(next+gap,at+length+.009)
      beat++
    }
    start+=span+.12
  }
  return samples
}
