// Deterministic, redacted demo snapshots. No live tools, customer data or model requests.
// Times are relative to the trace start. A retry is a distinct node linked to the first attempt.
function rhTraceFixtures(stationRun){
 const list=stationRun?[stationRun]:[]
 const sz='苏州分公司',zz='郑州分公司',gd='广东分公司',js='江苏分公司',all='全公司'
 const profiles=typeof AGENTS==='undefined'?null:AGENTS
 const models=['DeepSeek-V3.2','Doubao-1.5-pro','Qwen3-235B','Doubao-1.5-pro','DeepSeek-R1','Qwen3-235B','DeepSeek-V3.2','Qwen3-235B','DeepSeek-R1','DeepSeek-R1','Doubao-1.5-pro','DeepSeek-V3.2']
 const versions=['v2.3','v3.0','v1.8','v2.4','v2.2','v1.9','v1.2','v3.1','v2.6','v1.3','v2.1','v1.7']
 const tool=(tool,name,input,output,duration=191,meta={})=>({type:'tool',tool,name,input,output,duration,meta})
 const lookup=(name,query,docs)=>({type:'retrieval',name,input:{检索条件:query,知识快照:'KB-20261125'},output:{命中数:docs.length,引用:docs},duration:147+docs.length*29})
 const event=(name,input,output)=>({type:'event',name,input,output,duration:24})
 const pass=(name,input,output)=>({type:'guardrail',name,input,output,duration:39})
 const timeOf=(ms)=>new Date(ms+28800000).toISOString().slice(0,-1)+'+08:00'
 const failures=[
  ['IMAGE_TIMEOUT','影像服务响应超时'],['POLICY_TIMEOUT','保单查询超时'],['KB_BUSY','知识检索服务繁忙'],
  ['MEDIA_TIMEOUT','录音索引请求超时'],['RULE_UNAVAILABLE','核保规则服务暂不可用'],['POLICY_TIMEOUT','团单查询超时'],
  ['OCR_BUSY','识别队列已满'],['INDEX_REBUILD','知识索引切换中'],['DW_TIMEOUT','渠道台账查询超时'],
  ['IMAGE_TIMEOUT','影像指纹读取超时'],['KB_BUSY','产品知识检索超时'],['RATE_TIMEOUT','费率服务响应超时']
 ]
 function sample(agent,when,ref,scope,source,title,input,steps,result,gate=null,failAt=-1){
  const [day,clock]=when.split(' '),ts=Date.parse('2026-11-'+day+'T'+clock+'.000+08:00')
  const tag=ref.replace(/^T-2611-/,'').replace('-2611-','-')
  const id='TR-2611'+day+'-'+tag,session='S-'+ref.replace(/^T-/,'')
  const version=versions[agent],model=profiles?.[agent]?.model||models[agent]
  const [code,reason]=failures[agent]
  // Expose the failed invocation as well as its later recovery in the same session.
  function build(failed){
   const traceId=id+(failed?'-A1':''),nodes=[]
   let pos=0
   const append=(parent,step)=>{
    const node={id:'n'+(nodes.length+1),parent,status:'ok',start:pos,...step}
    nodes.push(node);pos+=node.duration
    return node
   }
   const group=(name,details,fn)=>{
    const obj=append(null,{type:'agent',name,input:details,output:{},duration:9})
    obj.output=fn(obj)
    pos+=8
    obj.duration=pos-obj.start
    return obj
   }
   const ordinal=failAt<0?1:failed?1:2
   const identity={traceId,session,业务编号:ref,版本:version,调用序号:ordinal,模拟:true}
   if(ordinal===2)identity.前次失败记录=id+'-A1'
   append(null,{...event('接收任务与核对范围',input,{受理:true,机构:scope,输入已脱敏:true}),meta:identity})
   const data=group('收集业务材料',{业务编号:ref,来源:source},parent=>{
    const facts={}
    for(const [i,step] of steps.entries()){
     if(i===failAt&&failed){
      const fail=(attempt,previous)=>{
       const duration=code.includes('TIMEOUT')?1200:132
       return append(parent.id,{...step,name:step.name+(attempt===1?'':' · 自动重试'),duration,status:'error',error:reason,output:{错误码:code,错误说明:reason,获取到数据:false},meta:{attempt,maxAttempts:2,...(previous?{retryOf:previous.id}:{})}})
      }
      const first=fail(1)
      append(parent.id,{...event('等待工具重试',{失败节点:first.id,错误码:code},{等待毫秒:300,下一次尝试:2}),duration:300})
      const second=fail(2,first)
      parent.status='error';parent.error=reason
      return {已获取:facts,失败工具:step.tool,最后失败节点:second.id,错误码:code,重试次数:1}
     }
     let retry=null
     if(ref==='T-2611-0081'&&i===failAt){
      retry=append(parent.id,{...step,name:step.name+' · 首次请求',duration:1200,status:'error',error:reason,output:{错误码:code,错误说明:reason},meta:{attempt:1,maxAttempts:2}})
      append(parent.id,{...event('等待工具重试',{失败节点:retry.id},{等待毫秒:300}),duration:300})
     }
     const node=append(parent.id,retry?{...step,name:step.name+' · 自动重试',meta:{...step.meta,attempt:2,retryOf:retry.id,maxAttempts:2}}:step)
     facts[node.id]=node.output
    }
    return facts
   })
   let output,status
   if(failed){
    status='error'
    output={结果:'本次运行失败',工具:data.output.失败工具,错误码:code,说明:reason,业务写回:false,后续:'原任务进入重跑队列',重跑记录:id}
    append(null,{...event('中止本次处理',{失败阶段:data.id,错误码:code},output),status,error:reason})
   }else{
    const inference=group('生成与校验结果',{业务编号:ref,材料节点:data.id},parent=>{
     const usage=[Math.round(328+JSON.stringify(data.output).length*1.3),Math.round(64+JSON.stringify(result).length*1.1)]
     const llm=append(parent.id,{type:'generation',name:'生成'+title+'结果',model,tokens:usage,duration:358+usage[1]*5,
      input:{任务:title,结构化请求:input,引用材料:data.output,输出约束:'仅依据给定材料生成结构化结果，保留缺失项。'},
      output:result,meta:{promptVersion:'rh-'+(1001+agent)+'-'+version,temperature:0,finishReason:'stop'}})
     const decision=append(parent.id,{...pass('校验输出与复核条件',{结果节点:llm.id,校验项:['结构完整性','数据脱敏','授权范围']},{格式通过:true,脱敏通过:true,需人工复核:!!gate,触发条件:gate?.[0]||'无'}),status:gate?'review':'ok'})
     parent.status=decision.status
     return {结果:result,需人工复核:!!gate}
    })
    status=inference.status
    output={...result,处理状态:gate?'待人工复核':'已完成',...(gate?{复核原因:gate[0],接收岗位:gate[1]}:{})}
    if(gate&&profiles?.[agent]?.tools.includes('task.create')){
     append(null,tool('task.create','创建人工复核任务',{业务编号:ref,岗位:gate[1],触发条件:gate[0],模式:'模拟'},{任务号:ref,状态:'待领取'},104))
    }
    append(null,{...event(gate?'移交人工复核':'返回处理结果',{结果节点:inference.id,业务编号:ref},output),status})
   }
   list.push({id:traceId,session,agent,ref,title:failed?title+' · 首次运行':title,start:timeOf(ts-(failed?75000:0)),scope,source,version,status,input,output,nodes})
  }
  if(failAt>=0)build(true)
  build(false)
 }
 // 01 理赔初审。初审只生成补件草稿，给付与发送均需独立确认。
 sample(0,'26 10:47:28','T-2611-0081',sz,'审核台','重疾理赔初审',
  {报案号:'CLM-2611-0081',申请类别:'重大疾病',申请金额元:500000,影像数:9},[
   tool('claim.query','读取报案与保单',{claimId:'CLM-2611-0081',include:['coverage','waitingPeriod']},{保单:'P********0318',产品:'仁心保贝 E 款',基本保额元:500000,已生效月数:14,等待期天数:90,状态:'有效'},183),
   tool('image.read','提取病理与申请书字段',{claimId:'CLM-2611-0081',documents:9,mode:'masked_fields'},{字段数:46,平均置信度:0.94,重复件:0,病理分期:'T1aN0M0 · I 期',分期置信度:0.97,病理与出院小结一致:true,收款账户:null},614),
   lookup('检索条款与材料清单','仁心保贝 E 款 · TNM I 期 · 初审材料',[
    {id:'k-thyroid-ca',编号:'RH-CLAUSE-2026-108',片段:'示例责任分类为轻症',匹配度:0.98},
    {id:'k-rxbb-overview',片段:'轻症给付比例为基本保额的 30%',匹配度:0.97},
    {id:'k-claim-docs',片段:'申请材料需包含收款账户信息',匹配度:0.95}]),
   event('比对申请类别与试算金额',{申报:'重大疾病',示例责任:'轻症',基数元:500000,给付比例:0.3},{类别一致:false,试算元:150000}),
   tool('notice.supplement','生成补件通知草稿',{claimId:'CLM-2611-0081',missing:['银行账户信息'],draftOnly:true},{草稿号:'DRAFT-0081',已发送:false},82)
  ],{建议:'按轻症给付 15 万元，补充银行账户信息',置信度:0.86,已给付:false,引用:['k-thyroid-ca','k-rxbb-overview','k-claim-docs']},['单笔建议给付金额达到 10 万元，且申请类别不一致','理赔审核员'],1)
 sample(0,'26 10:36:11','T-2611-0079',sz,'审核台','医疗发票与费用清单核对',{报案号:'CLM-2611-0079',发票张数:3},[
  tool('image.read','提取单据合计',{batch:'CLM-2611-0079'},{发票元:18580,清单元:18400,第三张发票检查费元:2840,清单检查费元:2660}),
  event('计算差额',{发票元:18580,清单元:18400},{差额元:180,差异项:'检查费'})
 ],{建议:'核实第 3 张发票与检查费明细',差额元:180,置信度:0.62},['票据金额不一致','理赔审核员'])
 sample(0,'25 16:25:34','CLM-2611-0080',js,'智能工作流','医疗材料完整性校验',{报案号:'CLM-2611-0080'},[
  tool('claim.query','读取材料目录',{claimId:'CLM-2611-0080'},{已收:['申请书','身份证明','发票','费用清单','收款信息']}),
  lookup('检索材料要求','医疗险',['k-claim-docs'])
 ],{缺件:[],结果:'材料齐全，进入责任核对'})
 // 02 续期追踪
 sample(1,'26 10:23:04','T-2611-0077',sz,'续期管理','失联客户续期跟进',{保单:'P********0871',任务:'到期跟进'},[
  tool('policy.query','核对宽限期',{policyRef:'P********0871'},{年交保费元:24000,剩余天数:6,产品:'和悦人生'}),
  tool('customer.query.masked','读取授权联络摘要',{policyRef:'P********0871'},{失联天数:47,原代理人:'已离职',最近联系:'未接通'})
 ],{倾向分:0.78,建议:'安排今日回访',自动外呼:false},['高退保倾向需人工外呼','续期专员'],0)
 sample(1,'25 17:11:32','RN-2611-0938',gd,'定时任务','筛选本周待回访保单',{批次:'RN-0938'},[
  tool('policy.query','汇总到期状态',{windowDays:7},{到期:166,已缴费:128,已安排回访:16}),
  event('剔除已处理项',{总数:166,排除:144},{待安排:22})
 ],{待安排:22,分组:'本周到期'})
 // 03 条款
 sample(2,'26 10:09:22','PD-2611-0260',all,'产品设计工作台','区分保障责任与服务权益',{目标:'小学家庭',版本:'V1',用途:'对外材料草案'},[
  tool('kb.search','查询产品责任',{query:'仁心保贝 E 款'},{文档:'k-rxbb-overview',责任:['重疾','轻症']}),
  lookup('核对服务协议','报告解读与就医协助',['k-health-service'])
 ],{保险责任:['重疾','轻症'],服务权益:['报告解读','就医协助'],建议:'分栏展示并标记履约方'},['对外说明须产品部审核','产品经理'],0)
 sample(2,'25 14:31:21','PD-2611-0258',js,'知典知识平台','提取产品等待期',{产品:'仁心保贝 E 款'},[
  tool('kb.search','查询现行产品条款',{query:'仁心保贝 E 等待期'},{id:'k-rxbb-overview',等待期天数:90,版本:'v1.0'})
 ],{等待期:'90 天',来源:'k-rxbb-overview'})
 // 04 客服质检
 sample(3,'26 10:13:57','T-2611-0072',sz,'审核台','银保通话质检',{通话:'CALL-2611-3321'},[
  tool('call.read','读取脱敏转写',{callId:'CALL-2611-3321'},{时长:'06:42',片段:['03:12 保证收益 4.5%','03:25 一分钱都不会少']}),
  lookup('匹配质检规则','承诺性用语',['k-consumer-suitability','k-dual-record'])
 ],{评分:62,需核对:['03:12','03:25'],建议:'复听两处收益表述'},['疑似承诺收益','客服质检岗'],0)
 sample(3,'25 17:04:25','QC-2611-0937',zz,'智能工作流','检查双录关键环节',{双录号:'DR-0937'},[
  tool('call.read','读取关键时间点',{media:'DR-0937'},{身份告知:'00:05',产品说明:'01:40',风险揭示:'04:11',客户确认:'06:30'})
 ],{检出环节:4,缺失:[]})
 // 05 核保
 sample(4,'26 09:54:23','T-2611-0070',sz,'智能核保工作台','核对健康告知与影像',{投保单:'UW-2611-0070'},[
  tool('uw.rule','读取产品预审规则',{product:'安康医疗',category:'结节'},{规则:'k-uw-thyroid',核对字段:['分级','直径']}),
  event('比对两份材料',{问卷:'3 类',影像:'TI-RADS 3 类'},{分级一致:true,直径毫米:9})
 ],{标记:'非标体',建议:'转核保专员复核原件'},['非标体需要人工核保','核保主管'],0)
 sample(4,'25 10:38:17','UW-2611-0071',js,'智能工作流','核对问卷完整性',{问卷:'UW-2611-0071'},[
  tool('uw.rule','查询必答项',{form:'投保问卷 V3'},{必答项:12,已回答:12})
 ],{缺失项:[],状态:'可进入核保'})
 // 06 团险保全
 sample(5,'26 10:46:05','T-2611-0074',sz,'审核台','团险增员批单核验',{批单:'POS-2611-0074',人数:23,生效日期:'2026-12-01'},[
  tool('policy.query','读取团单与人数限制',{groupPolicy:'G********0127'},{团单有效:true,单次上限:50,保费元:41860}),
  lookup('检索人员变更规则','团险保全',['GP-03 人员增减']),
  event('核对证件识别结果',{总行数:23,平均置信度:0.91},{通过:21,需核对:[{行:7,置信度:0.62},{行:15,置信度:0.58}]}),
  pass('检查上线门槛',{当前准确率:'94.8%',门槛:'95%'},{自动批改:false,模式:'辅助'})
 ],{建议:'核对第 7、15 行证件信息，再全量复核增员名单',待核对行:[7,15],已生效:false},['证件识别置信度低，且数字员工处于回炉期','团险保全岗'],0)
 sample(5,'25 15:48:03','GP-2611-0122',gd,'AI 评测','团单回归样本比对',{测试集:'GP-0122',模式:'沙箱'},[
  tool('policy.query','读取团单测试快照',{fixture:'GP-0122'},{约定人数:12,识别人数:12,一致:12})
 ],{测试结果:'该样本通过',业务写回:false})
 // 07 费控
 sample(6,'26 09:44:31','FIN-2611-1236',js,'费控沙箱','检查重复报销',{报销单:'FIN-2611-1236'},[
  tool('invoice.ocr','提取发票摘要',{receipt:'INV-8***02'},{金额元:612,发票摘要:'INV-8***02'}),
  event('核对历史摘要',{检索项:'INV-8***02'},{重复记录:'FIN-2611-1020'})
 ],{建议:'复核两次提交的费用归属',风险:'疑似重复'},['重复发票须人工核查','财务主管'],0)
 sample(6,'25 16:16:00','FIN-2611-1233',gd,'费控沙箱','差旅单据识别',{报销单:'FIN-2611-1233'},[
  tool('invoice.ocr','读取脱敏票据',{batch:'1233'},{票据数:2,金额元:[210,180]})
 ],{合计元:390,结果:'金额与申请一致'})
 // 08 制度检索
 sample(7,'26 09:41:41','REG-2611-0009',all,'知典知识平台','核查投诉处理时限',{用途:'拟修订对外口径'},[
  tool('kb.search','检索有效制度',{query:'投诉处理时限'},{文档:['k-complaint','消保考核办法'],示例口径:['15 日','10 个工作日']})
 ],{发现:'两份材料的时限单位不同',建议:'交消保部门核实有效版本',已发布:false},['对外口径需合规复核','合规审核岗'],0)
 sample(7,'25 15:35:26','REG-2611-0007',all,'知典知识平台','定位双录资料',{主题:'风险揭示'},[
  tool('kb.search','检索双录条款',{query:'银保 双录'},{id:'k-dual-record',章节:'风险提示'})
 ],{引用:'k-dual-record',命中章节:'风险提示'})
 // 09 经营分析，口径与渠道工作台一致，金额均为万元。
 sample(8,'26 10:43:32','BI-2611-1125',all,'经营驾驶舱','银保渠道缺口归因',{问题:'银保渠道的缺口有多大？',截止日:'2026-11-25'},[
  lookup('核对指标口径','新单保费达成率',['实收新单保费 ÷ 同期目标']),
  tool('dw.query','提取同期渠道台账',{snapshot:'20261125',group:'channel',unit:'万元'},{全公司:{实收:147200,目标:160000},银保:{实收:52480,目标:64000}},375),
  tool('dw.query','按机构分解银保差额',{snapshot:'20261125',channel:'银保',group:'branch'},{苏州:3360,郑州:3840,江苏:160,广东:640,其他机构:3520},314),
  event('核对总分差额',{净缺口:12800,银保缺口:11520,苏州与郑州:7200},{银保缺口占比:'90%',两地占银保缺口:'62.5%'}),
  pass('校验汇总一致性',{机构汇总:11520,渠道合计:11520},{差额:0})
 ],{结论:'银保达成率为 82%，占全公司新单保费缺口的 90%',建议:'先核对苏州和郑州的网点产能',银保缺口万元:11520},null,1)
 sample(8,'25 16:43:12','BI-2611-1124',all,'定时任务','生成续期简报送审稿',{用途:'对外报送草稿'},[
  tool('dw.query','读取续期率快照',{group:'branch',period:'当月'},{全公司:'94.6%',苏州:'93.1%',郑州:'93.8%'}),
  tool('report.generate','创建未发布草稿',{template:'续期月报',mode:'draft'},{文档号:'RPT-1124',已发布:false})
 ],{摘要:'苏州、郑州续期率低于 94%',送审稿:'RPT-1124'},['外部报送前需确认','财务主管'])
 // 10 反欺诈
 sample(9,'26 09:37:29','T-2611-0055',sz,'审核台','住院频次异常筛查',{时间窗口天数:30,模式:'沙箱'},[
  tool('claim.query','汇总同期住院记录',{scope:'同一机构',days:30},{次数:4,关联案件:2}),
  tool('image.read','核对影像指纹',{batch:'0055'},{匹配数:2})
 ],{风险分:0.78,建议:'转调查核实',已定性:false},['风险分达到 0.7 观察线','调查岗'],1)
 sample(9,'25 11:02:27','FR-2611-0046',js,'AI 评测','影像重复检测',{测试样本:'FR-0046'},[
  tool('image.read','读取影像指纹',{batch:'FR-0046'},{影像数:4,不同指纹数:4})
 ],{重复件:0,结果:'未发现重复影像'})
 // 11 银保
 sample(10,'26 09:30:15','T-2611-0063',zz,'渠道经营工作台','到期保单转保材料检查',{网点:'郑州金水',到期日:'2026-12-15'},[
  tool('kb.search','读取适当性材料',{query:'银保 适当性 双录'},{引用:['k-consumer-suitability','k-dual-record']}),
  event('核对待办清单',{备选草案:2,双录状态:'待安排'},{需确认:['客户意愿','信息披露']})
 ],{结果:'两份草案待网点核对',已对客发送:false},['需由网点核对客户需求','渠道负责人'],0)
 sample(10,'25 14:18:52','BC-2611-0091',gd,'渠道经营工作台','核对网点培训材料',{主题:'双录检查清单'},[
  tool('kb.search','检索双录文件',{query:'双录流程'},{id:'k-dual-record',环节数:4})
 ],{已匹配:'k-dual-record',用途:'内部培训'})
 // 12 团险报价
 sample(11,'26 09:11:38','QT-2611-0257',js,'团险报价','大单报价试算',{人数:520,方案:'基础医疗',用途:'内部试算'},[
  lookup('查询团险费率快照','基础医疗',['GRP-RATE-26-V2']),
  tool('premium.calc','执行团体保费试算',{人数:520,示例单价元:860},{测算金额元:447200,币种:'CNY'})
 ],{试算金额元:447200,报价状态:'待审核',已发送:false},['人数达到 500 人','团险核保岗'],1)
 sample(11,'25 13:37:21','QT-2611-0251',zz,'团险报价','小组报价草案',{人数:36,方案:'基础医疗'},[
  tool('premium.calc','计算批次保费',{人数:36,示例单价元:860},{测算金额元:30960}),
  tool('report.generate','排版试算草稿',{template:'团险报价',amount:30960},{草稿号:'Q-0251',已发送:false})
 ],{文档:'Q-0251',合计元:30960})
 // Every item in the review queue links to the corresponding pre-review snapshot.
 sample(5,'26 09:08:14','T-2611-0068',all,'审核台','退保申请材料复核',{申请号:'POS-2611-0068'},[
  tool('policy.query','读取合同与现金价值快照',{request:'POS-2611-0068'},{已交保费元:500000,现金价值元:461400,已生效月数:8}),
  lookup('查询退保办理清单','退保申请',['k-surrender','k-cooling-off']),
  event('核对金额与复核标记',{保费元:500000,现金价值元:461400},{差额元:38600,需合规复核:true})
 ],{待办:['核对书面告知材料','确认合规复核状态'],已退费:false},['需合规岗位复核','合规审核岗'])
 sample(0,'26 09:01:30','T-2611-0065',all,'审核台','受益人变更材料核对',{报案号:'CLM-2611-0065'},[
  tool('claim.query','定位变更申请',{claimId:'CLM-2611-0065'},{变更申请:'POS-2609-1183',申请金额元:500000}),
  tool('image.read','提取签字栏状态',{document:'POS-2609-1183',mode:'signature_presence'},{投保人签字:true,被保险人签字:false}),
  lookup('查询材料清单','受益人变更',['k-beneficiary','k-claim-docs'])
 ],{缺项:'被保险人签字',建议:'进一步核实变更材料',已给付:false},['签字栏缺失','理赔审核员'])
 sample(3,'26 08:52:43','T-2611-0060',zz,'审核台','双录揭示环节复核',{双录号:'DR-2611-0912'},[
  tool('call.read','读取双录转写摘要',{media:'DR-2611-0912'},{时长:'12:18',身份告知:'00:05',产品说明:'01:40',客户确认:'12:10',风险揭示:null}),
  lookup('核对双录关键环节','风险提示',['k-dual-record'])
 ],{发现:'未检出分红不确定性提示',建议:'核对原始录音并确认是否需要补录'},['关键环节需核验','客服质检岗'])
 sample(4,'26 08:40:19','T-2611-0058',sz,'审核台','核保规则版本复核',{投保单:'UW-2611-0058'},[
  tool('uw.rule','读取命中规则快照',{request:'UW-2611-0058'},{规则:'k-uw-bp',版本:'v2.0',有效期至:'2026-12-31'}),
  pass('校验版本有效期',{核对日:'2026-11-26',有效期至:'2026-12-31'},{在有效期内:true,即将到期:true})
 ],{建议:'提交核保主管确认并安排知识复审',规则版本:'v2.0'},['引用的规则即将到期','核保主管'])
 return list.sort((a,b)=>b.start.localeCompare(a.start))
}

