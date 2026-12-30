// One scenario snapshot supplies the page, the assistant and the exported brief.
const rhBriefPrompt='请逐项解读今日简报，并说明优先跟进什么。'
const rhBriefPct=n=>rhMoneyFmt(+n.toFixed(1))+'%'
const rhBriefDiff=n=>n>0?'缺 '+rhMoney(n):n<0?'超 '+rhMoney(-n):'达标'
const rhBriefTable=(tab,title,heads,rows,caption,extra={})=>({tab,title,heads,rows,caption,...extra})

// Keep the last complete pilot month separate from the current month-to-date business figures.
function rhBriefPilot(){
 if(rhJob()!=='mgr'||!rhFamScope())return null
 return {
  title:'仁和家经营',headline:'仁和家员工登录率升至 50%，周末体检还缺名额',scope:'苏州 · 甲企园区站 · 10 月',
  lead:'登录员工比上月多 1,000 人，120 条体检加项需求因周末无号未匹配。驿站当月亏损 400 元。按排班报价估算，新增 40 单履约可保本。',
  facts:[['login','员工登录率','50%'],['supply','需求匹配率','80%'],['station','驿站经营利润','−400 元'],['ai','每千条需求节省工时','40 小时']],
  source:'仁和家试点取 2026 年 10 月完整月与 9 月比较。登录率按甲企白名单员工计算，匹配率仅统计线上自费体检加项，单站损益合并线上与线下订单。工时按同类任务计入复核及返工。'
 }
}
function rhBriefPilotHTML(pilot,full=false){
 if(!pilot)return ''
 return `<section class="rhb-pilot" aria-label="仁和家试点摘要">
  <div><span>战略跟踪 · ${pilot.scope}</span>
   ${full?`<button class="rhb-primary" data-go="${rhFamURL('overview')}">查看仁和家分析${rhI('arrow-right',15)}</button>`:''}
  </div>
  ${full?`<h1 id="rhb-headline">${rhHeadline(pilot.headline)}</h1>`:`<h2>${rhHeadline(pilot.headline)}</h2>`}
  <p>${pilot.lead}</p>
  ${full?`<nav aria-label="仁和家经营专题">${pilot.facts.map(([key,label,value])=>`<button data-go="${rhFamURL(key)}"><span>${label}</span><b>${value}</b>${rhI('chevron-right',14)}</button>`).join('')}</nav>`:`<div class="rhh-next"><button class="rhh-primary" data-go="${rhFamURL('overview')}">查看仁和家分析${rhI('arrow-right',15)}</button><button class="rhh-secondary" data-go="#/home/details">简报详情${rhI('chevron-right',15)}</button></div>`}
 </section>`
}

