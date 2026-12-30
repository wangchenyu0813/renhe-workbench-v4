// 知识库解释口径并指向取数入口，检索过程本身不查询业务数值。
;(()=>{
const h=x=>esc(String(x??'')),path='#/workbench/metrics/'
MC.knowledge=(m)=>{
 const c=m.ctx||{t:'all'}
 if(!['doc','all','dom'].includes(c.t)||!MC.intent(m.q))return false
 const id=MC.match(m.q),card=MC.get(id)
 if(!card)return false
 const current=MC.live(card)||card
 const refs=current.kb.filter(k=>KB[k]&&(c.t==='all'||(c.t==='doc'&&c.v===k)||(c.t==='dom'&&KB[k].d===c.v)))
 if(!refs.length)return false
 m.kind='metricDoc';m.cites=refs;m.metricDoc={id,name:current.name,version:current.version,code:current.code,published:!!MC.live(card),refs:current.refs,def:current.def,formula:current.formula,unit:current.unit,period:current.period}
 return true
}
const base=kbAnsHTML
kbAnsHTML=function(m){
 if(m.kind!=='metricDoc')return base(m)
 const x=m.metricDoc
 const sources=m.cites.map((id,i)=>citeRow(id,i,h(x.refs[id]))).join('')
 const changed=m.cites.some(id=>x.refs[id]!==MC.last(id))
 return `<div class="atext"><b>${h(x.name)}</b>　${h(x.code)} · ${h(x.version)}<p>${h(x.def)}</p>
 <div class="mx-formula">${h(x.formula)}　${h(x.unit)}</div><p>${x.published?'统计期间　'+h(x.period)+'。业务数值请在数据服务中按机构权限查询。':'该指标尚未发布，当前只能查看建议口径。'}</p>
 ${changed?'<p>依据已有更新。这里保留该卡绑定的引用版本。</p>':''}</div>
 <div class="cites"><div class="note">口径依据 · 点击核对原文</div>${sources}</div>
 <div class="acts"><button class="act" data-go="${path+encodeURIComponent(x.id)}">查看指标卡</button>${x.published?`<button class="act red" data-go="${path}service?id=${encodeURIComponent(x.id)}">按权限取数</button>`:''}</div>`
}
})()

