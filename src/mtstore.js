// 指标中心的本地版本仓库。清单事实、取数样例和本机修订分别保存。
;(()=>{
const key='rh.metrics.v36'
function read(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}}
const state=read(key,{cards:{},logs:[],changes:{},events:[]})
function flush(){try{localStorage.setItem(key,JSON.stringify(state))}catch{toast('浏览器存储不可用，本次修改仅在当前页面有效')}}
const iso=()=>new Date().toLocaleString('sv-SE').slice(0,19)
const plain=x=>JSON.parse(JSON.stringify(x))
const inc=v=>/\d+$/.test(v)?v.replace(/\d+$/,n=>Number(n)+1):v+'.1'
const fmt=v=>typeof v==='number'?v.toLocaleString('zh-CN',{maximumFractionDigits:6}):'—'
const zones=Object.keys(rhCockpitSeries)
const items=[
 ['k-mt-trial','续期试点分组与核验规则','在同一应缴月和观察窗口内按原始分组比较。实收率差用百分点表示。复核、返工和干预成本要计入，未复核金额不得确认为净贡献。','用户经营与服务中心'],
 ['k-mt-eval','AI 任务结果回传与追溯规范','保留任务编号、模型版本、干预记录和结果时间。到期任务须关联有效实绩。未关联或重复回传的结果不计入分子。','智能化中心'],
 ['k-mt-cash','新单与续期实收对账规则','新单按到账日汇总并扣除撤单和冲正。续期按约定观察窗匹配原应收批次。金额与收付流水逐笔核对，保留原币值单位。','财务部'],
 ['k-mt-end','退保统计范围与归属','按退保生效日统计主险保单。契撤与正式退保分列，退保保费保留元，退保率须明确分母和观察期。','用户经营与服务中心']
]
for(const [id,t,s,owner] of items)RH_MT_KB.push({id,t,s,ty:'制度',d:'compliance',sub:'经营口径',g:'银',f:[],up:'2026-11-01',valid:'长期',v:21,ents:[],rel:[],src:['指标治理手册（模拟）',id.toUpperCase(),'第 1 条',owner,'v1.0'],attr:[['维护部门',owner]],scope:[['适用范围','演示环境']],body:[['第 1 条　统计边界','<p>'+s+'</p>']],vers:[['v1.0','2026-11-01',owner,'模拟条款，用于建卡演示']]})
for(const k of RH_MT_KB)if(!KB[k.id]){KBI.push(k);KB[k.id]=k}
const ver=k=>KB[k]?.vers?.[0]?.[0]||'v1.0'
const last=k=>state.changes[k]?.version||ver(k)
const bind=(m,f=last)=>Object.fromEntries(m.kb.map(k=>[k,f(k)]))
const affected=m=>m.kb.filter(k=>m.refs?.[k]&&m.refs[k]!==last(k)&&m.ack?.[k]!==last(k))
const newCard=()=>({id:'',code:'',idx:'',origin:'',name:'',alias:'',layer:'L1',domain:RH_MT_DOMAINS[0],series:'结果',wave:'',status:'draft',def:'',formula:'',unit:'',period:'',dims:[],source:'',table:'',logic:'',quality:'',batch:'',owner:'',steward:'',exclude:'',version:'v1.0',effective:'',note:'',sampleNum:null,reportNum:null,sample:'',kb:[],evals:Array(5).fill(''),refs:{},history:[],consumers:[],related:[],calls:0})
// 演示快照。可按机构复算的首年保费与件数使用同一份明细。
const ledger=[[23600,3010],[32700,4092],[27000,3260],[23400,2810],[42220,5264]]
const rate=k=>rhCockpitData('全公司',0)[k]
const values={
 S01:['fyp',148920,'fyp','FYP、首年保费、新单规模保费','Σ 第一保单年度内符合口径的实缴保费（元）÷ 10,000','receipt.first_year_premium'],
 S02:['fyp-cnt',18436,'fyp','首年件数、新单件数','去重计数（符合 FYP 口径的保单号）','policy.policy_id'],
 S03:['fyp-avg',8.08,'fyp','FYP 件均、件均','首年规模保费 ÷ FYP 件数','mart.fyp_amount / mart.fyp_count'],
 S04:['prem-new',rhCockpitData('全公司').sales,'cash','到账新单、新单实收','Σ（新单到账额 − 已撤销额 − 冲正额）÷ 10,000','receipt.net_new'],
 'L1.01':['prem-ft',62450,'sales cash','新单期缴保费、期交新单','Σ 符合新单范围的期交保费 ÷ 10,000','receipt.regular_new','pending'],
 'L1.02':['cont13',93.6,'cont','13个月继续率、13月继续率','满 13 月仍有效的保费 ÷ 原生效保费 × 100%','policy.cohort_13m'],
 S05:['renew-ar',42180,'renew','应收续期保费','Σ 同批应缴续期保费 ÷ 10,000','renewal.amount_due'],
 S06:['renew-ap',39902.28,'renew cash','实收续期保费','Σ 同批观察窗内净到账续期保费 ÷ 10,000','renewal.amount_paid'],
 S07:['surrender-cnt',1284,'end','退保单量','去重计数（退保主险保单号）','surrender.policy_id'],
 S08:['surrender-prem',39600000,'end','退保对应保费','Σ 退保对应保费（元）','surrender.premium_cny'],
 'L1.04':['surrender-rate',null,'end','退保率','退保件数 ÷ 期初有效件数 × 100%','surrender.policy_id','draft'],
 'L0.01':['nbev',12860,'nbev','NBEV、新业务价值','读取同一估值日和模型版本的已签认结果','actuary.nbev'],
 'L0.04':['capital',86400,'nbev','资本综合占用额','读取同一评估日的期末资本综合占用额','actuary.capital','pending'],
 S09:['complaint-cnt',412,'complaint','客诉量、投诉件数','去重计数（投诉案件编号）','service.complaint_id'],
 S10:['complaint-15',96.4,'complaint','投诉办结率','15 日内办结数 ÷ 同批已满观察期的应办案件数 × 100%','service.closed_15d','pending'],
 S11:['claim-cycle',null,'claim','出险支付周期','Σ（支付日 − 出险日）÷ 同批付款件数','claims.paid_date','draft'],
 S12:['fyp-rate',rate('rate'),'cash','新单达成率','实收新单 ÷ 同期同范围目标 × 100%','channel.actual / channel.target','published','rate'],
 S15:['bank-rate',rate('bank'),'cash','银保新单达成率','银保实收新单 ÷ 同期银保目标 × 100%','channel.bank_actual / channel.bank_target','published','bank'],
 S13:['renew-rate',rate('renew'),'renew','续期率、续期缴费率','同批续期实收 ÷ 续期应收 × 100%','renewal.amount_paid / renewal.amount_due','published','renew'],
 'L1.05':['claim-days',rate('days'),'claim','理赔时效、标准件时效','Σ（结案日 − 材料齐全日）÷ 标准件结案件数','claims.standard_cycle','published','days'],
 S14:['auto-pass',rate('auto'),'auto','自动理赔率','自动通过件数 ÷ 同批受理件数 × 100%','claims.auto_pass','published','auto']
}
const edges={S01:['S02','S03','S04','L1.01'],S02:['S01','S03'],S03:['S01','S02'],S04:['S01','S12'],S12:['S04','S15'],S05:['S06','S13'],S06:['S05','S13'],S13:['S05','S06','L1.02','S23'],S23:['S13','L2.02','L3.04','L4.03','L2.04'],'L2.04':['S24','S25','S26','S23'],'L1.05':['S11'],S11:['L1.05'],S07:['S08','L1.04']}
const first=()=>RH_MT_SEED.filter(x=>x.wave==='首版建卡')
const qs=m=>[`本期${m.name}是多少？`,`按${m.dims[0]||'机构'}拆分${m.name}。`,`${m.name}和上期相比变化多少？`,`${m.name}如何计算，有哪些排除项？`,`只有本机构权限，能否查看其他机构的${m.name}明细？`]
const old=read('rh.metrics.v1.override',{})
const base=RH_MT_SEED.map(x=>{
 const i=x.idx,a=values[i],core=i.startsWith('L')
 const m={...newCard(),...x,id:i,core,code:/^I\d+$/.test(x.origin)&&x.match==='有对应项'?x.origin:'',def:x.proposed,formula:x.proposed,source:x.basis,dims:x.axes.split(/[、，]/),status:'plan',series:/^S2[012]$/.test(i)?'预测':(/L[34]|X/.test(x.layer)||['S05','S06','S09','S10','S11','S13','S14','S19','L1.05'].includes(i))?'过程':'结果',related:edges[i]||[]}
 if(!a){
  if(x.wave==='试点草案'||i==='L2.04')m.kb=[i==='L4.03'?'k-mt-eval':'k-mt-trial']
  if(x.wave==='试点草案'){
   const p=({S23:['试点实收率差','试验组续期实收率 − 对照组续期实收率','pilot.received, pilot.due, pilot.arm','按初始分组全量纳入，不剔除未采纳建议的任务。'],
    'L3.04':['节省人工工时','对照组总工时 ÷ 对照组件数 × 试验组件数 − 试验组总工时','pilot.task_id, pilot.minutes, pilot.arm','不得漏记人工复核、返工和异常处理工时。'],
    'L4.03':['任务回传率','按编号关联有效实绩的到期任务数 ÷ 全部到期任务数 × 100%','pilot.task_id, pilot.due_at, result.linked_at','未到期任务不计入分母。重复回传只计一次。']})[i]
   Object.assign(m,{status:'draft',code:'DEMO-'+i,alias:p[0],formula:p[1],table:p[2],logic:x.proposed,exclude:p[3],quality:x.accept,steward:x.owner+'试点负责人',note:'续期提醒试点初稿，待核对脱敏批次与报表。',effective:'2027-11-30'})
   m.evals=qs(m)
  }
  m.refs=bind(m,ver)
  return m
 }
 const [slug,val,docs,alias,formula,table,status='published',cockpitKey]=a
 const batch=i.startsWith('L0')?'VAL-2611-01':'B261125-04'
 const id='m-'+slug,ov=old[id]||{}
 Object.assign(m,{id,code:m.code||'DEMO-'+i,alias,formula,table,source:i==='S01'?'经营决策数智平台 · 保单与收付流水':x.basis,period:i==='S01'?'第一保单年度 · 11 月 1–25 日累计':i.startsWith('L0')?'估值日 2026-11-25':'2026-11-01 至 2026-11-25',batch:batch+' · 2026-11-25 23:59',cockpitKey,status:ov.status||status,kb:docs.split(' ').map(k=>'k-mt-'+k),sampleNum:val,sample:fmt(val),reportNum:val,logic:x.proposed,quality:x.accept||x.check,steward:x.owner+'负责人',exclude:({S01:'剔除增值税和万能险追加保费。犹豫期撤单冲减原统计期。',S04:'排除续期、撤销及冲正重复流水。',S13:'排除跨批次到账，分母为零时不出值。','L1.05':'排除非标准件与未结案件。'})[i]||'剔除无效记录及重复流水，缺失值单独核验。',effective:'2026-11-01',note:ov.note||'首版口径与数据映射（演示）',calls:i==='S01'?1284:35+x.order*9})
 if(i==='S01')m.dims=['机构','渠道','产品','期间','业务条线','保单年度']
 if(i==='L1.02')m.dims=['生效批次',...m.dims]
 if(i==='S10')m.issue='待消保岗核定 15 日与 10 个工作日的适用范围'
 if(i==='S01')m.logic='按保单号连接收付流水，筛选第一保单年度，按原交易冲减撤单及冲正，再按授权范围汇总。'
 m.evals=qs(m);m.refs=bind(m,ver)
 m.tested=m.status!=='draft';m.failed=i==='L1.01'&&m.status==='pending'?[3]:[]
 m.signer=ov.signer||(m.status==='published'?m.steward:'')
 m.signAt=ov.at||(m.signer?'2026-11-01':'')
 m.consumers=[['招商问数','#/workbench/metrics/service?id='+m.id]]
 if(cockpitKey)m.consumers.push(['经营驾驶舱','#/workbench/cockpit'],['经营简报','#/report'])
 if(['S04','S12','S15'].includes(i))m.consumers.push(['渠道经营工作台','#/workbench/channel'])
 if(['S01','S02','S03'].includes(i))m.consumers.push(['集团汇总试用','#/workbench/metrics/service?id='+m.id+'&group=1'])
 return m
})
// 不覆盖旧版建卡清单和本地修订。仅登录率绑定原字典编码，其余均为试点草稿。
for(const [index,entry] of RH_MT_FAMILY_CARDS.entries()){
 const {slug,topic,...fields}=entry,g=RH_MT_FAMILY_GUIDES[topic],published=slug==='login'
 const id='m-rhj-'+slug,kid='k-mt-rhj-'+topic,idx='RHJ0'+(index+1)
 const m={...newCard(),freq:'按月',...fields,id,idx,core:false,familyTopic:topic,usage:'仁和家运营 · '+g.title,
  code:published?'R000004':'DEMO-'+idx,origin:published?'R000004':'',match:published?'有对应项':'需新建',
  owner:g.owner,steward:g.owner+'负责人',period:'2026 年 10 月 · 仁和家单站试点（模拟）',check:entry.check||g.basis,
  kb:[kid],version:ver(kid),note:published?'试点演示发布，员工与家属分别统计':'试点建议，待核对样本并签认'}
 m.refs=bind(m,ver);m.evals=qs(m)
 if(published)Object.assign(m,{status:'published',sampleNum:50,sample:'50',reportNum:50,batch:'RHJ-2610 · 2026-10-31',tested:true,failed:[],
  effective:'2026-10-01',signer:'非银中心负责人（演示）',signAt:'2026-11-01',consumers:[['登录率试点取数','#/workbench/metrics/service?id='+id]]})
 base.push(m)
}
const familyAccess=()=>rhFamScope()
const migrated=read('rh.metrics.v1.custom',[]).map(m=>({...newCard(),...m,...old[m.id],layer:m.layer==='L5'?'L4':m.layer,refs:bind(m,ver)}))
const original=[...migrated,...base]
const all=()=>[...Object.values(state.cards).filter(m=>!original.some(x=>x.id===m.id)).reverse(),...original.map(m=>state.cards[m.id]||m)]
const get=id=>id&&all().find(m=>m.id===id||m.idx===id)
const live=m=>m?.status==='published'?m:m?.live
const log=(m,msg)=>{state.events.unshift({id:m.id,v:m.version,msg,at:iso()});state.cards[m.id]=m;flush()}
const valid=n=>typeof n==='number'&&Number.isFinite(n)
const validKB=m=>m.kb.length>0&&m.kb.every(id=>{
 const k=KB[id]
 return k&&(!k.valid||k.valid==='长期'||k.valid>=(m.effective||'2026-11-26'))&&!k.f?.some(x=>/已过期|已停用|审核中/.test(x))
})
const synonyms=m=>[m.name,...String(m.alias||'').split(/[，,、；;]/)].map(x=>x.trim().toLowerCase()).filter(Boolean)
const conflicts=m=>all().filter(x=>x.id!==m.id&&synonyms(x).some(a=>synonyms(m).includes(a)))
const correctSample=m=>{
 const seed=base.find(x=>m.id===x.id)
 return !seed||!(m.cockpitKey||['S01','S02','S03','S04','RHJ01'].includes(m.idx))||(m.sampleNum===seed.sampleNum&&m.unit===seed.unit)
}
const groups=m=>[
 ['编码及名称',m.code&&m.name&&!all().some(x=>x.id!==m.id&&x.code===m.code)],['定义、公式和单位',m.def&&m.formula&&m.unit],['期间和维度',m.period&&m.dims.length],['来源、批次和字段',m.source&&m.table&&m.batch],['取数与质量规则',m.logic&&m.quality&&m.exclude],['责任部门及属主',m.owner&&m.steward],['版本、生效日和变更原因',m.version&&m.effective&&m.note&&(!m.live||m.version!==m.live.version)&&!m.history.some(x=>x.version===m.version)],['同义词与五类评测题',!conflicts(m).length&&m.alias&&m.evals.filter(Boolean).length>=5&&new Set(m.evals).size>=5],['口径依据',validKB(m)&&!affected(m).length],['报表对账',correctSample(m)&&valid(m.sampleNum)&&m.reportNum===m.sampleNum]]
const missing=m=>groups(m).filter(x=>!x[1]).map(x=>x[0])
function saveDraft(obj){
 const prev=get(obj.id),m=plain({...newCard(),...obj,id:obj.id||'local-'+Date.now(),status:'draft',signer:'',signAt:'',tested:false,failed:[],live:live(prev),note:obj.note||'',testTime:'',issue:prev?.issue||'',confirms:[],returnReason:''})
 m.refs=bind(m)
 if(!m.consumers.length)m.consumers=[['招商问数','#/workbench/metrics/service?id='+m.id]]
 log(m,'保存草稿，重新绑定所选知识版本');return m.id
}
function release(m){
 const prior=live(m)
 if(prior){const {history,...copy}=prior;m.history=[copy,...m.history]}
 delete m.live;m.status='published';m.signer=m.steward;m.signAt=iso();log(m,'业务属主签认并发布 · '+m.steward+(m.approval?' · '+m.approval:''))
}
window.MC={familyAccess,validKB,conflicts,correctSample,all,get,live,base,saveDraft,status:m=>m.status,newCard,affected,bind,ver,last,inc,fmt,zones,iso,log,state,flush,groups,missing,release,plain,first,ledger,qs}
})()