function rhSalesBrief(p){
 const {branches,cell,sum}=window.rhChannelLedger
 const d=rhCockpitData(), all=S.ws==='全公司', area=rhArea()
 const units=all?branches:branches.filter(b=>b[0]===area)
 const names=['银保渠道','自营与互联网','经代与多元','团险与交叉销售']
 const totals=names.map((_,i)=>sum(units.map(b=>cell(b,i,0,0,0))))
 const bank=totals[0]
 const parts=units.map(b=>[b[0],sum([cell(b,0,0,0,0)])])
 const cities=parts.filter(([name])=>['苏州','郑州'].includes(name))
 const keyGap=cities.reduce((s,[,r])=>s+r.gap,0)
 const row=([name,r])=>[name,rhMoney(r.target),rhMoney(r.sales),rhBriefPct(r.rate),rhBriefDiff(r.gap)]
 const breakdown=(tab,title,group,data,caption,limit=130)=>rhBriefTable(tab,title,[group,'目标','实收','达成率','差额'],data.map(row),caption,{meter:3,max:limit,target:100})
 const channel=breakdown('按渠道','新单保费拆解','渠道',totals.map((r,i)=>[names[i],r]),'单位为万元。差额按同期目标减实收计算，超额抵减缺口。')
 const trend=Array.from({length:6},(_,i)=>[(11-i)+' 月',sum(units.map(b=>cell(b,0,i,0,0)))])
 const drill=all?breakdown('银保机构','银保机构缺口','机构',parts.slice().sort((a,b)=>b[1].gap-a[1].gap),'金额单位为万元。仅统计银保渠道，各机构差额合计 '+rhMoney(bank.gap)+' 万元。'):
  breakdown('银保趋势','银保近六个月表现','月份',trend,'金额单位为万元。各月均取 1 至 25 日，按同期目标比较。')
 const concentration='苏州和郑州的银保新单合计少收 '+rhMoney(keyGap)+' 万元，占银保缺口的 '+rhBriefPct(100*keyGap/bank.gap)+'。'
 const diff=bank.rate-trend[1][1].rate
 const local='银保达成率为 '+rhBriefPct(bank.rate)+'，比上月同期'+(diff<0?'下降 ':'上升 ')+rhMoneyFmt(Math.abs(diff))+' 个百分点。'
 const result=r=>r.gap>0?'还差 '+rhMoney(r.gap):r.gap<0?'超出目标 '+rhMoney(-r.gap):'正好完成目标'
 const lead=r=>'11 月 1 日至 25 日，'+(r===bank?'银保渠道':'四个渠道合计')+'实收新单保费 '+rhMoney(r.sales)+' 万元，目标 '+rhMoney(r.target)+' 万元，'+result(r)+(r.gap?' 万元。':'。')
 const shared={
  name:rhJob()==='mgr'?'经营简报':'渠道经营简报',
  source:'核心业务系统、渠道台账',
  basis:'全部产品按 2026 年 11 月 1 至 25 日实收新单保费统计。达成率为实际收入除以同期目标，环比采用上月同期口径。',
  other:rhInsights(p),board:rhJob()==='mgr'?'insight':'channel'
 }
 if(rhJob()==='channel'){
  const v=totals.map((r,i)=>[names[i],rhMoney(r.sales),rhMoney(r.cost),rhBriefPct(r.expense),rhMoney(r.value)])
  const compare=rhBriefTable('渠道对比','渠道投入与产出',['渠道','实收','费用','费用率','新业务价值'],v,'金额单位为万元。费用率含佣金、直接活动费与共享成本分摊。',{meter:3,max:22})
  const direct=sum(names.flatMap((_,c)=>units.map(b=>cell(b,c,0,0,1))))
  return {...shared,lead:lead(bank),tables:[drill,compare],
   finding:all?concentration+'郑州缺口更大，苏州达成率更低。':local+'其余渠道合计'+result(sum(totals.slice(1)))+' 万元。',
   advice:'先核对'+(all?'两地':area)+'未出单网点的排班和到期客户跟进记录，再选取网点安排联合驻点。',
   other:[shared.other[0],['费用口径对比','只计直接费用时，综合费用率由 '+rhBriefPct(d.expense)+' 降至 '+rhBriefPct(direct.expense)+'，新业务价值不变。',p.questions[2][3]]],
   basis:shared.basis+' 综合费用率为费用合计除以实收新单保费。新业务价值取自对应渠道的精算估值。'}
 }
 const residual=sum(totals.slice(1))
 return {...shared,lead:lead(d)+(d.gap>0?'其中银保缺口为 '+rhMoney(bank.gap)+' 万元。':'银保仍有 '+rhMoney(bank.gap)+' 万元缺口。'),
  tables:[channel,drill],
  finding:all?concentration:local+'其余三个渠道合计'+result(residual)+' 万元。',
  advice:'优先核对'+(all?'两地':area)+'未出单网点的排班与到期客户跟进记录，确认网点产能是否受影响。',
  source:shared.source+'、续期系统、理赔系统',
  basis:shared.basis+(d.gap>0?' 银保占比按 '+rhMoney(d.bankGap)+' ÷ '+rhMoney(d.gap)+' 计算。':' 其他渠道超额完成的保费抵减了银保缺口。')+' 续期率按实收与应收续期保费计算，目标为 95%。理赔时效按标准件从材料齐全到结案的平均自然日计算，目标为 3 天以内。',
  trace:all?'BI-2611-1125':null}
}
function rhPlanBrief(p){
 const {saved,f,budget,target,cost,added,sample}=p.product
 const services=['报告解读','就医协助','健康回访']
 const price=[30,90,15],mult=f.provider?1.2:1
 const rows=services.map((name,i)=>[name,price[i]*mult+' 元',f.counts[i]+' 次',rhMoneyFmt(price[i]*mult*f.counts[i])+' 元'])
 const balance=n=>n<0?'超支 '+rhMoneyFmt(-n)+' 元':'剩余 '+rhMoneyFmt(n)+' 元'
 const list=[1,1.2].map((ratio,i)=>{
  const n=Math.round(f.counts.reduce((s,v,j)=>s+v*price[j]*ratio,0))
  return ['合作机构 '+(i?'B':'A')+(f.provider===i?'（当前）':''),rhMoneyFmt(n)+' 元',f.limit+' 元',balance(f.limit-n)]
 })
 const billed='合作机构 '+(f.provider?'B':'A')
 const sent=saved?.sent
 return {name:'产品设计简报',board:'product',
  lead:target+'方案 '+p.metrics[2][1]+' 由'+billed+' 提供服务。每人每年预算 '+f.limit+' 元，按全部服务用满计算，成本上限为 '+cost+' 元。',
  tables:[
   rhBriefTable('服务明细','年度服务成本',['服务项目','单价','年次数','费用上限'],rows,'按每人每年计算。服务成本不含保险金和保费。',{meter:3,max:Math.max(1,...rows.map(r=>parseFloat(r[3])))}),
   rhBriefTable('履约方对比','同一组合的履约成本',['履约方','成本上限','预算','预算结余'],list,'保持当前服务次数不变，仅替换合作机构的报价。')],
  finding:sent?'当前版本已锁定。复盘时需要比较实际使用次数、服务时效和结算成本。':budget<0?'当前每人每年超支 '+(-budget)+' 元。降低服务次数或调整报价后，再核对预算。':
   (f.counts[1]<5?'增加 1 次就医协助需 '+added+' 元，成本上限将变为 '+(cost+added)+' 元，'+balance(budget-added)+'。':'就医协助次数已达上限，可比较两家机构在同一组合下的报价。'),
  advice:sent?'如需变更服务组合，请在运营复盘中创建修订版。':'先确认服务范围和响应时限，再将服务协议与保险责任分开送审。',
  other:sent?[rhInsights(p)[0],['版本跟踪','保留送审版本与签认意见，后续调整从修订版开始。','#/workbench/product/track']]:rhInsights(p),
  source:'家庭调研、方案设计、合作机构报价',
  basis:'调研样本共 '+rhMoney(sample)+' 户，覆盖学龄前、小学和青少年家庭。费用上限等于各项服务单价乘以年次数后加总。当前为'+billed+' 的报价，实际支出取决于履约记录。'}
}
function rhReviewBrief(p){
 const queue=p.queue,first=queue[0]
 const checks=first?.doc==='claim'&&first.id==='T-2611-0081'?
  [['申请类别','对照申请书与病理报告，核实分类差异'],['预审依据','复核所引条款和疾病分期'],['收款资料','核对缺失的银行账户信息']]:
  first?.id==='T-2611-0079'?[['票据','核对发票与费用清单的 180 元差额'],['明细','逐笔比对项目和原始凭证'],['补件','确认缺失清单后再联系客户']]:
  first?[['原始材料',first.s],['预审提示',first.ai],['复核记录','核实材料后记录处理依据']]:[]
 const list=queue.slice(0,4)
 const rows=list.map(t=>[t.t.split(' · ')[0],t.id,t.sla])
 const active=first?rhBriefTable('首件核对','首件材料核对',['核对项','审核要点'],checks,first.id+' · 以审核台原始材料为准。',{text:true}):null
 const urgent=p.metrics[2][1],count=p.metrics[0][1]
 return {name:'理赔复核简报',board:'claims',
  lead:first?first.id+'　'+first.s+'。'+(/小时|分钟/.test(first.sla)?'剩余 ':'办理期限为 ')+first.sla+'。':'当前可逐件演示的案件都已处理，可回看复核意见和修改记录。',
  tables:[rhBriefTable('优先队列','复核顺序',['任务','编号','办理时限'],rows,'按临期标记优先展示，点选任务可核对原件。',{links:list.map(t=>'#/review/'+t.id),text:true}),active].filter(Boolean),
  finding:first?first.id==='T-2611-0081'?'客户申请类别与预审分类存在差异，收款账户信息尚未填写。':first.ai+'。':'已办事项保留处理依据，可在任务中心查看。',
  advice:first?'先对照原始材料和预审依据，确认后记录复核意见。'+(urgent>1?'另有 '+(urgent-1)+' 件临期任务。':''):'如需核实办理过程，请查阅对应的处理记录。',
  other:rhInsights(p),source:'任务中心、审核台预审记录',
  basis:'当前队列共有 '+count+' 件待复核任务，其中 '+queue.length+' 件提供逐件演示。临期数量按示例案件的时限标记统计。预审仅供参考，处理结果以人工复核记录为准。'}
}
function rhOpsBrief(p){
 const state=S.bs.B6||{},score=state.score||94.8,passed=score>=95
 const results=[['团险保全黄金集','300',score+'%','95%'],['证件号对抗集','60',(state.sample?93.3:78.3)+'%','95%'],['合规约束集','80','100%','100%']]
 const errors=[['证件号识别','11','68.8%'],['批单生效日期','3','18.8%'],['责任代码映射','2','12.5%']]
 return {name:'AI 运营简报',board:'agent',
  lead:'团险保全审核的黄金集准确率为 '+score+'%，'+(passed?'高于上线门槛 '+rhMoneyFmt(score-95)+' 个百分点。'+(state.sub?'审批已提交。':'当前版本尚待发布审批。'):'距离 95% 的上线门槛还差 '+rhMoneyFmt(95-score)+' 个百分点。合规约束集全部通过。'),
  tables:[rhBriefTable('评测结果','团险保全审核',['评测集','样本数','通过率','门槛'],results,'黄金集用于评估业务准确率，对抗集用于检验边界情况。',{meter:2,max:100}),
   rhBriefTable('初测错例','初测错误分布',['问题类型','错误数','占比'],errors,'初测共 16 条错误。各项占比分别四舍五入。',{meter:2,max:100})],
  finding:passed?'复测后证件号识别错误从 11 条降到 2 条。对抗集仍低于 95%，需保留人工抽检。':'初测 16 条错误中，11 条与证件号识别有关。扫描件模糊是需要排查的首要问题。',
  advice:passed?'核对发布审批记录和后续抽检安排，持续跟踪低置信度样本。':state.sample?'已补充 300 条历史批单样本。重新评测后核对错误分布。':'补充 300 条历史批单样本，覆盖模糊扫描件，复测证件号识别效果。',
  other:[['知识到期风险','高血压核保规则与安康医疗产品说明待续审，共涉及 3 位数字员工。','#/kb/gov/version'],['高频知识缺口','6 个知识缺口的月需求合计 4,010 次，可按需求量安排补录。','#/kb/gov/quality']],
  source:'AI 评测、知识库版本记录',
  basis:'在线数、今日处理量和平均准确率采用平台汇总口径。团险保全审核采用配置台 B6 的当前测试结果，初测错例仅用于对比。',agent:'RA-1006'}
}
function rhBriefModel(p){
 switch(rhJob()){
  case 'product':return rhPlanBrief(p)
  case 'biz':return rhReviewBrief(p)
  case 'cfg':return rhOpsBrief(p)
  default:return rhSalesBrief(p)
 }
}

