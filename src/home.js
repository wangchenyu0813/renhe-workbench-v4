// Recommendations, assistant replies and brief details share the same scenario.
const rhMoney=n=>Math.round(n).toLocaleString('zh-CN')
const rhArea=()=>S.ws.replace('分公司','')
const rhBoard=id=>'#/workbench/'+id
const rhRates=()=>Array.from({length:6},(_,i)=>rhCockpitData(S.ws,5-i))
function rhDesk(){
 const current=rhJob(), series=rhRates(), d=series[5]
 const fmt=n=>Number(n.toFixed(1)),cock=rhBoard('cockpit'),diagnose=rhBoard('channel/diagnose?c=0&t=0&p=0&f=0'),compare=rhBoard('channel/compare?t=0&p=0&f=0')
 const prod=rhBoard('product'),rev='#/review/', task='#/tasks',cfg='#/builder/B6/5',mon='#/platform/monitor',ev='#/platform/eval'
 const metric=(label,k,unit,to)=>[label,d[k],unit,series.map(s=>s[k]),to]
 const area=rhArea(),gap=d.bankGap>0?'距同期目标还差 '+rhMoney(d.bankGap)+' 万元':'已超过同期目标 '+rhMoney(-d.bankGap)+' 万元'
 const cq=['银保渠道的缺口有多大？',area+'银保渠道新单保费达成率为 '+d.bank+'%，'+gap+'。先看各机构的目标差额，再逐家核对未出单网点的排班和到期客户服务记录。','查看银保归因',diagnose,10]
 const fp=rhFollowups()
 const amount=v=>rhMoney(Math.abs(v))+' 万元'
 const share=(part,total)=>fmt(100*part/total)+'%'
 const base={placeholder:'问经营、看趋势，或让数字员工准备一份经营简报…',boards:['insight','channel','product','alm'],employees:[8,10,1,7]}
 if(current==='channel'){
  const {branches,cell,sum}=window.rhChannelLedger
  const units=S.ws==='全公司'?branches:branches.filter(b=>b[0]===area)
  const rows=[0,1,2,3].map(c=>sum(units.map(b=>cell(b,c,0,0,0))))
  const winner=rows.indexOf(rows.slice().sort((a,b)=>b.value-a.value)[0])
  const top=['银保渠道','自营与互联网','经代与多元','团险与交叉销售'][winner]
  const lag=units.map(b=>[b[0],sum([cell(b,0,0,0,0)]).gap]).filter(([name])=>name!=='其他机构').sort((a,b)=>b[1]-a[1]).slice(0,2)
  const lost=lag.reduce((v,[,n])=>v+n,0)
  const summary=S.ws==='全公司'
   ? ['银保缺口的 '+share(lost,d.bankGap)+' 集中在'+lag.map(x=>x[0]).reverse().join('和')+'。','两地合计少收新单保费 '+amount(lost)+'，建议先核对未出单网点的排班和到期客户跟进记录。']
   : [area+'银保达成率比当地整体低 '+fmt(d.rate-d.bank)+' 个百分点。','银保'+gap+'。'+top+'贡献了当地 '+share(rows[winner].value,d.value)+' 的新业务价值，可对比渠道投入和产出。']
  return {...base,summary:[...summary,'查看渠道差异',diagnose],placeholder:'对比银保和自营渠道，找出产能与费用差异…',label:'渠道跟进',all:['行动跟踪',rhBoard('channel/action')],employees:[10,8,1,3],boards:['channel','insight','renew','family'],
   metrics:[metric('银保达成率','bank','%',diagnose),metric('综合费用率','expense','%',compare),metric('新业务价值','value','万元',compare)],
   actions:[...fp.filter(x=>x.href.startsWith('channel/')).map(x=>[x.title,x.desc,rhBoard(x.href),'反馈']),['核对银保未达标网点',gap,diagnose,'归因'],['比较四个渠道的投入产出','统一费用归集口径',compare,'对比'],['安排下周渠道复盘','周一汇总网点产能与费用率','#/schedule/new?q='+encodeURIComponent('每周一 9 点汇总渠道产能和费用率'),'设置']].slice(0,3),
   questions:[cq,['哪个渠道的新业务价值最高？',top+'贡献新业务价值 '+rhMoney(rows[winner].value)+' 万元，占四个渠道的 '+fmt(rows[winner].value/d.value*100)+'%。可进一步对比各渠道每元费用的保费产出。','查看渠道对比',compare,8],['费用率包含哪些分摊？','当前综合费用率为 '+d.expense+'%，包含佣金、直接活动费和按渠道归集的共享成本。切换为仅直接费用后，保费和新业务价值保持不变。','比较费用口径',rhBoard('channel/compare?f=1&t=0&p=0'),8]]}
 }
 if(current==='product'){
  const saved=rhLoad('product.family.v1.'+S.ws+'.product',null)
  const f=saved?.form||{counts:[1,1,0],limit:250,provider:0}
  const cost=fmt(f.counts.reduce((a,n,i)=>a+n*[30,90,15][i]*(f.provider?1.2:1),0))
  const sample={'全公司':1200,'苏州分公司':224,'郑州分公司':246,'江苏分公司':372,'广东分公司':358}[S.ws]
  const target=['学龄前家庭','小学家庭','青少年家庭'][saved?.profile??1], budget=fmt(f.limit-cost)
  const budgetText=budget>=0?'每人每年还可安排 '+budget+' 元':'每人每年超出预算 '+(-budget)+' 元'
  const step=saved?.sent?'track':'review'
  const version=target+'方案 V'+(saved?.version||1)
  const added=f.provider?108:90
  const summary=saved?.sent
   ? [version+' 已送审，当前版本已锁定。','建议跟踪服务使用情况和履约成本。如需调整服务次数，请先创建修订版。','查看运营复盘',prod+'/track']
   : budget<0
    ? [version+' 超出服务预算，每人每年需减少 '+(-budget)+' 元。','当前成本上限为 '+cost+' 元，预算为 '+f.limit+' 元。请调整服务次数或合作机构后再评审。','调整方案',prod+'/design']
    : [target+'方案每人每年还有 '+budget+' 元服务预算。',!f.counts.some(Boolean)?'当前还未配置服务，请先选择服务项目并确认履约方。':budget>=added&&f.counts[1]<5?'按当前报价，再增加一次就医协助后，每人每年成本上限为 '+(cost+added)+' 元，仍在 '+f.limit+' 元预算内。':'建议在评审前核对服务区域、响应时限和履约方，避免承诺超出服务范围。','查看方案',prod+'/design']
  return {...base,product:{saved,f,cost,budget,target,added,sample},summary,label:'产品设计进度',all:['查看方案',prod+'/design'],placeholder:'想为哪类家庭设计产品？可以从保障需求或服务预算开始…',boards:['product','alm','health','family'],employees:[2,4,7,8],
   metrics:[['调研家庭',sample,'户',null,prod+'/need','覆盖 3 类家庭'],['服务成本上限',cost,'元 / 人年',null,prod+'/design','预算 '+f.limit+' 元'],['方案版本','V'+(saved?.version||1),'',null,prod+'/'+step,saved?.sent?'待联合评审':'草案']],
   actions:[['比较三类家庭的保障需求',rhMoney(sample)+' 户样本',prod+'/need','查看'],['核对保障和服务组合',target+' · '+budgetText,prod+'/design','设计'],[saved?.sent?'跟踪已送审版本':'准备联合评审材料',saved?.sent?'查看指标与修订历史':'产品、精算、服务与合规共同评审',prod+'/'+step,saved?.sent?'复盘':'核对']],
   questions:[['不同年龄段的家庭最关心什么？','学龄前家庭优先考虑报告解读，小学家庭更关注收入中断，青少年家庭更看重异地就医协助。可在需求洞察中切换家庭阶段，查看调研样本。','对比家庭需求',prod+'/need',2],['当前服务组合是否超预算？','按当前服务次数和合作机构报价，服务费用上限为 '+cost+' 元 / 人年，预算为 '+f.limit+' 元。'+budgetText+'。调整就医协助次数后需要重新核对。','调整服务组合',prod+'/design',2],['联合评审前还要检查什么？','分别核对保险责任、服务协议履约条件和年度预算。补齐评审说明，签认当前版本后即可模拟送审。','查看评审材料',prod+'/review',2]]}
 }
 if(current==='biz'){
  const queue=TASKS.filter(t=>!S.done.has(t.id)).sort((a,b)=>(b.slah||0)-(a.slah||0)),first=queue[0],urgent=queue.filter(t=>t.slah).length
  const actions=queue.slice(0,3).map(t=>[t.t.split(' · ')[0],t.id+' · '+(/小时|分钟/.test(t.sla)?'剩余 ':'截止 ')+t.sla,rev+t.id,'复核'])
  const checks={claim:'申请类别与预审分类不一致，请核对病理报告、保险条款和缺失的收款信息。',claim2:'发票与清单相差 180 元，请逐项比对费用明细和原始凭证。'}
  const summary=first
    ? [first.slah?first.t.split(' · ')[0]+'即将到期。':first.t.split(' · ')[0]+'待复核。',first.id+' · '+(first.slah?(/小时|分钟/.test(first.sla)?'距时限还有 ':'办理时限为 ')+first.sla+'。':'')+(checks[first.doc]||'请对照原始材料和预审记录，复核「'+first.t.split(' · ')[0]+'」。'),'进入复核',rev+first.id]
    : ['示例案件已全部复核。','可从办理记录回看处理意见和修改记录。','查看办理记录',task+'/done']
  return {...base,queue,summary,label:'我的待办',count:leftN(),all:['全部待办',task],placeholder:'查看今天的临期案件，或输入案件编号查找材料…',boards:['claims','underwrite','service','family'],employees:[0,9,4,3],
   metrics:[['待我复核',leftN(),'件',null,task,'苏州分公司'],['已预审',186,'件',null,task+'/agent','数字员工处理'],['临期案件',urgent,'件',null,'#/review','按时限优先']],
   actions:actions.length?actions:[['查看已完成案件','核对办理记录',task+'/done','查看']],
   questions:[['哪些案件需要优先处理？',first?'建议先复核 '+first.id+'，剩余 '+first.sla+'。'+queue.slice(0,3).map(t=>t.id+' · '+t.t.split(' · ')[0]).join('、')+'。':'示例案件已处理，可回看记录。',first?'进入首件复核':'查看办理记录',first?rev+first.id:task+'/done',0],['如何核对理赔补件清单？','先按产品和出险类型确认材料清单，再核对已有影像。只向客户说明尚缺的材料和提交方式。','生成材料清单','#/kb/ask/tpl/claim',0],['发票和清单金额不一致怎么办？','示例案件 T-2611-0079 有 180 元差额。请交叉核对费用发票和明细，并记录差额来源，必要时转人工复核。','核对原始材料',rev+'T-2611-0079',0]]}
 }
 const passed=S.bs.B6?.score>=95
 if(current==='cfg')return {...base,summary:passed
   ? ['团险保全审核复测通过，准确率升至 '+S.bs.B6.score+'%。',S.bs.B6.sub?'已提交审批，可查看审批进度和发布记录。':'已超过 95% 上线门槛，请核对评测结果并提交发布审批。','查看审批', '#/builder/B6/6']
   : ['团险保全审核准确率为 94.8%，未达标。','低于 95% 上线门槛。16 条错误中有 11 条涉及证件号识别。'+(S.bs.B6?.sample?'样本已补充，建议重新评测。':'建议补充 300 条含模糊扫描件的样本后复测。'),'查看评测',cfg],label:'运营待办',all:['查看监控',mon],boards:['agent','knowledge','service','family'],employees:[5,7,8,3],placeholder:'查找异常数字员工，分析评测样本或检查知识缺口…',
  metrics:[['在线数字员工',107,'个',null,mon,'本月新增 9 个'],['今日处理',18.6,'万件',null,mon,'较昨日 +12%'],['平均准确率',96.1,'%',null,ev,'上线门槛 95%']],
  actions:[passed?['核对团险保全评测记录','复测通过 · 准确率 95.6%',ev,'查看']:['补充团险保全评测样本','准确率低于门槛 0.2 个百分点',cfg,'复测'],['复审即将到期的知识','2 条知识被 3 位数字员工引用','#/kb/gov/version','复审'],['跟进高频知识缺口','6 个缺口 · 月需求 4,010 次','#/kb/gov/quality','查看']],
  questions:[passed?['如何查看最新复测结果？','团险保全通过补样复测，准确率为 95.6%。查看黄金集结果，核对最新版本和审批状态。','查看评测',ev,5]:['团险保全审核为什么需要复测？','评测样本中错误主要集中在证件影像模糊时的人员名单比对。建议补充 300 条样本，逐项核验后重新评测。','补样与复测',cfg,5],['今天数字员工运行情况如何？','107 个数字员工在线，已处理 18.6 万件。重点关注团险保全审核的人工接管情况和复测结果。','打开运行监控',mon,8],['哪些知识即将到期？','高血压核保规则和安康医疗产品说明需安排续审。请确认引用范围、知识负责人和版本生效时间。','查看版本管理','#/kb/gov/version',7]]}
 const summary=d.gap>0
   ? [area+'新单保费缺口的 '+share(d.bankGap,d.gap)+' 来自银保渠道。','截至 25 日，新单保费缺口 '+amount(d.gap)+'，其中银保 '+amount(d.bankGap)+'。建议优先核查'+(S.ws==='全公司'?'苏州和郑州的':'')+'网点产能。']
   : [area+'新单保费已超目标 '+amount(d.gap)+'，银保仍有差距。','银保渠道达成率为 '+d.bank+'%，'+gap+'。建议先核对未出单网点的客户跟进记录。']
 return {...base,pilot:rhBriefPilot(),summary:[...summary,'查看银保归因',diagnose],
 metrics:[metric('新单保费达成率','rate','%',cock),metric('续期率','renew','%',cock),metric('理赔时效','days','天',cock)],
 actions:[['查看银保差异','',diagnose],['分析续期率','',cock+'?metric=renew'],['查看理赔时效','',cock+'?metric=days']],
 questions:[cq,['续期率变化的主要原因是什么？',area+'续期率由 '+series[4].renew+'% 变为 '+d.renew+'%。从全公司看，苏州和郑州需要优先核查续期座席临时调配、银保趸交到期客户的触达情况。','查看续期率趋势',cock+'?metric=renew',1],['怎样改善苏州理赔时效？','苏州标准件理赔时效为 4.8 天，重点核查影像补录、二次补件和临时人员调配。可先查看预审流程，评估人工确认节点的等待时间。','查看预审流程','#/flows/replay/F1',0]]}
}


