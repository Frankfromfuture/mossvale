import {junctions} from './avenues.js'
import {icon} from './sprites.js'

// The guide uses the same projected streets as the game. Render a small,
// unlit copy only when the map is first opened. No second animation loop.
function miniature(a){
  const canvas=document.createElement('canvas'),w=canvas.width=408,h=canvas.height=236
  const ctx=canvas.getContext('2d'),frame=ctx.createImageData(w,h),p=frame.data
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
    const u=Math.floor((x+.5)*a.w/w),v=Math.floor((y+.5)*a.h/h)
    const j=u+v*a.w,land=a.z[j]>-90
    const c=land?a.color[j]:a.horizon(u-a.ox,v-a.oy)
    const f=land?1-(a.sun[j]>>6&3)*.105:1
    p[i]=(c>>16)*f;p[i+1]=(c>>8&255)*f;p[i+2]=(c&255)*f;p[i+3]=255
  }
  ctx.putImageData(frame,0,0)
  return canvas.toDataURL()
}
const point=(a,b)=>{
  const [x,y]=a.at(b.x,b.y,b.type==='house'?b.h:0)
  return [100*x/a.w,100*y/a.h]
}
const coords=([x,y])=>'left:'+x+'%;top:'+y+'%'
function roadGuide(a){
  const points=junctions.map(p=>{
    const [x,y]=point(a,p)
    return [x*4.08,y*2.36]
  })
  const line=(k,color)=>'<path d="M'+points[k]+' L'+points[k+1]+'" stroke="'+color+'" stroke-width="3.1"/>'
  const routes=line(0,'#cb6930')+line(2,'#146358')
  return '<svg aria-hidden="true" viewBox="0 0 408 236" style="position:absolute;inset:0;width:100%;pointer-events:none" stroke-linecap="round">'+
    '<g stroke="#fff4cc" stroke-width="5.8"><path d="M'+points[0]+' L'+points[1]+' M'+points[2]+' L'+points[3]+'"/></g>'+
    routes+points.map(([x,y],i)=>junctions[i].kind==='gate'?
      '<g transform="translate('+x+' '+y+')" stroke="#633e29" stroke-width="1.35"><path d="M-5 4V-2L0-6L5-2V4Z" fill="#fff4cc"/><path d="M-2 4V0A2 2 0 0 1 2 0V4" fill="#b34a30"/></g>':
      '<circle cx="'+x+'" cy="'+y+'" r="3.7" fill="#fff4cc" stroke="#633e29" stroke-width="1.65"/>').join('')+'</svg>'
}
export class Atlas{
  constructor(a){
    this.art=a
    this.image=miniature(a)
    this.guide=roadGuide(a)
  }
  draw(hero,stars=[],traffic=false){
    return '<div class="atlas"><div class="terrain" role="img" aria-label="青苔镇鸟瞰图，黄箭头是你的位置">'+
      '<img src="'+this.image+'" draggable="false" alt="">'+(traffic?this.guide:'')+'<span class="you" style="'+coords(point(this.art,hero))+'">'+icon('arrow')+'</span>'+
      stars.map(p=>'<span class="resident-pin" title="'+p.name+'" style="'+coords(point(this.art,p))+'">'+icon('star')+'</span>').join('')+
      '<span class="pin" hidden>'+icon('pin')+'</span></div><div class="destination"></div></div>'
  }
  link(root,places){
    const picture=root.querySelector('.terrain'),pin=picture.querySelector('.pin')
    const rows=Array.from(root.querySelectorAll('.stops .row')),caption=root.querySelector('.destination')
    const points=places.map(p=>point(this.art,p))
    let last=-1
    const focus=i=>{
      if(i===last)return
      if(last>=0)rows[last].classList.remove('target')
      last=i
      pin.hidden=i<0
      if(i<0){caption.textContent='黄箭头是你的位置';return}
      pin.style.cssText=coords(points[i])
      rows[i].classList.add('target')
      caption.textContent='前往 '+places[i].name
    }
    rows.forEach((row,i)=>{
      row.onpointerenter=()=>focus(i)
      row.onfocus=()=>focus(i)
    })
    const nearest=e=>{
      const box=picture.getBoundingClientRect()
      const x=e.clientX-box.left,y=e.clientY-box.top
      let best=Math.min(35,box.width*.1),id=-1
      points.forEach(([u,v],i)=>{
        const d=Math.hypot(x-u*box.width/100,y-v*box.height/100)
        if(d<best){best=d;id=i}
      })
      return id
    }
    picture.onpointermove=e=>{
      const i=nearest(e)
      picture.style.cursor=i<0?'default':'pointer'
      focus(i)
    }
    picture.onclick=e=>rows[nearest(e)]?.click()
    focus(0)
  }
}
