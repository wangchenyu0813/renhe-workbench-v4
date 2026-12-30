// node qa/hierarchy.cjs [path/to/index.html | http://localhost:PORT/index.html]
const assert = require('node:assert/strict')
const path = require('node:path')
const {pathToFileURL} = require('node:url')
const fs = require('node:fs')
const os = require('node:os')
let pw
try { pw = require('playwright') } catch { pw = require(path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')) }
const base = process.argv[2] || path.resolve(__dirname, '../index.html')
const url = (/^(https?:|file:)\/\//.test(base) ? base : pathToFileURL(path.resolve(base)).href).split('#')[0]
const executablePath = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

async function test(browser, mobile) {
  const viewport=mobile?{width:390,height:844}:{width:Number(process.env.W||1440),height:Number(process.env.H||900)}
  const page=await browser.newPage({viewport,serviceWorkers:'block'})
  page.setDefaultTimeout(4500)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  const one=s=>page.locator(s).first()
  const card=one('[data-board=review] .rh-open')
  const back=one('#crumb [data-go="#/workbench"]')
  const id='T-2611-0081'
  const assertReview=async()=>{
    await one('#view-review.on .rdesk').waitFor()
    assert.match(new URL(page.url()).hash,/^#\/review(?:\/T-2611-0081)?$/)
    assert.equal(await page.locator('#nav [data-nav=workbench].on').count(),1)
    assert.ok((await one('#view-review .rqi.on').textContent()).includes(id))
    assert.match((await one('#crumb').textContent()).replace(/\s/g,''),/工作台.*审核台.*T-2611-0081/)
    await back.click()
    await one('#view-workbench.on [data-board=review] .rh-open').waitFor()
    assert.equal(new URL(page.url()).hash,'#/workbench')
  }
  try {
    await page.goto(url+'#/workbench')
    await card.waitFor()
    assert.equal(await page.locator('[data-nav=review]').count(),0,'一级菜单仍有审核台')
    assert.ok((await card.textContent()).includes('审核台'))
    await card.click()
    await assertReview()
    if(!mobile){
      await page.goto(url+'#/review/'+id)
      await page.reload()
      await assertReview()
      assert.equal(await page.locator('#nav [data-nav=tasks],#nav [data-nav=cockpit],#nav [data-nav=data]').count(),0)
      await one('#view-workbench.on .rh-open[data-go="#/workbench/cockpit"]').click()
      assert.equal(await page.locator('#nav [data-nav=workbench].on').count(),1)
      await back.waitFor()
      assert.match((await one('#crumb').textContent()).replace(/\s/g,''),/工作台.*经营驾驶舱/)
      await back.click()
      await card.waitFor()
      await one('.sidebar .new').click()
      await one('.rhp-task-center[data-go="#/tasks"]').click()
      await one('#view-tasks.on [data-go="#/review/'+id+'"]').click()
      await assertReview()
      await one('#roleSeg [data-job-toggle]').click()
      await one('#roleSeg [data-role=cfg]').click()
      await one('#view-home.on #rh-home-input').waitFor()
      await one('#nav [data-nav=workbench]').click()
      await one('#view-workbench.on .rh-open').waitFor()
      if(await card.isVisible() && await card.isEnabled()){
        await card.click()
        await one('#view-review.on .guard').waitFor()
      }
      await page.goto(url+'#/review/'+id)
      await one('#view-review.on .guard').waitFor()
      assert.equal(await page.locator('#view-review .rdesk').count(),0)
    }
    assert.deepEqual(errors,[])
    console.log('PASS',viewport,mobile?'手机审核台卡片与面包屑返回':'审核台和经营驾驶舱归属、深链刷新、首页经任务中心转入、AI 运营负责人权限')
  }finally{await page.context().close()}
}
;(async()=>{
  const browser=await pw.chromium.launch(fs.existsSync(executablePath)?{executablePath}:{})
  try{for(const mobile of [false,true])await test(browser,mobile)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
