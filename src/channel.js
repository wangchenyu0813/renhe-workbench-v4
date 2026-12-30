/* Channel operations. All amounts are synthetic snapshots in 万元, through day 25. */
(() => {
  const channels = [
    ['银保渠道','#b51f32','有效网点率','逐家核对未出单网点的排班和到期客户服务记录。','选取低产能网点，安排一周联合驻点，复核服务覆盖及双录质量。','银保部负责人'],
    ['自营与互联网','#3478d5','投保转化率','按入口检查投保流失环节，抽查转人工记录。','选取流失率较高的入口，试行人工接续咨询，核验转化与投诉。','线上运营负责人'],
    ['经代与多元','#138a7b','活跃合作方占比','对照各合作方的佣金、费用和有效出单清单。','选择两家合作方开展产品培训，复核活动率和新业务价值。','经代部负责人'],
    ['团险与交叉销售','#9064c7','报价转签率','核实大单报价进度及待补资料，标注阻塞环节。','试行报价前置核对，比较转签率和补件次数。','团险部负责人']
  ];
  const branches = [['苏州',30000,82],['郑州',40000,86],['江苏',20000,108],['广东',20000,102],['其他机构',50000,92.4]];
  const periods=['2026 年 11 月','2026 年 10 月','2026 年 9 月'];
  const products=['全部产品','保障类','储蓄类'];
  const fees=['含分摊费用','仅直接费用'];
  const pages=['渠道对比','差异归因','行动跟踪'];
  const safe=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt=(v,d=0)=>v.toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d});
  const pct=v=>fmt(v,1)+'%';
  const signed=v=>(v>0?'+':'')+fmt(v,1);
  const sum=rows=>{
    const add=k=>rows.reduce((a,r)=>a+r[k],0);
    const sales=add('sales'),target=add('target'),cost=add('cost'),value=add('value');
    return {sales,target,cost,value,rate:100*sales/target,expense:100*cost/sales,eff:sales/cost,gap:target-sales};
  };
  // Cells roll up from the same ledger. The two product groups sum to the total before rounding.
  function cell(b,c,t,p,f){
    const target=Math.round(b[1]*[.4,.3,.2,.1][c]*(1-.03*t));
    const rate=b[2]+[-10,14,-3,4][c]+[[0,6,7,3,9,6,4,5],[0,-3,-8,-10,-8,-13,-9,-8],[0,1,5,2,5,3,1,-1],[0,2,-1,1,2,6,2,1]][c][t];
    const sales=Math.round(target*rate/100);
    const mix=[.3,.7,.45,.8][c];
    const protection=Math.round(sales*(mix+[.04,-.02,.015,-.04][c]));
    const part=(v,a)=>p===0?v:p===1?a:v-a;
    const cost=(s,k)=>Math.round(s*([.098,.083,.128,.074][c]+.024*k+(f?0:[.021,.034,.019,.014][c])-.001*t));
    const value=(s,k)=>Math.round(s*([.095,.135,.107,.09][c]+.072*k+.001*t));
    const divide=fn=>part(fn(protection,1)+fn(sales-protection,0),fn(protection,1));
    return {sales:part(sales,protection),target:part(target,Math.round(target*mix)),cost:divide(cost),value:divide(value)};
  }
  window.rhChannelLedger={branches,cell,sum};
  window.rhChannel=(root,ctx)=>{
    const scope=ctx.role==='biz'?'苏州分公司':ctx.scope||'全公司';
    const unit=branches.find(b=>scope===b[0]+'分公司');
    const units=unit?[unit]:branches;
    const prefix='chx.'+ctx.role+'.'+scope;
    const get=(k,d)=>ctx.load(prefix+'.'+k,d)??d;
    const save=(k,v)=>ctx.save(prefix+'.'+k,v);
    const I=(name,size=16)=>ctx.icon(name,size);
    const select=(key,label,list,value)=>`<select data-chx-field="${key}" aria-label="${label}" title="${label}">${list.map((v,i)=>`<option value="${i}" ${i===value?'selected':''}>${v}</option>`).join('')}</select>`;
    const state=get('filters',{t:0,p:0,f:0,c:0});
    if(ctx.filters?.toString()){
      for(const [key,max] of Object.entries({c:3,t:2,p:2,f:1})){
        const value=ctx.filters.get(key)
        if(value!==null&&/^\d$/.test(value)&&Number(value)<=max)state[key]=Number(value)
      }
      save('filters',state)
    }
    let {t,p,f,c}=state;
    let tab=Math.max(0,['compare','diagnose','action'].indexOf(ctx.step));
    let tasks=get('tasks',[]);
    const refIndex=tasks.findIndex((x,i)=>(x.uid||i)===Number(ctx.ref));
    let openTask=tab===2&&refIndex>=0?refIndex:null;
    const read=(i,month=t,subset=units)=>sum(subset.map(b=>cell(b,i,month,p,f)));
    const summary=()=>[scope,periods[t]+' 1–25 日',products[p],fees[f]].join(' · ');
    const curr=()=>channels[c][0];
    const brief=(v)=>`新单保费 ${fmt(v.sales)} 万元，目标 ${fmt(v.target)} 万元，达成率 ${pct(v.rate)}。费用 ${fmt(v.cost)} 万元，每元费用带来 ${fmt(v.eff,2)} 元保费，新业务价值 ${fmt(v.value)} 万元。`;
    const gap=x=>Math.abs(x.gap)<.01?'刚好达标':(x.gap>0?'距目标还差 ':'超出目标 ')+fmt(Math.abs(x.gap))+' 万元';
    const channelPicker=()=>select('c','选择渠道',channels.map(x=>x[0]),c);
    const more=(i,label)=>`<button class="chx-link" data-chx-drill="${i}" aria-label="查看${channels[i][0]}差异归因">${label}${I('chevron-right',15)}</button>`;
    const tableRow=(name,v,i)=>`<tr><th scope="row"><span class="chx-dot" style="background:${channels[i][1]}"></span>${name}</th>
      <td>${fmt(v.sales)}</td><td><div class="chx-meter"><span><i style="width:${Math.min(v.rate/1.5,100)}%;background:${channels[i][1]}"></i></span>${pct(v.rate)}</div></td>
      <td>${fmt(v.cost)}</td><td>${pct(v.expense)}</td><td>${fmt(v.eff,2)}</td><td>${fmt(v.value)}</td><td>${more(i,'分析')}</td></tr>`;
    function compare(){
      const rows=channels.map((_,i)=>read(i)),all=sum(rows),last=sum(channels.map((_,i)=>read(i,t+1)));
      const worst=rows.reduce((j,v,i)=>v.gap>rows[j].gap?i:j,0);
      const best=rows.reduce((j,v,i)=>v.value>rows[j].value?i:j,0);
      const metrics=[
        ['新单保费',fmt(all.sales),'万元','目标 '+fmt(all.target)+' 万元'],
        ['保费达成率',pct(all.rate),'','较上月同期 '+signed(all.rate-last.rate)+' 个百分点'],
        ['每元费用产出',fmt(all.eff,2),'元','费用率 '+pct(all.expense)],
        ['新业务价值',fmt(all.value),'万元','较上月同期 '+signed((all.value/last.value-1)*100)+'%']
      ];
      return `<div class="chx-overview">${metrics.map(([name,n,u,s])=>`<div><span>${name}</span><strong>${n}<small>${u}</small></strong><span>${s}</span></div>`).join('')}</div>
      <div class="chx-box"><div class="chx-flex"><h3>四类渠道表现</h3><small>金额单位为万元，虚线为达成目标</small><button class="chx-btn chx-end" data-chx="report">${I('bookmark-plus')}保存对比简报</button></div>
      <div class="chx-scroll"><table aria-label="四类渠道横向对比"><thead><tr><th>渠道</th><th>新单保费</th><th>达成率</th><th>费用</th><th>费用率</th><th>每元产出</th><th>新业务价值</th><th>明细</th></tr></thead>
      <tbody>${rows.map((row,i)=>tableRow(channels[i][0],row,i)).join('')}</tbody></table></div>
      <div class="chx-note">${I('sparkles',18)}<div><b>${channels[worst][0]}${gap(rows[worst])}。</b>${channels[best][0]}贡献了 ${pct(rows[best].value/all.value*100)} 的新业务价值。</div>${more(worst,'查看归因')}</div></div>`;
    }
    function diagnose(){
      const v=read(c),last=read(c,t+1),ch=channels[c],color=ch[1];
      const series=Array.from({length:6},(_,i)=>read(c,t+5-i));
      const peak=Math.max(...series.map(r=>r.rate),110)*1.05;
      const specific=[72,26,53,42][c]+(v.rate-90)*.43+p-(unit?1:0);
      const diff=(v.rate-last.rate)*.43;
      const byUnit=units.map(b=>[b[0],read(c,t,[b])]).sort((a,b)=>b[1].gap-a[1].gap);
      const share=byUnit[0][1].gap/Math.max(1,byUnit.reduce((a,b)=>a+Math.max(0,b[1].gap),0));
      return `<div class="chx-note">${I('sparkles',18)}<div><b>${curr()}${gap(v)}。</b>${units.length>1&&v.gap>0?byUnit[0][0]+'占未达标机构缺口的 '+pct(share*100)+'。':''}${ch[2]}较上月同期变化 ${signed(diff)} 个百分点，需核实与保费变化的关系。</div><button class="chx-btn chx-primary" data-chx-tab="2">制定行动${I('arrow-right')}</button></div>
        <div class="chx-columns">
        <div class="chx-box"><h3>近六个月保费达成率</h3><small>每月 1–25 日，虚线为 100% 目标</small>
        <div class="chx-chart"><div class="chx-line" style="bottom:${10000/peak}%"></div>${series.map((v,i)=>`<div title="目标 ${fmt(v.target)} 万元，达成 ${fmt(v.sales)} 万元"><i style="height:${100*v.rate/peak}%;background:${color};opacity:${i<5?'.45':'1'}"></i><b style="bottom:${100*v.rate/peak}%">${pct(v.rate)}</b><span>${6+i-t} 月</span></div>`).join('')}</div>
        <div class="chx-foot">${ch[2]} <b>${pct(specific)}</b>　上月同期 ${pct(specific-diff)}<br><small>渠道专属指标，仅作本渠道纵向比较。</small></div></div>
        <div class="chx-box"><h3>${unit?'月度':'机构'}保费差额</h3><small>实际减目标，单位为万元</small>
        <table><thead><tr><th>${unit?'期间':'机构'}</th><th>目标</th><th>实际</th><th>差额</th></tr></thead><tbody>
        ${(unit?series.map((v,i)=>[(6+i-t)+' 月',v]).reverse():byUnit).map(([name,r])=>`<tr><th scope="row">${name}</th><td>${fmt(r.target)}</td><td>${fmt(r.sales)}</td><td style="color:${r.gap>0?'#ac2034':'#107560'}">${r.gap<0?'+':''}${fmt(-r.gap)}</td></tr>`).join('')}</tbody></table>
        </div></div>
        <div class="chx-box"><div class="chx-flex"><h3>待核实的原因</h3><button class="chx-link chx-end" data-agent="8">经营分析数字员工${I('chevron-right')}</button></div>
        <p>${ch[3]}${c===0&&!unit&&t===0?'可先抽查郑州到期服务及苏州网点质检，核对人手安排与服务记录。':''}</p>
        ${c===0&&t===0&&can('review')?`<div class="chx-flex">${!unit||unit[0]==='郑州'?'<button class="chx-btn" data-go="#/review/T-2611-0063">郑州金水 · 到期服务记录</button>':''}${!unit||unit[0]==='苏州'?'<button class="chx-btn" data-go="#/review/T-2611-0072">苏州园区 · 质检记录</button>':''}</div>`:''}</div>`;
    }
    const draftKey=()=>['draft',t,p,f,c].join('.');
    const draft=()=>get(draftKey(),{plan:0,owner:channels[c][5],due:'2026-12-21',note:channels[c][3]});
    const isManager=['mgr','channel'].includes(ctx.role);
    function action(){
      const d=draft(),v=read(c),ch=channels[c];
      return `<div class="chx-columns">
      <div class="chx-box"><h3>选择跟进方案</h3><p>${curr()}${gap(v)}，当前达成率 ${pct(v.rate)}。</p>
      ${['先核对数据','小范围试点'].map((s,i)=>`<label class="chx-choice"><input type="radio" name="chx-option" data-chx-field="plan" value="${i}" ${i===d.plan?'checked':''}><span><b>${s}</b><small>${ch[i+3]}</small>${i?'占用一周人力，试点前须另行审批。':'无需新增预算，先排除统计偏差。'}</span></label>`).join('')}</div>
      <form class="chx-box"><h3>行动单</h3>
      <div class="chx-fields"><label>责任人<input data-chx-edit="owner" required maxlength="36" value="${safe(d.owner)}"></label><label>反馈期限<input type="date" data-chx-edit="due" min="2026-${String(11-t).padStart(2,'0')}-25" required value="${safe(d.due)}"></label></div>
      <label>执行要求<textarea data-chx-edit="note" required rows="3" maxlength="300">${safe(d.note)}</textarea></label>
      <small>${isManager?'提交后进入本地跟踪清单，不会对外发送。':'仅管理者可确认派发。当前角色可保存草稿。'}</small>
      <div class="chx-flex"><button class="chx-btn" type="button" data-chx="draft">保存草稿</button>${isManager?'<button class="chx-btn chx-primary" type="submit">确认派发（模拟）</button>':''}</div></form></div>
      <div class="chx-box"><h3>跟踪清单 · ${scope}</h3>
      ${tasks.length?tasks.map((a,i)=>`<div class="chx-entry"><div class="chx-flex"><b>${safe(a.title)}</b><small>${safe(a.owner)} · ${safe(a.due)} 前反馈</small><button class="chx-link chx-end" data-chx-item="${i}">${a.result?'已反馈':'待反馈'} ${I(openTask===i?'chevron-up':'chevron-down')}</button></div>
        ${openTask===i?`<small>${safe(a.meta)}</small><p>${safe(a.note)}</p>${a.result?`<p>办理结果　${safe(a.result)}</p>`:`<textarea data-chx-result rows="2" aria-label="办理结果" maxlength="300" placeholder="填写实际结果、未完成事项和后续安排"></textarea><button class="chx-btn" data-chx="close">记录结果</button>`}`:''}</div>`).join(''):'<p>暂无派发记录，确认行动单后可在这里跟踪反馈。</p>'}</div>`;
    }
    ctx.assist?.(()=>{
      const rows=channels.map((_,i)=>read(i)),all=sum(rows)
      const max=k=>rows.reduce((r,v,i)=>v[k]>rows[r][k]?i:r,0)
      const high=max('value'),focus=tab?c:max('gap'),eff=max('eff')
      const alt=sum(units.flatMap(b=>channels.map((_,i)=>cell(b,i,t,p,1-f))))
      function drill(i){c=i;save('filters',{t,p,f,c});goTab(1)}
      return {source:summary(),items:[
       [tab?'当前渠道怎么跟进？':'哪个渠道最值得跟进？',/跟进|达标|差距|缺口|落后|归因|为什么|原因|未达|达成/,channels[focus][0]+gap(rows[focus])+'，达成率为 '+pct(rows[focus].rate)+'。'+channels[focus][3]+' 目前仅能定位差异，原因仍需回查。',tab===1?'制定行动':'查看差异归因',()=>tab===1?goTab(2):drill(focus)],
       ['谁贡献的价值最高？',/价值|贡献|产出|产能|效能/,channels[high][0]+'的新业务价值为 '+fmt(rows[high].value)+' 万元，占全部渠道的 '+pct(rows[high].value/all.value*100)+'。按每元费用带来的保费看，'+channels[eff][0]+'最高，为 '+fmt(rows[eff].eff,2)+' 元。两项指标分别反映价值规模和投入效率。','查看价值第一的渠道',()=>drill(high)],
       ['换费用口径会怎样？',/费用|成本|口径|分摊|费率/,'切换到「'+fees[1-f]+'」，四类渠道合计费用将从 '+fmt(all.cost)+' 万元变为 '+fmt(alt.cost)+' 万元，费用率从 '+pct(all.expense)+' 变为 '+pct(alt.expense)+'。新单保费与精算价值不变。','切换费用口径',()=>{f=1-f;save('filters',{t,p,f,c});goTab(0)}]
      ]}
    })
    function render(){
      ctx.stage?.(['compare','diagnose','action'][tab]);
      root.innerHTML=`<div class="chx-wrap">
        <div class="chx-tabs">${pages.map((n,i)=>`<button data-chx-tab="${i}" aria-pressed="${i===tab}"><span>${i+1}</span>${n}</button>`).join('')}<span class="chx-end">演示数据 · ${scope}</span></div>
        <div class="chx-flex chx-controls">${tab?channelPicker():''}${select('t','观察期间',periods,t)}${select('p','产品范围',products,p)}${select('f','费用归集',fees,f)}
        <button class="chx-link chx-end" data-chx="terms" aria-expanded="false">${I('book-open')}指标口径</button></div>
        <div class="chx-box chx-def" hidden><h3>口径与来源 · V1.2</h3>
        <p>${summary()}。按承保日统计有效新单，历史数据取各月同期。机构按独立核算单位归属，不重复计入。</p>
        <p>新单保费取自承保台账，达成率＝新单保费 ÷ 同期计划。费用取自财务台账，${f?'仅计佣金和直接活动费':'计入佣金、直接活动费和按渠道归集的共享成本'}。费用率＝费用 ÷ 新单保费，每元产出＝新单保费 ÷ 费用。</p>
        <p>新业务价值取自精算价值明细，切换费用展示口径不会重估。渠道部核验计划和保费，财务部确认费用和价值口径。所有数字仅用于演示。</p></div>
        ${[compare,diagnose,action][tab]()}</div>`;
    }
    function goTab(n){
      tab=n;
      render();
      if(root.getBoundingClientRect().top<0)root.scrollIntoView({block:'start'});
    }
    root.onclick=e=>{
      const b=e.target.closest('button');
      if(!b||!root.contains(b))return;
      const a=b.dataset;
      if(a.chxTab!=null)return goTab(+a.chxTab);
      if(a.chxDrill!=null){c=+a.chxDrill;save('filters',{t,p,f,c});return goTab(1)}
      if(a.chxItem!=null){openTask=openTask===+a.chxItem?null:+a.chxItem;return render()}
      if(a.chx==='terms'){const panel=root.querySelector('.chx-def');panel.hidden=!panel.hidden;b.setAttribute('aria-expanded',String(!panel.hidden))}
      if(a.chx==='report')ctx.record(scope+' · '+(11-t)+' 月渠道对比',summary()+'\n'+channels.map(([name],i)=>name+'　'+brief(read(i))).join('\n')+'\n数据来源为演示承保、财务、精算台账。费用和价值须经财务核验。');
      if(a.chx==='draft'){const d=draft();save(draftKey(),d);ctx.record(curr()+' · 行动草稿',summary()+'\n'+d.owner+' · '+d.due+'\n'+d.note)}
      if(a.chx==='close'&&isManager&&openTask!==null){
        const result=root.querySelector('[data-chx-result]').value.trim();
        if(!result)return ctx.toast('请先填写办理结果');
        const task=tasks[openTask];
        task.result=result; save('tasks',tasks);render();
        ctx.record(task.title+' · 办理结果',task.meta+'\n'+task.owner+' · '+task.due+'\n'+task.note+'\n反馈　'+result);
      }
    };
    root.oninput=e=>{
      const key=e.target.dataset.chxEdit;
      if(key)save(draftKey(),{...draft(),[key]:e.target.value});
    };
    root.onchange=e=>{
      const k=e.target.dataset.chxField;
      if(!k)return;
      const n=+e.target.value;
      if(k==='plan'){
        const d=draft();d.plan=n;d.note=channels[c][3+n];save(draftKey(),d);
        root.querySelector('[data-chx-edit="note"]').value=d.note;
        return;
      }
      if(k==='t')t=n;if(k==='p')p=n;if(k==='f')f=n;if(k==='c')c=n;
      save('filters',{t,p,f,c});render();
      root.querySelector('[data-chx-field="'+k+'"]')?.focus({preventScroll:true});
    };
    root.onsubmit=e=>{
      e.preventDefault();if(!isManager||tab!==2)return;
      const d=draft();
      if(!d.owner.trim()||!d.note.trim()||!d.due)return ctx.toast('请补齐行动单信息');
      const item={...d,uid:Date.now(),filters:{t,p,f,c},title:curr()+' · '+['数据核对','试点评估'][d.plan],meta:summary()+'。'+brief(read(c))};
      if(tasks.some(x=>!x.result&&x.meta===item.meta&&x.note===item.note&&x.owner===item.owner))return ctx.toast('同一行动正在跟踪，请勿重复派发');
      tasks.unshift(item);save('tasks',tasks);openTask=0;render();
      ctx.record(item.title+' · 待反馈',item.meta+'\n'+d.owner+' · '+d.due+'\n'+d.note);
      root.querySelector('.chx-entry')?.scrollIntoView({block:'nearest'});
    };
    if(openTask!==null&&tasks[openTask].filters)({t,p,f,c}=tasks[openTask].filters)
    render();
    if(openTask!==null)root.querySelector('[data-chx-item="'+openTask+'"]')?.scrollIntoView({block:'center'})
  };
})();
