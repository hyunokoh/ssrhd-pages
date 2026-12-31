import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import {existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {filename} from './publications.mjs'

const python=join(process.cwd(),'.venv/bin/python')
const script=fileURLToPath(new URL('pdf_audit.py',import.meta.url))
export function auditPdf(bytes,article){
  let info
  try{
    info=JSON.parse(execFileSync(existsSync(python)?python:'python3',['-I',script],{
      input:bytes,encoding:'utf8',stdio:'pipe',timeout:30000
    }))
  }catch(err){
    if(err.stderr?.includes('No module named'))throw Error('README의 발행용 PDF 검사 도구를 설치하세요.')
    throw Error(err.stderr?.trim()||'PDF 검사에 실패했습니다.')
  }
  if(article){
    const [a,b]=article.pages.split('–').map(Number)
    if(info.pages!==b-a+1)throw Error('PDF 쪽수와 입력된 범위가 다릅니다. PDF '+info.pages+'쪽')
  }
  return info
}

export function auditNew(issues,releases,previous){
  for(const issue of issues){
    for(const article of [null,...issue.articles]){
      const key='papers/'+filename(issue,article)
      if(releases.has(key)&&!previous.has(key))auditPdf(releases.get(key),article)
    }
  }
}
