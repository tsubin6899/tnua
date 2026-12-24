(()=>{
'use strict'
const root=document.getElementById('daily'),key='tnua-daily-v1',get=id=>root.querySelector('#dr-'+id)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const fmt=n=>n==null?'—':n.toLocaleString('zh-TW'),pct=x=>x==null?'—':(100*x).toFixed(1)+'%',sum=a=>a.reduce((x,y)=>x+y,0)
const aliases=new Map([['考試入學','舞蹈學系七年一貫制'],['學士班','單獨招生'],['研究所碩博士班暨碩士在職專班','研究所碩博士班(含碩士在職專班)'],['碩士班甄試入學','研究所碩博士班甄試'],['碩博士班甄試','研究所碩博士班甄試'],['大學個人申請入學','大學申請入學']])
const canon=c=>aliases.get(c)||c,id=r=>JSON.stringify([r[0],canon(r[1]),r[2]])
function validate(rows){
 const seen=new Set(),lengths=new Map()
 if(!Array.isArray(rows)||rows.length>20000)throw Error('逐日資料格式異常')
 for(const r of rows){
  if(!Array.isArray(r)||r.length<4||r.length>369||!Number.isInteger(r[0])||r[0]<96||r[0]>150||!r.slice(1,3).every(s=>typeof s==='string'&&s.trim()===s&&s.length&&s.length<150&&!/^[=+@-]/.test(s))||!r.slice(3).every(x=>Number.isSafeInteger(x)&&x>=0&&x<10000000))throw Error('逐日報名欄位不完整或數值異常')
  const k=JSON.stringify([r[0],canon(r[1])])
  if(seen.has(id(r))||lengths.has(k)&&lengths.get(k)!==r.length)throw Error('同一管道系所重複或天數不一致，請核對 '+r.slice(0,3).join(' '))
  seen.add(id(r));lengths.set(k,r.length)
 }
 return rows
}
const load=()=>validate(JSON.parse(localStorage.getItem(key)||'[]'))
const headers=n=>['學年度','招生別','系所','合計',...Array.from({length:n},(_,i)=>'第'+(i+1)+'天')]
function sheets(){
 const rows=load()
 return rows.length?[{name:'逐日報名',headers:headers(Math.max(...rows.map(r=>r.length-3))),rows:rows.map(([y,c,d,...a])=>[y,c,d,sum(a),...a])}]:[]
}
function parse([h,...rows]){
 if(!rows.length||h.length<5||JSON.stringify(h)!==JSON.stringify(headers(h.length-4)))throw Error('逐日報名表頭或內容不完整')
 return validate(rows.map(([y,c,d,t,...a])=>{
  while(a.length&&String(a.at(-1)??'').trim()==='')a.pop()
  if(a.length>h.length-4||![y,t,...a].every(x=>/^\d+$/.test(x))||sum(a.map(Number))!==Number(t))throw Error('逐日報名加總或天數異常，請核對 '+y+' '+d)
  return [+y,c,d,...a.map(Number)]
 }))
}
function stage(updates,rows,mode){
 let result=rows
 if(mode==='merge'){const map=new Map(load().map(r=>[id(r),r]));for(const r of rows)map.set(id(r),r);result=[...map.values()]}
 updates.set(key,JSON.stringify(validate(result)))
}
root.innerHTML=`<div class="panel-head"><div><h2>報名進度分析</h2>
<p>校務研究資料庫 · 依報名日序統計人次，含尚未繳費者。與准考證產號及年度結算分開。</p></div>
<label class="btn secondary">載入逐日 JSON<input class="sr-only" id="dr-file" type="file" accept=".json"></label></div>
<div role="status" id="dr-note"></div>
<div class="dr-filters">${[['y','學年度'],['c','招生別'],['d','系所或類別'],['n','觀察至'],['k','截止前區間']].map(([i,l])=>'<label>'+l+'<select id="dr-'+i+'"></select></label>').join('')}</div>
<div id="dr-main"></div>`
function choose(i,list,def){
 const el=get(i),old=el.value
 el.innerHTML=list.map(([v,l])=>'<option value="'+esc(v)+'">'+esc(l)+'</option>').join('')
 el.value=list.some(([v])=>String(v)===old)?old:String(def??list[0]?.[0]??'')
 return el.value
}
const table=(head,body)=>'<div class="dr-scroll" tabindex="0"><table><thead><tr>'+head.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+body.map(row=>'<tr>'+row.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
function plot(label,values,color){
 const high=Math.max(1,...values),x=i=>values.length===1?320:55+i*530/(values.length-1),y=v=>179-135*v/high
 return `<div tabindex="0"><h3>${label}</h3><svg viewBox="0 0 640 216" role="img" aria-label="${label}，第1天起依序為 ${values.join('、')} 人次">
 <path d="M35 179H608 M35 111H608 M35 44H608" fill="none" stroke="currentColor" opacity=".16"/>
 <polyline points="${values.map((v,i)=>x(i)+','+y(v)).join(' ')}" stroke="${color}" stroke-width="3" fill="none"/>
 ${values.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="${color}"><title>第${i+1}天 · ${v}人次</title></circle><text x="${x(i)}" y="${y(v)-12-(values.length>10&&i%2?17:0)}">${fmt(v)}</text><text x="${x(i)}" y="204" opacity=".7">${i+1}</text>`).join('')}</svg></div>`
}
let records=[]
const signed=v=>v==null?'—':(v>0?'+':'')+fmt(v)
function compare(){
 const byChannel=new Map(),issues=[],flagged=new Set()
 function channel(y,c){
  const key=JSON.stringify([y,canon(c)])
  if(!byChannel.has(key))byChannel.set(key,{y,c,days:new Map(),finals:new Map(),total:null})
  return byChannel.get(key)
 }
 for(const [y,c,d,...a] of records)channel(y,c).days.set(d,sum(a))
 const years=new Set(records.map(r=>r[0]))
 for(const [y,c,total,rows] of window.dailyRegistrationTotals?.()||[]){
  if(!years.has(y))continue
  const g=channel(y,c)
  g.total=(g.total??0)+total
  for(const [d,n] of rows)g.finals.set(d,(g.finals.get(d)??0)+n)
 }
 for(const g of byChannel.values()){
  const {y,c,days,finals,total}=g
  if(total==null||!days.size&&!total)continue
  for(const d of new Set([...days.keys(),...finals.keys()])){
   const a=days.get(d),b=finals.get(d)
   if((a??0)===(b??0))continue
   flagged.add(y);g.flag=true
   issues.push([y,c,d,fmt(a),fmt(b),b==null?'—':signed(b-(a??0)),a==null?'無逐日資料':b==null?'無 EIP 對應':'人數不符'])
  }
 }
 issues.sort((a,b)=>b[0]-a[0]||a[1].localeCompare(b[1],'zh-TW'))
 function lookup(y,c,d){
  const g=channel(y,c),a=d?g.days.get(d):sum([...g.days.values()]),b=d?g.finals.get(d):g.total
  return [a,b,b==null?null:b-(a??0)]
 }
 return {channel,lookup,issues,flagged}
}
function reconciliation(audit,y,c,d){
 const [a,b,gap]=audit.lookup(y,c,d)
 const all=audit.issues,here=all.filter(r=>r[0]===y&&canon(r[1])===c&&(!d||r[2]===d))
 const list=rows=>table(['學年度','招生管道','系所','逐日合計','EIP 報名','差異','狀態'],rows)
 const message=b==null?'缺少對應的 EIP 報名資料，請核對完整 Excel。':here.length?'需核對 '+here.length+' 個系所':gap?'管道總數不符':'人數相符'
 return `<section class="dr-check"><h3>全期核對 · ${y} 學年度 · ${esc(c)} · ${esc(d||'全部系所')}</h3>
 <div class="dr-metrics"><div>原始逐日合計<strong>${fmt(a)}</strong></div><div>最終報名人數（EIP）<strong>${fmt(b)}</strong></div><div>差異人次<strong>${signed(gap)}</strong></div><div>核對狀態<strong>${message}</strong></div></div>
 <p>差異＝本機最近匯入的 EIP 報名人數 − 全期逐日合計。正值表示 EIP 較多。缺少逐日列時，差額列出 EIP 未涵蓋於日表的人次。切換觀察日不影響核對，差額不分配到任何一天。</p>
 ${here.length?list(here):''}
 ${all.length?`<details><summary>歷年差異明細 · ${all.length} 項（${[...audit.flagged].sort((a,b)=>a-b).join('、')} 學年度）</summary>${list(all)}</details>`:''}</section>`
}
const lineOptions={kind:'day',span:'0',limit:'all'}
function yearLines(history,c,d,n){
 const host=get('years')
 host.innerHTML=`<h3>歷年逐日報名比較</h3><p>${esc(c)} ｜ ${esc(d||'全部系所')} · 以報名首日對齊，列出所選學年度及之前有紀錄的年度。系所以同名比對。</p>
 <div class="dy-tools"><label>統計方式<select id="dr-kind"><option value="day">每日新增</option><option value="sum">每日累計</option></select></label>
 <label>比較年度<select id="dr-span"><option value="0">全部年度</option><option value="5">最近五個有資料年度</option><option value="3">最近三個有資料年度</option></select></label>
 <label>顯示期間<select id="dr-limit"><option value="all">完整報名期</option><option value="to">觀察至第 ${n} 天</option></select></label></div>
 <div id="dr-lines"></div>`
 const colors=['#00786c','#b97121','#4867bf','#bb4672','#7556b4','#538325','#af4537','#267598','#8f6244','#017f9c','#826b19','#91669b','#355f43','#b84998','#43627b','#955e14']
 let focused=null
 function paint(){
  const cumulative=lineOptions.kind==='sum',metric=cumulative?'累計':'新增'
  const rows=history.slice(0,+lineOptions.span||history.length).map(([year,source],i)=>{
   const raw=source.slice(0,lineOptions.limit==='to'?n:source.length)
   let total=0
   const values=raw.map(v=>{total+=v;return cumulative?total:v})
   return {year,raw,total,values,color:colors[i%colors.length]}
  })
  const count=Math.max(...rows.map(r=>r.raw.length)),width=Math.max(860,80+count*50)
  const peak=Math.max(...rows.map(r=>Math.max(...r.values))),step=Math.max(1,Math.ceil(peak/5))
  const x=i=>count===1?width/2:66+i*(width-98)/(count-1),y=v=>272-v*46/step
  const out=get('lines')
  out.innerHTML=`<p>點選年度可突顯折線，再點一次恢復全部。折線在各年度最後有紀錄日停止，缺少紀錄以「—」表示，0 表示該項統計為零。</p>
  <div class="dy-legend">${rows.map(r=>`<button type="button" data-year="${r.year}" style="--line:${r.color}" aria-pressed="false">${r.year} 學年度</button>`).join('')}</div>
  <div class="dr-scroll" tabindex="0"><svg class="dy-chart" role="img" aria-label="各學年度每日${metric}人次，詳細數字見下表" viewBox="0 0 ${width} 318" style="min-width:${width}px;width:100%;height:auto">
  <text x="32" y="18">人次</text>
  ${Array.from({length:6},(_,i)=>`<path d="M60 ${y(i*step)}H${width-18}" stroke="currentColor" opacity=".14"/><text x="30" y="${y(i*step)+5}">${fmt(i*step)}</text>`).join('')}
  ${Array.from({length:count},(_,i)=>`<text x="${x(i)}" y="301">第${i+1}天</text>`).join('')}
  ${rows.slice().reverse().map(r=>`<g data-series="${r.year}" fill="${r.color}"><polyline points="${r.values.map((v,i)=>`${x(i)},${y(v)}`).join(' ')}" fill="none" stroke="${r.color}" stroke-width="${r===rows[0]?3.6:2}"/>${r.values.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="4"><title>${r.year} 學年度 · 第 ${i+1} 天${metric} ${fmt(v)} 人次</title></circle>`).join('')}</g>`).join('')}</svg></div>
  <h3>各學年度每日${metric}人次</h3><p>合計、日均及單日高峰均採顯示期間的原始新增數。金色標示單日新增最高的日期，不將 EIP 差額補入任何一天。</p>
  ${table(['學年度',...Array.from({length:count},(_,i)=>'第 '+(i+1)+' 天'),'合計','日均','單日高峰'],rows.map(r=>[r.year,...Array.from({length:count},(_,i)=>fmt(r.values[i])),fmt(r.total),(r.total/r.raw.length).toFixed(1),fmt(Math.max(...r.raw))]))}`
  const trs=[...out.querySelectorAll('tbody tr')]
  rows.forEach((r,j)=>{
   const top=Math.max(...r.raw)
   if(top>0)r.raw.forEach((v,i)=>{if(v===top)trs[j].cells[i+1].classList.add('dy-high')})
  })
  const buttons=[...out.querySelectorAll('[data-year]')]
  function highlight(year){
   focused=focused===year?null:year
   buttons.forEach((b,i)=>{
    const on=focused===b.dataset.year
    b.setAttribute('aria-pressed',String(on))
    trs[i].classList.toggle('dy-focus',on)
   })
   for(const g of out.querySelectorAll('[data-series]'))g.style.opacity=!focused||g.dataset.series===focused?1:.12
  }
  buttons.forEach(b=>b.onclick=()=>highlight(b.dataset.year))
  focused=null
 }
 for(const key of Object.keys(lineOptions)){
  const el=get(key);el.value=lineOptions[key]
  el.onchange=()=>{lineOptions[key]=el.value;paint()}
 }
 paint()
}
function draw(reset=false){
 const main=get('main')
 root.querySelector('.dr-filters').hidden=!records.length
 if(!records.length){main.innerHTML='<p>請從資料明細匯入含「逐日報名」工作表的完整 Excel，或載入本機逐日 JSON。</p>';return}
 const audit=compare()
 const years=[...new Set(records.map(r=>r[0]))].sort((a,b)=>b-a)
 const y=+choose('y',years.map(x=>[x,x+' 學年度'+(audit.flagged.has(x)?' ⚠ 有差異':'')]))
 const cs=[...new Set(records.filter(r=>r[0]===y).map(r=>r[1]))]
 const c=choose('c',cs.map(x=>[canon(x),x+(audit.channel(y,x).flag?' ⚠ 有差異':'')]))
 const group=records.filter(r=>canon(r[1])===c),now=group.filter(r=>r[0]===y)
 const missing=audit.issues.filter(i=>i[0]===y&&canon(i[1])===c&&i[6]==='無逐日資料')
 const d=choose('d',[['','全部系所'],...now.map(r=>[r[2],r[2]+(audit.issues.some(i=>i[0]===y&&canon(i[1])===c&&i[2]===r[2])?' ⚠ 待核對':'')]),...missing.map(i=>[i[2],i[2]+' ⚠ 無逐日資料'])])
 const days=now[0].length-3
 if(reset)get('n').innerHTML=''
 const n=+choose('n',Array.from({length:days},(_,i)=>[i+1,'第 '+(i+1)+' 天']),days)
 const k=+choose('k',[1,2,3,5].map(i=>[i,'最後 '+i+' 天']),2)
 const absent=missing.some(i=>i[2]===d)
 get('n').disabled=get('k').disabled=absent
 if(absent){
  main.innerHTML=reconciliation(audit,y,c,d)+'<p>此系所沒有逐日紀錄，無法繪製進度或估算截止前占比。</p>'
  return
 }
 function series(year,dept){
  const a=group.filter(r=>r[0]===year&&(!dept||r[2]===dept))
  return a.length?a[0].slice(3).map((_,i)=>sum(a.map(r=>r[i+3]))):null
 }
 const history=years.filter(v=>v<=y).map(v=>[v,series(v,d)]).filter(x=>x[1])
 const daily=history[0][1].slice(0,n),cum=daily.map((_,i)=>sum(daily.slice(0,i+1))),total=sum(daily)
 const share=a=>a.length>=k&&sum(a)?sum(a.slice(-k))/sum(a):null
 const at=a=>a?.length>=n?sum(a.slice(0,n)):null,prev=at(series(y-1,d))
 const sample=history.slice(1).filter(([,a])=>a.length===days&&at(a)>0).slice(0,5)
 const rates=sample.map(([,a])=>at(a)/sum(a)).sort((a,b)=>a-b),mid=Math.floor(rates.length/2)
 const median=rates.length%2?rates[mid]:(rates[mid-1]+rates[mid])/2
 const estimate=n===days?total:rates.length>=2&&total>0?Math.round(total/median):null
 const delta=v=>v==null?'—':(v>0?'+':'')+fmt(v)
 const rank=now.map(r=>{let cur=at(r.slice(3)),old=at(series(y-1,r[2]));return [r[2],cur,old,old==null?null:cur-old]}).sort((a,b)=>(b[3]??-Infinity)-(a[3]??-Infinity))
 main.innerHTML=`${reconciliation(audit,y,c,d)}<h3>逐日進度</h3><div class="dr-metrics">${[['第 '+n+' 天累計',fmt(total)],['較上年同期',delta(prev==null?null:total-prev)],['最後 '+k+' 天占比',n===days?pct(share(daily)):'尚未截止'],[n===days?'逐日合計':'逐日期末預估',fmt(estimate)]].map(([l,v])=>'<div>'+l+'<strong>'+v+'</strong></div>').join('')}</div>
 <p>共 ${days} 個報名日。切換觀察日可回看當時預估。依校方最後有紀錄日作為期末，未提供實際截止日期。</p>
 <div class="dr-grid">${plot('每日新增人次',daily,'#268779')}${plot('累計報名人次',cum,'#b47b36')}</div>
 <details><summary>查看每日數字</summary>${table(['報名日','新增','累計'],daily.map((v,i)=>[i+1,v,cum[i]]))}</details>
 <h3>期末預估依據</h3><p>${n===days?'已顯示全期逐日合計。選擇較早的觀察日可試算。':estimate==null?'至少需要兩個同天數且同期已有報名的歷年樣本，以及當年非零累計。':'累計 '+fmt(total)+' ÷ 歷年同期完成比例中位數 '+pct(median)+'，約 '+fmt(estimate)+' 人次。參考 '+sample.map(r=>r[0]).join('、')+' 學年度。'} 只取過去最近五個符合條件的年度，預估不寫入正式統計。</p>
 <div><section id="dr-years"></section><h3>同期與截止前集中度摘要</h3></div><p>按第 ${n} 天比較，報名期較短者不補值。逐日合計與 EIP 均列全期人次，集中度只採逐日資料，未滿 ${k} 天不計集中度。</p>
 ${table(['年度','原招生別','天數','同期累計','逐日合計','EIP 最終報名','差異','末 '+k+' 天人次','末段占比'],history.map(([v,a])=>[v,group.find(r=>r[0]===v)[1],a.length,fmt(at(a)),fmt(sum(a)),fmt(audit.lookup(v,c,d)[1]),signed(audit.lookup(v,c,d)[2]),a.length<k||v===y&&n<days?'—':fmt(sum(a.slice(-k))),v===y&&n<days?'—':pct(share(a))]))}
 <section class="dr-close"><h3>最後一天、三天及五天的報名集中度</h3>
 <p>比較各年度最後幾天占全期逐日合計的比例。天數不足、合計為零或觀察日未到期末時不計。</p>
 ${table(['年度','逐日合計','最後一天','最後三天','最後五天'],history.map(([v,a])=>[v,fmt(sum(a)),...[1,3,5].map(i=>a.length<i||!sum(a)||v===y&&n<days?'—':fmt(sum(a.slice(-i)))+' 人次 · '+pct(sum(a.slice(-i))/sum(a)))]))}
 </section>
 <h3>各系所同期增減排名</h3><p>同管道所有系所，按較 ${y-1} 學年度增減人次排序。僅比較同名系所，缺少同期資料者列於末尾。</p>
 ${table(['排名','系所或類別','本年累計','上年同期','增減人次','成長率'],rank.map(([name,v,o,diff],i)=>[o==null?'—':rank.findIndex(r=>r[3]===diff)+1,name,fmt(v),fmt(o),delta(diff),o?pct(diff/o):'—']))}
 <p>無報表的年度或管道不列入。學士班與單獨招生、個人申請與申請入學、研究所同類考試歷年名稱按校方管道對照。102 年考試入學對應舞蹈七年一貫制。轉學考獨立呈現。</p>`
 yearLines(history,c,d,n)
}
function render(){records=load();draw(true)}
root.querySelector('.dr-filters').onchange=e=>draw(['dr-c','dr-y','dr-d'].includes(e.target.id))
get('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 try{
  if(file.size>2000000)throw Error('檔案過大')
  const updates=new Map(),rows=validate(JSON.parse(await file.text()))
  if(!rows.length)throw Error('沒有逐日資料')
  stage(updates,rows,'merge')
  if(!confirm('合併 '+rows.length+' 筆逐日系所紀錄？僅更新相同年度、管道、系所的進度，不影響正式報名人數。'))return
  localStorage.setItem(key,updates.get(key));render();get('note').textContent='本機已儲存 '+records.length+' 筆年度系所紀錄'
 }catch(err){get('note').textContent='無法匯入。'+err.message}finally{e.target.value=''}
}
window.dailyReports={key,sheets,parse,stage,render,refreshComparison:()=>draw()}
window.addEventListener('storage',e=>{if(e.key===key||e.key===null)render()})
render()
})()

