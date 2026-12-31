const el=id=>document.getElementById(id)
const sheets=el('sheets'),tools=el('tools'),jump=el('page-number')
const pdfUrl=sheets.dataset.pdf
el('cite').hidden=false
el('cite').onclick=async()=>{
  const citation=el('citation')
  try{
    await navigator.clipboard.writeText(citation.textContent)
    el('copy-result').textContent='인용 정보를 복사했습니다.'
  }catch{
    citation.hidden=false
    el('copy-result').textContent='아래 인용 정보를 선택해 복사해 주세요.'
  }
}

function fallback(place){
  const link=document.createElement('a')
  link.className='inline'
  link.href=pdfUrl
  link.textContent='PDF 직접 열기'
  place.replaceChildren('화면에 표시할 수 없습니다. ',link)
}

async function openPaper(){
  const pdfjs=await import('./pdfjs/pdf.min.js')
  pdfjs.GlobalWorkerOptions.workerSrc=new URL('./pdfjs/pdf.worker.min.js',import.meta.url).href
  const pdf=await pdfjs.getDocument({url:pdfUrl,isEvalSupported:false,useWasm:false}).promise
  const first=await pdf.getPage(1)
  const initial=first.getViewport({scale:1})
  const total=pdf.numPages
  const pages=Array.from({length:total},(_,i)=>{
    const box=document.createElement('div')
    box.className='sheet'
    box.setAttribute('role','group')
    box.setAttribute('aria-label',(i+1)+'쪽')
    box.style.aspectRatio=initial.width+'/'+initial.height
    sheets.append(box)
    return box
  })
  el('page-total').textContent=total
  el('loading').hidden=true
  tools.hidden=false
  let zoom=100,current=1,lastWidth=0
  const active=new Map()
  function discard(box){
    const state=active.get(box)
    if(!state)return
    active.delete(box)
    state.task?.cancel()
    state.text?.cancel()
    box.replaceChildren()
    state.page?.cleanup()
  }
  async function paint(box){
    if(active.has(box))return
    const state={}
    active.set(box,state)
    try{
      const page=await pdf.getPage(pages.indexOf(box)+1)
      if(active.get(box)!==state)return
      state.page=page
      const unit=page.getViewport({scale:1})
      box.style.aspectRatio=unit.width+'/'+unit.height
      const view=page.getViewport({scale:box.clientWidth/unit.width})
      // Bound the canvas size on high-density and mobile displays.
      const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(5200000/(view.width*view.height)))
      const canvas=document.createElement('canvas')
      canvas.width=Math.ceil(view.width*ratio)
      canvas.height=Math.ceil(view.height*ratio)
      canvas.setAttribute('aria-hidden','true')
      box.replaceChildren(canvas)
      state.task=page.render({canvas,viewport:view,transform:[ratio,0,0,ratio,0,0]})
      await state.task.promise
      if(active.get(box)!==state)return
      canvas.dataset.ready='true'
      const layer=document.createElement('div')
      layer.className='textLayer'
      layer.style.setProperty('--total-scale-factor',view.scale*view.userUnit)
      box.append(layer)
      state.text=new pdfjs.TextLayer({textContentSource:page.streamTextContent(),container:layer,viewport:view})
      await state.text.render()
    }catch{
      if(active.get(box)===state&&!box.querySelector('[data-ready]')){
        fallback(box)
        const retry=document.createElement('button')
        retry.type='button'
        retry.className='inline'
        retry.textContent='다시 시도'
        retry.onclick=()=>{discard(box);paint(box)}
        box.append(' · ',retry)
      }
    }
  }
  const observer=new IntersectionObserver(entries=>{
    for(const item of entries){
      if(item.isIntersecting)paint(item.target)
      else discard(item.target)
    }
  },{rootMargin:'500px 0px'})
  function position(){
    const line=tools.offsetHeight+Math.min(innerHeight*.34,300)
    const i=pages.findIndex(box=>box.getBoundingClientRect().bottom>line)
    current=i<0?total:i+1
    if(document.activeElement!==jump)jump.value=current
    el('previous').disabled=current===1
    el('next').disabled=current===total
  }
  function go(n){
    if(!Number.isInteger(n)||n<1||n>total)n=current
    jump.value=n
    jump.blur()
    window.scrollBy(0,pages[n-1].getBoundingClientRect().top-tools.offsetHeight-14)
    position()
  }
  function resize(percent){
    const anchor=pages[current-1]
    const rect=anchor.getBoundingClientRect()
    const visible=rect.top<=tools.offsetHeight+20
    const offset=(tools.offsetHeight-rect.top)/rect.height
    const width=sheets.clientWidth
    lastWidth=width
    zoom=Math.max(80,Math.min(240,percent))
    const paperWidth=Math.round(Math.min(width-(width<600?16:48),820)*zoom/100)
    sheets.style.setProperty('--paper-width',paperWidth+'px')
    sheets.scrollLeft=0
    el('zoom').textContent=zoom+'%'
    el('minus').disabled=zoom<=80
    el('plus').disabled=zoom>=240
    if(visible){
      const next=anchor.getBoundingClientRect()
      window.scrollBy(0,next.top-tools.offsetHeight+offset*next.height)
    }
    for(const box of [...active.keys()]){
      discard(box)
      paint(box)
    }
    position()
  }
  el('jump').onsubmit=event=>{event.preventDefault();go(Number(jump.value))}
  el('previous').onclick=()=>go(current-1)
  el('next').onclick=()=>go(current+1)
  el('minus').onclick=()=>resize(zoom-20)
  el('plus').onclick=()=>resize(zoom+20)
  el('zoom').onclick=()=>resize(100)
  resize(100)
  pages.forEach(box=>observer.observe(box))
  window.addEventListener('scroll',position,{passive:true})
  let timer
  window.addEventListener('resize',()=>{
    clearTimeout(timer)
    timer=setTimeout(()=>{if(sheets.clientWidth!==lastWidth)resize(zoom)},120)
  })
}

openPaper().catch(()=>{
  tools.hidden=true
  sheets.hidden=true
  el('loading').hidden=false
  fallback(el('loading'))
})