const rhForm={draft:'',agent:null,files:[]}
function rhResetHome(){Object.assign(rhForm,{draft:'',agent:null,files:[]})}
function rhTrend(values){
 const hi=Math.max(...values),lo=Math.min(...values)
 const points=values.map((n,i)=>[2+i*16,25-20*(n-lo)/(hi-lo||1)])
 return `<svg viewBox="0 0 86 30" class="rhh-spark" aria-hidden="true" fill="none"><polyline points="${points.map(p=>p.join(',')).join(' ')}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"/><circle cx="82" cy="${points.at(-1)[1]}" r="2.4" fill="currentColor"/></svg>`
}
const rhMoneyFmt=v=>typeof v==='number'?v.toLocaleString('zh-CN',{maximumFractionDigits:1}):v
function rhStat([label,value,unit,serie,href,desc],i){
 let sub=desc,path=href
 if(serie){
  const diff=+(value-serie.at(-2)).toFixed(1)
  sub=diff?'环比 '+(diff>0?'+':'−')+rhMoneyFmt(Math.abs(diff))+(unit==='%'?' 个百分点':' '+unit):'环比持平'
  if(href===rhBoard('cockpit'))path+='?metric='+['rate','renew','days'][i]
 }
 return `<button data-go="${path}" class="rhh-stat" title="查看${label}明细"><span class="rhh-stat-text"><span>${label}</span><strong>${rhMoneyFmt(value)}<small>${unit}</small></strong><span class="rhh-sub">${sub}</span></span>${serie?rhTrend(serie):''}</button>`
}
function rhActionRow([name,note,href,label]){
 return `<button class="rhh-line" data-go="${esc(href)}"><span><b>${esc(name)}</b><small>${esc(note)}</small></span><span class="rhh-ops">${esc(label)} ${rhI('chevron-right',14)}</span></button>`
}
function rhQuick(id){
 const b=rhListing(rhBy(id))
 const cues={insight:'指标与趋势',channel:'渠道对比与归因',product:'需求与方案',alm:'久期与收益',family:'客户服务旅程',claims:'案件复核',agent:'运行与评测',service:'问答与转办',underwrite:'健康告知核对',renew:'回访与跟进',health:'权益与预约',knowledge:'审核与版本'}
 return `<button class="rhh-quick" data-go="${rhEntry(b)}" aria-label="进入${b.name}"><span class="rhh-glyph">${rhI(rhBoardIcon(b.img),21)}</span><span><b>${b.name.replace(/工作台$/,'')}</b><small>${cues[id]}</small></span></button>`
}
function rhPanelTitle(t,label,path){
 return `<div class="rhh-h"><h2>${t}</h2><button class="rhh-more" data-go="${path}">${label} ${rhI('chevron-right',14)}</button></div>`
}
// The first suggestion always opens the current desk’s brief in the conversation.
const rhRecommendations={
 mgr:['今天有哪些经营重点？',['chart-no-axes-combined','渠道分析'],['calendar-check','续期管理'],['clipboard-check','理赔服务']],
 channel:['今天要关注哪些渠道变化？',['chart-no-axes-combined','银保分析'],['scale','渠道对比'],['calculator','费用分析']],
 product:['今天的产品方案进展如何？',['users','需求调研'],['calculator','服务预算'],['clipboard-check','联合评审']],
 biz:['今天的理赔工作进展如何？',['clock-3','案件时限'],['clipboard-list','补件核对'],['receipt','费用核对']],
 cfg:['今天有哪些运营风险？',['list-checks','员工评测'],['activity','运行监控'],['book-open','知识管理']]
}
function rhSuggestions(p){
 const [brief,...topics]=rhRecommendations[rhJob()]
 const items=[['file-text','今日 AI 简报',brief],...p.questions.map(([q],i)=>[...topics[i],q])]
 // Keep the starting view at four questions. The full role list stays in the detailed brief.
 if(p.pilot){
  items.splice(1,0,['house','战略跟踪','仁和家经营进展如何？'])
  items.pop()
 }
 return `<section class="rhh-question" aria-label="推荐问题">
  <h2>为你推荐</h2>
  ${items.map(([icon,category,q],i)=>`<button type="button"${i===0?' class="rhh-daily"':''} data-ask="${esc(q)}" data-type="job">
   <span class="rhh-topic">${rhI(icon,17)}${category}</span><span>${esc(q)}</span>
  </button>`).join('')}
 </section>`
}
function rhWelcome(){
 return `<header class="rhh-welcome">
  <div class="rhh-mark">${rhSeal('home')}</div>
  <h1>你好，我是仁和知行</h1>
  <p>你的个人智能体，帮你跨工作台协作</p>
  ${rhMorning.teaser()}
 </header>`
}
function rhHeadline(title){
 const safe=esc(title.replace(/。$/,''))
 return safe.replace(/(\d+(?:\.\d+)?%)/,'<em>$1</em>')
}
function rhHomeMarkup(){
 const p=rhDesk(),deep=$('#ctDef .ct').classList.contains('on')
 const placeholder={mgr:'询问经营情况，或安排一项工作…',channel:'对比渠道表现，或安排跟进…',product:'询问产品方案或服务预算…',biz:'查询案件，或核对补件清单…',cfg:'查看数字员工异常或评测结果…'}[rhJob()]
 return `<main class="rhh">
  <div class="rhh-scroll">
   <div class="rhh-inner">${rhWelcome()}${rhSuggestions(p)}</div>
  </div>
  <div class="rhh-dock">
   <form id="rhh-compose">
    <div id="rhh-files"></div>
    <textarea aria-label="给个人智能体发消息" id="rh-home-input" placeholder="${placeholder}" rows="1" maxlength="1500">${esc(rhForm.draft)}</textarea>
    <div class="rhh-bar">
     <button type="button" data-hact="attach" title="添加附件 · 本地演示" aria-label="添加附件">${rhI('paperclip',18)}</button>
     <input type="file" multiple id="rhh-upload" hidden>
     <button type="button" data-hact="agents" title="选择数字员工" aria-label="选择数字员工">${rhI('at-sign',18)}</button>
     <button type="button" data-hact="deep" aria-pressed="${deep}" aria-label="深度思考" title="深度思考">${rhI('brain',16)}<span>深度思考</span></button>
     <label class="rhh-model"><select id="rhh-model" aria-label="选择模型">${$$('#modelMenu [data-model]').map(m=>`<option ${m.dataset.model===S.model?'selected':''}>${m.dataset.model}</option>`).join('')}</select>${rhI('chevron-down',14)}</label>
     <button type="submit" class="rhh-send" aria-label="发送" title="发送" disabled>${rhI('arrow-up',20)}</button>
    </div>
   </form>
  </div>
 </main>`
}
R.home=(a,q)=>{
 stopTimers()
 if(a?.[0]==='morning')return rhMorning.page(q)
 if(a?.[0]==='details')return rhBriefPage(q)
 $('#view-home').innerHTML=rhHomeMarkup()
 const form=$('#rhh-compose'),input=$('#rh-home-input')
 rhSeedDesk();S.nread=new Set([...S.nread].filter(x=>x<NOTIFS.length));updBadge()
 input.oninput=()=>{form.querySelector('.rhh-send').disabled=!input.value.trim();rhForm.draft=input.value;input.style.height='auto';input.style.height=Math.min(130,Math.max(34,input.scrollHeight))+'px'}
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();form.requestSubmit()}}
 $('#rhh-model').onchange=e=>$('[data-model="'+e.target.value+'"]').click()
 $('#rhh-upload').onchange=e=>{
  rhForm.files=Array.from(e.target.files).slice(0,3).map(f=>f.name);rhHomeFiles();e.target.value=''
  toast('附件只展示文件名，不读取内容或上传')
 }
 form.onsubmit=e=>{
  e.preventDefault()
  const q=input.value.trim()
  if(!q){input.focus();return toast('请输入工作需求或选择一个推荐问题')}
  const request=(rhForm.agent!==null?'@'+AGENTS[rhForm.agent].n+' ':'')+q+(rhForm.files.length?'\n附件（演示，仅文件名） '+rhForm.files.join('、'):'')
  rhResetHome();ask(request)
 }
 rhHomeFiles()
 if(input.value)input.oninput()
 return null
}
function rhHomeFiles(){
 $('#rhh-files').innerHTML=(rhForm.agent!==null?`<button type="button" data-hact="clear-agent">@${AGENTS[rhForm.agent].n} ${rhI('x',13)}</button>`:'')+rhForm.files.map((f,i)=>`<button type="button" data-hact="remove" data-i="${i}">${rhI('paperclip',13)}${esc(f)} ${rhI('x',13)}</button>`).join('')
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-hact]')
 if(!el)return
 const op=el.dataset.hact
 if(op==='attach')return $('#rhh-upload').click()
 if(op==='agents'){
  const ids=[...new Set([...rhDesk().employees,...AGENTS.map((_,i)=>i)])].filter(i=>AGENTS[i].st==='已发布')
  rhModal('选择数字员工',`<div class="rhh-people">${ids.map((id,i)=>`<button data-hact="choose" data-i="${id}">${av(id,'sm')}<span><b>${AGENTS[id].n}${i<3?'<small>岗位推荐</small>':''}</b><span>${AGENTS[id].d}</span></span>${rhI('chevron-right')}</button>`).join('')}</div>`)
  return
 }
 if(op==='deep'){$('#ctDef .ct').click();el.setAttribute('aria-pressed',String($('#ctDef .ct').classList.contains('on')));return}
 if(op==='choose'){rhForm.agent=Number(el.dataset.i);$('#rh-modal').close()}
 if(op==='clear-agent')rhForm.agent=null
 if(op==='remove')rhForm.files.splice(+el.dataset.i,1)
 rhHomeFiles()
 $('#rh-home-input').focus()
})


