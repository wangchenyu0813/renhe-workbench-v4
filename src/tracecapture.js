// Local-demo instrumentation. Capture the displayed request/result; child operations and
// timings illustrate how a real adapter would record them. No tools or models run here.
function rhCaptureAnswer(q,type,element){return rhDemoJournal.answer(q,type,element)}
function rhCaptureFlow(flow,ok,audit,started){return rhDemoJournal.flow(flow,ok,audit,started)}
function rhFamTrace(input){return rhDemoJournal.family(input)}
const rhDemoJournal=(()=>{
 'use strict'
 const version=['v2.3','v3.0','v1.8','v2.4','v2.2','v1.9','v1.2','v3.1','v2.6','v1.3','v2.1','v1.7']
 const stamp=ms=>new Date(ms+28800000).toISOString().slice(0,-1)+'+08:00'
 const unique=()=>Date.now().toString(36).toUpperCase()+'-'+Math.random().toString(36).slice(2,8).toUpperCase()
 const role=()=>ROLES[S.role].n
 const plain=html=>String(html).replace(/<br\s*\/?>/gi,'\n').replace(/<[^>]*>/g,'')
 const text=el=>(el?.innerText||el?.textContent||'').trim()
 // Mask likely identifiers in both the request and any echoed content. Never save
 // attachment names, binary contents, credentials, DOM fragments or internal reasoning.
 const redact=s=>s.replace(/\s*附件（演示，仅文件名）[\s\S]*$/,'\n[附件已省略]')
  .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/ig,'[邮箱已隐藏]')
  .replace(/(?:Bearer\s+|sk-)[\w.-]{8,}/gi,'[凭据已隐藏]')
  .replace(/((?:密[码钥]|验证码|口令|password|api[ _-]?key|access[ _-]?token|secret)\s*[:=：]?\s*)[\w@\-.+/=]+/ig,'$1[已隐藏]')
  .replace(/((?:客户姓名|真实姓名|姓名|投保人|被保险人|联系人|家庭住址|联系地址|开户行|银行卡号|证件号码?|身份证号码?|收款账户|手机号|联系电话|保单号)\s*[:：=]\s*)[^\s,，。;；]+/g,'$1[已隐藏]')
  .replace(/(?:\d[ -]?){12,18}[\dXx]/g,'[号码已隐藏]')
  .replace(/(?:\+?86[\s-]?)?1[3-9]\d[\s-]?\d{4}[\s-]?\d{4}(?!\d)/g,'[手机已隐藏]')
 const scrub=value=>JSON.parse(JSON.stringify(value,(_,v)=>typeof v==='string'?redact(v):v))
 const safe=fn=>(...args)=>{
  if(typeof rhTraceStore!=='function')return null
  try{return fn(...args)}catch(err){console.warn('本地运行记录未写入',err.name);return null}
 }
 const evidence=keys=>keys.map(id=>KB[id]?{编号:id,知识:KB[id].t,来源:KB[id].src[1],版本:KB[id].vers?.[0]?.[0],更新:KB[id].up}:{依据:plain(id)})
 const estimate=body=>Math.max(1,Math.ceil(JSON.stringify(body).length/1.7))
 function journal(source,agent,session,ref,title,input,opts={}){
  const trace={id:opts.id||'TR-'+unique(),session,ref,agent,source,scope:opts.scope||S.ws,title,version:version[agent],input,nodes:[]}
  const nodes=trace.nodes
  let offset=0
  function log(type,name,input,output,duration=22,extra={},parent=null){
   const n={id:'n'+(nodes.length+1),parent,type,name,start:offset,duration,status:'ok',input,output,...extra}
   n.meta={模拟:true,agentId:AGENTS[agent].id,...extra.meta}
   nodes.push(n)
   offset+=duration
   return n
  }
  function step(i,name,request,fn,status='ok'){
   const meta={agentId:AGENTS[i].id,版本:version[i]}
   const root=log('agent',name,request,{},6,{meta,status})
   const child=(type,label,a,b,ms,extra={})=>log(type,label,a,b,ms,{...extra,meta:{...meta,...extra.meta}},root.id)
   const generate=(a,b,model=AGENTS[i].model,name='生成答复')=>child('generation',name,a,b,348,{
    model,tokens:[estimate(a),estimate(b)],meta:{用量口径:'按字符估算，未调用在线模型'}
   })
   const tool=(code,label,args,result)=>child('tool',label,args,result,138,{tool:code})
   root.output=fn({child,generate,tool})
   offset+=7
   root.duration=offset-root.start
  }
  function finish(output,status='ok',elapsed=offset){
   // Use the runtime of the user-visible demo when available. Keep nested timings
   // on one clock and make the root span finish with the last observation.
   const factor=Math.max(elapsed,offset)/offset
   for(const n of nodes){
    const end=Math.round((n.start+n.duration)*factor)
    n.start=Math.round(n.start*factor)
    n.duration=end-n.start
   }
   trace.start=opts.start||stamp(Date.now()-Math.max(offset,elapsed))
   trace.status=status
   trace.output=output
   return opts.start?scrub(trace):rhTraceStore(scrub(trace))
  }
  log('event','接收请求',input,{岗位:opts.role||role(),范围:trace.scope,来源:source},9,{meta:{traceId:trace.id,session,业务编号:ref,记录方式:'本地演示，调用过程和耗时为模拟值'}})
  return {log,step,finish}
 }
 // The fixed demonstration and each saved trial share the same trace schema.
 // Every new trial uses a fresh ID, preserving past assumptions for comparison.
 function stationTrial(trial,fixture=false){
  const opts={scope:rtFamPeriod.所属机构}
  if(fixture)Object.assign(opts,{id:'TR-261126-RHJ-1026',role:'公司总经理',start:'2026-11-26T10:45:12.000+08:00'})
  const input={...rtFamPeriod,新增周末名额:trial.slots,匹配后付费率:trial.pay+'%',新增排班费元:trial.fee}
  const j=journal('仁和家运营',8,'S-RHJ-2611-1026','RHJ-2611-1026','仁和家 · 周末体检补位试算 · '+trial.slots+' 个名额',input,opts)
  return rtFamRun(j,trial)
 }
 const seed=stationTrial(rhFamCalc({slots:80,pay:62.5,fee:1200}),true)
 const family=safe(input=>{
  if(!rhFamScope()||!['全公司',rtFamPeriod.所属机构].includes(S.ws))return null
  const {slots,pay,fee}=input
  if(![slots,pay,fee].every(Number.isFinite)||slots<0||slots>120||pay<0||pay>100||fee<0||fee>3000)return null
  return stationTrial(rhFamCalc({slots,pay,fee:slots?fee:0}))
 })
 function resultOf(element){
  const copy=element.querySelector('.abody').cloneNode(true)
  // Metrics double as links in the brief. Preserve their displayed values before removing controls.
  for(const stat of copy.querySelectorAll('.rhh-stat')){
   stat.replaceWith('\n'+Array.from(stat.querySelector('.rhh-stat-text').children,e=>e.textContent.trim()).join(' · '))
  }
  copy.querySelectorAll('.acts,.agents-used,.trace,button,.knext').forEach(e=>e.remove())
  // Preserve column boundaries and row breaks when the reply contains a table.
  for(const row of copy.querySelectorAll('.tr,.mc,.ch,.src'))row.textContent=Array.from(row.childNodes,n=>n.textContent.trim()).filter(Boolean).join(' · ')+'\n'
  const parts=Array.from(copy.children,e=>e.textContent.trim()).filter(Boolean)
  return parts.join('\n')||text(copy)
 }
 let chat=null
 const kbThreads=new WeakMap()
 const answer=safe((q,type,element,kbMessage)=>{
  const key=[rhChatEpoch,S.ws,S.role].join('|')
  if(!kbMessage&&chat?.key!==key)chat={key,id:'S-CHAT-'+unique(),turn:0}
  if(kbMessage&&!kbThreads.has(S.askHist))kbThreads.set(S.askHist,{id:'S-KB-'+unique(),turn:0})
  const thread=kbMessage?kbThreads.get(S.askHist):chat
  const query=rhCleanQ(q),explicit=AGENTS.findIndex(a=>q.startsWith('@'+a.n+' '))
  const observed=Array.from(element.querySelectorAll('.agents-used [data-agent]'),el=>+el.dataset.agent)
  const morning=!kbMessage&&type==='job'&&rhMorning.context(query)
  const fam=!morning&&!kbMessage&&type==='job'&&rhFamTopic(query)
  const fallback=fam?8:kbMessage?({claim:0,uw:4,cs:3,sales:10}[kbMessage.extra?.[0]?.id]??7)
   :type==='job'?(rhJobMatch(query)?.[4]??rhDesk().employees[0]):8
  const agent=explicit>=0?explicit:(observed[0]??fallback)
  const collaborators=[...new Set(observed.filter(i=>i!==agent))]
  const audit=text(element.querySelector('.trace .ok')).match(/AU-\d+/)?.[0]
  const ids=kbMessage?.cites||Array.from(element.querySelectorAll('.src[data-kbid]'),e=>e.dataset.kbid)
  const facts=Array.from(element.querySelectorAll('.mc,.table .tr:not(.th)'),row=>Array.from(row.children,text))
  const ref=query.match(/(?:T|CLM|UW|POS)-\d{4}-\d{4}/)?.[0]||audit||'MSG-'+unique()
  const input={提问:q,轮次:++thread.turn,上下文:kbMessage?ctxName(kbMessage.ctx):S.ws,指定员工:explicit<0?'自动匹配':AGENTS[agent].n}
  const receipt=type==='metric'?JSON.parse(element.querySelector('[data-receipt]')?.dataset.receipt||'{}'):null
  const readEvidence=()=>evidence(ids).map((source,i)=>({...source,版本:receipt?.kb_refs?.find(k=>k.id===ids[i])?.version||kbMessage?.metricDoc?.refs?.[ids[i]]||source.版本}))
  const output={答复:resultOf(element),...(receipt?{服务回执:receipt.request_id}:{}),...(audit?{证据编号:audit}:{}),...(ids.length?{来源:readEvidence()}:{})}
  const status=type==='kbmiss'||(type==='metric'&&JSON.parse(element.querySelector('[data-receipt]')?.dataset.receipt||'{}').status!==200)?'review':'ok'
  const j=journal(kbMessage?'知典知识平台':'对话',agent,thread.id,ref,redact(query).slice(0,36)||'数字员工问答',input)
  const route=[agent,...collaborators].map(i=>AGENTS[i].id)
  const mode=morning?'AI 经营晨报':fam?'仁和家经营分析':{metric:'招商问数',schedule:'定时任务草案',job:'岗位简报',workflow:'工作流草案',report:'经营简报',knowledge:'知识问答',kbmiss:'知识缺口',agent:'数字员工监控',claims:'理赔分析',regulation:'制度比对',task:'待办',actions:'行动清单',business:'经营分析',value:'价值分析'}[type]||'业务咨询'
  j.log('guardrail','校验上下文与员工范围',{岗位:role(),机构:S.ws},{场景:mode,主处理:route[0],协作:route.slice(1),处理环节:STEPS[type]})
  const first=text(element.querySelector('.atext'))||output.答复
  const context=type==='job'&&!fam?rhDesk().metrics.map(([指标,值,单位])=>({指标,值,单位})):facts
  const simulatedMs=Number(text(element.querySelector('.trace')).match(/([\d.]+) 秒/)?.[1])*1000
  collaborators.forEach(i=>{
   const name=AGENTS[i].n,request={问题:query,范围:S.ws}
   j.step(i,name+' · 协作',request,({tool,generate})=>{
    const findings=ids.length?evidence(ids):facts.filter(r=>r.join('').includes(AGENTS[i].cat))
    const out={业务域:AGENTS[i].biz,资料:findings.length?findings:AGENTS[i].kb}
    tool(AGENTS[i].tools[0],'读取协作资料',request,out)
    generate({任务:'整理'+name+'相关资料',...out},out)
    return out
   })
  })
  j.step(agent,AGENTS[agent].n,{场景:mode,问题:query},({tool,child,generate})=>{
   const request={问题:query,范围:input.上下文}
   let material
   if(morning?.denied){
    material={可访问试点:false,取数:false}
    child('guardrail','岗位或机构范围不匹配',{范围:S.ws},material,18)
   }else if(morning){
    material={来源:morning.source,口径:morning.calc,结论:morning.title,解释:morning.answer}
    tool('brief.read','读取仁和家日运营快照',{站点:'苏州甲企园区站',统计日:'2026-11-'+(morning.day-1),专题:morning.key},material)
   }else if(fam&&(!rhFamScope()||rhFamLimit(query))){
    material={可访问试点:false,取数:false}
    child('guardrail','当前范围或口径无试点数据',{范围:S.ws,岗位:role()},material,18)
   }else if(fam==='actions'){
    material={使用说明:'登记行动、责任岗位、目标和复查结果，按同一口径复核',读取个人记录:false}
    child('retrieval','读取行动跟踪说明',{主题:'仁和家行动跟踪'},material,35)
   }else if(fam){
    material=rtFamEvidence(fam)
    tool('dw.query','读取仁和家试点汇总',{...rtFamPeriod,主题:fam},material)
   }else if(type==='metric'){
    material=JSON.parse(element.querySelector('[data-receipt]')?.dataset.receipt||'{}')
    tool('metric.resolve','匹配指标与权限',request,{编码:material.code,状态:material.status})
    if(material.status===200)tool('metric.get','调用数据服务',request,material)
    else child('guardrail','暂停取数',request,material,20,{status:'review'})
    if(ids.length)tool('kb.search','读取绑定的口径依据',{文档:ids},readEvidence())
   }else if(type==='knowledge'||type==='kbmiss'||ids.length){
    material={命中数:ids.length,引用:readEvidence()}
    tool('kb.search','检索知识目录',request,{文档:ids})
    child('retrieval','载入引用版本',{文档:ids},material,86)
   }else if(type==='schedule'||type==='workflow'){
    material={草案:first,已启用:false}
    tool('draft.preview','解析触发条件并预览',request,material)
   }else{
    const code=({agent:'monitor.query',job:'brief.read',task:'task.list',actions:'task.create'})[type]||AGENTS[agent].tools[0]
    material={场景:mode,数据:context.length?context:first}
    tool(code,type==='actions'?'生成行动清单':'读取'+mode+'结果',request,material)
   }
   if(type==='kbmiss'){
    child('guardrail','未找到已发布依据，停止生成',material,{处理:'转交知识负责人'},18,{status})
   }else{
    generate({问题:query,资料:material,协作员工:route.slice(1)},output,S.model)
   }
   return output
  },status)
  j.log('event',type==='kbmiss'?'登记知识缺口':'呈现答复',{轮次:input.轮次},{呈现:true,证据编号:audit||ref},15,{status})
  // A 14-second sample report may render within two seconds in the prototype.
  // Keep subsequent turns in chronological order when replies arrive rapidly.
  const now=Date.now(),elapsed=Math.min(simulatedMs,now-(thread.last||0))
  thread.last=now
  return j.finish(output,status,elapsed||undefined)
 })
 // The knowledge window has its own session list. Restored messages use silent
 // resolution and must never be counted as new user queries.
 const resolveKnowledge=resolveAsk
 resolveAsk=function(m,silent){
  const result=window.MC?.knowledge?.(m)?m:resolveKnowledge(m,silent)
  if(!silent)queueMicrotask(()=>{
   const reply=document.querySelector('#km'+m.id+' .amsg')
   if(reply&&S.askHist.includes(m))answer(m.q,m.gap?'kbmiss':'knowledge',reply,m)
  })
  return result
 }
 // schedule.js saves the preview before this listener runs. Opening history only
 // reads it, so viewing the same preview never creates a second trace.
 let lastTrial=null
 document.addEventListener('click',safe(e=>{
  const button=e.target.closest('[data-rht="trial"]')
  if(!button||S.view!=='schedule')return
  const run=rhLoad('calendar.'+rhJob()+'.'+S.ws,null)?.runs?.[0]
  if(!run||run.id===lastTrial)return
  lastTrial=run.id
  // Internal timestamp IDs are encoded before applying long-number redaction.
  const code=id=>id.replace(/^([nr])(\d{13})$/,(_,prefix,ms)=>prefix+Number(ms).toString(36))
  const pid=code(button.closest('[data-id]')?.dataset.id||run.id)
  const channel=['站内消息','企业微信','邮件'][run.output]
  const period={day:'每天',work:'工作日',week:'每周'+'日一二三四五六'[run.day%7],month:run.day?'每月'+run.day+'日':'每月末'}[run.freq]
  const agent=+run.agent,info=run.result
  const input={计划:pid,任务:run.text,触发:'手动试运行',周期:period+' '+run.time,预览渠道:channel}
  const output={标题:info.title,内容:info.summary,入口:info.link.href,实际发送:false}
  const j=journal('定时任务',agent,'S-PLAN-'+rhJob()+'-'+S.ws+'-'+pid,'RUN-'+code(run.id),'试运行 · '+run.name,input)
  const blocked=info.title==='请确认任务权限'
  j.log('guardrail','检查计划访问权限',{岗位:role(),任务:run.name},{可读取:!blocked},20,
   blocked?{status:'error',error:'当前岗位权限不足'}:{})
  if(blocked)return j.finish(output,'error')
  j.step(agent,AGENTS[agent].n,input,({tool,generate})=>{
   const material={标题:info.title,摘要:info.summary}
   const domain=info.link.href.split(/[/?]/).filter(v=>!['#','workbench'].includes(v))[0]
   tool(domain+'.read','读取计划所需数据',{范围:S.ws,任务:run.text},material)
   generate({任务:run.text,数据:material,渠道:channel},output)
   return output
  })
  j.log('event','展示试运行预览',{渠道:channel},{实际发送:false,原计划变更:false})
  return j.finish(output)
 }))
 const review=safe((id,html)=>{
  const t=TASKS.find(task=>task.id===id),message=plain(html)
  if(!t||!S.rD)return
  const field=message.match(/修改「([^」]+)」/)?.[1]
  const edited=!!field,undo=message.includes('撤回处理结果')
  const action=edited?'更正字段':undo?'撤回处理':S.rres[id]||'人工处理'
  const status=S.done.has(id)&&!action.includes('转人工')?'ok':'review'
  const input={案件:id,业务:t.tn,预审:t.ai,置信度:t.cf}
  const output={操作:action,岗位:role(),结果:S.done.has(id)?'已处理':'待处理',
   详情:edited&&/身份|证件|账户|银行|电话|姓名|手机|住址|地址|申请人|投保人|被保险人/.test(field)?'修改「'+field+'」 · 内容已隐藏':message}
  const j=journal('审核台',t.ag,'S-'+id.replace(/^T-/,''),id,t.t.split(' · ')[0]+' · '+action,input)
  j.step(t.ag,AGENTS[t.ag].n+' · 读取已有预审',{案件:id},({tool,child})=>{
   tool(AGENTS[t.ag].tools[0],'核对预审快照',{案件:id},input)
   const ids=S.rD.basis||[]
   if(ids.length)child('retrieval','载入预审依据',{编号:ids},{引用:evidence(ids)},53)
   return {预审:t.ai,置信度:t.cf,依据:ids}
  })
  j.log('event',action,{案件:id,岗位:role()},output,28,{status})
  j.log('event','更新处理记录',{案件:id},{队列:output.结果,证据编号:message.match(/AU-\d+/)?.[0]||'本地操作记录'})
  return j.finish(output,status)
 })
 const originalLog=tlogPush
 tlogPush=function(id,html){
  originalLog(id,html)
  review(id,html)
 }
 const sandboxId=unique()
 const sandbox=safe((id,q,response)=>{
  const b=BUILDS.find(it=>it.id===id)
  if(!b)return
  const input={实例:b.n,构建:id,测试用例:q},output={答复:response,环境:'沙箱',写回生产:false}
  const status=/转人工|违例|补正/.test(response)?'review':'ok'
  const ref=q.match(/(?:T|POS|CLM|UW)-\d{4}-\d{4}/)?.[0]||id
  const j=journal('配置台测试',b.ag,'S-TEST-'+id+'-'+sandboxId,ref,b.n+' · 测试对话',input)
  j.step(b.ag,b.n,input,({tool,child,generate})=>{
   const ids=response.match(/k-[a-z-]+/g)||[]
   if(ids.length)child('retrieval','检索已挂载知识',{问题:q},{引用:evidence(ids)},64)
   const calls=response.match(/policy\.query|kb\.search|task\.create|tool\.ocr\.invoice/g)||[]
   for(const code of calls){
    const labels={'policy.query':'检查保单与批单','kb.search':'查找核保依据','task.create':'生成复核任务草案','tool.ocr.invoice':'核对发票金额'}
    const result=code==='kb.search'?{引用:ids,未命中:!ids.length}:code==='task.create'?{事项:'人工补正',写回生产:false}:{结果:response.split('\n调用')[0]}
    tool(code,labels[code],input,result)
   }
   generate({测试用例:q,引用:ids,调用:calls},output)
   return output
  })
  j.log('event','显示沙箱答复',{构建:id},{写回生产:false},18,{status})
  return j.finish(output,status)
 })
 const originalAnswer=bAnswer
 bAnswer=function(id,q){
  const response=originalAnswer(id,q)
  const trace=sandbox(id,q,plain(response))
  if(!trace||!can('platform'))return response
  return response+`<br><button class="rt-inline" data-go="${esc(rtHref(trace))}">${rhI('route',14)}查看运行日志</button>`
 }
 const toolCode={
  '客户画像（脱敏）':'customer.query.masked','坐席派发':'task.create','语音转写':'call.read',
  '整改任务':'task.create','影响清单生成':'report.generate','任务派发 45 项':'task.create',
  '12 系统取数':'dw.query','报告生成':'report.generate','企业微信推送':'wecom.push',
  '批单解析':'policy.query','回写核心系统':'policy.update','规则引擎':'uw.rule',
  '一键承保':'policy.issue','有效期扫描':'kb.search','负责人提醒':'wecom.push'
 }
 const flow=safe((f,ok,au,t0)=>{
  const steps=ok?S.run.steps:S.run.steps.slice(0,S.run.i+1)
  const primary=({F1:0,F2:1,F3:3,F4:7,F5:8,F6:5,F7:4,F8:7})[f.id]??f.ags?.[0]??8
  const input={流程:f.n,流程编号:f.id,触发:f.trg,实例:S.curRid}
  const entries=Array.from(document.querySelectorAll('#rlog>div'),text)
  const approvals=entries.filter(line=>line.includes('人工确认通过'))
  const output={结果:text($('#rres p')),证据编号:au,已执行节点:steps.length,环境:'本地演示，未写入业务系统或发送消息',执行日志:entries}
  const session=({F1:'S-2611-0081',F6:'S-2611-0074'})[f.id]||'S-'+S.curRid
  const j=journal('智能工作流',primary,session,S.curRid,f.n,input)
  let previous=f.trg,agent=primary
  steps.forEach(([name,desc,tags,raw,flag],i)=>{
   const rejected=!ok&&i===steps.length-1
   const status=rejected?'review':'ok'
   const request={步骤:i+1,描述:desc,上一步:previous}
   const result={结果:rejected?text($('#rnodes .rnode.fail .out')):plain(raw)}
   const owner=tags.find(t=>t[0]==='ag')?.[1]||''
   const picked=AGENTS.findIndex(a=>owner.includes(a.id)||owner.includes(a.n))
   if(picked>=0)agent=picked
   j.step(agent,name,request,({tool,child,generate})=>{
    for(const [kind,label] of tags){
     if(kind==='tool')tool(toolCode[label]||label,'调用 '+label,request,result)
     if(kind==='kb')child('retrieval','检索知识',{依据:label},{文档:evidence([label]),...result},60)
    }
    if(owner)generate({员工:owner,...request},result,AGENTS[agent].model,'生成'+name+'结果')
    if(flag==='HUMAN')child('event',rejected?'人工驳回':'人工确认通过',{岗位:role(),...request},{...result,记录:rejected?entries.find(line=>line.includes('人工驳回')):approvals.shift()},140,{status})
    return result
   },status)
   previous=result.结果
  })
  return j.finish(output,ok?'ok':'review',Date.now()-t0)
 })
 return {answer,flow,family,seed}
})()
const rtFixtures=rhTraceFixtures(rhDemoJournal.seed)

