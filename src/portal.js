// One shared application, five independent demonstration desks.
const RH_JOBS={
 mgr:['公司总经理','landmark','公司经营','决策与督办'],
 channel:['渠道负责人','chart-no-axes-combined','渠道经营','渠道效能与行动跟进'],
 product:['产品经理','blocks','产品研发','方案设计与联合评审'],
 biz:['理赔审核员','clipboard-check','理赔审核','案件复核与补件'],
 cfg:['AI 运营负责人','bot','智能运营','评测、监控与知识治理']
}
const rhJob=()=>S.role
const rhJobName=()=>RH_JOBS[S.role][0]
const rhHasCockpit=(r=rhJob())=>['mgr','channel','product'].includes(r)
for(const [key,[name,icon,area]] of Object.entries(RH_JOBS)){
 ROLES[key]={n:name,r:area,scope:area+'权限',a:icon}
 RN[key]=name
}
Object.assign(DENY,{channel:['builder','risk','platform','review'],product:['builder','risk','platform','review']})
DENY.cfg.push('cockpit');DENY.biz.push('cockpit')
Object.assign(VIEWS,{schedule:'定时任务',cockpit:'经营驾驶舱',kb:rhSuiteLabel('knowledge'),home:'个人智能体',agents:'智能体',platform:rhSuiteLabel('ai')})
Object.assign(FOLLOWDOM,{channel:'渠道、销售与续期',product:'产品、条款与健康服务'})
Object.assign(FAVSEED,{channel:['k-dual-record','k-reinstate'],product:['k-rxbb-overview','k-health-service']})
const rhPlatformName=key=>PFTABS.find(([id])=>id===key)?.[1]||'智能体广场'
const rhNavigation=()=>[
 ['', [['workbench','场景工作台','layout-grid'],['schedule','定时任务','clock-3'],['workbench/metrics',rhSuiteLabel('data'),'database'],['kb',rhSuiteLabel('knowledge'),'book-open']]],
 [rhSuiteLabel('ai'),[['agents','智能体','bot'],['flows','智能工作流','workflow'],['platform/cap/model','模型服务','cpu'],['platform/eval','AI 评测','list-checks'],['platform/monitor',rhPlatformName('monitor'),'activity'],['platform/cap','能力市场','shapes']]],
 ['平台治理',[['platform/gateway','仁和网关','network'],['platform/security','安全与审计','shield-check']]]
]