function rhBriefGrid(t){
 const cols=t.heads.map((label,i)=>`<th scope="col" class="${t.meter===i?'rhb-number':''}">${esc(label)}</th>`).join('')
 const body=t.rows.map((row,r)=>{
  const cells=row.map((value,i)=>{
   const v=esc(value)
   if(i===0)return `<th scope="row">${t.links?`<button data-go="${esc(t.links[r])}">${v} ${rhI('arrow-up-right',13)}</button>`:v}</th>`
   if(i===t.meter){
    const width=Math.max(0,Math.min(100,100*parseFloat(value)/t.max))
    return `<td class="rhb-number"><span class="rhb-bar"><i style="width:${width}%"></i>${t.target?`<b style="left:${100*t.target/t.max}%"></b>`:''}</span><span class="rhb-amount">${v}</span></td>`
   }
   return `<td>${v}</td>`
  }).join('')
  return `<tr>${cells}</tr>`
 }).join('')
 return `<table class="rhb-table ${t.text?'rhb-text':''}" aria-label="${esc(t.title)}"><thead><tr>${cols}</tr></thead><tbody>${body||`<tr><td colspan="${t.heads.length}">当前示例案件均已办理</td></tr>`}</tbody></table><p class="rhb-caption">${esc(t.caption)}</p>`
}
function rhBriefText(p,m){
 const text=[S.ws+' · '+m.name+'　2026 年 11 月 26 日 10:48　模拟数据',rhJobName(),'',p.summary[0],m.lead,'',
  ...p.metrics.map(([k,v,u])=>k+'　'+rhMoneyFmt(v)+u)]
 const f=p.pilot
 if(f)text.splice(3,0,f.title+'　'+f.scope,f.headline,f.lead,...f.facts.map(([,label,value])=>label+'　'+value),f.source,'')
 for(const t of m.tables)text.push('',t.title,t.heads.join('\t'),...t.rows.map(row=>row.join('\t')),t.caption)
 text.push('','重点解读',m.finding,m.advice,'','其他关注',...m.other.map(([title,body])=>title+'　'+body),'','数据来源　'+m.source,m.basis)
 return text.join('\n')
}
function rhBriefPage(q){
 const p=rhDesk(),m=rhBriefModel(p)
 const [headline,,label,path]=p.summary
 const main=$('#view-home')
 const mode=q?.get('section')==='2'&&m.tables.length>1?1:0
 const trace=m.trace&&can('platform')&&rtScope().find(t=>!t.local&&t.ref===m.trace&&t.status==='ok')
 const traceLink=trace?rtHref(trace.id):m.agent&&can('platform')?'#/platform/monitor?agent='+m.agent:null
 const tools=`<button data-go="#/home/morning">${rhI('sunrise',15)}经营晨报</button><button data-rhb="explain" data-ask="${rhBriefPrompt}" data-type="job">${rhI('sparkles',15)}AI 解读</button>
  <button data-rhb="export">${rhI('download',15)}导出简报</button>`
 const tabs=m.tables.length<2?'':`<div class="rhb-tabs" role="group" aria-label="拆解维度">${m.tables.map((t,i)=>`<button data-rhb-tab="${i}" aria-pressed="${i===mode}">${t.tab}</button>`).join('')}</div>`
 main.innerHTML=`<main class="rhb-detail" aria-labelledby="rhb-headline">
   <header class="rhb-meta">
    <div><span class="rhb-kicker">${rhI('file-text',17)}${m.name}</span>
    <span>${esc(S.ws)}</span><span>11 月 26 日 10:48 更新</span><span class="rhb-sample">模拟数据</span></div>
    <div class="rhb-toolbar">${tools}</div>
   </header>
   ${rhBriefPilotHTML(p.pilot,true)}
   ${p.pilot?`<h2 class="rhb-secondary-title">${esc(headline)}</h2>`:`<h1 id="rhb-headline">${rhHeadline(headline)}</h1>`}
   <p class="rhb-lead">${esc(m.lead)}</p>
   <div class="rhb-metrics" aria-label="主要指标">${p.metrics.map(rhStat).join('')}</div>
   <div class="rhb-story">
    <section class="rhb-evidence">
     <div class="rhb-label"><h2 id="rhb-table-name">${m.tables[mode].title}</h2>${tabs}</div>
     <div id="rhb-data" aria-live="polite">${rhBriefGrid(m.tables[mode])}</div>
    </section>
    <aside class="rhb-focus">
     <h2>${rhI('scan-search',18)}重点关注</h2>
     <p>${esc(m.finding)}</p>
     <p>${esc(m.advice)}</p>
     <button class="${p.pilot?'rhb-secondary-link':'rhb-primary'}" data-go="${esc(path)}">${esc(label)}${rhI('arrow-right',16)}</button>
    </aside>
   </div>
   <section class="rhb-notes">
    <h2>其他关注</h2>
    ${m.other.map(([title,body,to])=>`<button data-go="${esc(to)}"><span>${esc(title)}</span><span>${esc(body)}</span>${rhI('chevron-right',16)}</button>`).join('')}
   </section>
   <footer class="rhb-foot">
    <details><summary>${rhI('chevron-right',14)}数据来源与口径</summary><p>${esc(m.source)}</p><p>${esc(m.basis)}</p>${p.pilot?`<p>${p.pilot.source}</p>`:''}</details>
    <div class="rhb-links">${traceLink?`<button data-go="${esc(traceLink)}">${rhI('route',15)}${trace?'查看归因日志':'查看运行日志'}</button>`:''}
     <button data-rhb="save">${rhI('bookmark',15)}保存到工作成果</button>
     ${rhJob()==='mgr'?`<button data-go="#/report">月度经营报告${rhI('arrow-up-right',14)}</button>`:''}
    </div>
   </footer>
   <nav class="rhb-return"><button data-go="#/home">${rhI('arrow-left',15)}返回首页</button>
    <div>${p.questions.map(([question])=>`<button data-type="job" data-ask="${esc(question)}">${esc(question)}</button>`).join('')}</div>
   </nav>
  </main>`
 main.querySelectorAll('[data-rhb-tab]').forEach(btn=>btn.onclick=()=>{
  const index=Number(btn.dataset.rhbTab),t=m.tables[index]
  main.querySelectorAll('[data-rhb-tab]').forEach(el=>el.setAttribute('aria-pressed',String(el===btn)))
  main.querySelector('#rhb-table-name').textContent=t.title
  main.querySelector('#rhb-data').innerHTML=rhBriefGrid(t)
  history.replaceState(null,'','#/home/details'+(index?'?section=2':''))
 })
 const name=S.ws+' · '+m.name+' · 2026-11-26'
 main.querySelector('[data-rhb=export]').onclick=()=>rhDownload(name+'.txt',rhBriefText(p,m))
 main.querySelector('[data-rhb=save]').onclick=e=>{
  e.stopPropagation()
  rhRecord({...rhBy(m.board),name:m.name},name,rhBriefText(p,m))
  const btn=main.querySelector('[data-rhb=save]')
  btn.innerHTML=rhI('folder-open',15)+'查看工作成果'
  btn.onclick=null;btn.dataset.go='#/workbench/results'
 }
 return null
}
