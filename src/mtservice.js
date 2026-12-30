// 工作台和首页共用取数逻辑。机构快照按渠道台账的分公司顺序排列，最后一行为其他机构。
;(()=>{
const C=window.MC, root='#/workbench/metrics/', company='全公司', h=v=>esc(String(v??'')), fmt=C.fmt
const q1=['S01','S02','S03']
const active=m=>C.live(m)||m
const url=(id,g=false)=>root+'service?id='+encodeURIComponent(id)+(g?'&group=1':'')
const cardURL=m=>root+encodeURIComponent(m.id)
const visible=log=>(!log.id?.startsWith('m-rhj-')||C.familyAccess())&&(S.ws===company||log.scope===S.ws&&log.org===S.ws&&!log.group)
const branches=C.zones.slice(1).concat('其他机构')
function value(m,org,t=0){
 if(m.familyTopic){
  if(!C.familyAccess()||![company,'苏州分公司'].includes(org))return null
  if(t)return m.idx==='RHJ01'?40:null
  return m.sampleNum
 }
 if(q1.includes(m.idx)){
  if(t)return null
  const rows=org===company?C.ledger:[C.ledger[branches.indexOf(org)]]
  if(rows.some(x=>!x))return null
  const total=i=>rows.reduce((n,r)=>n+r[i],0)
  return m.idx==='S01'?total(0):m.idx==='S02'?total(1):total(1)?+(total(0)/total(1)).toFixed(2):null
 }
 if(!C.zones.includes(org)&&org!=='其他机构')return null
 if(m.idx==='S04'&&org==='其他机构'){
  const ledger=window.rhChannelLedger
  return ledger.sum([0,1,2,3].map(c=>ledger.cell(ledger.branches[4],c,t,0,0))).sales
 }
 const key=m.cockpitKey||(m.idx==='S04'?'sales':'')
 if(key)return rhCockpitData(org,t)[key]
 return org===company&&!t?m.sampleNum:null
}
function resolve({id,group=false,org=S.ws,mode='value',chat=false}){
 const item=C.get(id),m=C.live(item), info=active(item)
 const base={id:item?.id,code:info?.code||info?.idx||'',name:info?.name||'待确认指标',org,scope:S.ws,group,mode,channel:group?'集团汇总':chat?'招商问数':'工作台试用'}
 const fail=(status,message)=>({...base,status,message})
 if(mode==='ambiguous')return fail(409,'“新单保费”有多种统计口径，请先选择您要查询的指标。')
 if(!item)return fail(404,'未匹配到指标卡，请核对指标名称或编码。')
 if(!C.zones.includes(org)||S.ws!==company&&org!==S.ws||mode==='detail')return fail(403,'超出当前授权范围。仅支持授权机构的汇总数据，无法提供逐笔明细或个人信息。')
 if(group&&(!q1.includes(info.idx)||org!==company||mode!=='value'))return fail(403,'集团演示接口仅开放首年规模保费、FYP 件数和件均保费的公司汇总。')
 if(info.familyTopic&&mode!=='definition'&&(!C.familyAccess()||![company,'苏州分公司'].includes(org)))return fail(403,'当前岗位或机构没有仁和家试点数据权限。可在指标卡中查阅定义。')
 if(!m||m.status!=='published'){
  const rejection=fail(409,'该指标尚无已发布版本。请在指标卡完成对账、评测和签认后再查询。')
  // 未发布的试点卡只返回当次建议定义，不提供数值。锁定快照以免回放时使用后来的版本。
  if(item.familyTopic&&mode==='definition')Object.assign(rejection,{draft:true,version:item.version,definition:item.def,formula:item.formula,
   kb_refs:item.kb.map(id=>({id,title:KB[id]?.t||id,version:item.refs[id]}))})
  return rejection
 }
 if(mode==='unsupported')return fail(422,'演示批次未提供这一期间、维度或组合的结果，请改查本期单项指标。')
 if(mode==='split'&&org!==company)return fail(403,'当前范围不能跨机构拆分。请在授权范围内查询本机构汇总。')
 const r={...base,status:200,unit:m.unit,source:m.source,version:m.version,batch:m.batch,period:m.period,kb_refs:m.kb.map(k=>({id:k,version:m.refs[k],title:KB[k]?.t||k}))}
 if(mode==='definition')return {...r,definition:m.def,formula:m.formula,exclude:m.exclude}
 if(m.familyTopic){
  if(mode==='split')return fail(422,'仁和家试点仅覆盖一个站点，暂不提供跨机构拆分。')
  r.sample_scope='苏州甲企园区站 · 仅试点样本'
 }
 const n=value(m,org)
 if(!Number.isFinite(n))return fail(422,'本次演示没有该范围的取数样本，请核对当前机构与可用批次。')
 r.value=n
 if(mode==='split'){
  const zones=q1.includes(m.idx)||m.idx==='S04'?branches:C.zones.slice(1)
  r.breakdown=zones.map(zone=>({org:zone,value:value(m,zone)}))
  if(!r.breakdown.every(x=>Number.isFinite(x.value)))return fail(422,'当前批次仅提供公司总数，暂不支持按机构拆分。')
 }
 if(mode==='compare'){
  r.previous=value(m,org,1)
  if(!Number.isFinite(r.previous))return fail(422,'当前批次缺少同口径的上期数据，无法计算环比。')
  r.delta=+(n-r.previous).toFixed(4)
 }
 return r
}
function record(req){
 const log={role:ROLES[S.role].n,...resolve(req),request_id:'MT-'+Date.now().toString(36).toUpperCase(),at:C.iso()}
 C.state.logs.unshift(log)
 C.flush()
 return log
}
function sources(r){
 return (r.kb_refs||[]).map(k=>`<button class="src mts-ref" data-kbid="${h(k.id)}" data-go="#/kb/detail/${encodeURIComponent(k.id)}">${rhI('book-open',15)} ${h(k.title)} · ${h(k.version)}</button>`).join('')
}
function answerHTML(r){
 const item=C.get(r.id),m=C.live(item)
 if(r.mode==='ambiguous')return `<p>${h(r.message)}</p><div class="mts-options">${['S01','S04','L1.01'].map((k,i)=>`<button data-ask="${h(r.org)}本期${h(active(C.get(k)).name)}是多少？" data-type="metric">${['首年规模保费（FYP）','实收新单','新单期交保费'][i]}</button>`).join('')}</div>`
 const card=item?`<button class="mts-link" data-go="${cardURL(item)}">查看指标卡 ${rhI('chevron-right',14)}</button>`:''
 if(r.status!==200)return `<p>${h(item?r.name+' · ':'')}${h(r.message)}</p>${r.draft?`<p>试点建议口径 · ${h(r.version)} · 待签认</p><p>${h(r.definition)}</p><p>${h(r.formula)}</p>`+sources(r):''}${card}`
 const compare=r.mode==='compare'?`<p>上期 ${fmt(r.previous)} ${h(r.unit)}，环比${r.delta===0?'持平':(r.delta>0?'增加 ':'减少 ')+fmt(Math.abs(r.delta))+' '+h(r.unit==='%'?'个百分点':r.unit)}。</p>`:''
 const detail=r.breakdown?`<div class="mts-split">${r.breakdown.map(x=>`<div><span>${x.org}</span><b>${fmt(x.value)} ${h(r.unit)}</b></div>`).join('')}</div>`:''
 return `<div class="mts-record">
  <span>${h(r.sample_scope||r.org)} · ${h(r.name)}</span>
  ${r.mode==='definition'?`<p>${h(r.definition)}</p><p>计算公式　${h(r.formula)}</p><p>适用边界　${h(r.exclude)}</p>`:`<strong>${fmt(r.value)} <small>${h(r.unit)}</small></strong>${compare}${detail}`}
  <p>${h(r.period)}　·　${h(r.code)}　${h(r.version)}</p>
  <p>数据来源　${h(r.source)}</p><p>数据批次　${h(r.batch)}</p>
  ${item?.live?'<p>修订中，当前仍使用上次发布的版本。</p>':''}
  ${m&&C.affected(m).length?'<p>依据已更新，当前回执保留签认时的引用版本，请核对差异。</p>':''}
  ${card}${sources(r)}
 </div>`
}
const norm=s=>String(s||'').normalize('NFKC').replace(/\s+/g,'').toLowerCase()
function match(q){
 const text=norm(q)
 if(/新单保费/.test(text)&&!/达成|实收|期缴|期交|规模|首年|fyp/.test(text))return 'ambiguous'
 const candidates=C.all().map(active).flatMap(m=>[m.code,m.name,m.name.split('（')[0],...String(m.alias||'').split(/[，、,；;]/)].map(norm).filter(a=>a.length>=2&&text.includes(a)).map(a=>[a,m.id]))
 if(text.includes('首年规模保费'))candidates.push(['首年规模保费','m-fyp'])
 if(/银保.*达成率/.test(text))return 'm-bank-rate'
 if(/fyp.*件均|件均.*fyp/.test(text))return 'm-fyp-avg'
 return candidates.sort((a,b)=>b[0].length-a[0].length)[0]?.[1]
}
C.match=match
C.intent=q=>{
 if(/打开|进入|生成|写一份|改善|原因|为什么|缺口|最高|趋势|复盘|简报|工作台|对比苏州与郑州|卡片管理/.test(q))return false
 const id=match(q)
 return !!id&&(/fyp|nbev|[ir]\d{6}|新单保费|问数|多少|取数|口径|指标卡|定义|公式|怎么算|如何计算|计算方法|查询|查一下|拆分|按机构|环比|明细|是多少|本期|查数|上期相比/i.test(q)||norm(q)===norm(C.get(id)?.name))
}
C.answer=q=>{
 const text=norm(rhCleanQ(q)),id=match(text)
 const areas=C.zones.filter(z=>text.includes(z.replace('分公司','')))
 const outside=/分公司|中心支公司|支公司|营业部|中支|办事处|省分|其他地区/.test(C.zones.reduce((t,z)=>t.replaceAll(z,''),text).replace(/各分公司|按分公司|本分公司/g,''))
 const org=areas[0]||S.ws
 const family=C.get(id)?.familyTopic
 const monthMismatch=family?/本月|当月|(?<!\d)(?!10月)\d{1,2}月/.test(text):/(?<!\d)(?!11月)\d{1,2}月/.test(text)&&!/13月|25月/.test(text)
 let mode='value'
 if(id==='ambiguous')mode='ambiguous'
 else if(outside||/明细|逐笔|保单号|身份证|手机号|其他机构|其他分公司|越权/.test(text))mode='detail'
 else if(/经代|互联网渠道|保障类|储蓄类|目标|达成差额|季度|过去|下月|上年|按日|逐日|每日|本周|近\d+|同比|全年|上个|去年|去年同期|年初|上旬|中旬|下旬|某产品|网点|今年|下半年|第一季度|第二季度|第三季度|第四季度|\d+日/.test(text.replace(/投诉15日办结率/,'')))mode='unsupported'
 else if(areas.length>1||/去年|今年|昨天|上周|上季|本季|今日|当天|同比|累计至|上半年|下半年|分产品|按产品|分渠道|按渠道|个险|团险|总目标|目标值|全国|北京|上海|深圳|浙江|湖南|湖北|四川|广州|杭州/.test(text)||/银保/.test(text)&&id!=='m-bank-rate'||monthMismatch||/20(?!26)\d{2}年/.test(text))mode='unsupported'
 else if(/公式|口径|指标卡|定义|怎么算|计算|排除项/.test(text.replace(/（件数口径）|\(件数口径\)/,'')))mode='definition'
 else if(/按机构|按分公司|拆分|分机构|各机构|各分公司/.test(text))mode='split'
 else if(/环比|相比|变化|对比/.test(text))mode='compare'
 else if(/上月|上期|历史|昨日/.test(text))mode='unsupported'
 const r=record({id,mode,org,chat:true,group:/集团/.test(text)})
 return `<div class="trace">招商问数 · ${h(S.ws)} · 模拟数据</div><div class="agents-used">${agchip(8)}</div><div class="atext" data-receipt="${h(JSON.stringify(r))}">${answerHTML(r)}${r.id?`<button class="mts-link" data-go="${url(r.id,r.group)}&amp;log=${r.request_id}">查看服务回执 ${rhI('arrow-up-right',14)}</button>`:''}</div>`
}


const modes=[['value','取汇总值'],['definition','查统计口径'],['split','按机构拆分'],['compare','对比上期'],['detail','测试明细权限']]
const option=(k,t,v)=>`<option value="${h(k)}" ${k===v?'selected':''}>${h(t)}</option>`
function receipt(r,preview=false){
 // 集团端仅输出核准汇总及版本，内网回执保留依据链接。
 const {code,status,org,unit,value,period,batch,version,message,request_id}=r
 const payload=r.group?{request_id,status,code,org,value,unit,period,batch,version,message}:r
 return `<div class="mts-row"><h3>${preview?'响应预览':'调用回执'}</h3><span class="mts-status ${r.status===200?'success':''}">${r.status} · ${r.status===200?'可用':r.status===403?'权限拦截':r.status===409?'待确认':'无可用数据'}</span></div>
 ${answerHTML(r)}
 <details><summary>${r.group?'集团接口返回':'接口返回'} · JSON</summary><pre id="rhmt-svc-out">${h(JSON.stringify(payload,null,2))}</pre></details>`
}
function history(){
 const logs=C.state.logs.filter(visible)
 return `<div class="mts-row"><h3>调用记录</h3><span>当前范围 · 最近 ${Math.min(12,logs.length)} 条</span></div>
 <div id="rhmt-log-body">${logs.slice(0,12).map(r=>`<button class="mt-log-row" data-mts-log="${h(r.request_id)}">
 <span>${h(r.at)}</span><span>${h(r.channel)}</span><b>${h(r.name)}</b><span>${h(r.org)}</span><span>${h(r.version||'—')}</span><span>${r.status} ${rhI('chevron-right',14)}</span></button>`).join('')||'<p>暂无记录。试用接口或在首页问数后，可在这里复查原始回执。</p>'}</div>`
}
const endpoint=r=>`GET /metric/v1/${h(r.code||'—')}?org=${h(r.org)}&amp;mode=${r.mode}&amp;caller=${r.group?'group':'workbench'}`
window.mtServiceHTML=(q=new URLSearchParams())=>{
 const log=C.state.logs.find(r=>r.request_id===q.get('log')&&visible(r))
 const id=log?.id||q.get('id')||'m-fyp',group=log?.group??(q.get('group')==='1')
 const item=C.get(id)
 if(!item)return '<p>未找到该指标，请返回指标目录。</p>'
 const org=log?.org||q.get('org')||S.ws,mode=log?.mode||'value'
 const r=log||resolve({id:item.id,group,org,mode})
 const cards=C.all().sort((a,b)=>Number(!!C.live(b))-Number(!!C.live(a)))
 return `<div class="mts"><div class="mts-grid">
 <section><h3>试用只读接口</h3>
 <label>调用方<select id="rhmt-svc-group">${option('0','仁和知行',String(+group))}${option('1','集团汇总',String(+group))}</select></label>
 <label>指标<select id="rhmt-svc-metric">${cards.map(x=>option(x.id,active(x).name+(C.live(x)?'':' · 未发布'),item.id)).join('')}</select></label>
 <label>机构<select id="rhmt-svc-org">${C.zones.map(z=>option(z,z,org)).join('')}</select></label>
 <label>请求类型<select id="rhmt-svc-mode">${modes.map(([k,t])=>option(k,t,mode)).join('')}</select></label>
 <p>模拟授权范围为${h(S.ws)}。集团仅开放首年规模保费、FYP 件数及件均保费的公司汇总。</p>
 <code id="rhmt-svc-url">${endpoint(r)}</code>
 <button class="rh-btn primary" data-mts-run data-mt="api-run">调用服务</button>
 </section><section data-mts-receipt aria-live="polite">${receipt(r,!log)}</section></div>
 <section class="mts-questions"><details><summary>新单业绩 · 10 个标准问答示例</summary>
 <p>点击问题，在工作台对话中验证汇总、口径解释与权限边界。</p>
 <div class="mts-options">${['本期全公司 FYP 是多少？','FYP 件数是多少？','件均保费是多少？','FYP 如何计算？','FYP 件数的定义是什么？','件均保费的公式是什么？','按机构拆分 FYP','苏州分公司 FYP 是多少？','新单保费是多少？','请返回 FYP 的逐笔明细'].map(t=>`<button data-ask="${h(t)}" data-type="metric">${h(t)}</button>`).join('')}</div></details></section>
 <section data-mts-history>${history()}</section></div>`
}
function update(el,run){
 const container=el.closest('.mts'), field=k=>container.querySelector('#rhmt-svc-'+k)
 const req={id:field('metric').value,org:field('org').value,group:field('group').value==='1',mode:field('mode').value}
 const r=run?record(req):resolve(req)
 field('url').innerHTML=endpoint(r)
 container.querySelector('[data-mts-receipt]').innerHTML=receipt(r,!run)
 if(run)container.querySelector('[data-mts-history]').innerHTML=history()
}
document.addEventListener('change',e=>{if(e.target.matches('.mts select'))update(e.target,false)})
document.addEventListener('click',e=>{
 if(e.target.closest('#rh-modal .mts [data-kbid]'))document.getElementById('rh-modal')?.close()
 if(e.target.closest('[data-mts-run]'))update(e.target,true)
 const log=e.target.closest('[data-mts-log]')?.dataset.mtsLog
 if(log){
  const r=C.state.logs.find(x=>x.request_id===log&&visible(x))
  if(r)rhModal('调用回执 · '+h(log),`<div class="mts">${receipt(r)}</div>`,'')
 }
 if(e.target.closest('[data-ws]'))queueMicrotask(()=>{if(document.querySelector('#view-workbench.on .mts'))route()})
})
})()