function rhCanRoute(v,a=[],r=rhJob()){
 if(v==='platform'&&a[0]==='cap')return true
 if(v==='workbench'&&a[0]==='cockpit')return rhHasCockpit(r)
 return can(v,r)
}
function rhShowMenu(key){
 const [v,a]=key.split('/')
 return rhCanRoute(v,[a])
}
function rhParent(v){
 const sub=parseHash().a[0]
 if(v==='workbench'&&sub==='metrics')return 'workbench/metrics'
 if(v==='platform'&&sub==='cap'&&parseHash().a[1]==='model')return 'platform/cap/model'
 if(v==='platform')return {agents:'agents',flows:'flows',kb:'kb'}[sub||'agents']||'platform/'+sub
 return ({review:'workbench',value:'workbench',data:'workbench',report:'workbench',builder:'agents',apps:'platform/cap',risk:'platform/security',tasks:'home',chat:'home'})[v]||v
}
function guardHTML(v,label){
 if(v==='platform'&&!label)label=rhPlatformName(parseHash().a[0])
 const ok=Object.keys(RH_JOBS).filter(r=>v==='kb'?canKb('gov',r):can(v,r))
 const target=ok.includes(roleFor(v))?roleFor(v):ok[0]
 return `<div class="guard"><div class="gic">${rhI('lock-keyhole',26)}</div><h2>当前身份无权访问「${esc(label||VIEWS[v])}」</h2><p>${rhJobName()}的岗位权限不包含该功能。可切换至${ok.map(r=>RN[r]).join('、')}体验。</p>
 <div class="row" style="justify-content:center;gap:8px;margin-top:16px"><button class="mbtn red" data-act="switchrole" data-r="${target}">切换为${RN[target]}查看</button><button class="mbtn" data-go="#/home">返回首页</button></div></div>`
}
function setCrumb(v,sub){
 const a=parseHash().a[0]
 document.body.dataset.view=v
 document.body.classList.toggle('rh-library',v==='workbench'&&(!a||Object.hasOwn(rhTabs,a)))
 document.body.classList.toggle('rh-cover',v==='home'&&!['details','morning'].includes(a))
 const selected=$('#nav .nitem.on')
 const parent=selected?.closest('details')
 if(parent)parent.open=true
 $('.new').classList.toggle('is-here',v==='home'||v==='chat')
 if(v==='review')return rhReviewCrumb(sub)
 const sep=rhI('chevron-right',14)
 function platformCrumb(key,leaf){
  const {path}=RH_SUITES[key]
  $('#crumb').innerHTML=`<button data-go="#/${path}">${rhSuiteLabel(key)}</button> ${sep} <b>${esc(leaf)}</b>`
 }
 if(v==='workbench'&&a==='metrics'){
  const extra=sub?.startsWith('指标中心 · ')?sub.slice('指标中心 · '.length):''
  return platformCrumb('data',extra||'指标中心')
 }
 if(v==='workbench')return rhCrumb(sub||rhTabs[a])
 if(v==='kb')return platformCrumb('knowledge',sub||'知识问答')
 if(['agents','flows','builder','apps','platform'].includes(v)){
  const page=v==='platform'?(a==='cap'&&parseHash().a[1]==='model'?'模型服务':rhPlatformName(a)):{agents:'智能体',flows:'智能工作流',builder:'智能体配置',apps:'业务应用'}[v]
  if(v==='platform'&&a==='kb')return platformCrumb('knowledge',page)
  if(v!=='platform'||!['gateway','security'].includes(a))return platformCrumb('ai',page+(sub&&sub!==page?' · '+sub:''))
 }

 const navs={home:['个人智能体'],chat:['对话'],tasks:['任务中心'],schedule:['定时任务'],builder:['数字员工','agents','创建与配置'],apps:['能力市场','platform/cap','业务应用'],risk:['安全与审计','platform/security','风险与合规']}
 let [t,href,leaf]=navs[v]||[VIEWS[v]]
 if(v==='home'&&a==='morning'){href='home';leaf='AI 经营晨报'}
 if(v==='home'&&a==='details'){href='home';leaf='简报详情'}
 if(v==='tasks'||v==='chat'){t='首页';href='home';leaf=VIEWS[v]}
 if(v==='platform')t=rhPlatformName(a)
 if(['data','value','report'].includes(v)){t=rhHasCockpit()?'经营驾驶舱':'工作台';href=rhHasCockpit()?'workbench/cockpit':'workbench';leaf=VIEWS[v]}
 if(sub&&!leaf&&v!=='platform'){href=v;leaf=sub}
 $('#crumb').innerHTML=href?`<button data-go="#/${href}">${esc(t)}</button> ${rhI('chevron-right',14)} <b>${esc(leaf)}</b>`:`<b>${esc(t)}</b>`
}
const rhJobSessions=new Map()
const rhNavState=new Map()
function rhNavGroup([title,items],index){
 const label=key=>`<span class="rhp-suite"><b>${RH_SUITES[key].name}</b> <span>${RH_SUITES[key].type}</span></span>`
 const links=items.filter(([k])=>rhShowMenu(k)).map(([k,t,icon])=>{
  const suite=k==='workbench/metrics'?'data':k==='kb'?'knowledge':null
  return (suite==='data'?'<div class="rhp-divider">公共智能能力</div>':'')+
    `<button class="nitem" data-nav="${k}" title="${suite==='data'?t+' · 指标中心':t}">${rhI(icon,18)}${suite?label(suite):'<span>'+t+'</span>'}</button>`
 }).join('')
 if(!title)return '<section class="rhp-basic">'+links+'</section>'
 if(!links)return ''
 const ai=title===rhSuiteLabel('ai')
 const other=ai?'<button class="nitem" data-go="#/apps">'+rhI('app-window',17)+'业务应用</button>':''
 const open=rhNavState.get(rhJob()+index)??(rhJob()==='cfg'&&ai)
 return '<details class="rhp-group" data-group="'+index+'" '+(open?'open':'')+'><summary>'+rhI(ai?'layers':'shield-check',18)+(ai?label('ai'):'<span>'+title+'</span>')+rhI('chevron-right',14)+'</summary>'+links+other+'</details>'
}

