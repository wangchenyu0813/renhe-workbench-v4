// Local trace log. One record per operation, immutable step snapshots and session links.
const rtKey='rh.demo.trace.33'
const rtLocal=(()=>{
 try{
  const logs=JSON.parse(localStorage.getItem(rtKey)||'[]')
  return Array.isArray(logs)?logs.filter(t=>t?.id&&AGENTS[t.agent]&&Array.isArray(t.nodes)):[]
 }catch{return []}
})()
function rhTraceStore(record){
 if(!record?.id||!AGENTS[record.agent]||!Array.isArray(record.nodes))return null
 if(rtLocal.some(t=>t.id===record.id))return record.id
 const copy=JSON.parse(JSON.stringify({...record,local:true,simulation:true}))
 rtLocal.unshift(copy)
 try{localStorage.setItem(rtKey,JSON.stringify(rtLocal))}catch{toast('存储空间不足，本次运行记录只保留在当前页面')}
 return copy.id
}
const rtBase='#/platform/monitor'
const rtSub=(path,query)=>rtBase+path+(query?.toString()?'?'+query:'')
const rtHref=(id,q)=>rtSub('/trace/'+encodeURIComponent(id),q)
const rtScope=()=>[...rtLocal,...rtFixtures].filter(t=>S.ws==='全公司'||S.ws===t.scope)
const rtStatus={ok:'成功',review:'转人工',error:'失败'}
const rtTypes={agent:['bot','智能体'],generation:['brain','模型生成'],retrieval:['book-open','知识检索'],tool:['wrench','工具调用'],guardrail:['shield-check','规则校验'],event:['circle-dot','事件'],root:['route','完整运行']}
const rtLen=t=>Math.max(0,...t.nodes.map(n=>n.start+n.duration))
const rtTime=ms=>ms<1000?Math.round(ms)+' ms':(ms/1000).toFixed(2)+' s'
const rtNow=(t,offset=0)=>new Date(Date.parse(t.start)+28800000+offset).toISOString().slice(0,-1).replace('T',' ')
const rtFmt=(t,offset=0)=>rtNow(t,offset).slice(11)
const rtTools=t=>t.nodes.filter(n=>n.type==='tool')
const rtIssues=t=>t.nodes.filter(n=>n.status==='error')
const rtCause=t=>rtIssues(t).find(n=>n.type==='tool'||n.type==='generation'||n.type==='retrieval')||rtIssues(t)[0]
const rtInvolves=(t,id)=>AGENTS[t.agent].id===id||t.nodes.some(n=>n.meta?.agentId===id)
const rtToks=t=>t.nodes.reduce((a,n)=>[a[0]+(n.tokens?.[0]||0),a[1]+(n.tokens?.[1]||0)],[0,0])
const rtBadge=s=>`<span class="rt-badge rt-${esc(s)}"><i></i>${rtStatus[s]||'记录'}</span>`
const rtBtn=(op,text,icon='',opts='')=>`<button class="rt-button" type="button" data-rt="${op}" ${opts}>${icon?rhI(icon,15):''}${text}</button>`
const rtSummary=t=>AGENTS[t.agent].n+' · '+t.ref
function rhTraceLink(el,id){
 if(!id||!can('platform'))return
 const target=el.id==='rres'?el:el.querySelector('.abody')
 target?.insertAdjacentHTML('beforeend',`<button class="rt-inline" data-go="${esc(rtHref(id))}">${rhI('route',14)}查看运行日志</button>`)
}
// Open the matching record from an agent or the business case.
const rtOriginalAgent=agentDrawer
agentDrawer=i=>{
 rtOriginalAgent(i)
 const blocks=[...document.querySelectorAll('#dBody .dsect')],recent=blocks.find(x=>x.querySelector('h4')?.textContent.includes('最近运行'))
 if(recent)recent.remove()
 if(!can('platform'))return
 const agent=AGENTS[i],records=rtScope().filter(t=>rtInvolves(t,agent.id)).slice(0,3)
 $('#dBody').insertAdjacentHTML('afterbegin',`<section class="rt-agent-runs">
 <button class="rt-inline" data-go="${rtBase}?agent=${agent.id}">${rhI('route',15)}查看运行日志 ${rhI('arrow-right',14)}</button>
 ${records.map(t=>`<button data-go="${rtHref(t.id)}"><span>${esc(t.title)}</span><small>${rtNow(t).slice(5,16)}</small>${rtBadge(t.status)}</button>`).join('')}</section>`)
}
const rtReview=R.review
R.review=(a,q)=>{
 const id=rtReview(a,q)
 if(can('platform')){
  const run=rtScope().find(t=>t.ref===id&&t.source==='审核台'&&t.status!=='error')
  if(run)$('#view-review .rres>div.s')?.insertAdjacentHTML('afterend',`<button class="rt-inline" data-go="${rtHref(run.id)}">${rhI('route',14)}查看运行日志</button>`)
 }
 return id
}
function rtNavigation(active){
 return `<div class="rt-nav">
 <button data-go="${rtBase}" aria-current="${active==='log'}">运行日志</button>
 <button data-go="${rtBase}/live" aria-current="${active==='live'}">实时作业</button>
 <button data-go="${rtBase}/overview" aria-current="${active==='overview'}">监控总览</button>
 <button data-go="#/platform/eval">AI 评测</button></div>`
}
function rhMonitorOverview(root){
 root.querySelector('.mhead p').textContent='全公司模拟汇总 · 可按数字员工查看每次运行的日志'
 root.querySelector('.tabs').outerHTML=rtNavigation('overview')
 root.querySelectorAll('tr[data-agent]').forEach(row=>{
  const i=+row.dataset.agent
  row.insertAdjacentHTML('beforeend',`<td><button class="rt-inline" data-go="${rtBase}?agent=${AGENTS[i].id}">运行日志 ${rhI('chevron-right',14)}</button></td>`)
 })
 root.querySelector('table thead tr')?.insertAdjacentHTML('beforeend','<th>追溯</th>')
 const parent=root.querySelector('.pfmon')?.parentElement
 if(parent)parent.classList.add('rt-overview')
}
function rtSelect(id,label,values,selection){
 return `<label class="rt-select"><select id="rt-${id}" data-filter="${id}" aria-label="${label}"><option value="">${label}</option>${values.map(([v,n])=>`<option value="${esc(v)}" ${selection===v?'selected':''}>${esc(n)}</option>`).join('')}</select>${rhI('chevron-down',14)}</label>`
}
function rtPageHead(caption){
 return `<div class="rt-pagehead"><div><h1>${rhPlatformName('monitor')}</h1><p>${esc(S.ws)} · ${caption}</p></div>
   <div class="rt-actions"><button class="rt-button" data-go="#/agents">${rhI('bot',16)}数字员工</button><button class="rt-button" data-go="#/flows/monitor">工作流监控</button></div>
  </div>`
}
// A finite preview of the six in-flight tasks. The links open each agent's
// recorded history, keeping the progress simulation separate from saved traces.
const rtLiveTasks=[
 [0,'江苏分公司','重疾理赔 · CLM-2611-0083',62,4,'核对保险责任','整理初审意见'],
 [1,'苏州分公司','到期保单分层 · 1,286 件',41,3,'识别退保倾向','生成回访名单'],
 [3,'郑州分公司','14:00 批次 · 2,140 通会话',78,2,'检测承诺性用语','汇总质检结果'],
 [4,'苏州分公司','智能核保问卷 · 46 份',55,3,'匹配核保规则','整理预审意见'],
 [8,'全公司','月度经营会材料',30,2,'核对跨系统数据','生成经营简报'],
 [7,'全公司','新规影响清单',88,2,'比对制度条文','核对引用依据']
]
function rtLive(root){
 const tasks=rtLiveTasks.filter(([,org])=>S.ws==='全公司'||S.ws===org)
 root.innerHTML=`<div class="rt rt-live">
  ${rtPageHead((S.ws==='全公司'?'107 个数字员工在线 · ':'')+'本地模拟')}
  ${rtNavigation('live')}
  ${!tasks.length?`<div class="rt-empty">${rhI('activity',24)}<h3>当前机构暂无实时作业</h3><p>可以查看历史运行，或切换机构查看其他作业。</p><button class="rt-button" data-go="${rtBase}">查看运行日志</button></div>`:`
  <div class="rt-live-controls">
   <div><h2>数字员工实时作业</h2><p data-live-status role="status"></p></div>
   ${rtBtn('toggle-live','暂停演示','pause')}
  </div>
  <div class="rt-table">
   <div class="rt-live-row rt-labels"><span>数字员工</span><span>作业内容</span><span>当前步骤</span><span>进度</span><span></span></div>
   ${tasks.map(([i,org,title])=>{
    const agent=AGENTS[i]
    return `<button class="rt-live-row rt-live-item" data-go="${rtBase}?agent=${agent.id}" title="查看${agent.n}的历史运行日志">
     <span class="rt-live-agent"><strong>${esc(agent.n)}</strong><small>${agent.id}</small></span>
     <span class="rt-live-task">${esc(title)}<small>${org}</small></span>
     <span class="rt-live-stage"></span>
     <span class="rt-live-progress"><progress value="0" max="100" aria-label="${esc(agent.n)}作业进度"></progress><span></span></span>
     <span class="rt-live-link">历史日志 ${rhI('chevron-right',14)}</span>
    </button>`
   }).join('')}
  </div>`}
 </div>`
 if(!tasks.length)return
 const panel=root.querySelector('.rt-live')
 const rows=panel.querySelectorAll('.rt-live-item')
 const status=panel.querySelector('[data-live-status]')
 const toggle=panel.querySelector('[data-rt=toggle-live]')
 let ticks=0,done=false
 function draw(){
  let remaining=0
  rows.forEach((row,index)=>{
   const [,,,start,pace,step,final]=tasks[index]
   const value=Math.min(100,start+ticks*pace)
   row.querySelector('progress').value=value
   row.querySelector('.rt-live-progress span').textContent=value+'%'
   row.querySelector('.rt-live-stage').textContent=value===100?'已完成':value>=90?final:step
   if(value<100)remaining++
  })
  done=!remaining
  if(done)rtStop()
  const label=done?'本轮演示已完成':rtTimer?'每 2 秒刷新':'演示已暂停'
  const info=`${tasks.length} 项作业 · ${tasks.length-remaining} 项已完成 · ${label}`
  if(status.textContent!==info)status.textContent=info
  const action=done?'重新演示':rtTimer?'暂停演示':'继续演示'
  if(toggle.textContent!==action)toggle.innerHTML=rhI(done?'rotate-ccw':rtTimer?'pause':'play',15)+action
 }
 function resume(){
  if(done)ticks=0
  rtTimer=setInterval(()=>{
   if(!panel.isConnected||S.view!=='platform'||!can('platform')){rtStop();return}
   ticks++
   draw()
  },2000)
  draw()
 }
 toggle.onclick=()=>{
  if(rtTimer){rtStop();draw()}else resume()
 }
 resume()
}
function rtList(root,q){
 const scope=rtScope()
 const tools=[...new Set(scope.flatMap(rtTools).map(n=>n.tool).filter(Boolean))].sort()
 const opts={
  agent:['全部数字员工',AGENTS.map(a=>[a.id,a.n+' · '+a.id])],
  status:['全部状态',[...Object.entries(rtStatus),['issue','含异常步骤']]],
  tool:['全部工具',tools.map(x=>[x,x])],
  day:['全部日期',[...new Set(scope.map(t=>rtNow(t).slice(0,10)))].sort().reverse().map(d=>[d,d])]
 }
 for(const [key,[,items]] of Object.entries(opts))if(q.has(key)&&!items.some(([v])=>v===q.get(key)))q.delete(key)
 q.delete('step')
 root.innerHTML=`<div class="rt rt-list">
  ${rtPageHead(AGENTS.length+' 个数字员工 · 本地模拟日志')}
  ${rtNavigation('log')}
  <div class="rt-filters">
   <label class="rt-search">${rhI('search',16)}<input id="rt-search" type="search" autocomplete="off" placeholder="搜索业务号、Trace ID、输入输出或工具" aria-label="搜索运行日志" value="${esc(q.get('q')||'')}"></label>
   ${Object.entries(opts).map(([id,[label,items]])=>rtSelect(id,label,items,q.get(id))).join('')}
  </div>
  <div id="rt-matches"></div>
 </div>`
 const list=root.querySelector('#rt-matches')
 const perPage=12
 function refresh(reset=false){
  if(reset)q.delete('page')
  const find=q.get('q')?.trim().toLowerCase(),agent=q.get('agent'),status=q.get('status'),tool=q.get('tool'),day=q.get('day')
  const rows=scope.filter(t=>{
   if(agent&&!rtInvolves(t,agent))return false
   if(status&&(status==='issue'?!rtIssues(t).length:t.status!==status))return false
   if(tool&&!rtTools(t).some(n=>n.tool===tool))return false
   if(day&&rtNow(t).slice(0,10)!==day)return false
   if(q.has('local')&&!t.local)return false
   return !find||(JSON.stringify(t)+' '+rtSummary(t)+' '+AGENTS[t.agent].id).toLowerCase().includes(find)
  })
  const pages=Math.max(Math.ceil(rows.length/perPage),1),page=Math.max(1,Math.min(Math.floor(Number(q.get('page'))||1),pages))
  if(page>1)q.set('page',page);else q.delete('page')
  history.replaceState(null,'',rtSub('',q))
  const match=rows.slice((page-1)*perPage,page*perPage)
  list.innerHTML=`<div class="rt-result-head"><b>${rows.length} 条运行</b>${q.size-(q.has('page')?1:0)>0?rtBtn('reset','重置筛选','x'):''}
   <button type="button" data-rt="local" aria-pressed="${q.has('local')}">${rhI(q.has('local')?'square-check':'square',15)}仅看本机新增</button>
   </div>
   ${rows.length?`<div class="rt-table">
    <div class="rt-row rt-labels"><span>开始时间 ↓</span><span>任务 / 业务编号</span><span>数字员工</span><span>状态</span><span>耗时</span><span>工具调用</span><span></span></div>
    ${match.map(t=>`<button class="rt-row rt-entry" data-trace="${esc(t.id)}">
     <time>${rtNow(t).slice(5,10)}　${rtNow(t).slice(11,19)}</time>
     <span class="rt-subject"><strong>${esc(t.title)}</strong><small>${esc(t.ref)} · ${esc(t.source)}</small></span>
     <span class="rt-person">${esc(AGENTS[t.agent].n)}</span>
     <span class="rt-state">${rtBadge(t.status)}</span>
     <span class="rt-latency">${rtTime(rtLen(t))}</span>
     <span class="rt-tools">${rtTools(t).length} 次${rtIssues(t).length?`<span title="含异常步骤" class="rt-alert">${rhI('triangle-alert',14)}</span>`:''}</span>${rhI('chevron-right',15)}
    </button>`).join('')}</div>
    <div class="rt-pages"><span>第 ${page} / ${pages} 页</span>${rtBtn('prev','上一页','chevron-left',page===1?'disabled':'')}${rtBtn('next','下一页','',page===pages?'disabled':'')}</div>`:`<div class="rt-empty">${rhI('search',25)}<h3>没有符合条件的运行记录</h3><p>请调整筛选条件或切换机构。</p>${rtBtn('reset','清空筛选')}</div>`}`
  list.onclick=e=>{
   const chosen=e.target.closest('[data-trace]')
   if(chosen){
    const t=match.find(x=>x.id===chosen.dataset.trace)
    const query=new URLSearchParams(q)
    let hit=tool?rtTools(t).find(n=>n.tool===tool):status==='issue'?rtCause(t):null
    if(!hit&&agent&&AGENTS[t.agent].id!==agent)hit=t.nodes.find(n=>n.meta?.agentId===agent)
    if(!hit&&find){
     hit=t.nodes.find(n=>n.tool?.toLowerCase().includes(find)||n.id===find||n.error?.toLowerCase().includes(find))
     if(!hit&&![t.id,t.ref,t.session,t.title].some(v=>v?.toLowerCase().includes(find))){
      const contains=n=>JSON.stringify([n.name,n.input,n.output,n.model]).toLowerCase().includes(find)
      hit=t.nodes.find(n=>n.parent&&contains(n))||t.nodes.find(contains)
     }
    }
    if(hit)query.set('step',hit.id)
    return go(rtHref(t.id,query))
   }
   const op=e.target.closest('[data-rt]')?.dataset.rt
   if(op==='reset')return go(rtBase)
   if(op==='local'){if(q.has('local'))q.delete('local');else q.set('local','1');return refresh(true)}
   if(['prev','next'].includes(op)){q.set('page',page+(op==='prev'?-1:1));refresh();$('#viewport').scrollTop=0}
  }
 }
 const set=(key,val)=>{if(val)q.set(key,val);else q.delete(key);refresh(true)}
 root.querySelector('#rt-search').oninput=e=>set('q',e.target.value)
 root.querySelectorAll('[data-filter]').forEach(el=>el.onchange=()=>set(el.dataset.filter,el.value))
 refresh()
}

