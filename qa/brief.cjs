const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const url=pathToFileURL(path.resolve(process.argv[2]||'index.html')).href
const chrome=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
async function run(browser,width,height){
 const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
 const errors=[],briefs=new Set()
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
 page.setDefaultTimeout(4800)
 const home=page.locator('#view-home.on')
 const input=home.locator('#rh-home-input')
 const daily=home.locator('.rhh-question .rhh-daily')
 const conclusion=page.locator('#view-chat.on #thread .rhh-brief-answer')
 async function askDaily(){
  await daily.click()
  await conclusion.locator('h2').waitFor()
  assert.equal(await conclusion.count(),1,'点击一次简报只生成一条回答')
  return conclusion.innerText()
 }
 async function returnHome(){
  await page.goto(url+'#/home')
  await input.waitFor()
 }
 async function checkDock(step){
  const data=await home.evaluate(root=>{
   const form=root.querySelector('#rhh-compose')
   const rect=form.getBoundingClientRect()
   const usable=['#rh-home-input','.rhh-send'].every(selector=>{
    const el=form.querySelector(selector), r=el.getBoundingClientRect()
    return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
   })
   const overflow=[document.documentElement,document.querySelector('#viewport'),root,...root.querySelectorAll('.rhh,.rhh-inner,.rhh-question,.rhh-question button,#rhh-compose,.rhh-bar')]
    .filter(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+2).map(e=>e.id||e.className||e.tagName)
   return {gap:innerHeight-rect.bottom,usable,overflow}
  })
  assert.ok(data.gap>=0&&data.gap<=55,step+' 输入框距底部 '+data.gap+'px')
  assert.ok(data.usable,step+' 输入框或发送键被遮挡')
  assert.deepEqual(data.overflow,[],step+' 横向溢出')
 }
 try{
  await page.goto(url)
  for(const id of ['mgr','channel','product','biz','cfg']){
   const tag=width+' '+id
   await page.click('[data-job-toggle]')
   await page.click('#roleSeg [data-role="'+id+'"]')
   await page.locator('#roleSeg [data-role="'+id+'"][aria-pressed=true]').waitFor({state:'attached'})
   await input.waitFor()
   await daily.waitFor()
   assert.doesNotMatch(await home.innerText(),/待我决策|项\s*决策待确认|常用工作台|其他关注|简报详情/)
   await checkDock(tag+' 首屏')
   await daily.evaluate(el=>{
    for(let p=el.parentElement;p;p=p.parentElement)
     if(p.scrollHeight>p.clientHeight&&/(auto|scroll)/.test(getComputedStyle(p).overflowY))
      p.scrollTo({top:p.scrollHeight,behavior:'instant'})
    window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'})
   })
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve())))
   await checkDock(tag+' 滚动后')
   const question='概括今天最需要关注的问题'
   await input.fill(question)
   assert.equal(await input.inputValue(),question)
   await checkDock(tag+' 输入后')
   await input.fill('')
   await askDaily()
   const summary=(await conclusion.locator('h2').innerText()).trim()
   assert.ok(summary.length>=10,tag+' 简报缺少结论')
   assert.ok(!briefs.has(summary),tag+' 岗位结论重复')
   briefs.add(summary)
   if(id==='mgr'){assert.match(summary,/仁和家员工登录率升至 50%/);assert.match(await conclusion.locator('h3').innerText(),/90%/)}
   const clipped=await conclusion.evaluate(root=>[document.documentElement,document.querySelector('#viewport'),root,...root.querySelectorAll('h2,button')]
    .filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(e=>e.id||e.className||e.tagName))
   assert.deepEqual(clipped,[],tag+' 简报回复横向溢出')
  }
  await page.click('[data-job-toggle]')
  await page.click('#roleSeg [data-role="mgr"]')
  await daily.waitFor()
  for (const [region,answer] of [['苏州分公司','62.2%'],['郑州分公司','68.6%'],['江苏分公司','已超目标 1,600 万元'],['广东分公司','已超目标 400 万元'],['全公司','90%']]){
   await page.click('[data-act=wsmenu]')
   await page.click('#wsMenu [data-ws="'+region+'"]')
   await checkDock(region)
   const summary=await askDaily()
   assert.ok(summary.includes(answer),region+': '+summary)
   const pilot=['全公司','苏州分公司'].includes(region)
   assert.equal(summary.includes('甲企园区站'),pilot,region+' 应按范围展示仁和家试点')
   assert.equal(await conclusion.locator('[data-go="#/workbench/family/ops/overview"]').count(),Number(pilot))
   await returnHome()
  }
  await input.fill('今日简报的核心结论是什么？')
  await input.press('Enter')
  const answer=page.locator('#view-chat.on #thread .amsg')
  await answer.waitFor()
  assert.match(await answer.innerText(),/90%/)
  if(width<400){
   await page.setViewportSize({width:320,height:600})
   const over=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('#viewport,#composer,.cbox,.crow1,.rhh-brief-answer,.rhh-kpis,.rhh-stat')]
    .filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+1).map(n=>n.id||n.className))
   assert.deepEqual(over,[],'窄屏简报及追问工具栏横向溢出')
   await page.click('#composer .model')
   await page.click('#modelMenu [data-model="DeepSeek-R1"]')
   await page.fill('#input','银保渠道的缺口有多大？')
   await page.click('.csend')
   await page.locator('#thread .amsg').nth(1).waitFor()
   assert.match(await page.locator('#thread .amsg').nth(1).innerText(),/11,520/)
   await page.setViewportSize({width,height})
  }
  await returnHome()
  await askDaily()
  await conclusion.locator('.rhb-secondary-link').click()
  await page.locator('#view-workbench.on [data-chx-field=c]').waitFor()
  assert.equal(await page.locator('#view-workbench.on [data-chx-field=c]').inputValue(),'0')
  await page.click('[data-job-toggle]')
  await page.click('#roleSeg [data-role="product"]')
  assert.match(await askDaily(),/210 元/)
  await conclusion.locator('.rhh-primary').click()
  for(let i=0;i<2;i++)await page.click('[data-pdx="count:1:1"]')
  await returnHome()
  assert.match(await askDaily(),/超出服务预算.*50 元/)
  await page.click('[data-job-toggle]')
  await page.click('#roleSeg [data-role="mgr"]')
  await input.waitFor()
  await page.goto(url+'#/home/details')
  await home.locator('.rhb-detail').waitFor()
  const pilot=home.locator('.rhb-pilot')
  assert.match(await pilot.innerText(),/甲企园区站.*10 月/)
  assert.match(await pilot.innerText(),/亏损 400 元/)
  for(const key of ['overview','login','supply','station','ai']){
   assert.equal(await pilot.locator('[data-go="#/workbench/family/ops/'+key+'"]').count(),1)
  }
  assert.doesNotMatch(await home.innerText(),/待我决策|待你决策/)
  await page.goto(url+'#/tasks/decide')
  await page.locator('#view-tasks.on .decision [data-act=decdetail]').first().waitFor()
  assert.ok(await page.locator('#view-tasks.on .decision [data-act=decide]').count())
  assert.deepEqual(errors,[])
  console.log('PASS',width,height,'五岗位对话简报、首页底部对话框、滚动与输入、五种机构范围、银保归因、预算变动、任务中心决策')
 }finally{await page.close()}
}
;(async()=>{
 const browser=await chromium.launch(fs.existsSync(chrome)?{executablePath:chrome}:{})
 try{await Promise.all([run(browser,1440,900),run(browser,390,844)])}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
