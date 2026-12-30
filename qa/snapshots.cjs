const {chromium}=require('playwright'),url=require('url').pathToFileURL(require('path').resolve(process.argv[2]||'index.html')).href,assert=require('node:assert/strict')
const chrome=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
;(async()=>{const b=await chromium.launch(require("fs").existsSync(chrome)?{executablePath:chrome}:{});try{
const p=await b.newPage({viewport:{width:1380,height:840},reducedMotion:'reduce'})
const errors=[]
p.setDefaultTimeout(3200);p.on('pageerror',e=>errors.push(e.message))
await p.goto(url+'#/platform/monitor')
const result=await p.evaluate(()=>{
 const failures=[], agents=new Set();let steps=0
 for(const t of rtFixtures){
  const host=document.createElement('div')
  agents.add(t.agent)
  rtDetail(host,t,new URLSearchParams())
  const byId=new Map(t.nodes.map(n=>[n.id,n]))
  const exported=rtExportable(t)
  if(exported.nodes.length!==byId.size) failures.push('nodes '+t.id)
  for(const n of t.nodes){
   const btn=host.querySelector('[data-step="'+n.id+'"]')
   if (!btn){failures.push('missing '+t.id+' '+n.id);continue}
   btn.click()
   const pane=host.querySelector('#rt-io')
   if(!pane.querySelector('.rt-input')?.textContent||!pane.querySelector('.rt-output')?.textContent||pane.querySelector('h2').textContent!==n.name)failures.push(t.id+n.id+' IO')
   const json=JSON.parse(pane.querySelector('.rt-raw pre').textContent)
   if(json.id!==n.id||json.traceId!==t.id||JSON.stringify(json.input)!==JSON.stringify(n.input)||JSON.stringify(json.output)!==JSON.stringify(n.output))failures.push('snapshot '+t.id+n.id)
   if(n.parent){const parent=byId.get(n.parent);if(!parent||parent.start>n.start||parent.start+parent.duration<n.start+n.duration)failures.push('nesting '+t.id+n.id)}
   if(!n.duration||n.input==null||n.output==null)failures.push('fields '+t.id+n.id)
   steps++
  }
 }
 return {agents:agents.size,traces:rtFixtures.length,steps,failures}
})
assert.equal(result.agents,12);assert.equal(result.traces,42);assert.equal(result.steps,335);assert.deepEqual(result.failures,[])
const seed='TR-261126-RHJ-1026',base='#/platform/monitor/trace/'
await p.goto(url+base+seed)
await p.waitForSelector('#rt-io')
assert.match(await p.innerText('#rt-io'),/240/)
await p.click('#rt-tree [data-step=n6]')
assert.match(await p.innerText('#rt-io'),/周末时段/)
const saved=await p.evaluate(()=>{
 const trials=[[80,62.5,1200],[80,50,1200],[80,50,0],[0,62.5,1200],[120,100,3000]].map(([slots,pay,fee])=>rhFamTrace({slots,pay,fee}))
 const scope=S.ws
 S.ws='郑州分公司'
 const denied=rhFamTrace({slots:80,pay:50,fee:1200})===null&&!rtScope().some(t=>t.ref==='RHJ-2611-1026')
 S.ws='苏州分公司'
 const count=rtScope().filter(t=>t.ref==='RHJ-2611-1026').length
 S.ws=scope
 return {trials,denied,count,profits:trials.map(id=>rtLocal.find(t=>t.id===id).output.试算后月利润元)}
})
assert.equal(new Set(saved.trials).size,5);assert.equal(saved.count,6);assert.ok(saved.denied)
assert.deepEqual(saved.profits,[240,-128,1072,-400,1016])
await p.goto(url+base+saved.trials[1]);await p.reload();await p.waitForSelector('#rt-io')
assert.match(await p.innerText('#rt-io'),/-128/)
assert.equal(await p.locator('.rt-detail [data-go="#/workbench/family/ops/station"]').count(),1)
await p.click('[data-rt=session]');await p.click('[data-sibling="'+seed+'"]')
await p.waitForURL(u=>u.hash===base+seed)
await p.locator('.rt-id').filter({hasText:seed}).waitFor()
assert.match(await p.innerText('#rt-io'),/240/)
for(const w of [320,390,768,1024,1280,1512]){
 await p.setViewportSize({width:w,height:858});await p.goto(url+'#/home');await p.waitForSelector('.rhp-task-center');await p.click('.rhp-task-center')
 await p.waitForSelector('#view-tasks.on')
 for (const hash of ['platform/monitor','platform/monitor/trace/TR-261126-0081?step=n11']){
 await p.goto(url+'#/'+hash);await p.waitForSelector(hash.includes('trace')?'#rt-io':'.rt-list')
 const clips=await p.evaluate(()=>['#viewport','.rt','.rt-explorer','#rt-io','#rt-tree','.rt-filters','.rt-entry','.rt-subject'].map(k=>[k,document.querySelector(k)]).filter(([k,el])=>el&&el.scrollWidth>el.clientWidth+1).map(([k,el])=>[k,el.scrollWidth-el.clientWidth]))
 assert.deepEqual(clips,[],w+' '+hash)
 }
}
assert.deepEqual(errors,[]);console.log('PASS 12 agents, all 42 traces and 335 steps, 5 station scenarios, scope, 6 widths, task entry')
}finally{await b.close()}})()
