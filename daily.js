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
// 校方各年度簡章網路報名日期，月日含首尾。日序一對應開放日。
const periods=new Map(),periodKey=key+'-periods',pk=(y,c)=>y+'|'+canon(c)
function calendar(c,y,list){
 for(const item of list.split(' ')){
  if(item!=='-'){
   const startYear=y+1911-(+item.slice(0,2)>=9?1:0)
   const date=s=>startYear+'-'+s.slice(0,2)+'-'+s.slice(2)
   periods.set(pk(y,c),[date(item.slice(0,4)),date(item.slice(4))])
  }
  y++
 }
}
calendar('大學申請入學',102,'03120314 03120314 03180320 03090311 03080310 03200322 03200321 03230324 03230324 03240325 03230324 03210322 03200321 03240325')
calendar('單獨招生',101,'11141121 11121119 11111118 11101117 11091116 11071114 11061113 11051112 11041111 11091118 11151124 11141123 11131122 11111120 11171126 11161125')
calendar('研究所碩博士班暨碩士在職專班',101,'12231230 12201227 12161223 12151222 12141221 12121219 12111218 12101217 12091216 12071214 12061215 12051214 12041213 12021211 12011210 12071216')
calendar('研究所碩博士班甄試',101,'10261028 10241026 10211023 10271029 10261028 10241026 10231025 10221024 10211023 10191023 10181022 10171021 10181023 10161021 10151020 10141019')
calendar('轉學考',101,'05210523 05130516 05190522 05110514 05090512 04240427 05070510 05060509 05040507 05030506 05020505 05010504 05060509 05050508 05040508')
calendar('舞蹈學系七年一貫制',101,'02060210 04150419 02120219 02240303 02220226 02130217 01220126 02180222 02100214 01110115 02140218 02130217 02190223 02170221 01120119 01110118')
calendar('學校推薦甄試入學',102,'03040308')
calendar('特殊選才',108,'11191121 11181120 10271030 10261101 10251031 10241030 10221028 10211027 10201027')
calendar('學士後學士學位學程',104,'06240708 05300606 05010505 04300514 05130520')
calendar('新住民(學士班)',110,'04260427 11081109 11071108 11061107 11041105 11031104 11021103')
calendar('新住民(碩博士班)',111,'11091110 11081109 11071108 11051106 11031104 11021103')
let overrides={}
const span=([a,b])=>1+(Date.parse(b)-Date.parse(a))/86400000
function validDates(y,p){
 return Array.isArray(p)&&p.length===2&&p.every(s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().startsWith(s)&&[y+1910,y+1911].includes(+s.slice(0,4)))&&span(p)>0&&span(p)<=366
}
function period(y,c){
 const k=pk(y,c),p=overrides[k]||periods.get(k)
 return p?{dates:p,len:span(p),source:overrides[k]?'本機設定':canon(c)==='大學申請入學'?'全國第一階段報名':'招生簡章／校方公告'}:{dates:[],len:0,source:'日期待核對'}
}
const aggregate=r=>canon(r[1])==='大學申請入學'&&r.length===4
const within=r=>r.slice(0,aggregate(r)?3:3+period(...r).len)
const when=(p,i)=>new Date(Date.parse(p.dates[0])+86400000*i).toISOString().slice(0,10)
function summary(y,c,d,audit){
 const p=period(y,c),rows=records.filter(r=>r[0]===y&&canon(r[1])===c&&(!d||r[2]===d))
 const days=rows.length?rows[0].length-3:0
 const changes=[]
 if(p.len)for(const [,,dept,...a] of rows)a.forEach((v,i)=>{if(i>=p.len&&v)changes.push([y,c,dept,i+1,when(p,i),v])})
 const [raw,final,gap]=audit.lookup(y,c,d)
 const onlyTotal=rows.length&&aggregate(rows[0])
 const post=p.len&&days&&!onlyTotal?sum(changes.map(r=>r[5])):null
 const status=onlyTotal?'僅單日彙總':!p.len?'日期待核對':days<p.len?'日表未滿全期':post?'截止後有異動':'已核對期間'
 return {changes,info:[y,c,d||'全部系所',...(!p.len?['—','—']:p.dates),p.len||'—',days,post==null?null:raw-post,post,raw,final,gap,status,p.source]}
}
const auditHeader=['學年度','招生別','系所','開始日','截止日','正式天數','原始天數','期內已記錄','截止後異動','原始合計','EIP 最終','EIP − 原始','期間狀態','日期依據']
const changeHeader=['學年度','招生別','系所','原始日序','推算日期','異動人次']
function management(y,c,d,audit){
 const p=period(y,c),{info}=summary(y,c,d,audit)
 const all=[...new Map(records.map(([v,t])=>[pk(v,t),[v,canon(t)]])).values()].sort((a,b)=>b[0]-a[0]).map(([v,t])=>summary(v,t,'',audit))
 const changes=all.flatMap(a=>a.changes)
 get('periods').innerHTML=`<h3>報名期間管理 · ${y} 學年度 · ${esc(c)}</h3>
 <p>依校方簡章或公告，首尾日均計入。請用上方選單切換年度與管道。調整適用整個管道，僅存本機，不改寫逐日原始資料或年度結算。</p>
 <form class="dy-tools"><label>開始日 <input required type="date" value="${p.dates[0]||''}"></label><label>截止日 <input required type="date" value="${p.dates[1]||''}"></label><button class="btn">儲存期間</button><button class="btn secondary" type="button">還原校方設定</button></form>
 <p role="status"></p>${table(auditHeader,[info.map(v=>v??'—')])}
 <h3>截止後異動 · 全部年度與系所</h3><p>僅列截止後非零紀錄。日期按首日與原始日序推算，無法由日表判斷異動原因。EIP 差額不分攤至任何一天。</p>
 ${changes.length?table(changeHeader,changes):'未發現已核對期間以外的非零紀錄。'}
 <h3>全部管道 · 已有日期 ${all.filter(a=>a.info[3]!=='—').length} / ${all.length}</h3>
 <p>單日彙入資料無法推定整段報名期。日期待核對者保留原始合計，暫不繪圖。日表不足時不補零、不算截止占比。</p>
 ${table(auditHeader,all.map(a=>a.info.map(v=>v??'—')))}`
 const form=get('periods').querySelector('form')
 function save(pair){
  const next={...overrides},k=pk(y,c)
  if(pair&&!validDates(y,pair)){form.nextElementSibling.textContent='請確認學年度與起迄順序。';return}
  if(pair)next[k]=pair
  else delete next[k]
  try{localStorage.setItem(periodKey,JSON.stringify(next))}catch{form.nextElementSibling.textContent='本機儲存失敗，原設定未變更。';return}
  render()
  get('periods').querySelector('[role=status]').textContent='已更新本機報名期間。'
 }
 form.onsubmit=e=>{e.preventDefault();save([...form.querySelectorAll('input')].map(el=>el.value))}
 form.querySelector('[type=button]').onclick=()=>save(null)
}

