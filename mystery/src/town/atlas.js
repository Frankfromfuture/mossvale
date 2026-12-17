import {junctions} from './avenues.js'
import {icon} from './sprites.js'

const colors={街边:'#fff4cd',交通:'#692eae',聚会:'#d03382',北坡:'#008661',集市:'#f3ad0e',游乐场:'#0c344b'}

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
    const dot='<circle data-stop="'+i+'" cx="'+x+'%" cy="'+y+'%" '
    // A restaurant or hillside shop also has a district tag. All roofs share one symbol.
    if(place.type==='house')places+=dot+'class="building-dot" r="1.8" fill="none" stroke="white" stroke-width="1.1"/>'
    else if(group==='街边')street+=dot+'fill="'+colors[group]+'" r="1.1" stroke="#4a3827" stroke-width=".55"/>'
    else places+=dot+'fill="'+colors[group]+'" r="2.2" stroke="#fffaf0" stroke-width=".9"/>'
  }
  return street+places
}
export class Atlas{
  constructor(a){
    this.art=a
    this.image=miniature(a)
    this.guide=roadGuide(a)
  }
  draw(hero,stars,stops){
    const farm=stops.findIndex(s=>s.place.id==='farm')
    const sign='<button type="button" class="farm-pin" data-farm="'+farm+'" aria-label="前往露珠农庄" style="'+
      coords(point(this.art,stops[farm].place))+'">'+icon('farm')+'农场</button>'
    return '<div class="atlas"><div class="terrain" role="group" aria-label="青苔镇鸟瞰图，白圈标出建筑，橙线是滨河大道，绿线是北坡路">'+
      '<img src="'+this.image+'" draggable="false" alt="">'+
      '<svg aria-hidden="true" viewBox="0 0 408 236" stroke-linecap="round">'+markers(this.art,stops)+this.guide+'</svg>'+
      stars.map(p=>'<span class="resident-pin" title="'+p.name+'" style="'+coords(point(this.art,p))+'">'+icon('residentStar')+'</span>').join('')+
      sign+'<span class="you" title="当前位置" style="'+coords(point(this.art,hero))+'">'+icon('arrow')+'</span>'+
      '<span class="pin" hidden>'+icon('pin')+'</span></div></div>'
  }
  link(root,stops,{category='',query=''}){
    const picture=root.querySelector('.terrain'),pin=picture.querySelector('.pin')
    const rows=Array.from(root.querySelectorAll('.stops .row')),farm=picture.querySelector('.farm-pin')
    const farmIndex=Number(farm.dataset.farm),points=stops.map(s=>point(this.art,s.place))
    const search=root.querySelector('.directory input'),list=root.querySelector('.stops')
    const filters=root.querySelectorAll('.map-filters button')
    const markers=picture.querySelectorAll('[data-stop]')
    const entries=rows.map(row=>row.closest('.venue')||row)
    const terms=rows.map((row,i)=>[...stops[i].tags,row.querySelector('b').textContent,row.querySelector('small')?.textContent].join(' ').toLowerCase())
    let last=-1
    const focus=i=>{
      if(i===last)return
      if(last>=0)rows[last].classList.remove('target')
      last=i
      pin.hidden=i<0||i===farmIndex
      if(i<0)return
      pin.style.cssText=coords(points[i])
      rows[i].classList.add('target')
    }
    const update=()=>{
      const q=search.value.trim().toLowerCase()
      filters.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.category===category)))
      entries.forEach((entry,i)=>{
        const stop=stops[i]
        const match=!category||stop.building===category||stop.tags.includes(category)
        entry.hidden=!match||!terms[i].includes(q)
      })
      markers.forEach(dot=>{
        const active=category&&!entries[dot.dataset.stop].hidden
        dot.classList.toggle('dim',!!category&&!active)
        dot.classList.toggle('match',!!active)
      })
      const first=entries.findIndex(entry=>!entry.hidden)
      list.querySelector('p').hidden=first>=0
      list.scrollTop=0
      focus(q||category?first:-1)
    }
    search.oninput=update
    filters.forEach(button=>button.onclick=()=>{
      category=button.dataset.category
      search.value=''
      update()
    })
    search.value=query
    update()
    rows.forEach((row,i)=>{
      row.onpointerenter=()=>focus(i)
      row.onfocus=()=>focus(i)
    })
    farm.onfocus=()=>focus(farmIndex)
    const nearest=e=>{
      if(farm.contains(e.target))return farmIndex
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
