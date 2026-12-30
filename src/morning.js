// 11 月 17 至 25 日的日结样本，和经营分析中的 10 月财务月结分开。
const rhMorning=(()=>{
 const I=rhI, route='#/home/morning',issue='2026-11-26',scope='苏州 · 甲企园区站'
 const readKey=()=>'morning.read.'+S.ws+'.'+issue
 const unread=()=>!rhLoad(readKey(),false)
 const markRead=()=>{if(unread())rhSave(readKey(),true)}
 const pilot=()=>rhJob()==='mgr'&&rhFamScope()
 const short=x=>String(x).replace(/。$/,'')
 const fmt=n=>Number(n.toFixed(2)).toLocaleString('zh-CN',{maximumFractionDigits:2})
 const dayName=d=>'日一二三四五六'[(d-1)%7]
 const series=[
 // 日，员工登录，需求，可约，周末无号，附近无网点，支付，线上月累计，线下月累计，人工时/千条，错配件/千条
 [17,901,100,82,8,6,49,29900,28700,89,11],
 [18,946,100,85,6,5,53,31000,30200,86,10],
 [19,923,100,84,7,6,50,32600,32300,90,12],
 [20,965,100,82,8,7,50,33900,34200,87,10],
 [21,870,100,80,9,6,47,35300,35400,89,12],
 [22,820,100,82,8,6,48,36200,36500,86,11],
 [23,990,100,86,7,4,53,37500,39500,84,10],
 [24,1040,100,84,8,5,52,38900,41600,82,10],
 [25,1120,125,95,18,7,58,40800,44200,78,9]
 ].map(([day,login,need,slots,lost,area,paid,online,offline,hours,wrong])=>({
  day,login,rate:login/100,need,slots,lost,area,paid,online,offline,hours,wrong,
  match:100*slots/need,unmet:need-slots,rev:online+offline
 }))
 const topics=[['login','员工日登录率','rate','%'],['supply','需求匹配率','match','%'],['station','驿站本月收入','rev','元'],['ai','每千条人工工时','hours','小时']]
 const dateHref=(d,k)=>route+'?day='+d+'&topic='+k
 function make(d){
  const end=d-17,x=series[end-1],prev=series[end-2],hist=series.slice(end-7,end)
  const price=x.unmet-x.lost-x.area,change=x.lost-prev.lost,remaining=100000-x.rev
  const delta=(v,u)=>v===0?'持平':(v<0?'减少 ':'增加 ')+fmt(Math.abs(v))+' '+u
  const story={
   supply:{
    title:'周末体检缺号，'+x.lost+' 条需求未匹配',
    text:'体检加项的 '+x.need+' 条自费需求中，'+x.slots+' 条能预约，匹配率从 '+prev.match+'% 降至 '+x.match+'%。因周末无号未能匹配的需求比前一天多 '+change+' 条，占全部未匹配需求的 '+fmt(100*x.lost/x.unmet)+'%。',
    trend:'周末无号需求',field:'lost',unit:'条',why:'周末无号对匹配率影响多大？',
    answer:'未匹配的 '+x.unmet+' 条中，周末无号 '+x.lost+' 条，附近无网点 '+x.area+' 条，价格不符 '+price+' 条。若只解决周末缺号，且这些客户仍愿意预约，匹配率最多可升至 '+fmt((x.slots+x.lost)*100/x.need)+'%。能否转成收入还要看支付和实际履约。',
    action:'先确认客户还需要哪些时段，再请供应商报出可增加的名额与排班费。先看现有班次能否调剂，暂不承诺采购。',
    source:'服务需求单、供应商排班和支付流水',calculation:'匹配率 = '+x.slots+' 条有可约服务的需求 ÷ '+x.need+' 条有效需求 = '+x.match+'%。按客户、服务和预约周期去重，未匹配按首要原因归类。已有 '+x.paid+' 单支付，履约后才确认收入。',
    ref:'match',label:'核实周末名额'
   },
   login:{
    title:'员工日登录率升至 '+fmt(x.rate)+'%，多了 '+(x.login-prev.login)+' 人登录',
    text:'甲企业白名单保持 10,000 人。当日登录 '+fmt(x.login)+' 人，较前一天增加 '+fmt(x.rate-prev.rate)+' 个百分点。家属登录单独统计。',
    trend:'员工日登录率',field:'rate',unit:'%',why:'日登录上升，能说明月度活跃改善吗？',
    answer:'同一员工在不同日期会重复出现。月登录率需要按月重新去重。上月有 5,000 名员工登录，不能把每日登录人数相加后与它比较。',
    action:'按部门核对登录失败和通知送达情况，再追踪首次登录后 7 天内的服务使用率。',
    source:'甲企员工白名单、登录轨迹',calculation:'日登录率 = '+fmt(x.login)+' 名当日去重登录员工 ÷ 10,000 名有效白名单员工。统一按北京时间自然日统计，不能与按月统计的 R000004 样例混用。',
    ref:'login',label:'查看登录分析'
   },
   station:{
    title:'本月累计收入 '+fmt(x.rev/10000)+' 万元，距保本还差 '+fmt(remaining)+' 元',
    text:'线上确认 '+fmt(x.online)+' 元，线下独立订单确认 '+fmt(x.offline)+' 元。沿用 10 月的成本假设，剩余 '+(30-x.day)+' 天日均还需确认 '+fmt(remaining/(30-x.day))+' 元。',
    trend:'本月累计确认收入',field:'rev',unit:'元',why:'收入增长，驿站已经盈利了吗？',
    answer:'按贡献毛利率 40%、月固定费用 40,000 元估算，保本收入为 100,000 元。当前累计贡献 '+fmt(x.rev*.4)+' 元，尚差 '+fmt(40000-x.rev*.4)+' 元才能覆盖全月固定费用。最终利润以 11 月结算为准。',
    action:'核对月底前可完成的订单和供应商结算价。新的排班费会抬高保本收入，试算时应单独计入。',
    source:'驿站履约台账、线上线下结算汇总',calculation:'自 11 月 1 日起，按履约单号去重。线上下单、线下完成的服务只记线上收入。利润测算沿用 10 月模型，11 月尚未关账。',
    ref:'profit',label:'查看驿站损益'
   },
   ai:{
    title:'每千条需求少用 '+(prev.hours-x.hours)+' 小时，错配'+(x.wrong<prev.wrong?'也在减少':'没有增加'),
    text:'每千条需求人工处理用时从 '+prev.hours+' 小时降至 '+x.hours+' 小时，已计入复核和返工。每千条错配从 '+prev.wrong+' 件变为 '+x.wrong+' 件。',
    trend:'每千条需求人工工时',field:'hours',unit:'小时',why:'少用的人工工时能直接计入利润吗？',
    answer:'工时下降表示释放了处理能力。还要核对人员成本是否实际变化，以及模型与工具费用。和前一天相比，错配件数'+delta(x.wrong-prev.wrong,'件')+'。可先将节省的时间用于回访未匹配客户。',
    action:'抽检周末排班的库存更新时间，对照实际错配原因，确认提效没有牺牲服务质量。',
    source:'运营工时记录、匹配质检抽样',calculation:'按相同任务范围，将人工归类、查询、复核、异常和返工工时折算到每千条需求。质检按同类任务每千条计算，不能仅凭工时推断实际利润。',
    ref:'hours',label:'查看人效分析'
   }
  }
  return {x,prev,hist,story}
 }
 function summary(){
  const p=rhDesk()
  if(!pilot())return p.summary.slice(0,2).join(' ')
  const s=make(26).story.supply
  return scope+' · 11 月 25 日。'+s.title+'。'+s.text+' '+s.action
 }
 function teaser(){
  const line=pilot()?make(26).story.supply.title:short(rhDesk().summary[0])
  return `<button class="rm-teaser" data-go="${route}" aria-label="打开 AI 经营晨报"><b>${I('sunrise',18)}AI 经营晨报</b><span>${esc(line)}</span>${I('arrow-right',16)}</button>`
 }
 function notice(){
  return `<button class="notif rm-notice ${unread()?'':'read'}" data-go="${route}"><div class="ni">${I('sunrise',19)}</div><div><b>AI 经营晨报已生成</b><span>${esc(pilot()?make(26).story.supply.title:short(rhDesk().summary[0]))} · 模拟送达</span></div><span class="tm">08:00</span></button>`
 }
 // A fixed scale includes zero so short movements are not visually exaggerated.
 function chart(hist,s){
  const pts=hist.map(row=>row[s.field]),mx=s.field==='rev'?100000:Math.ceil(Math.max(...pts)*1.13)
  const cx=i=>26+51*i,cy=v=>120-94*v/mx
  const xy=pts.map((v,i)=>cx(i)+','+cy(v)).join(' ')
  const vals=hist.map((row,i)=>row.day+' 日 '+fmt(pts[i])+s.unit)
  return `<figure class="rm-chart"><figcaption><b>${s.trend}</b><span>近 7 日 · ${s.unit}</span></figcaption>
   <svg viewBox="0 0 358 153" role="img" aria-label="${vals.join('，')}">
   <defs><linearGradient id="rm-tint" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".15"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
   ${[28,74,120].map(y=>`<path d="M12 ${y}H346" stroke="#e8e8eb" stroke-dasharray="${y===120?'0':'3 4'}"/>`).join('')}
   <polygon points="26,120 ${xy} 332,120" fill="url(#rm-tint)"/>
   <polyline points="${xy}" stroke="currentColor" stroke-width="2.3" fill="none" stroke-linejoin="round"/>
   ${pts.map((v,i)=>`<g><title>${vals[i]}</title><circle cx="${cx(i)}" cy="${cy(v)}" r="${i===6?4.6:3.2}" fill="${i===6?'currentColor':'white'}" stroke="currentColor" stroke-width="1.8"/>
    <text x="${cx(i)}" y="${cy(v)-12}" text-anchor="middle" font-size="${i===6?15:12.5}" fill="${i===6?'currentColor':'#4c525d'}" font-weight="${i===6?650:450}">${fmt(v)}</text>
    <text x="${cx(i)}" y="141" text-anchor="middle" font-size="12" fill="#67707f">11/${hist[i].day}</text></g>`).join('')}</svg></figure>`
 }
 const link=(href,label,cl='rm-link')=>`<button class="${cl}" data-go="${esc(href)}">${esc(label)} ${I('arrow-right',15)}</button>`
 const control=(id,label,icon,cl='rm-tool')=>`<button type="button" class="${cl}" data-rm="${id}">${icon?I(icon,16):''}${esc(label)}</button>`
 function metrics(d,k,{x,prev}){
  return `<div class="rm-metrics" role="group" aria-label="按经营主题切换晨报">${topics.map(([id,l,f,u])=>{
   const diff=+(x[f]-prev[f]).toFixed(2),sep=f==='rev'?'较上日':'较前一日'
   const change=diff===0?'持平':(diff>0?'+':'−')+fmt(Math.abs(diff))+' '+(u==='%'?'个百分点':u)
   return `<button aria-pressed="${id===k}" data-rm-topic="${id}"><span>${l} ${I('chevron-right',15)}</span><strong>${fmt(x[f])}<small>${u}</small></strong><span>${sep} ${change}</span></button>`
  }).join('')}</div>`
 }
 function paper(d,k,data){
  const {x,story,hist}=data,s=story[k],prior=d!==26
  const pending=rhFamOps.morningTask(issue),core=k==='supply'&&!prior
  const next=core?control('assign',pending?(pending.closed?'查看复查记录':'查看跟进进度'):s.label,pending?'clipboard-list':'plus','rm-main'):link(rhFamURL(k),'查看 10 月复盘','rm-main')
  const response=pending?`<div class="rm-response">${I('clipboard-check',16)}${esc(pending.owner)} · ${esc(pending.due)} 复查　${pending.closed?'已落实 '+Number(pending.actual)+' 个名额，目标 '+Number(pending.target)+' 个'+(pending.actual>=pending.target?'，已达标':'，还差 '+fmt(pending.target-pending.actual)+' 个'):pending.received?'已接单，待复查':'已创建，待接单'}</div>`:''
  return `<div class="rm-hero">
    <div class="rm-lead">
     <div class="rm-eyebrow">${I('sparkles',16)} 仁和家 · ${scope} <span>11 月 ${x.day} 日</span></div>
     <h2>${s.title}</h2>
     <p>${s.text}</p>
     <div class="rm-controls">${control('evidence','数据依据','database','rm-link')}${control('ask','追问 AI','message-circle','rm-link')}</div>
    </div>
    ${chart(hist,s)}
   </div>
   ${metrics(d,k,data)}
   <section class="rm-advice"><div><h3>${prior?'当日建议':'今日建议'}</h3><p>${s.action}</p>${core?response:''}</div>${prior?link(route,'回到今天'):next}</section>
   <section class="rm-explain"><details id="rm-why"><summary>${I('sparkles',16)} ${s.why} ${I('chevron-down',16)}</summary><p>${s.answer}</p>
    <div>${link(rhFamURL(k),'查看 10 月经营复盘')} ${link('#/workbench/metrics/m-rhj-'+s.ref,'查看关联指标卡')}</div></details>
    <details id="rm-proof"><summary>${I('database',16)} 数据来源与计算口径 ${I('chevron-down',16)}</summary>
    <p><b>${s.source}</b>　11 月 ${x.day} 日 23:59 截数，按北京时间统计。</p>
    <p>${s.calculation}</p><p>本期为甲企园区站日运营样本，口径供演示使用。知衡、知典中的月度试点材料仅供参考。</p>
    <div>${link('#/kb/detail/k-mt-rhj-'+k,'查看知典依据')} ${link('#/workbench/metrics/m-rhj-'+s.ref,'查看关联指标卡')}</div></details></section>`
 }
 function general(p,m){
  const [headline,note,label,path]=p.summary
  return `<div class="rm-general"><div class="rm-eyebrow">${I('sparkles',16)}${esc(rhJobName())} · ${esc(S.ws)}<span>岗位摘要</span></div>
   <h2>${esc(short(headline))}</h2><p>${esc(note)}</p>
   <div class="rhb-metrics">${p.metrics.map(rhStat).join('')}</div>
   <section class="rm-advice"><div><h3>今日建议</h3><p>${esc(m.advice)}</p></div>${link(path,label,'rm-main')}</section>
   <section class="rm-explain"><details open><summary>${I('scan-search',16)} 重点解读 ${I('chevron-down',16)}</summary><p>${esc(m.finding)}</p></details>
   <details><summary>${I('database',16)} 数据来源与计算口径 ${I('chevron-down',16)}</summary><p>${esc(m.source)}。${esc(m.basis)}</p></details></section></div>`
 }
 function textFor(d,p,m,data){
  const title='AI 经营晨报　2026 年 11 月 '+d+' 日　08:00　'+rhJobName()+' · '+S.ws+'　模拟数据'
  if(!data)return [title,'',p.summary[0],p.summary[1],...p.metrics.map(([n,v,u])=>n+'　'+v+u),'',m.finding,m.advice,'',m.source,m.basis].join('\n')
  const body=topics.flatMap(([id,n,f,u])=>{
   const a=data.story[id]
   return [n+'　'+fmt(data.x[f])+u+'　前一日 '+fmt(data.prev[f])+u,a.title,a.text,a.answer,a.action,'来源　'+a.source+'。'+a.calculation,'']
  })
  return [title,'仁和家 · '+scope+'　11 月 '+data.x.day+' 日结束时','',...body,'本期数据仅用于苏州甲企园区站的日运营示例，月度复盘单独取数。'].join('\n')
 }
 function reading(d,p,m,data){
  return data?'早上好。今天是 11 月 '+d+' 日。仁和家苏州甲企园区站，'+Object.values(data.story).map(s=>s.title+'。').join('')+'建议'+data.story.supply.action:'早上好。'+p.summary.slice(0,2).join(' ')+m.advice
 }
 let speech
 function stop(){
  if(speech){speech.onend=speech.onerror=null;window.speechSynthesis.cancel();speech=null}
 }
 function narrate(text){
  const synth=window.speechSynthesis
  rhModal('晨会播报稿',`<div class="rm-read"><p>${esc(text)}</p><div class="rm-tools"><button id="rm-play" class="rm-main">${I('volume-2',17)}朗读</button><button id="rm-txt" class="rm-tool">下载播报稿</button></div><p role="status" id="rm-voice">使用设备上的本地中文语音</p></div>`)
  const dlg=$('#rh-modal'),voice=$('#rm-voice'),play=$('#rm-play')
  dlg.addEventListener('close',stop,{once:true})
  $('#rm-txt').onclick=()=>rhDownload('经营晨报-播报稿.txt',text)
  function finish(msg){stop();play.textContent='朗读';voice.textContent=msg}
  play.onclick=()=>{
   if(speech)return finish('已停止朗读')
   const local=synth?.getVoices().find(v=>v.localService&&/^zh[-_]CN/i.test(v.lang))
   if(!local){voice.textContent='设备暂无可用的本地普通话语音，可直接阅读或下载播报稿。';return}
   try{
    speech=new SpeechSynthesisUtterance(text);speech.voice=local;speech.lang=local.lang
    speech.onend=()=>finish('已读完');speech.onerror=()=>finish('本地朗读不可用，可直接下载播报稿。')
    play.textContent='停止朗读';voice.textContent='正在朗读本期经营要点';synth.speak(speech)
   }catch{finish('本地朗读不可用，可直接下载播报稿。')}
  }
  synth?.getVoices()
 }
 function question(d,k){
  return '11 月 '+d+' 日晨报 · '+make(d).story[k].why
 }
 function context(query){
  if(!/晨报/.test(query))return null
  const parts=query.match(/^11 月 (24|25|26) 日晨报 · (.+)$/)
  if(!parts)return null
  const day=+parts[1],data=make(day)
  const key=topics.find(([id])=>data.story[id].why===parts[2])?.[0]
  if(!key)return null
  if(!pilot())return {denied:true}
  const a=data.story[key]
  return {day,key,source:a.source,calc:a.calculation,title:a.title,answer:a.answer,action:a.action}
 }
 function reply(info){
  if(info.denied)return '<div class="atext">当前岗位或机构无法查看该期仁和家试点数据。</div><div class="acts"><button class="act" data-go="#/home/morning">打开当前岗位晨报</button></div>'
  const {day,key,source,calc,title,answer,action}=info
  return `<div class="trace">AI 经营晨报 · 11 月 ${day} 日 · ${scope} · 模拟数据</div><div class="agents-used">${agchip(8)}</div>
   <div class="atext rhb-answer"><b>${esc(title)}</b><p>${esc(answer)}</p><p>${esc(action)}</p>
   <details><summary>依据 · ${esc(source)}</summary><p>${esc(calc)}</p></details></div>
   <div class="acts"><button class="act red" data-go="${dateHref(day,key)}">回到本期晨报</button><button class="act" data-go="${rhFamURL(key)}">查看 10 月复盘</button>
   <button class="act" data-ask="${esc(question(day,key==='station'?'supply':'station'))}" data-type="job">${key==='station'?'追问供需匹配':'追问驿站盈利'}</button></div>`
 }
 function page(q){
  const p=rhDesk(),m=rhBriefModel(p),host=$('#view-home')
  const d=pilot()&&[24,25].includes(+q.get('day'))?+q.get('day'):26
  const data=pilot()?make(d):null
  let k=topics.some(t=>t[0]===q.get('topic'))?q.get('topic'):'supply'
  if(d===26){markRead();updBadge()}
  const plan=rhMorningPlan(),sub=plan?(plan.enabled?'已订阅 · '+plan.label:'订阅已暂停'):'订阅晨报'
  const label=i=>'11 月 '+i+' 日　周'+dayName(i)
  const stamp=data?`<label class="rm-date">${I('calendar-days',16)}<select aria-label="选择晨报日期">${[26,25,24].map(i=>`<option value="${i}" ${d===i?'selected':''}>${label(i)}${i===26?' · 今天':''}</option>`).join('')}</select>${I('chevron-down',14)}</label>`:`<span>${label(d)}</span>`
  const doc=textFor(d,p,m,data)
  host.innerHTML=`<main class="rm-page" aria-label="AI 经营晨报">
   <header class="rm-head"><div class="rm-id"><h1>${I('sunrise',25)} AI 经营晨报</h1>${stamp}</div>
    <div class="rm-tools">${control('read','播报稿','volume-2')}${control('export','导出','download')}${control('subscribe',sub,plan?'calendar-clock':'bell-plus','rm-tool rm-sub')}</div>
   </header>
   <div class="rm-stamp"><span>08:00 生成</span><span>${esc(rhJobName())}</span><span>${esc(S.ws)}</span><span>模拟数据${data?'':' · 随演示进度更新'}</span></div>
   <div id="rm-body">${data?paper(d,k,data):general(p,m)}</div>
   <footer class="rm-footer">${control('save','保存到工作成果','bookmark-plus','rm-link')}${d===26?link('#/home/details','查看今日简报详情'):link(route,'返回本期晨报')}</footer>
  </main>`
  const root=host.querySelector('.rm-page'),date=root.querySelector('.rm-date select')
  if(date)date.onchange=()=>go(dateHref(+date.value,k))
  root.onclick=e=>{
   const btn=e.target.closest('button')
   if(!btn)return
   if(btn.dataset.rmTopic&&data){
    k=btn.dataset.rmTopic
    history.replaceState(null,'',dateHref(d,k))
    root.querySelector('#rm-body').innerHTML=paper(d,k,data)
    root.querySelector('[data-rm-topic="'+k+'"]').focus({preventScroll:true})
    if(innerWidth<640)root.querySelector('.rm-hero').scrollIntoView({block:'start'})
    return
   }
   switch(btn.dataset.rm){
    case 'subscribe':return rhMorningSetup()
    case 'assign':return rhFamOps.fromMorning({issue,title:'核实甲企周末体检名额',max:data.x.lost,memo:'11 月 25 日甲企园区站有 '+data.x.lost+' 条需求因周末无号未匹配。确认客户可接受的时段，核对可调剂名额、供应商报价及预计履约情况，再反馈实际可用名额。'})
    case 'read':return narrate(reading(d,p,m,data))
    case 'export':return rhDownload('AI经营晨报-2026-11-'+d+'-'+rhJobName()+'.txt',doc)
    case 'save':
     rhRecord(rhBy(data?'family':m.board),'AI 经营晨报 · 11 月 '+d+' 日',doc)
     btn.outerHTML=link('#/workbench/results','查看工作成果')
     return
    case 'ask':return ask(question(d,k),'job')
    case 'evidence':{
     const section=root.querySelector('#rm-proof')
     section.open=true;section.querySelector('summary').focus({preventScroll:true});section.scrollIntoView({block:'nearest'});return
    }
   }
  }
 }
 return {page,teaser,notice,unread,markRead,summary,stop,context,reply}
})()
function rhMorningSummary(){return rhMorning.summary()}