let rhChatEpoch=0
function rhInitial(r){
 if(Object.hasOwn(RH_JOBS,r))return r
 try{const key=sessionStorage.getItem('rh.v31.job');if(Object.hasOwn(RH_JOBS,key))return key}catch{}
 return 'mgr'
}
function rhScopeText(){
 $('#cScope').textContent=S.ws+' · '+rhJobName()
 ROLES[S.role].scope=S.ws+' · '+RH_JOBS[S.role][2]
}
function rhMenu(){
 const j=rhJob()
 $('#nav').innerHTML=rhNavigation().map(rhNavGroup).join('')
 $$('#nav details').forEach(group=>{group.ontoggle=()=>rhNavState.set(j+group.dataset.group,group.open)})
 $('#roleSeg').innerHTML=`<button type="button" data-job-toggle aria-label="切换岗位，当前为${rhJobName()}" aria-expanded="false" aria-controls="rhp-options" title="切换岗位">${rhI(RH_JOBS[j][1],17)}<b>${rhJobName()}</b>${rhI('chevrons-up-down',15)}</button>
 <div id="rhp-options" hidden><div class="rhp-label">切换岗位</div>${Object.entries(RH_JOBS).map(([k,[n,ic]])=>`<button data-role="${k}" aria-pressed="${k===j}" class="${k===j?'on':''}">${rhI(ic,19)}<span><b>${n}</b></span>${k===j?rhI('check',17):''}</button>`).join('')}</div>`
 rhScopeText()
}
const rhDemoNotes=NOTIFS.slice(),rhDemoHist=HISTS.slice()
function setRole(r,silent=false,stay=false){
 if(!Object.hasOwn(RH_JOBS,r))return
 const prev=rhJob()
 if(prev!==r){
  rhJobSessions.set(prev,{newHist:S.newHist,nread:S.nread,ws:S.ws,seen:S.seen,gapLog:S.gapLog})
  const mem=rhJobSessions.get(r)||{newHist:[],nread:new Set(),ws:r==='biz'?'苏州分公司':'全公司',seen:[],gapLog:[]}
  Object.assign(S,mem)
  rhChatEpoch++;stopTimers();$('#thread').innerHTML='';$('#input').value='';$('#input').style.height=''
  $('#searchInput').value='';gsrHide()
  rhState.tab='explore';rhState.cat='全部分类';rhState.query='';rhState.helper=null
  S.pfcap='skill';S.tf='all';S.kbCtx={t:'all'}
  S.role=r
  if(typeof rhResetHome==='function')rhResetHome()
 }
 try{sessionStorage.setItem('rh.v31.job',r)}catch{}
 applyRole(prev)
 rhMenu()
 rhSeedDesk()
 renderHist();updBadge()
 if(silent)return
 closeDrawer();document.body.classList.remove('rh-show')
 if(stay)route()
 else go('#/home')
}
function rhSeedDesk(){
 const samples=rhDesk()
 const qs=samples.questions
 HISTS.splice(0,HISTS.length,...(rhJob()==='mgr'?rhDemoHist:qs.map(([q],i)=>[i===0?'今天':i===1?'昨天':'最近七天',q,'job',q,['09:18','昨天','周一'][i]||'周一'])))
 NOTIFS.splice(0,NOTIFS.length,...(rhJob()==='mgr'?rhDemoNotes:samples.actions.map(([n,h,href],i)=>[n[0],n,h,['10:48','09:30','08:45'][i],href])))
}
function rhToggleJob(on){
 const b=$('[data-job-toggle]'),box=$('#rhp-options')
 if(!box)return
 box.hidden=!on;b.setAttribute('aria-expanded',String(on))
 if(on){$('#wsMenu').classList.remove('on');box.querySelector('.on')?.focus({preventScroll:true})}
}
document.addEventListener('click',e=>{
 if(e.target.closest('[data-job-toggle]'))return rhToggleJob($('#rhp-options').hidden)
 if(!e.target.closest('#roleSeg'))rhToggleJob(false)
})
document.addEventListener('keydown',e=>{
 if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-act=rhSkill]')){e.preventDefault();e.target.click();return}
 const menu=$('#rhp-options')
 if(menu?.hidden!==false)return
 if(e.key==='Escape'){rhToggleJob(false);$('[data-job-toggle]').focus()}
 if(['ArrowUp','ArrowDown'].includes(e.key)){
  e.preventDefault()
  const all=[...menu.querySelectorAll('button')],i=all.indexOf(document.activeElement)
  all[(i+(e.key==='ArrowUp'?-1:1)+all.length)%all.length].focus()
 }
})
document.addEventListener('focusin',e=>{if(!e.target.closest('#roleSeg'))rhToggleJob(false)})
ACT.switchrole=el=>setRole(el.dataset.r,false,true)
ACT.newchat=()=>{
 rhChatEpoch++;$('#thread').innerHTML='';$('#input').value='';rhResetHome()
 go('#/home')
 if(innerWidth>800)setTimeout(()=>{if(S.view==='home'&&$('#rhp-options')?.hidden&&!$('#drawer').classList.contains('on')&&!document.activeElement.closest('.topbar'))$('#rh-home-input')?.focus({preventScroll:true})},80)
}
function renderHist(){
 const rows=[...S.newHist.map(h=>['今天',...h]),...HISTS]
 $('#hist').innerHTML=rows.slice(0,5).map(([g,t,k,q])=>`<button class="hitem" title="${esc(q)}" data-ask="${esc(q)}" data-type="${esc(k)}"><span>${esc(t)}</span></button>`).join('')
}
ACT.jobhistory=()=>{
 document.body.classList.remove('rh-show')
 const all=[...S.newHist,...HISTS.map(h=>h.slice(1))]
 openDrawer('<div><h3>对话记录</h3><div class="s">'+rhJobName()+' · 选择问题重新查看</div></div>',`<div class="dsect">${all.map(([,type,q,time])=>`<button class="docrow click rhp-record" data-ask="${esc(q)}" data-type="${esc(type)}">${rhI('message-square',16)}<b>${esc(q)}</b><span class="tm">${esc(time)}</span></button>`).join('')}</div>`)
}
$('#roleSeg').insertAdjacentHTML('beforebegin','<button class="rhp-task-center" aria-label="任务中心" title="任务中心" data-go="#/tasks">'+rhI('list-todo',16)+'任务中心</button>')
$('.topright').insertBefore($('#roleSeg'),$('[data-act=notifs]'))
$('.brand b').textContent='仁和知行'
$('.ws').setAttribute('title','切换机构')


