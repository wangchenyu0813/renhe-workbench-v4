(() => {
  'use strict';
  const tabs = {journey:'服务旅程', handoff:'人工转办', follow:'服务回访'};
  const people = {mgr:'公司总经理',biz:'理赔审核员',cfg:'AI 运营负责人',channel:'渠道负责人',product:'产品经理'};
  const stages = [
    {name:'了解与咨询', icon:'messages-square', time:'2025.09.08', phase:'已答复', title:'家长咨询少儿重疾保障',
      ask:'如果孩子以后需要住院，健康服务和保险赔付能一起申请吗？',
      known:'已调出产品责任概览和健康服务说明。两项申请分别由保险公司和健康服务机构处理。', 
      human:'向监护人解释服务范围与保险责任，涉及具体给付时请理赔人员核对合同。',
      links:[['k-rxbb-overview','产品责任概览'],['k-health-service','仁和家健康服务']],
      owner:'客服专员',reason:'客户要求人工解释',tip:'首次响应 38 秒 · 转人工 1 次',meta:'咨询记录'},
    {name:'投保与核保', icon:'file-check', time:'2025.09.12', phase:'已承保',title:'核对投保材料与授权',
      ask:'孩子的资料已经交过了，还需要重新上传监护关系证明吗？',
      known:'历史投保记录中已有监护关系材料和授权凭据。保单于 2025 年 9 月 12 日生效。',
      human:'核保岗确认授权范围和材料有效期，仅对缺失或失效的材料发起补充请求。',
      links:[['k-disclosure','如实告知义务'],['k-rxbb-overview','投保条件']],
      owner:'核保审核岗',reason:'材料有效性待核实',tip:'材料一次通过 · 补件 0 次',meta:'投保记录'},
    {name:'服务与健康', icon:'heart-pulse', time:'2026.11.24', phase:'待人工核对', title:'确认理赔补件与服务安排',
      ask:'病理报告和身份证明都交过了，还差什么材料？可以请人工帮我核对一下吗？',
      known:'申请书、病理报告和身份证明已有影像。申请书中的收款账户为空，需核实其他材料中是否已有有效凭据。',
      human:'理赔岗先核对已有材料，再告知监护人补件范围和安全提交入口。按需协助预约健康服务。',
      links:[['k-claim-docs','理赔材料清单'],['k-health-service','健康服务说明']],
      owner:'理赔审核岗',reason:'客户要求人工核对补件',tip:'已接收 3 类资料 · 1 项待核对',meta:'报案记录'},
    {name:'续期与经营', icon:'calendar-clock', time:'2027.09.12', phase:'计划中',title:'提前确认下一期服务安排',
      ask:'后续提醒请发到小程序，工作日白天不方便接电话。',
      known:'已提取客户的联系偏好。下期缴费日为计划值，届时需核验保单状态、缴费安排和授权。',
      human:'续期专员先检查在处理赔及当前保单状态，再由客户确认后续服务方式。未获授权前不触达。',
      links:[['k-reinstate','效力中止与复效'],['k-rxbb-overview','产品责任概览']],
      owner:'续期服务岗',reason:'确认续期服务安排',tip:'计划提前 30 天核对 · 尚未触达',meta:'服务计划'}
  ];
  const esc = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const time = () => new Date().toLocaleString('zh-CN',{hour12:false});
  const recipients = [...stages.map(d=>d.owner),'投诉处理岗'];
  const outcomes = ['已确认安排','需再次跟进','未联系上','客户提出异议'];
  const feedback = ['满意','一般','不满意','未评价'];
  window.rhFamily=(root,ctx)=>{
    const I=(name,n=16)=>ctx.icon(name,n);
    const scope=ctx.role==='biz'?'苏州分公司':ctx.scope || '全公司';
    const linked=['苏州分公司','全公司'].includes(scope);
    const family=({'广东分公司':'黄*晨','郑州分公司':'陈*泽','江苏分公司':'林*辰'})[scope] || '王*涵';
    const prefix='family.1.'+ctx.role+'.'+(linked?'苏州':scope);
    let page=Object.hasOwn(tabs,ctx.step)?ctx.step:'journey';
    const state=ctx.load(prefix,null)||{idx:2,rows:[{},{},{},{}],events:[]};
    if(stages[+ctx.ref])state.idx=+ctx.ref;
    const save=()=>ctx.save(prefix,state);
    const btn=(action,text,cl='')=>`<button type="button" data-fmx="${action}" class="fmx-btn ${cl}">${text}</button>`;
    const select=(key,label,items,index)=>`<label>${label}<select data-fmx-key="${key}">${items.map((v,i)=>`<option value="${i}" ${index===i?'selected':''}>${v}</option>`).join('')}</select></label>`;
    const review=()=>linked&&ctx.role!=='cfg'?`<button class="fmx-link" data-go="#/review/T-2611-0081">查看理赔审核 ${I('arrow-up-right',15)}</button>`:'';
    const entry=()=>state.rows[state.idx];
    const stage=()=>stages[state.idx];
    const status=i=>state.rows[i].status||stages[i].phase;
    const caseName=()=>family+'家庭 · '+stage().name;
    const addEvent=(action,description)=>{
      const item={idx:state.idx,action,description,at:time()};
      state.events.unshift(item); save();
      ctx.record(caseName()+' · '+action, [caseName()+' · '+(linked?'苏州分公司':scope),item.at+' · '+people[ctx.role],description,'状态　'+status(state.idx),'仅限本地模拟，未联系客户或写入业务系统。'].join('\n'));
    };
    const ask=()=>`<div class="fmx-quote"><div>监护人留言 <span>仁和家小程序 · 示例</span></div><p>“${stage().ask}”</p></div>`;
    function timeline(){
      return `<section class="fmx-path"><div class="fmx-row"><div class="fmx-id"><span>${I('users',22)}</span><div><b>${family}家庭</b><small>${linked?'苏州分公司':scope} · 被保险人 12 岁 · 监护人代办</small></div></div>
        <div class="fmx-policy"><b>仁心保贝 E 款</b><small>${linked?'保单尾号 0318 · ':''}2025.09.12 生效</small></div></div>
        <div class="fmx-rail">${stages.map((d,i)=>`<button data-fmx="stage-${i}" aria-pressed="${i===state.idx}"><span>${I(d.icon,21)}</span><b>${d.name}</b><small>${d.time}</small><em>${status(i)}</em></button>`).join('')}</div></section>`;
    }
    function activity(){
      const data=state.events;
      return `<aside class="fmx-panel"><div class="fmx-row"><h3>家庭服务记录</h3><small>共 ${data.length+3} 条</small></div><div class="fmx-log">
      ${data.map(v=>`<details><summary><b>${v.action}</b><small>${stages[v.idx].name} · ${v.at}</small></summary><p>${esc(v.description)}</p></details>`).join('')}
      ${[[2,'收到人工核对请求','监护人已提交理赔材料。'],[1,'保单生效','保险合同已送达监护人。'],[0,'完成首次咨询','已解释保险责任与服务权益。']].map(([i,title,desc])=>`<button data-fmx="stage-${i}"><b>${title}</b><small>${stages[i].time} · ${stages[i].meta}</small><p>${desc}</p></button>`).join('')}</div></aside>`;
    }
    function journey(){
      const d=stage(), r=entry();
      return `<div class="fmx-row"><h3>${d.title}</h3>${state.idx===2?review():''}</div>${ask()}
        <div class="fmx-topic">${I('sparkles',17)}<div><b>AI 核对摘要</b><p>${d.known}</p><div class="fmx-group">${d.links.map(([id,name])=>`<button class="fmx-link" data-kbid="${id}">${I('book-open',14)} ${name}</button>`).join('')}</div></div></div>
        <div class="fmx-topic">${I('headphones',17)}<div><b>${r.owner||d.owner}</b><p>${d.human}</p></div></div>
        <div class="fmx-bottom"><small>${r.status?'当前进度 · '+r.status:d.tip}</small><div class="fmx-group">${btn('follow','记录回访')}${btn('handoff',(r.sent?'查看转办':'转人工')+' '+I('arrow-right'),'fmx-primary')}</div></div>`;
    }
    function handoff(){
      const r=entry(), d=stage();
      if(r.sent) return `<h3>人工转办单</h3><div class="fmx-done">${I('circle-check',20)}<div><b>${r.status}</b><p>${r.sent} · ${r.owner} · ${r.due}</p></div></div>
        <strong>${esc(r.why)}</strong><p class="fmx-note">${esc(r.memo)}</p><p>${d.human}</p><div class="fmx-group">${!r.received?btn('receive','模拟接单 '+I('check'),'fmx-primary'):btn('follow','登记回访 '+I('arrow-right'),'fmx-primary')}${state.idx===2?review():''}</div>`;
      const reasons=[d.reason,'客户主动选择人工','依据不足或材料不一致','客户投诉或异议'];
      const deadlines=['1 小时内响应','当日内响应','下一工作日响应'];
      const draft=r.draft||{};
      return `<h3>转交人工处理</h3>${ask()}<div class="fmx-field">${select('reason','转办原因',reasons,draft.reason??0)}${select('ownerId','接收岗位',recipients,draft.ownerId??state.idx)}${select('deadline','响应要求',deadlines,draft.deadline??0)}</div>
        <label class="fmx-label">交接摘要<textarea data-fmx-key="memo" maxlength="250">${esc(draft.memo??(d.known+'\n'+d.human))}</textarea></label>
        <div class="fmx-bottom"><small>仅生成演示工单，不发出通知。</small>${btn('send','确认转办 '+I('arrow-right'),'fmx-primary')}</div>`;
    }
    function follow(){
      const r=entry(), e=r.follow||{};
      if(r.sent&&!r.received) return `<h3>等待人工接单</h3><p>${r.owner} 还未接单。模拟接单后即可登记处理结果。</p>${btn('handoff','查看转办单 '+I('arrow-right'),'fmx-primary')}`;
      const result=e.result??0;
      return `<div class="fmx-row"><h3>登记服务回访</h3><small>${r.owner||stage().owner}</small></div>
        <p>${esc(r.memo||stage().human)}</p>
        <div class="fmx-field">${select('result','回访结果',outcomes,result)}${result===2?'':select('rating','客户反馈',feedback,e.rating??3)}${result===0?'':select('next','下次跟进',['1 小时后','次日','3 天后'],e.next??1)}</div>
        <label class="fmx-label">跟进记录<textarea data-fmx-key="message" maxlength="240" placeholder="记录已核实的事项与下一步安排，请勿填写证件、账户或联系方式。">${esc(e.message||'')}</textarea></label>
        <div class="fmx-bottom"><small>${result===0?'保存后关闭本次服务事项。':'保存后将保留一条待跟进事项。'}</small>${btn('log','保存回访记录','fmx-primary')}</div>`;
    }
    ctx.assist?.(()=>{
      const d=stage(),r=entry()
      const go=k=>{page=k;render()}
      return {source:caseName(),items:[
        ['下一步要核对什么？',/核对|材料|缺|下一步|什么|依据/,d.known+' '+d.human,'查看相关依据',()=>kbDrawer(d.links[0][0])],
        ['该交给谁处理？',/谁|转办|交接|人工/,'当前状态为「'+status(state.idx)+'」。建议由'+(r.owner||d.owner)+'接续。'+d.human,'查看人工转办',()=>go('handoff')],
        ['回访怎么记录？',/回访|跟进|记录/,'先记录服务结果与客户反馈。未联系上或客户仍有异议时，选择下一次跟进时间。记录中不要填写客户证件号或银行账户。','填写回访记录',()=>go('follow')]
      ]}
    })
    function render(){
      ctx.stage?.(page);
      root.innerHTML=`<div class="fmx"><nav>${rhFamScope()?'<button data-go="#/workbench/family/ops/overview">经营分析</button><button data-go="#/workbench/family/ops/actions">行动跟踪</button>':''}${Object.entries(tabs).map(([id,label])=>`<button data-fmx="${id}" ${page===id?'aria-current="page"':''}>${label}</button>`).join('')}<small>脱敏家庭样本 · 模拟服务</small></nav>
      ${page==='journey'?timeline():`<div class="fmx-row fmx-context"><b>${caseName()}</b>${btn('journey','返回服务旅程')}</div>`}
      <div class="fmx-layout"><section class="fmx-panel">${({journey,handoff,follow})[page]()}</section>${activity()}</div>
      <small class="fmx-disclaimer">服务转办与回访独立记录，不变更核保、理赔结论或保单状态。</small></div>`;
      save();
    }
    root.oninput=e=>{
      const field=e.target.dataset.fmxKey;
      if(!field)return;
      const r=entry(), obj=page==='handoff'?(r.draft||={}):(r.follow||={});
      obj[field]=e.target.tagName==='SELECT'?+e.target.value:e.target.value;
      save();
    };
    root.onchange=e=>{
      if(e.target.dataset.fmxKey==='result'){render();root.querySelector('[data-fmx-key=result]').focus({preventScroll:true});}
    };
    root.onclick=e=>{
      const b=e.target.closest('[data-fmx]'); if(!b||!root.contains(b))return;
      const action=b.dataset.fmx,r=entry();
      const field=k=>root.querySelector('[data-fmx-key="'+k+'"]');
      const label=k=>field(k)?.selectedOptions[0].textContent;
      const value=k=>field(k).value.trim();
      if(Object.hasOwn(tabs,action))page=action;
      else if(action.startsWith('stage-')){state.idx=Number(action.split('-')[1]);page='journey';}
      else if(action==='send'){
        if(!value('memo')){ctx.toast('请填写交接摘要');field('memo').focus();return;}
        Object.assign(r,{owner:label('ownerId'),why:label('reason'),due:label('deadline'),memo:value('memo'),sent:time(),received:null,status:'待接单'});
        r.draft={};addEvent('已转人工',[r.owner,r.why,r.due,r.memo].join('\n'));
      }else if(action==='receive'&&r.sent){
        r.received=time();r.status='待回访';addEvent('已接单',r.owner+' 已接收转办单。');page='follow';
      }else if(action==='log'){
        if(!value('message')){ctx.toast('请填写跟进记录');field('message').focus();return;}
        const next=label('next');
        r.next=next; r.status=next?'待跟进':'已回访';
        const desc=[r.owner||stage().owner,label('result'),'客户反馈　'+(label('rating')||'未评价'),value('message'),next?'下次跟进　'+next:'本次服务事项已完成。'].join('\n');
        addEvent(next?'已安排再次跟进':'已记录回访',desc);
        r.follow={}; if(!next){r.sent=null;r.received=null;r.memo=null;r.owner=null;}
        page='journey';
      }
      render();
      const focus=root.querySelector('[data-fmx="'+action+'"]');
      focus?.focus({preventScroll:true});
      if(root.getBoundingClientRect().top < -180) root.querySelector('.fmx').scrollIntoView({block:'start'});
    };
    render();
  };
})();
