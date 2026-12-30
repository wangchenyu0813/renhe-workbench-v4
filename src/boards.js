// Each shortcut either opens a dedicated studio step or an existing, permission-checked view.
const RH_BOARDS = [
 ['channel','渠道经营',0,'经营管理','对比各渠道的费用、产能与业务价值',[8,10],[
  ['渠道对比','compare'],['差异归因','diagnose'],['行动跟踪','action']],'银保 经代 团险 自营 渠道表现 费用率 保费 网点 效能 达成率 新业务价值'],
 ['product','产品设计',1,'产品研发','围绕家庭需求，组合保险与健康服务',[2,4],[
  ['需求洞察','need'],['方案设计','design'],['联合评审','review'],['运营复盘','track']],'少儿重疾 产品开发 设计产品 设计家庭保障方案 设计一款新产品 服务成本 责任 评审 定价'],
 ['family','仁和家运营',2,'客户服务','查看经营进展，跟进家庭服务',[3,1],[
  ['经营分析','ops/overview'],['服务旅程','journey'],['人工转办','handoff'],['服务回访','follow']],'仁和家 驿站 盈利 供需转化 经营复查 登录率 用户增长 健康服务 家庭 客户旅程 线上自营 交接 客户咨询 服务接续'],
 ['alm','资负联动',3,'经营管理','测算久期缺口与成本收益变化',[8,6],[
  ['久期缺口','gap'],['成本收益','cost'],['协同议题','agenda']],'资产负债管理 收益率 现金流 负债成本 产品结构 利差'],
 ['service','智能客服',4,'客户服务','查标准答复、核对材料并转交专员',[3,0],[
  ['材料清单','#/kb/ask/tpl/claim'],['服务质检','#/review/T-2611-0072'],['转交人工','#/workbench/family/handoff']],'客户服务 话术 双录 录音 咨询 投诉',
  ['家长询问理赔还需补交哪些材料','核对已收材料，避免重复索取。', '按险种查阅清单，确认仍缺的材料。','只列出缺项。涉及给付结论时，转交理赔岗。','k-claim-docs','#/flows/replay/F3','回看质检流程']],
 ['agent','数字员工运营',5,'智能运营','分配标准作业，跟踪质量与人工接管',[5,3],[
  ['智能体','#/agents'],['运行监控','#/platform/monitor'],['AI 评测','#/platform/eval'],['工作流','#/flows']],'智能体 调度 数字员工管理 智能工作流 运营 成本 回炉 中台',
  ['团险保全审核准确率降至 94.8%','核对监控日期与最近一次评测的样本范围。','确认低于 95% 的任务已切换至人工复核。','补充异常样本并复测，达标后申请恢复。','k-disclosure','#/builder/B6/5','进入复测']],
 ['claims','智能理赔',7,'核保理赔','比对影像、条款与初审结论',[0,9],[
  ['重疾复核','#/review/T-2611-0081'],['票据核验','#/review/T-2611-0079'],['预审流程','#/flows/run/F1']],'理赔审核工作台 审核台 理赔初审 重疾理赔 理赔案件 T-2611-0081 报案 发票',
  ['重疾理赔初审复核 · 王*涵','查阅申请类别、诊断报告与出险日期。','对照责任条款，核对疾病分级依据。','记录收款资料缺项，交由有权人员确认。','k-thyroid-ca','#/tasks','查看待办队列']],
 ['underwrite','智能核保',6,'核保理赔','核对健康告知与核保规则，标记例外',[4,2],[
  ['预判复核','#/review/T-2611-0070'],['告知规则','#/kb/detail/k-disclosure'],['核保流程','#/flows/replay/F7']],'核保辅助工作台 核保审核 甲状腺 肺结节 高血压 投保',
  ['甲状腺结节预判复核 · UW-2611-0070','核对告知问题、影像日期和报告完整性。','检查本次适用的规则版本与适用范围。','异常件交由专业核保人员判断。','k-uw-thyroid','#/review/T-2611-0058','查看另一件预判']],
 ['insight','经营分析',8,'经营管理','追查指标变动，编写经营简报',[8,1],[
  ['指标洞察','#/data'],['经营简报','#/report'],['待我决策','#/tasks/decide']],'经营报告 经营周报 经营月报 数据驾驶舱 续期率 经营看板 经营会',
  ['为什么续期率比上月下降了 0.3 个百分点？','对齐各机构观察期和应收保费范围。','核对苏州与郑州的缺口及座席调配记录。','记录拟采取的措施、责任人和复盘日期。',null,'#/workbench/channel/diagnose','查看渠道归因']],
 ['renew','续期管理',9,'客户服务','识别到期保单，安排分层回访',[1,10],[
  ['到期分层','#/flows/replay/F2'],['失联跟进','#/review/T-2611-0077'],['复效指引','#/kb/detail/k-reinstate']],'保单续期 退保 续收 缴费追踪 到期客户',
  ['宽限期剩余 6 天 · 联系方式待核实','核实保单状态、宽限期与可触达方式。','确认客户意愿，登记未接通原因。','涉及退保或异议时转交专员，约定回访日期。','k-reinstate','#/tasks','查看跟进队列']],
 ['health','健康服务',10,'客户服务','核实服务权益，跟进预约与履约',[3,2],[
  ['权益查询','#/kb/detail/k-health-service'],['履约跟进','#/workbench/family/journey'],['服务组合','#/workbench/product/design']],'健康管理 体检 报告解读 服务预约 供应商',
  ['家长希望预约体检报告解读','核实服务包和有效期，不混用保险赔付条件。','检查服务机构的覆盖范围与可预约时段。','记录预约结果，确认由谁跟进服务评价。','k-health-service','#/workbench/family/follow','查看回访记录']],
 ['knowledge','知识治理',11,'智能运营','核对知识来源、适用范围与版本',[7,2],[
  ['知识目录','#/kb/browse/all'],['知识图谱','#/kb/graph/p-rxbb'],['审核发布','#/kb/gov/review']],'知识管理 合规 风控 条款 对比解读 知识库 知识过期',
  ['复核即将到期的核保规则','对照规则文号、维护部门与生效日期。','核对引用该规则的知识与作业流程。','将版本差异提交业务负责人复核。','k-uw-bp','#/kb/ask','向知识库提问']]
].map(([id,name,img,cat,desc,agents,links,tags,job])=>({id,name:name+'工作台',img,cat,desc,agents,links,tags,job}))
const rhDest=(b,t)=>t[1].startsWith('#')?t[1]:'#/workbench/'+b.id+'/'+t[1]
function rhAllowed(h){
 if(h.startsWith('#/workbench/family/ops'))return rhFamScope()
 const [,v,sub]=h.split('/')
 return can(v)&&(v!=='kb'||canKb(sub))
}
const rhEntries=()=>RH_BOARDS.flatMap(b=>b.links.map(a=>({label:a[0],href:rhDest(b,a),b})))
function rhGeneric(root,ctx,b) {
 const {icon:I}=ctx
 const job=b.job||[b.name.replace(/工作台$/,'')+' · 工作记录', ...b.links.map(([t])=>'完成「'+t+'」并核对结果。')]
 const items=job.slice(1,b.job?4:undefined)
 const key='check.'+b.id+'.'+ctx.scope
 const data=ctx.load(key,{done:[],memo:'',title:job[0]})
 function save(){
   data.memo=root.querySelector('textarea').value
   data.title=root.querySelector('input[type=text]').value
   data.done=[...root.querySelectorAll('input:checked')].map(el=>Number(el.value))
   root.querySelector('[data-rh-count]').textContent=data.done.length+' / '+items.length
   ctx.save(key,data)
 }
 root.innerHTML=`<div class="rh-layout">
 <div class="rh-col">
 <section class="rh-paper"><h3>常用任务</h3>
 ${b.links.map((a,i)=>{const to=rhDest(b,a);return `<button class="rh-line" ${rhAllowed(to)?'data-go="'+to+'"':'disabled'}><span class="rh-seq">0${i+1}</span>${esc(a[0])}<span class="rh-spacer"></span>${rhAllowed(to)?I('arrow-up-right',17):'当前身份无权限'}</button>`}).join('')}
 </section>
 <section class="rh-paper"><h3>协作的数字员工</h3>${b.agents.map(i=>`<button class="rh-line" data-agent="${i}">${av(i)}<span>${AGENTS[i].n}<small>${AGENTS[i].skills.join(' · ')}</small></span><span class="rh-spacer"></span>${I('chevron-right')}</button>`).join('')}</section>
 </div><section class="rh-paper rh-sheet">
 <h3>${I('clipboard-check',19)} 作业清单 <small data-rh-count>${data.done.length} / ${items.length}</small></h3>
 <input aria-label="工作事项" type="text" maxlength="60" value="${esc(data.title)}">
 ${items.map((x,i)=>`<label><input type="checkbox" value="${i}" ${data.done.includes(i)?'checked':''}>${esc(x)}</label>`).join('')}
 ${job[4]&&b.job?`<button class="rh-text" data-kbid="${job[4]}">${I('book-open')} ${KB[job[4]].t}</button>`:''}
 <textarea rows="5" maxlength="1200" placeholder="记录核对依据、例外情况和下一步安排…" aria-label="工作记录">${esc(data.memo)}</textarea>
 <div class="rh-row">${b.job&&rhAllowed(job[5])?`<button class="rh-btn" data-go="${job[5]}">${job[6]}</button>`:''}<button class="rh-btn primary" data-rh-note>保存工作记录</button></div>
 <p>演示数据 · 勾选与备注自动保存在本机，涉及客户权益的决定需由有权人员作出。</p></section></div>`
 root.oninput=save
 root.querySelector('[data-rh-note]').onclick=()=>{
  save()
  if(!data.done.length&&!data.memo.trim())return ctx.toast('请勾选已核对的事项，或先填写记录')
  ctx.record((data.title.trim()||b.name)+' · '+data.done.length+'/'+items.length,items.map((x,i)=>(data.done.includes(i)?'☑ ':'□ ')+x).join('\n')+'\n\n'+data.memo)
 }
}