// Aggregate snapshots used by both the pilot Q&A and the station simulation.
// Keep explicit measurement units. An app login, a request and an order are different events.
const rtFamPeriod={驿站:'甲企园区站',所属机构:'苏州分公司',统计期:'2026-10',对比期:'2026-09',范围:'单站试点 · 模拟汇总'}
const rtFamFacts={
 login:{白名单员工:10000,上月登录员工:4000,本月登录员工:5000,上月登录率:'40%',本月登录率:'50%',分母:'同一批白名单员工，家属另计',各单位登录人数变化:{总部:1000,一部:200,二部:-200}},
 supply:{服务:'线上自费体检加项',有效需求:1000,有可约选项:800,未匹配:200,无周末时段:120,附近无网点:50,缺少品类:30,匹配率:'80%',支付订单:500,全额退款:40,完成服务:460,确认收入元:46000,每百条需求确认收入元:4600,上月:{有效需求:800,匹配率:'90%',确认收入元:42000,每百条需求确认收入元:5250}},
 station:{成立日期:'2026-05-01',月序:6,线上确认收入元:46000,线下独立订单收入元:53000,变动成本元:59400,固定费用元:40000,当月经营利润元:-400,原计划利润元:1000,参考排班费元:1200,单笔贡献元:40},
 ai:{同类需求数:1000,原流程工时:120,辅助后工时:80,节省工时:40,复核异常及返工增加小时:19,核算范围:'含人工复核、异常处理和返工，释放工时不抵扣驿站成本'}
}
function rtFamEvidence(topic){
 return topic==='overview'?rtFamFacts:rtFamFacts[topic]
}
function rtFamRun(j,trial){
 const {slots,pay,fee,orders,revenue,profit,delta}=trial
 const {login,supply,station,ai}=rtFamFacts
 const match={可约需求:supply.有可约选项,匹配率:supply.匹配率,未匹配需求:supply.未匹配,无周末时段:supply.无周末时段,附近无网点:supply.附近无网点,缺少品类:supply.缺少品类}
 const args={新增名额:slots,匹配后付费率:pay+'%',履约率:'92%',每单收入元:100,每单变动成本元:60,新增排班费元:fee,原月利润元:station.当月经营利润元}
 const projection={预计新增履约单数:+orders.toFixed(4),预计新增确认收入元:+revenue.toFixed(2),预计新增变动成本元:+(orders*60).toFixed(2),新增排班费元:fee,预计利润变化元:+delta.toFixed(2),试算后月利润元:+profit.toFixed(2)}
 const outcome={...projection,待核实:['新增名额能否承接原未匹配需求','付费意愿与采购报价','是否挤占已有预约'],复核岗位:'驿站运营负责人',已采购:false,已发出通知:false}
 j.log('guardrail','核查站点与统计范围',rtFamPeriod,{允许:'单站授权汇总',敏感明细:'不读取',跨期比较:'两个完整自然月'})
 j.step(8,'核对登录和需求归类',rtFamPeriod,({tool,child})=>{
  tool('dw.query','读取员工登录汇总',{...rtFamPeriod,指标:['R000002','R000003','R000004']},login)
  const grouping={品类:supply.服务,去重规则:'同一用户、同类服务、同一预约周期',保留无结果请求:true}
  tool('dw.query','按服务与预约周期归类',{...rtFamPeriod,...grouping},{上月有效需求:800,本月有效需求:supply.有效需求})
  tool('dw.query','核查下单前的可约库存快照',{品类:supply.服务,有效需求:supply.有效需求,匹配条件:['时段','网点','品类','价格','权益资格'],未匹配归因:'一条需求只记首要原因'},match)
  child('guardrail','核实未匹配原因合计',match,{合计:match.无周末时段+match.附近无网点+match.缺少品类,未匹配需求中周末缺号占比:'60%'},28)
  return {登录率:login.本月登录率,有效需求:supply.有效需求,...match}
 })
 j.step(8,'核对支付、履约和财务记录',{服务:supply.服务,匹配需求:match.可约需求},({tool,child})=>{
  tool('dw.query','关联支付、退款与已履约订单',{...rtFamPeriod,服务:supply.服务,排除:'未到观察期及重复统计的订单'},{支付单数:supply.支付订单,已匹配未支付:300,全额退款单数:supply.全额退款,完成单数:supply.完成服务,匹配后付费率:'62.5%',履约率:'92%'})
  tool('dw.query','按收入归属站核对单站损益',{...rtFamPeriod,口径:'线上下单、线下履约仅确认一次。排除退款及重复订单。'},station)
  child('guardrail','核对财务合计',{线上履约单数:supply.完成服务,单笔确认收入元:100,线下独立收入元:53000,总成本元:99400},{合计收入元:99000,月利润元:station.当月经营利润元,对账差额元:0},36)
  tool('dw.query','比较同工作量下的运营工时',{需求条数:1000,按相同质检标准:true},ai)
  return {匹配后付费率:'62.5%',履约率:'92%',当月经营利润元:station.当月经营利润元,节省工时:ai.节省工时}
 })
 j.step(8,'测算补充周末名额的影响',args,({tool,generate})=>{
  tool('report.generate','试算增量收入、成本与利润',{...args,假设:'每个新增名额匹配一条原未满足的需求，其他业务不变',计算规则:'按未取整期望单量计算，最后展示金额'},projection)
  generate({任务:'概括财务影响并列出人工复核项',输入:args,试算:projection,未匹配原因:match,约束:'仅供内部评估，不执行采购'},outcome,undefined,'生成复核摘要')
  return outcome
 })
 j.log('guardrail','保留人工复核',{岗位:outcome.复核岗位,待核实:outcome.待核实},{状态:'待人工核实',已自动下单:false,写入生产系统:false},24,{status:'review'})
 return j.finish(outcome,'review')
}
