import {icon} from './sprites.js'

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
function buildings(a,stops){
  return stops.map(({place},i)=>{
    if(place.type!=='house')return ''
    const [x,y]=point(a,place)
    return '<circle data-stop="'+i+'" cx="'+x+'%" cy="'+y+'%" class="building-dot" r="1.8" fill="none" stroke="white" stroke-width="1.1"/>'
  }).join('')
}
export class Atlas{
  constructor(a){
    this.art=a
    this.image=miniature(a)
  }
  draw(hero,stops){
    const farm=stops.findIndex(s=>s.place.id==='farm')
    const sign='<button type="button" class="farm-pin" data-farm="'+farm+'" aria-label="前往露珠农庄" style="'+
      coords(point(this.art,stops[farm].place))+'">'+icon('farm')+'农场</button>'
    return '<div class="atlas"><div class="terrain" role="group" aria-label="青苔镇地图，白圈标出建筑，箭头标出主角的位置">'+
      '<img src="'+this.image+'" draggable="false" alt="">'+
      '<svg aria-hidden="true" viewBox="0 0 408 236" stroke-linecap="round">'+buildings(this.art,stops)+'</svg>'+
      sign+'<span class="you" title="当前位置" style="'+coords(point(this.art,hero))+'">'+icon('arrow')+'</span></div>'+
      '<div class="atlas-key"><b></b><span role="status"></span></div></div>'
  }
  link(root,stops,{category='',query=''}){
    const picture=root.querySelector('.terrain')
    const rows=Array.from(root.querySelectorAll('.stops .row')),farm=picture.querySelector('.farm-pin')
    const farmIndex=Number(farm.dataset.farm)
    const search=root.querySelector('.directory input'),list=root.querySelector('.stops')
    const filters=root.querySelectorAll('.map-filters button')
    // Only visible destinations may capture a click on the picture.
    const markers=new Map([...picture.querySelectorAll('[data-stop]')].map(el=>[Number(el.dataset.stop),el]))
    const points=[...markers.keys(),farmIndex].map(i=>[i,...point(this.art,stops[i].place)])
    const entries=rows.map(row=>row.closest('.venue')||row)
    const terms=rows.map((row,i)=>[...stops[i].tags,row.querySelector('b').textContent,row.querySelector('small')?.textContent].join(' ').toLowerCase())
    const caption=root.querySelector('.atlas-key b'),count=root.querySelector('.atlas-key span')
    let last=null
    const focus=i=>{
      if(i===last)return
      const row=rows[i]
      caption.textContent=row?row.querySelector('b').textContent+' · '+row.querySelector('em').textContent:'箭头标出你的位置'
      rows[last]?.classList.remove('target')
      markers.get(last)?.classList.remove('selected')
      last=i
      rows[i]?.classList.add('target')
      markers.get(i)?.classList.add('selected')
    }
    const update=()=>{
      const q=search.value.trim().toLowerCase()
      filters.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.category===category)))
      let total=0
      entries.forEach((entry,i)=>{
        const stop=stops[i]
        const match=!category||stop.building===category||stop.tags.includes(category)
        entry.hidden=!match||!terms[i].includes(q)
        if(!entry.hidden)total++
      })
      markers.forEach((dot,i)=>{
        dot.classList.toggle('dim',entries[i].hidden)
        dot.classList.toggle('match',!!(category||q)&&!entries[i].hidden)
      })
      const first=entries.findIndex(entry=>!entry.hidden)
      count.textContent=(category==='建筑'?'全部建筑':category||'全部')+' · '+total+' 处'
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
      points.forEach(([i,u,v])=>{
        if(entries[i].hidden)return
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
