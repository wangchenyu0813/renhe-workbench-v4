(() => {
  'use strict';
  const steps = {need:'需求洞察', design:'方案设计', review:'联合评审', track:'运营复盘'};
  const profiles = [
    ['学龄前家庭','0–5 岁', '孩子还小，看完病拿着报告，最怕不知道下一步该找谁。', [68,84,57], [30,true,2,1,1], '先解决家长读不懂报告的问题。保留两次报告解读，再配一次就医协助。'],
    ['小学家庭','6–11 岁','担心孩子得了大病，除了治疗费，我们请假陪护也会少一份收入。',[82,49,71],[50,true,1,1,0],'优先补足重疾期间的家庭收入缺口。将确诊后的就医协助单独写入服务协议。'],
    ['青少年家庭','12–17 岁','在外地读书，真要去专科医院，想先把就诊流程弄清楚。',[62,51,86],[50,false,1,2,0],'优先安排异地就医协助。评审前核对服务区域，明确跨城转诊的响应时限。']
  ];
  const services = [
    ['报告解读','48 小时内交付解读记录',30],
    ['就医协助','24 小时内反馈预约进展',90],
    ['健康回访','7 天内完成电话回访',15]
  ];
  const roles = {mgr:'公司总经理',biz:'理赔审核员',cfg:'AI 运营负责人',channel:'渠道负责人',product:'产品经理'};
  const agencies = {'全公司':[1200,0],'苏州分公司':[224,-3],'郑州分公司':[246,3],'江苏分公司':[372,2],'广东分公司':[358,-1]};
  const safe = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const planFor = i => {
    const [amount,extra,...counts] = profiles[i][4];
    return {amount,extra,counts,provider:0,limit:250};
  };
  window.rhProduct = function(root,ctx) {
    const scope = ctx.role === 'biz' ? '苏州分公司' : ctx.scope || '全公司';
    const key = 'product.family.v1.' + scope + '.' + ctx.role;
    const s = ctx.load(key,null) || {page:'need',profile:1,version:1,form:planFor(1),log:[],note:'',check:false};
    if (Object.hasOwn(steps,ctx.step)) s.page = ctx.step;
    const ico = (name,n=16) => ctx.icon(name,n);
    const btn = (action,text,style='') => '<button type="button" class="pdx-btn '+style+'" data-pdx="'+action+'">'+text+'</button>';
    const source = '<button type="button" class="pdx-link" data-kbid="k-rxbb-overview">'+ico('book-open',14)+' 仁心保贝 E/F 款 · v1.0 '+ico('arrow-up-right',14)+'</button>';
    const docs = '<button type="button" class="pdx-link" data-agent="2">'+ico('sparkles',15)+' 条款对比解读</button>';
    // Each cohort keeps its own editable draft and its latest submitted version.
    s.drafts ||= {};
    const store = () => ctx.save(key,s);
    const now = () => new Date().toLocaleString('zh-CN',{hour12:false});
    const fmt = n => Number(n.toFixed(2)).toLocaleString('zh-CN',{maximumFractionDigits:2});
    const planName = () => '少儿重疾与健康服务 · '+profiles[s.profile][0]+' V'+s.version;
    const provider = f => f.provider===0?'合作机构 A':'合作机构 B';
    const fee = (f,i) => services[i][2]*(f.provider===0?1:1.2);
    const cost = f => f.counts.reduce((a,b,i)=>a+b*fee(f,i),0);
    const obligations = f => f.counts.map((n,i)=>n?services[i][0]+' '+n+' 次 / 年，'+services[i][1]:'').filter(Boolean);
    function report(){
      const f = s.form;
      return [planName(),scope+' · 内部讨论稿 · 演示数据',profiles[s.profile][1]+'　'+profiles[s.profile][5],
        '保险合同草案 · 保险公司承担给付责任',
        '重疾 '+f.amount+' 万元，轻症每次 '+fmt(f.amount*.3)+' 万元，最多 3 次。'+(f.extra?'少儿特定疾病额外给付 '+f.amount+' 万元，限 1 次。':'未选少儿特疾额外给付。'),
        '参考仁心保贝 E/F 款责任概览 v1.0，等待期拟为 90 天。条款适用范围、费率由产品及精算岗位复核。',
        '健康服务协议草案 · '+provider(f)+' 履约，仁和家受理',
        ...obligations(f),'服务费用上限 '+fmt(cost(f))+' 元 / 人年，预算 '+f.limit+' 元 / 人年。服务不折抵保险金。',
        '评审顺序　产品开发 → 精算定价 → 健康服务 → 合规复核',
        '评审说明　'+(s.note.trim()||'请核对责任范围、服务可及性、隐私授权和履约时限。'),
        '跟踪指标　开发用时、退回次数、按时交付率、客户反馈。不得用于投保或销售。'
      ].join('\n');
    }
    ctx.assist?.(()=>{
      const f=s.form,n=cost(f),alt={...f,provider:1-f.provider}
      const go=k=>{s.page=k;render()}
      const balance=n>f.limit?'超出 '+fmt(n-f.limit)+' 元，须调整后才能送审。':'剩余 '+fmt(f.limit-n)+' 元。'
      const missing=!f.counts.some(Boolean)?'请至少选择一项健康服务。':n>f.limit?'服务成本超预算，暂不能提交。':'预算与服务选择通过检查。请复核责任范围、履约可及性和授权后再签认。'
      return {source:planName()+' · '+scope,items:[
       ['服务费用怎么算？',/算|预算|成本|费用|价格|换.*机构|履约方/,provider(f)+'的费用上限为每人每年 '+fmt(n)+' 元，'+balance+' 按同样的服务次数改用'+provider(alt)+'，费用上限为 '+fmt(cost(alt))+' 元。这里只汇总服务单价与次数，不含保费。','查看组合',()=>go('design')],
       ['保障和服务谁负责？',/责任|谁负责|保障|保险|服务|给付/,'保险公司按拟定合同承担重疾给付 '+f.amount+' 万元、轻症每次 '+fmt(f.amount*.3)+' 万元等责任。'+provider(f)+'按单独的服务协议履约，仁和家受理服务需求。服务不折抵保险金。','核对责任概览',()=>kbDrawer('k-rxbb-overview')],
       ['现在可以送审吗？',/送审|评审|审批|提交|签认|通过/,s.sent?'当前版本已模拟送审并冻结。可在运营复盘中查看该版本或创建修订版。':missing+' 需由管理者模拟送审，之后由产品开发、精算、健康服务和合规岗位分别复核。',s.sent?'查看版本记录':'检查送审材料',()=>go(s.sent?'track':'review')]
      ]}
    })
    function render(){
      ctx.stage?.(s.page);
      const f=s.form, g=profiles[s.profile], [base,offset]=agencies[scope] || agencies['全公司'];
      const total=cost(f), count=f.counts.reduce((a,b)=>a+b,0), budget=f.limit-total;
      const ready=count>0 && budget>=0, locked=!!s.sent;
      const ai = (title,info) => '<div class="pdx-ai"><strong>'+ico('sparkles',17)+' '+title+'</strong><p>'+info+'</p></div>';
      const scopeNote = '2026 年 11 月 · '+scope+' · 模拟样本';
      const segments = (action,arr,chosen) => '<div class="pdx-options">'+arr.map((v,i)=>'<button type="button" data-pdx="'+action+':'+i+'" aria-pressed="'+(chosen===i)+'">'+v+'</button>').join('')+'</div>';
      const status = locked ? '待联合评审' : '草稿已保存';
      const change = locked ? btn('edit','创建修订版 '+ico('arrow-right'),'pdx-primary') : btn('design','调整方案');
      const conditions = () => '<dl class="pdx-dl"><dt>重疾给付</dt><dd>'+f.amount+' 万元 × 1 次</dd><dt>轻症给付</dt><dd>'+fmt(f.amount*.3)+' 万元 × 最多 3 次</dd><dt>少儿特疾</dt><dd>'+(f.extra?'额外 '+f.amount+' 万元 × 1 次':'未选择')+'</dd><dt>等待期</dt><dd>90 天</dd></dl>';
      const spend = () => '<div class="pdx-cost"><div class="pdx-row"><span>服务成本上限</span><strong>'+fmt(total)+' <small>元 / 人年</small></strong></div><div class="pdx-meter"><span style="width:'+Math.min(100,total/f.limit*100)+'%;background:'+(budget<0?'#bb303b':'#16806c')+'"></span></div><div class="pdx-row pdx-meta"><span>年预算 '+f.limit+' 元 / 人</span><span class="'+(budget<0?'pdx-warn':'')+'">'+(budget<0?'超出 ':'剩余 ')+fmt(Math.abs(budget))+' 元</span></div></div>';
      const preview = (mode) => '<aside class="pdx-panel pdx-preview"><div class="pdx-row"><h3>联合方案预览</h3><span class="pdx-tiny">V'+s.version+'</span></div><p class="pdx-meta">少儿重疾 · '+g[0]+' · '+g[1]+'</p><h4 class="pdx-title">'+ico('shield-check')+'保险合同 <small>保险公司给付</small></h4>'+conditions()+
        '<h4 class="pdx-title pdx-green">'+ico('heart-pulse')+'服务协议 <small>'+provider(f)+'履约</small></h4>'+
        (count?'<dl class="pdx-dl">'+f.counts.map((n,i)=>n?'<dt>'+services[i][0]+'</dt><dd>'+n+' 次 / 年</dd>':'').join('')+'</dl>':'<p class="pdx-warn">请至少选择一项服务</p>')+
        spend()+(mode==='need'?btn('design','进入方案设计 '+ico('arrow-right'),'pdx-primary pdx-wide'):mode==='design'?btn('review','检查并送审 '+ico('arrow-right'),'pdx-primary pdx-wide'):change)+'</aside>';
      function need(){
        const data = g[3].map((v,i)=>v+offset*[1,-1,1][i]);
        const sample = Math.floor(base*[.3,.4,.3][s.profile]);
        return '<section class="pdx-panel"><div class="pdx-row"><h3>哪些需求最迫切？</h3><span class="pdx-meta">'+scope+' · 家庭调研</span></div>'+
          segments('group',profiles.map(p=>p[0]),s.profile)+
          '<div class="pdx-quote"><p>“'+g[2]+'”</p><span class="pdx-meta">家长访谈节选 · '+g[1]+' · 示例</span></div>'+
          '<div class="pdx-row"><strong>需求提及率</strong><span class="pdx-meta">有效问卷 '+sample+' 份 · 可多选</span></div>'+
          '<div class="pdx-chart">'+data.map((v,i)=>'<div class="pdx-bar"><span>'+['重疾收入补偿','体检报告解读','异地就医协助'][i]+'</span><div class="pdx-meter"><span style="width:'+v+'%;background:'+['#c1515c','#3988cd','#36a18e'][i]+'"></span></div><b>'+v+'%</b></div>').join('')+'</div>'+
          ai('AI 设计建议',g[5])+
          '<div class="pdx-row pdx-foot"><span class="pdx-meta">2026 年 11 月 · 模拟问卷与访谈</span>'+source+'</div></section>'+preview('need');
      }
      function design(){
        if(locked) return '<section class="pdx-panel"><h3>已冻结送审版本 V'+s.version+'</h3><p>'+s.sent+' · '+roles[ctx.role]+' 已确认提交材料。修订会保留原版本记录。</p>'+btn('edit','创建修订版','pdx-primary')+'</section>'+preview('review');
        return '<section class="pdx-panel"><div class="pdx-row"><h3>组合保险与健康服务</h3>'+btn('suggest',ico('sparkles',15)+' 恢复推荐组合','pdx-soft')+'</div>'+
          '<p class="pdx-meta">'+g[0]+' · '+g[1]+'　'+btn('need','更换客群','pdx-link')+'</p>'+
          '<div class="pdx-formrow"><strong>基本保额</strong>'+segments('amount',['30 万','50 万','80 万'],[30,50,80].indexOf(f.amount))+'</div>'+
          '<div class="pdx-formrow"><strong>少儿特疾</strong>'+segments('extra',['不附加','额外给付 100%'],+f.extra)+'</div>'+
          '<div class="pdx-row pdx-foot">'+source+docs+'</div>'+
          '<div class="pdx-row pdx-rule"><strong>服务项目与年次数</strong><label>履约方 <select data-pdx-field="provider"><option value="0">合作机构 A</option><option value="1" '+(f.provider?'selected':'')+'>合作机构 B</option></select></label></div>'+
          services.map(([name,sla],i)=>'<div class="pdx-row pdx-svc"><div><b>'+name+'</b><div class="pdx-meta">'+sla+'</div></div><span class="pdx-meta">'+fee(f,i)+' 元 / 次</span><div class="pdx-count">'+[-1,0,1].map(n=>n?'<button type="button" data-pdx="count:'+i+':'+n+'" aria-label="'+(n<0?'减少':'增加')+name+'" '+(f.counts[i]+n<0||f.counts[i]+n>5?'disabled':'')+'>'+ico(n<0?'minus':'plus',14)+'</button>':'<b>'+f.counts[i]+'</b>').join('')+'</div></div>').join('')+
          '<div class="pdx-row pdx-rule"><label>每人年预算 <select data-pdx-field="limit">'+[150,250,350,500,850].map(v=>'<option '+(f.limit===v?'selected':'')+' value="'+v+'">'+v+' 元</option>').join('')+'</select></label><span class="pdx-meta">上限按单价 × 次数汇总，不含保费</span></div>'+
          (budget<0?ai('预算提醒','每人每年超出 '+fmt(-budget)+' 元。请调减次数、更换履约方或调整预算。'):'')+'</section>'+preview('design');
      }
      function review(){
        const checks=[['保险责任','保险公司拟按条款给付。精算岗核定费率，产品岗复核责任与除外。',true],
          ['服务履约',count?provider(f)+'承担服务，仁和家受理。'+obligations(f).join('。')+'。':'尚未选择健康服务。',count>0],
          ['成本与授权',budget>=0?'费用在预算内。健康服务岗核对合同与服务区域，合规岗核查隐私授权。':'超出年预算 '+fmt(-budget)+' 元 / 人，请调整方案。',budget>=0]];
        return '<section class="pdx-panel"><div class="pdx-row"><h3>'+(locked?'送审记录':'送审前检查')+'</h3><span class="pdx-tiny">'+checks.filter(c=>c[2]).length+' / 3 项就绪</span></div>'+
          checks.map(([name,desc,ok])=>'<div class="pdx-check '+(ok?'':'pdx-warn')+'">'+ico(ok?'circle-check':'circle-alert',18)+'<div><b>'+name+'</b><p>'+desc+'</p></div></div>').join('')+
          (locked?ai('待联合评审',s.sent+' · '+roles[ctx.role]+' 模拟送审。'+safe(s.note||'已生成评审材料。')+' 本地演示未发出审批请求。')+btn('track','查看复盘指标 '+ico('arrow-right'),'pdx-primary'):
          '<label class="pdx-field">给评审人的说明<textarea data-pdx-field="note" maxlength="240" placeholder="例如，优先核实跨城就医协助的覆盖区域">'+safe(s.note)+'</textarea></label>'+
          '<label class="pdx-ack"><input type="checkbox" data-pdx-field="ack" '+(s.check?'checked':'')+' '+(!ready?'disabled':'')+'>我已核对保险责任与服务协议，确认提交内部评审。</label>'+
          (!['mgr','product'].includes(ctx.role)?'<div class="pdx-warn">当前岗位可保存草案。模拟送审需由公司总经理或产品经理重新核对。</div>':'')+
          '<div class="pdx-actions">'+btn('save','保存材料')+'<button type="button" class="pdx-btn pdx-primary" data-pdx="submit" '+(!s.check||!ready||!['mgr','product'].includes(ctx.role)?'disabled':'')+'>确认送审（模拟）'+ico('arrow-right')+'</button></div>')+
          '<p class="pdx-meta pdx-foot">送审后由产品、精算、健康服务和合规岗位分别复核。系统不会自动批准或上架。</p></section>'+preview('review');
      }
      function track(){
        return '<section class="pdx-panel"><div class="pdx-row"><h3>同类项目复盘</h3><span class="pdx-meta">'+scopeNote+'</span></div>'+
        '<p>对照前两批试点，评估联合设计的落地效果。当前方案还没有上线数据。</p>'+
        '<div class="pdx-tracks">'+[['跟踪指标','首批','第二批','核验来源'],['开发用时','56 天','45 天','立项至定稿'],['退回补正','3 次','1 次','评审记录'],['按时履约','91%','96%','服务工单'],['客户满意度','87%','92%','回访问卷']].map(a=>'<div>'+a.map(x=>'<span>'+x+'</span>').join('')+'</div>').join('')+'</div>'+
        ai('下一轮验证重点','抽查超时服务工单，区分预约响应与实际就诊。上线后第 30 天复核履约与反馈，产品岗汇总，健康服务岗跟进。')+
        btn('follow','保存复盘计划','pdx-primary')+'</section><aside class="pdx-panel"><h3>版本记录</h3><p class="pdx-meta">当前 V'+s.version+' · '+status+'</p>'+
        (!s.log.length?'<p>确认送审后，这里会保留送审时的方案与时间。</p>':s.log.map(item=>'<details class="pdx-log"><summary>'+safe(item.title)+'<div class="pdx-meta">'+safe(item.time)+' · '+roles[ctx.role]+'</div></summary><p>'+safe(item.body)+'</p></details>').join(''))+
        btn(locked?'edit':'design',locked?'创建修订版':'继续设计','pdx-soft')+'</aside>';
      }
      root.innerHTML='<div class="pdx"><div class="pdx-strip"><div class="pdx-steps">'+Object.entries(steps).map(([id,name],i)=>'<button type="button" data-pdx="'+id+'" '+(id===s.page?'aria-current="step"':'')+'><span>'+(i+1)+'</span>'+name+'</button>').join('')+'</div><span class="pdx-meta">'+ico('check',15)+' V'+s.version+' · '+status+'</span></div><div class="pdx-grid">'+({need,design,review,track}[s.page]||need)()+'</div><div class="pdx-disclaimer">仅供内部演示 · 问卷、成本与方案均为模拟数据，实际保障和服务以获批合同及协议为准。</div></div>';
      store();
    }
    root.onclick = e => {
      const el=e.target.closest('[data-pdx]');
      if(!el || !root.contains(el) || el.disabled) return;
      const [act,arg,delta]=el.dataset.pdx.split(':'), i=Number(arg), f=s.form;
      if (Object.hasOwn(steps,act)) s.page=act;
      else if(act==='save') return ctx.record(planName()+' · 评审草稿',report());
      else if(act==='follow') return ctx.record(planName()+' · 复盘计划',planName()+'\n'+scope+' · 上线后第 30 天复核（模拟）\n产品岗：核实立项至定稿天数、评审补正次数。\n健康服务岗：核对按时交付工单数 / 到期工单数，逐笔复盘超时原因。\n客服岗：汇总满意问卷数 / 有效问卷数，按服务项目拆解反馈。');
      else if(act==='submit'){
        if(!['mgr','product'].includes(ctx.role)||!s.check||s.sent||cost(f)>f.limit||!f.counts.some(Boolean))return;
        s.sent=now();s.log.unshift({title:planName(),body:report(),time:s.sent});
        ctx.record(planName()+' · 待联合评审',report()+'\n'+s.sent+'　'+roles[ctx.role]+' 已核对并模拟送审。');
      } else {
        if (act==='group'){
          if (i===s.profile) return;
          s.drafts[s.profile]={version:s.version,form:s.form,note:s.note,sent:s.sent||null};
          const active=s.drafts[i] || {version:1,form:planFor(i),note:'',sent:null};
          Object.assign(s,active,{profile:i,check:false});
          render();root.querySelector('[data-pdx="'+el.dataset.pdx+'"]').focus({preventScroll:true});
          return;
        }
        if (act==='edit'){
          s.version++;s.sent=null;s.note='';s.page='design';
        }
        if(s.sent)return;
        if(act==='suggest')s.form=planFor(s.profile);
        if(act==='amount')f.amount=[30,50,80][i];
        if(act==='extra')f.extra=!!i;
        if(act==='count')f.counts[i]=Math.max(0,Math.min(5,f.counts[i]+Number(delta)));
        s.check=false;
      }
      render();
      const selected=root.querySelector('[data-pdx="'+el.dataset.pdx+'"]');
      if(selected&&!selected.disabled)selected.focus({preventScroll:true});
      if(Object.hasOwn(steps,act)||act==='edit'){
        const bar=root.querySelector('.pdx-strip');
        if(bar.getBoundingClientRect().top<60)bar.scrollIntoView({block:'start'});
      }
    };
    root.oninput=e=>{
      if(e.target.dataset.pdxField==='note'){
        s.note=e.target.value;s.check=false;
        root.querySelector('[data-pdx-field="ack"]').checked=false;
        root.querySelector('[data-pdx="submit"]').disabled=true;
        store();
      }
    };
    root.onchange=e=>{
      const k=e.target.dataset.pdxField;
      if(k==='ack'){s.check=e.target.checked;store();root.querySelector('[data-pdx="submit"]').disabled=!s.check||!['mgr','product'].includes(ctx.role);}
      if(k==='provider'||k==='limit'){s.form[k]=Number(e.target.value);s.check=false;render();root.querySelector('[data-pdx-field="'+k+'"]').focus({preventScroll:true});}
    };
    render();
  };
})();
