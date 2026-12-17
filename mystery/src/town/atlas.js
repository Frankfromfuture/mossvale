import {junctions} from './avenues.js'
import {icon} from './sprites.js'

const colors={建筑:'#2363c5',街边:'#fff4cd',交通:'#692eae',聚会:'#d03382',北坡:'#008661',集市:'#f3ad0e',餐饮:'#db3a21',游乐场:'#0c344b'}

// The guide uses the same projected streets as the game. Render a small,
// unlit copy only when the map is first opened. No second animation loop.
function miniature(a){
  const canvas=document.createElement('canvas'),w=canvas.width=816,h=canvas.height=472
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
  const line=(k,color)=>'<path d="M'+points[k]+' L'+points[k+1]+'" stroke="'+color+'" stroke-width="2"/>'
  const routes=line(0,'#cb6930')+line(2,'#146358')
  return '<g stroke="#fff4cc" stroke-width="3.6"><path d="M'+points[0]+' L'+points[1]+' M'+points[2]+' L'+points[3]+'"/></g>'+
    routes+points.map(([x,y],i)=>junctions[i].kind==='gate'?
      '<g transform="translate('+x+' '+y+')" stroke="#633e29" stroke-width="1.35"><path d="M-5 4V-2L0-6L5-2V4Z" fill="#fff4cc"/><path d="M-2 4V0A2 2 0 0 1 2 0V4" fill="#b34a30"/></g>':
      '<circle cx="'+x+'" cy="'+y+'" r="3" fill="'+colors.交通+'" stroke="#fff4cc" stroke-width="1.2"/>').join('')
}
function markers(a,stops){
  let street='',places=''
  for(const [i,{place,tags}] of stops.entries()){
    if(place.type==='junction')continue
    const [x,y]=point(a,place),group=tags.at(-1)
    const dot='<circle data-stop="'+i+'" cx="'+x+'%" cy="'+y+'%" fill="'+colors[group]+'"'
    if(group==='街边')street+=dot+' r="1.1" stroke="#4a3827" stroke-width=".55"/>'
    else places+=dot+' r="2.2" stroke="#fffaf0" stroke-width=".9"/>'
  }
  return street+places
}
export class Atlas{
  constructor(a){
    this.art=a
    this.image=miniature(a)
    this.guide=roadGuide(a)
  }
  draw(hero,stars,stops,views){
    const legend=Object.entries(colors).map(([name,color])=>'<span style="--dot:'+color+'">'+name+'</span>').join('')
    return '<div class="atlas"><div class="terrain" role="img" aria-label="青苔镇鸟瞰图，黄箭头是你的位置，橙线是滨河大道，绿线是北坡路">'+
      '<img src="'+this.image+'" draggable="false" alt="">'+
      '<svg aria-hidden="true" viewBox="0 0 408 236" stroke-linecap="round">'+markers(this.art,stops)+this.guide+'</svg>'+
      stars.map(p=>'<span class="resident-pin" title="'+p.name+'" style="'+coords(point(this.art,p))+'">'+icon('star')+'</span>').join('')+
      '<span class="you" style="'+coords(point(this.art,hero))+'">'+icon('arrow')+'</span>'+
      '<span class="pin" hidden>'+icon('pin')+'</span></div>'+
      '<div class="map-caption"><span class="destination">黄箭头是你的位置</span>'+views+'</div>'+
      '<div class="atlas-legend">'+legend+'</div></div>'
  }
  link(root,stops,initial){
    const picture=root.querySelector('.terrain'),pin=picture.querySelector('.pin')
    const rows=Array.from(root.querySelectorAll('.stops .row')),caption=root.querySelector('.destination')
    const points=stops.map(s=>point(this.art,s.place))
    const search=root.querySelector('.directory input'),list=root.querySelector('.stops')
    const select=root.querySelector('.directory select'),filters=root.querySelectorAll('[data-outing]')
    const markers=picture.querySelectorAll('[data-stop]')
    const entries=rows.map(row=>row.closest('.venue')||row)
    const labels=rows.map(row=>row.querySelector('b').textContent)
    const terms=rows.map((row,i)=>[...stops[i].tags,stops[i].outing,labels[i],row.querySelector('small')?.textContent].join(' ').toLowerCase())
    let last=-1,category=''
    // Keep the park gates and beach entrance ahead of their activities.
    const entrances=stops.flatMap(({place},i)=>place.kind==='park'||place.kind==='beach'?[i]:[])
    const focus=i=>{
      if(i===last)return
      if(last>=0)rows[last].classList.remove('target')
      last=i
      pin.hidden=i<0
      if(i<0){caption.textContent='黄箭头是你的位置';return}
      pin.style.cssText=coords(points[i])
      rows[i].classList.add('target')
      caption.textContent='前往 '+labels[i]
    }
    const update=()=>{
      const q=search.value.trim().toLowerCase()
      filters.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.outing===category)))
      entries.forEach((entry,i)=>{
        const stop=stops[i]
        const match=!category||stop.outing===category||stop.building===category||category==='建筑'&&stop.tags.includes('建筑')
        entry.hidden=!match||!terms[i].includes(q)
      })
      markers.forEach(dot=>{
        const active=category&&!entries[dot.dataset.stop].hidden
        dot.classList.toggle('dim',!!category&&!active)
        dot.classList.toggle('match',!!active)
      })
      const first=entrances.find(i=>category&&!entries[i].hidden)??entries.findIndex(entry=>!entry.hidden)
      list.querySelector('p').hidden=first>=0
      list.scrollTop=0
      focus(q||category?first:-1)
    }
    search.oninput=update
    const choose=value=>{
      if(category==='公园'||category==='沙滩')list.prepend(...entries)
      category=value
      search.value=''
      if(category==='公园'||category==='沙滩')list.prepend(...entrances.filter(i=>stops[i].outing===category).map(i=>entries[i]))
      update()
    }
    filters.forEach(button=>button.onclick=()=>{
      select.value=''
      choose(button.dataset.outing)
    })
    select.onchange=()=>choose(select.value)
    choose(initial)
    rows.forEach((row,i)=>{
      row.onpointerenter=()=>focus(i)
      row.onfocus=()=>focus(i)
    })
    const nearest=e=>{
      const box=picture.getBoundingClientRect()
      const x=e.clientX-box.left,y=e.clientY-box.top
      let best=Math.min(18,box.width*.045),id=-1
      points.forEach(([u,v],i)=>{
        if(category&&entries[i].hidden)return
        const d=Math.hypot(x-u*box.width/100,y-v*box.height/100)
        if(d<best){best=d;id=i}
      })
      return id
    }
    picture.onpointermove=e=>{
      const i=nearest(e)
      picture.style.cursor=i<0?'default':'pointer'
      if(i>=0&&i!==last&&!entries[i].hidden)rows[i].scrollIntoView({block:'nearest'})
      focus(i)
    }
    picture.onclick=e=>rows[nearest(e)]?.click()
  }
}
