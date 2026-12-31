// Runs only in the public repository's protected default-branch workflow.
import {execFileSync} from 'node:child_process'
import {readFileSync,statSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import {publishItem,loadIssues} from './press-archive.mjs'
import {digest,slug,filename} from './publications.mjs'
const secret=process.env.PRESS_SECRET
const github=process.env.GH_TOKEN
delete process.env.PRESS_SECRET
delete process.env.GH_TOKEN
const server='https://ssrhd-journal.ssrhd-journal.workers.dev/api/press'
const site='https://hyunokoh.github.io/ssrhd-pages/'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim()
async function api(op,job={},fields={}){
  const response=await fetch(server,{method:'POST',headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},
    body:JSON.stringify({op,id:job.id,lease:job.lease,...fields}),redirect:'error',signal:AbortSignal.timeout(45000)})
  if(!response.ok)throw Error('service '+response.status)
  if(op==='file')return Buffer.from(await response.arrayBuffer())
  return response.json()
}
async function requestBuild(){
  const r=await fetch('https://api.github.com/repos/hyunokoh/ssrhd-pages/pages/builds',{method:'POST',redirect:'error',headers:{
    Authorization:'Bearer '+github,Accept:'application/vnd.github+json','User-Agent':'SSRHD-press'
  }})
  if(!r.ok&&r.status!==409)throw Error('build '+r.status)
}
async function deploy(approved,verifyFile){
  const sizes=git('ls-files','-z').split('\0').filter(Boolean).reduce((sum,name)=>sum+statSync(name).size,0)
  if(sizes>950000000)throw Error('size')
  for(const {job} of approved)await api('check',job)
  if(git('diff','--cached','--name-only')){
    git('config','user.name','SSRHD Publisher')
    git('config','user.email','41898282+github-actions[bot]@users.noreply.github.com')
    git('commit','-m','Publish SSRHD journal releases')
    git('push','origin','HEAD:main')
  }
  const revision=git('rev-parse','HEAD')
  for(const {job} of approved)await api('pushed',job,{revision})
  await requestBuild()
  for(let i=0;i<35;i++){
    await wait(5000)
    try{
      const r=await fetch(site+'issues.json?rev='+revision+'&check='+i,{signal:AbortSignal.timeout(8000)})
      if(!r.ok||!Buffer.from(await r.arrayBuffer()).equals(readFileSync('issues.json')))continue
      for(const {job,file} of verifyFile?[verifyFile]:approved){
        const pdf=await fetch(site+file+'?rev='+revision,{signal:AbortSignal.timeout(20000)})
        if(!pdf.ok||digest(Buffer.from(await pdf.arrayBuffer()))!==job.sha)throw Error('digest')
      }
      return revision
    }catch{}
  }
  throw Error('timeout')
}
async function run(){
  if(!secret||!github||process.env.GITHUB_REF!=='refs/heads/main'||process.env.GITHUB_REPOSITORY!=='hyunokoh/ssrhd-pages')throw Error('config')
  if(process.env.VERIFY_PAGES==='true'){
    // Round-trip an already public file. No invented release or account, no new file.
    if(typeof (await api('pending')).pending!=='boolean')throw Error('config')
    const issue=loadIssues('.')[0]
    const a=issue.articles.find(a=>a.pdf)
    const meta={kind:a?'article':'contents',issue:issue.id,date:issue.date,title:a?.title,author:a?.author,pages:a?.pages}
    const pdf=a?.pdf||issue.toc
    const result=publishItem(process.cwd(),{meta,sha:pdf.sha256,bytes:pdf.bytes,slug:slug(issue,a)},readFileSync('papers/'+filename(issue,a)))
    if(result.changed||git('status','--porcelain'))throw Error('staging')
    git('push','--dry-run','origin','HEAD:main')
    console.log('Verified public PDF and catalogue round trip')
    // Never claim a queued article during an operational check.
    const revision=await deploy([],{job:{sha:pdf.sha256},file:'papers/'+filename(issue,a)})
    console.log('Verified Pages deployment and public PDF',revision)
    return
  }
  const approved=[]
  try{
    for(let n=0;n<20;n++){
      const {job}=await api('claim')
      if(!job)break
      try{
        let body
        for(let attempt=0;attempt<4;attempt++){
          try{body=await api('file',job);break}
          catch(e){if(e.message!=='service 409'||attempt===3)throw e;await wait(22000)}
        }
        const {paths,file}=publishItem(process.cwd(),job,body)
        git('add','--',...paths)
        approved.push({job,file})
      }catch(e){
        const reason=['conflict','pdf'].includes(e.message)?e.message:'deploy'
        await api('failed',job,{reason})
        // A rejected candidate can leave unstaged files. Never proceed with a dirty tree.
        if(reason==='deploy'||git('diff','--name-only')||git('ls-files','--others','--exclude-standard'))throw Error('staging')
      }
    }
    if(approved.length){
      const revision=await deploy(approved)
      for(const {job} of approved)await api('done',job,{revision})
      console.log('Verified Pages deployment',revision)
    }
    console.log('Published count',approved.length)
  }catch(e){
    for(const {job} of approved)await api('failed',job,{reason:'deploy'}).catch(()=>{})
    throw e
  }
}
run().catch(e=>{
  console.error('Publication job failed',/^(build \d+|service \d+|timeout|size|config|staging)$/.test(e.message)?e.message:'verify release')
  process.exitCode=1
})
