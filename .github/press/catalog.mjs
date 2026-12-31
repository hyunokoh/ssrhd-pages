import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {page,layout,escape as e,link,links,icon,filters} from './ui.mjs'
import {rowFor,toc} from './archive.mjs'

const cover = (issue,dir)=>!existsSync(dir+'/images/journal-'+issue.id+'.webp')?
  `<div class="book generated-cover"><span>과학혁명과<br>인간존엄</span><span>${e(issue.label)}</span></div>`:
  `<div class="book"><img src="images/journal-${e(issue.id)}.webp" alt="과학혁명과 인간존엄 ${e(issue.label)} 표지" width="500" height="685"></div>`

export const feature=(latest,dir)=>`<a class="feature" href="journal.html#issue-${latest.id}">
        ${cover(latest,dir)}
        <div class="feature-text">
          <span class="volume">${e(latest.label)}</span>
          <h3>과학혁명과 인간존엄</h3>
          <p>${e(latest.date)} 발행</p>
          <span class="see">수록 논문 보기 ${icon('arrow')}</span>
        </div>
      </a>`

export function catalog(issues,dir,add,entry){
add('journal','학술지',page('학술지','Journal','『과학혁명과 인간존엄』은 매년 5월과 11월에 발행합니다.',`
  <div class="journal-top"><div><h2>수록 논문 검색</h2><p>제목을 누르면 원문이 열립니다. PDF 버튼으로 파일을 내려받을 수 있습니다.</p></div>
  <label class="search-field">${icon('search')}<input id="article-search" type="search" placeholder="논문 제목 또는 저자명" aria-label="논문 제목 또는 저자명"></label></div>
  ${filters(issues.map(issue=>issue.label),'권호 선택')}
  <p id="article-count" role="status" class="sr"></p>
  <p hidden id="no-article">일치하는 논문이 없습니다. 다른 제목이나 저자명으로 검색해 주세요.</p>
  ${issues.map(issue=>`<section class="issue" id="issue-${issue.id}" data-category="${e(issue.label)}">
    <div>${cover(issue,dir)}${toc(issue)}</div>
    <div><h2>${e(issue.label)} <small>${e(issue.date)}</small></h2>
    ${issue.articles.map(a=>rowFor(issue,a,entry,add)).join('')}</div></section>`).join('')}
  <p class="issn">ISSN 3092-1767 (Print) &nbsp; · &nbsp; 3140-2844 (Online)</p>
  ${links([['논문 작성 요강','submit.html#guidelines'],['편집·간행규정','rules.html'],['기존 학회 논문조회','https://www.ssrhd.or.kr/subList/32000090023?journalCd=29253']])}
  `,'<div class="journal-access">'+link('편집자 로그인 · 발행 관리','https://ssrhd-journal.ssrhd-journal.workers.dev/#publish','button outline')+link('논문 투고','submit.html','button')+'</div>'))
}

export function refreshCatalog(dir,issues){
  const load=name=>readFileSync(join(dir,name),'utf8')
  const paths=[]
  const put=(name,content)=>{
    writeFileSync(join(dir,name),content)
    paths.push(name)
  }
  const prefix='window.siteIndex = '
  const data=load('search-data.js').trim()
  if(!data.startsWith(prefix)||!data.endsWith(';'))throw Error('Search format')
  const index=JSON.parse(data.slice(prefix.length,-1)).filter(s=>!s.url.startsWith('article-'))
  const entries=[]
  const add=(id,title,content,description='',active=id,head='')=>{
    if(!/^(journal|article-\d+-\d+-\d+)$/.test(id))throw Error('Invalid page')
    put(id+'.html',layout({title,content,description,active,head}))
  }
  catalog(issues,dir,add,(tag,title,url,keywords='')=>entries.push({tag,title,url,keywords}))
  index.splice(index.findIndex(s=>s.url==='journal.html'),0,...entries)
  const home=load('index.html')
  const marker=/<!--issue:start-->[\s\S]+?<!--issue:end-->/
  if(!marker.test(home))throw Error('Home template')
  put('index.html',home.replace(marker,()=>'<!--issue:start-->'+feature(issues[0],dir)+'<!--issue:end-->'))
  put('search-data.js',prefix+JSON.stringify(index)+';\n')
  put('issues.json',JSON.stringify(issues,null,2)+'\n')
  return paths
}
