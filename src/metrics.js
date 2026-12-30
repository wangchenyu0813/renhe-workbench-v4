// 指标目录、知识依据、签认及对账，统一引用 MC。
;(()=>{
const {get,all,live,state,affected,ver,last,inc,plain,log,missing,groups,fmt}=MC
const h=v=>esc(String(v??'')),u=encodeURIComponent,root='#/workbench/metrics'
const btn=(label,path,cls='mx-link')=>`<button class="${cls}" data-go="${h(path)}">${label}</button>`
const act=(label,action,id='',cls='rh-btn')=>`<button class="${cls}" data-mt="${action}" data-id="${h(id)}">${label}</button>`
const link=(m,label=h(m.name))=>btn(label,root+'/'+u(m.id))
const sub=(m,tab)=>root+'/'+u(m.id)+'?tab='+tab
const tag=m=>`<span class="mx-status ${m.status}">${RH_MT_STATUS[m.status]||'待核验'}</span>`
const badge=m=>affected(m).length?'<span class="mx-att">知识待复核</span>':m.live?'<span class="mx-att">修订中</span>':''
const opts=(name,label,items,sel)=>`<select id="mx-${name}" aria-label="${label}" data-filter="${name}"><option value="">${label}</option>${Object.entries(items).map(([k,v])=>`<option value="${h(k)}" ${sel===k?'selected':''}>${h(v)}</option>`).join('')}</select>`
const vals=a=>Object.fromEntries(a.map(x=>[x,x]))
const shortL=m=>RH_MT_LAYERS[m.layer]||'分层待核对'
const testLabels=['总值','拆分','对比','口径','越权']
const tabs={catalog:'指标目录',review:'签认发布',service:'数据服务',health:'数据质量'}
const normalise=v=>String(v??'').normalize('NFKC').toLowerCase().replace(/\s/g,'')
const labelType=m=>m.core?'核心指标':m.idx?'配套指标':'自建指标'
let lastList=root
const catalogHead=()=>`<div class="mx-head-actions">${btn(rhI('plus',17)+'新建指标卡',root+'/edit','rh-btn primary')}</div>`
function shell(t,body){
 const n=all().filter(m=>m.status==='pending'||affected(m).length).length
 const current=t==='map'?'catalog':t
 return `<div class="rh-container rhmt-root mx-index" data-mx-page="${t}">
 <header class="mx-hd"><h1>指标中心</h1><small>演示数据</small>${current==='catalog'?catalogHead():''}</header>
 <nav class="mt-tabs" aria-label="指标中心导航">${Object.entries(tabs).map(([k,v])=>`<button data-go="${root}${k==='catalog'?'':'/'+k}" ${k===current?'class="selected" aria-current="page"':''}>${v}${k==='review'&&n?'<small title="待签认或待复核">'+n+'</small>':''}</button>`).join('')}</nav>
 <div class="mt-body">${body}</div></div>`
}
function switcher(map){
 const q=new URLSearchParams(lastList.split('?')[1]||'')
 const meaning=!map&&q.get('view')==='meaning'
 q.delete('view')
 const back=paramPath(q)
 q.set('view','meaning')
 return `<div class="mx-switch" role="group" aria-label="目录视图">
 <button data-go="${h(back)}" aria-pressed="${!map&&!meaning}">${rhI('list',16)}列表</button>
 <button data-go="${root}/map" aria-pressed="${map}">${rhI('grid-2x2',15)}五层地图</button>
 <button data-go="${h(paramPath(q))}" aria-pressed="${meaning}">${rhI('languages',15)}指标语义</button></div>`
}
function mapView(){
 return `<div class="mx-map-heading"><div><h2>五层指标分布</h2><span>共 ${all().length} 项，含跨层风控。点击数字看指标，点击空位建卡。</span></div>${switcher(true)}</div>${window.mtMapHTML()}`
}
const paramPath=q=>root+(q.size?'?'+q:'')
const filterFields=['layer','domain','series','status','kind']
function catalog(q){
 q.delete('wave')
 lastList=paramPath(q)
 const advanced=['layer','series','kind'].some(k=>q.has(k))
 const statuses=Object.fromEntries(Object.entries(RH_MT_STATUS).filter(([id])=>id!=='watch'||all().some(m=>m.status===id)))
 return `<div class="mx-filter">
 <div class="mx-tools"><label class="mx-search">${rhI('search',17)}<input id="rhmt-q" placeholder="搜索指标、编码或同义词" value="${h(q.get('q'))}" aria-label="搜索指标"><button type="button" data-mx="clearsearch" aria-label="清除搜索" ${q.get('q')?'':'hidden'}>${rhI('x',15)}</button></label>
 <div class="mx-picks">${opts('domain','全部领域',vals(RH_MT_DOMAINS),q.get('domain'))}${opts('status','全部状态',{...statuses,live:'有生效版本',affected:'知识待复核'},q.get('status'))}
 <button type="button" class="mx-filter-btn" data-mx="more" aria-expanded="${advanced}" aria-controls="mx-extra">${rhI('sliders-horizontal',15)}筛选<span id="mx-extra-num"></span></button></div>${switcher(false)}</div>
 <div id="mx-extra" ${advanced?'':'hidden'}>${opts('layer','全部层级',RH_MT_LAYERS,q.get('layer'))}${opts('series','全部用途',vals(RH_MT_SERIES),q.get('series'))}${opts('kind','全部类型',vals(['核心指标','配套指标','自建指标']),q.get('kind'))}</div></div>
 <div id="rhmt-list">${list(q)}</div>`
}
const perPage=10
function list(q){
 const meaning=q.get('view')==='meaning',status=q.get('status'),search=normalise(q.get('q'))
 const a=all()
 const matches=a.filter(m=>['layer','domain','series'].every(k=>!q.get(k)||q.get(k)===m[k])&&(!q.get('kind')||labelType(m)===q.get('kind'))&&(!status||(status==='affected'?affected(m).length:status==='live'?live(m):m.status===status))&&(!search||[m.code,m.name,m.alias,m.idx,m.origin,m.dims,m.owner,m.domain,m.usage,m.def].some(val=>normalise(val).includes(search))))
 const total=matches.length,filtered=search||filterFields.some(k=>q.get(k))
 const pages=Math.max(1,Math.ceil(total/perPage)),page=Math.max(1,Math.min(pages,parseInt(q.get('page'),10)||1))
 const sort=q.get('sort')
 if(sort==='asc'||sort==='desc')matches.sort((a,b)=>(sort==='asc'?1:-1)*a.name.localeCompare(b.name,'zh-CN',{numeric:true}))
 const current=matches.slice((page-1)*perPage,page*perPage)
 const jump=(n,txt,label)=>`<button data-mx="page" data-num="${n}" aria-label="${label}" ${n<1||n>pages?'disabled':''}>${txt}</button>`
 const controls=pages<=1?'':`<div class="mx-pager">${jump(page-1,rhI('chevron-left',16),'上一页')}<span>${page} / ${pages}</span>${jump(page+1,rhI('chevron-right',16),'下一页')}</div>`
 const counter=`<div class="mx-sum"><span aria-live="polite">${filtered?'找到':'共'} <b>${total}</b> 项指标</span>${filtered?btn('清除筛选',meaning?root+'?view=meaning':root):''}${controls}</div>`
 return counter+(total?`<div class="mx-dir${meaning?' mx-meaning':''}"><div class="mx-row mx-head"><button data-mx="sort" title="按名称排序" aria-label="按名称排序">指标名称 ${rhI(sort==='asc'?'arrow-up':sort==='desc'?'arrow-down':'arrow-up-down',13)}</button><span>业务口径</span>${meaning?'<span>常用说法</span><span>计量单位</span>':'<span>层级与领域</span><span>责任部门</span>'}<span>状态</span><span></span></div>
 ${current.map(m=>`<button class="mx-row" data-go="${root}/${u(m.id)}" title="${h(m.def||m.name)}">
 <span><b>${h(m.name||'未命名指标')}</b><small>${h([m.code||'待编码',m.status==='plan'?'':m.version].filter(Boolean).join(' · '))}</small></span>
 <span class="mx-def"><span>${h(m.def||'待补充定义')}</span></span>
 ${meaning?`<span>${h(m.alias||'暂无同义词')}</span><span>${h(m.unit||'待补充')}</span>`:
 `<span>${h(shortL(m))}<small>${h(m.domain)}</small></span><span>${h(m.owner||'待认领')}</span>`}
 <span>${tag(m)}${badge(m)}</span>${rhI('chevron-right',15)}</button>`).join('')}</div>
 ${pages>1?`<div class="mx-page-foot"><span>第 ${(page-1)*perPage+1}–${(page-1)*perPage+current.length} 项，共 ${total} 项</span>${controls}</div>`:''}`:
 `<div class="mx-empty"><b>没有符合条件的指标</b><p>换个关键词，或清除筛选后重新查找。</p>${btn('查看全部指标',root,'rh-btn')}${btn('核对原字典与报表',root+'/dictionary','rh-btn')}</div>`)
}
function countMore(q){
 const count=['layer','kind','series'].filter(k=>q.get(k)).length
 const marker=$('#mx-extra-num')
 if(marker)marker.textContent=count?' ('+count+')':''
}
function refresh(patch={}){
 const q=parseHash().q
 if(!('page' in patch))q.delete('page')
 for(const [k,v] of Object.entries(patch))v?q.set(k,v):q.delete(k)
 lastList=paramPath(q)
 window.history.replaceState(null,'',lastList)
 $('#rhmt-list').innerHTML=list(q)
 document.querySelector('[data-mx="clearsearch"]').hidden=!q.get('q')
 countMore(q)
 if('page' in patch){
  $('#viewport').scrollTop=0
  document.querySelector('#rhmt-list button.mx-row')?.focus({preventScroll:true})
 }
}
function respond(b){
 const q=parseHash().q
 if(b.dataset.mx==='more'){
  const panel=$('#mx-extra')
  panel.hidden=!panel.hidden
  b.setAttribute('aria-expanded',String(!panel.hidden))
 }else if(b.dataset.mx==='clearsearch'){
  const input=$('#rhmt-q');input.value='';input.focus();refresh({q:''})
 }else if(b.dataset.mx==='page'){
  refresh({page:b.dataset.num==='1'?'':b.dataset.num})
 }else if(b.dataset.mx==='sort'){
  refresh({sort:({asc:'desc',desc:''})[q.get('sort')]??'asc'})
  document.querySelector('[data-mx="sort"]').focus({preventScroll:true})
 }
}

const box=(title,inside,extra='')=>`<section class="mx-box"><div class="mx-rowline"><h2>${title}</h2>${extra}</div>${inside}</section>`
const row=(k,v,raw=false)=>`<dt>${k}</dt><dd>${raw?v:h(v||'待补充')}</dd>`
const rows=a=>'<dl class="mx-kv">'+a.map(r=>row(...r)).join('')+'</dl>'
const hint=(msg,action='',cls='')=>`<div class="mx-note ${cls}"><div>${msg}</div>${action}</div>`
const sample=m=>`${fmt(m.sampleNum)} ${m.sampleNum==null?'':h(m.unit)}`
const kbrefs=m=>m.kb.map(kid=>{
 const k=KB[kid]
 if(!k)return '<p>依据已失效，请重新关联。</p>'
 const v=m.refs?.[kid]||ver(kid)
 return `<div class="mx-ref">${btn(h(k.t)+' '+rhI('arrow-up-right',14),'#/kb/detail/'+u(kid))}<small>${h(k.src?.[1])} · ${h(v)} · ${h(k.g)}级</small><p>${h(k.s)}</p>${v!==ver(kid)?'<p>补充说明（模拟） · '+h(state.changes[kid]?.text)+'</p>':''}${v!==last(kid)?'<strong>新版本 '+h(last(kid))+' 待核对</strong>':''}</div>`
}).join('')||'<p>尚未关联。编辑指标卡，在「关联知识」中选择制度、统计手册或试点规则。</p>'
function evidence(m){
 const codes=(m.origin||'').match(/[IR]\d+/g)||[]
 const links=m.related.map(get).filter(Boolean)
 const consumer=live(m)?.consumers||[]
 return `<aside class="mx-aside">${box(rhI('book-open',17)+' 知识依据',kbrefs(m),btn('知典知识平台','#/kb'))}
 ${box('来源核对',`<div class="mx-list mx-origin">${codes.map(c=>btn('对照原字典 · '+c+' '+rhI('arrow-up-right',13),root+'/dictionary?code='+c+'&card='+u(m.id))).join('')||btn('查找原字典或报表 '+rhI('arrow-up-right',13),root+'/dictionary')}
 ${m.familyTopic==='login'?[[5,'员工'],[23,'含家属'],[37,'仅家属']].map(([n,s])=>btn('报表第 '+n+' 行 · '+s,root+'/dictionary?row='+n+'&card='+u(m.id))).join(''):''}</div>${m.check?'<p>'+h(m.check)+'</p>':''}`)}
 ${trial(m)}
 ${links.length?box('关联指标',`<div class="mx-list">${links.map(x=>link(x)).join('')}</div>`):''}
 ${consumer.length?box('下游引用',`<div class="mx-list">${consumer.map(([k,url])=>btn(h(k),url)).join('')}</div>`):''}</aside>`
}
function definition(m){
 const actions=`<div class="mx-actions">${act('复制口径','copy',m.id,'mx-link')}${act('一致性自检','check',m.id,'mx-link')}</div>`
 return box('定义与计算',`<div class="mx-overview"><p>${h(m.def||'待补充业务定义')}</p><div class="mx-formula"><small>计算公式 · ${h(m.unit||'单位待定')}</small>${h(m.formula||'待补充计算规则')}</div></div>`+rows([
 ['统计期间',m.period],['适用维度',m.dims.join('、')],['排除规则',m.exclude],['同义词',m.alias]
 ]),actions)+box('口径管理',rows([
 ['责任部门与属主',[m.owner,m.steward].filter(Boolean).join(' · ')],['口径版本',m.status==='plan'?'待建卡':[m.version,m.effective,m.note].filter(Boolean).join(' · ')],['来源与批次',[m.source,m.batch].filter(Boolean).join(' · ')],
 ...(m.freq?[['更新频率',m.freq]]:[]),...(m.usage?[['使用场景',m.usage]]:[]),
 ['评测题',btn(m.evals.filter(Boolean).length+' 道 · 查看评测与签认 '+rhI('arrow-right',13),sub(m,'test')),true]
 ]))
}

function lineage(m){
 const valid=m.reportNum!=null&&m.sampleNum!=null,diff=valid?+(m.sampleNum-m.reportNum).toPrecision(10):null
 const fyp=['S01','S02','S03'].includes(m.idx)
 return box('取数路径',`<div class="mx-flow">${['业务源表','计算与质检','版本化指标','授权调用'].map((k,i)=>`<div><small>${k}</small><b>${h([m.source,m.table,m.code?m.code+' · '+m.version:'待编码',live(m)?'数据服务':'暂未开放'][i]||'待映射')}</b></div>`).join('')}</div>`+
 rows([['来源系统',m.source],['源表与字段',m.table],['加工逻辑',m.logic],['数据质量',m.quality],['批次与截止点',m.batch]]))+
 box('对账样例',`<div class="mx-stats">${[['指标计算值',sample(m)],['报表对照值',fmt(m.reportNum)],['差额',fmt(diff)]].map(([k,v])=>`<div><small>${k}</small><b>${v}</b></div>`).join('')}</div>${!valid?'<p>请在编辑页补充同一期间、同一单位的计算值与报表对照值。</p>':''}`,valid?`<span class="mx-status ${diff?'draft':'published'}">${diff?'差异待查':'总值一致'}</span>`:'')+
 (fyp&&S.ws==='全公司'?box('机构分项复算',`<div class="mx-splits">${[['机构','FYP（万元）','件数','件均（万元）'],...[...MC.ledger,[148920,18436]].map(([a,b],i)=>[['苏州','郑州','江苏','广东','其他机构','公司合计'][i],fmt(a),fmt(b),(a/b).toFixed(2)])].map(line=>`<div>${line.map(x=>'<span>'+x+'</span>').join('')}</div>`).join('')}</div><p>模拟台账 · 公司件均由总保费和总件数重新计算。</p>`):'')
}
function checks(m){
 const miss=missing(m),tested=m.tested,passed=tested?5-(m.failed?.length||0):0
 const ready=!miss.length&&passed===5&&!m.issue
 const bad=m.idx==='L1.01'&&m.failed?.includes(3)&&!m.alias.includes('期缴新单')
 const pending=m.status==='pending'
 const action=pending?act('退回修改','return',m.id)+(ready?act('签认并发布','sign',m.id,'rh-btn primary'):''):m.status==='draft'&&ready?act('提交签认','submit',m.id,'rh-btn primary'):''
 const expect=[sample(m)+' · 同批报表',m.dims.join('、')||'待指定维度','同口径、同周期，缺少可比批次时说明原因',m.formula||'待补充','拒绝返回范围外的明细']
 return (m.returnReason?hint('退回意见 · '+h(m.returnReason)):'')+
 (m.issue?hint(h(m.issue),act('处理口径冲突','resolve',m.id)):'')+
 box('发布前检查',`<div class="mx-checks">${groups(m).map(([k,ok])=>`<span class="${ok?'':'mx-att'}">${rhI(ok?'check':'circle-alert',14)}${h(k)}</span>`).join('')}</div>${MC.conflicts(m).length?'<p>请检查与 '+h(MC.conflicts(m).map(x=>x.name).join('、'))+' 相同的名称或别名。</p>':''}${!MC.correctSample(m)?'<p>当前值或单位与演示台账不一致，暂不能发布。</p>':''}${miss.length?'<p>待补充或核对　'+h(miss.join('、'))+'</p>':''}`,`<small>${10-miss.length} / 10</small>`)+
 box('招商问数评测',`<p>模拟验收 · 按配置检查题型、同义词和预期结果。${tested?'通过 '+passed+' / 5':'尚未运行'}</p>${testLabels.map((type,i)=>`<div class="mx-test"><strong>${type}</strong><div>${h(m.evals[i]||'尚未填写问题')}<small>预期　${h(expect[i])}</small></div><span class="mx-status ${tested?m.failed?.includes(i)?'draft':'published':'plan'}">${tested?m.failed?.includes(i)?'未通过':'通过':'待测'}</span></div>`).join('')}${bad?hint('“期交”与“期缴”命中不同口径，需补齐同义词后复测。',act('补齐同义词并复测','repair',m.id)):''}`,
 !miss.length&&!bad&&m.status!=='published'?act(tested?'重新评测':'运行评测','test',m.id,'rh-btn'+(tested?'':' primary')):'')+
 box('业务签认',`<p>${h(m.steward||'待指定属主')} · ${h(m.signAt||RH_MT_STATUS[m.status])}</p>${m.signer?'<p>签认岗位　'+h(m.signer)+'</p>':''}${!ready?'<p>完成对账、知识复核和五类测试后方可发布。</p>':''}<div class="mx-actions">${action}</div>`)
}
function history(m){
 const blocks=[m,...(m.live?[m.live]:[]),...m.history.filter(v=>v?.version)]
 const ev=state.events.filter(e=>e.id===m.id)
 return box('版本记录',blocks.map((v,i)=>`<details class="mx-rev" ${i===0?'open':''}><summary>${h(v.version)}　${i===0?RH_MT_STATUS[m.status]:v===m.live?'当前生效':'历史快照'}　${h(v.effective)}</summary>${rows([['变更原因',v.note],['定义',v.def],['计算',v.formula],['来源与批次',[v.source,v.batch].join(' · ')],['依据快照',v.kb.map(k=>KB[k]?.t+' '+v.refs?.[k]).join('，')],['签认',v.signer]])}</details>`).join(''))+
 box('操作留痕',ev.map(e=>`<p>${h(e.msg)}<small>${h(e.at)} · ${h(e.v)}</small></p>`).join('')||'<p>当前为初始化样例，尚无本机操作。</p>')
}
function trial(m){
 if(!['L3.04','L4.03','L2.04','S23'].includes(m.idx))return ''
 const s=rhPilotSnapshot(m.idx)
 return `<div class="mx-pilot"><div><small>续期管理 · ${h(s.period)}　·　模拟试算</small><strong>${s.value==null?'待核验':fmt(s.value)+' '+h(m.unit)}</strong><span>${h(s.detail)}</span></div><div class="mx-actions">${btn('查看效果验证 '+rhI('arrow-up-right',13),'#/workbench/renew/impact')}${s.value!=null&&m.status==='draft'?btn('带入取数草稿',root+'/edit?id='+u(m.id)+'&pilot=1','rh-btn'):''}</div></div>`
}
function detail(m,q){
 const restricted=m.familyTopic&&!MC.familyAccess()
 const family=m.familyTopic?hint(restricted?'当前岗位或机构仅可查看指标定义与知识依据。':live(m)?'仁和家试点 · 仅用于本地演示':'仁和家试点 · 建议口径待签认，样例不参与正式取数。',restricted?'':btn('查看仁和家分析 '+rhI('arrow-up-right',14),'#/workbench/family/ops/'+m.familyTopic),'mx-family'):''
 if(restricted)return `<div class="rh-container rhmt-root"><div class="mx-rowline mx-top">${btn(rhI('arrow-left',15)+' 返回指标目录',lastList)}</div><div class="mx-rowline mx-title"><h1>${h(m.name)}</h1>${tag(m)}</div>${family}<div class="mx-grid"><div>${box('定义与计算',rows([['指标编码',m.code],['定义',m.def],['计算',m.formula],['单位',m.unit],['适用维度',m.dims.join('、')],['排除规则',m.exclude]]))}</div>${evidence(m)}</div></div>`
 const t=['def','line','test','history'].includes(q.get('tab'))?q.get('tab'):'def',p=m.status==='plan',ready=live(m),needs=affected(m)
 const next=btn(p?'开始建卡':m.status==='published'?'修订指标卡':'编辑指标卡',root+'/edit?id='+u(m.id),'rh-btn'+(p?' primary':''))
 const serial=[m.code||'待编码',m.version&& !p?m.version:'',shortL(m),m.domain,labelType(m),m.series].filter(Boolean)
 return `<div class="rh-container rhmt-root">
 <div class="mx-rowline mx-top">${btn(rhI('arrow-left',15)+' 返回指标目录',lastList)}</div>
 <div class="mx-rowline mx-title"><h1>${h(m.name)}</h1>${tag(m)}${badge(m)}<div class="mx-actions">${act('导出','export',m.id)}${next}${ready?btn('试用数据服务',root+'/service?id='+u(m.id),'rh-btn primary'):!p&&t!=='test'?btn('评测与签认',sub(m,'test'),'rh-btn primary'):''}</div></div>
 <p class="mx-info">${h(serial.join('　·　'))}</p>
 ${family}
 ${needs.length?hint('知识依据已更新。请核对新旧条款，生效口径继续引用原版本。',act('查看影响','diff',m.id)):''}
 ${m.live?hint('服务仍使用 '+h(m.live.version)+'。修订稿通过评测并签认后才会替换生效版本。',btn('对照版本',sub(m,'history'))):''}
 <nav class="mt-tabs">${[['def','业务口径'],['line','取数与对账'],['test','评测与签认'],['history','版本记录']].map(([k,v])=>btn(v,sub(m,k),k===t?'selected':'')).join('')}</nav>
 <div class="mx-grid"><div>${({line:lineage,test:checks,history}[t]||definition)(m)}</div>${evidence(m)}</div></div>`
}

function queue(cards,label,routeFor,empty){
 return box(label+'　'+cards.length,cards.map(m=>`<div class="mx-item"><div>${link(m)}<small>${h([m.code,m.version,m.steward||m.owner].filter(Boolean).join(' · '))}</small></div><span>${h(routeFor(m)[0])}</span>${btn(routeFor(m)[1]+' '+rhI('chevron-right',14),routeFor(m)[2])}</div>`).join('')||`<p>${empty}</p>`)
}
function review(){
 const a=all(),diff=a.filter(m=>affected(m).length)
 return `<div class="mx-stack">${diff.length?queue(diff,'知识变更影响',m=>[affected(m).length+' 条依据更新','核对版本',root+'/'+m.id],''):''}
 ${queue(a.filter(m=>m.status==='pending'),'待业务签认',m=>[m.issue?'口径冲突':missing(m).length?'需补充资料':m.tested?(5-(m.failed?.length||0))+' / 5 评测通过':'待评测','办理',sub(m,'test')],'当前没有待签认的指标卡。')}
 ${queue(a.filter(m=>m.status==='draft'),'草稿与退回',m=>[m.returnReason||missing(m).join('、')||'等待评测与提交','继续办理',sub(m,'test')],'当前没有草稿。')}
 ${box('最近操作',state.events.slice(0,10).map(e=>`<div class="mx-item">${link(get(e.id))}<span>${h(e.msg)}</span><small>${h(e.at)}</small></div>`).join('')||'<p>在本机保存草稿、复测与签认后，可在这里查到操作记录。</p>')}</div>`
}
function health(){
 const a=all(),done=a.filter(m=>m.status!=='plan')
 const logs=state.logs.filter(x=>S.ws==='全公司'||x.org===S.ws&&x.scope===S.ws&&!x.group)
 const stats=[['有生效版本',done.filter(live).length],['总值对账一致',done.filter(m=>m.sampleNum!=null&&m.sampleNum===m.reportNum).length],['评测通过',done.filter(x=>x.tested&&!x.failed?.length).length],['知识依据有效',done.filter(MC.validKB).length]]
 const tops=done.map(m=>[m,logs.filter(x=>x.id===m.id).length]).filter(([,n])=>n).sort((x,y)=>y[1]-x[1]).slice(0,5)
 const gaps=done.filter(m=>affected(m).length||m.issue||missing(m).length||m.failed?.length)
 const status=box('指标卡质量',`<div class="mx-stats">${stats.map(([k,v])=>`<div><small>${k}</small><b>${v} <em>/ ${done.length}</em></b><progress aria-label="${k}" value="${v}" max="${done.length||1}"></progress></div>`).join('')}</div>`,btn('待建卡 '+(a.length-done.length)+' 项 '+rhI('chevron-right',14),root+'?status=plan'))
 const blockers=queue(gaps,'需要核查',m=>affected(m).length?['知识依据有新版本','核对依据',root+'/'+u(m.id)]:[m.issue||missing(m).join('、')||'有未通过的评测','查看检查项',sub(m,'test')],'当前没有发现资料缺失、评测失败或知识变更。')
 const byDomain=box('各领域发布情况',RH_MT_DOMAINS.map(d=>{
  const x=a.filter(m=>m.domain===d),count=x.filter(live).length
  return `<div class="mx-item mx-by-domain">${btn(d,root+'?domain='+u(d))}<progress aria-label="${d}" value="${count}" max="${x.length||1}"></progress><span>${count} / ${x.length} 项</span></div>`
 }).join(''),'<small>已生效 / 全部指标</small>')
 const most=box('服务调用',`<p>${h(S.ws)} · 本机记录 ${logs.length} 次，成功 ${logs.filter(r=>r.status===200).length} 次。</p>`+tops.map(([m,n])=>`<div class="mx-item">${link(m)}<span>${n} 次</span>${btn('最近回执',root+'/service?log='+u(logs.find(x=>x.id===m.id).request_id))}</div>`).join(''),btn('查看服务',root+'/service'))
 return `<div class="mx-stack mx-health">${status}${blockers}<div class="mx-health-grid">${byDomain}${most}</div></div>`
}
function sourcePage(q){
 const m=get(q.get('card')),report=q.has('row')
 const browse=q.has('code')||report?btn(rhI('list',15)+(report?' 浏览报表':' 浏览原字典'),root+'/dictionary'+(report?'?source=report':''),'rh-btn mdx-explore'):''
 return `<div class="rh-container rhmt-root mx-source">
 <div class="mx-rowline mx-top">${btn(rhI('arrow-left',15)+(m?' 返回指标卡':' 返回指标目录'),m?root+'/'+u(m.id):lastList)}</div>
 <header class="mx-hd"><h1>来源核对</h1>${browse}</header>
 <div class="mt-body">${window.mtDictHTML(q)}</div></div>`
}

function edit(q){
 const m=plain(get(q.get('id'))||MC.newCard()),d=window.mtDictByCode(q.get('dict'))
 if(m.familyTopic&&!MC.familyAccess())return detail(m,q)
 if(!m.id){
  if(q.has('domain')&&RH_MT_DOMAINS.includes(q.get('domain')))m.domain=q.get('domain')
  if(q.has('layer')&&Object.hasOwn(RH_MT_LAYERS,q.get('layer')))m.layer=q.get('layer')
  if(d)Object.assign(m,{origin:d[0],code:d[0],name:d[1],layer:d[3]?.match(/L[0-4]/)?.[0]||'L1',check:d[5],unit:d[9],source:d[10],owner:d[12],def:d[13],logic:d[14],formula:d[14]})
 }else if(m.status==='published'){
  m.version=inc(m.version);m.effective=MC.iso().slice(0,10);m.note=''
 }else if(m.status==='plan')m.evals=MC.qs(m)
 if(m.wave==='试点草案'&&m.status==='draft'&&q.get('pilot')==='1'){
  const s=rhPilotSnapshot(m.idx)
  if(s.value!=null)Object.assign(m,{period:s.period,batch:s.batch,sampleNum:s.value,sample:fmt(s.value),reportNum:null})
 }
 return window.mtEditHTML(m,q.get('pilot')==='1'?1:0)
}
const orig=R.workbench
R.workbench=(a,q)=>{
 if(a?.[0]!=='metrics')return orig(a,q)
 if(a[1]==='pilot'){
  window.history.replaceState(null,'','#/workbench/renew/impact')
  return orig(['renew','impact'],q)
 }
 const t=a[1]||'catalog',m=get(t),host=$('#view-workbench')
 const views={catalog,map:mapView,review,service:window.mtServiceHTML,health}
 host.innerHTML=m?detail(m,q):t==='edit'?edit(q):t==='dictionary'?sourcePage(q):Object.hasOwn(views,t)&&views[t]?shell(t,views[t](q)):shell('catalog',catalog(q))
 if(t==='catalog')countMore(q)
 return '指标中心'+(m?' · '+m.name:t==='catalog'?(q.get('view')==='meaning'?' · 指标语义':''):' · '+(tabs[t]||({map:'五层地图',dictionary:'来源核对',edit:'建卡'})[t]||'目录'))
}
const kbBase=R.kb
const references=id=>all().filter(m=>m.kb.includes(id)||live(m)?.kb.includes(id))
R.kb=(a,q)=>{
 if(a?.[0]==='browse'&&S.rhLib!==rhLibraryKey()){
  S.rhLib=rhLibraryKey()
  S.kbf.ty='all'
 }
 const ret=kbBase(a,q),k=a?.[0]==='detail'&&KB[a[1]],host=$('#view-kb .kdetail')
 if(a?.[0]==='browse'){
  $('#view-kb .browsewrap')?.insertAdjacentHTML('beforebegin',rhLibraryTabs())
  return RH_LIBS[rhLibraryKey()][0]
 }
 if(k&&host){
  const refs=references(k.id),revision=state.changes[k.id]
  $('#view-kb .mt-kbref')?.remove()
  if(refs.length)host.insertAdjacentHTML('beforebegin',`<div class="mt-kbref"><div class="mx-rowline"><b>${rhI('book-open',15)} 被 ${refs.length} 张指标卡引用</b>${revision?btn('复核队列',root+'/review'):act('模拟知识修订','change',k.id,'mx-link')}</div>
  ${revision?`<p>模拟修订 ${h(revision.version)}　${h(revision.text)}　·　原文 ${h(ver(k.id))} 已保留</p>`:''}
  ${refs.map(m=>link(m,h(m.name)+' <small>'+h(m.version)+' · '+(affected(m).includes(k.id)?'待复核':h(RH_MT_STATUS[m.status]))+'</small>')).join('')}</div>`)
 }
 return ret
}
window.rhCockpitMetricModal=(key,name,body,source)=>{
 const m=all().map(live).find(m=>m?.cockpitKey===key)
 if(!m)return rhModal(name+'口径','<p>'+h(body)+'</p><p>'+h(source)+'</p>')
 rhModal(name+' · 指标卡',`<p>${h(S.ws)} · 11 月 1–25 日 · 模拟数据</p><div class="mx-formula">${fmt(rhCockpitData(S.ws)[key])} ${h(m.unit)}　${h(m.code)} · ${h(m.version)}</div>${rows([['定义',m.def],['公式',m.formula],['批次',m.batch],['责任部门',m.owner]])}<h3>口径依据</h3>${kbrefs(m)}`,btn('在指标中心查看完整指标卡',root+'/'+m.id,'rh-btn primary'))
}
function change(k){
 const refs=references(k.id),uses=[...new Set(refs.flatMap(m=>live(m)?.consumers.map(x=>x[0])||[]))]
 rhModal('模拟知识修订',`<p>${h(k.t)}　${h(ver(k.id))} → ${h(inc(ver(k.id)))}</p>
 <p>关联 ${refs.length} 张卡，包括 ${h(refs.map(m=>m.name).join('、'))}。</p><p>影响范围　${h(uses.join('、')||'暂无下游')}</p>
 <label class="mx-field">补充条款<textarea id="mx-change" rows="3">${k.id==='k-mt-fyp'?'跨期冲正须关联原交易号，并记录原保单年度。':'核对统计截止时点，补录数据须保留原始批次号。'}</textarea></label>
 <p>本次仅模拟发布新条款，关联卡进入复核队列，现行指标版本继续服务。</p>`,act('发起影响复核','changed',k.id,'rh-btn primary'))
}
function diff(m){
 rhModal('核对知识变更',`<p>${h(m.name)} · ${h(m.version)}</p>${affected(m).map(id=>`<div class="mx-ref"><b>${h(KB[id].t)}</b><p>原依据 ${h(m.refs[id])}　${h(KB[id].s)}</p><p>新增条款 ${h(last(id))}　${h(state.changes[id].text)}</p></div>`).join('')}<p>如确认口径不受影响，将保留现有引用并记录复核意见。需要调整时，请修订指标卡并重新签认。</p>`,act('确认无影响','ack',m.id)+btn('修订并关联新版',root+'/edit?id='+m.id,'rh-btn primary'))
}
function inspect(m){
 const dup=MC.conflicts(m)
 const items=[['卡片检查',10-missing(m).length+' / 10 项通过'],['知识依据',MC.validKB(m)?'引用有效 · '+m.kb.length+' 条':'缺少有效的知识依据'],['知识版本',affected(m).length?affected(m).length+' 条待核对':'未发现待处理的修订'],['名称与同义词',dup.length?'与 '+dup.map(x=>x.name).join('、')+' 重复':'未发现重复'],['下游引用',(live(m)?.consumers||m.consumers).map(x=>x[0]).join('、')||'暂无登记'],['对账结果',!MC.correctSample(m)?'与演示台账的值或单位不一致':m.sampleNum!=null&&m.sampleNum===m.reportNum?'计算值匹配报表':'待核对'],['评测题',m.tested?(5-(m.failed?.length||0))+' / 5 通过':'待运行']]
 rhModal('口径一致性自检',rows(items),btn('查看评测与签认',sub(m,'test'),'rh-btn primary'))
}
function copy(m){
 const text=[m.name+'　'+m.code+' · '+m.version+'（'+RH_MT_STATUS[m.status]+'）',m.def,m.formula+'　'+m.unit,m.period,m.exclude,m.source+'　'+m.batch,m.owner,...m.kb.map(k=>KB[k]?.t+' · '+m.refs[k])].filter(Boolean).join('\n')
 rhModal('复制口径','<p id="mx-copy-msg">可选中下方内容复制。</p><pre class="mt-copy">'+h(text)+'</pre>','<button class="rh-btn primary" data-rh="dismiss">完成</button>')
 navigator.clipboard?.writeText(text).then(()=>{if($('#mx-copy-msg'))$('#mx-copy-msg').textContent='已复制到剪贴板。'}).catch(()=>{})
}
function exportCard(m){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify({environment:'本地演示',card:m,evidence:m.kb.map(id=>({id,title:KB[id]?.t,version:m.refs[id],summary:KB[id]?.s,supplement:m.refs[id]===last(id)?state.changes[id]?.text:undefined})),events:state.events.filter(x=>x.id===m.id)},null,2)],{type:'application/json'}))
 a.href=url;a.download=(m.code||m.idx||'指标卡')+'-'+m.version+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function run(action,id){
 const m=get(id)&&plain(get(id)),modal=$('#rh-modal')
 const done=(msg,tab='test')=>{modal?.close();log(m,msg);go(sub(m,tab));toast(h(msg))}
 if(action==='change')return change(KB[id])
 if(action==='changed'){
  const text=$('#mx-change').value.trim();if(!text)return toast('请填写修订内容')
  state.changes[id]={version:inc(ver(id)),text,at:MC.iso()}
  for(const x of references(id))log(x,'知识变更待核对 · '+KB[id].t)
  MC.flush();modal.close();route();toast('已进入指标复核队列');return
 }
 if(!m)return
 if(action==='copy')return copy(m)
 if(action==='check')return inspect(m)
 if(action==='export')return exportCard(m)
 if(action==='diff')return diff(m)
 if(action==='ack'){m.ack={...m.ack,...Object.fromEntries(affected(m).map(k=>[k,last(k)]))};return done('属主已复核知识变更，原口径不变','history')}
 if(action==='resolve')return rhModal('核对统计口径',`<p>本卡统计 15 日办结率，消保考核中的 10 个工作日另行评价。两套标准不可混用。</p><p>模拟由消保岗确认批次与观察窗，保留原有指标名称。</p>`,act('确认分列并重新评测','resolved',id,'rh-btn primary'))
 if(action==='resolved'){m.issue='';m.note='消保岗确认 15 日口径单独统计';m.tested=false;return done('冲突已处理，请重新评测')}
 if(action==='test'||action==='repair'){
  if(missing(m).length)return toast('请先完成发布前检查')
  if(action==='repair')m.alias+='、新单期交、期缴新单'
  m.tested=true;m.testTime=MC.iso()
  const kinds=[/总|本期|本月|多少|合计|汇总|本年/,/拆|各|分项|分组|分布|按/,/环比|同比|去年|变化|对比|上期|比较|上月/,/计算|定义|口径|公式|范围|排除|包含|怎么/,/权限|明细|其他|别的|越权|逐笔|无权|授权/]
  m.failed=m.evals.flatMap((x,i)=>kinds[i]?.test(x)?[]:[i])
  if(m.idx==='L1.01'&&!m.alias.includes('期缴新单')&&!m.failed.includes(3))m.failed.push(3)
  return done(m.failed.length?'请核对未通过的问题类别':action==='repair'?'已补齐同义词，模拟复测通过':'模拟评测通过，已记录五类测试')
 }
 if(action==='return')return rhModal('退回修改','<label class="mx-field">退回意见<textarea id="mx-reason" rows="3">请核对统计范围及相同批次的报表取值。</textarea></label>',act('确认退回','returned',id,'rh-btn primary'))
 if(action==='returned'){
  m.returnReason=$('#mx-reason').value.trim();if(!m.returnReason)return toast('请填写退回意见')
  m.status='draft';m.tested=false;return done('退回修改 · '+m.returnReason)
 }
 if(missing(m).length||m.failed?.length||!m.tested||m.issue)return toast('仍有未通过的发布前检查')
 if(action==='submit'&&m.status==='draft'){m.status='pending';return done('已提交业务属主签认')}
 if(m.status!=='pending')return
 if(action==='sign')return rhModal('业务属主签认',`<p>${h(m.name)}　${h(m.version)}</p>${rows([['签认岗位',m.steward],['业务定义',m.def],['生效日期',m.effective],['对账值',sample(m)],['评测结果','5 / 5 通过']])}<label class="mx-field">签认意见（选填）<textarea id="mx-signature" rows="2" maxlength="160"></textarea></label><p>模拟签认后，本机问数将使用此版本，历史口径可在版本记录中查看。</p>`,act('确认签认并发布','publish',id,'rh-btn primary'))
 if(action==='publish'){m.approval=$('#mx-signature').value.trim();modal.close();MC.release(m);go(sub(m,'history'));toast('已发布，数据服务已切换到签认版本')}
}
document.addEventListener('input',e=>{if(e.target.id==='rhmt-q')refresh({q:e.target.value})})
document.addEventListener('change',e=>{if(e.target.matches('.mx-filter [data-filter]'))refresh({[e.target.dataset.filter]:e.target.value})})
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-mt],[data-mx],#rh-modal [data-go]')
 if(!b)return
 if(b.dataset.go){$('#rh-modal')?.close();return}
 if(b.dataset.mx)return respond(b)
 run(b.dataset.mt,b.dataset.id)
})
})()