const rhCleanQ=q=>q.split('\n附件（演示')[0].replace(/^@\S+\s*/,'').trim()
function rhJobMatch(q){
 q=rhCleanQ(q)
 const p=rhDesk()
 if(q===rhBriefPrompt){
  const model=rhBriefModel(p)
  const explanation=[p.summary[0],model.lead,model.finding+' '+model.advice,...model.other.map(x=>x[1])].join('\n')
  return [q,explanation,p.summary[2],p.summary[3],p.employees[0]]
 }
 const exact=p.questions.find(x=>x[0]===q)
 if(exact)return exact
 const rules={
  mgr:[/银保|渠道达成/,/续期率/,/改善苏州/],
  channel:[/缺口|银保|渠道达成/,/价值|产出/,/费用|分摊/],
  product:[/家庭|年龄|客群|调研/,/服务|成本|预算/,/评审|送审/],
  biz:[/优先|临期|最急|待办/,/材料|补件/,/发票|不一致/],
  cfg:[/团险|保全|复测|回炉/,/数字员工|监控|准确率/,/知识|续审/]
 }[rhJob()]
 const idx=rules.findIndex(r=>r.test(q))
 return idx<0?null:p.questions[idx]
}
function rhWantsBrief(q){
 if(q===rhBriefPrompt||/生成|撰写|制作|起草/.test(q)||/^(打开|进入|去).*简报详情/.test(q))return false
 return q===rhRecommendations[rhJob()][0]||/核心结论|简报.{0,6}(结论|要点|关键)|今天.{0,6}(最该|最需|重点|要关注)|今日.{0,6}重点/.test(q)
  ||/(?:今日|今天的?)\s*(?:AI\s*)?简报/i.test(q)
}
const rhRepeat=q=>/每天|每日|工作日|每周|每月|每晚|定时|每早/.test(q)
function rhQuestionKind(q,type){
 const clean=rhCleanQ(q)
 if(S.view==='home'){rhChatEpoch++;$('#thread').innerHTML='';rhResetHome()}
 if(!type&&rhRepeat(clean)&&!/^打开|^进入|^去/.test(clean)&&!/工作流/.test(clean))return 'schedule'
 if(type)return type
 if(rhMorning.context(clean))return 'job'
 if(/晨报/.test(clean)&&/订阅|推送设置/.test(clean))return 'open:schedule/new?q='+encodeURIComponent('每个工作日 08:00 AI 经营晨报')
 if(/晨报/.test(clean))return 'open:home/morning'
 const dest=rhProductMatch(clean)
 if(dest)return 'open:'+dest
 // Business questions open the pilot. Ask for a formal definition or receipt to use 知衡.
 const pilot=rhFamTopic(clean)
 if(pilot&&rhFamLimit(clean).includes('家属'))return 'job'
 if(pilot&&!/(?:问数|取数|查数|口径|定义|公式|怎么算|如何计算|计算方法|指标卡|R000004)/i.test(clean))return 'job'
 if(window.MC?.intent(clean))return 'metric'
 if(pilot)return 'job'
 if(rhWantsBrief(clean)||clean===rhBriefPrompt)return 'job'
 const intent=classify(clean)
 if(intent.startsWith('open:')||intent==='report')return intent
 if(/今天|待办|关注|优先|情况/.test(clean)&&/我的工作|做什么|什么工作|关注什么|哪些待办|该干什么|优先做/.test(clean))return 'job'
 if(rhDesk().questions.some(([t])=>t===clean)||rhJobMatch(q)&&intent!=='knowledge')return 'job'
 if(/^@/.test(q)&&!kbMatch(clean))return 'job'
 return intent
}
STEPS.metric=['识别指标和统计范围','读取签认版本与取数批次','关联知识依据和使用限制']
STEPS.job=['读取当前岗位和机构的演示数据','核对指标或任务记录','匹配可继续办理的工作台']
STEPS.schedule=['提取任务要求和执行时间','匹配可用的数字员工','准备定时任务草案']
function rhDailyAnswer(p){
 const [title,detail,action,link]=p.summary
 return `<section class="rhh-brief-answer" aria-label="今日 AI 简报">
  ${rhBriefPilotHTML(p.pilot)}
  <div class="atext">${p.pilot?`<h3 class="rhb-secondary-title">${esc(title)}</h3>`:`<h2>${rhHeadline(title)}</h2>`}
   <p>${esc(detail)}</p></div>
  <div class="rhh-kpis" aria-label="关键指标">${p.metrics.map(rhStat).join('')}</div>
  ${p.pilot?`<button class="rhb-secondary-link" data-go="${esc(link)}">${esc(action)}${rhI('arrow-right',15)}</button>`:`<div class="rhh-next">
   <button class="rhh-primary" data-go="${esc(link)}">${esc(action)}${rhI('arrow-right',15)}</button>
   <button class="rhh-secondary" data-go="#/home/details">简报详情${rhI('chevron-right',15)}</button>
  </div>`}
 </section>`
}
function rhJobAnswer(q){
 const issue=rhMorning.context(rhCleanQ(q))
 if(issue)return rhMorning.reply(issue)
 const clean=rhCleanQ(q),p=rhDesk(),pilot=rhFamTopic(clean)
 const daily=!pilot&&rhWantsBrief(clean),match=daily||pilot?null:rhJobMatch(q)
 const emp=AGENTS.findIndex(a=>q.startsWith('@'+a.n+' '))
 const id=emp>=0?emp:pilot?8:match?.[4]??p.employees[0]
 const caption=daily?'今日 AI 简报 · 11 月 26 日 10:48 · 模拟数据':'模拟解读'
 const top=`<div class="trace">${esc(rhJobName())} · ${esc(S.ws)} · ${caption}</div><div class="agents-used">${agchip(id)}</div>`
 if(pilot)return top+rhFamReply(clean)
 if(daily)return top+rhDailyAnswer(p)
 if(!match){
  const agent=AGENTS[id]
  return top+`<div class="atext">${emp>=0?'「'+agent.n+'」可协助'+agent.d+' 请选择一项相关任务。':esc(p.summary.slice(0,2).join(""))}</div><div class="acts">${p.actions.slice(0,3).map(([t,,h])=>`<button class="act" data-go="${esc(h)}">${esc(t)}</button>`).join('')}<button class="act" data-agent="${id}">查看员工能力</button></div>`
 }
 const [,text,label,path]=match
 if(clean===rhBriefPrompt){
  const [headline,lead,advice,...notes]=text.split('\n')
  return top+`<div class="atext rhb-answer">${p.pilot?`<b>${p.pilot.headline}</b><p>${p.pilot.scope}。${p.pilot.lead}</p><p>先向供应商核实 80 个可约名额和 1,200 元排班费。若付费率从 62.5% 降至 50%，按相同履约率试算，驿站仍会亏损 128 元。</p>`:''}<b>${esc(headline)}</b><p>${esc(lead)}</p><p>${esc(advice)}</p><ul>${notes.map(note=>`<li>${esc(note)}</li>`).join('')}</ul></div>
   <div class="acts">${p.pilot?`<button class="act red" data-go="${rhFamURL('station')}">试算驿站盈亏</button>`:''}<button class="act ${p.pilot?'':'red'}" data-go="${esc(path)}">${esc(label)}</button><button class="act" data-go="#/home/details">返回简报详情</button></div>`
 }
 const direct=rhIntent(rhCleanQ(q))?.href
 const href=direct?.includes('/channel/')&&/10 月|9 月|保障类|储蓄类|仅直接/.test(q)?direct:path
 return top+`<div class="atext">${esc(text)}</div><div class="acts"><button class="act red" data-go="${esc(href)}">${esc(label)}</button>${rhHasCockpit()?'<button class="act" data-go="#/workbench/cockpit">经营驾驶舱</button>':''}<button class="act" data-go="#/home">返回首页</button></div>`
}
function rhAnswerActions(type,q){
 if(type==='schedule'||type==='workflow'&&rhRepeat(q)){
  const clean=rhCleanQ(q)
  return `${type==='schedule'?'<div class="atext">已准备定时任务草案。请核对执行周期、数字员工和交付方式，保存后可以在本地试运行。</div>':''}<div class="acts"><button class="act red" data-act="scheduleDraft" data-q="${esc(clean)}">设置定时任务</button><button class="act" data-go="#/schedule">查看我的计划</button></div>`
 }
 if(type==='job')return ''
 const hit=rhIntent(q)
 if(!hit)return ''
 return `<div class="acts"><button class="act red" data-go="${esc(hit.href)}">进入${hit.b.name} · ${hit.link[0]} ${rhI('arrow-right')}</button></div>`
}
ACT.scheduleDraft=el=>rhScheduleDraft(el.dataset.q)


