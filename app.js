'use strict'
document.documentElement.classList.remove('no-js')
const $ = selector=>document.querySelector(selector)
const all = selector=>[...document.querySelectorAll(selector)]
const nav = $('#navigation')
const burger = $('#open-nav')
function menu(open) {
  nav.classList.toggle('visible',open)
  burger.setAttribute('aria-expanded',String(open))
  burger.setAttribute('aria-label',open?'메뉴 닫기':'메뉴 열기')
}
burger.addEventListener('click',()=>{
  const open = !nav.classList.contains('visible')
  menu(open)
  if(open) nav.querySelector('a').focus()
})
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && nav.classList.contains('visible')) {
    menu(false)
    burger.focus()
  }
})
document.addEventListener('click',event=>{
  if(!burger.contains(event.target)) menu(false)
})
document.addEventListener('focusin',event=>{
  if(!event.target.closest('header')) menu(false)
})
matchMedia('(min-width: 1001px)').addEventListener('change',()=>menu(false))

// All search and checklist state stays in the current document.
const normalize = value=>value.normalize('NFC').toLowerCase().replace(/\s+/g,'')
const dialog = $('#search')
const search = $('#search input')
const results = $('.results')
function searchSite() {
  const query = normalize(search.value)
  const items = query ? window.siteIndex.filter(item=>normalize(item.tag+item.title+item.keywords).includes(query)) :
    window.siteIndex.filter(item=>['submit.html','journal.html','members.html','conferences.html','about.html#contact'].includes(item.url))
  $('.search-count').textContent = query ? (items.length?'검색 결과 '+items.length+'건':'검색 결과가 없습니다. 다른 검색어를 입력해 주세요.') : '바로가기'
  results.replaceChildren()
  for(const item of items) {
    const a = document.createElement('a')
    const type = document.createElement('span')
    const external = item.url.startsWith('https://')
    type.textContent = item.tag
    a.href = item.url
    a.append(type,document.createTextNode(item.title))
    if(external) {
      a.target='_blank'
      a.rel='noopener noreferrer'
      const hint = document.createElement('span')
      hint.className='sr'
      hint.textContent=' (새 창)'
      a.append(' ↗',hint)
    }
    a.addEventListener('click',()=>dialog.close())
    results.append(a)
  }
}
$('#open-search').addEventListener('click',()=>{
  menu(false)
  search.value=''
  searchSite()
  dialog.showModal()
  search.focus()
})
$('#search button').addEventListener('click',()=>dialog.close())
dialog.addEventListener('click',event=>{
  if(event.target!==dialog) return
  const b=dialog.getBoundingClientRect()
  if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom) dialog.close()
})
// Escape should close the dialog even when a search field contains text.
dialog.addEventListener('keydown',event=>{
  if(event.key==='Escape' && !event.isComposing){
    event.preventDefault()
    dialog.close()
  }
})
search.addEventListener('input',searchSite)

const articleInput = $('#article-search')
const categories = all('[data-category]')
const tabs = all('[data-filter]')
function filterContent(){
  if(!tabs.length) return
  const category=tabs.find(t=>t.getAttribute('aria-pressed')==='true').dataset.filter
  const query=normalize(articleInput?.value || '')
  let count=0
  for(const group of categories){
    group.hidden=category!=='전체' && category!==group.dataset.category
    if(!articleInput || group.hidden) continue
    const papers=[...group.querySelectorAll('.paper')]
    for(const paper of papers){
      paper.hidden=!normalize(paper.firstElementChild.textContent).includes(query)
      if(!paper.hidden) count++
    }
    group.hidden=papers.every(paper=>paper.hidden)
  }
  if(articleInput){
    $('#no-article').hidden=count!==0
    $('#article-count').textContent='검색 결과 '+count+'건'
  }
}
tabs.forEach(tab=>tab.addEventListener('click',()=>{
  tabs.forEach(btn=>btn.setAttribute('aria-pressed',String(btn===tab)))
  filterContent()
}))
articleInput?.addEventListener('input',filterContent)
const checks=all('.checks input')
function progress(){
  if(checks.length) $('.check-bar output').textContent=checks.filter(c=>c.checked).length+' / '+checks.length+' 확인'
}
checks.forEach(input=>input.addEventListener('change',progress))
window.addEventListener('pageshow',()=>{progress();filterContent()})

// Every thumbnail also links directly to a locally hosted full-size photo.
const gallery=$('#gallery')
if(gallery){
  const photos=all('.photo-link')
  let current=0
  function openPhoto(n){
    current=(n+photos.length)%photos.length
    const a=photos[current]
    $('#photo-large').src=a.href
    $('#photo-large').alt=a.querySelector('img').alt
    $('#photo-count').textContent=(current+1)+' / '+photos.length
    if(!gallery.open)gallery.showModal()
  }
  photos.forEach((a,i)=>a.addEventListener('click',ev=>{
    if(ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey||!gallery.showModal)return
    ev.preventDefault()
    openPhoto(i)
  }))
  $('#photo-close').onclick=()=>gallery.close()
  $('#photo-prev').onclick=()=>openPhoto(current-1)
  $('#photo-next').onclick=()=>openPhoto(current+1)
  gallery.addEventListener('keydown',ev=>{
    if(ev.key==='ArrowLeft')openPhoto(current-1)
    if(ev.key==='ArrowRight')openPhoto(current+1)
  })
}
