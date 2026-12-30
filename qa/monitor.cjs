const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const file=pathToFileURL(path.resolve(process.argv[2]||'index.html')).href
const chrome=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const monitor='#/platform/monitor',detail=monitor+'/trace/'
const id='TR-261126-0081',failed=id+'-A1'
// One known business trace per employee, in order RA-1001 through RA-1012.
const samples=['0081','0077','PD-0260','0072','0070','0074','FIN-1236','REG-0009','BI-1125','0055','0063','QT-0257']
const route=u=>new URL(u).hash.split('?')[0]
const stepOf=u=>new URLSearchParams(new URL(u).hash.split('?')[1]).get('step')
async function run(browser,width,height){
 const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',acceptDownloads:true,serviceWorkers:'block'})
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,200))})
 await page.route(/^https?:/i,r=>{errors.push('意外联网 '+r.request().url());return r.abort()})
 page.setDefaultTimeout(6000)
 const view=page.locator('#view-platform.on')
 const agent=view.locator('#rt-agent'),status=view.locator('#rt-status'),search=view.locator('#rt-search')
 const io=view.locator('#rt-io')
 const row=ref=>view.locator('button[data-trace="'+ref+'"]').first()
 const goto=async hash=>{await page.goto(file+hash);await view.waitFor()}
 async function change(role){
  await page.locator('[data-job-toggle]').click()
  await page.locator('#roleSeg [data-role="'+role+'"]').click()
  await page.locator('#roleSeg [data-role="'+role+'"][aria-pressed=true]').waitFor({state:'attached'})
  await page.locator('#view-home.on').waitFor()
 }
 async function checkRows(present,absent=[]){
  for(const ref of present)await row(ref).waitFor({state:'visible'})
  for(const ref of absent)await row(ref).waitFor({state:'hidden'})
 }
 async function filter(){
  await agent.waitFor()
  assert.equal(route(page.url()),monitor)
  assert.equal(await view.locator('.guard').count(),0)
  await status.selectOption('')
  await search.fill('')
  const options=await agent.locator('option').evaluateAll(opts=>opts.map(o=>o.value).filter(Boolean))
  assert.deepEqual(options.sort(),samples.map((_,i)=>'RA-'+(1001+i)))
  for(const [index,key] of samples.entries()){
   await agent.selectOption('RA-'+(1001+index))
   const ref='TR-261126-'+key
   await checkRows([ref],[index===0?'TR-261126-0074':id])
  }
  await agent.selectOption('')
  const success='TR-261126-BI-1125'
  for(const [value,ref] of [['ok',success],['error',failed],['review',id]]){
   await status.selectOption(value)
   await checkRows([ref],[id,failed,success].filter(x=>x!==ref))
  }
  await status.selectOption('')
  await search.fill('image.read')
  await checkRows([id,failed],['TR-261126-0074',success])
  await search.fill('T-2611-0081')
  await checkRows([id,failed],['TR-261126-0079'])
  await status.selectOption('review')
  await checkRows([id],[failed])
 }
 async function checkIO(){
  for(const part of ['.rt-input','.rt-output']){
   const panel=io.locator(part).first()
   await panel.waitFor()
   assert.ok((await panel.innerText()).trim(),part+' 缺少内容')
  }
 }
 async function timeoutStep(){
  await checkIO()
  assert.equal(stepOf(page.url()),'n4')
  assert.match(await io.innerText(),/image\.read/i)
  assert.match(await io.innerText(),/超时/)
 }
 async function step(key){
  await view.locator('button[data-step="'+key+'"]').first().click()
  await page.waitForURL(u=>route(u)===detail+id&&stepOf(u)===key)
  await checkIO()
 }
 async function checkExport(){
  const [download]=await Promise.all([page.waitForEvent('download'),view.locator('[data-rt=export]').first().click()])
  const trace=JSON.parse(fs.readFileSync(await download.path(),'utf8').replace(/^\uFEFF/,''))
  await download.delete()
  assert.equal(trace.id,id)
  assert.ok(Array.isArray(trace.nodes)&&trace.nodes.length>=13,'必须导出整个调用链')
  const nodes=new Map(trace.nodes.map(n=>[n.id,n]))
  assert.equal(nodes.size,trace.nodes.length,'节点 ID 重复')
  for(const node of trace.nodes){
   for(const field of ['input','output'])assert.ok(Object.hasOwn(node,field),node.id+' 缺少 '+field)
   if(node.parent)assert.ok(nodes.has(node.parent),'缺少父节点 '+node.parent)
  }
  assert.equal(nodes.get('n4').status,'error')
  assert.equal(nodes.get('n4').tool,'image.read')
  assert.equal(nodes.get('n6').status,'ok')
  assert.equal(nodes.get('n6').meta.retryOf,'n4')
  assert.equal(nodes.get('n11').type,'generation')
  assert.ok(nodes.get('n11').model)
 }
 async function inspectSteps(){
  await goto(detail+id)
  await io.locator('[data-jump=n4]').first().click()
  await timeoutStep()
  await io.locator('[data-jump=n6]').click()
  await page.waitForURL(u=>stepOf(u)==='n6')
  await view.locator('[data-mode=tool]').click()
  assert.equal(await view.locator('[data-step]').count(),4)
  await view.locator('[data-mode=error]').click()
  assert.equal(await view.locator('[data-step]').count(),1)
  await timeoutStep()
  await view.locator('[data-mode=all]').click()
  await step('n11')
  await io.locator('.rt-ref[data-jump=n7]').click()
  assert.match(await io.innerText(),/知识检索/)
  await io.locator('[data-rt=json]').click()
  assert.ok(JSON.parse(await io.locator('.rt-output pre').first().innerText()))
  await view.locator('[data-rt=play]').click()
  await page.waitForURL(u=>stepOf(u)==='n8')
  await view.locator('[data-rt=play]').click()
  await view.locator('[data-rt=before]').click()
  await page.waitForURL(u=>stepOf(u)==='n7')
  await view.locator('.rt-back').click()
  await view.locator('#rt-tool').selectOption('image.read')
  await row(id).click()
  await timeoutStep()
  await view.locator('.rt-back').click()
  await view.locator('#rt-tool').waitFor()
  assert.equal(await view.locator('#rt-tool').inputValue(),'image.read')
  await view.locator('[data-rt=reset]').first().click()
  await page.waitForURL(u=>u.hash===monitor)
 }
 async function trace(){
  await row(id).click()
  await io.waitFor()
  assert.equal(route(page.url()),detail+id)
  await step('n4')
  await timeoutStep()
  await page.reload()
  await timeoutStep()
  await step('n6')
  assert.match(await io.locator('.rt-output').first().innerText(),/字段数|46|T1aN0M0/)
  await step('n11')
  assert.match(await io.locator('.rt-input').first().innerText(),/重疾理赔初审|结构化请求|引用材料/)
  assert.match(await io.locator('.rt-output').first().innerText(),/15\s*万|银行账户/)
  await checkExport()
  await view.locator('[data-rt=session]').first().click()
  await page.locator('[data-sibling="'+failed+'"]').first().click()
  await page.waitForURL(u=>route(u)===detail+failed)
  await io.waitFor()
  assert.equal(await view.locator('.guard').count(),0)
 }
 try{
  await page.goto(file)
  await inspectSteps()
  for(const role of ['mgr','cfg']){
   await change(role)
   await goto(monitor)
   await filter()
   await trace()
   await goto(monitor+'/overview')
   await view.locator('.pfmon').first().waitFor()
   assert.deepEqual(errors,[])
  }
  await change('product')
  await goto(detail+id+'?step=n4')
  await view.locator('.guard').waitFor()
  assert.equal(await io.count(),0)
  assert.equal(await view.locator('[data-rt=export]').count(),0)
  assert.deepEqual(errors,[])
  console.log('PASS',width,height,'数字员工监控、12 位员工日志、状态与搜索、失败重试、模型输入输出、刷新、完整 JSON、同会话、总览和权限，无联网或页面错误')
 }catch(err){
  console.error(width,height,page.url(),errors)
  throw err
 }finally{await page.close()}
}
;(async()=>{
 const browser=await chromium.launch(fs.existsSync(chrome)?{executablePath:chrome}:{})
 try{await Promise.all([run(browser,1440,900),run(browser,390,844)])}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
