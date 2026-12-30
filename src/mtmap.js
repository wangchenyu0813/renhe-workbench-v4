// 目录的另一种视图。行与列跳到对应的筛选结果，交叉处按组合查看。
;(()=>{
 const questions={
  L0:'公司创造了多少长期价值？',
  L1:'客户留存与服务是否改善？',
  L2:'AI 带来了多少增量收益？',
  L3:'扣除复核和返工后节省了多少工时？',
  L4:'决策能否追溯，模型是否改进？'
 }
 const owners={
  '价值与增长':'战略企划与精算中心','渠道与机构':'银保销售中心','产品与成本':'战略企划与精算中心',
  '客户与体验':'用户经营与服务中心','风险与合规':'战略企划与精算中心','运营与组织':'用户经营与服务中心'
 }
 const root='#/workbench/metrics'
 const go=(q,edit=false)=>`data-go="${root}${edit?'/edit':''}?${esc(q)}"`
 const card=m=>`<button class="mtmp-card" data-go="${root}/${encodeURIComponent(m.id)}">${esc(m.name)}${rhI('arrow-up-right',13)}</button>`
 window.mtMapHTML=()=>{
  const all=MC.all(),domains=RH_MT_DOMAINS
  const risk=all.filter(m=>m.layer==='X')
  const head=d=>`<button ${go('domain='+d)} class="mtmp-domain" title="建议牵头部门　${owners[d]}">${d}</button>`
  function row([l,q]){
   const items=all.filter(m=>m.layer===l),label=RH_MT_LAYERS[l]
   const cell=d=>{
    const list=items.filter(m=>m.domain===d),n=list.length
    const caption=label+' · '+d+' · '+(n?'查看 '+n+' 项指标':'新建指标卡')
    const title=caption+(n?'\n'+list.map(m=>m.name).join('、'):'')
    return `<button class="mtmp-count ${n>=8?'dense':n>=4?'mid':n?'few':'empty'}" ${go('layer='+l+'&domain='+d,!n)} title="${esc(title)}" aria-label="${caption}"><span>${d}</span>${n||'<i aria-hidden="true">–</i>'+rhI('plus',16)}</button>`
   }
   return `<div class="mtmp-row"><button class="mtmp-layer" ${go('layer='+l)}><b><i>${l}</i>${label.slice(3)} <em>${items.length}</em></b><small>${q}</small></button>${domains.map(cell).join('')}</div>`
  }
  return `<section class="mtmp">
   <div class="mtmp-table"><div class="mtmp-row mtmp-head"><div>指标层级</div>${domains.map(head).join('')}</div>
    ${Object.entries(questions).map(row).join('')}
   </div>
   <div class="mtmp-risk"><button class="mtmp-layer" ${go('layer=X')}><b>${rhI('shield-check',17)}跨层风控 <em>${risk.length}</em></b></button><div>${risk.map(card).join('')}</div></div>
   <details class="mtmp-owners"><summary>查看各领域牵头部门</summary><div>${domains.map(d=>`<button ${go('domain='+d)} class="mtmp-domain">${d}<small>${owners[d]}</small></button>`).join('')}</div></details>
  </section>`
 }
})()