function rtExportable(t){
 const [input,output]=rtToks(t)
 const stamp=ms=>new Date(Date.parse(t.start)+ms).toISOString()
 return {...t,simulation:true,agentId:AGENTS[t.agent].id,agentName:AGENTS[t.agent].n,
  durationMs:rtLen(t),endTime:stamp(rtLen(t)),inputTokens:input,outputTokens:output,toolCalls:rtTools(t).length,
  nodes:t.nodes.map(n=>({...n,traceId:t.id,startTime:stamp(n.start),endTime:stamp(n.start+n.duration)}))}
}
function rtFields(value,level=0,t){
 if(value==null)return '<span class="rt-null">null</span>'
 if(typeof value==='boolean')return value?'是':'否'
 if(typeof value!=='object')return esc(value)
 const items=Object.entries(value)
 if(!items.length)return Array.isArray(value)?'[]':'{}'
 if(Array.isArray(value)&&value.every(x=>typeof x!=='object'))return value.map(x=>rtFields(x)).join('、')
 if(level>=2)return `<pre>${esc(JSON.stringify(value,null,2))}</pre>`
 return `<dl class="rt-values">${items.map(([k,v])=>{
  const via=t?.nodes.find(node=>node.id===k)
  const label=via?`<button class="rt-ref" data-jump="${esc(k)}" title="查看${esc(via.name)}">${esc(k)} ${rhI('arrow-up-right',12)}</button>`:Array.isArray(value)?Number(k)+1:esc(k)
  const content=rtFields(v,level+1,t)
  const body=via&&v&&typeof v==='object'?`<details class="rt-evidence"><summary>${esc(via.name)}</summary>${content}</details>`:content
  return `<dt>${label}</dt><dd>${body}</dd>`
 }).join('')}</dl>`
}
function rtStepData(t,n,raw){
 const isRoot=n.type==='root',pair=n.tokens||[0,0],kind=rtTypes[n.type]||rtTypes.event
 const prev=t.nodes.find(x=>x.id===n.meta?.retryOf)
 const retry=t.nodes.find(x=>x.meta?.retryOf===n.id)
 const cause=rtCause(t)
 const actor=AGENTS.find(a=>a.id===n.meta?.agentId)||AGENTS[t.agent]
 const extra=Object.entries({...(!isRoot?{'执行员工':actor.n+' · '+actor.id}:{}),...(n.meta?.promptVersion?{'提示词版本':n.meta.promptVersion}:{}),...(n.tool?{'工具':n.tool}:{}),...(n.model?{'模型':n.model}:{}),...(n.tokens&&pair[0]+pair[1]>0?{'输入 / 输出 Token':pair[0].toLocaleString()+' / '+pair[1].toLocaleString()}:{}),...(isRoot?{'版本':t.version,'触发来源':t.source,'机构':t.scope}:{'节点 ID':n.id}),开始时间:rtFmt(t,n.start),结束时间:rtFmt(t,n.start+n.duration)})
 const io=(k,label)=>`<section class="rt-block rt-${k}"><div class="rt-block-title">${rhI(k==='input'?'log-in':'log-out',15)}<h3>${label}</h3><button data-copy="${k}" title="复制${label}" aria-label="复制${label}">${rhI('copy',14)}</button></div>
  <div class="rt-payload">${raw?`<pre>${esc(JSON.stringify(n[k]??null,null,2))}</pre>`:rtFields(n[k],0,t)}</div></section>`
 return `<div class="rt-detail-title">
   <div><h2>${esc(n.name)}</h2>${rtBadge(n.status)}</div>
   <button class="rt-button" data-rt="json" aria-pressed="${raw}">${rhI('braces',15)} ${raw?'字段视图':'JSON'}</button>
  </div>
  <div class="rt-node-info">${kind[1]}<i></i>${rtTime(n.duration)}${n.parent?`<button data-jump="${esc(n.parent)}">${rhI('corner-left-up',13)} 父步骤 ${esc(n.parent)}</button>`:''}</div>
  ${n.error?`<div class="rt-msg rt-warning">${rhI('triangle-alert',16)}<span>${esc(n.error)}</span>${retry?`<button data-jump="${esc(retry.id)}">查看重试 ${rhI('arrow-right',14)}</button>`:''}</div>`:''}
  ${prev?`<div class="rt-msg">第 ${Number(n.meta.attempt)||2} 次尝试<button data-jump="${esc(prev.id)}">回看上次调用 ${rhI('arrow-left',13)}</button></div>`:''}
  ${isRoot&&cause?`<div class="rt-msg rt-warning">${rhI('triangle-alert',15)}<span>${esc(cause.error||cause.name)}${t.nodes.some(x=>x.meta?.retryOf===cause.id&&x.status==='ok')?'，重试成功':''}</span><button data-jump="${esc(cause.id)}">定位异常 ${rhI('arrow-right',14)}</button></div>`:''}
  <div class="rt-attributes">${extra.map(([k,v])=>`<span>${k} <b>${esc(v)}</b></span>`).join('')}</div>
  ${io('input',n.type==='tool'?'输入参数':'输入')}${io('output',n.type==='tool'?'返回结果':'输出')}
  <details class="rt-raw"><summary>${isRoot?'完整运行日志':'节点元数据与原始日志'}</summary><pre>${esc(JSON.stringify(isRoot?rtExportable(t):rtExportable(t).nodes.find(x=>x.id===n.id),null,2))}</pre></details>`
}
let rtTimer=null
function rtStop(){clearInterval(rtTimer);rtTimer=null}
window.addEventListener('hashchange',rtStop)
function rtDetail(root,t,q){
 const query=new URLSearchParams(q)
 query.delete('step')
 const related=rtScope().filter(x=>x.session===t.session).sort((a,b)=>Date.parse(a.start)-Date.parse(b.start))
 const rootNode={id:'root',start:0,duration:rtLen(t),type:'root',name:'本次运行',status:t.status,input:t.input,output:t.output,tokens:rtToks(t)}
 const nodes=[rootNode,...t.nodes.slice().sort((a,b)=>a.start-b.start)]
 const byId=id=>nodes.find(n=>n.id===id)
 const scope=rootNode.duration||1
 let selected=byId(q.get('step'))||rootNode
 let raw=false,mode='all',showSession=false
 const collapsed=new Set()
 const canReview=can('review')&&TASKS.some(item=>item.id===t.ref)
 const station=t.ref==='RHJ-2611-1026'
 const link=canReview?'#/review/'+t.ref:station?'#/workbench/family/ops/station':t.ref==='BI-2611-1125'&&rhHasCockpit()?'#/workbench/cockpit':null
 const nt=rtToks(t)
 root.innerHTML=`<main class="rt rt-detail">
  <div class="rt-top">
   <button class="rt-back" data-go="${esc(rtSub('',query))}">${rhI('arrow-left',16)} 运行日志</button>
   <div class="rt-actions">
    ${link?`<button class="rt-button" data-go="${esc(link)}">${canReview?'查看原案件':station?'驿站经营':'经营驾驶舱'} ${rhI('arrow-up-right',14)}</button>`:''}
    ${rtBtn('session','同一会话 ('+related.length+')','messages-square','aria-expanded="false"')}
    ${rtBtn('export','导出 JSON','download')}
   </div>
  </div>
  <div class="rt-title"><h1>${esc(t.title)}</h1>${rtBadge(t.status)}<button class="rt-id" data-copy="id" title="复制 Trace ID">${esc(t.id)} ${rhI('copy',13)}</button></div>
  <div class="rt-detail-meta"><button data-agent="${t.agent}">${rhI('bot',16)} ${esc(AGENTS[t.agent].n)} · ${esc(t.version)}</button>
   <span>${esc(t.ref)}</span><span>${rtNow(t).slice(0,19)}</span><span>耗时 ${rtTime(rtLen(t))}</span><span>${rtTools(t).length} 次工具调用</span>${nt[0]+nt[1]?`<span>${(nt[0]+nt[1]).toLocaleString()} Token</span>`:''}<small>模拟日志</small></div>
  <div class="rt-session" hidden><div><strong>会话记录</strong><code>${esc(t.session)}</code></div>
   ${related.map(r=>`<button data-sibling="${esc(r.id)}" aria-current="${r.id===t.id}"><time>${rtNow(r).slice(5,19)}</time><span>${esc(r.title)}</span><small>${esc(AGENTS[r.agent].n)}</small>${rtBadge(r.status)} ${rhI('chevron-right',15)}</button>`).join('')}
  </div>
  <div class="rt-explorer">
   <section class="rt-flow">
    <div class="rt-flow-top"><h2>调用链 <span>${t.nodes.length} 步</span></h2>
      <div class="rt-player">${rtBtn('before','','chevron-left','aria-label="上一步" title="上一步"')}${rtBtn('play','回放','play','title="依次查看记录，不会重新执行业务"')}${rtBtn('after','','chevron-right','aria-label="下一步" title="下一步"')}</div></div>
    <div class="rt-modes"><button data-mode="all">全部</button><button data-mode="tool">工具调用 ${rtTools(t).length}</button><button data-mode="error">异常 ${rtIssues(t).length}</button><span>耗时</span></div>
    <div id="rt-tree"></div>
   </section>
   <article id="rt-io" aria-label="输入输出详情"></article>
  </div>
 </main>`
 const shell=root.querySelector('.rt-detail')
 const tree=shell.querySelector('#rt-tree'),io=shell.querySelector('#rt-io')
 const ctl=k=>shell.querySelector('[data-rt='+k+']')
 const depth=n=>n.parent?1+depth(byId(n.parent)||rootNode):0
 function drawTree(){
  const keys=mode==='all'?nodes:nodes.filter(n=>n.type===mode||mode==='error'&&n.status==='error'&&n!==rootNode)
  const hidden=n=>n?.parent&&(collapsed.has(n.parent)||hidden(byId(n.parent)))
  tree.innerHTML=keys.filter(n=>mode!=='all'||!hidden(n)).map(n=>{
   const isParent=mode==='all'&&nodes.some(x=>x.parent===n.id)
   const name=n.name
   const d=mode==='all'?(n===rootNode?0:depth(n)+1):0
   return `<div class="rt-tree-row rt-node-${esc(n.status)}" style="--level:${d}" aria-current="${n===selected}">
     ${isParent?`<button data-fold="${esc(n.id)}" aria-expanded="${!collapsed.has(n.id)}" aria-label="展开或收起${esc(name)}">${rhI(collapsed.has(n.id)?'chevron-right':'chevron-down',13)}</button>`:''}
     <button data-step="${esc(n.id)}" aria-pressed="${selected===n}" title="${esc(name)} · ${rtFmt(t,n.start)}">
      ${rhI((rtTypes[n.type]||rtTypes.event)[0],15)}
      <span class="rt-step-name"><b>${esc(name)}</b>${n.tool?`<small>${esc(n.tool)}</small>`:''}</span>
      <span class="rt-water" title="开始于 +${n.start} ms"><i style="left:${100*n.start/scope}%;width:${100*n.duration/scope}%"></i></span><time>${rtTime(n.duration)}</time>
     </button>
    </div>`
  }).join('')||'<div class="rt-empty">没有匹配的步骤</div>'
  shell.querySelectorAll('[data-mode]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.mode===mode)))
  shell.querySelector('[data-mode=tool]').disabled=!rtTools(t).length
  shell.querySelector('[data-mode=error]').disabled=!rtIssues(t).length
  ctl('before').disabled=selected===rootNode
  ctl('after').disabled=selected===nodes.at(-1)
  ctl('play').innerHTML=rhI(rtTimer?'pause':'play',14)+(rtTimer?'暂停':'回放')
  ctl('play').setAttribute('aria-pressed',String(!!rtTimer))
 }
 function detail(){
  io.innerHTML=rtStepData(t,selected,raw)
  io.scrollTop=0
  const input=io.querySelector('.rt-input'),output=io.querySelector('.rt-output')
  if(input.offsetHeight>Math.min(innerHeight*.32,260)){
   for(const [panel,destination,caption,icon] of [[input,output,'查看输出','arrow-down'],[output,input,'回到输入','arrow-up']]){
    const link=document.createElement('button')
    link.className='rt-skip'
    link.innerHTML=caption+rhI(icon,13)
    panel.querySelector('h3').after(link)
    link.onclick=()=>destination.scrollIntoView({block:'start'})
   }
  }
  const state=new URLSearchParams(query)
  if(selected!==rootNode)state.set('step',selected.id)
  history.replaceState(null,'',rtHref(t.id,state))
 }
 function move(n,clear=true){
  if(!n)return
  if(clear)mode='all'
  let p=n
  while(p?.parent){collapsed.delete(p.parent);p=byId(p.parent)}
  selected=n
  drawTree();detail()
  const row=tree.querySelector('[aria-current=true]')
  if(row&&(row.offsetTop<tree.scrollTop||row.offsetTop+row.offsetHeight>tree.scrollTop+tree.clientHeight))tree.scrollTop=Math.max(0,row.offsetTop-(tree.clientHeight-row.offsetHeight)/2)
 }
 function stop(){
  rtStop()
  ctl('play').innerHTML=rhI('play',14)+'回放'
  ctl('play').setAttribute('aria-pressed','false')
 }
 function tick(){
  const next=nodes[nodes.indexOf(selected)+1]
  if(!next||!shell.isConnected){stop();return}
  move(next)
  if(next===nodes.at(-1))stop()
 }
 shell.onclick=async e=>{
  const el=e.target.closest('button')
  if(!el)return
  const d=el.dataset,op=d.rt
  if(rtTimer&&op==='play'){stop();return}
  stop()
  if(d.step||d.jump){move(byId(d.step||d.jump),!!d.jump);return}
  if(d.fold){
   if(collapsed.has(d.fold))collapsed.delete(d.fold)
   else{
    collapsed.add(d.fold)
    let cursor=selected
    while(cursor?.parent&&cursor.parent!==d.fold)cursor=byId(cursor.parent)
    if(cursor?.parent===d.fold)move(byId(d.fold))
   }
   drawTree();return
  }
  if(d.mode){
   mode=d.mode
   const hit=mode==='all'?selected:mode==='tool'?rtTools(t)[0]:rtCause(t)
   if(hit)move(hit,false);else drawTree()
   return
  }
  if(d.sibling){if(d.sibling!==t.id)go(rtHref(d.sibling,query));return}
  if(op==='session'){
   showSession=!showSession
   shell.querySelector('.rt-session').hidden=!showSession
   el.setAttribute('aria-expanded',String(showSession))
   return
  }
  if(op==='play'){
   if(selected===nodes.at(-1))selected=rootNode
   rtTimer=setInterval(tick,1700);tick();return
  }
  if(op==='before'||op==='after')return move(nodes[nodes.indexOf(selected)+(op==='before'?-1:1)])
  if(op==='json'){raw=!raw;detail();return}
  if(op==='export'){
   const file=new Blob([JSON.stringify(rtExportable(t),null,2)],{type:'application/json;charset=utf-8'})
   const a=document.createElement('a')
   a.download=t.id+'.json';a.href=URL.createObjectURL(file);a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),2500)
   return
  }
  if(d.copy){
   const value=d.copy==='id'?t.id:JSON.stringify(selected[d.copy],null,2)
   try{await navigator.clipboard.writeText(value);toast('已复制')}
   catch{rhModal('复制内容',`<textarea class="rt-manual" aria-label="复制内容" readonly>${esc(value)}</textarea>`);$('.rt-manual').select()}
  }
 }
 move(selected)
}
function rhRenderMonitor(a,q){
 rtStop()
 const root=$('#view-platform')
 if(a[1]==='trace'){
  const t=rtScope().find(x=>x.id===a[2])
  if(!t){
   root.innerHTML=`<div class="rt-empty"><h3>当前机构下未找到这条记录</h3><p>请检查机构范围或运行编号。</p><button class="rt-button" data-go="${rtBase}">返回运行日志</button></div>`
  }else rtDetail(root,t,q)
 }else if(a[1]==='live')rtLive(root)
 else rtList(root,q)
 return rhPlatformName('monitor')
}

