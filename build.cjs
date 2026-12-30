const fs=require('node:fs'),path=require('node:path')
process.chdir(__dirname)
const {icons}=require("lucide")
const read=p=>fs.readFileSync(p,'utf8')
const files=['identity','channel','product','alm','family','boards','actions','workbench','schedule','cockpit','portal','home','brief','tracedata','monitor','tracecapture','metricdata','mtseed','mtstore','mtmap','mtservice','mtknowledge','mtedit','mtdict','renewtest','metrics','mtui','branding','familyops','morning']
const bundle=ext=>files.map(f=>'src/'+f+'.'+ext).filter(f=>fs.existsSync(f)).map(read).join(ext==='js'?'\n;\n':'\n')
const pascal=s=>s.replace(/(^|-)(\w)/g,(_,a,b)=>b.toUpperCase())
const vector=s=>icons[pascal(s)]?.map(([el,props])=>'<'+el+' '+Object.entries(props).filter(([k])=>k!=='key').map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')
async function main(){
 const js=bundle('js'),css=bundle('css')
 const symbols=Object.fromEntries([...new Set([...js.matchAll(/['"`]([a-z][a-z0-9-]*)['"`]/g)].map(m=>m[1]))].filter(s=>Array.isArray(icons[pascal(s)])).map(s=>[s,vector(s)]))
 const license=read(path.join(path.dirname(require.resolve('lucide')),'../../LICENSE'))
 // The original application is a self-contained HTML document. Keep all business views.
 let html=read('src/original.html').split('</body></html>')[0]
 html=html.replace(/<\/style><meta property="og:type"[\s\S]*?<\/head>/,()=>css+'</style></head>')
 .replace('仁和AI工作台 · 完整产品Demo V2.2','仁和知行 · 招商局仁和人寿 · V4.0')
 .replace(/@media\(max-width:1200px\)\{\.app\{min-width:0.*?\n/,'')
 .replace('<section class="view" id="view-home">','<section class="view" id="view-workbench"></section><section class="view" id="view-home">')
 .replace("const view=VIEWS[v]?v:'home';","if(v==='workbench'&&a[0]==='review'){history.replaceState(null,'','#/review'+(a[1]?'/'+encodeURIComponent(a[1]):''));return route()}const view=VIEWS[v]?v:'home';")
 .replace('function showView(v){','function showView(v){rhShell(v);')
 .replace("const VIEWCMD=[","const VIEWCMD=[['指标中心','workbench/metrics'],['渠道经营工作台','workbench/channel'],['产品设计工作台','workbench/product'],['工作台','workbench'],")
 .replace("VIEWS[type.slice(5)]","(VIEWS[type.slice(5)]||'专业工作台')")
 .replace("const g=[];const kb=KBI.filter","const g=[];rhSearch(g,hit,hl);const kb=KBI.filter")
 // Migrate product copy in the frozen HTML only. Old aliases stay available in the search index.
 .replaceAll('仁和智脑','个人智能体')
 .replaceAll('问仁和知识库','向知典提问')
 .replaceAll('仁和知识库','知典知识平台')
 .replace('仁和 AI 中台 V2.0','智枢 AI 中台')
 .replace("['eval','数字员工评测']","['eval','AI 评测']")
 .replace('<h2>数字员工</h2>','<h2>智能体</h2>')
 .replaceAll('数字员工广场','智能体广场')
 .replaceAll('新建数字员工','新建智能体')
 .replace("window.addEventListener('hashchange',route);",()=>`
/* ${license} */
const RH_VECTORS = ${JSON.stringify(symbols)};
${js}
window.addEventListener('hashchange',route);`)
 html=require('./src/integrate.cjs')(html)
 fs.writeFileSync(process.env.RH_DEST || 'index.html',html+'\n</body></html>\n')
 console.log('Built',html.length,'characters',Object.keys(symbols).length,'icons')
}
main().catch(e=>{console.error(e); process.exitCode=1})
