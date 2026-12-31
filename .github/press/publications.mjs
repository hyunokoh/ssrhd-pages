import {createHash} from 'node:crypto'
import {readFileSync,lstatSync,realpathSync,mkdirSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'

export const limit=25*1024*1024
export function slug(issue,article){
  if(!/^[1-9]\d{0,3}-[1-9]\d?$/.test(issue.id))throw Error('권호 식별자를 확인하세요.')
  if(!article)return issue.id+'-contents'
  const range=/^([1-9]\d{0,4})–([1-9]\d{0,4})$/.exec(article.pages)
  if(!range||Number(range[1])>Number(range[2]))throw Error('발행 쪽수를 확인하세요.')
  return issue.id+'-'+range[1].padStart(3,'0')
}
export const filename=(issue,article)=>'ssrhd-'+slug(issue,article)+'.pdf'
export const digest=buf=>createHash('sha256').update(buf).digest('hex')
export function inspectPdf(buf){
  if(buf.length>limit||buf.length<100||!/^%PDF-\d\.\d/.test(buf.subarray(0,10).toString('ascii'))||
    !/%%EOF\s*$/.test(buf.subarray(-1024).toString('latin1')))throw Error('PDF 형식 또는 크기를 확인하세요. 최대 25 MiB입니다.')
  // Reject common active-content markers. An editor must also review the actual release file.
  if(/\/(?:JavaScript|JS|Launch|EmbeddedFiles?|OpenAction|AA|RichMedia|SubmitForm|Encrypt|XFA)(?=[\s/<>()\[\]])/.test(buf.toString('latin1')))
    throw Error('암호화, 첨부 또는 자동 실행 요소가 없는 발행용 PDF가 필요합니다.')
  return {status:'published',bytes:buf.length,sha256:digest(buf)}
}
export function releaseFiles(issues,base='publications'){
  const dest=new Map(),hashes=new Set(),numbers=new Set()
  function approve(issue,a,meta){
    if(!meta)return
    const name=filename(issue,a)
    if(meta.status!=='published'||!/^[a-f0-9]{64}$/.test(meta.sha256)||!Number.isSafeInteger(meta.bytes))
      throw Error('공개 승인 정보가 없습니다. '+name)
    const file=join(base,name)
    if(realpathSync(file)!==resolve(file)||!lstatSync(file).isFile()||lstatSync(file).size>limit)
      throw Error('발행 전용 폴더의 일반 파일만 허용합니다. '+name)
    const bytes=readFileSync(file),actual=inspectPdf(bytes)
    if(actual.sha256!==meta.sha256||actual.bytes!==meta.bytes||hashes.has(meta.sha256))throw Error('원문 불일치 또는 중복 '+name)
    hashes.add(meta.sha256)
    dest.set('papers/'+name,bytes)
  }
  for(const issue of issues){
    slug(issue)
    if(numbers.has(issue.id)||!/^\d{4}\.(?:0[1-9]|1[0-2])$/.test(issue.date))throw Error('중복 권호 또는 발행월 오류')
    numbers.add(issue.id)
    approve(issue,null,issue.toc)
    const names=new Set()
    for(const a of issue.articles){
      const key=slug(issue,a)
      if(names.has(key)||!a.author?.trim()||!a.title?.trim())throw Error('수록물 중복 또는 서지 오류 '+key)
      names.add(key)
      approve(issue,a,a.pdf)
    }
  }
  return dest
}
export function emitReleases(files,dir){
  if(!files.size)return
  mkdirSync(join(dir,'papers'),{recursive:true})
  for(const [name,bytes] of files)writeFileSync(join(dir,name),bytes,{flag:'wx'})
}
