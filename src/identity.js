// 产品名、旧称和入口集中维护。ID 与 URL 保留历史取值，收藏及已保存的记录继续有效。
const RH_SUITES={
 data:{name:'知衡',type:'数据平台',icon:'database',path:'workbench/metrics',tools:[
  ['指标中心','workbench/metrics'],['数据服务','workbench/metrics/service'],['数据质量','workbench/metrics/health'],['指标语义','workbench/metrics?view=meaning']
 ]},
 knowledge:{name:'知典',type:'知识平台',icon:'book-open',path:'kb',tools:[
  ['企业知识库','kb/browse/all'],['业务规则库','kb/browse/all?lib=rules'],['专业知识库','kb/browse/all?lib=expert'],['知识图谱','kb/graph']
 ]},
 ai:{name:'智枢',type:'AI 中台',icon:'layers',path:'agents',tools:[
  ['模型服务','platform/cap/model'],['智能体','agents'],['智能工作流','flows'],['AI 评测','platform/eval']
 ]}
}
const rhSuiteLabel=key=>RH_SUITES[key].name+' '+RH_SUITES[key].type
const RH_SCENES=['insight','channel','renew','service','family','product','underwrite','claims','alm']
const RH_OLD_PRODUCTS=[
 ['仁和工作台','home'],['仁和工作','home'],['仁和智脑','home'],['仁和 AI 工作台','home'],['仁和知识库','kb'],['知识目录','kb/browse/all'],
 ['核保辅助','workbench/underwrite'],['理赔审核','review'],['审核台','review'],['数字员工评测','platform/eval'],['指标服务','workbench/metrics/service'],
 ['智能体广场','platform/agents'],['数字员工广场','platform/agents'],['数字员工','agents'],['AI 能力与运营','agents'],['健康度','workbench/metrics/health']
]
const rhScenePath=id=>id==='insight'?'workbench/cockpit':id==='claims'&&can('review')?'review':'workbench/'+id
const rhSceneName=id=>id==='insight'?'经营驾驶舱':rhBy(id).name.replace(/工作台$/,'')
const rhProductList=()=>[
 ['仁和知行','home'],['个人智能体','home'],['场景直达','workbench'],['场景工作台','workbench'],['产品全景','@map'],
 ...RH_SCENES.map(id=>[rhSceneName(id),rhScenePath(id)]),
 ...Object.values(RH_SUITES).flatMap(({name,type,path,tools})=>[[name,path],[type,path],...tools]),
 ['数字员工监控','platform/monitor'],['智能体监控','platform/monitor'],['效果验证','workbench/renew/impact'],...RH_OLD_PRODUCTS
]
const rhKey=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s·｜|]/g,'')
function rhProductMatch(input){
 const q=rhKey(input).replace(/^(?:请)?(?:帮我)?(?:打开|进入|前往|去|跳转到|\/)/,'').replace(/[。！!？?]$/,'')
 if(!q)return
 if(/^(ai)?(经营)?晨报$/i.test(q))return 'home/morning'
 const catalog=rhProductList()
 for(const {name,type,path,tools} of Object.values(RH_SUITES)){
  catalog.push([name+type,path],...[...tools].flatMap(([n,url])=>[[name+n,url],[name+type+n,url]]))
 }
 const found=catalog.find(([term])=>[rhKey(term),rhKey(term)+'工作台'].includes(q))
 return found?.[1]
}
function rhProductTitle(path){
 if(path==='home/morning')return 'AI 经营晨报'
 if(path==='home')return '仁和知行 · 个人智能体'
 if(path==='workbench')return '场景直达 · 场景工作台'
 for(const [key,suite] of Object.entries(RH_SUITES)){
  const tool=suite.tools.find(([,url])=>path===url)
  if(tool)return rhSuiteLabel(key)+' · '+tool[0]
  if(suite.path===path)return rhSuiteLabel(key)
 }
 const p=rhProductList().find(([,url])=>url===path)
 return p?.[0]||VIEWS[path]||rhNavigation().flatMap(x=>x[1]).find(x=>x[0]===path)?.[1]||'工作台'
}
// 与全景图相同的叠片和白色“仁”字轮廓，随界面缩放。
function rhSeal(key){
 return `<svg aria-hidden="true" viewBox="0 0 100 92" class="rh-seal">
  <defs>
   <linearGradient id="paper-${key}" x1=".1" y1="0" x2=".75" y2="1"><stop stop-color="#ffffff"/><stop offset=".72" stop-color="#f4ebed"/><stop offset="1" stop-color="#dcd4d8"/></linearGradient>
   <linearGradient id="red-${key}" x1=".12" y1="0" x2=".8" y2=".98"><stop stop-color="#ff6272"/><stop offset=".24" stop-color="#e53247"/><stop offset=".67" stop-color="#c8162d"/><stop offset="1" stop-color="#9f0f24"/></linearGradient>
  </defs>
  <g transform="translate(3 16) skewY(-12)">
   <rect x="2" y="2" width="55" height="66" rx="14" fill="url(#paper-${key})" stroke="#e4dcdf" stroke-width="1.2"/>
   <rect x="15" y="10" width="55" height="66" rx="14" fill="url(#paper-${key})" stroke="#e4dcdf" stroke-width="1.2"/>
   <rect x="29" y="18" width="61" height="67" rx="14" fill="#ad1029"/>
   <rect x="31" y="17" width="61" height="66" rx="14" fill="url(#red-${key})" stroke="#f75765" stroke-width=".8"/>
   <path d="M40 50 Q47 44 51 34 M48 44V65 M61 38H78 M59 62H81" fill="none" stroke="#fff" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
 </svg>`
}


// 知典沿用同一个知识目录。专题只按既有知识类型筛选，不改动条目、审核状态与引用。
const RH_LIBS={all:['企业知识库',[]],rules:['业务规则库',['规则','制度','流程']],expert:['专业知识库',['产品说明','条款解读','案例','问答','话术']]}
function rhLibraryKey(){
 const id=parseHash().q.get('lib')
 return Object.hasOwn(RH_LIBS,id)?id:'all'
}
function rhLibrarySuffix(){
 const key=rhLibraryKey()
 return key==='all'?'':'?lib='+key
}
const rhInLibrary=entry=>rhLibraryKey()==='all'||RH_LIBS[rhLibraryKey()][1].includes(entry.ty)
function rhLibraryTabs(){
 const active=rhLibraryKey()
 const path=location.hash.split('?')[0]
 return `<nav class="rhp-library-tabs" aria-label="知识范围">${Object.entries(RH_LIBS).map(([key,[label]])=>`<button aria-pressed="${key===active}" data-go="${esc(path)}${key==='all'?'':'?lib='+key}">${label}</button>`).join('')}</nav>`
}