// Keep the original eight tools addressable. Each opens within its matching job category.
const rhOriginalPlatform=R.platform
const rhPlatformGroups={agents:['agents','flows','kb'],flows:['flows','agents','kb'],kb:['kb','flows','agents'],cap:[],eval:['eval','monitor'],monitor:['monitor','eval'],gateway:['gateway','security'],security:['security','gateway']}
const rhPlatformText={
 agents:'管理数字员工的登记、发布与运行状态。',flows:'配置数字员工执行任务时使用的技能与流程。',kb:'管理数字员工调用知识的范围与版本。',
 cap:'查找可复用的技能、工具和模型，查看使用场景和协作的数字员工。',monitor:'跟踪工作量、运行质量和异常情况，需要时转交人工。',eval:'核验上线前的测试结果，定位未通过的样本。',gateway:'查看模型调用、路由与资源使用情况。',security:'查看授权策略和调用留痕，追查业务风险与异常。'
}
R.platform=(a,q)=>{
 if(a[0]==='monitor'&&a[1]!=='overview'&&typeof rhRenderMonitor==='function')return rhRenderMonitor(a,q)
 const sub=PFTABS.some(([key])=>key===a[0])?a[0]:'agents'
 if(sub==='cap')S.pfcap=a[1]==='model'?'model':a[1]==='iface'&&can('platform')?'iface':'skill'
 rhOriginalPlatform(a,q)
 const root=$('#view-platform')
 const head=root.querySelector('.mhead')
 head.querySelector('h2').textContent=sub==='cap'&&S.pfcap==='model'?'模型服务':rhPlatformName(sub)
 head.querySelector('p').textContent=rhPlatformText[sub]
 const links={cap:[['应用','apps'],['工作流市场','flows/market'],['创建工作台','workbench']],security:[['风险与合规','risk'],['审计日志','risk/audit']],gateway:[['查看审计','risk/audit']],eval:[['配置与复测','builder']],monitor:[['数字员工','agents'],['工作流监控','flows/monitor']],kb:[['知典知识平台','kb']],flows:[['智能工作流','flows']]}[sub]
 if(links)head.querySelector('.mactions').innerHTML=links.map(([label,key])=>`<button class="mbtn" ${label==='创建工作台'?'data-rh="create"':'data-go="#/'+key+'"'}>${label}</button>`).join('')
 const tabs=root.querySelector('.tabs')
 for(const x of tabs.children)if(!rhPlatformGroups[sub].includes(x.dataset.go.split('/').pop()))x.removeAttribute('data-go')
 tabs.querySelectorAll(':not([data-go])').forEach(x=>x.remove())
 if(sub==='cap'){
  tabs.remove()
  root.querySelector('.pfbar2 > .mbtn')?.remove()
  root.querySelectorAll('.pfagent').forEach((card,i)=>{
   if(S.pfcap==='skill'){
    card.removeAttribute('data-toast');card.dataset.act='rhSkill';card.dataset.index=i
    card.tabIndex=0;card.setAttribute('role','button')
   }
  })
 }
 if(sub==='monitor'&&typeof rhMonitorOverview==='function')rhMonitorOverview(root)
 root.querySelector('.pfbottom')?.remove()
 return null
}
ACT.rhSkill=el=>{
 const n=el.querySelector('b').textContent
 const items=[['kb/ask',2,'进入知识问答'],['apps',10,'查看业务应用'],['workbench/underwrite',4,'打开智能核保'],['workbench/claims',0,'查看智能理赔'],['flows/replay/F1',0,'查看预审流程'],['report',8,'打开经营简报'],['flows/replay/F3',3,'查看质检流程'],['kb/graph/p-rxbb',7,'查看知识图谱']]
 const [path,i,title]=items[Number(el.dataset.index)]||['agents',8,'查看数字员工']
 openDrawer('<div><h3>'+n+'</h3><div class="s">能力市场 · '+esc(el.querySelector('.id').textContent)+'</div></div>',`<div class="dsect"><h4>适用场景</h4><p>${esc(el.querySelector('p').textContent)}</p></div><div class="dsect"><h4>协作数字员工</h4>${agchip(i)}</div>`,`<button class="mbtn red" data-go="#/${path}">${title}</button>`)
}
const rhAppOriginal=R.apps
R.apps=(...args)=>{
 const result=rhAppOriginal(...args)
 $('#view-apps .mhead p').textContent='查看可用业务系统。可在工作台处理具体业务，或在能力市场查找工具。'
 return result
}
const rhRoutes=[
 ['mgr','查看本月经营异动，追踪银保缺口','workbench/cockpit'],
 ['channel','对比四个渠道，找到差异并安排跟进','workbench/channel/compare'],
 ['product','从家庭需求出发，设计方案并送交联合评审','workbench/product/need'],
 ['biz','对照申请书和预审依据，复核理赔案件','review/T-2611-0081'],
 ['cfg','查看评测异常，补充测试样本并复测','builder/B6/5']
]
function helpDrawer(){
 const action=(path,body,cls='')=>{
  const ok=rhShowMenu(path)
  return `<button class="${cls}" ${ok?'data-go="#/'+path+'"':'disabled title="当前岗位未开放"'}>${body}${!ok?rhI('lock-keyhole',13):''}</button>`
 }
 const entry=(path,icon,name,desc)=>action(path,`${rhI(icon,20)}<span><b>${name}</b><small>${desc}</small></span>${rhI('arrow-up-right',16)}`)
 const scenes=RH_SCENES.map(id=>action(rhScenePath(id),rhI(rhBoardIcon(rhBy(id).img),18)+rhSceneName(id))).join('')
 const modules=Object.entries(RH_SUITES).map(([key,p])=>`<section>
  ${action(p.path,`${rhI(p.icon,18)}<b>${p.name}</b> ${p.type}${rhI('chevron-right',15)}`,'rhp-platform-link')}
  <div>${p.tools.map(([label,url])=>action(url,label)).join('')}</div></section>`).join('')
 const more=[
  ['工作与协作',[['tasks','任务中心'],['schedule','定时任务'],['workbench/results','工作成果'],['review','审核台'],['data','数据洞察'],['value','价值看板']]],
  ['平台工具',[['platform/monitor','数字员工监控'],['platform/cap','能力市场'],['apps','业务应用'],['builder','智能体配置'],['platform/flows','编排中心'],['platform/kb','知识服务'],['platform/gateway','仁和网关'],['platform/security','安全与审计'],['risk','风险与合规']]]
 ]
 const tools=more.map(([t,items])=>`<section><h4>${t}</h4><div class="rhp-tool-links">${items.filter(([k])=>rhShowMenu(k)).map(([k,n])=>action(k,n)).join('')}</div></section>`).join('')
 const tours=rhRoutes.map(([r,t,path])=>`<button class="rhp-tour" data-act="demoroute" data-role="${r}" data-go2="#/${path}"><b>${RN[r]}</b><span>${t}</span>${rhI('chevron-right',15)}</button>`).join('')
 openDrawer(`<div class="rhp-map-title">${rhSeal('map')}<div><h3>仁和知行 · 产品全景</h3><span>企业级 AI 工作台统一入口</span></div></div>`,
 `<div class="rhp-map">
 <div class="rhp-ways">${entry('workbench','layout-grid','场景直达','选择工作台，自主办理')}${entry('home','sparkles','个人智能体','说出需求，跨工作台协作')}</div>
 <h4>场景工作台</h4><div class="rhp-scenes">${scenes}</div>
 <h4>企业级公共智能能力</h4><div class="rhp-suites">${modules}</div>
 <details class="rhp-more"><summary>按岗位体验演示路线 ${rhI('chevron-down',15)}</summary>${tours}</details>
 <details class="rhp-more"><summary>更多功能 ${rhI('chevron-down',15)}</summary>${tools}</details></div>`,'',true)
}

