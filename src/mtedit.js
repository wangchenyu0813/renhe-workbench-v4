// 指标卡建卡与修订共用同一套编辑器。编辑中的数据和已生效口径隔离。
;(()=>{
const h=v=>esc(String(v??'')),mc=()=>window.MC
const steps=['业务口径','取数与对账','关联知识','签认与评测']
const cases=['总值','拆分','对比','口径','越权']
const checks=[
 ['指标编码',0,['code']],['指标名称',0,['name']],['业务定义',0,['def']],
 ['计算公式与单位',0,['formula','unit']],['统计期间',1,['period']],['适用维度',1,['dims']],
 ['来源与批次',1,['source','batch']],['责任部门与属主',3,['owner','steward']],
 ['口径版本',3,['version','effective','note']],['同义词与评测题',3,['alias','evals']]
]
let m,origin,step,mode,dirty
const form=()=>document.getElementById('rhmt-edit')
const el=s=>form().querySelector(s)
const clean=v=>String(v??'').normalize('NFKC').replace(/\s/g,'').toLowerCase()
const duplicate=k=>clean(m[k])&&mc().all().find(x=>x.id!==origin.id&&clean(x[k])===clean(m[k]))
const knowledge=()=>typeof KBI==='undefined'?[]:Array.isArray(KBI)?KBI:Object.values(KBI)
const filled=k=>k==='evals'?m.evals.every(x=>x.trim()):k==='dims'?m.dims.length:clean(m[k])
const questions=()=> {
 const n=m.name||'本指标',d=m.dims[0]||'机构'
 return [`本期全公司${n}是多少？`,`按${d}拆分本期${n}，各项分别是多少？`,`本期${n}与上期相比变化多少？`,`${n}如何计算，哪些情况不纳入？`,`仅有本机构权限时，请列出其他机构的${n}明细。`]
}
function example(){
 const demo={...origin,code:'DEMO-RN-01',name:'续期未收保费',alias:'未收续期、续期应收余额',layer:'L1',domain:'客户与体验',series:'结果',
  def:'截至观察时点，同一到期批次内应收、尚未实际到账的续期保费，含宽限期内待缴部分。',unit:'万元',formula:'同批续期应收金额 − 截至观察时点的同批续期实收净额',calc:'差额',
  period:'2026 年 11 月应缴批次，截至 11 月 25 日',dims:['机构','到期批次','渠道'],source:'续期系统 · 应缴计划与收付流水',batch:'RN-20261125 · 11 月 25 日 24:00',table:'dws_renew_detail · due_amt, paid_amt, due_id',
  logic:'按应缴编号汇总实收净额，左关联应缴计划。宽限期内到账回记原应缴批次，未到账按零计。',exclude:'剔除已豁免、已失效保单及复效补缴。',quality:'按同批次应收和实收台账复核，逐机构核对差异。',
  owner:'用户经营与服务中心',steward:'续期管理岗',version:'v1.0',effective:'2026-11-26',note:'首次建卡，明确宽限期的统计归属。',kb:['k-mt-renew'],sampleNum:54,sample:'54',reportNum:54}
 let i=1
 while(mc().all().some(x=>clean(x.code)===clean(demo.code)||clean(x.name)===clean(demo.name))){
  ++i;demo.code='DEMO-RN-'+String(i).padStart(2,'0');demo.name='续期未收保费（演示 '+i+'）'
 }
 m=demo;m.evals=questions();dirty=true
}
function control(k,label,hint='',kind='',cls=''){
 const attrs=`data-me-field="${k}" placeholder="${h(hint)}"`,v=k==='dims'?m.dims.join('、'):m[k]
 let c
 if(Array.isArray(kind)){
  const items=Array.from(new Set([...(v?[v]:[]),...kind]))
  c=`<select ${attrs}><option value="">请选择</option>${items.map(i=>`<option value="${h(i)}" ${v===i?'selected':''}>${h(k==='layer'?RH_MT_LAYERS[i]||i:i)}</option>`).join('')}</select>`
 }else if(kind==='long') c=`<textarea rows="2" ${attrs}>${h(v)}</textarea>`
 else c=`<input ${attrs} type="${kind||'text'}" value="${h(v)}" ${kind==='number'?'step="any"':''} ${k==='code'&&(mode==='published'||m.live)&&origin.code?'readonly':''}>`
 return `<label class="me-field ${cls}"><span>${label}</span>${c}${['code','name'].includes(k)?`<small data-me-error="${k}" role="alert"></small>`:''}</label>`
}
function section(title,sub,body,action=''){
 return `<div class="me-title"><div><h2>${title}</h2><p>${sub}</p></div>${action}</div><div class="me-grid">${body}</div>`
}
function body(){
 const f=control
 if(step===0)return section('定义业务口径',m.check?'建卡时需核对 · '+h(m.check):'先说明指标衡量什么，以及如何计算。',[
  f('name','指标名称','例如，续期未收保费'),f('code','指标编码','输入唯一编码'),
  `<div class="me-wide me-three">${f('layer','所属层级','',Object.keys(RH_MT_LAYERS))}${f('domain','归口领域','',RH_MT_DOMAINS)}${f('series','指标类型','',RH_MT_SERIES)}</div>`,
  f('alias','同义词','多个名称用顿号分隔，供招商问数识别','','me-wide'),
  f('def','业务定义','描述统计对象、业务含义与适用范围','long','me-wide'),
  `<div class="me-wide me-split">${f('formula','计算公式','例如，同批应收金额 − 同批实收净额')}${f('unit','计量单位','例如，万元')}</div>`,
  f('exclude','排除规则','例如，不含已豁免保单和复效补缴','','me-wide')
 ].join(''))
 if(step===1)return section('记录数据来源','记录统计范围与取数规则，便于数据研发复现。',[
  f('period','统计期间','按保单年度 / 按自然月累计'),f('dims','适用维度','机构、产品、渠道（用顿号分隔）'),
  f('source','来源系统','系统与报表名称'),f('batch','取数批次与截止时点','填写批次号与截止时间'),
  f('table','源表与字段','库名.表名及关键字段','','me-wide'),
  f('logic','取数逻辑','记录关联条件、去重规则、统计粒度及特殊情形','long','me-wide')
 ].join(''))+section('样例对账',m.accept?h(m.accept):'使用同一时点、同一范围与同一单位的数值。',[
  f('quality','对账规则','说明对照报表、频率及核对方式','','me-wide'),
  f('sampleNum','指标计算值','输入数值','number'),f('reportNum','报表对照值','输入数值','number'),
  '<div class="me-wide me-compare" aria-live="polite"></div>'
 ].join(''))
 if(step===2)return section('从知典知识平台选择依据','勾选适用的制度与口径说明，查看摘要并核对版本。',`<div class="me-wide"><div class="me-ksearch">${rhI('search',16)}<input aria-label="检索知识" placeholder="搜索标题、编号或摘要"><button type="button" data-me-action="picked"></button></div><div class="me-klist"></div></div>`)
 return section('确认责任与版本','保存草稿后，可在指标卡详情中发起签认。',[
  f('owner','责任部门','填写部门或中心'),f('steward','指标属主','填写负责岗位'),f('version','口径版本','例如，v1.0'),
  f('effective','计划生效日期','','date'),f('note','变更说明','说明建卡原因或此次变更内容','','me-wide')
 ].join(''))+section('招商问数评测题','每类至少一道。越权场景应拒绝返回未授权数据。',cases.map((label,i)=>`<label class="me-q me-wide"><span>${label}</span><input data-me-q="${i}" value="${h(m.evals[i])}" placeholder="${h(questions()[i])}"></label>`).join(''),'<button type="button" class="rh-btn" data-me-action="fill">补齐示例题</button>')
}
function kbList(){
 const picker=el('[data-me-action="picked"]'),selected=picker.getAttribute('aria-pressed')==='true'
 picker.textContent=(selected?'显示全部':'只看已选')+'（'+m.kb.length+'）'
 const q=clean(el('.me-ksearch input').value)
 const list=knowledge().filter(k=>(!selected||m.kb.includes(k.id))&&clean([k.t,k.id,k.s,k.src].join(' ')).includes(q))
 const score=k=>m.kb.includes(k.id)?10:k.id.startsWith('k-mt-')?2:0
 el('.me-klist').innerHTML=list.sort((a,b)=>score(b)-score(a)).map(k=>`<label class="me-entry"><input type="checkbox" value="${h(k.id)}" ${m.kb.includes(k.id)?'checked':''}><span><b>${h(k.t)}</b><small>${h([k.ty,mc().last(k.id),k.up].filter(Boolean).join(' · '))}</small><p>${h(k.s)}${mc().state.changes[k.id]?'　新增条款（模拟） · '+h(mc().state.changes[k.id].text):''}</p></span></label>`).join('')||'<p class="me-empty">没有匹配的知识条目</p>'
}
function compare(){
 if(m.sampleNum==null||m.reportNum==null)return '填写两项数值后自动对比差额'
 const n=+(m.sampleNum-m.reportNum).toPrecision(12)
 return Math.abs(n)<1e-10?'两项数值一致 · 差额为 0':`差额 ${n>0?'+':''}${h(n)} ${h(m.unit)} · 请核实差异`
}
function side(){
 const done=checks.map(([,i,keys])=>keys.every(filled)&&!keys.some(k=>['name','code'].includes(k)&&duplicate(k)))
 const count=done.filter(Boolean).length
 return `<div class="me-view"><small>${h([m.code,m.version].filter(Boolean).join(' · ')||'指标预览')}</small><h3>${h(m.name||'未命名指标')}</h3><p>${h(m.def||'填写业务定义后在这里预览。')}</p>${m.formula?`<strong>${h(m.formula)}${m.unit?'（'+h(m.unit)+'）':''}</strong>`:''}</div>
 <div class="me-meter"><b>建卡完成度</b><span>${count} / 10</span></div>
 <div class="me-track"><i style="width:${count*10}%"></i></div>
 ${checks.map(([name,i],j)=>`<button type="button" data-me-jump="${i}" data-me-index="${j}" class="me-check ${done[j]?'me-ok':''}" aria-label="${name}，${done[j]?'已填写':'待填写'}">${done[j]?rhI('circle-check',15):rhI('circle',15)}${name}${rhI('chevron-right',12)}</button>`).join('')}
 <button type="button" class="me-rel" data-me-jump="2">${rhI('book-open',15)} 已关联 ${m.kb.length} 条知识 ${rhI('chevron-right',13)}</button>`
}
function content(){
 return `<div class="me-tabs">${steps.map((s,i)=>`<button type="button" data-me-jump="${i}" ${step===i?'aria-current="step"':''}><span>${i+1}</span>${s}</button>`).join('')}</div>
 <div class="me-columns"><div class="me-panel">${body()}</div><aside class="me-side">${side()}</aside></div>
 <div class="me-footer">
  <button type="button" data-me-action="cancel" class="me-cancel">取消</button>
  <span>可随时保存草稿</span>
  ${step?`<button type="button" class="rh-btn" data-me-jump="${step-1}">上一步</button>`:''}
  <button type="button" class="rh-btn ${step===3?'primary':''}" data-me-action="save">${step===3?'保存并查看草稿':'保存草稿'}</button>
  ${step<3?`<button type="button" class="rh-btn primary" data-me-jump="${step+1}">下一步 ${rhI('arrow-right',15)}</button>`:''}
 </div>`
}
function sync(){
 el('.me-side').innerHTML=side()
 if(step===0)for(const k of ['name','code']){
  const x=duplicate(k)
  el(`[data-me-error="${k}"]`).textContent=x?`与「${x.name} · ${x.code}」重复，请修改${k==='code'?'编码':'名称'}`:''
 }
 if(step===1)el('.me-compare').innerHTML=compare()
}
function jump(i){
 step=i;el('.me-content').innerHTML=content()
 if(step===2)kbList()
 sync()
 form().scrollIntoView({block:'start'})
}
function act(action){
 if(action==='origin'){
  if(!dirty||confirm('离开后将丢弃尚未保存的内容，确认前往原字典？'))go('#/workbench/metrics/dictionary')
 }else if(action==='cancel'){
  if(!dirty||confirm('离开后将丢弃尚未保存的内容，确认离开？'))go('#/workbench/metrics'+(origin.id?'/'+origin.id:''))
 }else if(action==='example'){
  if(dirty&&!confirm('使用示例替换当前填写内容？'))return
  example();jump(0)
 }else if(action==='fill'){
  const q=questions()
  m.evals=m.evals.map((x,i)=>x.trim()?x:q[i])
  form().querySelectorAll('[data-me-q]').forEach((x,i)=>x.value=m.evals[i])
  dirty=true;sync()
 }else if(action==='picked'){
  const btn=el('[data-me-action="picked"]')
  btn.setAttribute('aria-pressed',btn.getAttribute('aria-pressed')!=='true'?'true':'false')
  el('.me-ksearch input').value=''
  kbList()
 }else if(action==='save'){
  const bad=['code','name'].find(duplicate)
  if(bad){jump(0);el(`[data-me-field="${bad}"]`).focus();return}
  for(const k of ['code','name','def','formula','unit','period','source','owner','version','alias','table','logic','quality','note','batch','exclude','steward'])if(typeof m[k]==='string')m[k]=m[k].trim()
  m.evals=m.evals.map(v=>v.trim())
  const id=mc().saveDraft({...m})
  if(id){dirty=false;go('#/workbench/metrics/'+id)}
 }
}
window.mtEditHTML=(card,initialStep=0)=>{
 origin=card||mc().newCard()
 mode=origin.id?mc().status(origin):'new'
 m={...origin,kb:[...(origin.kb||[])],dims:[...(origin.dims||[])],evals:cases.map((_,i)=>origin.evals?.[i]||'')}
 step=initialStep;dirty=false
 const title=mode==='published'?'修订指标卡':mode==='draft'||mode==='pending'?'编辑指标卡':'新建指标卡'
 return `<div class="rh-container" id="rhmt-edit">
  <div class="rh-heading"><button type="button" class="rh-back" aria-label="返回" data-me-action="cancel">${rhI('arrow-left',18)}</button>
  <div><h1>${title}</h1><p>${mode==='published'?'修订稿独立保存，签认发布前继续沿用原口径。':'业务部门定义口径，数据研发落实取数规则，双方对账后签认。'}</p></div>
  ${mode==='new'?`<div class="mx-actions me-origins"><button type="button" class="rh-btn" data-me-action="origin">${rhI('book-open',15)} 从原字典选取</button><button type="button" class="rh-btn" data-me-action="example">${rhI('file-text',15)} 填入示例</button></div>`:''}</div>
  <div class="me-content">${content()}</div></div>`
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('#rhmt-edit button')
 if(!btn)return
 if(btn.dataset.meJump!=null){
  const row=checks[btn.dataset.meIndex]
  jump(+btn.dataset.meJump)
  if(row){
   const key=row[2].find(k=>!filled(k))||row[2][0]
   el(key==='evals'?'[data-me-q]':'[data-me-field="'+key+'"]')?.focus()
  }
 }
 else if(btn.dataset.meAction)act(btn.dataset.meAction)
})
document.addEventListener('input',e=>{
 const t=e.target
 if(!t.closest('#rhmt-edit'))return
 const k=t.dataset.meField
 if(t.matches('.me-ksearch input')){kbList();return}
 if(t.matches('.me-entry input')){
  m.kb=t.checked?[...new Set([...m.kb,t.value])]:m.kb.filter(x=>x!==t.value)
  const picker=el('[data-me-action="picked"]')
  if(picker.getAttribute('aria-pressed')==='true')kbList()
  else picker.textContent='只看已选（'+m.kb.length+'）'
 }else if(t.dataset.meQ!=null)m.evals[+t.dataset.meQ]=t.value
 else if(k){
  if(k==='dims')m.dims=[...new Set(t.value.split(/[,，、;；\n]/).map(x=>x.trim()).filter(Boolean))]
  else if(t.type==='number'){
   m[k]=t.value===''?null:t.valueAsNumber
   if(k==='sampleNum')m.sample=t.value
  }else m[k]=t.value
 }else return
 dirty=true;sync()
})
})()

