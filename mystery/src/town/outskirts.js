import {ease,lip,mountainFoot,tide} from './watershed.js'
import {townGates,quay,bridgeHalf} from './avenues.js'
import {blendPixel} from './raster.js'

// Signed distances follow the actual bends of the stream, tide and ridge.
// Begin among the outer trees, before the lower-resolution scenery starts.
export function softnessAt(x,y){
  let f=0
  if(y< -49)f=ease((mountainFoot(x)+13-y)/32)
  if(y>35)f=Math.max(f,ease((y-tide(x)+5)/26))
  if(Math.abs(x)>56){
    f=Math.max(f,ease((14-lip(x,y))/39))
    if(Math.abs(y-quay.y)<10){
      const gate=townGates[x<0?0:1]
      // Keep the bridge in focus, then follow the road into the trees.
      const across=Math.max(0,Math.abs(y-quay.y)-bridgeHalf)
      const beyond=Math.max(0,Math.abs(x)-Math.abs(gate.outside.x))
      f*=ease((across+.52*beyond)/7)
    }
  }
  return Math.round(f*255)
}

// Two separable tent filters. Interpolate between the sharp, narrow and
// broad samples in the same world-space band regardless of camera position.
export function tent(a,b,c){
  const rb=((a&0xff00ff)+2*(b&0xff00ff)+(c&0xff00ff)+0x020002)>>>2&0xff00ff
  const g=((a&0xff00)+2*(b&0xff00)+(c&0xff00)+512)>>>2&0xff00
  return 0xff000000|rb|g
}
export class Outskirts{
  constructor(w,h){
    this.w=w
    this.words=new Uint32Array(Math.ceil(w*h/16)*4)
    this.amount=new Uint8Array(this.words.buffer,0,w*h)
    this.ranges=[]
  }
  // A wide shot may see distant scenery in opposite corners. Skip the
  // sharp streets between them in both passes, keeping full neighbour reads.
  measure(){
    const {words,ranges,amount}=this
    let n=0,mask=0
    for(let j=0;j<words.length;j+=4){
      // Inspect 16 mask bytes together. Only the word view includes padding.
      const bits=words[j]|words[j+1]|words[j+2]|words[j+3]
      if(!bits)continue
      mask|=bits
      const start=j*4
      if(!n||ranges[n-1]!==start){
        ranges[n]=start
        n+=2
      }
      ranges[n-1]=Math.min(start+16,amount.length)
    }
    ranges.length=n
    this.steps=(mask&0x80808080)?2:1
  }
  draw(pixels,depth,base){
    const {w,amount,ranges}=this
    if(!ranges.length)return
    const tmp=this.tmp??=new Uint32Array(amount.length)
    for(let step=1;step<=this.steps;step++){
      const offset=(step-1)*128,dy=step*w
      for(let j=0;j<ranges.length;j+=2)for(let i=ranges[j],end=ranges[j+1];i<end;i++){
        if(amount[i]<=offset)continue
        const x=i%w,c=pixels[i]
        tmp[i]=tent(x>=step?pixels[i-step]:c,c,x+step<w?pixels[i+step]:c)
      }
      for(let j=0;j<ranges.length;j+=2)for(let i=ranges[j],end=ranges[j+1];i<end;i++){
        const a=amount[i]-offset
        if(a<=0||depth[i]!==base[i])continue
        const up=i-dy,down=i+dy
        const c=tent(amount[up]>offset?tmp[up]:pixels[up]??tmp[i],tmp[i],
          amount[down]>offset?tmp[down]:pixels[down]??tmp[i])
        pixels[i]=blendPixel(pixels[i],c,Math.min(256,a*2))
      }
    }
  }
}
