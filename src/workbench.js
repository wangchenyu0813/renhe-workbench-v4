// Studio shell and local library, intentionally integrated into the V2.2 hash router.
VIEWS.workbench='工作台'
GROUP.workbench=GROUP.review='工作台'
// 复用续期工作台的任务入口、权限检查和「继续上次」。
RH_BOARDS.find(b=>b.id==='renew').links.push(['效果验证','impact'])
const RH_MEM=new Map()
function rhSave(k,v){
 const key='rh.studio.v3.'+S.role+'.'+k, val=JSON.stringify(v)
 RH_MEM.set(key,val)
 try{localStorage.setItem(key,val)}catch{toast('浏览器暂时无法保存，修改仅在本页有效')}
}
function rhLoad(k,def){
 const key='rh.studio.v3.'+S.role+'.'+k
 try{const str=RH_MEM.get(key)??localStorage.getItem(key);return str?JSON.parse(str):def}
 catch{return RH_MEM.has(key)?JSON.parse(RH_MEM.get(key)):def}
}
function rhI(name,size=16){
 return `<svg width="${size}" height="${size}" class="rh-svg" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round">${RH_VECTORS[name]||RH_VECTORS['circle']}</svg>`
}
const RH_BOARD_ICONS=['chart-no-axes-combined','blocks','house','scale','headset','bot','shield-check','clipboard-check','gauge','calendar-clock','heart-pulse','book-open']
const rhBoardIcon=img=>RH_BOARD_ICONS[img]||'layout-grid'
const rhArt=img=>`<span class="rh-art" aria-hidden="true">${rhI(rhBoardIcon(img),21)}</span>`
const rhMine=()=>rhLoad('custom',[]),rhAll=()=>[...RH_BOARDS,...rhMine()]
const rhBy=id=>rhAll().find(b=>b.id===id)
const rhFav=()=>rhLoad('stars',{mgr:['insight','channel','product'],channel:['channel','insight','renew'],product:['product','alm','health'],biz:['claims','service','underwrite'],cfg:['agent','knowledge']}[S.role])
const rhLog=()=>rhLoad('records.'+S.ws,[]).map(r=>['claims','underwrite'].includes(r.bid)?{...r,board:rhBy(r.bid).name}:r)
const rhPinned=b=>rhFav().includes(b.id)
const rhState={tab:'explore',cat:'全部分类',query:'',list:false}
const rhTabs={explore:'场景直达',mine:'我的工作台',recent:'最近使用',results:'工作成果'}
const rhHref=id=>'#/workbench'+(id&&id!=='explore'?'/'+id:'')
const rhBtn=(name,ico,key,extra='')=>`<button type="button" class="rh-btn ${extra}" data-rh="${key}" title="${name}" aria-label="${name}">${rhI(ico,16)}<span>${name}</span></button>`
function rhInit(){
 $('.brand').title='仁和知行 · 回到首页'
 $('.brand .mark').innerHTML=rhSeal('nav')
 $('.new').innerHTML=rhI('square-pen',18)+'<span>新对话</span>'
 $('.new').title='新对话 · 回到岗位首页'
 $('#searchInput').placeholder='搜索全部内容'
 $('.search svg').outerHTML=rhI('search',15)
 $('.topbar').insertAdjacentHTML('afterbegin',rhBtn('切换侧栏','panel-left','sidebar','rh-fold'))
 $('.topright').insertAdjacentHTML('afterbegin',`<div id="rh-actions">${rhBtn('导入','import','import')}${rhBtn('创建工作台','plus','create','primary')}</div>`)
 $('.topright [data-act=notifs] svg').outerHTML=rhI('bell',19)
 $('.topright [data-act=help] svg').outerHTML=rhI('map',18)+'<span>产品全景</span>'
 $('.sidebottom [data-act=settings] svg').outerHTML=rhI('settings',16)
 document.body.insertAdjacentHTML('beforeend',`<button id="rh-shade" data-rh="sidebar" aria-label="收起导航"></button><dialog id="rh-modal" aria-labelledby="rh-modal-title"></dialog><input type="file" accept=".json,application/json" id="rh-file" hidden>`)
 $('#rh-modal').onclick=e=>{if(e.target===$('#rh-modal'))$('#rh-modal').close()}
 $('#rh-file').onchange=rhImport
 $('#toast').setAttribute('role','status')
 $('#view-workbench').classList.add('rh')
 $('[data-rh=sidebar]').setAttribute('aria-expanded',innerWidth>1020)
}
function rhShell(v){
 const is=v==='workbench'
 document.body.classList.toggle('rh-active',is)
 document.body.classList.remove('rh-show')
 if($('#rh-modal')?.open)$('#rh-modal').close()
 if(v!=='review')rhState.reviewId=null
 if(!is){rhState.query='';rhState.cat='全部分类'}
}
function rhCrumb(sub){
 if(parseHash().a.join('/')==='renew/impact'){
  const sep=rhI('chevron-right',14)
  $('#crumb').innerHTML=`<button data-go="#/workbench">工作台</button> ${sep} <button data-go="#/workbench/renew">续期管理</button> ${sep} <b>效果验证</b>`
  return
 }
 $('#crumb').innerHTML=sub?`<button data-go="#/workbench">工作台</button> ${rhI('chevron-right',14)} <b>${esc(sub)}</b>`:'<b>场景工作台</b>'
}
function rhReviewCrumb(sub){
 const sep=rhI('chevron-right',14)
 const kind=TASKS.find(t=>t.id===sub)?.ty
 const scene=({claim:'claims',uw:'underwrite',renew:'renew',qc:'service'})[kind]
 const parent=scene?`<button data-go="#/workbench/${scene}">${rhSceneName(scene)}</button> ${sep}`:''
 $('#crumb').innerHTML=`<button data-go="#/workbench">工作台</button> ${sep} ${parent} <button data-go="#/review">审核台</button> ${sub?sep+'<b>'+esc(sub)+'</b>':''}`
}
// Keep the original claims ID for existing stars, history and saved checklists.
function rhListing(b){
 if(b.id==='insight'&&rhHasCockpit())return {...b,name:'经营驾驶舱',entry:'cockpit',desc:'看经营指标、追查异动并跟进改善行动',tags:b.tags+' 经营驾驶舱 经营分析 价值看板',links:[['数据洞察','#/data'],['价值看板','#/value'],['经营分析清单','#/workbench/insight']]}
 if(b.id!=='claims'||!can('review'))return b
 return {...b,name:'智能理赔工作台',entry:'review',desc:'在审核台复核理赔、核保及保全案件',tags:b.tags+' 审核台 理赔审核 审核队列 保全 质检 续期'}
}
const rhEntry=b=>b.entry==='review'?'#/review':rhHref(b.entry||b.id)
function rhSearch(g,hit,hl){
 if(hit('AI 经营晨报')||hit('经营晨报')||hit('仁和家晨报'))g.push(['个人智能体',[`<div class="gi" data-go="#/home/morning"><b>AI 经营晨报</b></div>`]])
 const exact=rhProductMatch($('#searchInput').value)
 const op=rhFamTopic($('#searchInput').value)
 if(op&&rhFamScope())g.push(['仁和家运营',[`<div class="gi" data-go="${rhFamURL(op)}"><b>仁和家 · ${rhFamNames[op]}</b></div>`]])
 const cards=window.MC?.all().filter(m=>[m.name,m.alias,m.code,m.idx].some(v=>v&&hit(v))).slice(0,5)
 if(cards?.length)g.push(['指标卡',cards.map(m=>`<div class="gi" data-go="#/workbench/metrics/${esc(m.id)}"><span class="gt">${esc(m.idx||m.code)}</span><b>${hl(m.name)}</b></div>`)])
 const direct=exact&&exact!=='@map'&&rhShowMenu(exact)
 const pages=new Map()
 if(direct)pages.set(exact,rhProductTitle(exact))
 for(const [key,name] of rhNavigation().flatMap(section=>section[1])){
  if(!pages.has(key)&&rhShowMenu(key)&&(hit(name)||VIEWCMD.some(([term,path])=>path===key&&hit(term))))pages.set(key,name)
 }
 for(const [name,key] of rhProductList()){
  if(key!=='@map'&&!pages.has(key)&&hit(name)&&rhShowMenu(key))pages.set(key,rhProductTitle(key))
 }
 if(pages.size||exact==='@map')g.unshift(['产品与功能',[
  ...(exact==='@map'?['<div class="gi" data-act="help"><b>产品全景</b></div>']:[]),
  ...[...pages].slice(0,6).map(([key,name])=>'<div class="gi" data-go="#/'+key+'"><b>'+hl(name)+'</b></div>')
 ]])

 const items=rhAll().map(rhListing).filter(b=>!pages.has(rhEntry(b).slice(2))&&(hit(b.name)||hit(b.desc)||hit(b.tags))).slice(0,4)
 if(items.length)g.push(['工作台',items.map(b=>`<div class="gi" data-go="${rhEntry(b)}"><span class="gt">${b.cat}</span><b>${hl(b.name)}</b></div>`)])
}
function rhStar(b,full=false){
 const on=rhPinned(b),label=on?'取消收藏':'收藏'
 return `<button class="rh-star ${on?'is-star':''} ${full?'rh-btn':''}" aria-pressed="${on}" data-rh="star" data-id="${b.id}" aria-label="${label+esc(b.name)}" title="${label}">${rhI('star',full?16:18)}${full?(on?'已收藏':'收藏'):''}</button>`
}
function rhSearchRank(b,words){
 if(!words)return 1
 if(rhIntent(words)?.b.id===b.id)return 140
 const text=[b.name,b.tags,b.desc,b.cat,...b.links.map(t=>t[0]),...b.agents.map(i=>AGENTS[i].n)].join(' ').toLowerCase()
 const q=words.toLowerCase().replace(/\s/g,'')
 if(text.includes(q))return b.name.includes(q)?120:80
 if(q.length===1)return 0
 let score=0
 for(let i=0;i<q.length-1;i++){
  const p=q.slice(i,i+2)
  if(['工作','作台','分析','一下','帮我','情况','查看','设计'].includes(p))continue
  if(b.name.includes(p))score+=8
  if(text.includes(p))score+=3
 }
 return score
}
function rhMatches(){
 let bs=rhAll()
 const {tab,cat,query}=rhState
 const ids=tab==='mine'?[...rhMine().map(b=>b.id),...rhFav()]:tab==='recent'?rhLoad('recent',[]):null
 if(ids)bs=[...new Set(ids)].map(id=>bs.find(b=>b.id===id)).filter(Boolean)
 else if(!query){
  const priorities={mgr:RH_SCENES,channel:['channel','insight','renew','family'],product:['product','health','alm','family'],biz:['claims','family','service','underwrite','renew'],cfg:['agent','knowledge','service']}[S.role]
  bs=[...priorities.map(rhBy),...RH_BOARDS.filter(x=>!priorities.includes(x.id))]
 }
 return bs.map(rhListing).filter(b=>cat==='全部分类'||cat===b.cat).map(b=>[b,rhSearchRank(b,query)]).filter(r=>r[1]).sort((a,b)=>b[1]-a[1]).map(r=>r[0])
}
function rhCard(b){
 const actions=b.entry==='review'?[['审核台 · '+leftN()+' 件','#/review'],['理赔作业清单','#/workbench/claims']]:b.links.filter(a=>rhAllowed(rhDest(b,a))).slice(0,2)
 return `<article class="rh-tile" data-board="${b.entry||b.id}">
  <button class="rh-open" data-go="${rhEntry(b)}" aria-label="进入${esc(b.name)}">${rhArt(b.img)}
   <span class="rh-cardtitle"><strong>${esc(b.custom?b.name:b.name.replace(/工作台$/,''))}</strong><span>${esc(b.desc)}</span></span></button>
  ${rhStar(b)}
  <div class="rh-quick">${actions.map(a=>`<button data-go="${rhDest(b,a)}" data-rh-visit="${b.id}">${esc(a[0])}</button>`).join('')}
  <button class="rh-enter" data-go="${rhEntry(b)}" aria-label="打开${esc(b.name)}">${rhI('arrow-right',16)}</button></div>
 </article>`
}
function rhEmpty(title,msg,btn=true){
 return `<div class="rh-nothing">${rhI('folder-open',32)}<b>${title}</b><p>${msg}</p>${btn?'<button class="rh-btn" data-rh="reset">浏览推荐工作台</button>':''}</div>`
}
function rhRefresh(){
 const box=$('#rh-cards')
 if(!box)return
 const {tab,list,query}=rhState
 if(tab==='results'){
  const rows=rhLog().filter(x=>[x.title,x.body,x.board].join(' ').includes(query))
  box.innerHTML=(query?'':rhFollowHTML())+(rows.length?`<div class="rh-results">${rows.map(r=>`<button class="rh-line" data-rh="read" data-id="${r.id}">${rhArt(r.img)}<span><b>${esc(r.title)}</b><small>${esc(r.board)}　·　${esc(r.scope)}　·　${r.date}</small></span>${rhI('chevron-right',18)}</button>`).join('')}</div>`:rhEmpty(query?'没有匹配的成果':'还没有工作成果',query?'试试其他关键词。':'当前范围为'+S.ws+'。保存的简报、方案和工作记录会显示在这里。'))
  return
 }
 const boards=rhMatches()
 const target=rhIntent(query)
 box.innerHTML=(query&&target&&boards[0]?.id===target.b.id?`<div class="rh-resume"><button data-go="${target.href}">${rhI('sparkles')} <span>推荐任务</span> <strong>${target.b.name} · ${target.link[0]}</strong>${rhI('arrow-right',15)}</button></div>`:tab==='explore'&&!query&&rhState.cat==='全部分类'?rhResume():'')+(query?`<div class="rh-hits">找到 ${boards.length} 个工作台 <button data-rh="clear">清除搜索 ${rhI('x',13)}</button></div>`:'')+(boards.length?`<div class="rh-grid ${list?'rh-list':''}">${boards.map(rhCard).join('')}</div>`:rhEmpty(query?'没有匹配的工作台':tab==='recent'?'还没有使用记录':'暂无工作台',query?'换个关键词，或把问题交给个人智能体。':tab==='mine'?'点击星标收藏工作台，或创建自己的工作台。':'进入工作台后，可以从这里继续。'))+(query?`<button class="rh-askelse" data-rh="ask">${rhI('sparkles')}向个人智能体提问「${esc(query.slice(0,56))}」${rhI('arrow-right')}</button>`:'')
}
function rhLibrary(tab){
 const isResults=tab==='results'
 rhState.tab=tab;rhState.list=rhLoad('layout',false)
 const presets={channel:[['查看银保差异','channel/diagnose?c=0'],['跟进整改','channel/action'],['经营驾驶舱','cockpit']],product:[['洞察家庭需求','product/need'],['设计服务方案','product/design'],['核对联合评审','product/review']],mgr:[['对比渠道效能','channel/compare'],['设计家庭保障方案','product/design'],['复核理赔案件','@review/T-2611-0081']],biz:[['复核理赔案件','@review/T-2611-0081'],['核对材料清单','@kb/ask/tpl/claim'],['跟进家庭服务','family']],cfg:[['查看员工监控','@platform/monitor'],['复测团险保全','@builder/B6/5'],['审核知识','@kb/gov/review']]}[S.role]
 $('#view-workbench').innerHTML=`<div class="rh-container rh-directory"><section class="rh-hero" aria-label="查找工作台和任务">
 <form id="rh-finder">${rhI('search',18)}<input id="rh-q" value="${esc(rhState.query)}" autocomplete="off" maxlength="110" aria-label="搜索工作台或任务" placeholder="${isResults?'搜索工作成果':tab==='mine'?'搜索我的工作台':tab==='recent'?'搜索最近用过的工作台':'搜索工作台，或描述你想完成的任务'}"><button title="查找并打开" aria-label="查找并打开">${rhI('corner-down-left',16)}</button></form>
 <div class="rh-suggest"><span>快捷任务</span>${presets.map(([t,h])=>`<button data-go="${h.startsWith('@')?'#/'+h.slice(1):rhHref(h)}">${t}</button>`).join('')}</div>
 </section>
 <div class="rh-tools"><div class="rh-tabs">${Object.entries(rhTabs).map(([k,n])=>`<button data-go="${rhHref(k)}" class="${tab===k?'selected':''}" aria-pressed="${tab===k}">${n}</button>`).join('')}</div>
 ${isResults?`<span class="rh-scope">${rhI('hard-drive',15)}${S.ws} · 本地保存</span>`:`<div class="rh-options">
 <label>${rhI('list-filter',16)}<select aria-label="工作台分类" id="rh-category">${['全部分类',...new Set(rhAll().map(b=>b.cat))].map(t=>`<option ${rhState.cat===t?'selected':''}>${t}</option>`).join('')}</select>${rhI('chevron-down',14)}</label>
 <div class="rh-modes">${[['layout-grid','网格'],['list','列表']].map(([ic,n],i)=>`<button data-rh="mode" data-id="${i}" aria-pressed="${Number(rhState.list)===i}" title="${n}视图" aria-label="${n}视图">${rhI(ic,17)}</button>`).join('')}</div></div>`}
 </div><div id="rh-cards" aria-live="polite"></div>
 <div class="rh-footer">${rhI('shield-check',14)}本地演示 · 仅使用模拟数据，关键业务由授权人员复核</div></div>`
 const input=$('#rh-q')
 input.oninput=()=>{rhState.query=input.value.trim();rhRefresh()}
 $('#rh-finder').onsubmit=e=>{
  e.preventDefault()
  if(!rhState.query)return input.focus()
  if(isResults)return $('#rh-cards [data-rh=read]')?.click()
  const b=rhMatches()[0]
  if(!b)return rhAsk()
  const q=rhState.query
  const suggested=rhIntent(q)
  if(suggested?.b.id===b.id){rhVisit(b.id);return go(suggested.href)}
  const link=b.links.find(a=>q.includes(a[0])&&rhAllowed(rhDest(b,a)))
  rhVisit(b.id);go(link?rhDest(b,link):rhEntry(b))
 }
 if(!isResults)$('#rh-category').onchange=e=>{rhState.cat=e.target.value;rhRefresh()}
 rhRefresh()
}
function rhAsk(){if(rhState.query)go('#/chat?q='+encodeURIComponent(rhState.query))}
function rhVisit(id){
 rhSave('recent',[id,...rhLoad('recent',[]).filter(x=>x!==id)].slice(0,50))
}
function rhRecord(b,title,body){
 const r={id:'r'+Date.now(),bid:b.id,img:b.img,board:b.name,scope:S.ws,path:location.hash,date:new Date().toLocaleString('zh-CN',{hour12:false}),title,body}
 rhSave('records.'+S.ws,[r,...rhLog()])
 const n=$('#rh-num');if(n)n.textContent=rhLog().length
 toast('已保存至工作成果　<button class="rh-toast-link" data-rh="read" data-id="'+r.id+'">查看 →</button>')
}
R.workbench=([id,step,ref],filters)=>{
 if(id==='cockpit'){
   if(!rhHasCockpit()){$('#view-workbench').innerHTML=guardHTML('cockpit','经营驾驶舱');return '经营驾驶舱'}
   rhVisit('insight');rhState.query='';rhSave('resume.'+S.ws,{id:'insight',cockpit:true})
   $('#view-workbench').innerHTML=rhCockpit()
   return '经营驾驶舱'
 }
 const b=rhBy(id)
 if(!b){
   const tab=Object.hasOwn(rhTabs,id)?id:'explore'
   if(tab!==rhState.tab){rhState.query='';rhState.cat='全部分类'}
   rhLibrary(tab)
   return null
 }
 rhVisit(id)
 rhState.query=''
 if(id==='renew'&&step==='impact'){
   rhState.helper=null
   rhSave('resume.'+S.ws,{id,step})
   $('#view-workbench').innerHTML=`<div class="rh-container rp-work">${window.rhPilotHTML()}</div>`
   return '续期管理 · 效果验证'
 }
 $('#view-workbench').innerHTML=`<div class="rh-container rh-detail">
 <div class="rh-heading"><button class="rh-back" data-go="${rhHref(rhState.tab)}" aria-label="返回工作台" title="返回工作台">${rhI('arrow-left',21)}</button>${rhArt(b.img)}
 <div><h1>${esc(b.name)}</h1><p>${esc(b.desc)}</p></div>
 <div class="rh-head-actions">${!b.job&&!b.custom?`<button class="rh-btn rh-ai" data-rh="assist" data-id="${id}">${rhI("sparkles")}问智能体</button>`:""}${rhStar(b,true)}<button class="rh-btn" data-go="#/workbench/results">${rhI('folder-open')}工作成果 <span id="rh-num">${rhLog().length}</span></button>
 <button class="rh-btn" title="更多操作" aria-label="更多操作" data-rh="more" data-id="${id}">${rhI('ellipsis',18)}</button></div></div>
 <div id="rh-work"></div></div>`
 let stage=step,first=true
 rhState.helper=null
 const move=key=>{
   if((first&&filters?.toString())||(!first&&key!==stage))history.replaceState(null,'',rhHref(id)+'/'+key)
   stage=key;first=false
   rhSave('resume.'+S.ws,{id,step:key})
 }
 if(b.job||b.custom)move(null)
 const ctx={role:S.role,scope:S.ws,step,ref,filters,stage:move,assist:fn=>rhState.helper=fn,save:rhSave,load:rhLoad,record:(t,txt)=>rhRecord(b,t,txt),go,toast:s=>toast(esc(s)),icon:rhI}
 const fam=id==='family'&&(step==='ops'||(!step&&rhFamScope()))
 if(fam){
   const topic=Object.hasOwn(rhFamNames,ref)?ref:'overview'
   if(rhFamScope()){
     rhSave('resume.'+S.ws,{id,step:'ops/overview',topic})
     $('#rh-work').closest('.rh-container').querySelector('h1+p').textContent='苏州甲企园区站 · 2026 年 10 月 · 模拟数据'
   }else $('.rh-head-actions .rh-ai')?.remove()
   rhFamOps.render($('#rh-work'),ctx,b)
   return '仁和家运营 · '+rhFamNames[topic]
 }
 const renderer={channel:window.rhChannel,product:window.rhProduct,alm:window.rhAlm,family:window.rhFamily}[id]||rhGeneric
 renderer($('#rh-work'),ctx,b)
 return b.name
}

