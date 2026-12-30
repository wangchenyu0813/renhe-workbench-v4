const {chromium}=require('playwright')
const assert=require('node:assert/strict'),path=require('path'),fs=require('node:fs')
const {pathToFileURL}=require('url')
const url=pathToFileURL(path.resolve(process.argv[2]||'index.html')).href
const roles=['mgr','channel','product','biz','cfg']
const chrome=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
async function run(b,id){
 const page=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 page.setDefaultTimeout(6500)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 try{
  await page.goto(url)
  await page.click('[data-job-toggle]')
  await page.click('#roleSeg [data-role="'+id+'"]')
  await page.waitForSelector('#rh-home-input')
  const prompts=page.locator('#view-home.on .rhh-question button[data-type=job]:not(.rhh-daily)')
  assert.equal(await prompts.count(),3,id+' 岗位问题数量')
  const titles=new Set()
  for(let n=0;n<3;n++){
   const q=prompts.nth(n)
   const title=await q.getAttribute('data-ask')
   assert.ok(title?.trim()&&!titles.has(title),id+' 岗位问题缺失或重复')
   titles.add(title)
   await q.click()
   assert.equal(await page.locator('#view-chat.on #thread .umsg').innerText(),title)
   const next=page.locator('#view-chat.on #thread .amsg .acts [data-go]').first()
   await next.waitFor()
   const target=await next.getAttribute('data-go')
   const text=await next.innerText()
   assert.ok((await page.locator('#view-chat.on .amsg .atext').innerText()).trim(),title)
   assert.equal(await page.locator('#view-chat.on .rhh-brief-answer').count(),0,title+' 不应生成简报')
   await next.click()
   await page.waitForTimeout(170)
   assert.equal(await page.locator('.view.on .guard').count(),0,id+' / '+title)
   let canonical=target
   if(target.startsWith('#/workbench/channel/')){
    const [root,query]=target.split('?')
    canonical=root
    for (const [field,val] of new URLSearchParams(query)){
     assert.equal(await page.locator('.view.on [data-chx-field="'+field+'"]').inputValue(),val,id+' '+title+' '+field)
    }
   }else if(target==='#/kb/ask/tpl/claim'){
    canonical='#/kb/ask'
    await page.waitForFunction(()=>document.querySelector('#input').value.length>4)
    assert.match(await page.locator('#input').inputValue(),/理赔|材料|清单/)
   }
   assert.ok(page.url().endsWith(canonical),id+' '+title+' → '+target+' got '+page.url().split('#')[1])
   assert.ok((await page.locator('.view.on').innerText()).length>40,title)
   console.log('✓',id,title.trim(),text,target)
   await page.goto(url+'#/home')
   await page.waitForSelector('#rh-home-input')
  }
  assert.deepEqual(errors,[])
 }finally{await page.close()}
}
;(async()=>{
 const b=await chromium.launch(fs.existsSync(chrome)?{executablePath:chrome}:{})
 try{
  const results=await Promise.allSettled(roles.map(id=>run(b,id)))
  for(const r of results)if(r.status==='rejected')console.error(r.reason)
  assert.ok(results.every(r=>r.status==='fulfilled'))
  console.log('PASS 15 个岗位推荐问题、直接提问、模拟回答、后续办理与岗位权限')
 }finally{await b.close()}
})()
