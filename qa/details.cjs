const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const url=pathToFileURL(path.resolve(process.argv[2]||'index.html')).href
const chrome=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const brief='#/home/details'
const compact=text=>text.replace(/[\s,，]/g,'')

async function run(browser,width,height){
 const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',acceptDownloads:true,serviceWorkers:'block'})
 const errors=[],headlines=new Set()
 page.setDefaultTimeout(6500)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
 await page.route(/^https?:/i,r=>{errors.push('意外联网 '+r.request().url());return r.abort()})
 const home=page.locator('#view-home.on'),detail=home.locator('.rhb-detail')
 const daily=home.locator('.rhh-question .rhh-daily')
 const reply=page.locator('#view-chat.on #thread .rhh-brief-answer')
 const heading=reply.locator('h2')
 const homeLink=detail.locator('[data-go="#/home"]').first()
 const current=()=>new URL(page.url()).hash
 const readMetrics=root=>root.locator('.rhh-stat-text').evaluateAll(list=>list.map(el=>[
  el.firstElementChild.innerText,el.querySelector('strong').innerText
 ])).then(rows=>rows.map(row=>row.map(compact)))
 async function snapshot(){
  await daily.waitFor()
  assert.equal(current(),'#/home')
  await daily.click()
  await heading.waitFor()
  assert.equal(current(),'#/chat')
  const title=compact(await heading.innerText())
  const metrics=await readMetrics(reply)
  const href=await reply.locator('.rhh-primary').getAttribute('data-go')
  assert.equal(metrics.length,3)
  assert.ok(href?.startsWith('#/'))
  return {title,metrics,href}
 }
 async function open(){
  await reply.locator('.rhh-secondary').click()
  await detail.waitFor()
  assert.equal(current(),brief)
 }
 async function back(){
  await homeLink.click()
  await daily.waitFor()
 }
 async function compare(label,expected){
  await detail.waitFor()
  assert.equal(current(),brief,label)
  const body=compact(await detail.innerText())
  assert.doesNotMatch(body,/早上好|数字员工实时作业|待我决策|待你决策|今天有3个变化值得关注/,label)
  assert.equal(compact(await detail.locator('h1').innerText()),expected.title,label+' 核心结论不一致')
  assert.deepEqual(await readMetrics(detail),expected.metrics,label+' 详情指标与对话简报不一致')
  const primary=detail.locator('.rhb-primary')
  assert.equal(await primary.count(),1,label+' 主操作数量')
  assert.equal(await primary.getAttribute('data-go'),expected.href,label+' 主操作目的地')
  assert.ok(await homeLink.isVisible(),label+' 缺少首页入口')
  const overflow=await detail.evaluate(el=>[document.documentElement,document.querySelector('#viewport'),el.parentElement,el,...el.querySelectorAll('section,header,footer,button')]
   .filter(n=>n.clientWidth>0&&n.scrollWidth>n.clientWidth+2)
   .map(n=>[n.id||n.className||n.tagName,n.scrollWidth-n.clientWidth]))
  assert.deepEqual(overflow,[],label+' 横向溢出')
  assert.deepEqual(errors,[])
 }
 async function checkEvidence(role,expected){
  const grid=detail.locator('.rhb-table')
  const dimensions=detail.locator('[data-rhb-tab]')
  assert.equal(await dimensions.count(),2,role+' 简报拆解维度')
  const first=await grid.getAttribute('aria-label')
  await dimensions.nth(1).click()
  const second=await grid.getAttribute('aria-label')
  assert.notEqual(first,second,role+' 切换维度没有刷新表格')
  assert.equal(await dimensions.nth(1).getAttribute('aria-pressed'),'true')
  assert.ok(await grid.locator('tbody tr').count()>0)
  if(role==='mgr'){
   await page.reload()
   await grid.waitFor()
   assert.equal(await grid.getAttribute('aria-label'),second,'刷新后保留拆解维度')
  }
  await dimensions.first().click()
  assert.equal(await grid.getAttribute('aria-label'),first)
  const source=detail.locator('.rhb-foot details')
  await source.locator('summary').click()
  assert.ok((await source.locator('p').last().innerText()).length>10,role+' 缺少指标口径')
  await source.locator('summary').click()
  const [file]=await Promise.all([page.waitForEvent('download'),detail.locator('[data-rhb=export]').click()])
  assert.match(file.suggestedFilename(),/\.txt$/i)
  const body=compact(fs.readFileSync(await file.path(),'utf8'))
  await file.delete()
  for(const part of [expected.title,first,second])assert.ok(body.includes(compact(part)),'导出的简报缺少 '+part)
  return body
 }
 async function checkSaved(exported){
  const save=detail.locator('[data-rhb=save]')
  await save.click()
  await detail.locator('[data-go="#/workbench/results"]').waitFor()
  assert.equal(current(),brief,'保存时不应自动跳转')
  await detail.locator('[data-go="#/workbench/results"]').click()
  await page.locator('#view-workbench.on [data-rh=read]').first().click()
  const result=page.locator('#rh-modal[open] pre')
  assert.equal(compact(await result.innerText()),exported,'保存的工作成果与导出的简报不一致')
  await page.locator('#rh-modal [data-rh=dismiss]').click()
  await page.goto(url+brief)
  await detail.waitFor()
 }
 async function checkRegion(){
  for(const [region,answer] of [['苏州分公司','62.2%'],['郑州分公司','68.6%'],['江苏分公司','已超目标1600万元'],['广东分公司','已超目标400万元'],['全公司','90%']]){
   await page.locator('[data-act=wsmenu]').click()
   await page.locator('#wsMenu [data-ws="'+region+'"]').click()
   await detail.waitFor()
   const body=compact(await detail.innerText())
   const metrics=await readMetrics(detail)
   assert.ok(body.includes(answer),region+' 在简报详情切换后数据未更新')
   await back()
   const updated=await snapshot()
   assert.ok(body.includes(updated.title),region+' 对话简报与详情结论不一致')
   assert.deepEqual(metrics,updated.metrics,region+' 机构切换后指标没有同步')
   await open()
   await compare(region,updated)
  }
 }
 try{
  await page.goto(url)
  for(const role of ['mgr','channel','product','biz','cfg']){
   await page.locator('[data-job-toggle]').click()
   await page.locator('#roleSeg [data-role="'+role+'"]').click()
   await page.locator('#roleSeg [data-role="'+role+'"][aria-pressed=true]').waitFor({state:'attached'})
   const expected=await snapshot()
   assert.ok(!headlines.has(expected.title),role+' 岗位结论重复')
   headlines.add(expected.title)
   await open()
   await compare(role,expected)
   const exported=await checkEvidence(role,expected)
   if(role==='mgr'){
    await checkSaved(exported)
    await checkRegion()
    await page.reload()
    await compare('刷新详情',expected)
    await detail.locator('[data-rhb=explain]').click()
    const answer=page.locator('#view-chat.on #thread .amsg .atext').first()
    await answer.waitFor()
    assert.match(await answer.innerText(),/90%/)
    await page.locator('#view-chat.on #thread .acts [data-go="#/home/details"]').first().click()
    await detail.waitFor()
   }
   await detail.locator('.rhb-primary').click()
   await page.waitForURL(u=>u.hash.split('?')[0]===expected.href.split('?')[0])
   await page.locator('.view.on:not(#view-home)').waitFor()
   assert.equal(await page.locator('.view.on .guard').count(),0,role+' 办理权限异常')
   if(role==='product'){
    for(let i=0;i<2;i++)await page.locator('[data-pdx="count:1:1"]').click()
    await page.goto(url+'#/home')
    const updated=await snapshot()
    assert.match(updated.title,/超出服务预算.*50元/)
    await open()
    await compare('调整服务预算',updated)
    await back()
   }
  }
  assert.deepEqual(errors,[])
  console.log('PASS',width,height,'五岗位对话简报与详情一致、指标及办理入口、五机构切换、拆解维度、口径、保存与导出、追问、产品预算联动，无联网或页面错误')
 }catch(e){
  console.error(width,height,page.url(),errors)
  throw e
 }finally{await page.close()}
}
;(async()=>{
 const browser=await chromium.launch(fs.existsSync(chrome)?{executablePath:chrome}:{})
 try{await Promise.all([run(browser,1440,900),run(browser,390,844)])}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
