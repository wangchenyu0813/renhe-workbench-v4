// Schedules are local plans. Only explicit trial runs produce records, never background jobs.
;(() => {
 'use strict'
 const pad=n=>String(n).padStart(2,'0')
 const week='日一二三四五六'
 const frequencies={day:'每天',work:'工作日',week:'每周',month:'每月'}
 const outputs=['站内消息','企业微信','邮件']
 const morningTitle='AI 经营晨报'
 const morningHref='#/schedule/new?q='+encodeURIComponent('每个工作日 08:00 '+morningTitle)
 const isMorning=t=>t.name===morningTitle
 const examples={
  mgr:['每天早上 8 点生成经营简报','每周一 9 点分析各渠道投入产出','每月末 17 点生成产品运营复盘'],
  channel:['工作日 8 点半汇总银保网点产能','每周一 9 点对比各渠道费用率','每月末 17 点整理续期风险清单'],
  product:['每周一 9 点汇总家庭保障需求','每周五 16 点检查产品服务预算','每月末 17 点生成产品运营复盘'],
  biz:['每天下午 5 点汇总理赔临期案件','工作日 8 点半整理理赔补件清单','每周五 16 点汇总客服质检结果'],
  cfg:['工作日 9 点检查数字员工评测异常','每周一 10 点扫描即将到期的知识','每月末 16 点汇总数字员工运行质量']
 }
 const group=()=>examples[rhJob()]||examples.mgr
 const key=()=>'calendar.'+rhJob()+'.'+S.ws
 const save=state=>rhSave(key(),state)
 const topicOf=t=>{
  if(rhFamTopic(t))return 'family'
  const rules=[['monitor',/数字员工|监控|评测|回炉/],['knowledge',/知识|监管|制度/],['claims',/理赔|赔付|补件|案件/],['renew',/续期|续保/],['qc',/质检|通话|客服/],['channel',/银保|网点|渠道|投入产出/],['product',/产品|家庭|保障|服务预算|条款/],['report',/经营|保费|业绩|简报|日报|周报/]]
  return rules.find(x=>x[1].test(t))?.[0]||'custom'
 }
 const suggest={family:8,monitor:8,knowledge:7,claims:0,renew:1,qc:3,channel:10,product:2,report:8,custom:8}
 const digit=s=>{
  if(!s)return 0
  if(/^\d+$/.test(s))return Number(s)
  const n='零一二三四五六七八九'.indexOf(s.replace('两','二'))
  if(n>=0)return n
  if(s.includes('十')){const [a,b]=s.split('十');return (a?digit(a):1)*10+digit(b)}
  return 0
 }
 const parse=text=>{
  let v=text.trim().normalize('NFKC').replace(/(\d)\s+(?=[点时分])/g,'$1')
  const byWeek=v.match(/每(?:个)?(?:周|星期)([日天一二三四五六1-7])?/)
  const byMonth=v.match(/每(?:个)?月(?:的)?\s*(末|底|最后一天|初|[零一二三四五六七八九十两0-9]{1,3}\s*[号日])?/)
  const byDay=v.match(/(?:每个|每)?工作日|每天|每日|每早|每晚/)
  const withoutRepeat=v.replace(byMonth?.[0]||byWeek?.[0]||byDay?.[0]||'','')
  const at=withoutRepeat.match(/(早晨|早上|上午|中午|下午|晚上|凌晨|傍晚|晚间|早|晚)?\s*([0-9零一二三四五六七八九十两]{1,3})\s*(?:[:点时])\s*(半|一刻|三刻|[0-9零一二三四五六七八九十两]{1,3}分?)?/)
  const freq=byMonth?'month':byWeek?'week':byDay?.[0].includes('工作日')?'work':'day'
  const monthly=byMonth?.[1]||'1'
  let day=freq==='week'?(week.indexOf(byWeek[1])===0||byWeek[1]==='天'?7:Math.max(1,week.indexOf(byWeek[1]),Number(byWeek[1])||0)):freq==='month'?(/末|底|最后/.test(monthly)?0:Math.min(31,digit(monthly.replace(/[号日\s]/g,''))||1)):1
  let h=at?digit(at[2]):9,m=at?.[3]||''
  m=({半:30,一刻:15,三刻:45})[m]??digit(m.replace('分',''))
  if((/下午|晚上|傍晚|晚间|每晚/.test(v)||at?.[1]==='晚')&&h<12)h+=12
  if(/中午/.test(v)&&h<11)h+=12
  if(/凌晨|上午/.test(v)&&h===12)h=0
  const time=h>23||m>59?'':pad(h)+':'+pad(m)
  const output=/微信|企微/.test(v)?1:/邮件|邮箱/.test(v)?2:0
  const agent=suggest[topicOf(v)]
  const body=withoutRepeat.replace(at?.[0]||'','').trim()
  if(/^(?:请|帮我|给我|新建|创建|订阅|自动|生成|推送|发送|一份|[，,\s])*AI\s*经营晨报(?:[，,。\s].*)?$/i.test(body)){
   return {name:morningTitle,text:'汇总当前岗位和机构的经营变化、异常原因及今日跟进建议。',freq:byDay||byWeek||byMonth?freq:'work',time:at?time:'08:00',day,agent:suggest.report,output,on:true}
  }
  const name=body.replace(/^(请|帮我|给我|创建|新建|一个|定时任务|定时|自动|提醒我|[，,。:：\s])+/g,'').replace(/[，,\s]*(?:并)?(?:通过)?(?:企业微信|企微|邮件|站内消息)?(?:推送|发送|发给|发到|通知我).*$/,'').replace(/[。！.]+$/,'').trim()
  return {name:name.slice(0,40),text:body.slice(0,300),freq,time,day,agent,output,on:true}
 }
 const defaults=()=>({items:group().map((p,i)=>({...parse(p),id:'p'+i,on:i!==2,output:i===1?1:0})),runs:[]})
 const read=()=>rhLoad(key(),defaults())
 // Wall-clock arithmetic in China Standard Time, independent of device timezone.
 const now=()=>new Date(Date.now()+8*3600000)
 const stamp=d=>d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate())+' '+pad(d.getUTCHours())+':'+pad(d.getUTCMinutes())
 function next(t){
  if(!t.time)return '请选择有效时间'
  const start=now(),d=new Date(start)
  const [h,m]=t.time.split(':').map(Number)
  d.setUTCHours(h,m,0,0)
  for(let i=0;i<64;i++,d.setUTCDate(d.getUTCDate()+1)){
   if(d<=start)continue
   const dow=d.getUTCDay()
   if(t.freq==='work'&&(dow===0||dow===6))continue
   if(t.freq==='week'&&dow!==t.day%7)continue
   if(t.freq==='month'&&(t.day===0?new Date(+d+86400000).getUTCDate()!==1:d.getUTCDate()!==t.day))continue
   return (i<2?['今天','明天'][i]:stamp(d).slice(5,10))+' '+t.time
  }
  return '请检查计划'
 }
 const cycle=t=>frequencies[t.freq]+(t.freq==='week'?week[t.day%7]:t.freq==='month'?t.day?t.day+' 日':'末':'')+' '+t.time
 // A single subscription per job and scope, edited through the usual plan editor.
 window.rhMorningPlan=()=>{
  const t=read().items.find(isMorning)
  return t?{enabled:t.on,time:t.time,label:cycle(t),href:morningHref}:null
 }
 window.rhMorningSetup=()=>go(morningHref)
 function preview(t){
  if(isMorning(t)){
   const summary=typeof rhMorningSummary==='function'?rhMorningSummary():rhDesk().summary.slice(0,2).join('')
   return {title:morningTitle,summary,link:{text:'查看当日晨报',href:'#/home/morning'}}
  }
  const topic=topicOf(t.name+' '+t.text)
  const pending=TASKS.filter(x=>x.ty==='claim'&&!S.done.has(x.id))
  const risks=pending.filter(x=>x.p==='h')
  const {rate,bank,renew,expense,eff}=rhCockpitData(S.ws)
  const plan=rhLoad('product.family.v1.'+S.ws+'.'+S.role,null)
  const cost=plan?plan.form.counts.reduce((v,n,i)=>v+n*[30,90,15][i],0)*(plan.form.provider?1.2:1):120
  const follow=rhLoad('chx.'+S.role+'.'+S.ws+'.tasks',[])
  if(topic==='family'){
   const k=rhFamTopic(t.name+' '+t.text)||'overview'
   if(rhFamScope()&&rhFamLimit(t.text))return {title:'试点范围待核对',summary:rhFamLimit(t.text),link:{text:'查看苏州 10 月试点',href:rhFamURL(k)}}
   return rhFamScope()?{title:'仁和家 · '+rhFamNames[k]+' · 10 月',summary:rhFamAnswers[k]+' 当前还有 '+rhFamOps.follow().length+' 项经营行动待跟进。',link:{text:'查看'+rhFamNames[k],href:rhFamURL(k)}}:{title:'无试点数据',summary:'当前岗位或机构没有可用的试点样本。',link:{text:'返回工作台',href:'#/workbench'}}
  }
  const items={
   report:['新单保费达成 '+rate+'%','银保渠道达成 '+bank+'%，综合费用率 '+expense+'%，续期率 '+renew+'%。建议比较不同渠道的费用和产出。','查看经营驾驶舱','#/workbench/cockpit'],
   channel:['银保渠道达成 '+bank+'%','低于自营与互联网 24 个百分点。重点核对有效网点率及网点排班。当前已保存 '+follow.length+' 项渠道行动。','核对银保差异','#/workbench/channel/diagnose?c=0&t=0&p=0&f=0'],
   claims:[pending.length+' 件理赔样例待复核',pending.length?'其中 '+risks.length+' 件优先处理。请先核对 '+pending[0].id+' 的材料是否齐全。':'当前样例中的理赔案件均已处理。','查看任务队列','#/tasks'],
   product:[['学龄前家庭','小学家庭','青少年家庭'][plan?.profile??1]+' · 方案 V'+(plan?.version||1),'服务费用上限为 '+Number(cost.toFixed(2))+' 元 / 人年，预算 '+(plan?.form.limit??250)+' 元 / 人年。'+(cost>(plan?.form.limit??250)?'已超预算，请调整服务次数。':'建议核对服务时限与合作机构覆盖范围。'),'核对设计方案','#/workbench/product/design'],
   renew:['到期保单分层提醒','按到期日与联系状态分组，优先核对失联及高风险保单，外呼前由坐席复核。','查看续期分层','#/workbench/renew'],
   qc:['客服质检违例率 1.8%','本月已质检 5.2 万通，重点复核疑似承诺收益的话术并核对通话原文。','查看数字员工','#/agents'],
   knowledge:['知识有效期检查','高血压核保规则和安康医疗产品说明即将到期。请确认最新版本和受影响的数字员工。','查看知识库','#/kb'],
   monitor:['团险保全审核准确率 94.8%','低于 95% 门槛。核对人工复核状态，补充异常样本后重新评测。','查看评测','#/platform/eval'],
   custom:['任务执行预览','已生成「'+t.name+'」的计划。此自定义任务暂无匹配的业务样例，请在智能工作流中补充数据源和输出规则。','查看智能工作流','#/flows']
  }
  if(topic==='product'&&/需求/.test(t.name))items.product=['三个家庭客群的需求差异','学龄前家庭重视报告解读，小学家庭关注照护带来的收入缺口，青少年家庭关注异地就医协助。','查看需求洞察','#/workbench/product/need']
  if(topic==='channel'&&/费用率|投入产出/.test(t.name))items.channel=['渠道费用率 '+expense+'%','每元费用带来 '+eff.toFixed(2)+' 元新单保费（含分摊费用）。请核对银保网点及线上渠道的产出差异。','查看渠道对比','#/workbench/channel/compare?t=0&f=0&p=0']
  if(topic==='monitor'&&/运行/.test(t.name))items.monitor=['107 个数字员工在线','今日处理 18.6 万件。请关注低于门槛的团险保全审核，确认人工接管情况。','查看监控','#/platform/monitor']
  if(topic==='claims'&&/补件/.test(t.name)&&!S.done.has('T-2611-0081'))items.claims=['待补件 · T-2611-0081','收款账户尚未填写，请核对附件后由审核员确认补件范围。','查看原始材料','#/review/T-2611-0081']
  const [title,summary,label,path]=items[topic]
  const [,v,...a]=path.split('?')[0].split('/')
  if(!rhCanRoute(v,a))return {title:'请确认任务权限',summary:'该任务涉及当前岗位不可查看的内容，未生成业务数据。请重新选择任务或切换岗位。',link:{text:'浏览工作台',href:'#/workbench'}}
  return {title,summary,link:{text:label,href:path}}
 }
 const options=(obj,value)=>Object.entries(obj).map(([k,v])=>'<option value="'+k+'" '+(String(value)===k?'selected':'')+'>'+esc(v)+'</option>').join('')
 function fields(form){
  const d=new FormData(form)
  return {name:d.get('name').trim(),text:d.get('text').trim(),freq:d.get('freq'),day:+d.get('day'),time:d.get('time'),agent:+d.get('staff'),output:+d.get('output')}
 }
 function edit(t){
  if(!t.id&&isMorning(t))t=read().items.find(isMorning)||t
  const editing=!!t.id
  const morning=isMorning(t)
  const workers=Object.fromEntries(AGENTS.flatMap((a,i)=>a.st==='已发布'?[[i,a.n]]:[]))
  rhModal(morning?(editing?'管理晨报订阅':'订阅 AI 经营晨报'):(editing?'编辑定时任务':'新建定时任务'),`<form class="rht-editor" data-id="${t.id||''}">
   <label>任务名称<input name="name" maxlength="40" value="${esc(t.name)}" ${morning?'readonly':''} required placeholder="例如，经营早报"></label>
   <label>执行内容<textarea rows="2" name="text" maxlength="300" ${morning?'readonly':''} required placeholder="描述数字员工需要完成的工作">${esc(t.text)}</textarea></label>
   <div class="rht-pair"><label>执行员工<select name="staff">${options(workers,t.agent)}</select></label>
   <label>交付方式<select name="output">${options(outputs,t.output)}</select></label></div>
   <div class="rht-pair"><label>重复频次<select name="freq">${options(frequencies,t.freq)}</select></label>
   <label hidden>执行日<select name="day"></select></label>
   <label>执行时间<input name="time" type="time" required value="${esc(t.time)}"></label></div>
   ${morning&&editing?'<label>订阅状态<select name="enabled">'+options(['已暂停','已启用'],Number(t.on))+'</select></label>':''}
   <div class="rht-next" aria-live="polite"></div>
   <p class="rht-tip">${esc(rhJobName())} · ${esc(S.ws)} · 以频次和时间设置为准（北京时间）。仅本地演示，不会在后台执行或对外发送。</p>
   <div class="rht-footer">${editing?'<button type="button" class="rht-delete" data-rht="remove" data-id="'+t.id+'">删除任务</button>':''}<button type="button" class="rh-btn" data-rh="dismiss">取消</button><button class="rh-btn primary">${editing?'保存修改':'创建并启用'}</button></div>
  </form>`)
  const form=$('.rht-editor')
  const dayOptions=val=>{
   const f=form.elements.freq.value,day=form.elements.day
   day.parentNode.hidden=f!=='week'&&f!=='month'
   day.innerHTML=options(f==='week'?Array.from({length:7},(_,i)=>'周'+week[(i+1)%7]).reduce((a,x,i)=>({...a,[i+1]:x}),{}):['最后一天',...Array.from({length:31},(_,i)=>(i+1)+' 日')],val)
  }
  const update=()=>{
   const s=fields(form),enabled=form.elements.enabled?form.elements.enabled.value==='1':t.on
   $('.rht-next').innerHTML=rhI('calendar-clock',17)+'<span>'+(enabled?'下次计划 '+next(s):'已暂停，启用后下次计划 '+next(s))+(s.freq==='month'&&s.day>28?' · 当月无该日则跳过':s.freq==='work'?' · 周一至周五':'')+'</span>'
  }
  dayOptions(t.day);update()
  form.oninput=e=>{if(e.target.name==='freq')dayOptions(1);e.target.setCustomValidity?.('');update()}
  form.onsubmit=e=>{
   e.preventDefault()
   const value=fields(form)
   if(form.elements.enabled)value.on=form.elements.enabled.value==='1'
   for(const k of ['name','text'])if(!value[k]){const input=form.elements[k];input.setCustomValidity('请填写完整内容');input.reportValidity();return}
   const state=read()
   if(isMorning(value)&&state.items.some(item=>isMorning(item)&&item.id!==t.id)){
    const input=form.elements.name
    input.setCustomValidity('当前范围已有晨报订阅，请编辑原计划。');input.reportValidity();return
   }
   if(editing)state.items=state.items.map(item=>item.id===t.id?{...item,...value}:item)
   else state.items.unshift({...value,id:'n'+Date.now(),on:true})
   save(state);$('#rh-modal').close();go('#/schedule')
   toast(editing?'已保存修改':'定时任务已创建 · 本地模拟')
  }
 }
 function result(run){
  const info=run.result
  rhModal('试运行结果',`<div class="rht-result">
   <div class="rht-meta">${rhI('circle-check',16)} 试运行完成　${esc(run.date)}</div>
   <h3>${esc(run.name)}</h3><p>${esc(run.text)}</p>
   <div class="rht-paper"><b>${esc(info.title)}</b><p>${esc(info.summary)}</p><button data-go="${esc(info.link.href)}">${esc(info.link.text)} ${rhI('arrow-up-right',14)}</button></div>
   <p>${esc(S.ws)} · ${esc(AGENTS[run.agent].n)} · ${esc(outputs[run.output])}预览</p>
   <p class="rht-tip">仅使用模拟样例，未对外发送。原计划保持不变。</p></div>`,
   `<button class="rh-btn" data-go="#/schedule/records">查看运行记录</button><button class="rh-btn primary" data-rh="dismiss">完成</button>`)
 }
 function showFlow(t){
  const flowId={report:'F5',claims:'F1',renew:'F2',qc:'F3',knowledge:'F8'}[topicOf(t.name+' '+t.text)]
  const flow=FLOWS.find(f=>f.id===flowId)
  const list=[['按计划触发',cycle(t)+' · '+S.ws],[AGENTS[t.agent].n,t.text],['结果预览',outputs[t.output]+' · 仅供本人查看']]
  rhModal('查看工作流',`<div class="rht-result"><h3>${esc(t.name)}</h3>
   ${list.map(([k,v],i)=>`<div class="rht-node"><i>${i+1}</i><div><b>${esc(k)}</b><p>${esc(v)}</p></div></div>`).join('')}
   ${flow?`<div class="rht-paper"><b>相关流程 · ${esc(flow.n)}</b><p>${flow.chain.map(s=>esc(s[1])).join(' → ')}</p></div>`:''}
   <p class="rht-tip">预览仅模拟本次任务，不会启动关联流程。</p></div>`,
   `<button class="rh-btn" data-go="#/flows">查看智能工作流</button><button class="rh-btn primary" data-rht="trial" data-id="${t.id}">试运行</button>`)
 }
 const iconByTopic={family:'house',report:'file-chart-column',channel:'chart-no-axes-combined',product:'package-open',claims:'clipboard-check',renew:'calendar-check',qc:'headphones',knowledge:'book-open',monitor:'activity',custom:'clock-3'}
 function row(t,history){
  const topic=topicOf(t.name+' '+t.text)
  return `<article class="rht-item" data-id="${t.id}">
   <button class="rht-main" data-rht="${history?'result':'edit'}"><span class="rht-symbol rht-${topic}">${rhI(iconByTopic[topic],21)}</span>
    <span><strong>${esc(t.name)}</strong><small>${esc(AGENTS[t.agent].n)} · ${esc(outputs[t.output])}</small></span></button>
   ${history?`<div class="rht-cycle"><b>${esc(t.date)}</b><small>手动试运行</small></div><span class="rht-meta">${rhI('circle-check',15)} 已完成</span>
    <div class="rht-ops"><button class="rh-btn" data-rht="result">查看结果 ${rhI('chevron-right',14)}</button></div>`
   :`<div class="rht-cycle"><b>${cycle(t)}</b><small>${t.on?'下次 '+next(t):'未安排下次执行'}</small></div>
   <button class="rht-switch" role="switch" aria-checked="${t.on}" aria-label="${t.on?'暂停':'启用'}${esc(t.name)}" data-rht="toggle"><i></i>${t.on?'已启用':'已暂停'}</button>
   <div class="rht-ops"><button class="rh-btn" data-rht="trial">${rhI('play',14)}试运行</button>
    <button data-rht="flow" title="查看工作流" aria-label="查看工作流">${rhI('workflow',17)}</button><button data-rht="edit" title="编辑任务" aria-label="编辑任务">${rhI('pencil',16)}</button></div>`}
  </article>`
 }
 let pending
 window.rhScheduleDraft=(text='')=>{pending=String(text).slice(0,300);go('#/schedule')}
 R.schedule=([tab],q)=>{
  $('#composer').classList.add('hide')
  const state=read(),history=tab==='records',rows=history?state.runs:state.items
  const enabled=state.items.filter(t=>t.on).length
  const prompt=pending??(tab==='new'?q.get('q')||'':null)
  pending=null
  const pane=$('#view-schedule')
  pane.innerHTML=`<div class="rht-wrap">
   <header class="rht-head"><div><h1>定时任务</h1><p>${esc(rhJobName())} · ${esc(S.ws)}　已启用 ${enabled} 项计划</p></div><button class="rh-btn primary" data-rht="new">${rhI('plus',17)}新建任务</button></header>
   <section class="rht-intro"><h2>把重复的工作交给数字员工</h2>
    <form class="rht-prompt">${rhI('sparkles',19)}<input name="prompt" aria-label="描述定时任务" maxlength="300" placeholder="例如，${group()[0]}" required autocomplete="off"><button class="rh-btn primary">生成计划 ${rhI('arrow-right',16)}</button></form>
    <div class="rht-examples">${group().slice(1).map((v,i)=>`<button data-rht="example" data-idx="${i+1}">${v} ${rhI('arrow-up-right',13)}</button>`).join('')}</div>
   </section>
   <nav class="rht-tabs"><button data-go="#/schedule" aria-pressed="${!history}">我的任务 <span>${state.items.length}</span></button><button data-go="#/schedule/records" aria-pressed="${history}">运行记录 <span>${state.runs.length}</span></button>
    <button data-go="#/flows">${rhI('workflow',16)} 智能工作流 ${rhI('arrow-up-right',14)}</button></nav>
   <section class="rht-list">${rows.length?rows.map(t=>row(t,history)).join(''):`<div class="rht-empty">${rhI(history?'history':'calendar-plus',27)}<p>${history?'暂无运行记录':'暂无定时任务'}</p>${history?'<button data-go="#/schedule">选择任务试运行 →</button>':'<button data-rht="new">创建第一个任务 →</button>'}</div>`}</section>
   <p class="rht-note">${rhI('shield-check',15)} 北京时间 · 计划和试运行记录仅保存在本机，不会在后台执行或对外发送。</p>
  </div>`
  $('.rht-prompt').onsubmit=e=>{e.preventDefault();const input=e.target.elements.prompt;if(input.value.trim())edit(parse(input.value));else input.focus()}
  if(tab==='new')window.history.replaceState(null,'','#/schedule')
  if(prompt!==null)edit(parse(prompt))
  return history?'运行记录':null
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-rht]')
  if(!b||S.view!=='schedule')return
  const act=b.dataset.rht
  if(act==='new')return edit(parse(''))
  if(act==='example')return edit(parse(group()[+b.dataset.idx]))
  const id=b.closest('[data-id]').dataset.id
  const state=read(),item=state.items.find(t=>t.id===id)
  if(act==='result')return result(state.runs.find(t=>t.id===id))
  if(!item)return
  switch(act){
   case 'edit':return edit(item)
   case 'flow':return showFlow(item)
   case 'toggle':item.on=!item.on;save(state);route();toast(item.on?'已启用计划':'已暂停计划');break
   case 'trial':{
    const run={...item,id:'r'+Date.now(),date:stamp(now()),result:preview(item)}
    state.runs.unshift(run);save(state);route();result(run);break
   }
   case 'remove':return rhModal('删除定时任务？','<p class="rh-caption">删除「'+esc(item.name)+'」后会保留试运行记录。</p>',`<button class="rh-btn" data-id="${id}" data-rht="edit">返回编辑</button><button class="rh-btn primary" data-id="${id}" data-rht="confirm">确认删除</button>`)
   case 'confirm':state.items=state.items.filter(t=>t.id!==id);save(state);$('#rh-modal').close();route();toast('已删除任务');break
  }
 })
})()
