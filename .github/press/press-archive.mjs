import {join} from 'node:path'
import {writeFileSync,readFileSync,copyFileSync,existsSync} from 'node:fs'
import {inspectPdf,filename,releaseFiles,slug} from './publications.mjs'
import {auditPdf} from './audit.mjs'
import {refreshCatalog} from './catalog.mjs'

export const loadIssues=dir=>JSON.parse(readFileSync(join(dir,'issues.json'),'utf8'))
const range=a=>a.pages.split('–').map(Number)
const clean=value=>typeof value==='string'&&value.trim()===value&&value.length&&value.length<=350&&!/[\x00-\x1f\x7f]/.test(value)
const requireValid=ok=>{if(!ok)throw Error('conflict')}

function insert(issues,issue,item,pdf){
  let target=issues.find(i=>i.id===issue.id)
  if(!target){
    target={id:issue.id,label:issue.label,date:issue.date,articles:[]}
    issues.push(target)
    issues.sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id,'en',{numeric:true}))
  }
  requireValid(target.date===issue.date)
  if(!item){
    if(target.toc){requireValid(target.toc.sha256===pdf.sha256);return false}
    target.toc=pdf
  }else{
    const [start,end]=range(item)
    for(const old of target.articles){
      const [a,b]=range(old)
      if(a<=end&&b>=start){
        requireValid(old.pdf?.sha256===pdf.sha256&&old.pages===item.pages&&old.title===item.title&&old.author===item.author)
        return false
      }
    }
    target.articles.push({...item,pdf})
    target.articles.sort((a,b)=>range(a)[0]-range(b)[0])
  }
  return true
}

// A local rebuild must preserve additions made through the web, including their stable URLs.
export function mergeRemote(local,remote,dir,clone){
  const issues=structuredClone(local)
  releaseFiles(remote,join(clone,'papers'))
  for(const issue of remote){
    for(const a of [null,...issue.articles]){
      const pdf=a?a.pdf:issue.toc
      if(!pdf||!insert(issues,issue,a,pdf))continue
      const path='papers/'+filename(issue,a)
      copyFileSync(join(clone,path),join(dir,path))
    }
  }
  const files=releaseFiles(issues,join(dir,'papers'))
  refreshCatalog(dir,issues)
  return {files,issues}
}

// Reconstruct public fields explicitly. No account IDs, filenames, session data or job leases in Git.
export function publishItem(dir,job,body){
  const meta=job.meta
  const issues=loadIssues(dir)
  requireValid(/^[1-9]\d{0,3}-[1-9]\d?$/.test(meta.issue)&&/^\d{4}\.(0[1-9]|1[0-2])$/.test(meta.date))
  requireValid(meta.date<=new Date(Date.now()+9*3600000).toISOString().slice(0,7).replace('-','.'))
  const [vol,issueNumber]=meta.issue.split('-')
  const issue={id:meta.issue,date:meta.date,label:'제'+vol+'권 제'+issueNumber+'호'}
  const item=meta.kind==='article'?{title:meta.title,author:meta.author,pages:meta.pages}:null
  requireValid(item?clean(item.title)&&clean(item.author):meta.kind==='contents')
  requireValid(slug(issue,item)===job.slug)
  let pdf
  try{
    pdf=inspectPdf(body)
    if(pdf.sha256!==job.sha||pdf.bytes!==job.bytes)throw Error()
    auditPdf(body,item)
  }catch{throw Error('pdf')}
  const changed=insert(issues,issue,item,pdf)
  const file='papers/'+filename(issue,item)
  if(changed){
    requireValid(!existsSync(join(dir,file)))
    writeFileSync(join(dir,file),body,{flag:'wx'})
  }
  const files=releaseFiles(issues,join(dir,'papers'))
  requireValid(files.get(file)?.equals(body))
  const paths=refreshCatalog(dir,issues)
  return {paths:[...paths,file],file,changed}
}
