const {chromium}=require('playwright')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('url')
const url=pathToFileURL(path.resolve(process.argv[2]||'index.html')).href
const roles={mgr:'公司总经理',channel:'渠道负责人',product:'产品经理',biz:'理赔审核员',cfg:'AI 运营负责人'}
const names=/黄总|张晓|李敏|林经理|陈总/
const chrome=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
async function run(b,w){
 const page=await b.newPage({viewport:{width:w,height:861},reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 page.setDefaultTimeout(4600)
 const one=s=>page.locator(s).first()
 const go=async h=>{await page.goto(url+'#/'+h);await page.waitForTimeout(60)}
 const click=s=>one(s).click()
 const has=async(s,t)=>{await one(s).waitFor();assert.ok((await one(s).innerText()).includes(t),s+' '+t)}
 const change=async k=>{await click('[data-job-toggle]');await click('#roleSeg [data-role="'+k+'"]');await one('#view-home.on #rh-home-input').waitFor();assert.equal(await one('[data-job-toggle] b').textContent(),roles[k])}
 const sidebar=async()=>{if(!await one('.sidebar').isVisible())await click('.topbar [data-rh=sidebar]')}
 const checkMenu=async k=>{
  const allowed=['mgr','cfg'].includes(k)
  const group=page.locator('#nav .rhp-group').filter({has:page.locator('summary',{hasText:/智枢\s*AI\s*中台/})})
  const monitor='[data-nav="platform/monitor"]'
  assert.equal(await group.count(),1)
  assert.doesNotMatch(await one('#nav').textContent(),/智能体监控/)
  assert.equal(await page.locator('#nav '+monitor).count(),allowed?1:0,k+' 监控入口数量或权限')
  assert.equal(await group.locator(monitor).count(),allowed?1:0,k+' 监控应属于智枢 AI 中台')
  if(!allowed)return
  assert.equal((await group.locator(monitor).textContent()).trim(),'数字员工监控')
  await sidebar()
  if(!await group.locator(monitor).isVisible())await group.locator('summary').click()
  await group.locator(monitor).click()
  await one('#view-platform.on #rt-agent').waitFor()
  assert.equal(new URL(page.url()).hash.split('?')[0],'#/platform/monitor')
  assert.equal(await group.locator(monitor+'.on').count(),1)
  assert.match(await one('#crumb').textContent(),/数字员工监控/)
  await has('#view-platform.on .rt-pagehead','数字员工监控')
  await go('home')
 }
 const check=async id=>{
  const out=await page.evaluate(()=>[...document.querySelectorAll('.topbar,.rhh,.rhh-inner,.rhh-welcome,.rhh-question,.rhh-question button,.rhh-bar,.rhcpt-root,.rhcpt-metrics,.rhcpt-panels,.rhcpt-end')].filter(e=>e.clientWidth>0&&e.scrollWidth-e.clientWidth>2).map(e=>[e.className,e.scrollWidth-e.clientWidth]))
  assert.deepEqual(out,[],w+' '+id+' layout '+JSON.stringify(out))
  assert.doesNotMatch(await page.locator('body').innerText(),names)
 }
 try{
  await page.goto(url)
  await one('#rh-home-input').waitFor()
  assert.equal(await page.locator('#nav [data-nav]').count(),12)
  assert.equal(await page.locator('.sidebar [data-act=help],.sidebar .user,[data-act=rolecycle]').count(),0)
  assert.equal(await page.locator('.sidebar .sidebottom [data-act=settings]').count(),1)
  await click('.topright [data-act=help]')
  await has('#drawer.on','产品全景');await click('.rhp-map details:last-of-type summary')
  assert.equal(await page.locator('#drawer.on [data-go="#/platform/monitor"]').count(),1)
  await has('#drawer.on [data-go="#/platform/monitor"]','数字员工监控')
  await page.keyboard.press('Escape')
  await click('[data-job-toggle]')
  assert.equal(await page.locator('#rhp-options button').count(),5)
  await page.keyboard.press('Escape')
  for(const k of Object.keys(roles)){
   await change(k)
   await has('[data-job-toggle]',roles[k])
   await checkMenu(k)
   assert.equal(await page.locator('#view-home.on :is(.rhh-quick,.rhh-stat,.rhh-ideas)').count(),0)
   assert.equal(await page.locator('#view-home.on .rhh-question button:visible').count(),4)
   assert.equal(await page.locator('#nav [data-nav="platform/gateway"]').count(),['mgr','cfg'].includes(k)?1:0)
   for(const width of (w<500?[320,375,390,768]:[1024,1280,1512,1920])){
    await page.setViewportSize({width,height:861})
    await check(k+' / '+width)
    const visible=await page.locator('#view-home.on .rhh-question button').evaluateAll(buttons=>buttons.filter(button=>{
     const rect=button.getBoundingClientRect()
     return button.contains(document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2))
    }).length)
    assert.equal(visible,4,k+' / '+width+' 首页推荐问题被遮挡')
   }
   await page.setViewportSize({width:w,height:861})
   await click('#view-home.on .rhh-question button:not(.rhh-daily)')
   await one('#view-chat.on #thread .amsg .acts [data-go]').waitFor()
   await click('#thread .amsg .acts [data-go]')
   await page.waitForTimeout(120)
   assert.equal(await page.locator('.view.on .guard').count(),0)
   assert.ok(!page.url().endsWith('#/chat'))
   await go('home')
   await sidebar()
   await click('#nav [data-nav=workbench]')
   await click('#view-workbench.on .rh-open')
   await one('#view-workbench.on .rh-open').waitFor({state:'hidden'})
   await one('#view-workbench.on,#view-review.on').waitFor()
   assert.equal(await page.locator('.view.on .guard').count(),0,k+' 工作台访问异常')
   await check('board '+k)
   await go('platform/cap')
   await has('#view-platform .mhead','能力市场')
   await click('.pfagent[data-act=rhSkill]')
   await has('#drawer.on','适用场景')
   await page.keyboard.press('Escape')
   await go('tasks')
   await has('#view-tasks.on','任务中心')
   await go('workbench/cockpit')
   assert.equal(await page.locator('.view.on .guard').count(),['biz','cfg'].includes(k)?1:0)
  }
  await change('mgr')
  await click('#view-home.on .rhh-daily')
  await page.locator('#view-chat.on .rhh-brief-answer .rhh-stat').nth(1).click()
  await one('[data-cpt-metric=renew][aria-pressed=true]').waitFor()
  await click('[data-cpt-months="3"]')
  assert.equal(await page.locator('.rhcpt-month').count(),3)
  await click('[data-cpt-group="苏州分公司"]')
  await has('#wsName','苏州分公司');await has('#rhcpt-content','93.1')
  await click('[data-cpt-metric=rate]')
  await click('[data-cpt-save]')
  await go('workbench/results');await has('.rh-results','经营驾驶舱')
  await go('home')
  await click('[data-hact=agents]');await click('[data-hact=choose]')
  await one('[data-hact=clear-agent]').waitFor()
  await click('[data-hact=clear-agent]')
  await one('#rh-home-input').fill('每周一上午九点汇总各渠道费用率')
  await one('#rh-home-input').press('Enter')
  await click('#thread [data-act=scheduleDraft]')
  await one('.rht-editor').waitFor()
  assert.equal(await one('.rht-editor [name=freq]').inputValue(),'week')
  await page.keyboard.press('Escape')
  await change('product')
  assert.doesNotMatch(await one('#hist').textContent(),/各渠道费用率/)
  await change('mgr')
  assert.match(await one('#hist').textContent(),/各渠道费用率/)
  assert.deepEqual(errors,[])
  console.log('PASS',w,'五岗位首页、称谓、推荐提问与办理、侧栏工作台、数字员工监控单一入口及权限、能力市场、驾驶舱、机构切换、保存、对话转定时任务、岗位隔离')
 }catch(e){console.error(page.url(),errors);throw e}finally{await page.close()}
}
;(async()=>{
 assert.ok(!names.test(fs.readFileSync(process.argv[2]||'index.html','utf8')),'角色出现姓名')
 const b=await chromium.launch(fs.existsSync(chrome)?{executablePath:chrome}:{})
 try{await Promise.all([run(b,1440),run(b,390)])}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

