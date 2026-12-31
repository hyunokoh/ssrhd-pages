import {readFileSync} from 'node:fs'

export const read = key => JSON.parse(readFileSync(new URL('../content/'+key+'.json',import.meta.url),'utf8'))
export const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const name = '과학혁명과 인간존엄 연구학회'
export const english = 'Society for Science Revolution and Human Dignity'
export const contact = '<a href="mailto:srhdarticle@gmail.com">srhdarticle@gmail.com</a>'
export const phone = '<a href="tel:+82222202773">02-2220-2773</a>'
export const address = '서울특별시 성동구 왕십리로 222 한양대학교 제2법학관 508호'
export const medone = 'https://kyobo158.medone.co.kr/html/'
export const scholar = 'https://scholar.kyobobook.co.kr/article/detail/'
export const original = 'https://www.ssrhd.or.kr/subList/'
export const nav = [
  ['about','학회 소개'],['journal','학술지'],['conferences','학술대회'],
  ['news','학회 소식'],['members','회원 안내']
]
const icons = {
  arrow:'<path d="M3 12h18m-7-7 7 7-7 7"/>',
  out:'<path d="M5 19 19 5M6 5h13v13"/>',
  search:'<circle cx="10.5" cy="10.5" r="7.8"/><path d="m16 16 5.5 5.5"/>',
  close:'<path d="m5 5 14 14M19 5 5 19"/>',
  menu:'<path d="M2 5h20M2 12h20M2 19h20"/>',
  down:'<path d="M12 2v13m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  plus:'<path d="M4 12h16M12 4v16"/>',
  pen:'<path d="M11 4H4v16h16v-7M19 2l3 3-11 11-4 1 1-4zM16 5l3 3"/>',
  book:'<path d="M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15"/>',
  people:'<circle cx="9" cy="8" r="4"/><path d="M2 20c0-8 14-8 14 0M16 4a4 4 0 0 1 0 8m1 3q5 1 5 5"/>',
  pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  up:'<path d="M12 21V3m-7 7 7-7 7 7"/>'
}
export function icon(key) {
  return `<svg class="icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[key]}</svg>`
}
export function link(label,url,style='inline',arrow) {
  const ext = url.startsWith('https://')
  const dl = url.startsWith('forms/') && !url.endsWith('.pdf')
  const target = ext ? ' target="_blank" rel="noopener noreferrer"' : dl ? ' download' : ''
  if(!ext && !/^[\w.#/-]+$/.test(url)) throw new Error('잘못된 링크 ' + url)
  return `<a class="${style}" href="${escape(url)}"${target}>${escape(label)}${icon(arrow || (ext ? 'out' : dl ? 'down' : 'arrow'))}${ext ? '<span class="sr"> (새 창)</span>':''}</a>`
}
export function links(list){
  return '<div class="links">'+list.map(([label,url])=>link(label,url)).join('')+'</div>'
}
export const kicker = word => '<div class="kicker" lang="en">'+escape(word)+'</div>'
export const resourceList = items => '<div class="resources">'+items.map(([title,url,info])=>
  '<div>'+link(title,url,'resource')+'<small>'+escape(info)+'</small></div>').join('')+'</div>'

function header(active) {
  return `<a href="#main" class="skip">본문 바로가기</a>
  <header id="top"><div class="wrap mast">
    <a href="./" class="brand" aria-label="${name} 홈">
      <img width="50" height="47" alt="" src="images/emblem.svg">
      <span>${name}<small lang="en">${english}</small></span>
    </a>
    <nav id="navigation" aria-label="주 메뉴">
      ${nav.map(([id,label])=>`<a href="${id}.html"${id===active?' aria-current="page"':''}>${label}</a>`).join('')}
      <a class="mobile" href="rules.html">학회 규정</a>
      <a class="mobile" href="submit.html"${active==='submit'?' aria-current="page"':''}>논문 투고</a>
    </nav>
    <div class="actions">
      <button class="square" id="open-search" aria-label="통합 검색" aria-haspopup="dialog">${icon('search')}</button>
      <a href="submit.html" class="button submit-link"${active==='submit'?' aria-current="page"':''}>${icon('pen')}논문 투고</a>
      <button class="square mobile" id="open-nav" aria-controls="navigation" aria-expanded="false" aria-label="메뉴 열기">${icon('menu')}${icon('close')}</button>
    </div>
  </div></header>`
}
function footer(){
  return `<footer><div class="wrap">
    <div class="foot-head"><strong>사단법인 ${name}</strong>
      <div><a href="rules.html">학회 규정</a><a href="about.html#contact">오시는 길</a><a href="members.html">회원 가입</a>
      <a href="#top" aria-label="맨 위로" class="square">${icon('up')}</a></div>
    </div>
    <address>${address} <span>${phone}</span> ${contact}</address>
    <small lang="en">© SSRHD. ${english}.</small>
  </div></footer>
  <dialog id="search" aria-labelledby="search-title">
    <div class="section-heading"><h2 id="search-title">통합 검색</h2>
      <button class="square" aria-label="검색 닫기">${icon('close')}</button></div>
    <label class="search-field">${icon('search')}<input type="search" aria-label="검색어" placeholder="논문, 저자, 학술대회, 소식 검색" autofocus autocomplete="off"></label>
    <p class="search-count" role="status"></p><div class="results"></div>
  </dialog>`
}
export function layout({title,active,content,description,home=false,head=""}){
  const pageTitle = escape(home ? name : title + ' | ' + name)
  return `<!doctype html>
<html lang="ko" class="no-js">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${pageTitle}</title>
  <meta name="description" content="${escape(description||'과학기술의 발전과 인간의 존엄을 함께 연구합니다. 학술지, 학술대회와 논문 투고 안내를 확인하세요.')}">
  <meta property="og:title" content="${pageTitle}">
  <meta property="og:type" content="website">
  <meta property="og:image" content="https://hyunokoh.github.io/ssrhd-pages/images/human-science.webp">
  <meta name="theme-color" content="#ffffff">
  <link rel="icon" type="image/svg+xml" href="images/emblem.svg">
  <link rel="preload" as="font" href="fonts/editorial.woff2" crossorigin>
  <link rel="stylesheet" href="style.css">
  ${head}
  <script defer src="search-data.js"></script>
  <script defer src="app.js"></script>
</head>
<body>
  ${header(active)}
  <main id="main">${content}</main>
  ${footer()}
</body></html>\n`
}
export function page(title,en,desc,body,cta=''){
  return `<div class="subhead"><div class="wrap"><div>${kicker(en)}<h1>${title}</h1><p>${desc}</p></div>${cta}</div></div><div class="wrap content">${body}</div>`
}
export function filters(items,label){
  return `<div class="filters" role="group" aria-label="${label}">${['전체',...items].map((item,i)=>`<button type="button" data-filter="${escape(item)}" aria-pressed="${i===0}">${escape(item)}</button>`).join('')}</div>`
}
