// node qa/regression.cjs [path/to/index.html | https://example/#/review/T-2611-0081]
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const fs = require('node:fs')
const os = require('node:os')
let pw
try { pw = require('playwright') } catch { pw = require(path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')) }
const base = process.argv[2] || path.resolve(__dirname,'../index.html')
const url = (/^(https?:|file:)\/\//.test(base) ? base : pathToFileURL(path.resolve(base)).href).split('#')[0]
const initial = 'review/T-2611-0081'
const executablePath = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
;(async()=>{
 const browser=await pw.chromium.launch(fs.existsSync(executablePath)?{executablePath}:{})
 const page=await browser.newPage({viewport:{width:Number(process.env.W||1560),height:Number(process.env.H||1180)},serviceWorkers:'block'})
 const errors=[], visited = new Set(), views = new Set()
 const validation = []
 let current = initial
 page.setDefaultTimeout(4000)
 page.on('pageerror',err=>errors.push([current,err.message]))
 page.on('console',msg=>{if(msg.type()==='error'&&!msg.text().startsWith('Failed to load resource')) errors.push([current,msg.text().slice(0,180)])})
 // The demo is self-contained. Never send external requests from the simulated actions.
 await page.route('**/*',r=>{
   const request = r.request(), resource = request.url().split('#')[0]
   const local = /^(?:file:|https?:\/\/(?:localhost|127\.0\.0\.1)(?::|\/))/.test(url)
   if(request.method()==='GET' && (resource===url || (local && resource.startsWith(new URL('.',url).href))))return r.continue()
   return r.fulfill({status:200,body:''})
 })
 const one=selector=>page.locator(selector).first()
 const click=selector=>one(selector).click()
 const has=async(selector,word)=>assert.ok((await one(selector).innerText()).includes(word), current+' missing '+word+' in '+selector)
 const visit=async (route,match='',denied=false)=>{
   current=route
   const view=route.split('/')[0]
   await page.evaluate(h=>new Promise(resolve=>{
      if(location.hash===h)return resolve()
      window.addEventListener('hashchange',()=>requestAnimationFrame(()=>resolve()),{once:true})
      location.hash=h
   }),'#/'+route)
   const root='#view-'+view+'.on'
   await one(root).waitFor({state:'visible'})
   const visible=await one(root).innerText()
   assert.ok(visible.trim().length>10,route+' empty')
   assert.equal(visible.includes('当前身份无权访问'),denied,route+' role mismatch')
   assert.ok(!match||visible.includes(match),route+' missing '+match)
   if(!denied){visited.add(route);views.add(view)}
 }
 const jobs={mgr:'公司总经理',channel:'渠道负责人',product:'产品经理',biz:'理赔审核员',cfg:'AI运营负责人'}
 const toggle='#roleSeg [data-job-toggle]'
 const checkHome=async r=>{
   await page.waitForURL(/#\/home$/)
   await one('#view-home.on #rh-home-input').waitFor()
   const title=(await one(toggle).innerText()).replace(/\s/g,'')
   assert.ok(title.includes(jobs[r]),r+' 岗位名称错误 '+title)
   const text=(await page.locator('#roleSeg,#view-home.on').allInnerTexts()).join('\n')
   assert.doesNotMatch(text,/黄总|陈总|林经理|张晓|李敏/,'模拟岗位出现人名')
 }
 const role=async r=>{
   await click(toggle)
   await click('#roleSeg [data-role="'+r+'"]')
   await checkHome(r)
 }
 const pass=m=>{validation.push(m);console.log('✓',m)}
 try {
   await page.goto(url+'#/'+initial,{waitUntil:'domcontentloaded',timeout:25000})
   await one('#view-review.on .rqi.on').waitFor()
   await has('.rqi.on','T-2611-0081')
   await has('.rres','15 万元')
   const box = await one('#view-review .fields').evaluate(f=>[f.clientHeight,f.scrollHeight])
   if(box[0]<box[1]-1) console.warn('⚠ 审核台字段被裁切，可见高度 / 内容高度',box)
   if(process.env.CHECK_CLIPPING) assert.ok(box[0]>=box[1]-1,'审核台字段被裁切')
   await click('.rdoc [data-act=rtab][data-i="1"]')
   await one('.rdoc [data-act=rtab][data-i="1"].on').waitFor()
   await click('.rres [data-kbid]')
   await one('#drawer.on').waitFor()
   await page.keyboard.press('Escape')
   await one('#drawer.on').waitFor({state:'hidden'})
   for(const id of ['0079','0074','0072','0070','0077','0068','0065','0063','0060','0058','0055','0081']){
     await visit('review/T-2611-'+id)
     await has('.rres','T-2611-'+id)
   }
   pass('原始深链、12 个审核案件、材料切换、知识依据抽屉')
   await visit('home')
   await checkHome('mgr')
   await role('channel')
   await has('#view-home .rhh-daily','今天要关注哪些渠道变化')
   await role('product')
   await has('#view-home .rhh-daily','今天的产品方案进展')
   await role('biz')
   await has('#wsName','苏州分公司')
   for(const route of ['risk','builder','platform','value','kb/gov','kb/onto']) await visit(route,'',true)
   await visit('tasks','我的待办')
   await click('#view-tasks [data-go="#/'+initial+'"]')
   await one('#view-review.on .rqi.on').waitFor()
   const fld='[data-act=fedit][data-i="0"]'
   await click(fld)
   await one(fld+' input').fill('复核示例')
   await one(fld+' input').press('Enter')
   await has('.rres .tlog','复核示例')
   await click('.rres [data-act=rdo][data-s="0"]')
   await page.waitForURL(/#\/review\/T-2611-0079$/)
   await visit('tasks/done','T-2611-0081')
   await visit(initial)
   await click('.rres [data-act=rundo]')
   await has('.rres .tlog','撤回')
   await visit('tasks/decide')
   await visit('tasks/agent')
   pass('理赔审核员范围与 6 处权限限制、任务中心、字段修改留痕、确认、自动跳转及撤回')
   await visit('kb/ask/tpl/claim')
   await page.waitForFunction(()=>document.querySelector("#input").value.length>4)
   await one('#input').press('Enter')
   await one('#kbThread .sccard [data-act=kbparam]').waitFor({timeout:6500})
   await click('#kbThread .sccard [data-act=kbparam]')
   assert.ok((await one('#input').inputValue()).length>4)
   for (const sub of ['browse/all','detail/k-claim-docs','graph/p-rxbb','mine']) await visit('kb/'+sub)
   pass('知识库理赔模板生成及改参数、目录、原文、图谱、我的')
   await role('cfg')
   for(const route of [initial,'data']) await visit(route,'',true)
   for(const sub of ['onto','gov/overview','gov/review','gov/entry','gov/version','gov/quality','gov/perm','gov/usage']) await visit('kb/'+sub)
   for(const sub of ['agents','flows','kb','cap','monitor','eval','gateway','security']) await visit('platform/'+sub)
   for(const step of [1,2,3,4,6,5]) await visit('builder/B6/'+step)
   await click('#view-builder [data-act=baddsample]')
   await click('#view-builder [data-act=brun]')
   await one('#view-builder .gate.pass').waitFor({timeout:9500})
   await has('#view-builder .gate.pass','95.6%')
   pass('AI 运营负责人权限、知识治理 7 项、本体、中台 8 项、配置台 6 步、样本补充与复测')
   await role('mgr')
   pass('五个岗位首页切换、岗位称谓、渠道与产品推荐')
   await visit('data','数据洞察')
   await click('#view-data [data-go="#/report"]')
   await one('#view-report.on').waitFor()
   await visit('report','经营分析简报')
   await click('[data-rev=concise]')
   await has('#docSummary','一句话')
   for(const route of ['agents','value','apps','risk/overview','risk/guard','risk/audit','risk/reg']) await visit(route)
   await visit('chat')
   await one('#input').fill('为什么苏州理赔时效上升？')
   await one('#input').press('Enter')
   await one('#thread .amsg').waitFor({timeout:8500})
   await has('#thread .amsg','苏州')
   pass('管理者洞察、生成简报及改写、数字员工、价值、应用、风控 4 项、经营对话')
   for(const sub of ['list','monitor','market','records','run/F1']) await visit('flows/'+sub)
   await one('#rnodes [data-act=runconfirm]').click({timeout:13500})
   await one('#rres [data-go="#/flows/replay/F1"]').click({timeout:5000})
   await one('#rpRange').waitFor()
   await visit('flows/replay/F1')
   pass('工作流列表、监控、市场、记录、运行、人工确认与回放')
   assert.equal(views.size,14)
   assert.deepEqual(errors,[])
   console.log('PASS',views.size,'views,',visited.size,'unique routes,',validation.length,'groups, zero page errors')
 } catch(err) {
   console.error('FAIL',current,page.url(),err.message,errors)
   console.error((await page.locator('.view.on').innerText({timeout:600}).catch(()=>'' )).slice(0,500))
   process.exitCode=1
 } finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
