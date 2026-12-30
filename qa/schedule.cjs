// node qa/schedule.cjs [path/to/index.html | http://localhost:PORT/index.html]
const assert = require('node:assert/strict')
const path = require('node:path')
const {pathToFileURL} = require('node:url')
const fs = require('node:fs')
const os = require('node:os')
let pw
try { pw = require('playwright') } catch { pw = require(path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')) }
const base = process.argv[2] || path.resolve(__dirname,'../index.html')
const url = /^(https?:|file:)\/\//.test(base) ? base : pathToFileURL(path.resolve(base)).href
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const jobs = {
  mgr:['公司总经理',/经营简报/,/新单保费达成/],
  channel:['渠道负责人',/银保网点/,/银保渠道达成/],
  product:['产品经理',/家庭保障需求/,/家庭客群/],
  biz:['理赔审核员',/理赔临期/,/理赔样例/],
  cfg:['AI 运营负责人',/数字员工评测/,/团险保全/]
}

async function test(browser,viewport){
  const page = await browser.newPage({viewport,serviceWorkers:'block'})
  page.setDefaultTimeout(5000)
  const errors = [], unexpected = []
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
  await page.route('https://**/*',route=>{
    if(new URL(route.request().url()).origin!==new URL(url).origin) {
      unexpected.push(route.request().url())
      return route.abort()
    }
    return route.continue()
  })
  const el=s=>page.locator(s).first()
  const click=s=>el(s).click()
  const text=s=>el(s).innerText()
  const field=k=>el('.rht-editor [name="'+k+'"]')
  const rows=page.locator('#view-schedule.on .rht-item')
  const first=s=>rows.first().locator(s).first()
  const done=()=>click('#rh-modal[open] .primary')
  async function load(role,hash='#/schedule'){
    const u=new URL(url)
    u.searchParams.set('role',role)
    u.hash=hash
    await page.goto(u.href)
    await el('#view-schedule.on .rht-head').waitFor()
    assert.ok((await text('.rht-head')).includes(jobs[role][0]),'岗位不匹配 '+role)
    assert.equal(await el('#nav [data-nav="schedule"].on').count(),1)
    assert.equal(await el('#composer').isVisible(),false)
  }
  async function fit(){
    const over=await page.locator('.rht-wrap,.rht-item,#rh-modal[open]').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1 || n.getBoundingClientRect().right>innerWidth+1).map(n=>n.className))
    assert.deepEqual(over,[],'定时任务存在横向溢出')
  }
  try {
    for(const [role,[,initial,preview]] of Object.entries(jobs)){
      await load(role)
      assert.equal(await rows.count(),3)
      assert.match(await first('strong').innerText(),initial)
      assert.match(await text('.rht-tabs [data-go="#/schedule/records"]'),/0$/)
      await fit()
      await first('[data-rht=trial]').click()
      assert.match(await text('#rh-modal .rht-paper b'),preview)
      assert.match(await text('#rh-modal .rht-tip'),/未对外发送/)
      await done()
      assert.match(await text('.rht-tabs [data-go="#/schedule/records"]'),/1$/)
    }
    // A link from home must open an editable proposal, never create a task silently.
    await load('mgr','#/schedule/new?q='+encodeURIComponent('每周五下午三点半分析渠道产能，发送到企业微信'))
    assert.equal(await field('freq').inputValue(),'week')
    assert.equal(await field('day').inputValue(),'5')
    assert.equal(await field('time').inputValue(),'15:30')
    assert.equal(await field('output').inputValue(),'1')
    assert.equal(await field('staff').inputValue(),'10')
    assert.equal(await rows.count(),3)
    await fit()
    await done()
    assert.equal(await rows.count(),4)
    assert.match(await first('.rht-cycle').innerText(),/每周五 15:30/)
    const toggle=first('[data-rht=toggle]')
    await toggle.click()
    assert.equal(await toggle.getAttribute('aria-checked'),'false')
    await first('.rht-ops [data-rht=edit]').click()
    const title='银保月度复盘'
    await field('name').fill(title)
    await field('freq').selectOption('month')
    await field('day').selectOption('0')
    await field('time').fill('16:45')
    await field('output').selectOption('2')
    await field('staff').selectOption('8')
    await done()
    await page.reload()
    assert.equal(await first('strong').textContent(),title)
    assert.match(await first('.rht-cycle').innerText(),/每月末 16:45/)
    assert.equal(await toggle.getAttribute('aria-checked'),'false')
    await toggle.click()
    assert.equal(await toggle.getAttribute('aria-checked'),'true')
    await first('[data-rht=flow]').click()
    assert.equal(await page.locator('#rh-modal .rht-node').count(),3)
    await done()
    assert.match(await text('#rh-modal .rht-result'),/经营分析 · 邮件预览/)
    await click('#rh-modal [data-go="#/schedule/records"]')
    await el('.rht-tabs [data-go="#/schedule/records"][aria-pressed=true]').waitFor()
    assert.equal(await rows.count(),2)
    await fit()
    await first('[data-rht=result]').click()
    assert.equal(await text('#rh-modal .rht-result h3'),title)
    await done()
    // The same browser must not leak a customized task or run across jobs or organizations.
    await load('channel')
    assert.equal(await rows.count(),3)
    assert.ok(!(await text('.rht-list')).includes(title))
    await load('mgr')
    assert.equal(await rows.count(),4)
    if(viewport.width>1000){
      for(const [scope,n] of [['江苏分公司',3],['全公司',4]]){
        await click('#wsName')
        await click('#wsMenu [data-ws="'+scope+'"]')
        assert.ok((await text('.rht-head')).includes(scope))
        assert.equal(await rows.count(),n)
      }
    }
    await first('.rht-ops [data-rht=edit]').click()
    await click('[data-rht=remove]')
    await click('[data-rht=confirm]')
    assert.equal(await rows.count(),3)
    assert.match(await text('.rht-tabs [data-go="#/schedule/records"]'),/2$/)
    await el('.rht-prompt input').fill('工作日 8 点半汇总续期风险清单')
    await click('.rht-prompt button')
    assert.equal(await field('freq').inputValue(),'work')
    assert.equal(await field('time').inputValue(),'08:30')
    assert.equal(await field('staff').inputValue(),'1')
    await click('.rht-footer [data-rh=dismiss]')
    assert.equal(await rows.count(),3)
    // The morning briefing is a local, scoped plan. Opening the editor never subscribes implicitly.
    const morning=()=>page.evaluate(()=>rhMorningPlan())
    const setup=async()=>{
      await page.evaluate(()=>rhMorningSetup())
      await field('name').waitFor()
      assert.equal(await field('name').inputValue(),'AI 经营晨报')
    }
    assert.equal(await morning(),null)
    await setup()
    assert.equal(await morning(),null)
    assert.equal(await field('freq').inputValue(),'work')
    assert.equal(await field('time').inputValue(),'08:00')
    await fit()
    await done()
    const subscription=await morning()
    assert.equal(subscription.enabled,true)
    assert.equal(subscription.label,'工作日 08:00')
    assert.equal(await rows.count(),4)
    await first('[data-rht=trial]').click()
    assert.equal(await text('#rh-modal .rht-paper b'),'AI 经营晨报')
    assert.ok((await text('#rh-modal .rht-paper p')).length>=8)
    assert.equal(await el('#rh-modal .rht-paper button').getAttribute('data-go'),'#/home/morning')
    await done()
    await load('mgr',subscription.href)
    await field('time').fill('07:30')
    await field('enabled').selectOption('0')
    await fit()
    await done()
    assert.equal(await rows.count(),4)
    assert.equal((await morning()).enabled,false)
    await load('channel')
    assert.equal(await morning(),null)
    await load('mgr')
    if(viewport.width>1000){
      await click('#wsName')
      await click('#wsMenu [data-ws="江苏分公司"]')
      assert.equal(await morning(),null)
      await click('#wsName')
      await click('#wsMenu [data-ws="全公司"]')
    }
    assert.equal((await morning()).time,'07:30')
    await setup()
    assert.equal(await field('enabled').inputValue(),'0')
    await click('[data-rht=remove]')
    await click('[data-rht=confirm]')
    assert.equal(await morning(),null)
    assert.equal(await rows.count(),3)
    assert.deepEqual(errors,[])
    assert.deepEqual(unexpected,[])
    console.log('PASS',viewport,'定时任务 · 五岗位预置和试运行、计划草稿、口语时间、编辑、启停、工作流、记录、AI 经营晨报订阅、隔离及删除')
  } finally { await page.context().close() }
}
;(async()=>{
  const browser=await pw.chromium.launch(fs.existsSync(chrome)?{executablePath:chrome}:{})
  try{
    for(const vp of [{width:Number(process.env.W||1440),height:Number(process.env.H||900)},{width:375,height:812}])await test(browser,vp)
  } finally { await browser.close() }
})().catch(e=>{console.error(e);process.exitCode=1})
