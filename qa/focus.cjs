const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const url=pathToFileURL(path.resolve(process.argv[2]||'index.html')).href
const chrome=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const paths=[
 ['mgr','公司总经理','#/workbench/family/ops/overview','#view-workbench.on .fo-tiles'],
 ['channel','渠道负责人','#/workbench/channel/diagnose','#view-workbench.on [data-chx-field=c]'],
 ['product','产品经理','#/workbench/product/design','#view-workbench.on [data-pdx-field=provider]'],
 ['biz','理赔审核员','#/review/T-2611-0081','#view-review.on .rdesk'],
 ['cfg','AI 运营负责人','#/builder/B6/5','#view-builder.on .gate']
]
async function run(browser,width,height){
 const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
 const errors=[]
 page.setDefaultTimeout(5000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 const home=page.locator('#view-home.on')
 const role=page.locator('.topright [data-job-toggle]')
 const daily=home.locator('.rhh-question .rhh-daily')
 const reply=page.locator('#view-chat.on #thread .rhh-brief-answer')
 const main=reply.locator('.rhh-primary')
 async function checkRole(label){
  await role.waitFor()
  assert.equal((await role.innerText()).trim(),label,width+' 当前岗位')
  assert.equal(await page.locator('.view.on .guard').count(),0,label+' 权限异常')
  assert.deepEqual(errors,[],width+' '+label)
 }
 async function checkHome(label){
  await home.waitFor()
  await checkRole(label)
  assert.equal(new URL(page.url()).hash,'#/home',label+' 首页地址')
  assert.equal(await home.locator('.rhh-stat,.rhh-quick,.rhh-ideas,.rhh-brief,.rhh-tools').count(),0,label+' 首页移除旧简报和工作台入口')
  const prompts=home.locator('.rhh-question button:visible')
  assert.equal(await prompts.count(),4,label+' 首页显示四个推荐问题')
  assert.match(await prompts.first().innerText(),/今日\s*AI\s*简报/,label+' 简报应排在第一位')
  assert.equal(await daily.count(),1)
 }
 async function openDaily(label){
  await daily.click()
  await main.waitFor()
  assert.equal(new URL(page.url()).hash,'#/chat',label+' 在对话里查看简报')
  await checkRole(label)
  assert.equal(await reply.locator('.rhh-stat').count(),3,label+' 简报指标')
  assert.equal(await main.count(),1,label+' 简报只保留一个主要操作')
  assert.ok((await main.innerText()).trim(),label+' 主要操作需要明确的文字说明')
  assert.match(await reply.locator('.rhh-secondary').innerText(),/简报详情/)
 }
 try{
  await page.goto(url)
  for(const [id,label,route,selector] of paths){
   await role.click()
   await page.locator('#roleSeg [data-role="'+id+'"]').click()
   await page.locator('#roleSeg [data-role="'+id+'"][aria-pressed=true]').waitFor({state:'attached'})
   await checkHome(label)
   await openDaily(label)
   await main.click()
   await page.locator(selector).first().waitFor()
   assert.equal(new URL(page.url()).hash.split('?')[0],route,label+' 主操作目的地')
   await checkRole(label)
   if(route.endsWith('/diagnose'))assert.equal(await page.locator(selector).inputValue(),'0',label+' 应直接进入银保分析')
   if(width>1020)await page.locator('.sidebar .new').click()
   else {
    await page.goBack()
    await main.waitFor()
    await page.goBack()
   }
   await checkHome(label)
  }
  console.log('PASS',width,height,'五岗位首页推荐问题、对话简报主操作、业务页面与岗位保持、'+(width>1020?'新对话':'浏览器后退')+'返回首页')
 }catch(err){
  console.error(width,height,page.url(),errors)
  throw err
 }finally{await page.close()}
}
;(async()=>{
 const browser=await chromium.launch(fs.existsSync(chrome)?{executablePath:chrome}:{})
 try{await Promise.all([run(browser,1440,900),run(browser,390,844)])}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