const periodHeaders=['學年度','招生別','開始日','截止日','日期依據']
function parsePeriods([head,...rows],daily){
 const allowed=new Set(daily.map(r=>pk(r[0],r[1]))),seen=new Set(),custom={}
 if(!head||!periodHeaders.every((h,i)=>head[i]===h))throw Error('報名期間欄位不完整')
 for(const [y,c,a,b,source] of rows){
  const k=pk(+y,c)
  if(!allowed.has(k)||seen.has(k)||!validDates(+y,[a,b]))throw Error('請核對報名期間 '+y+' '+c)
  seen.add(k)
  custom[k]=source==='本機設定'||String(periods.get(k))!==String([a,b])?[a,b]:null
 }
 return custom
}
function sheets(){
 const rows=load()
 const audit=compare(),all=[...new Map(rows.map(([y,c])=>[pk(y,c),[y,canon(c)]])).values()].map(([y,c])=>summary(y,c,'',audit))
 const dates=all.filter(a=>a.info[3]!=='—').map(({info:r})=>[r[0],r[1],r[3],r[4],r[13]])
 return rows.length?[{name:'逐日報名',headers:headers(Math.max(...rows.map(r=>r.length-3))),rows:rows.map(([y,c,d,...a])=>[y,c,d,sum(a),...a])},
 ...(dates.length?[{name:'報名期間',headers:periodHeaders,rows:dates}]:[]),
 {name:'逐日核對',headers:auditHeader,rows:all.map(a=>a.info)},
 {name:'截止後異動',headers:changeHeader,rows:all.flatMap(a=>a.changes)}]:[]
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
 if(rows.periodConfig){
  const next={...overrides}
  for(const [k,p] of Object.entries(rows.periodConfig)){
   if(p)next[k]=p
   else if(mode!=='merge')delete next[k]
  }
  updates.set(periodKey,JSON.stringify(next))
 }
 let result=rows
 if(mode==='merge'){const map=new Map(load().map(r=>[id(r),r]));for(const r of rows)map.set(id(r),r);result=[...map.values()]}
 updates.set(key,JSON.stringify(validate(result)))
}
root.innerHTML=`<div class="panel-head"><div><h2>報名進度分析</h2>
<p>校務研究資料庫 · 依報名日序統計人次，含尚未繳費者。與准考證產號及年度結算分開。</p></div>
<button type="button" class="btn" id="dr-center">開啟本機更新中心</button>
<button type="button" class="btn" id="dr-import">匯入已核對批次</button>
<button type="button" class="btn" id="dr-sync" title="舊版直接查詢，大量系所請使用本機更新中心">一鍵更新每日報名人數</button>
<label class="btn secondary">載入逐日 JSON<input class="sr-only" id="dr-file" type="file" accept=".json"></label></div>
<p>建議使用本機更新中心，完成後按「匯入已核對批次」。舊版一鍵更新會直接查詢最新學年度全部管道。請先登入資料明細管理員，並在同一瀏覽器開啟 <a href="https://recruit.tnua.edu.tw/Application/ApplyStatistics.aspx" target="_blank" rel="noopener noreferrer">校方報名人數查詢</a>。僅更新本機逐日紀錄。</p>
<div role="status" id="dr-note"></div>
<div class="dr-filters">${[['y','學年度'],['c','招生別'],['d','系所或類別'],['n','觀察至'],['k','截止前區間']].map(([i,l])=>'<label>'+l+'<select id="dr-'+i+'"></select></label>').join('')}</div>
<p id="dr-range"></p><div id="dr-main"></div><section id="dr-periods"></section>`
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
function exportDaily(allRows,scope,byDept,cross,channel){
 const {zipStore,columnName:col,inlineCell:cell,formulaCell:formula}=window.TNUAXlsx
 const ns='http://schemas.openxmlformats.org/',rel=ns+'officeDocument/2006/relationships',ss=ns+'spreadsheetml/2006/main',draw=ns+'drawingml/2006/'
 const files=[],types=[]
 function add(name,data,type){
  files.push({name,data})
  if(type)types.push(`<Override PartName="/${name}" ContentType="application/vnd.openxmlformats-officedocument.${type}+xml"/>`)
 }
 function links(name,items){
  add(name,`<Relationships xmlns="${ns}package/2006/relationships">${items.map(([t,v],i)=>`<Relationship Id="rId${i+1}" Type="${rel}/${t}" Target="${v}"/>`).join('')}</Relationships>`)
 }
 // 分組輸出讓長系名的圖例可讀，並避免超過 Excel 單圖序列上限。
 const size=cross?20:allRows.length
 const batches=Array.from({length:Math.ceil(allRows.length/size)},(_,i)=>allRows.slice(i*size,(i+1)*size))
 const names=batches.flatMap((_,i)=>['每日新增','每日累計'].map(name=>batches.length>1?name+' '+(i+1):name))
 const audit=compare(),details=allRows.map(r=>summary(r.scopeYear,channel,r.scopeDept,audit))
 const extra=[['期間與核對',auditHeader,details.map(a=>a.info)],['截止後異動',changeHeader,details.flatMap(a=>a.changes)]]
 names.push(...extra.map(a=>a[0]))
 links('_rels/.rels',[['officeDocument','xl/workbook.xml']])
 links('xl/_rels/workbook.xml.rels',[...names.map((_,i)=>['worksheet','worksheets/sheet'+(i+1)+'.xml']),['styles','styles.xml']])
 add('xl/workbook.xml',`<workbook xmlns="${ss}" xmlns:r="${rel}"><sheets>${names.map((v,i)=>`<sheet name="${v}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`,'spreadsheetml.sheet.main')
 const fonts=['19394C','FFFFFF','EAD2A4','FFFFFF','08675E'],fills=['143449','087668','F0F6F6','F9EDD3','E3F2EF']
 const styles=[[0,0],[1,2],[2,2],[3,3],[0,0],[0,4],[4,5],[4,6]]
 add('xl/styles.xml',`<styleSheet xmlns="${ss}"><fonts count="5">${fonts.map((v,i)=>`<font>${i?'<b/>':''}<sz val="${i===1?16:11}"/><color rgb="FF${v}"/><name val="Microsoft JhengHei"/></font>`).join('')}</fonts>
 <fills count="7"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fills.map(v=>`<fill><patternFill patternType="solid"><fgColor rgb="FF${v}"/><bgColor indexed="64"/></patternFill></fill>`).join('')}</fills>
 <borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
 <cellXfs count="8">${styles.map(([font,fill],i)=>`<xf numFmtId="${i>=4?3:0}" fontId="${font}" fillId="${fill}" borderId="0" xfId="0" applyAlignment="1" applyFill="1" applyFont="1" applyNumberFormat="1"><alignment horizontal="${i===1||i===2?'left':'center'}" vertical="center" wrapText="1"/></xf>`).join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,'spreadsheetml.styles')
 const days=Math.max(...allRows.map(r=>r.raw.length))
 names.forEach((name,index)=>{
  if(index>=names.length-extra.length){
   const [,header,items]=extra[index-names.length+extra.length]
   const body=[header,...items].map((row,i)=>'<row r="'+(i+1)+'" ht="25" customHeight="1">'+row.map((v,j)=>cell(col(j)+(i+1),v,i?4+i%2:3)).join('')+'</row>').join('')
   add('xl/worksheets/sheet'+(index+1)+'.xml','<worksheet xmlns="'+ss+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="12" customWidth="1"/><col min="2" max="3" width="42" customWidth="1"/><col min="4" max="14" width="22" customWidth="1"/></cols><sheetData>'+body+'</sheetData></worksheet>','spreadsheetml.worksheet')
   return
  }
  const rows=batches[Math.floor(index/2)],end=Math.max(9,rows.length)
  const id=index+1,first=22,i=index%2
  const data=rows.map(r=>{let v=0;return r.raw.map(x=>i?v+=x:x)})
  const row=(k,h,cells)=>`<row r="${k}" ht="${h}" customHeight="1">${cells}</row>`
  let body=row(1,36,cell('A1',`   ${name}報名人次   ｜   ${cross?"跨年度系所比較":byDept?"系所比較":"歷年同期"}`,1))+row(2,36,cell('A2','   '+scope,2))+row(3,28,cell('A3','   國立臺北藝術大學   ／   依報名日序對齊，空白表示無紀錄。僅列期內紀錄，另表核對全期及 EIP。',2))
  body+=row(21,byDept?68:28,['報名日',...rows.map(r=>r.label)].map((v,j)=>cell(col(j)+'21',v,3)).join(''))
  for(let j=0;j<days;j++){
   const k=first+j
   body+=row(k,23,cell('A'+k,`第 ${j+1} 天`,7)+rows.map((r,t)=>{
    const c=col(t+1),ref=c+k,v=data[t][j],style=j%2?5:4
    if(v==null)return cell(ref,null,style)
    return i?formula(ref,`SUM('${names[index-1]}'!${c}$22:${c}${k})`,v,style):cell(ref,v,v&&v===Math.max(...r.raw)?6:style)
   }).join(''))
  }
  body+=row(first+days,29,cell('A'+(first+days),'期間合計',3)+rows.map((r,j)=>{
   const c=col(j+1),last=c+(21+r.raw.length)
   return formula(c+(first+days),i?last:`SUM(${c}22:${last})`,r.total,7)
  }).join(''))
  add(`xl/worksheets/sheet${id}.xml`,`<worksheet xmlns="${ss}" xmlns:r="${rel}"><sheetPr><tabColor rgb="${i?'FFB88B45':'FF087668'}"/><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane xSplit="1" ySplit="3" topLeftCell="B4" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="16"/><cols><col min="1" max="${end+1}" width="${byDept?21:15}" customWidth="1"/></cols><sheetData>${body}</sheetData><mergeCells count="3">${[1,2,3].map(k=>`<mergeCell ref="A${k}:${col(end)}${k}"/>`).join('')}</mergeCells><pageMargins left=".25" right=".25" top=".4" bottom=".4" header=".2" footer=".2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/><drawing r:id="rId1"/></worksheet>`,'spreadsheetml.worksheet')
  links(`xl/worksheets/_rels/sheet${id}.xml.rels`,[['drawing',`../drawings/drawing${id}.xml`]])
  links(`xl/drawings/_rels/drawing${id}.xml.rels`,[['chart',`../charts/chart${id}.xml`]])
  const anchor=(tag,x,y)=>`<xdr:${tag}><xdr:col>${x}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${y}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:${tag}>`
  add(`xl/drawings/drawing${id}.xml`,`<xdr:wsDr xmlns:xdr="${draw}spreadsheetDrawing" xmlns:a="${draw}main" xmlns:r="${rel}"><xdr:twoCellAnchor>${anchor('from',0,3)}${anchor('to',end+1,20)}<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="2" name="${name}折線圖"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="${draw}chart"><c:chart xmlns:c="${draw}chart" r:id="rId1"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor></xdr:wsDr>`,'drawing')
  function ref(type,c,values){
   return `<c:${type}Ref><c:f>'${name}'!$${c}$22:$${c}$${21+values.length}</c:f><c:${type}Cache>${type==='num'?'<c:formatCode>#,##0</c:formatCode>':''}<c:ptCount val="${values.length}"/>${values.map((v,j)=>`<c:pt idx="${j}"><c:v>${v}</c:v></c:pt>`).join('')}</c:${type}Cache></c:${type}Ref>`
  }
  const series=rows.map((r,j)=>`<c:ser><c:idx val="${j}"/><c:order val="${j}"/><c:tx><c:v>${esc(r.label)}</c:v></c:tx><c:spPr><a:ln w="${j?20000:39000}"><a:solidFill><a:srgbClr val="${r.color.slice(1).toUpperCase()}"/></a:solidFill></a:ln></c:spPr><c:marker><c:symbol val="${!j||data[j].length===1?'circle':'none'}"/><c:size val="5"/></c:marker><c:cat>${ref('str','A',data[j].map((_,k)=>`第 ${k+1} 天`))}</c:cat><c:val>${ref('num',col(j+1),data[j])}</c:val><c:smooth val="0"/></c:ser>`).join('')
  add(`xl/charts/chart${id}.xml`,`<c:chartSpace xmlns:c="${draw}chart" xmlns:a="${draw}main"><c:chart><c:autoTitleDeleted val="1"/><c:plotArea><c:layout/><c:lineChart><c:grouping val="standard"/>${series}<c:axId val="1"/><c:axId val="2"/></c:lineChart><c:catAx><c:axId val="1"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:axPos val="b"/><c:crossAx val="2"/></c:catAx><c:valAx><c:axId val="2"/><c:scaling><c:orientation val="minMax"/><c:min val="0"/></c:scaling><c:axPos val="l"/><c:majorGridlines><c:spPr><a:ln><a:solidFill><a:srgbClr val="DFE9EA"/></a:solidFill></a:ln></c:spPr></c:majorGridlines><c:numFmt formatCode="#,##0" sourceLinked="0"/><c:crossAx val="1"/><c:crossBetween val="midCat"/></c:valAx></c:plotArea><c:legend><c:legendPos val="b"/></c:legend><c:dispBlanksAs val="gap"/></c:chart></c:chartSpace>`,'drawingml.chart')
 })
 add('[Content_Types].xml',`<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${types.join('')}</Types>`)
 const link=document.createElement('a')
 link.download=((byDept?'系所逐日報名_':'歷年逐日報名_')+scope.replace(/[\\/:*?"<>|]/g,'_')).slice(0,155)+'.xlsx'
 link.href=URL.createObjectURL(new Blob([zipStore(files)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
function drawComparison(rows,count,metric,c,d,limit,get,schoolYear){
 const byDept=schoolYear!=null,unit=schoolYear==='cross'?'年度與系所組合':byDept?'系所':'年度'
 const host=get('studio')
 const cross=schoolYear==='cross'
 const scope=cross?`跨年度 · ${c} · ${rows.length} 組 · ${limit}`:byDept?`${schoolYear} 學年度 · ${c} · ${rows.length} 個系所 · ${limit}`:`${c} · ${d||'全部系所'} · ${rows.map(r=>r.key).join('、')} 學年度 · ${limit}`
 get('export').onclick=()=>exportDaily(rows,scope,byDept,cross,c)
 host.innerHTML=`<div class="dy-summary"></div><div class="dy-plots"></div>
 <div class="dy-legend">${rows.map(r=>`<button type="button" data-year="${esc(r.key)}" aria-pressed="false">${esc(r.label)}</button>`).join('')}</div>
 <p>點選圖例可切換重點${unit}，移到圖上或輕觸查看當天人次。Excel 依上方勾選的${unit}匯出每日新增與累計。</p>`
 const buttons=[...host.querySelectorAll('.dy-legend button')]
 const trs=[...get('lines').querySelectorAll('tbody tr')]
 const selectors=(byDept?[metric]:['新增','累計']).map(kind=>{
  const panel=document.createElement('div')
  panel.className='dy-panel'
  host.querySelector('.dy-plots').append(panel)
  const series=byDept?rows:rows.map(r=>{
   let sum=0
   return {...r,values:kind==='新增'?r.raw:r.raw.map(v=>sum+=v)}
  })
  return comparisonPlot(panel,series,count,kind,byDept)
 })
 function focusSeries(j){
  const r=rows[j],top=Math.max(...r.raw),k=r.raw.indexOf(top)
  if(!byDept)yearState.focused=r.key
  host.querySelector('.dy-summary').innerHTML=`<div><small>${byDept?'每日'+metric:'歷年同期'}　／　${rows.length} 個${unit}</small><strong>${esc(r.label)}</strong></div><div><small>期間合計</small><strong>${fmt(r.total)} 人次</strong></div><div><small>單日新增高峰${top?' · 第 '+(k+1)+' 天':''}</small><strong>${fmt(top)} 人次</strong></div>`
  buttons.forEach((button,i)=>{
   button.style.setProperty('--line',rows[i].color)
   button.setAttribute('aria-pressed',String(i===j))
   trs[i].classList.toggle('dy-focus',i===j)
  })
  selectors.forEach(select=>select(j))
 }
 buttons.forEach((button,i)=>button.onclick=()=>focusSeries(i))
 focusSeries(byDept?0:Math.max(0,rows.findIndex(r=>r.key===yearState.focused)))
}
function comparisonPlot(panel,rows,count,metric,byDept){
 const tint=byDept?'deptTint':metric==='新增'?'dyDayTint':'dySumTint'
 const peak=Math.max(...rows.map(r=>Math.max(...r.values)))
 const scale=10**Math.floor(Math.log10(Math.max(1,peak/5)))
 const step=[1,1.5,2,2.5,3,4,5,6,8,10].map(v=>Math.ceil(v*scale)).find(v=>v*5>=peak)
 const width=byDept?Math.max(850,110+count*58):Math.max(480,90+count*34)
 const x=i=>count===1?width/2:72+i*(width-125)/(count-1),y=v=>302-50*v/step
 panel.innerHTML=`${byDept?'':'<h4>每日'+metric+'報名人數</h4>'}<div class="dy-stage"><div class="dr-scroll" tabindex="0"><svg class="dy-chart" role="img" aria-label="${byDept?"系所":"歷年"}每日${metric}人次，詳細數字見下表" viewBox="0 0 ${width} 350" style="min-width:${byDept?width:0}px;width:100%;height:auto">
 <defs><linearGradient id="${tint}" x2="0" y2="1"><stop stop-color="#12a899" stop-opacity=".19"/><stop offset="1" stop-color="#12a899" stop-opacity="0"/></linearGradient></defs>
 <text x="35" y="23">人次</text>
 ${Array.from({length:6},(_,i)=>`<path d="M62 ${y(i*step)}H${width-30}" stroke="currentColor" opacity=".14" stroke-dasharray="${i?'4 5':'none'}"/><text x="32" y="${y(i*step)+4}">${fmt(i*step)}</text>`).join('')}
 ${Array.from({length:count},(_,i)=>`<text x="${x(i)}" y="330">${byDept?"第 "+(i+1)+" 天":i+1}</text>`).join('')}
 ${byDept?"":'<text x="24" y="330">日序</text>'}<path class="dy-area" fill="url(#${tint})"/>
 ${rows.map(r=>`<g data-series="${esc(r.key)}"><polyline points="${r.values.map((v,i)=>`${x(i)},${y(v)}`).join(' ')}" fill="none" stroke-linejoin="round"/>${r.values.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="4"><title>${esc(r.label)} · ${byDept?"第 "+(i+1)+" 天":i+1}${metric} ${fmt(v)} 人次</title></circle>`).join('')}</g>`).join('')}
 <path class="dy-rule" stroke="currentColor" opacity=".32" stroke-dasharray="4 3" />
 </svg></div><div class="dy-tip" hidden></div></div>`
 const svg=panel.querySelector('svg'),tip=panel.querySelector('.dy-tip'),rule=svg.querySelector('.dy-rule')
 const groups=[...svg.querySelectorAll('g')]

 let active=0
 function select(j){
  active=j
  const r=rows[j]

  svg.querySelectorAll('stop').forEach(stop=>stop.setAttribute('stop-color',r.color))
  svg.querySelector('.dy-area').setAttribute('d',`M${x(0)} 302 `+r.values.map((v,i)=>`L${x(i)} ${y(v)}`).join(' ')+` L${x(r.values.length-1)} 302 Z`)
  groups.forEach((g,i)=>{
   const main=i===j,color=rows[i].color
   g.setAttribute('stroke',color);g.setAttribute('stroke-width',main?'3.8':'2.4')
   g.setAttribute('opacity',main?'1':'.9')
   g.querySelectorAll('circle').forEach(dot=>{dot.setAttribute('fill',main?'#fff':color);dot.setAttribute('r',main?'4.5':'2.4')})

  })
  if(groups[j+1])svg.insertBefore(groups[j+1],rule)
  svg.insertBefore(groups[j],rule)
  tip.hidden=true;rule.removeAttribute('d')
 }

 function show(e){
  const rect=svg.getBoundingClientRect(),day=Math.max(0,Math.min(count-1,Math.round(((e.clientX-rect.left)*width/rect.width-72)*(count-1)/(width-125))))
  rule.setAttribute('d',`M${x(day)} 40V302`)
  tip.hidden=false
  tip.innerHTML=`<b>第 ${day+1} 天 · ${metric}人次</b>`+[...rows.slice(active,active+2),...rows.filter((r,i)=>i!==active&&i!==active+1)].map(r=>`<div>${esc(r.label)} <strong>${fmt(r.values[day])}</strong></div>`).join('')
  const box=panel.querySelector('.dy-stage').getBoundingClientRect()
  tip.style.left=e.clientX-box.left>box.width/2?'8px':Math.max(8,box.width-tip.offsetWidth-8)+'px'
 }
 svg.onpointermove=e=>{if(e.pointerType!=='touch')show(e)};svg.onclick=show
 svg.onpointerleave=()=>{tip.hidden=true;rule.removeAttribute('d')}
 tip.onclick=svg.onpointerleave
 return select
}
const yearState={options:{kind:'day',span:'0',limit:'all'},chosen:new Set()}
const departmentStates=new Map()
const crossStates=new Map()
let crossMode=false
function departmentLines(now,y,c,n){
 const id=JSON.stringify([y,c])
 if(!departmentStates.has(id))departmentStates.set(id,{options:{kind:'day',span:'0',limit:'all'},chosen:new Set()})
 if(!crossStates.has(c))crossStates.set(c,{options:{kind:'day',span:'custom',limit:'all'},chosen:new Set()})
 const host=get('departments')
 host.innerHTML='<div class="dc-mode" role="group" aria-label="系所比較方式"><button type="button">同學年度</button><button type="button">跨年度交叉比較</button></div><div id="dc-content"></div>'
 const buttons=[...host.querySelectorAll('.dc-mode button')]
 function switchMode(){
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(Boolean(i)===crossMode)))
  if(!crossMode){
   comparisonLines(now.map(r=>[r[2],r.slice(3)]),c,'',n,departmentStates.get(id),y)
   return
  }
  const pairs=records.filter(r=>canon(r[1])===c&&!aggregate(r)&&period(...r).len).map(within).sort((a,b)=>b[0]-a[0])
   .map(([year,,dept,...values])=>[year+' 學年度 · '+dept,values,year,dept])
  comparisonLines(pairs,c,'',n,crossStates.get(c),'cross')
 }
 buttons.forEach((b,i)=>b.onclick=()=>{crossMode=Boolean(i);switchMode()})
 switchMode()
}
function crossMatrix(history,palette){
 const years=[...new Set(history.map(r=>r[2]))]
 const departments=new Map()
 for(const [key,,year,dept] of history){
  if(!departments.has(dept))departments.set(dept,new Map())
  departments.get(dept).set(year,key)
 }
 return `<div class="dc-scroll" tabindex="0"><table aria-label="逐一勾選學年度與系所"><thead><tr><th scope="col">系所 ／ 學年度</th>${years.map(y=>`<th scope="col"><button type="button" data-column="${y}" title="切換 ${y} 學年度全部系所">${y}</button></th>`).join('')}</tr></thead><tbody>${[...departments].map(([dept,items])=>`<tr><th scope="row"><button type="button" data-row title="切換此系所歷年資料">${esc(dept)}</button></th>${years.map(y=>{
  const key=items.get(y)
  return key?`<td><label style="--line:${palette.get(key)}"><input type="checkbox" data-y="${y}" value="${esc(key)}" aria-label="${esc(key)}"></label></td>`:'<td>—</td>'
 }).join('')}</tr>`).join('')}</tbody></table></div>`
}
function comparisonLines(history,c,d,n,state,schoolYear){
 const cross=schoolYear==='cross'
 const byDept=schoolYear!=null,prefix=byDept?'dc':'dr',unit=schoolYear==='cross'?'年度與系所組合':byDept?'系所':'年度'
 const lineOptions=state.options
 const host=root.querySelector(byDept?'#dc-content':'#dr-years')
 const get=id=>host.querySelector('#'+prefix+'-'+id)
 host.innerHTML=`<div class="dy-head"><h3>${cross?"跨年度系所逐日比較":byDept?"系所逐日報名比較":"歷年逐日報名比較"}</h3><button type="button" id="${prefix}-export">↓　下載 Excel</button></div><p>${esc(c)} ｜ ${cross?'本管道全部有紀錄的學年度，按報名第 1 天對齊。點選年度或系所名稱可整欄或整列切換。— 表示沒有逐日紀錄。下方排名仍依上方學年度計算。':byDept?schoolYear+' 學年度 · 可複選本管道有逐日紀錄的系所。下方同期增減排名保留全部系所。':esc(d||'全部系所')+' · 以報名首日對齊，列出所選學年度及之前有紀錄的年度。系所以同名比對。'}</p>
 <div class="dy-tools"><label>${byDept?"統計方式":"下方表格顯示"}<select id="${prefix}-kind"><option value="day">每日新增</option><option value="sum">每日累計</option></select></label>
 <label ${byDept?"hidden":""}>快速選取<select id="${prefix}-span"><option value="custom">自訂年度</option><option value="0">全部年度</option><option value="5">最近五個有資料年度</option><option value="3">最近三個有資料年度</option></select></label>
 <label>顯示期間<select id="${prefix}-limit"><option value="all">完整報名期</option><option value="to">觀察至第 ${n} 天</option></select></label></div>
 <fieldset class="dy-picker"><legend>比較${cross?"學年度與系所":byDept?"系所":"學年度"}</legend>
 <div class="dy-actions"><button type="button" id="${prefix}-all">全選</button><button type="button" id="${prefix}-clear">全部取消</button><span id="${prefix}-selected" role="status"></span></div>
 <div id="${prefix}-options"></div></fieldset>
 <div id="${prefix}-lines"></div>`
 const colors=['#00786c','#b97121','#4867bf','#bb4672','#7556b4','#538325','#af4537','#267598','#8f6244','#017f9c','#826b19','#91669b','#355f43','#b84998','#43627b','#955e14']

 const used=new Set()
 const palette=new Map(history.map(([key],i)=>{
  const hue=i*137.508%360
  const channel=k=>Math.round(255*(.44-.32*Math.max(-1,Math.min(1,Math.abs((k+hue/30)%12-6)-3)))).toString(16).padStart(2,'0')
  let color=colors[i]||'#'+[0,8,4].map(channel).join('')
  while(used.has(color))color='#'+((parseInt(color.slice(1),16)+0x294f73)&0xffffff).toString(16).padStart(6,'0')
  used.add(color)
  return [key,color]
 }))
 const label=key=>byDept?key:key+' 學年度'
 get('options').innerHTML=cross?crossMatrix(history,palette):history.map(([year])=>`<label style="--line:${palette.get(year)}"><input type="checkbox" value="${esc(year)}">${esc(label(year))}</label>`).join('')
 const checks=[...get('options').querySelectorAll('input')]
 const keyOf=el=>byDept?el.value:+el.value
 const preset=()=>new Set(history.slice(0,+lineOptions.span||history.length).map(([year])=>year))
 function paint(){
  const cumulative=lineOptions.kind==='sum',metric=cumulative?'累計':'新增'
  const chosen=lineOptions.span==='custom'?state.chosen:preset()
  const selected=history.filter(([year])=>chosen.has(year))
  // 少量交叉比較優先使用對比清楚的主色，勾選格、線條與 Excel 保持一致。
  const picked=new Map(selected.map(([key],i)=>[key,cross?(colors[i]||palette.get(key)):palette.get(key)]))
  if(cross&&new Set(picked.values()).size!==selected.length)for(const [key] of selected)picked.set(key,palette.get(key))
  for(const el of checks){
   const key=keyOf(el)
   el.checked=chosen.has(key)
   if(cross)el.parentElement.style.setProperty('--line',picked.get(key)||palette.get(key))
  }
  get('selected').textContent='已選 '+selected.length+' / '+history.length+(cross?' 組':' 個'+unit)
  get('export').disabled=!selected.length
  if(cross&&selected.length>20)get('selected').textContent+=' · Excel 每 20 組分成一對工作表'
  if(!selected.length){
   get('export').onclick=null
   get('lines').innerHTML='<p role="status">請勾選至少一個有資料的'+unit+'，即可查看圖表與下載 Excel。</p>'
   return
  }
  const selectedAudit=compare()
  const rows=selected.map(([year,source,v,dept])=>{
   const raw=source.slice(0,lineOptions.limit==='to'?n:source.length)
   let total=0
   const values=raw.map(v=>{total+=v;return cumulative?total:v})
   const scopeYear=cross?v:byDept?schoolYear:year,scopeDept=cross?dept:byDept?year:d
   return {scopeYear,scopeDept,info:summary(scopeYear,c,scopeDept,selectedAudit).info,key:year,label:label(year),raw,total,values,color:picked.get(year)}
  })
  const count=Math.max(...rows.map(r=>r.raw.length))
  const out=get('lines')
  out.innerHTML=`<div id="${prefix}-studio"></div>
  <h3>各${byDept?"系所":"學年度"}每日${metric}人次</h3><p>合計、日均及單日高峰均採顯示期間的原始新增數。金色標示單日新增最高的日期，不將 EIP 差額補入任何一天。</p>
  ${table([cross?'學年度與系所':byDept?'系所':'學年度',...Array.from({length:count},(_,i)=>'第 '+(i+1)+' 天'),'觀察合計','日均','單日高峰','全期截止後異動','EIP 最終'],rows.map(r=>[r.key,...Array.from({length:count},(_,i)=>fmt(r.values[i])),fmt(r.total),(r.total/r.raw.length).toFixed(1),fmt(Math.max(...r.raw)),fmt(r.info[8]),fmt(r.info[10])]))}`
  const trs=[...out.querySelectorAll('tbody tr')]
  rows.forEach((r,j)=>{
   const top=Math.max(...r.raw)
   if(top>0)r.raw.forEach((v,i)=>{if(v===top)trs[j].cells[i+1].classList.add('dy-high')})
  })
  drawComparison(rows,count,metric,c,d,lineOptions.limit==='to'?'至第 '+n+' 天':'完整報名期',get,schoolYear)

 }
 if(cross)get('options').onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const group=b.dataset.column?checks.filter(el=>el.dataset.y===b.dataset.column):[...b.closest('tr').querySelectorAll('input')]
  const next=!group.every(el=>el.checked)
  group.forEach(el=>el.checked=next)
  get('options').onchange()
 }
 get('options').onchange=()=>{
  state.chosen=new Set(checks.filter(el=>el.checked).map(keyOf))
  get('span').value=lineOptions.span='custom'
  paint()
 }
 get('all').onclick=()=>{get('span').value=lineOptions.span='0';paint()}
 get('clear').onclick=()=>{state.chosen.clear();get('span').value=lineOptions.span='custom';paint()}
 for(const key of Object.keys(lineOptions)){
  const el=get(key);el.value=lineOptions[key]
  el.onchange=()=>{if(key==='span'&&el.value==='custom')state.chosen=preset();lineOptions[key]=el.value;paint()}
 }
 paint()
}
function draw(reset=false){
 const main=get('main')
 root.querySelector('.dr-filters').hidden=!records.length
 if(!records.length){get("periods").innerHTML=get("range").textContent="";main.innerHTML='<p>請從資料明細匯入含「逐日報名」工作表的完整 Excel，或載入本機逐日 JSON。</p>';return}
 const audit=compare()
 const years=[...new Set(records.map(r=>r[0]))].sort((a,b)=>b-a)
 const y=+choose('y',years.map(x=>[x,x+' 學年度'+(audit.flagged.has(x)?' ⚠ 有差異':'')]))
 const cs=[...new Set(records.filter(r=>r[0]===y).map(r=>r[1]))]
 const c=choose('c',cs.map(x=>[canon(x),x+(audit.channel(y,x).flag?' ⚠ 有差異':'')]))
 const group=records.filter(r=>canon(r[1])===c).map(within),now=group.filter(r=>r[0]===y)
 const missing=audit.issues.filter(i=>i[0]===y&&canon(i[1])===c&&i[6]==='無逐日資料')
 const d=choose('d',[['','全部系所'],...now.map(r=>[r[2],r[2]+(audit.issues.some(i=>i[0]===y&&canon(i[1])===c&&i[2]===r[2])?' ⚠ 待核對':'')]),...missing.map(i=>[i[2],i[2]+' ⚠ 無逐日資料'])])
 const days=now[0].length-3
 const p=period(y,c),complete=v=>series(v,d)?.length===period(v,c).len
 management(y,c,d,audit)
 const {info}=summary(y,c,d,audit)
 get('range').textContent=[p.dates.join(' 至 '),info[13],info[12],'期內已記錄 '+fmt(info[7]),'截止後異動 '+fmt(info[8]),'EIP 最終 '+fmt(info[10]),'逐日來源僅供參考，詳見報名期間管理'].filter(Boolean).join(' ｜ ')
 if(!days){
  get('n').innerHTML=get('k').innerHTML=''
  get('n').disabled=get('k').disabled=true
  main.innerHTML=reconciliation(audit,y,c,d)+'<p>缺少正式日期或僅有申請入學單日彙總，無法還原每日人數。請查看原始合計與 EIP。</p>'
  return
 }
 if(reset)get('n').innerHTML=''
 const n=+choose('n',Array.from({length:days},(_,i)=>[i+1,'第 '+(i+1)+' 天']),days)
 const k=+choose('k',[1,2,3,5].map(i=>[i,'最後 '+i+' 天']),2)
 const absent=missing.some(i=>i[2]===d)
 get('n').disabled=get('k').disabled=absent
 if(absent){
  main.innerHTML=reconciliation(audit,y,c,d)+'<p>此系所沒有逐日紀錄，無法繪製進度或估算截止前占比。</p><section id="dr-departments"></section>'
  departmentLines(now,y,c,n)
  return
 }
 function series(year,dept){
  const a=group.filter(r=>r[0]===year&&(!dept||r[2]===dept))
  return a.length&&a[0].length>3?a[0].slice(3).map((_,i)=>sum(a.map(r=>r[i+3]))):null
 }
 const history=years.filter(v=>v<=y).map(v=>[v,series(v,d)]).filter(x=>x[1])
 const daily=history[0][1].slice(0,n),cum=daily.map((_,i)=>sum(daily.slice(0,i+1))),total=sum(daily)
 const share=a=>a.length>=k&&sum(a)?sum(a.slice(-k))/sum(a):null
 const at=a=>a?.length>=n?sum(a.slice(0,n)):null,prev=at(series(y-1,d))
 const sample=history.slice(1).filter(([v,a])=>complete(v)&&a.length===p.len&&at(a)>0).slice(0,5)
 const rates=sample.map(([,a])=>at(a)/sum(a)).sort((a,b)=>a-b),mid=Math.floor(rates.length/2)
 const median=rates.length%2?rates[mid]:(rates[mid-1]+rates[mid])/2
 const estimate=n===p.len?total:rates.length>=2&&total>0?Math.round(total/median):null
 const delta=v=>v==null?'—':(v>0?'+':'')+fmt(v)
 const rank=now.map(r=>{let cur=at(r.slice(3)),old=at(series(y-1,r[2]));return [r[2],cur,old,old==null?null:cur-old]}).sort((a,b)=>(b[3]??-Infinity)-(a[3]??-Infinity))
 main.innerHTML=`${reconciliation(audit,y,c,d)}<h3>逐日進度</h3><div class="dr-metrics">${[['第 '+n+' 天累計',fmt(total)],['較上年同期',delta(prev==null?null:total-prev)],['最後 '+k+' 天占比',n===p.len?pct(share(daily)):'尚未截止'],[n===p.len?'逐日合計':'逐日期末預估',fmt(estimate)]].map(([l,v])=>'<div>'+l+'<strong>'+v+'</strong></div>').join('')}</div>
 <p>正式期間 ${p.len} 天，日表涵蓋 ${days} 天。缺少日期的年度不列入圖表與預估。</p>
 <div class="dr-grid">${plot('每日新增人次',daily,'#268779')}${plot('累計報名人次',cum,'#b47b36')}</div>
 <details><summary>查看每日數字</summary>${table(['報名日','新增','累計'],daily.map((v,i)=>[i+1,v,cum[i]]))}</details>
 <h3>期末預估依據</h3><p>${n===p.len?'已顯示全期逐日合計。選擇較早的觀察日可試算。':estimate==null?'至少需要兩個同天數且同期已有報名的歷年樣本，以及當年非零累計。':'累計 '+fmt(total)+' ÷ 歷年同期完成比例中位數 '+pct(median)+'，約 '+fmt(estimate)+' 人次。參考 '+sample.map(r=>r[0]).join('、')+' 學年度。'} 只取過去最近五個符合條件的年度，預估不寫入正式統計。</p>
 <div><section id="dr-years"></section><h3>全部歷年同期與截止前集中度摘要</h3></div><p>按第 ${n} 天比較，報名期較短者不補值。差異為 EIP 減期內已記錄人次，集中度只採完整期間，未滿 ${k} 天不計集中度。</p>
 ${table(['年度','原招生別','天數','同期累計','期內已記錄','EIP 最終報名','EIP − 期內','末 '+k+' 天人次','末段占比'],history.map(([v,a])=>[v,group.find(r=>r[0]===v)[1],a.length,fmt(at(a)),fmt(sum(a)),fmt(audit.lookup(v,c,d)[1]),signed(audit.lookup(v,c,d)[1]==null?null:audit.lookup(v,c,d)[1]-sum(a)),a.length<k||!complete(v)||v===y&&n<p.len?'—':fmt(sum(a.slice(-k))),!complete(v)||v===y&&n<p.len?'—':pct(share(a))]))}
 <section class="dr-close"><h3>最後一天、三天及五天的報名集中度</h3>
 <p>比較各年度最後幾天占全期逐日合計的比例。天數不足、合計為零或觀察日未到期末時不計。</p>
 ${table(['年度','逐日合計','最後一天','最後三天','最後五天'],history.map(([v,a])=>[v,fmt(sum(a)),...[1,3,5].map(i=>a.length<i||!sum(a)||!complete(v)||v===y&&n<p.len?'—':fmt(sum(a.slice(-i)))+' 人次 · '+pct(sum(a.slice(-i))/sum(a)))]))}
 </section>
 <div><section id="dr-departments"></section><h3>各系所同期增減排名</h3></div><p>同管道所有系所，按較 ${y-1} 學年度增減人次排序。僅比較同名系所，缺少同期資料者列於末尾。</p>
 ${table(['排名','系所或類別','本年累計','上年同期','增減人次','成長率'],rank.map(([name,v,o,diff],i)=>[o==null?'—':rank.findIndex(r=>r[3]===diff)+1,name,fmt(v),fmt(o),delta(diff),o?pct(diff/o):'—']))}
 <p>無報表的年度或管道不列入。學士班與單獨招生、個人申請與申請入學、研究所同類考試歷年名稱按校方管道對照。102 年考試入學對應舞蹈七年一貫制。轉學考獨立呈現。</p>`
 comparisonLines(history,c,d,n,yearState)
 departmentLines(now,y,c,n)
}
function render(){overrides=JSON.parse(localStorage.getItem(periodKey)||"{}");records=load();draw(true)}
root.querySelector('.dr-filters').onchange=e=>draw(['dr-c','dr-y','dr-d'].includes(e.target.id))
function snapshot(value){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('tnua-daily-backup',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('daily')
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('daily',value===undefined?'readonly':'readwrite')
   const store=tx.objectStore('daily')
   const op=value===undefined?store.get('previous'):store.put(value,'previous')
   tx.oncomplete=()=>{db.close();resolve(op.result)}
   tx.onabort=()=>{db.close();reject(Error('無法保存備份，已停止匯入'))}
  }
 })
}

get('sync').onclick=()=>center('daily',get('note'))
get('center').onclick=()=>center('open',get('note'))
get('import').onclick=()=>center('import',get('note'))
async function center(action,output){
 const btn=get('sync'),note=output
 if(btn.disabled)return
 const before=localStorage.getItem(key)
 btn.disabled=true
 note.textContent='正在查詢最新學年度各招生管道及系所，請保留校方查詢分頁。'
 try{
  if(action==='backup'){
   const raw=await snapshot()
   if(!raw)throw Error('尚無匯入前備份')
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
   a.download='每日報名-匯入前備份.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
   note.textContent='已下載備份，可用「載入逐日 JSON」合併還原既有列。';return
  }
  if(action==='open'){
   await window.progressBackup.readDaily('centerOpen')
   note.textContent='已開啟更新中心，完成後請匯入已核對批次。';return
  }
  let review=''
  const batch=await window.progressBackup.readDaily(action==='import'?'centerResult':'daily')
  const {y,rows,empty,at}=batch
  validate(rows)
  if(!Number.isInteger(y)||y<116||y>150||!rows.length||rows.some(r=>r[0]!==y||r[2]==='全部')||!Array.isArray(empty))throw Error('查無完整的最新年度系所資料')
  const old=validate(JSON.parse(before||'[]')),fresh=new Map(rows.map(r=>[id(r),r]))
  if(old.some(r=>r[0]>y))throw Error('校方年度早於本機最新年度')
  const channels=new Set(rows.map(r=>canon(r[1])))
  for(const r of old.filter(r=>r[0]===y&&channels.has(canon(r[1])))){
   const next=fresh.get(id(r))
   if(!next||next.length<r.length||r.slice(3).some((v,i)=>next[i+3]<v))throw Error(r[1]+' '+r[2]+' 有缺列、天數縮短或人數減少，請先核對來源')
   next[1]=r[1]
  }
  const updates=new Map()
  if(localStorage.getItem(key)!==before)throw Error('查詢時資料已變更，請重試')
  stage(updates,rows,'merge')
  const original=new Map(old.map(r=>[id(r),r]))
  const changed=rows.filter(r=>JSON.stringify(original.get(id(r)))!==JSON.stringify(r))
  const updated=changed.length?updates.get(key):before
  if(action==='import'){
   if(old.some(r=>r[0]===y&&!fresh.has(id(r))))throw Error('批次未涵蓋本機所有管道及系所，請全面更新')
   const audit=compare()
   const diff=rows.filter(r=>audit.lookup(y,r[1],r[2])[1]!==sum(r.slice(3)))
   review='　'+(diff.length?'與 EIP 不符或缺少對應 '+diff.length+' 筆，請見資料核對。':'逐系所合計均與 EIP 相符。')


   if(changed.length&&!confirm(at+' · '+y+' 學年度，共 '+rows.length+' 筆，以下 '+changed.length+' 筆有異動。備份後合併？\n'+changed.map(r=>r[1]+' '+r[2]+'　'+sum(original.get(id(r))?.slice(3)||[])+' → '+sum(r.slice(3))).join('\n'))){note.textContent='已取消，未變更資料。';return}
   if(updated!==before)await snapshot(before||'[]')
  }
  if(localStorage.getItem(key)!==before)throw Error('本機資料已變動，請重新比對')
  if(updated!==before)localStorage.setItem(key,updated)
  render()
  const receipt=window.recordAdmissionCheck('每日報名',y,action==='import'?batch:null)
  note.textContent=receipt+'。'+y+' 學年度 · '+channels.size+' 個管道、'+rows.length+' 筆系所、'+rows.reduce((n,r)=>n+sum(r.slice(3)),0).toLocaleString('zh-TW')+' 人次'+(updated===before?'，與本機一致。':'，已更新本機。')+(empty.length?' 查無人次，保留原資料：'+empty.join('、'):'')+' EIP 與報名期間設定維持原值。'+review
  if(updated!==before)note.textContent+=' '+await window.admissionBackup.run('每日報名更新')
 }catch(e){note.textContent='未完成更新。'+e.message}
 finally{btn.disabled=false}
}
get('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 try{
  if(file.size>2000000)throw Error('檔案過大')
  const updates=new Map(),rows=validate(JSON.parse(await file.text()))
  if(!rows.length)throw Error('沒有逐日資料')
  stage(updates,rows,'merge')
  if(!confirm('合併 '+rows.length+' 筆逐日系所紀錄？僅更新相同年度、管道、系所的進度，不影響正式報名人數。'))return
  const changed=updates.get(key)!==localStorage.getItem(key)
  localStorage.setItem(key,updates.get(key));render();get('note').textContent='本機已儲存 '+records.length+' 筆年度系所紀錄'
  if(changed)get('note').textContent+=' '+await window.admissionBackup.run('逐日檔案更新')
 }catch(err){get('note').textContent='無法匯入。'+err.message}finally{e.target.value=''}
}
window.dailyReports={center,key,periodKey,parsePeriods,sheets,parse,stage,render,refreshComparison:()=>draw()}
window.addEventListener('storage',e=>{if(e.key===periodKey||e.key===key||e.key===null)render()})
render()
})()

