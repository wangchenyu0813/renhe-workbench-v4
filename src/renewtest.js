// 续期验证工作表 C7:D36。示例数值仅供本地试算，不能作为投产结论。
;(()=>{
 const asOf='2027-11-30'
 const fields=[
  ['start','观察起日','日期'],['end','观察止日','日期'],
  ['due','应收续期保费','万元','S05'],['paid','窗口内实收保费','万元','S06'],
  ['tasks','同类任务数','件'],['work','人工办理用时','小时'],['review','人工复核用时','小时'],['redo','返工用时','小时'],
  ['eligible','应回传的到期任务数','件'],['received','已回传任务数','件'],
  ['customers','在保客户数','人'],['complaints','有效投诉客户数','人']
 ]
 const amounts=[['value','可归因新增经营贡献','S24'],['saving','已兑现现金节约','S25'],['cost','实际增量成本','S26']]
 const checks=[
  ['comparable','两组可比，服务标准一致','需确认两组可比且服务标准一致。'],
  ['sufficient','批次已到期，样本充分','需确认批次到期且样本充分。'],
  ['actuary','精算已核定增量价值','待精算核定增量价值。'],
  ['finance','财务已核对凭证，客户影响已复核','待财务核对凭证并完成客户影响复核。']
 ]
 const init=()=>({
  baseline:{start:'2027-11-01',end:'2027-11-25',due:1200,paid:1116,tasks:1200,work:300,review:42,redo:18,eligible:1200,received:1176,customers:1200,complaints:6},
  trial:{start:'2027-11-01',end:'2027-11-25',due:1000,paid:950,tasks:1000,work:204,review:24,redo:12,eligible:1000,received:990,customers:1000,complaints:4},
  value:3.6,saving:0.4,cost:1.2,comparable:true,sufficient:true,actuary:false,finance:false
 })
 const key='renewal-check.v1'
 const keyTask='renewal-task.v1'
 const fmt=(v,d=2)=>v.toLocaleString('zh-CN',{maximumFractionDigits:d})
 const diff=(v,unit)=>v==null?'—':(v>1e-9?'+':'')+fmt(Math.abs(v)<1e-9?0:v)+' '+unit
 const link=(id,title)=>`<button class="rp-link" data-go="#/workbench/metrics/${id}" title="查看${title}指标卡">${title}${rhI('arrow-up-right',13)}</button>`
 const valid=v=>Number.isFinite(v)&&v>=0
 const count=v=>Number.isSafeInteger(v)&&v>=0
 const ratio=(a,b)=>valid(a)&&valid(b)&&b>0&&a<=b?a/b*100:null
 const compare=(base,trial)=>base==null||trial==null?null:trial-base
 const period=g=>g.start&&g.end&&g.start<=g.end
 const calcGroup=g=>({
  rate:ratio(g.paid,g.due),
  hours:[g.work,g.review,g.redo].every(valid)?g.work+g.review+g.redo:null,
  returned:[g.tasks,g.eligible,g.received].every(count)&&g.eligible<=g.tasks?ratio(g.received,g.eligible):null,
  complaint:[g.customers,g.complaints].every(count)?ratio(g.complaints,g.customers):null
 })
 function calculate(s){
  const a=s.baseline,b=s.trial,base=calcGroup(a),trial=calcGroup(b)
  const same=period(a)&&period(b)&&a.start===b.start&&a.end===b.end
  const ready=same&&a.end<=asOf
  const increment=ready?compare(base.rate,trial.rate):null
  const complaint=ready?compare(base.complaint,trial.complaint):null
  const time=ready&&[a.tasks,b.tasks].every(x=>count(x)&&x>0)&&base.hours!=null&&trial.hours!=null?base.hours/a.tasks*b.tasks-trial.hours:null
  const issue=!same?'请核对两组观察起止日期是否相同、顺序是否正确。'
   :!ready?'观察期尚未结束，仅展示各组进度。'
   :increment==null?'请核对保费数据，应收须大于零，实收不能超过应收。'
   :time==null?'请核对任务件数和办理、复核、返工三项用时。'
   :complaint==null?'请核对有效投诉和在保客户人数。'
   :base.returned==null||trial.returned==null?'请核对回传件数，已回传 ≤ 应回传 ≤ 同类任务数，应回传须大于零。'
   :!Number.isFinite(s.value)||!valid(s.saving)||!valid(s.cost)?'请补全归因金额，现金节约和增量成本须为非负数。':''
  const missing=checks.filter(([k])=>!s[k])
  const message=issue||missing[0]?.[2]||'两组观察条件及归因复核均已确认。'
  const net=issue||missing.length?null:s.value+s.saving-s.cost
  return {base,trial,increment,time,complaint,net,message,issue,ready}
 }
 const value=(v,u)=>v==null?'—':fmt(v)+(u==='%'?'%':' 小时')
 function results(s,r){
  const rows=[
   ['S13','续期实收率','rate','%',diff(r.increment,'个百分点')],
   ['L3.04','人工总工时','hours','小时',r.time==null?'—':(r.time>=0?'节省 ':'增加 ')+fmt(Math.abs(r.time))+' 小时'],
   ['L4.03','结果回传率','returned','%',r.ready?diff(compare(r.base.returned,r.trial.returned),'个百分点'):'—'],
   ['L1.06','客户投诉率','complaint','%',diff(r.complaint,'个百分点')]
  ]
  const basis=r.time!=null?`按试验组 ${fmt(s.trial.tasks)} 件折算，对照组工时为 ${fmt(r.base.hours/s.baseline.tasks*s.trial.tasks)} 小时。`:'两组按同等任务量对比。'
  return `<div class="rp-title"><h2>同期对照</h2><span>${r.ready?s.baseline.start+' 至 '+s.baseline.end:'观察期待核对'}</span></div>
   <table class="rp-comparison"><thead><tr><th>观察指标</th><th>对照组</th><th>试验组</th><th>试验组变化</th></tr></thead><tbody>
   ${rows.map(([id,name,k,u,d])=>`<tr><th>${k==='hours'?name:link(id,name)}</th><td>${value(r.base[k],u)}</td><td>${value(r.trial[k],u)}</td><td>${d}</td></tr>`).join('')}
   </tbody></table>
   <p class="rp-explain">${link('S23','续期实收率增量')}按同批实收率之差计算。13 月和 25 月保费继续率另行观察。</p>
   <p class="rp-explain">${link('L3.04','净节省工时')}包含办理、复核和返工。${basis}</p>
   ${r.complaint>0?'<p class="rp-attn">投诉率上升，请客服复核客户影响后再确认收益。</p>':''}`
 }
 function outcome(r){
  return `<div class="rp-total">${link('L2.04','AI 可归因净贡献')}<b>${r.net==null?'暂不确认':fmt(r.net,4)+' 万元'}</b></div>
   <p class="${r.issue?'rp-attn':''}">${r.message}${!r.issue&&r.net==null?' 当前仅报告观察结果。':''}</p>`
 }
 function entry(path,label,v,unit){
  const date=unit==='日期',whole=['件','人'].includes(unit)
  return `<input data-rp-field="${path}" aria-label="${label}" type="${date?'date':'number'}" ${date?'':`step="${whole?'1':'any'}" ${path==='value'?'':'min="0"'}`} value="${esc(v??'')}">`
 }
 function editor(s){
  return `<details class="rp-edit"><summary>${rhI('sliders-horizontal',16)}核对与调整两组数据${rhI('chevron-down',15)}</summary>
   <p>按原始分组统计所有合格任务，包含未采纳建议的任务。缺数留空，零值填 0。修改后需重新复核。</p>
   <table><thead><tr><th>填报项</th><th>对照组</th><th>试验组</th></tr></thead><tbody>
   ${fields.map(([k,t,u,id])=>`<tr><th>${id?link(id,t):t} ${u==='日期'?'':`<small>${u}</small>`}</th>
    <td>${entry('baseline.'+k,'对照组'+t,s.baseline[k],u)}</td>
    <td>${entry('trial.'+k,'试验组'+t,s.trial[k],u)}</td></tr>`).join('')}
   </tbody></table></details>`
 }
 const sample=()=>[{version:1,decision:'采纳建议',result:'待回传',note:'按预约时段联系客户。'}]
 function taskHTML(){
  const list=rhLoad(keyTask,sample()),last=list.at(-1)
  return `<div class="rp-task-info">
    <div><b>数据批次</b><span>RN-202703-02 · 3 月到期</span></div>
    <div><b>AI 建议 · 续期排序 v1.2</b><span>按时缴费概率 68%，建议优先回访</span></div>
    <div><b>人工复核</b><span>续期专员 · ${last.decision}</span></div>
    <div><b>业务结果</b><span>${last.result}</span></div>
   </div>
   <p>本条记录来自另一批次，独立于上方试算。请结合续期清单与收付流水核对到账情况。</p>
   <form id="rp-record">
    <label>人工决定<select name="decision">${['采纳建议','改判为常规跟进'].map(d=>`<option ${last.decision===d?'selected':''}>${d}</option>`).join('')}</select></label>
    <label>决定依据<input required maxlength="80" name="note" placeholder="请填写决定依据" value="${esc(last.note)}"></label>
    <label>实际结果<select name="result">${['待回传','窗口内已缴费','窗口内未缴费'].map(v=>`<option ${last.result===v?'selected':''}>${v}</option>`).join('')}</select></label>
    <button type="submit" class="rh-btn primary">记录并回传</button>
   </form>
   <div class="rp-log"><div class="rp-title"><h3>变更记录</h3>${link('L4.02','决策可追溯率')}</div>
    ${list.slice().reverse().map(v=>`<p>第 ${v.version} 版 · ${v.at?'本机记录 '+esc(v.at):'原始样例'} · ${esc(v.decision)} · ${esc(v.result)}　${esc(v.note)}</p>`).join('')}</div>`
 }
 window.rhPilotSnapshot=idx=>{
  const s=rhLoad(key,init()),r=calculate(s)
  const v=({S23:r.increment,'L3.04':r.time,'L4.03':r.trial.returned,'L2.04':r.net})[idx]
  const allowed=!r.issue&&s.sufficient&&s.comparable&&Number.isFinite(v)
  return {value:allowed?+v.toFixed(4):null,period:s.trial.start+' 至 '+s.trial.end,batch:'RN-PILOT · '+asOf,detail:allowed?({
   S23:fmt(r.trial.rate)+'% − '+fmt(r.base.rate)+'%',
   'L3.04':fmt(r.base.hours)+' ÷ '+fmt(s.baseline.tasks)+' × '+fmt(s.trial.tasks)+' − '+fmt(r.trial.hours)+' 小时',
   'L4.03':fmt(s.trial.received)+' ÷ '+fmt(s.trial.eligible)+' × 100%（试验组）',
   'L2.04':fmt(s.value)+' + '+fmt(s.saving)+' − '+fmt(s.cost)+' 万元'
  })[idx]:r.message}
 }
 window.rhPilotHTML=()=>{
  const s=rhLoad(key,init()),r=calculate(s)
  return `<section class="rp-pilot" id="rh-pilot">
   <header class="rp-top">
    <button class="rp-back" data-go="#/workbench/renew">${rhI('arrow-left',15)}返回续期管理</button>
    <button class="rp-reset" data-rp-reset>${rhI('rotate-ccw',14)}恢复示例</button>
   </header>
   <h1>续期提醒效果验证</h1>
   <p class="rp-context">对照组按原计划回访，试验组根据 AI 建议调整回访顺序。<span>模拟数据 · 2027 年 11 月 30 日核验</span></p>
   <div class="rp-layout">
    <section class="rp-box"><div id="rp-results">${results(s,r)}</div>${editor(s)}</section>
    <section class="rp-box">
     <div class="rp-title"><h2>贡献复核</h2><span>单位为万元</span></div>
     <div id="rp-net" aria-live="polite">${outcome(r)}</div>
     <div class="rp-money">${amounts.map(([k,t,id],i)=>`<div><span>${['','＋','−'][i]}</span>${link(id,t)}${entry(k,t,s[k],'万元')}</div>`).join('')}</div>
     <p>精算核定新增经营价值，财务只计已兑现的节约。新增保费与节省工时均不可直接计作收益。</p>
     <div class="rp-review">${checks.map(([k,t])=>`<label><input data-rp-field="${k}" type="checkbox" ${s[k]?'checked':''}>${t}</label>`).join('')}</div>
    </section>
   </div>
   <details class="rp-box rp-task"><summary>${rhI('history',16)}任务回溯 <small>RN-2703-0081</small>${rhI('chevron-down',16)}</summary>
    <div id="rp-task">${taskHTML()}</div></details>
  </section>`
 }
 document.addEventListener('input',e=>{
  const el=e.target.closest('#rh-pilot [data-rp-field]')
  if(!el)return
  const s=rhLoad(key,init()),[group,k]=el.dataset.rpField.split('.')
  if(el.type==='checkbox')s[group]=el.checked
  else{
   const v=el.type==='date'?el.value:el.value===''?null:el.valueAsNumber
   if(k)s[group][k]=v
   else s[group]=v
   if(['start','end','tasks'].includes(k)){s.sufficient=false;s.comparable=false}
   s.actuary=false;s.finance=false
   for(const [name] of checks)document.querySelector(`#rh-pilot [data-rp-field="${name}"]`).checked=s[name]
  }
  rhSave(key,s)
  const r=calculate(s)
  document.getElementById('rp-results').innerHTML=results(s,r)
  document.getElementById('rp-net').innerHTML=outcome(r)
 })
 document.addEventListener('click',e=>{
  if(!e.target.closest('#rh-pilot [data-rp-reset]'))return
  rhSave(key,init())
  document.getElementById('rh-pilot').outerHTML=window.rhPilotHTML()
  toast('已恢复试算示例，保留独立任务记录')
 })
 document.addEventListener('submit',e=>{
  if(e.target.id!=='rp-record')return
  e.preventDefault()
  const data=Object.fromEntries(new FormData(e.target)),list=rhLoad(keyTask,sample())
  if(!data.note.trim())return toast('请填写决定依据')
  if(Object.keys(data).every(k=>data[k]===list.at(-1)[k]))return toast('记录内容未变化')
  list.push({...data,version:list.length+1,at:new Date().toLocaleString('zh-CN',{hour12:false})})
  rhSave(keyTask,list)
  document.getElementById('rp-task').innerHTML=taskHTML()
  toast(data.result==='待回传'?'已记录人工决定，等待结果回传':'已模拟回传并保存版本')
 })
})()