ACT.demoroute=el=>{setRole(el.dataset.role,true);closeDrawer();go(el.dataset.go2)}


// Non-claims desks start with their own follow-ups. Shared records keep the existing deep links.
const rhQueue=R.tasks
R.tasks=(a,q)=>{
 const view=a[0]||'todo'
 if(['mgr','biz'].includes(rhJob())||['agent','done'].includes(view))return rhQueue(a,q)
 const d=rhDesk(),items=rhFollowups(),records=rhLog()
 const root=$('#view-tasks')
 root.innerHTML=`<section class="rh-container rhp-tasks"><div class="rhh-h"><h2>任务中心</h2><button class="rhh-more" data-go="#/home">返回首页 ${rhI('arrow-up-right')}</button></div>
 <p>${rhJobName()} · ${S.ws}</p>
 <div class="tabs"><button class="tab on" data-go="#/tasks">我的待办 <span class="n">${d.actions.length}</span></button>
 <button class="tab" data-go="#/workbench/results">${items.length?'工作台待跟进':'工作成果'}<span class="n">${items.length||records.length}</span></button>
 <button class="tab" data-go="#/schedule">定时任务</button><button class="tab" data-go="#/schedule/records">运行记录</button></div>
 <div class="rhh-panel">${d.actions.map(rhActionRow).join('')}</div>
 ${items.length?rhFollowHTML():''}
 <section class="rhh-resources">${rhPanelTitle('常用工作台','全部工作台','#/workbench')}<div class="rhh-tiles">${d.boards.map(rhQuick).join('')}</div></section></section>`
 return '我的待办'
}

