// Run with node qa/brands.cjs [path/to/index.html]
const {chromium} = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {pathToFileURL} = require('node:url')

const url = pathToFileURL(path.resolve(process.argv[2] || path.join(__dirname, '../index.html'))).href
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const scenes = ['经营驾驶舱','渠道经营','续期管理','智能客服','仁和家运营','产品设计','智能核保','智能理赔','资负联动']
const platforms = ['知衡数据平台','知典知识平台','智枢AI中台']
const compact = text => text.replace(/[\s\p{P}]+/gu, '')
const oldNames = /仁和工作|仁和\s*AI\s*工作台|仁和智脑|问智脑|仁和知识库|核保辅助工作台|理赔审核工作台/

async function check(browser) {
  const page = await browser.newPage({viewport:{width:1512,height:900},reducedMotion:'reduce',serviceWorkers:'block'})
  const errors = []
  page.setDefaultTimeout(6000)
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0,200)) })
  await page.route(/^https?:/i, route => {
    errors.push(route.request().url())
    return route.abort()
  })

  const text = async selector => compact(await page.locator(selector).innerText())
  const checkView = async selector => {
    await page.locator(selector).first().waitFor()
    const route = new URL(page.url()).hash
    assert.equal(await page.locator('.view.on .guard').count(),0,route + ' 无法访问')
    assert.doesNotMatch(await page.locator('body').innerText(),oldNames,route + ' 仍显示旧产品名')
  }
  const search = async (key, name, destination, selector) => {
    await page.locator('#searchInput').fill(key)
    const result = page.locator('#gsr.on [data-go="#/' + destination + '"]').filter({hasText:name}).first()
    await result.waitFor()
    assert.doesNotMatch(await result.innerText(),oldNames,key + ' 的搜索结果仍显示旧名')
    await result.click()
    await page.waitForURL(u => u.hash.split('?')[0] === '#/' + destination)
    await page.locator('#gsr.on').waitFor({state:'hidden'})
    await checkView(selector)
  }

  try {
    await page.goto(url + '#/home')
    await checkView('#view-home.on #rh-home-input')
    assert.match(await page.title(),/仁和知行/)
    assert.match(await text('.sidebar .brand'),/仁和知行/)
    assert.match(await text('[data-job-toggle]'),/公司总经理/)
    assert.match(await text('body'),/个人智能体/)
    const nav = await text('#nav')
    for (const platform of platforms) assert.ok(nav.includes(platform),'侧栏缺少 ' + platform)

    await page.locator('#nav [data-nav="workbench"]').click()
    await checkView('#view-workbench.on .rh-cardtitle strong')
    const cards = page.locator('#view-workbench.on .rh-cardtitle strong:visible')
    const labels = (await cards.allInnerTexts()).map(name => name.trim())
    for (const name of scenes) assert.equal(labels.filter(v => v === name).length,1,'场景名称应唯一显示 ' + name)
    await cards.filter({hasText:/^智能理赔$/}).click()
    await checkView('#view-review.on .rdesk')
    assert.match(new URL(page.url()).hash,/^#\/review(?:\/|$)/)
    assert.match(await text('#crumb'),/智能理赔.*审核台/)

    for(const [id, name] of [['0070','智能核保'],['0072','智能客服'],['0077','续期管理'],['0074','保全']]){
      await page.goto(url+'#/review/T-2611-'+id)
      await page.locator('#crumb').filter({hasText:'T-2611-'+id}).waitFor()
      const crumb=await text('#crumb')
      assert.ok(crumb.includes('审核台')&&!crumb.includes('智能理赔'),id+' 误标为理赔')
      if(name!=='保全')assert.ok(crumb.includes(name),id+' 面包屑缺少 '+name)
    }
    await page.locator('.topright [data-act=help]').click()
    await page.waitForSelector('#drawer.on .rhp-map')
    assert.deepEqual(await page.locator('.rhp-scenes button').allTextContents(),scenes)
    assert.deepEqual(await page.locator('.rhp-suites section>div button').allTextContents(),['指标中心','数据服务','数据质量','指标语义','企业知识库','业务规则库','专业知识库','知识图谱','模型服务','智能体','智能工作流','AI 评测'])
    await page.locator('.rhp-suites button').filter({hasText:'业务规则库'}).click()
    await checkView('#view-kb.on .artlist')
    assert.deepEqual(await page.locator('.typebar .opt').allTextContents(),['全部','制度','规则','流程'])
    await page.locator('.rhp-library-tabs button').filter({hasText:'专业知识库'}).click()
    await page.waitForURL(u=>u.hash.includes('lib=expert'))
    await page.locator('.typebar .opt').filter({hasText:'条款解读'}).waitFor()
    assert.ok((await page.locator('.typebar .opt').allTextContents()).includes('条款解读'))
    await search('知衡','知衡','workbench/metrics','#view-workbench.on .rhmt-root')
    assert.match((await text('#crumb')) + (await text('#view-workbench.on')),/知衡/)
    await search('知典','知典','kb','#view-kb.on .mhead')
    assert.match(await text('#view-kb.on'),/知典/)
    await search('智枢','智枢','agents','#view-agents.on .mhead')
    await search('仁和知识库','知典','kb','#view-kb.on .mhead')
    await search('核保辅助','智能核保','workbench/underwrite','#view-workbench.on .rh-heading')
    assert.match(await text('#view-workbench.on .rh-heading'),/智能核保/)

    await page.goto(url + '#/platform/eval')
    await checkView('#view-platform.on .mhead')
    assert.match(await text('#crumb'),/智枢.*AI评测/)
    assert.deepEqual(errors,[])
    console.log('PASS 仁和知行 · 个人智能体、九个场景、三大平台、审核台、名称检索和旧名跳转，全程离线')
  } finally {
    await page.context().close()
  }
}

;(async()=>{
  const browser = await chromium.launch(fs.existsSync(chrome) ? {executablePath:chrome} : {})
  try { await check(browser) } finally { await browser.close() }
})().catch(e => { console.error(e); process.exitCode = 1 })