function rhModal(title,html,foot=''){
 const d=$('#rh-modal')
 d.innerHTML=`<div class="rh-dialog"><div class="rh-row"><h2 id="rh-modal-title">${esc(title)}</h2><button type="button" aria-label="关闭" data-rh="dismiss">${rhI('x',20)}</button></div>${html}${foot?'<div class="rh-row rh-end">'+foot+'</div>':''}</div>`
 if(!d.open)d.showModal()
 d.scrollTop=0
}
function rhDownload(name,content,type='text/plain'){
 const url=URL.createObjectURL(new Blob([content],{type:type+';charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download=name.replace(/[\\/:*?"<>|]/g,'-');a.click()
 setTimeout(()=>URL.revokeObjectURL(url),3000)
}
function rhRead(id){
 const r=rhLog().find(r=>r.id===id);if(!r)return
 const meta=[r.board,r.scope,r.date,'模拟记录'].join(' · ')
 rhModal(r.title,`<p class="rh-caption">${esc(meta)}</p><pre>${esc(r.body)}</pre>`,`<button class="rh-btn" id="rh-export">${rhI('download')}下载记录</button>${rhBy(r.bid)?`<button class="rh-btn primary" data-go="${esc(r.path||rhHref(r.bid))}">返回对应工作台</button>`:''}`)
 $('#rh-export').onclick=()=>rhDownload(r.title+'.txt',[r.title,meta,r.body].join('\n\n'))
}
function rhMore(b){
 rhModal(b.name,`<div class="rh-boxmenu">
 <button data-rh="copy" data-id="${b.id}">${rhI('copy')}复制为我的工作台</button>
 ${b.custom?`<button data-rh="edit" data-id="${b.id}">${rhI('pencil')}编辑配置</button>`:''}
 <button data-rh="export" data-id="${b.id}">${rhI('download')}导出工作台配置</button>
 ${b.custom?`<button class="rh-danger" data-rh="remove" data-id="${b.id}">${rhI('trash-2')}删除工作台</button>`:''}</div>
 <p class="rh-caption">配置包含图标、名称、说明、快捷任务和协作员工。复制或导入后可自由组合，不包含工作数据和业务权限。</p>`)
}
const rhCatalog=()=>rhEntries().filter((x,i,a)=>rhAllowed(x.href)&&a.findIndex(y=>y.href===x.href)===i)
function rhEdit(base,mode='create'){
 const editing=mode==='edit', entries=rhCatalog()
 const selected=(base?.links||[]).map(a=>rhDest(base,a))
 entries.sort((a,b)=>{const rank=x=>selected.includes(x.href)?selected.indexOf(x.href):100;return rank(a)-rank(b)})
 const label={edit:'编辑工作台',create:'创建工作台',copy:'复制为个人工作台',import:'确认导入配置'}[mode]
 const title=(base?.name||'').replace(/工作台$/,'')+(mode==='copy'?'副本':'')
 rhModal(label,`<form id="rh-editor">
 <label class="rh-field">工作台名称 <input name="label" maxlength="20" autofocus required value="${esc(title.slice(0,20))}" placeholder="例如，华东银保周会"></label>
 <label class="rh-field">简介 <input name="desc" maxlength="46" required value="${esc(base?.desc||'')}" placeholder="用一句话说明要完成的工作"></label>
 <fieldset><legend>图标</legend><div class="rh-icons">${RH_BOARD_ICONS.map((_,i)=>`<label><input type="radio" name="art" value="${i}" aria-label="${RH_BOARDS.find(b=>b.img===i).name}图标" ${i===(base?.img??0)?'checked':''}>${rhArt(i)}</label>`).join('')}</div></fieldset>
 <fieldset><legend>常用任务 <small>选择 1 至 6 项，前两项显示在卡片上</small></legend>
 <div class="rh-picker">${entries.map(({b,label,href},i)=>`<label><input type="checkbox" name="task" value="${i}" ${selected.includes(href)?'checked':''}><span>${label}<small>${b.name}</small></span></label>`).join('')}</div></fieldset>
 <fieldset><legend>协作的数字员工 <small>选择 1 至 3 位</small></legend>
 <div class="rh-staff">${AGENTS.map((a,i)=>`<label><input type="checkbox" name="staff" value="${i}" ${(base?.agents||[8]).includes(i)?'checked':''}>${a.n}</label>`).join('')}</div></fieldset>
 <p id="rh-validation" role="alert"></p>
 <div class="rh-row rh-end"><button type="button" class="rh-btn" data-rh="dismiss">取消</button><button type="submit" class="rh-btn primary">${editing?'保存修改':mode==='import'?'确认导入':'创建并打开'}</button></div></form>`)
 $('#rh-editor').oninput=()=>{$('#rh-validation').textContent=''}
 $('#rh-editor').onsubmit=e=>{
  e.preventDefault()
  const d=new FormData(e.target),name=d.get('label').trim().replace(/工作台$/,'').trim()+'工作台',desc=d.get('desc').trim()
  const links=d.getAll('task').map(i=>[entries[i].label,entries[i].href]),agents=d.getAll('staff').map(Number)
  const fail=s=>{$('#rh-validation').textContent=s}
  if(name==='工作台'||!desc)return fail('请填写名称和简介')
  if(rhAll().some(x=>x.name===name&&(!editing||x.id!==base.id)))return fail('已有同名工作台，请换个名称')
  if(!links.length||links.length>6)return fail('请选择 1 至 6 项常用任务')
  if(!agents.length||agents.length>3)return fail('请选择 1 至 3 位协作员工')
  const id=editing?base.id:'mine-'+Date.now()
  rhSave('custom',[{id,name,img:Number(d.get('art')),desc,links,agents,custom:true,cat:'个人创建',tags:''},...rhMine().filter(x=>x.id!==id)])
  $('#rh-modal').close()
  rhState.tab='mine';rhState.query='';rhState.cat='全部分类'
  go(rhHref(id));toast(editing?'已保存修改':'已添加到我的工作台')
 }
}
async function rhImport(e){
 const file=e.target.files?.[0];e.target.value=''
 if(!file)return
 try{
  if(file.size>100000)throw Error()
  const b=JSON.parse(await file.text())
  if(b.schema!=='rh-studio-1'||typeof b.name!=='string'||typeof b.desc!=='string'||!RH_BOARD_ICONS[b.img]||!Number.isInteger(b.img)||!Array.isArray(b.tasks)||!Array.isArray(b.agents)||b.agents.some(i=>!Number.isInteger(i)||!AGENTS[i]))throw Error()
  const catalog=rhEntries()
  const links=b.tasks.map(h=>{const row=catalog.find(x=>x.href===h);if(!row)throw Error();return [row.label,row.href]})
  rhEdit({name:b.name.replace(/工作台$/,'').slice(0,16)+(rhAll().some(x=>x.name===b.name)?'导入':''),desc:b.desc.slice(0,46),img:b.img,links,agents:b.agents},'import')
  if(links.some(a=>!rhAllowed(a[1])))$('#rh-validation').textContent='已自动排除当前角色无权使用的任务。'
 }catch{rhModal('无法导入工作台','<p class="rh-caption">请选择通过工作台右上角「更多操作」导出的 JSON 配置文件。文件应小于 100 KB。</p>',rhBtn('重新选择','import','import','primary'))}
}
function rhSidebar(){
 const narrow=matchMedia('(max-width: 1020px)').matches
 const show=document.body.classList.toggle(narrow?'rh-show':'rh-collapse')
 $('[data-rh=sidebar]').setAttribute('aria-expanded',narrow?show:!show)
}
function rhClear(){
 rhState.query=''
 if($('#rh-q')){$('#rh-q').value='';rhRefresh();$('#rh-q').focus()}
}
function rhClick(a){
 const {rh:k,id}=a.dataset
 const b=id&&rhBy(id),d=$('#rh-modal')
 switch(k){
 case 'sidebar':return rhSidebar()
 case 'assist':return rhAssistant(b)
 case 'mode':
  rhState.list=!!Number(id);rhSave('layout',rhState.list)
  $$('.rh-modes button').forEach(x=>x.setAttribute('aria-pressed',x===a));return rhRefresh()
 case 'star':{
  const yes=rhPinned(b)
  rhSave('stars',yes?rhFav().filter(x=>x!==id):[id,...rhFav()])
  if(a.closest('#rh-cards'))rhRefresh();else a.outerHTML=rhStar(a.closest('.rhcpt-root')?rhListing(b):b,true)
  toast(yes?'已取消收藏':'已收藏到我的工作台')
  break
 }
 case 'create':return rhEdit()
 case 'more':return rhMore(b)
 case 'read':return rhRead(id)
 case 'edit':case 'copy':return rhEdit(b,k)
 case 'dismiss':return d.close()
 case 'remove':return rhModal('删除「'+b.name+'」？','<p class="rh-caption">将从我的工作台移除，已保存的工作成果继续保留。</p>',`<button class="rh-btn" data-rh="dismiss">取消</button><button class="rh-btn primary" data-rh="remove-ok" data-id="${id}">确认删除</button>`)
 case 'remove-ok':
  if(b?.custom){rhSave('custom',rhMine().filter(x=>x.id!==id));rhSave('stars',rhFav().filter(x=>x!==id));d.close();go(rhHref('mine'))}
  break
 case 'export':rhDownload(b.name+'.json',JSON.stringify({schema:'rh-studio-1',name:b.name,desc:b.desc,img:b.img,agents:b.agents,tasks:b.links.map(x=>rhDest(b,x))},null,2),'application/json');d.close();break
 case 'import':d.close();$('#rh-file').click();break
 case 'reset':rhState.cat='全部分类';rhState.query='';go(rhHref());break
 case 'ask':rhAsk();break
 case 'clear':rhClear();break
 }
}
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-rh]')
 if(target)rhClick(target)
 if(e.target.closest('[data-rh-visit]'))rhVisit(e.target.closest('[data-rh-visit]').dataset.rhVisit)
 if(e.target.closest('.rh-tabs button,[data-nav=workbench]')){rhState.query='';rhState.cat='全部分类'}
 if(e.target.closest('.sidebar [data-nav], .sidebar [data-go],.sidebar .new,.sidebar .srow,.user'))document.body.classList.remove('rh-show')
 if(e.target.closest('.rh-toast-link'))$('#toast').classList.remove('on')
 if(e.target.closest('#rh-modal [data-go]'))$('#rh-modal').close()
})
document.addEventListener('keydown',e=>{
 if(e.isComposing)return
 if(e.target.matches('.nitem')&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.click()}
 if(e.key==='Escape'){
  if(e.target.id==='rh-q')rhClear()
  document.body.classList.remove('rh-show')
 }
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
  document.body.classList.remove('rh-collapse')
  if(innerWidth<=1020)document.body.classList.add('rh-show')
  $('#searchInput').focus()
 }
})
// Expose saved workbench records beside existing task queues.
const rhTasks=R.tasks
R.tasks=(a,q)=>{
 const ret=rhTasks(a,q)
 const count=rhFollowups().length
 const html=`<button class="tab" data-go="#/workbench/results">${count?'工作台待跟进':'工作成果'}<span class="n">${count||rhLog().length}</span></button>`
 $('#view-tasks .tabs').insertAdjacentHTML('beforeend',html)
 return ret
}
rhInit()


// Narrow screens show the same evidence, editable fields and actions one pane at a time.
const rhReview=R.review
R.review=(a,q)=>{
 const id=rhReview(a,q),desk=$('#view-review .rdesk')
 if(rhState.reviewId!==id){
  rhVisit('claims')
  rhSave('resume.'+S.ws,{id:'claims',caseId:id})
  rhState.reviewId=id;rhState.pane='rdoc'}
 const panes=[['rq','审核队列'],['rdoc','原始材料'],['rres','预审与复核']]
 desk.insertAdjacentHTML('afterbegin',`<nav class="rh-rnav">${panes.map(([key,n])=>`<button data-pane="${key}">${n}</button>`).join('')}</nav>`)
 const activate=key=>{
  rhState.pane=key;desk.dataset.pane=key
  desk.querySelectorAll('button[data-pane]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.pane===key))
 }
 activate(rhState.pane)
 desk.querySelector('.rh-rnav').onclick=e=>{const k=e.target.dataset.pane;if(k)activate(k)}
 desk.querySelector('.rq').onclick=e=>{if(e.target.closest('.rqi'))rhState.pane='rdoc'}
 return id
}

