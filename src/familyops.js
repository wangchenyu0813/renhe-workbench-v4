// 苏州甲企园区站。2026 年 10 月已结束，11 月做经营复查。演示数据与计划分开保存。
function rhFamScope(){
 return S.role!=='biz'&&['全公司','苏州分公司'].includes(S.ws)
}
function rhFamTopic(text){
 const q=String(text||'').replace(/\s+/g,'')
 if(!q||/转人工|人工转办|服务旅程|客户旅程|服务回访|理赔审核/.test(q))return ''
 if(/仁和家|驿站/.test(q)&&/行动跟踪|经营行动|复查行动/.test(q))return 'actions'
 if(/AI运营提效|每千条|运营人效|运营工时|AI.*节省.*工时/i.test(q)||/仁和家|驿站/.test(q)&&/人效|运营效率|工时|提效|AI运营/i.test(q))return 'ai'
 if(/驿站|补位试算|排班费|站龄|周末.*(扭亏|保本|盈利)/.test(q)&&!/驿站预约|预约.*驿站/.test(q))return 'station'
 if(/供需匹配|供应链|供需转化|需求匹配率|周末.*(体检|名额|可约)|体检加项|每百条需求|健康服务.*(匹配|收入|转化|供给)/.test(q))return 'supply'
 if(/登录率|员工登录|登录提升|仁和家.*登录/.test(q))return 'login'
 if(/仁和家/.test(q)&&/经营|运营分析|运营情况|落地|战略|进展|周报|月报|简报|业务情况|发展|怎么样/.test(q))return 'overview'
 return ''
}
const rhFamURL=topic=>'#/workbench/family/ops/'+topic
const rhFamNames={overview:'经营总览',login:'员工登录',supply:'供需转化',station:'驿站盈利',ai:'AI 运营提效',actions:'行动跟踪'}
const rhFamAnswers={
 overview:'10 月甲企业员工登录率从 40% 提高到 50%。体检加项收入增加 4,000 元，但每百条需求收入下降 650 元。甲站当月亏损 400 元。建议先核实 120 条周末缺号需求，测算加开一班能否保本。',
 login:'白名单员工保持 10,000 人，登录员工从 4,000 增至 5,000。总部新增 1,000 人，一部增加 200 人，二部减少 200 人。先排查二部的通知送达与登录失败情况。',
 supply:'1,000 条需求有 800 条匹配到可约服务，匹配率下降 10 个百分点。200 条未匹配需求中，120 条因周末无号。460 单完成服务，确认收入 46,000 元。建议先核实周末排班报价。',
 station:'甲站成立第 6 个月，线上、线下确认收入合计 99,000 元，经营亏损 400 元。假设加开一班花费 1,200 元，每单贡献 40 元，全站需新增 40 单履约才保本。可调整名额和转化率试算。',
 ai:'按每千条同类需求比较，人工从 120 小时降至 80 小时，已扣除增加的 19 小时复核与返工。建议优先用节省的工时跟进缺号需求。节省工时不直接计入驿站利润。',
 actions:'从指标异常或一版试算建立经营行动，记录责任岗位和复查时间。复查时将原目标与实际反馈并排对比，单独判断是否达到目标。'
}
function rhFamLimit(query){
 const q=String(query).replace(/\s/g,'').replace(/不含家属|不包含家属|剔除家属|排除家属/g,'')
 if(/郑州|广东|江苏|分公司对比|各分公司|全公司(?:汇总|合计|整体)|全国/.test(q))return '试点目前只覆盖苏州甲企园区站，无法提供所选范围的经营结果。'
 if(/今年以来|上周|本周|今天|本月|当月|昨日|昨天|今日|十一月|12月|(?<!\d)(?!10月)\d{1,2}月/.test(q)&&!/9月.*10月|10月.*9月/.test(q))return '目前可用的是 2026 年 10 月完整月样本，与 9 月对比。所问期间没有可用的试点结果。'
 if(/家属|家人登录/.test(q)&&/登录/.test(q))return '本期登录统计仅覆盖白名单员工，缺少家属去重人数。含家属和仅家属的登录率需要分别计算。'
 return ''
}
function rhFamReply(q){
 const k=rhFamTopic(q)||'overview'
 if(!rhFamScope())return `<div class="atext">当前岗位或机构范围没有可用的仁和家经营试点数据。仍可查看家庭服务旅程。</div><div class="acts"><button class="act" data-go="#/workbench/family/journey">查看服务旅程</button></div>`
 const limit=rhFamLimit(q)
 if(limit)return `<div class="atext">${limit}</div><div class="acts">${limit.includes('家属')?[['含家属',23],['仅家属',37]].map(([label,id])=>`<button class="act" data-go="#/workbench/metrics/dictionary?row=${id}">${label}口径</button>`).join(''):''}<button class="act" data-go="${rhFamURL(k)}">查看苏州 10 月试点</button></div>`
 return `<div class="atext"><b>仁和家 · ${rhFamNames[k]}</b>　苏州甲企园区站 · 2026 年 10 月<br>${rhFamAnswers[k]}</div><div class="acts"><button class="act red" data-go="${rhFamURL(k)}">查看${rhFamNames[k]}</button>${k==='overview'?'<button class="act" data-go="'+rhFamURL('station')+'">试算驿站盈亏</button>':''}</div>`
}
function rhFamCalc(opts={}){
 const clamp=(x,def,max)=>Number.isFinite(+x)?Math.max(0,Math.min(max,+x)):def
 const slots=Math.round(clamp(opts.slots,80,120)),pay=clamp(opts.pay,62.5,100)
 const fee=slots?Math.round(clamp(opts.fee,1200,3000)):0
 const orders=+(slots*pay/100*.92).toFixed(6)
 const revenue=+(orders*100).toFixed(2),delta=+(orders*40-fee).toFixed(2)
 return {slots,pay,fee,orders,revenue,delta,profit:+(delta-400).toFixed(2)}
}
const rhFamOps=(()=>{
 const names=rhFamNames, url=rhFamURL, I=rhI
 const key=()=>'family.ops.v1.'+S.ws
 const load=()=>rhLoad(key(),{draft:{slots:80,pay:62.5,fee:1200},versions:[],tasks:[]})
 const fmt=v=>Number(v).toLocaleString('zh-CN',{maximumFractionDigits:3})
 const signed=v=>(v>0?'+':v<0?'−':'')+fmt(Math.abs(v))
 const money=v=>signed(v)+' 元'
 const when=()=>new Date().toLocaleString('zh-CN',{hour12:false})
 const goBtn=(label,k,style='fo-link')=>`<button class="${style}" data-go="${url(k)}">${label} ${I('arrow-right',15)}</button>`
 const btn=(label,op,style='rh-btn')=>`<button type="button" class="${style}" data-fo="${op}">${label}</button>`
 const cellTable=(labels,rows)=>`<table><thead><tr>${labels.map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`
 const bars=(rows,max)=>rows.map(([l,n,u,a])=>`<div class="fo-bar"><span>${l}</span><i aria-hidden="true"><u class="${a?'fo-hi':''}" style="width:${100*n/max}%"></u></i><b>${fmt(n)} ${u}</b></div>`).join('')
 const metrics={login:[['员工登录率','login']],supply:[['需求匹配率','match'],['每百条需求确认收入','income']],station:[['驿站经营利润','profit']],ai:[['每千条人工工时','hours']]}
 const meta=k=>`<div class="fo-meta">${(metrics[k]||[]).map(([name,id])=>`<button data-go="#/workbench/metrics/m-rhj-${id}">${I('database',14)} ${name}口径</button>`).join('')}${metrics[k]?`<button data-go="#/kb/detail/k-mt-rhj-${k}">${I('book-open',14)} 知典依据</button>`:''}</div>`
 const baseTrace='TR-261126-RHJ-1026'
 const traceLink=(id=baseTrace,title='查看执行日志')=>can('platform')&&rhFamScope()?`<button class="fo-link" data-go="#/platform/monitor/trace/${encodeURIComponent(id)}">${I('activity',15)} ${title}</button>`:''
 const labels={
 login:['员工登录率','50','%','提高 10 个百分点','users'],
 supply:['需求匹配率','80','%','下降 10 个百分点','list-filter'],
 station:['驿站经营利润','−400','元','环比减亏 1,800 元','chart-no-axes-combined'],
 ai:['AI 节省工时','40','小时','每千条需求节省 33.3%','bot']}
 const tiles=k=>`<div role="group" class="fo-tiles" aria-label="切换经营主题">${Object.entries(labels).map(([id,[label,n,u,sub,ic]])=>`<button aria-pressed="${id===k}" data-fo-topic="${id}" data-go="${url(id)}"><span>${I(ic)} ${label} ${I('chevron-right',15)}</span><strong>${n}<small>${u}</small></strong><span>${sub}</span></button>`).join('')}</div>`
 const panel=(left,right)=>`<div class="fo-panes"><section>${left}</section><aside>${right}</aside></div>`
 const tip=t=>`<p class="fo-note">${t}</p>`
 const heading=(t,p)=>`<h2>${t}</h2>${p?`<p class="fo-sub">${p}</p>`:''}`
 const focus=(t,p,cta='')=>`<div class="fo-focus"><div><h3>${t}</h3><p>${p}</p></div>${cta}</div>`
 const pill=(n,key,idx)=>btn(n,key,'fo-switch') .replace('<button ',`<button aria-pressed="${idx}" `)
 const switches=(items,curr,action)=>`<div class="fo-choices">${items.map((n,i)=>pill(n,action+i,i===curr)).join('')}</div>`
 function overview(s){
  const recent=s.tasks.find(t=>!t.closed)||s.tasks[0]
  const update=recent?focus(esc(recent.title)+' · '+status(recent),esc(recent.owner)+' · '+esc(recent.due)+' 复查'+(recent.closed?'。'+work[recent.k][3]+'目标 '+fmt(recent.target)+'，复查 '+fmt(recent.actual)+' '+work[recent.k][4]+'，'+(achieved(recent)?'达到目标':'未达到目标')+'。':''),goBtn(recent.closed?'查看复查记录':'继续跟进','actions?task='+recent.id)):''
  return panel(
   heading('登录的人多了，哪些需求还没有满足？','10 月甲企业多了 1,000 人登录。体检加项需求增长 25%，每百条需求带来的收入却少了 650 元。')+
   cellTable(['线上体检加项','9 月','10 月','变化'],[
    ['有效需求','800 条','1,000 条','+200 条'],['可约需求占比','90%','80%','−10 个百分点'],['已完成服务','420 单','460 单','+40 单'],['确认收入','42,000 元','46,000 元','+4,000 元'],['每百条需求收入','5,250 元','4,600 元','<b>−650 元</b>']])+
   `<div class="fo-foot">${goBtn('查看供需转化','supply')}${goBtn('查看登录变化','login')}</div>`,
   `<div class="fo-eyebrow">${I('sparkles',17)} 本月建议</div>`+heading('先确认周末体检名额值不值得补','200 条未匹配需求中，120 条因周末无号。若增开一班需 1,200 元，每单贡献 40 元，甲站当月保本需新增履约')+
   `<div class="fo-num">40 <small>单</small></div>`+tip('按当前转化水平，新增 80 个名额预计可完成 46 单。应先核实付费意愿与排班报价。')+
   goBtn('试算驿站盈亏','station','rh-btn primary'))+
   focus('把 AI 节省的工时用到未匹配需求上','安排运营岗复核周末服务意愿，再向供应商确认名额。',''+goBtn('查看 AI 运营提效','ai'))+update
 }
 function login(){
  return panel(heading('总登录率提高，但二部少了 200 人','两月为同一批白名单员工。按所在单位拆分，员工每月只统计一次。')+
   cellTable(['甲企业','白名单','9 月登录率','10 月登录率','人数变化'],[
    ['总部','4,000','40%','65%','+1,000'],['一部','4,000','40%','45%','+200'],['二部','2,000','40%','30%','<b>−200</b>'],['合计','10,000','40%','50%','+1,000']])+
    tip('全体员工登录率按 5,000 ÷ 10,000 计算。家属单列，本期未合并。')+meta('login'),
    heading('这 5,000 名员工从哪里来？','按 10 月登录员工的历史记录分组。')+
    bars([['连续两月登录',3000,'人'],['首次登录',1200,'人',true],['再次回访',800,'人']],5000)+
    tip('9 月的 4,000 名登录员工中，有 1,000 人本月未登录。首次登录和再次回访需有可核实的历史记录。'))+
    focus('先核查二部的通知送达与登录失败记录','分批改善入口，再比较同一批员工的登录率以及首次登录后 7 天的服务使用情况。',btn('创建登录改善行动','task','rh-btn primary'))
 }
 function supply(){
  return panel(heading('从 1,000 条需求到 460 笔履约','线上自费体检加项，按同一用户、服务和预约周期去重。每条需求最多计一单。')+
   bars([['有效需求',1000,'条'],['可匹配供给',800,'条',true],['完成支付',500,'单'],['完成服务',460,'单']],1000)+
   tip('匹配后付费率 62.5%，付费后履约率 92%。40 单已全额退款。每单履约确认 100 元，共 46,000 元。')+
   `<details><summary>查看收入与转化明细</summary>${cellTable(['指标','9 月','10 月'],[['有效需求','800','1,000'],['可约需求','720','800'],['支付订单','450','500'],['履约订单','420','460'],['确认收入','42,000 元','46,000 元'],['每百条需求收入','5,250 元','4,600 元']])}${tip('企业权益、个人自费、权益外加购分开统计。此处只展示自费加项。订单范围已结束观察，财务确认收入按履约订单核对。')}</details>`+meta('supply'),
   heading('优先补哪类供给？','200 条未匹配需求，按首要原因归类。')+
   bars([['周末无号',120,'条',true],['附近无网点',50,'条'],['缺少品类',30,'条']],200)+
   tip('可约选项须同时满足地区、时间、资格和价格。另有 300 条已匹配但未支付的需求，需另查原因。')+
   `<div class="fo-foot">${btn('查看供应商排班','vendors','fo-link')}${btn('创建供给核查行动','task','fo-link')}</div>`)+
   focus('先试算增加周末名额能否覆盖新增成本','优先核实周末需求是否仍有效，再与供应商确认服务能力和结算条件。',goBtn('试算补位后利润','station','rh-btn primary'))
 }
 function ai(){
  return panel(heading('每千条需求少用 40 小时，复核却多了 19 小时','同类任务两组各 1,000 条，使用相同的难度分布和验收标准。单位为人工小时。')+
    cellTable(['运营工序','常规流程','AI 辅助','节省'],[['需求归类','40','12','28'],['查找供给','35','15','20'],['汇总与跟进','30','19','11'],['复核、异常及返工','15','34','<b>−19</b>'],['合计','120','80','40']])+
    tip('AI 先归类需求并查询服务库存，运营岗对异常匹配复核，人工确认后再跟进。')+meta('ai'),
    heading('节省工时后，服务质量如何？','按每组 1,000 条需求统计。')+
    cellTable(['质量指标','常规流程','AI 辅助'],[['一次合格率','96%','97%'],['错配件数','12 件','10 件'],['有效投诉','2 件','2 件']])+
    tip('模型和工具费用 600 元已计入单站费用。按人工每小时 60 元估算，单条处理成本从 7.20 元降至 5.40 元。释放工时不直接折算为利润。')+
    `<div class="fo-foot">${traceLink(baseTrace,'回溯供需分析全过程')}${goBtn('查看供需转化','supply')}</div>`)+
    focus('先复查错配和返工，再决定扩大使用范围','抽查库存过期、规则冲突和重复预约。确认节省的时间有多少真正用于处理未匹配需求。',btn('创建质检行动','task','rh-btn primary'))
 }

 const plan=[-12000,-9000,-6000,-3000,-1000,1000],stationNet=[-13500,-9200,-7500,-5100,-2200,-400];
function lineChart(){
 const x=i=>58+92*i,y=v=>34+(2000-v)*.0102;
 const trace=(series,dashed)=>'<polyline points="'+series.map((n,i)=>x(i)+','+y(n)).join(' ')+'" stroke="'+(dashed?'var(--fo-ash)':'var(--rh-red)')+'" fill="none" stroke-width="'+(dashed?2:3.5)+'" '+(dashed?'stroke-dasharray="7 5"':'')+' stroke-linejoin="round"/>';
 return '<div class="fo-legend"><span>甲站经营利润</span><span>原计划</span>单位为元</div><svg class="fo-graph" role="img" aria-label="甲站从成立后第一个月亏损 13,500 元逐步改善到第六个月亏损 400 元，低于原计划 1,400 元。" viewBox="0 0 575 236" font-size="14" fill="currentColor">'+
 [0,-5000,-10000,-15000].map(v=>'<line x1="58" x2="548" y1="'+y(v)+'" y2="'+y(v)+'" stroke="'+(v?'var(--rh-line)':'var(--fo-ash)')+'" stroke-width="1"/><text x="52" text-anchor="end" y="'+(y(v)+5)+'">'+v.toLocaleString('zh-CN')+'</text>').join('')+
 trace(plan,true)+trace(stationNet,false)+stationNet.map((v,i)=>'<circle r="4.5" cx="'+x(i)+'" cy="'+y(v)+'" fill="var(--rh-red)"/><text x="'+x(i)+'" y="228" text-anchor="middle">第 '+(i+1)+' 月</text>').join('')+
 '<text x="518" y="28" font-weight="600" text-anchor="middle">+1,000</text><text x="518" y="86" fill="var(--rh-red)" font-weight="650" text-anchor="middle">−400</text></svg>'
}

 const ledger=[
   {name:'甲站',since:5,profit:stationNet},
   {name:'乙站',since:3,profit:[-14000,-10800,-6200,-4000,-1000,900,1300,1700]},
   {name:'丙站',since:7,profit:[-11900,-9600,-7100,-3400]}
 ]
 function compare(month){
  const rows=ledger.map(s=>{
   const n=s.profit[month-1]
   return [s.name+' · '+s.since+' 月成立',n==null?'未满期':s.since+month-1+' 月',n==null?'—':signed(n),n==null?'—':signed(n-plan[month-1])]
  })
  const done=ledger.map(s=>s.profit[month-1]).filter(Number.isFinite)
  return `<label class="fo-line">按成立时间滚动考核<select aria-label="成立后的考核月序" data-fo-age>${plan.map((_,i)=>`<option value="${i+1}" ${month===i+1?'selected':''}>第 ${i+1} 个月</option>`).join('')}</select></label>`+
  cellTable(['同类型驿站','考核月','月利润（元）','较原计划'],rows)+
  `<p class="fo-result">已满期 ${done.length} 站，${done.filter(n=>n>=plan[month-1]).length} 站达标，${done.filter(n=>n>0).length} 站盈利。</p>`+
  tip(`第 ${month} 月的原计划为 ${money(plan[month-1])}。三个样本站均于月初成立，未满期不计入分母。筹备期计入考核，跨季比较还需核实节假日、促销及客群差异。`)
 }
 function pnl(){
  return cellTable(['甲站 10 月损益','金额（元）'],[
   ['线上自费体检加项','46,000'],['线下独立订单','53,000'],['确认收入合计','99,000'],['减　供应商结算等变动成本','59,400'],['减　人员、场地及其他固定费用','40,000'],['当月经营利润','<b>−400</b>']])+
   tip('线上下单、线下履约只确认一次。当前贡献毛利率 40%，结构和固定费用不变时，月收入 10 万元可保本。')+
   `<details><summary>累计亏损与回本进度</summary>${cellTable(['成立后月序','经营利润','累计损益'],stationNet.map((v,i)=>['第 '+(i+1)+' 月',signed(v),signed(stationNet.slice(0,i+1).reduce((a,b)=>a+b,0))]))}${tip('独立现金流台账记录初始投入 50,000 元，投运后净现金流 −18,000 元，累计 −68,000 元，尚未回本。因收付款时点等差异，累计经营损益与现金流分开计算。')}</details>`
 }
 const planText=c=>`新增可约名额 ${c.slots} 个，付费率 ${c.pay}%，履约率 92%，排班费 ${fmt(c.fee)} 元。预计多完成 ${fmt(c.orders)} 单，收入增加 ${fmt(c.revenue)} 元，利润变化 ${money(c.delta)}，全站月利润 ${money(c.profit)}。`
 const versionText=(s,v)=>`V${s.versions.length-s.versions.indexOf(v)}`
 function versions(s){
  const list=s.versions.map((v,i)=>`<li><div class="fo-line"><b>${versionText(s,v)}　${money(v.c.profit)}</b>${btn('载入参数','restore:'+i,'fo-link')}</div><p>${planText(v.c)}</p><div class="fo-line">${tip(esc(v.date))}${v.trace?traceLink(v.trace):''}</div></li>`).join('')
  return heading('调整假设，保留原考核目标','原计划盈利 1,000 元，10 月实际亏损 400 元。这里记录以 10 月为基准的补位预测，复查后可载入旧版更新假设。')+
   (list?`<ol class="fo-versions">${list}</ol>`:tip('还没有试算版本。调整名额、付费率或排班费，选择「保存试算」保留方案。'))+goBtn('查看行动复查','actions')
 }
 function forecast(c){
  const be=(c.fee+400)/40,minimum=Math.floor(be)+1
  const msg=!c.slots?'没有新增名额，排班费按 0 元计算。':`全站保本至少要新增 ${Math.ceil(be)} 单，${minimum} 单起盈利。`+(c.slots*.92<be?'按 92% 履约率，即使全部付费也难以保本。':`付费率需达到约 ${(be*100/(c.slots*.92)).toFixed(2)}%。`)
  return `<div><span>预计新增履约</span><b>${fmt(c.orders)} 单</b></div><div><span>新增确认收入</span><b>${fmt(c.revenue)} 元</b></div><div><span>新增成本含排班费</span><b>${fmt(c.revenue-c.delta)} 元</b></div><div><span>经营利润变化</span><b>${money(c.delta)}</b></div><div><b>试算后全站月利润</b><strong class="${c.profit<0?'fo-red':'fo-green'}">${money(c.profit)}</strong></div>${tip(msg)}`
 }
 function station(s,mode,month){
  const slider=(k,n,m,step,u)=>`<label class="fo-slider">${n}<output data-fo-output="${k}">${fmt(k==='fee'&&!s.draft.slots?0:s.draft[k])} ${u}</output><input type="range" aria-label="${n}" data-fo-input="${k}" min="0" max="${m}" step="${step}" value="${k==='fee'&&!s.draft.slots?0:s.draft[k]}" ${k==='fee'&&!s.draft.slots?'disabled':''}></label>`
  const graph=heading('甲站成立满 6 个月，距离原计划还差 1,400 元','5 月 1 日成立，5 月 15 日开业。筹备 14 天计入考核。')+lineChart()+
    tip('10 月亏损 400 元，累计经营亏损 37,900 元。单月盈利后仍需跟踪累计净现金流。')
  return panel(
    switches(['利润趋势','同站龄对比','单站损益','试算版本'+(s.versions.length?' '+s.versions.length:'')],mode,'mode:')+
    [graph,compare(month),pnl(),versions(s)][mode]+meta('station'),
    `<div class="fo-line"><h2>补周末名额能扭亏吗？</h2>${btn('重置','reset','fo-link')}</div>`+
    tip('每履约一单确认 100 元，变动成本 60 元。沿用 92% 履约率，其他业务不变。')+
    slider('slots','周末新增名额',120,5,'个')+slider('pay','匹配后付费率',100,2.5,'%')+slider('fee','新增排班费',3000,100,'元')+
    `<div class="fo-sum" aria-live="polite">${forecast(rhFamCalc(s.draft))}</div><div class="fo-buttons">${btn('保存试算','snapshot')}${btn('创建行动','task','rh-btn primary')}</div>`)+
   tip('按未取整的期望值试算。每个新增名额假设匹配 1 条额外需求，上限 120 条。试算不会改变财务记录或原考核计划。')
 }
 const work={
  login:['核查二部登录下滑原因','企业运营岗','核对通知送达和入口失败记录，分批改善后查看同范围登录人数。','二部登录人数','人',600,800],
  supply:['核实周末服务供给','供应链运营岗','抽查 120 条周末无号需求，核实意愿、服务时段及供应商报价。','周末可补名额','个',0,80],
  station:['试行周末体检加班排期','驿站负责人','先核实需求和排班报价。试点后核对新增履约订单、成本及当月利润。','全站月利润','元',-400,null],
  ai:['减少 AI 错配与返工','AI 运营负责人','抽查库存更新与例外规则，复查每千条需求的人工工时和错配情况。','每千条需求人工工时','小时',80,75]
 }
 function taskDialog(k,s,morning=null){
  const [title,owner,memo,name,u,base,goal]=morning?[morning.title,'供应链运营岗',morning.memo,'已落实周末名额','个',0,morning.max]:work[k], c=k==='station'?rhFamCalc(s.draft):null
  const nav=['企业运营岗','供应链运营岗','驿站负责人','AI 运营负责人']
  rhModal('创建经营行动',`<form id="fo-create" class="fo-form">
    <p class="fo-note">苏州甲企园区站 · ${morning?'11 月 26 日晨报 · 缺号 '+morning.max+' 条':names[k]} · 本地模拟</p>
    ${c?`<p class="fo-snapshot">${planText(c)}</p>`:''}
    <label>行动名称<input name="title" required maxlength="42" value="${title}"></label>
    <div class="fo-pair"><label>责任岗位<select name="owner">${nav.map(v=>`<option ${owner===v?'selected':''}>${v}</option>`).join('')}</select></label><label>复查日期<input name="due" type="date" required min="2026-11-26" value="${morning?'2026-11-27':'2026-12-03'}"></label></div>
    <label>${name}目标（${u}）<input type="number" name="target" ${k==='station'?'step="0.01"':k==='ai'?'min="0" step="0.1"':'min="0" step="1" max="'+(morning?morning.max:k==='login'?2000:120)+'"'} required value="${goal??c.profit}"></label>
    <label>跟进要求<textarea required name="memo" maxlength="280">${memo}</textarea></label>
    <div class="fo-buttons"><button class="rh-btn" type="button" data-rh="dismiss">取消</button><button class="rh-btn primary">确认创建</button></div>
  </form>`)
  const f=$('#fo-create')
  f.onsubmit=e=>{
    e.preventDefault()
    const v=Object.fromEntries(new FormData(f))
    if(!v.title.trim()||!v.memo.trim()){f.elements[!v.title.trim()?'title':'memo'].focus();return}
    const item={...v,title:v.title.trim(),target:+v.target,k,id:'f'+Date.now(),start:when(),c}
    if(morning)item.morning={issue:morning.issue,max:morning.max}
    if(c)item.version=snapshot(s,c)
    s.tasks.unshift(item)
    rhSave(key(),s)
    $('#rh-modal').close()
    go(url('actions')+'?task='+item.id)
    toast('已创建经营行动 · 可从行动跟踪继续办理')
  }
 }
 function snapshot(s,c){
  let v=s.versions.find(v=>JSON.stringify(c)===JSON.stringify(v.c))
  if(!v){
    v={date:when(),c,trace:typeof rhFamTrace==='function'?rhFamTrace(c):null}
    s.versions.unshift(v)
  }
  return versionText(s,v)
 }


 const status=t=>t.closed?'已复查':t.received?'待复查':'待跟进'
 const achieved=t=>t.k==='ai'?t.actual<=t.target:t.actual>=t.target
 function actions(s,id){
  if(!s.tasks.length)return `<div class="fo-empty">${I('clipboard-list',32)}<h2>还没有经营行动</h2><p>可从登录、供需、盈利或 AI 运营分析中创建行动。驿站试算会随行动一同保存。</p>${goBtn('去试算驿站盈利','station','rh-btn primary')}</div>`
  const t=s.tasks.find(t=>t.id===id)||s.tasks[0]
  const [,,,name,u,base]=t.morning?[null,null,null,'已落实周末名额','个',0]:work[t.k]
  const list=s.tasks.map(row=>`<button aria-pressed="${t.id===row.id}" data-go="${url('actions')}?task=${row.id}"><span><strong>${esc(row.title)}</strong><small>${esc(row.owner)} · ${esc(row.due)}</small></span><b>${status(row)}</b></button>`).join('')
  const summary=t.closed?`<div class="fo-snapshot"><strong>${achieved(t)?'达到目标':'未达到目标'} · ${esc(t.decision)}</strong><p>${esc(t.feedback)}</p>${tip('复查记录　'+esc(t.closed))}</div>`:''
  return `<div class="fo-actions"><aside><h2>经营行动 · ${s.tasks.length} 项</h2>${list}</aside><section><div class="fo-line"><h2>${esc(t.title)}</h2>${goBtn('回到'+names[t.k],t.k)}</div>
  <p class="fo-sub">${esc(t.owner)} · ${esc(t.due)} 复查 · ${status(t)}</p><p>${esc(t.memo)}</p>
  ${t.morning?'<button class="fo-link" data-go="#/home/morning">回看 11 月 26 日晨报 →</button>':''}
  ${t.c?`<div class="fo-snapshot"><strong>原试算 ${t.version}</strong><p>${planText(t.c)}</p>${btn('查看这版参数','restore:'+s.versions.findIndex(v=>versionText(s,v)===t.version),'fo-link')}</div>`:''}
  ${cellTable([name,'基期','目标','复查结果'],[[({login:'甲企业二部',supply:'周末供给',station:'甲站',ai:'运营组'})[t.k],fmt(base)+' '+u,fmt(t.target)+' '+u,t.closed?fmt(t.actual)+' '+u:'待反馈']])}
  ${summary}
  ${t.closed?`<div class="fo-foot">${btn('保存复查记录','archive:'+t.id)}${goBtn('继续分析',t.k)}</div>`:!t.received?`<div class="fo-foot">${btn('模拟责任岗接单','accept:'+t.id,'rh-btn primary')}</div>`:`<form class="fo-form" id="fo-review" data-task="${t.id}">
   <div class="fo-line"><h3>登记复查结果</h3>${btn('填入演示反馈','example:'+t.id,'fo-link')}</div>
   <div class="fo-pair"><label>${name}（${u}）<input required name="actual" type="number" ${t.k==='station'?'step="0.01"':t.k==='ai'?'min="0" step="0.1"':'min="0" step="1" max="'+(t.morning?t.morning.max:t.k==='login'?2000:120)+'"'}></label><label>后续安排<select name="decision"><option>继续观察</option><option>调整方案</option><option>扩大试点</option><option>暂停试点</option></select></label></div>
   <label>已核实的原因与措施<textarea name="feedback" required maxlength="350" placeholder="记录核实的事实，不要输入个人资料。"></textarea></label>
   <div class="fo-buttons"><button class="rh-btn primary">完成复查</button></div></form>`}
   ${tip('操作仅保存至当前浏览器、岗位和机构范围，不会实际派单或修改财务数据。')}</section></div>`
 }
 function example(t){
  if(t.morning){
   const n=Math.max(0,t.morning.max-3)
   return [n,'演示反馈：已落实周末名额 '+n+' 个，余下 3 条需求正在协调其他时段。将继续核实支付与履约结果。']
  }
  if(!t.c)return ({login:[760,'模拟反馈：二部完成通知补发，同口径月登录人数从 600 人增至 760 人。继续核查未送达原因。'],supply:[80,'模拟反馈：供应商甲可以增加周末名额 80 个，排班报价为 1,200 元。下一步核对付费意愿。'],ai:[72,'模拟反馈：每千条人工处理 72 小时，质检记录显示 9 件错配。继续抽查库存过期的情况。']})[t.k]
  const n=Math.floor(t.c.orders*.9)
  return [n*40-t.c.fee-400,`演示反馈：实际新增 ${n} 单履约，按每单贡献 40 元及排班费 ${t.c.fee} 元核算。其他业务假设与基期一致，下轮根据实际付费情况调整。`]
 }
 function follow(){
  return !rhFamScope()?[]:load().tasks.filter(t=>!t.closed).map(t=>({title:t.title,state:status(t),desc:'仁和家 · '+t.owner+' · '+t.due+' 复查',href:'family/ops/actions?task='+t.id}))
 }
 function render(root,ctx,b){
  const k=Object.hasOwn(names,ctx.ref)?ctx.ref:'overview'
  if(!rhFamScope()){
    root.innerHTML=`<div class="fo-empty">${I('lock-keyhole',30)}<h2>暂无可查看的经营试点</h2><p>${S.role==='biz'?'当前岗位可使用服务旅程、转办和回访。':'当前机构尚未接入样本，可在顶部切换至全公司或苏州分公司。'}</p><button class="fo-link" data-go="#/workbench/family/journey">查看家庭服务</button></div>`
    return
  }
  const s=load(),get=sel=>root.querySelector(sel)
  const id=ctx.filters.get('task')
  let mode=0,month=6
  const save=()=>rhSave(key(),s)
  const now=()=>s.tasks.find(t=>t.id===id)||s.tasks[0]
  const isTask=k==='actions'
  const headline=()=>[
    ['登录率提高，哪些需求还没有满足？','新用户、老用户和企业差异','login'],
    ['该优先增加哪些供给？','周末名额与转化','supply'],
    ['驿站怎样才能保本？','查看盈亏试算','station'],
    ['AI 帮运营节省了多少工时？','看人效与质量','ai']
   ]
  ctx.assist(()=>({source:'苏州甲企园区站 · 2026 年 10 月',items:headline().map(([q,label,key],i)=>[q,[/登录|用户|提升/,/供给|需求|收入|转化|周末/,/盈利|驿站|保本|利润|回本/,/人工|AI|提效|工时/][i],rhFamAnswers[key],label,()=>go(url(key))])}))
  const paint=()=>{
    root.innerHTML=`<div class="fo-root"><nav class="fo-nav" aria-label="仁和家业务">${[['经营分析',url('overview'),!isTask],['行动跟踪'+(follow().length?' '+follow().length:''),url('actions'),isTask],['服务旅程','#/workbench/family/journey'],['人工转办','#/workbench/family/handoff'],['服务回访','#/workbench/family/follow']].map(([label,path,on])=>`<button data-go="${path}" ${on?'aria-current="page"':''}>${label}</button>`).join('')}</nav>
    ${isTask?actions(s,id):tiles(k)+({login,supply,overview:()=>overview(s),ai,station:()=>station(s,mode,month)})[k]()}
    <div class="fo-bottom">${isTask?goBtn('返回经营总览','overview'):`${k!=='overview'?goBtn('经营总览','overview'):''}${btn(I('bookmark-plus',15)+' 保存分析','save','fo-link')}${btn(I('calendar-clock',15)+' 定时复查','schedule','fo-link')}${traceLink()}`}${rhHasCockpit()?`<button class="fo-link" data-go="#/workbench/cockpit">${I('chart-no-axes-combined',15)} 经营驾驶舱</button>`:''}</div></div>`
  }
  function redraw(){
   const keep=$('#viewport').scrollTop
   paint()
   $('#viewport').scrollTop=keep
  }
  function showMode(n){mode=n;redraw();get('.fo-choices [aria-pressed=true]')?.focus({preventScroll:true})}
  function edit(t){
   if(!t)return
   save();redraw()
  }
  paint()
  root.onchange=e=>{
   if(e.target.matches('[data-fo-age]')){month=+e.target.value;redraw();get('[data-fo-age]').focus({preventScroll:true})}
  }
  root.oninput=e=>{
   const input=e.target,field=input.dataset.foInput
   if(!field)return
   s.draft[field]=+input.value
   get('[data-fo-output="'+field+'"]').textContent=fmt(+input.value)+({slots:' 个',fee:' 元',pay:' %'})[field]
   if(field==='slots'){
    const fee=get('[data-fo-input=fee]')
    fee.disabled=!s.draft.slots
    fee.value=fee.disabled?0:s.draft.fee
    get('[data-fo-output=fee]').textContent=fmt(fee.value)+' 元'
   }
   get('.fo-sum').innerHTML=forecast(rhFamCalc(s.draft));save()
  }
  root.onclick=e=>{
   const control=e.target.closest('[data-fo]')
   if(!control)return
   const [op,v]=control.dataset.fo.split(':')
   const t=s.tasks.find(t=>t.id===v)
   if(op==='mode')return showMode(+v)
   if(op==='reset'){s.draft={slots:80,fee:1200,pay:62.5};save();return redraw()}
   if(op==='snapshot'){
    const c=rhFamCalc(s.draft),before=s.versions.length,version=snapshot(s,c)
    save();showMode(3)
    toast((before===s.versions.length?'已有相同试算 ':'已保存试算 ')+version)
    return
   }
   if(op==='restore'&&s.versions[+v]){
    const {slots,fee,pay}=s.versions[+v].c
    s.draft={slots,fee,pay};save()
    if(isTask)return go(url('station'))
    showMode(0);return toast('已载入试算参数')
   }
   if(op==='vendors'){
    rhModal('周末排班方案',`<div class="fo-root">${tip('苏州 · 体检加项 · 模拟报价，尚未采购。每新增一单的结算成本为 60 元。')}${cellTable(['方案','名额','固定排班费'],[['供应商甲','80','1,200 元'],['供应商乙','100','1,900 元']])}<div class="fo-buttons">${btn('试算甲方案','vendor0')}${btn('试算乙方案','vendor1')}</div></div>`)
    $$('#rh-modal [data-fo]').forEach((a,i)=>a.onclick=()=>{
      s.draft={slots:i?100:80,fee:i?1900:1200,pay:62.5};save();$('#rh-modal').close();go(url('station'))
    })
    return
   }
   if(op==='task')return taskDialog(k,s)
   if(op==='accept'&&t&&!t.received){t.received=when();edit(t);get('#fo-review')?.scrollIntoView({block:'nearest'});return}
   if(op==='example'&&t){
     const form=get('#fo-review'),[n,msg]=example(t)
     form.elements.actual.value=n
     form.elements.feedback.value=msg
     return
   }
   if(op==='archive'&&t?.closed){
    ctx.record('复查 · '+t.title,[t.owner,t.due,t.memo,t.c?planText(t.c):'',(t.morning?'已落实周末名额':work[t.k][3])+'　目标 '+t.target+'，复查 '+t.actual+' '+work[t.k][4],achieved(t)?'达到目标':'未达到目标',t.feedback,t.decision].filter(Boolean).join('\n'))
    return
   }
   if(op==='schedule')return go('#/schedule/new?q='+encodeURIComponent('每周一上午 9 点复查仁和家'+rhFamNames[k]))
   if(op==='save'){
    const body=k==='overview'?Object.keys(labels).map(k=>rhFamAnswers[k]).join('\n\n'):rhFamAnswers[k]
    ctx.record('仁和家 · '+names[k],['苏州甲企园区站 · 2026 年 10 月 · 模拟数据',body,k==='station'?'当前试算（独立于上文基准方案）\n'+planText(rhFamCalc(s.draft)):''].filter(Boolean).join('\n\n'))
   }
  }
  root.onsubmit=e=>{
   if(e.target.id!=='fo-review')return
   e.preventDefault()
   const t=now(),v=Object.fromEntries(new FormData(e.target))
   if(!v.feedback.trim())return e.target.elements.feedback.focus()
   if(!t||t.closed||!t.received)return
   Object.assign(t,v,{actual:+v.actual,closed:when()});edit(t)
   toast('已保存复查结果')
  }
 }
 function morningTask(issue){return rhFamScope()?load().tasks.find(t=>t.morning?.issue===issue):null}
 function fromMorning(data){
  if(!rhFamScope()||rhJob()!=='mgr')return
  const old=morningTask(data.issue)
  if(old)return go(url('actions')+'?task='+old.id)
  taskDialog('supply',load(),data)
 }
 return {render,follow,morningTask,fromMorning}
})()