function rhInsights(p){
 const t=rhCockpitData(S.ws)
 const group=rhArea()
 const opts={
  mgr:[[S.ws==='全公司'?'苏州、郑州续期率均低于 94%':'续期回访的优先顺序',S.ws==='全公司'?'苏州为 93.1%，郑州为 93.8%。先核对座席排班与到期客户清单。':group+'续期率 '+t.renew+'%，'+(t.renew<95?'建议先核对到期未缴清单。':'可复盘近期回访安排。'),'#/workbench/cockpit?metric=renew'],
    [S.ws==='全公司'?'公司理赔时效达标，两家分公司仍超过 4 天':'理赔时效与目标',S.ws==='全公司'?'苏州为 4.8 天，郑州为 4.5 天。重点检查影像补录和二次补件。':group+'平均 '+t.days+' 天，'+(t.days>3?'建议排查积压案件。':'处于 3 天目标范围内。'),'#/workbench/cockpit?metric=days']],
  channel:[['渠道贡献与投入效率',p.questions[1][1].split('。')[0]+'。',p.questions[1][3]],['费用归集口径','综合费用率包含共享成本，可切换至仅直接费用核对差异。',p.questions[2][3]]],
  product:[['客群需求差异','小学家庭更关心父母收入中断，青少年家庭更重视异地就医。','#/workbench/product/need'],['评审前的履约检查','区分保险给付和健康服务，明确服务响应时限与履约方。','#/workbench/product/review']],
  biz:[['优先核对补件范围','先比对已收影像，仅向客户索取缺失材料，避免重复补件。','#/kb/ask/tpl/claim'],['理赔时效提醒','苏州标准件平均时效 4.8 天，可回看预审工作流中的人工节点。','#/flows/replay/F1']],
  cfg:[['团险保全样本质量',S.bs.B6?.score>=95?'本次复测通过，可核对变更项并准备发布审批。':'证件影像模糊导致名单比对异常，建议优先补充此类样本。','#/platform/eval'],['知识到期风险','高血压核保规则和安康医疗产品说明即将到期，请安排续审。','#/kb/gov/version']]
 }
 return opts[rhJob()]
}

