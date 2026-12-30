// Understand common business requests without a network request or any automatic submission.
function rhIntent(q){
 const topic=rhFamTopic(q)
 if(topic&&rhFamScope())return {b:rhBy('family'),link:[rhFamNames[topic]],href:rhFamURL(topic)}
 const rules=[
  [/资负|资产负债|久期|利差|收益成本|现金流|银保占比/,'alm',/成本|利差|收益|占比/.test(q)?'cost':/议题|协同/.test(q)?'agenda':'gap'],
  [/设计.*(产品|少儿|重疾|保险|保障|服务)|产品设计|家庭保障|联合评审|保险责任.*(服务|组合)|健康服务包|少儿重疾/,'product',/送审|评审/.test(q)?'review':/需求|客群|调研/.test(q)?'need':/复盘|版本/.test(q)?'track':'design'],
  [/理赔.*(复核|案件|审核)|T-2611-0081|王.?涵.*理赔/i,'claims','#/review/T-2611-0081'],
  [/银保|经代|自营|团险渠道|渠道|网点|费用率|保费达成|差异归因/,'channel',/跟踪|整改|指派|行动|派发/.test(q)?'action':/为什|原因|归因|未达|下滑|下降|缺口|落后|趋势/.test(q)?'diagnose':'compare'],
  [/仁和家|家庭服务|客户旅程|转人工|人工转办/,'family',/人工|转办/.test(q)?'handoff':/回访/.test(q)?'follow':'journey']
 ]
 const item=rules.find(([r])=>r.test(q))
 if(!item)return
 const [,id,dest]=item,b=rhBy(id),link=b.links.find(a=>q.includes(a[0]))||b.links.find(a=>a[1]===dest)
 if(!link||!rhAllowed(rhDest(b,link)))return
 let href=rhDest(b,link)
 if(id==='channel'){
  const params=new URLSearchParams()
  const ch=[/银保/,/自营|互联网/,/经代|多元/,/团险|交叉销售/].findIndex(re=>re.test(q))
  if(ch>=0)params.set('c',ch)
  const month=q.match(/(11|10|9)\s*月/)
  if(month)params.set('t',11-Number(month[1]))
  if(/保障类|储蓄类/.test(q))params.set('p',q.includes('保障类')?1:2)
  if(/仅直接|不含分摊|含分摊/.test(q))params.set('f',/仅直接|不含分摊/.test(q)?1:0)
  if(params.toString())href+='?'+params
 }
 return {b,link,href}
}
function rhFollowups(){
 const channel=rhLoad('chx.'+S.role+'.'+S.ws+'.tasks',[])
 const list=channel.flatMap((t,i)=>t.result?[]:[{title:t.title,desc:t.owner+' · '+t.due+' 前反馈',href:'channel/action/'+(t.uid||i),state:'待反馈'}])
 const fam=rhLoad('family.1.'+S.role+'.'+(['苏州分公司','全公司'].includes(S.ws)?'苏州':S.ws),null)
 fam?.rows.forEach((r,i)=>{
  if(!['待接单','待回访','待跟进'].includes(r.status))return
  list.push({title:'仁和家 · '+['了解与咨询','投保与核保','服务与健康','续期与经营'][i],desc:[r.owner||'家庭服务岗',r.next||r.due||'跟进服务安排'].join(' · '),state:r.status,href:'family/'+(r.status==='待接单'?'handoff':'follow')+'/'+i})
 })
 return [...rhFamOps.follow(),...list]
}
function rhFollowHTML(){
 const items=rhFollowups()
 if(!items.length)return ''
 return `<section class="rh-wait"><h3>待跟进事项 <small>${items.length}</small></h3>${items.map(t=>`<button data-go="${rhHref(t.href)}"><em>${t.state}</em><span>${esc(t.title)}</span><small>${esc(t.desc)}</small>${rhI('chevron-right')}</button>`).join('')}</section>`
}
function rhResume(){
 const last=rhLoad('resume.'+S.ws,null)
 const b=last&&rhBy(last.id)
 if(!b)return ''
 const link=b.links.find(x=>x[1]===last.step)
 const reviewing=last.caseId&&can('review')&&TASKS.some(t=>t.id===last.caseId)
 const path=last.topic&&Object.hasOwn(rhFamNames,last.topic)&&rhFamScope()?rhFamURL(last.topic):last.cockpit?'#/workbench/cockpit':reviewing?'#/review/'+last.caseId:rhHref(b.id)+(link?'/'+link[1]:'')
 return `<div class="rh-resume"><button data-go="${path}">${rhI('history',16)} <span>继续上次</span> <strong>${reviewing?'审核台 · '+esc(last.caseId):last.cockpit?'经营驾驶舱':esc(b.name)+(link?' · '+link[0]:'')}</strong> ${rhI('arrow-right',15)}</button>${rhFollowups().length?`<button data-go="#/workbench/results">${rhFollowups().length} 项待跟进 ${rhI('chevron-right',14)}</button>`:''}</div>`
}
function rhAssistant(b){
 const info=rhState.helper?.()
 if(!info)return
 rhModal('个人智能体 · '+b.name.replace('工作台',''),`<p class="rh-caption">${esc(info.source)} · 本地模拟</p>
 <div class="rh-questions">${info.items.map(([q],i)=>`<button data-qn="${i}">${esc(q)}</button>`).join('')}</div>
 <section class="rh-answer" aria-live="polite"></section>
 <form id="rh-consult"><input autofocus aria-label="继续提问" placeholder="输入与当前工作相关的问题" maxlength="120" required><button title="提问" aria-label="提问">${rhI('arrow-up',18)}</button></form>`)
 const ask=(i,q)=>{
  $$('#rh-modal [data-qn]').forEach((x,k)=>x.setAttribute('aria-pressed',i===k))
  const item=info.items[i]
  const out=$('.rh-answer')
  if(!item){
   out.innerHTML=`<p>当前演示仅支持上方列出的业务问题。可以换个问法，或到对话中继续。</p><button class="rh-btn" data-go="#/chat?q=${esc(encodeURIComponent(q))}">带着问题去对话 ${rhI('arrow-right')}</button>`
   return
  }
  const [question,pattern,answer,label,action]=item
  out.innerHTML=`<strong>${rhI('sparkles')} ${esc(q||question)}</strong><p>${esc(answer)}</p><div class="rh-row"><button class="rh-btn" data-report>${rhI('bookmark-plus')}保存解读</button><button class="rh-btn primary" data-next>${esc(label)} ${rhI('arrow-right')}</button></div>`
  out.querySelector('[data-report]').onclick=()=>{$('#rh-modal').close();rhRecord(b,question,info.source+' · 演示数据\n\n'+answer)}
  out.querySelector('[data-next]').onclick=()=>{$('#rh-modal').close();action()}
 }
 $$('#rh-modal [data-qn]').forEach((x,i)=>x.onclick=()=>ask(i))
 $('#rh-consult').onsubmit=e=>{
  e.preventDefault()
  const input=e.target.querySelector('input'),q=input.value.trim()
  if(q){ask(info.items.findIndex(a=>a[1].test(q)),q);input.value=''}
 }
 ask(0)
}

