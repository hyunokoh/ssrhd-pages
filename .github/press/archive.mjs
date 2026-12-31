import {escape as e,icon,link,scholar} from './ui.mjs'
import {filename,slug} from './publications.mjs'

const base='https://hyunokoh.github.io/ssrhd-pages/'
const locationOf=(issue,a)=>'papers/'+filename(issue,a)
const documentId=(issue,a)=>'article-'+slug(issue,a)
const formatSize=n=>n<1000000?Math.ceil(n/1000)+' KB':(n/1000000).toFixed(1)+' MB'
const volumeIssue=s=>s.id.split('-')
const download=(path,title,css,text)=>`<a class="${css}" href="${path}" download aria-label="${e(title)} PDF 다운로드">${icon('down')}${text}</a>`
const external=id=>/^\d{8,20}$/.test(id||'')?scholar+id:''
export function toc(issue){
  if(issue.toc)return `<a class="inline" href="${locationOf(issue)}" target="_blank" rel="noopener noreferrer">목차 PDF ${icon('out')}<span class="sr"> (새 창)</span></a>`
  return external(issue.contents)?link('목차 원문',external(issue.contents)):''
}
export function rowFor(issue,a,entry,add){
  const label=e(a.title),byline=`<small>${e(a.author)} <span>·</span> ${e(a.pages)}쪽</small>`
  const id=documentId(issue,a),page=id+'.html'
  const target=a.pdf?page:external(a.id)
  if(target)entry(issue.label,a.title,target,a.author+' '+a.pages+' '+issue.date+' '+(a.pdf?'원문 PDF 다운로드':''))
  if(!a.pdf){
    return `<article class="paper"><div>${target?link(a.title,target):label}${byline}</div><small>원문 준비 중</small></article>`
  }
  const path=locationOf(issue,a)
  const size=formatSize(a.pdf.bytes)
  const back='journal.html#issue-'+issue.id
  const [volume,number]=volumeIssue(issue)
  const [first,last]=a.pages.split('–')
  const meta=[
    ['citation_title',a.title],...a.author.split(/,\s*/).map(name=>['citation_author',name]),
    ['citation_journal_title','과학혁명과 인간존엄'],['citation_issn','3140-2844'],
    ['citation_volume',volume],['citation_issue',number],['citation_publication_date',issue.date.replace('.','/')],
    ['citation_firstpage',first],['citation_lastpage',last],['citation_pdf_url',base+path]
  ].map(([k,v])=>`<meta name="${k}" content="${e(v)}">`).join('\n  ')
  const head=`<link rel="canonical" href="${base+page}">\n  ${meta}\n  <link rel="stylesheet" href="reader.css">\n  <script type="module" src="reader.js"></script>`
  const citation=`${a.author} (${issue.date.slice(0,4)}). ${a.title}. 과학혁명과 인간존엄, ${volume}(${number}), ${a.pages}.`
  const html=`<article class="reading">
    <div class="wrap paper-intro">
      <a class="volume-link" href="${back}">${icon('arrow')} 과학혁명과 인간존엄　${e(issue.label)}</a>
      <h1>${label}</h1>
      <div class="paper-details"><strong>${e(a.author)}</strong><span>${e(issue.date)}</span><span>${e(a.pages)}쪽</span></div>
      <div class="read-actions">
        ${download(path,a.title,'button','PDF 다운로드 <span>'+size+'</span>')}
        <a href="${path}" class="button outline" target="_blank" rel="noopener noreferrer">PDF 새 창에서 열기 ${icon('out')}</a>
        <button type="button" id="cite" class="inline" hidden>인용 정보 복사</button>
      </div>
      <p id="copy-result" role="status"></p>
      <p id="citation" hidden>${e(citation)}</p>
    </div>
    <section class="document" aria-label="논문 원문">
      <div id="tools" hidden><div class="tool-row">
        <div class="page-change">
          <button id="previous" type="button" aria-label="이전 쪽">${icon('arrow')}</button>
          <form id="jump"><input aria-label="이동할 쪽 번호" id="page-number" inputmode="numeric" value="1" autocomplete="off" size="3"> / <span id="page-total"></span></form>
          <button id="next" type="button" aria-label="다음 쪽">${icon('arrow')}</button>
        </div>
        <div class="scale">
          <button id="minus" type="button" aria-label="축소">−</button><button type="button" id="zoom" aria-label="화면 너비에 맞추기">100%</button><button id="plus" type="button" aria-label="확대">+</button>
        </div>
        <a class="quick-save" href="${path}" download aria-label="PDF 다운로드">${icon('down')}<span>다운로드</span></a>
      </div></div>
      <p id="loading" role="status">원문을 불러오는 중입니다. <a class="inline" href="${path}">PDF 직접 열기</a></p>
      <noscript><p>상단의 PDF 열기 또는 다운로드를 이용하세요.</p></noscript>
      <div id="sheets" data-pdf="${path}"></div>
    </section>
    <div class="wrap read-end"><a href="${back}">${icon('arrow')} 권호 목록으로</a>
      ${external(a.id)?link('교보스콜라 서지 정보',external(a.id)):''}
      <a href="#top">맨 위로 ${icon('up')}</a></div>
  </article>`
  add(id,a.title,html,citation,'journal',head)
  return `<article class="paper">
    <div><a class="paper-title" href="${page}">${label}</a>${byline}</div>
    <div class="paper-controls"><a class="view" href="${page}" aria-label="${label} 원문 보기">${icon('book')}원문 보기</a>
    ${download(path,a.title,'save','PDF')} </div>
  </article>`
}
