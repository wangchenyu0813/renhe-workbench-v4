/* Illustrative, synthetic data only. All cash flows use present-value weights.
   Costs and returns use annual basis points and a common notional amount. */
(() => {
  'use strict';
  const years = [2, 5, 8, 12, 16, 20];
  const short = [20, 25, 25, 16, 10, 4];
  const long = [5, 9, 16, 24, 28, 18];
  const assets = [13, 16, 22, 22, 18, 9];
  const steps = {gap:'久期缺口',cost:'成本收益',agenda:'协同议题'};
  const sample = {全公司:[60,45],苏州分公司:[55,50],郑州分公司:[50,60],广东分公司:[65,40],江苏分公司:[70,35]};
  const esc = value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fixed = n=>Number(n.toFixed(2)).toFixed(2);
  const sign = n=>(n>.0001?'+':'')+fixed(n);
  const pct = n=>fixed(n/100)+'%';
  const duration = a=>a.reduce((s,v,i)=>s+v*years[i]/100,0);
  const ledger = (product,bank,shock)=>{
    const liabilities = long.map((v,i)=>(v*product+short[i]*(100-product))/100);
    const asset = duration(assets),debt = duration(liabilities);
    const earned = 320+shock;
    const funding = (285*product+215*(100-product))/100;
    const expense = (55*bank+25*(100-bank))/100;
    return {liabilities,asset,debt,gap:asset-debt,earned,funding,expense,spread:earned-funding-expense};
  };
  window.rhAlm = (root,ctx)=>{
    const scope = ctx.role==='biz'?'苏州分公司':ctx.scope||'全公司';
    const [product,bank] = sample[scope]||sample['全公司'];
    const base = {product,bank,shock:0};
    const key = 'alm.1.'+ctx.role+'.'+scope;
    const s = ctx.load(key,null)||{...base,step:'gap',mismatch:false,note:'',saved:false};
    if(Object.hasOwn(steps,ctx.step)) s.step=ctx.step;
    const I = (name,n=16)=>ctx.icon(name,n);
    const baseline = ledger(product,bank,0);
    const current = ()=>ledger(s.product,s.bank,s.shock);
    const save = ()=>ctx.save(key,s);
    const btn = (act,txt,primary='')=>`<button type="button" data-alx="${act}" class="alx-btn ${primary?'alx-red':''}">${txt}</button>`;
    const range = (k,label,min,max,step)=>`<label class="alx-control"><span>${label}<b data-alx-out="${k}"></b></span><input aria-label="${label}" type="range" data-alx-field="${k}" min="${min}" max="${max}" step="${step}" value="${s[k]}"></label>`;
    const metric = (title,v,caption)=>`<div><small>${title}</small><strong>${v}</strong><small>${caption}</small></div>`;
    const status = ()=>s.mismatch?'时点不一致':'时点一致';
    const sources = ()=>`<div class="alx-source">
      <div class="alx-row"><b>${I('database')}数据核验</b><span class="${s.mismatch?'alx-warn':'alx-ok'}">${status()}</span>
      <label>资产 <select aria-label="资产台账时点" data-alx-field="date"><option value="0">2026-11-30</option><option value="1" ${s.mismatch?'selected':''}>2026-10-31</option></select></label>
      <span>负债　2026-11-30</span><button data-alx="source" class="alx-text" aria-expanded="${!!s.details}">来源与口径 ${I(s.details?'chevron-up':'chevron-down',14)}</button></div>
      ${s.details?`<div class="alx-def">
        <p><b>资产</b>　投资部提供月末资产现金流现值分布与年化收益假设。</p>
        <p><b>负债</b>　精算部提供同一折现基准下两类产品现金流现值分布及年化基础成本。</p>
        <p><b>费用</b>　渠道部提供银保和其他渠道占比。财务部按统一规模分母核对年化渠道费用及成本收益差。</p>
        <p>口径 V1.0 · 月末样本。分公司视图按对应产品和渠道组合匹配统一的模拟资产池。系统仅校验时点，定义与完整性须由责任部门核实。</p></div>`:''}</div>`;
    const controls = ()=>`<aside class="alx-panel alx-params"><div class="alx-row"><h3>情景假设</h3><button class="alx-text" data-alx="reset">${I('rotate-ccw',14)}恢复基准</button></div>
      ${range('product','长期产品占比',0,100,5)}
      ${range('bank','银保渠道占比',0,100,5)}
      ${range('shock','资产收益率变动',-100,100,10)}
      <small>长期产品占比按负债现值计算，银保占比按分摊规模计算。两类结构独立调整，100 个基点等于 1 个百分点。</small>
      <div class="alx-summary" data-alx-summary></div>
      ${btn('agenda','生成协同议题 '+I('arrow-right'),true)}</aside>`;
    function gapPage(v){
      const bars = years.map((y,i)=>{
        const a=assets[i],b=v.liabilities[i];
        const title=y+' 年期，资产 '+a+'%，负债 '+fixed(b)+'%';
        return `<div aria-label="${title}" title="${title}"><i style="height:${a/32*100}%"></i><i style="height:${b/32*100}%"></i><span>${y} 年</span></div>`;
      }).join('');
      return `<div class="alx-metrics">
        ${metric('资产久期',fixed(v.asset)+' 年','模拟资产池')}
        ${metric('负债久期',fixed(v.debt)+' 年','两类产品加权')}
        ${metric('久期缺口',sign(v.gap)+' 年','较基准 '+sign(v.gap-baseline.gap)+' 年')}</div>
        <div class="alx-row"><h3>各期限现金流现值占比</h3><div class="alx-legend"><span>资产</span><span>负债</span></div></div>
        <div class="alx-chart"><div class="alx-scale"><span>30%</span><span>20%</span><span>10%</span><span>0%</span></div>${bars}</div>
        <p>久期为各期限按现金流现值占比加权的平均年限。久期缺口＝资产久期－负债久期，两端各按 100% 归一化。</p>
        <details><summary>核对计算明细</summary><table><thead><tr><th>期限</th><th>资产现值占比</th><th>负债现值占比</th></tr></thead><tbody>${years.map((y,i)=>`<tr><td>${y} 年</td><td>${assets[i]}%</td><td>${fixed(v.liabilities[i])}%</td></tr>`).join('')}</tbody></table></details>
        <div class="alx-bottom">${btn('cost','查看成本收益 '+I('arrow-right'))}</div>`;
    }
    function costPage(v){
      const bar=(title,val,extra)=>`<div class="alx-stack"><div class="alx-row">${title}<b>${pct(val+extra)}</b></div><div><i style="width:${val/4.4}%"></i><i style="width:${extra/4.4}%"></i></div></div>`;
      return `<div class="alx-metrics">${metric('年化收益率',pct(v.earned),'基准 '+pct(baseline.earned))}${metric('含费负债成本',pct(v.funding+v.expense),'基准 '+pct(baseline.funding+baseline.expense))}${metric('收益成本差',sign(v.spread),'基点 · 基准 '+sign(baseline.spread))}</div>
        <h3>产品与渠道结构的影响</h3>
        ${bar('资产收益率',v.earned,0)}
        ${bar('负债成本与费用',v.funding,v.expense)}
        <div class="alx-legend alx-costlegend"><span>产品基础成本 ${pct(v.funding)}</span><span>渠道费用 ${pct(v.expense)}</span></div>
        <table><thead><tr><th>影响项</th><th>基准</th><th>当前</th><th>对差额影响</th></tr></thead><tbody>
        ${[['资产收益',baseline.earned,v.earned,1],['产品结构',baseline.funding,v.funding,-1],['渠道结构',baseline.expense,v.expense,-1]].map(([title,b,n,k])=>`<tr><td>${title}</td><td>${pct(b)}</td><td>${pct(n)}</td><td>${sign((n-b)*k)} 基点</td></tr>`).join('')}</tbody></table>
        <p>按相同名义规模折算。长期及其他产品年化基础成本假设为 2.85%、2.15%，银保及其他渠道年化费用假设为 0.55%、0.25%。差额未计其他费用和风险成本，仅用于口径演示。</p>
        <div class="alx-bottom">${btn('gap','核对久期缺口 '+I('arrow-right'))}</div>`;
    }
    const topics = v=>[
      ['投资部','久期与现金流','资产久期 '+fixed(v.asset)+' 年，负债久期 '+fixed(v.debt)+' 年。请与精算部核对折现基准及各期限现金流。'],
      ['财务部','收益与成本','收益成本差为 '+sign(v.spread)+' 个基点。请复核收益与费用年化规则，列明未覆盖的成本。'],
      ['精算部','产品结构','长期产品占比 '+s.product+'%，负债久期较基准变化 '+sign(v.debt-baseline.debt)+' 年。请复核产品分类和未来给付假设。'],
      ['渠道部','渠道结构','银保占比 '+s.bank+'%，年化渠道费用为 '+pct(v.expense)+'。请与财务部核对费用归集和分摊分母。']
    ];
    function agenda(v){
      return `<section class="alx-panel"><div class="alx-row"><h3>资负联动研判议题</h3>${btn('gap','调整假设')}</div>
      <p>2026-11-30 · ${scope} · 资产收益率 ${pct(v.earned)} · 久期缺口 ${sign(v.gap)} 年</p>
      ${topics(v).map(([team,title,text])=>`<div class="alx-topic"><span>${team}</span><div><b>${title}</b><p>${text}</p></div></div>`).join('')}
      <label class="alx-note">会议补充说明<textarea rows="2" data-alx-field="note" maxlength="500" placeholder="记录待确认事项、责任人或补充材料">${esc(s.note)}</textarea></label>
      <div class="alx-row"><small>仅保存本地讨论稿，资产配置与产品定价由有权人员审议。</small>${btn('save',s.saved?'已保存 · 再存一份':'保存议题清单',true)}</div></section>`;
    }
    function update(){
      if(s.mismatch||s.step==='agenda')return;
      const v=current();
      ['product','bank','shock'].forEach(k=>root.querySelector('[data-alx-out="'+k+'"]').textContent=k==='shock'?(s[k]>0?'+':'')+s[k]+' 基点':s[k]+'%');
      root.querySelector('[data-alx-summary]').innerHTML=`<b>${I('sparkles',16)} 情景变化</b>相较基准，久期缺口变化 ${sign(v.gap-baseline.gap)} 年，收益成本差变化 ${sign(v.spread-baseline.spread)} 个基点。`;
      const target=root.querySelector('[data-alx-result]');
      const open=target.querySelector('details')?.open;
      target.innerHTML=s.step==='gap'?gapPage(v):costPage(v);
      if(open&&target.querySelector('details'))target.querySelector('details').open=true;
    }
    ctx.assist?.(()=>{
      const v=current()
      const go=k=>{s.step=k;save();render()}
      const items=s.mismatch?[['为什么无法测算？',/./,'资产与负债相差一个月。请使用同一月末的台账。','对齐至 11 月末',()=>{s.mismatch=false;go('gap')}]]:[
       ['久期缺口从哪里来？',/久期|缺口|现金流|负债/,topics(v)[0][2]+' 当前缺口为 '+sign(v.gap)+' 年。'+topics(v)[2][2],'核对现金流',()=>go('gap')],
       ['银保占比影响多少？',/银保|结构|收益|成本|渠道/,topics(v)[3][2]+' 较基准情景，渠道费用对收益成本差的影响为 '+sign(baseline.expense-v.expense)+' 个基点。仅作模拟核验。','查看影响明细',()=>go('cost')],
       ['需要谁来复核？',/谁|复核|协同|核验|部门/,'投资与精算核对折现基准及给付假设，财务确认年化规则和未覆盖成本，渠道部门确认费用归集范围。','查看协同议题',()=>go('agenda')]
      ]
      return {source:scope+' · 模拟台账',items}
    })
    function render(){
      ctx.stage?.(s.step);
      root.innerHTML=`<div class="alx-wrap"><div class="alx-tabs">${Object.entries(steps).map(([k,name],i)=>`<button type="button" data-alx="${k}" aria-pressed="${s.step===k}"><span>${i+1}</span>${name}</button>`).join('')}<small>模拟样本 · ${scope}</small></div>
      ${sources()}${s.mismatch?`<section class="alx-panel"><h3>请先对齐月末数据</h3><p>资产来自 10 月末，负债来自 11 月末，无法直接比较。切换至同期资产台账后再计算。</p>${btn('align','使用 11 月末资产台账',true)}</section>`:s.step==='agenda'?agenda(current()):`<div class="alx-grid"><section class="alx-panel" data-alx-result></section>${controls()}</div>`}
      <small class="alx-disclaimer">全部数据为虚构教学样本，结果仅供跨部门核验口径，不构成投资或定价建议。</small></div>`;
      update();
    }
    root.onclick=e=>{
      const a=e.target.closest('[data-alx]')?.dataset.alx;
      if(!a)return;
      if(Object.hasOwn(steps,a))s.step=a;
      if(a==='source')s.details=!s.details;
      if(a==='align')s.mismatch=false;
      if(a==='reset'){Object.assign(s,base);s.saved=false}
      if(a==='save'&&!s.mismatch){
        const v=current();
        s.saved=true;
        ctx.record(scope+' · 资负联动研判议题',[
          '2026-11-30 · '+scope+' · 口径 V1.0 · 模拟样本',
          '长期产品占比 '+s.product+'%，银保占比 '+s.bank+'%，年化收益率 '+pct(v.earned)+'，久期缺口 '+sign(v.gap)+' 年。',
          ...topics(v).map(([team,title,text])=>team+' · '+title+'　'+text),
          s.note,'来源为模拟资产、负债与费用台账，仅供核验口径，不构成投资或定价建议。'
        ].filter(Boolean).join('\n'));
      }
      save();render();
    };
    root.oninput=e=>{
      const k=e.target.dataset.alxField;
      if(!k||k==='date')return;
      s.saved=false;
      if(k==='note'){s.note=e.target.value;root.querySelector('[data-alx="save"]').textContent='保存议题清单'}
      else if(Object.hasOwn(base,k)){s[k]=+e.target.value;update()}
      save();
    };
    root.onchange=e=>{
      if(e.target.dataset.alxField==='date'){
        s.mismatch=e.target.value==='1';save();render();
      }
    };
    render();
  };
})();
