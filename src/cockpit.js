// The same channel ledger feeds both the role home and the drill-down.
// Service series run backwards from Nov 2026, using the demo reporting cut-off.
const rhCockpitSeries={
 '全公司':[[94.6,94.9,95,95.2,95.4,95.6],[2.8,2.6,2.7,2.5,2.8,2.9],[62,48,46,43,42,38]],
 '苏州分公司':[[93.1,93.8,94.3,94,94.5,94.7],[4.8,4.1,3.6,3.5,3.7,3.3],[51,44,42,39,40,34]],
 '郑州分公司':[[93.8,94.4,94.8,95,95.1,95.2],[4.5,3.9,3.2,3.6,3.1,3.2],[54,41,43,37,35,33]],
 '江苏分公司':[[96.2,96,95.9,96,96.1,95.8],[2.4,2.5,2.7,2.6,2.8,2.5],[71,54,52,51,48,46]],
 '广东分公司':[[96,95.9,95.6,96,96.1,96.3],[2.7,2.8,2.8,2.6,2.7,2.9],[68,53,51,47,46,42]]
}
function rhCockpitData(scope=S.ws,t=0){
 const {branches,cell,sum}=window.rhChannelLedger
 const branch=branches.find(b=>b[0]+'分公司'===scope)
 const rows=(branch?[branch]:branches).map(b=>[0,1,2,3].map(c=>cell(b,c,t,0,0)))
 const values=sum(rows.flat()), bank=sum(rows.map(r=>r[0]))
 const [renew,days,auto]=(rhCockpitSeries[scope]||rhCockpitSeries['全公司']).map(s=>s[t])
 return {...values,rate:+values.rate.toFixed(1),expense:+values.expense.toFixed(1),bank:+bank.rate.toFixed(1),bankGap:bank.gap,renew,days,auto}
}
const rhCockpit=(()=>{
 const definitions={
  rate:['新单保费达成率','%',100,'实收新单保费 ÷ 同期新单保费目标。四类渠道汇总，含保障类与储蓄类产品。','核心业务系统、渠道台账'],
  renew:['续期率','%',95,'实收续期保费 ÷ 应收续期保费。低于 95% 时需关注客户触达和续期服务。','续期系统'],
  days:['理赔时效','天',3,'标准件从材料齐全至结案的平均自然日数，目标为 3 天以内。','理赔系统'],
  auto:['理赔自动通过率','%',60,'自动通过案件数 ÷ 受理案件数。60% 为演示观察线，复核要求遵循业务规则。','理赔系统、审批记录'],
  bank:['银保达成率','%',100,'银保渠道实收新单保费 ÷ 银保同期新单保费目标。保险产品和期间与渠道经营工作台一致。','核心业务系统、渠道台账']
 }
 const byJob=new Map()
 const groups=Object.keys(rhCockpitSeries)
 const state=()=>{
  const job=rhJob()
  if(!byJob.has(job))byJob.set(job,{metric:job==='channel'?'bank':'rate',months:6})
  return byJob.get(job)
 }
 const metrics=()=>rhJob()==='channel'?['bank','rate','renew','days']:['rate','renew','days','auto']
 const fmt=v=>v.toLocaleString('zh-CN',{maximumFractionDigits:1})
 const unit=k=>definitions[k][1]
 const bad=(k,v)=>k==='days'?v>definitions[k][2]:v<definitions[k][2]
 const label=(k,v)=>fmt(v)+unit(k)
 const drift=(k,now,base)=>{
  const diff=+(now-base).toFixed(1)
  return diff?(diff>0?'+':'−')+fmt(Math.abs(diff))+(k==='days'?' 天':' 个百分点'):'持平'
 }
 const historyFor=(k,n)=>Array.from({length:n},(_,i)=>rhCockpitData(S.ws,n-i-1)[k])
 const targetName=k=>k==='auto'?'观察线':'目标'
 function line(vs,small=false){
  const ref=definitions[state().metric][2]
  const mn=Math.min(...vs,...(small?[]:[ref])),mx=Math.max(...vs,...(small?[]:[ref]))
  const spread=mx-mn||1
  const points=vs.map((v,i)=>[i/(vs.length-1)*100,80-(v-mn)/spread*60])
  const path=points.map(([x,y])=>x+','+y).join(' ')
  const y0=80-(ref-mn)/spread*60
  const svg='<svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">'+(small?'':`<defs><linearGradient id="rhcpt-fill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#c92d42" stop-opacity=".17"/><stop offset="1" stop-color="#c92d42" stop-opacity=".01"/></linearGradient></defs>
    <polygon points="0,100 ${path} 100,100" fill="url(#rhcpt-fill)"/>
    <path d="M0 ${y0} H100" stroke="#bc9253" stroke-width="1.6" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/>`)+`<polyline points="${path}" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" stroke-width="${small?1.6:2.4}"/></svg>`
  if(small)return svg
  const k=state().metric
  return svg+points.map(([x,y],i)=>`<span class="rhcpt-point" style="left:${x}%;top:${y}%"><b class="${(y>y0&&y-y0<17)||(y>70&&y>y0+18)||(y>=55&&y<y0-17)?'rhcpt-below':''}">${label(k,vs[i])}</b></span><span class="rhcpt-month" style="left:${x}%">${12-vs.length+i}月</span>`).join('')
 }
 function tiles(){
  return metrics().map(k=>{
   const vs=historyFor(k,6),a=vs.at(-1),b=vs.at(-2)
   const positive=k==='days'?a<b:a>b
   return `<button class="rhcpt-tile" data-cpt-metric="${k}" aria-pressed="${state().metric===k}">
   <span>${definitions[k][0]}</span><strong>${fmt(a)}<small>${unit(k)}</small></strong>
   <i>${line(vs,true)}</i>
   <span class="rhcpt-delta">环比 <em class="${positive?'rhcpt-good':'rhcpt-warn'}">${drift(k,a,b)}</em></span></button>`
  }).join('')
 }
 function comparison(k){
  const selected=S.ws
  const rows=groups.map(g=>[g,rhCockpitData(g)[k]]).sort((a,b)=>k==='days'?b[1]-a[1]:a[1]-b[1])
  const mx=Math.max(...rows.map(r=>r[1]),definitions[k][2])*1.07
  return `<section class="rhcpt-box"><div class="rhcpt-flex"><h2>机构对比</h2><span>点击切换数据范围</span></div>
   <div class="rhcpt-ranking">${rows.map(([g,v])=>`<button aria-pressed="${selected===g}" data-cpt-group="${g}">
    <span>${g.replace('分公司','')}</span><i><u style="width:${v/mx*100}%;background:${bad(k,v)?'#c65461':'#329987'}"></u><s style="left:${definitions[k][2]/mx*100}%"></s></i><b>${label(k,v)}</b>${rhI(selected===g?'check':'chevron-right',15)}
   </button>`).join('')}</div></section>`
 }
 function explain(k){
  const d=rhCockpitData(),all=S.ws==='全公司',sz=S.ws==='苏州分公司',zz=S.ws==='郑州分公司'
  const deficit=(gap)=>gap>0?'距目标还差 '+fmt(gap)+' 万元':gap<0?'超出目标 '+fmt(-gap)+' 万元':'与目标持平'
  const channel='#/workbench/channel/diagnose?c=0&t=0&p=0&f=0'
  const gap=deficit(d.gap),bankGap=deficit(d.bankGap)
  const renew=all?'苏州和郑州均低于 94%，优先核对座席排班与银保趸交到期清单。':sz?'续期座席被抽调支援理赔，优先核对待回访清单及人力缺口。':zz?'银保趸交保单集中到期，建议按网点核对到期客户的服务记录。':'续期表现稳定，建议复盘近期的客户触达和回访安排。'
  const claims=all?'苏州、郑州和昆明合计占超时案件的 64%，建议优先核对影像补录与二次补件。':sz?'影像补录平均耗时 1.6 天，客诉环比增加 32%。建议优先处理积压的补件。':zz?'影像补录平均耗时 1.4 天。建议复核待补件清单，检查影像质量。':'平均时效在目标范围内，建议抽查转人工环节，持续监测补件次数。'
  const info={
   rate:[all?'苏州、郑州合计缺口 1.1 亿元':S.ws+'新单保费'+gap,`新单保费 ${fmt(d.sales)} 万元，${gap}。银保达成 ${d.bank}%，${bankGap}。建议按网点复核产能。`,'追查银保差异',channel],
   bank:[`银保渠道达成 ${d.bank}%，${bankGap}`,`四类渠道合计达成 ${d.rate}%，费用率 ${d.expense}%。建议对比各渠道的费用与新业务价值，再核对低产能网点。`,'分析渠道差异',channel],
   renew:[`续期率 ${d.renew}%，${bad('renew',d.renew)?'低于':'达到'} 95% 目标`,renew,'进入续期管理','#/workbench/renew'],
   days:[all?'公司平均达标，苏州和郑州超过 4 天':`标准件平均 ${d.days} 天，${bad('days',d.days)?'超出':'符合'}时效目标`,claims,'核对预审流程','#/flows/run/F1'],
   auto:[`自动通过率环比 ${drift('auto',d.auto,rhCockpitData(S.ws,1).auto)}`,claims,'查看理赔作业清单','#/workbench/claims']
  }[k]
  return `<section class="rhcpt-focus"><div><div class="rhcpt-title">${rhI('sparkles',17)}经营解读</div><h2>${info[0]}</h2><p>${info[1]}</p></div><div class="rhcpt-ctas"><button class="rh-btn primary" data-go="${info[3]}">${info[2]} ${rhI('arrow-right',15)}</button><button class="rh-btn" data-cpt-save>${rhI('bookmark-plus',15)}保存解读</button></div></section>`
 }
 function content(){
  const {metric:k,months:n}=state(),[title,,goal]=definitions[k]
  return `<div class="rhcpt-metrics">${tiles()}</div><div class="rhcpt-panels">
  <section class="rhcpt-box"><div class="rhcpt-flex"><h2>${title}趋势</h2>
  <div class="rhcpt-toggle">${[3,6].map(m=>`<button aria-pressed="${n===m}" data-cpt-months="${m}">近 ${m} 月</button>`).join('')}</div></div>
  <div class="rhcpt-legend"><span>${S.ws}</span><span>${targetName(k)} ${k==='days'?'≤':''}${label(k,goal)}</span><button data-cpt-help>${rhI('circle-help',14)} 指标口径</button></div>
  <div class="rhcpt-plot">${line(historyFor(k,n))}</div></section>${comparison(k)}</div>
  ${explain(k)}
  <div class="rhcpt-end"><span>${rhI('database',14)} 2026 年 · 各月 1–25 日同期对比 · 模拟数据</span><button data-go="#/workbench/insight">经营分析清单 ${rhI('chevron-right',14)}</button></div>`
 }
 document.addEventListener('click',e=>{
  const target=e.target.closest('#rhcpt-content button')
  if(!target)return
  const d=target.dataset,view=state()
  if(d.cptGroup){
   // Reuse the institution picker, including rhScopeText() and route().
   if(S.ws!==d.cptGroup)$$('#wsMenu [data-ws]').find(el=>el.dataset.ws===d.cptGroup)?.click()
   return
  }
  if(d.cptMetric||d.cptMonths){
   if(d.cptMetric){
    if(!metrics().includes(d.cptMetric))return
    view.metric=d.cptMetric
    history.replaceState(null,'',rhHref('cockpit')+'?metric='+view.metric)
   }else if(['3','6'].includes(d.cptMonths))view.months=Number(d.cptMonths)
   else return
   $('#rhcpt-content').innerHTML=content()
   const selector=d.cptMetric?'[data-cpt-metric][aria-pressed=true]':'[data-cpt-months][aria-pressed=true]'
   $('#rhcpt-content '+selector)?.focus({preventScroll:true})
   return
  }
  const [name,,,body,source]=definitions[view.metric]
  if('cptHelp' in d){
   if(typeof window.rhCockpitMetricModal==='function'){window.rhCockpitMetricModal(view.metric,name,body,source);return}
   rhModal(name+'口径',`<p class="rh-caption">${S.ws} · 2026 年 11 月 1–25 日 · 模拟数据</p><p>${body}</p><p class="rh-caption">来源　${source}</p>${['rate','bank'].includes(view.metric)?'<p>本页仅看当月新单。经营简报中的序时差额按年内累计保费核算，两者统计范围不同。</p>':''}`,`<button class="rh-btn primary" data-rh="dismiss">知道了</button>`)
  }
  if('cptSave' in d){
   const card=$('.rhcpt-focus')
   const trend=historyFor(view.metric,view.months).map((v,i)=>12-view.months+i+'月 '+label(view.metric,v)).join('，')
   rhRecord({...rhBy('insight'),name:'经营驾驶舱'},S.ws+' · '+name+'解读',['2026 年 11 月 1–25 日 · 模拟数据',card.querySelector('h2').textContent,card.querySelector('p').textContent,trend,'指标口径　'+body,'来源　'+source].join('\n'))
  }
 })
 return function(){
  const requested=parseHash().q.get('metric'),m=metrics()
  state().metric=m.includes(requested)?requested:m[0]
  if(requested!==null&&!m.includes(requested))history.replaceState(null,'',rhHref('cockpit'))
  const b=rhBy('insight')
  return `<div class="rh-container rh-detail rhcpt-root">
  <div class="rh-heading">
  <button class="rh-back" data-go="${rhHref(rhState.tab)}" aria-label="返回工作台">${rhI('arrow-left',21)}</button>
  ${rhArt(8)}<div><h1>经营驾驶舱</h1><p>${S.ws} · 2026 年 11 月</p></div>
  <div class="rh-head-actions">${rhStar({...b,name:'经营驾驶舱'},true)}${[['data','数据洞察'],['value','价值看板'],['report','经营简报']].filter(([v])=>can(v)).map(([v,t])=>`<button class="rh-btn ${v==='report'?'primary':''}" data-go="#/${v}">${t}</button>`).join('')}</div></div>
  ${rhFamScope()?`<button class="fo-cockpit" data-go="${rhFamURL('overview')}">${rhI('house',19)}<b>仁和家经营分析</b><span>苏州甲企园区站 · 10 月　员工登录率提高 10 个百分点，120 条周末需求未匹配。</span><em>查看分析 ${rhI('arrow-right',15)}</em></button>`:''}
  <div id="rhcpt-content">${content()}</div></div>`
 }
})()
