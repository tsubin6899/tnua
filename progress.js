(()=>{
const $=id=>document.getElementById(id),ctx=window.eipContext,local=location.protocol==='file:'
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const uniq=a=>[...new Set(a)],pct=(a,b)=>b?(100*a/b).toFixed(2)+'%':'—',sum=(a,i)=>a.reduce((s,r)=>s+r[i],0)
const grad='研究所碩博士班甄試', pages=['applications','arrival','transfers']
let base,events=[],revision=0

const cacheName='tnua-progress-device-v2',legacy='tnua-private-rounds:tsubin6899'
const web=()=>!local&&!ctx().central
let webUser='',proof='',expires=0,timer,cached='',legacyHistory=[],feedback=''
const valid=()=>webUser==='tsubin6899'&&Date.now()<expires
function lock(){
 clearTimeout(timer);version++;webUser=proof='';legacyHistory=[];expires=0
 feedback='已結束管理。'
 if(web()){role='reader';draw()}
}
function goManage(){
 location.hash='data-detail'
 requestAnimationFrame(()=>{$('ep-owner').open=true;$('ep-owner').scrollIntoView({block:'start'})})
}
const sharedKey='tnua-progress-share-v1'
const shared=()=>web()&&!localStorage.getItem(cacheName)&&!!localStorage.getItem(sharedKey)
function snapshot(data,n){
 const result=structuredClone(data)
 result.rounds??={['116|'+grad]:result.arrival}
 for(const e of events.slice(0,n))applyAdmissionBatch(result,e)
 return result
}
const normalizeHeader=value=>value==='已編號'?'已產出准考證號':value
const transferName='轉學考'
const isTransfer=r=>r.c===transferName
// 僅篩選統計視圖。完整 Excel、原始快照與版本紀錄仍使用 db.reports。
const legacy116=new Map([
 ['研究所碩士在職專班',new Set('A11 A21 A31 A32 A33 A34 A35 A36 A37 A38 A41 A42 A43 A44 A51 A71 A72 B10 C10'.split(' '))],
 ['學校推薦甄試入學',new Set(['431'])],
 ['學士後學士學位學程',new Set(['993','994'])]
])
// 僅調整統計用副本，原始代碼、名稱與人數仍可由完整 Excel 追溯。
function youthReport(r){
 if(r.y<116||r.c!=='大學申請入學')return r
 const owner=annualRecords.youthOwner(r.y)
 const candidates=r.rows.filter(([id,,group])=>/青年儲蓄帳戶|青年生涯領航|領航計畫/.test(group)||(r.y===116&&String(id)==='821'))
 if(!owner)return {...r,youthNote:'青年生涯領航計畫名額歸屬不明，請核對年度名額表。'}
 const label='青年生涯領航計畫 · '+owner.department+' '+owner.quota+' 名'+(owner.planned?'（依輪值暫列）':'')
 const current=candidates.filter(row=>row[1]===owner.department)
 const chosen=current.length===1?current[0]:candidates.length===1?candidates[0]:null
 if(!chosen)return {...r,youthNote:label+'。請核對 EIP 組別與代碼，暫保留來源資料。'}
 const rows=r.rows.filter(row=>row===chosen||!candidates.includes(row)).map(row=>{
 if(row!==chosen)return row
 const copy=row.slice()
 copy[1]=owner.department
 return copy
 })
 const other=candidates.filter(row=>row!==chosen)
 const youthNote=label+'。EIP '+chosen[0]+(chosen[1]!==owner.department?' 原列於'+chosen[1]+'，依年度名額對應。':'。')+
 (other.length?'僅採計現行組別，請核對未計入的原始代碼 '+other.map(row=>row[0]).join('、')+'。':'')
 return {...r,rows,youthNote,tot:other.length?[3,4,5].map(i=>sum(rows,i)):r.tot}
}
function statisticalReports(reports){
 return reports.filter(r=>!isTransfer(r)).flatMap(r=>{
 const codes=r.y===116&&legacy116.get(r.c)
 if(!codes)return [youthReport(r)]
 const rows=r.rows.filter(row=>!codes.has(String(row[0])))
 return rows.length?[{...r,rows,tot:[3,4,5].map(i=>sum(rows,i))}]:[]
 })
}
const oldTransferHeaders=['學年度','系所','年級','組別／主修','代碼','報名','已繳費','已產出准考證號','原表組別','快照日期']
const transferHeaders=[...oldTransferHeaders,'實際招生年級','大學相當年級','學制','招生狀態','年級對應說明']
transferHeaders[2]='原表年級'
const trLevels=['大二','大三']
function trGrade(y,dept,grade,a){
 const dance=dept.startsWith('舞蹈學系')
 const early=y>=101&&y<=103
 const digit=grade.replace('2','二').replace('3','三').replace('5','五').replace('6','六')
 const traditional=y===106&&dept==='傳統音樂學系'&&grade==='未註明'
 const actual=early||traditional?'二年級':dance?({'二年級':'五年級','三年級':'六年級'}[digit]||digit):digit
 const equivalent=({'二年級':'大二','三年級':'大三',...(dance?{'五年級':'大二','六年級':'大三'}:{})})[actual]||'待確認'
 return [actual,equivalent,dance?'七年一貫制':'學士班',a?'有報名':'報名 0 人',early?'依 101–103 學年度招生規則':traditional?'依 106 學年度傳統音樂學系招生規則':equivalent==='待確認'?'原表年級待確認':dance?'七年一貫制'+actual+'相當於'+equivalent:'依原表年級']
}
const trNo=(yr,lv)=>yr>=101&&yr<=103&&lv==='大三'
const trStats=list=>[5,6,7].map(i=>list.length?sum(list,i):null)
const trFmt=n=>n==null?'—':typeof n==='number'?n.toLocaleString('zh-TW'):esc(n)
// Only the previous-year comparison may look outside the current year selection.
const trDimensions=[[1,'dept'],[11,'eq'],[10,'grade'],[3,'group']]
function transferAnalysis(rows,selected,years,f){
 const filtered=trDimensions.some(([,k])=>f[k])
 const levels=filtered?uniq(selected.map(r=>r[11])).sort():[...trLevels,...(selected.some(r=>r[11]==='待確認')?['待確認']:[])]
 const at=(yr,lv)=>selected.filter(r=>r[0]===yr&&(!lv||r[11]===lv))
 const state=(yr,lv,list)=>trNo(yr,lv)?'未招生':!list.length?(filtered?'無符合資料':'待確認'):sum(list,5)?'有報名':'報名 0 人'
 const annual=[],changes=[],units=[]
 const trend=years.map(yr=>{
  const list=at(yr)
  return [yr,list.length,...trStats(list)]
 })
 for(const yr of years)for(const lv of levels){
  const list=at(yr,lv)
  if(filtered&&!list.length)continue
  const prev=rows.filter(r=>r[0]===yr-1&&r[11]===lv&&trDimensions.every(([i,k])=>!f[k]||r[i]===f[k]))
  const v=trStats(list),old=trStats(prev)
  annual.push([yr,lv,state(yr,lv,list),...v.map(x=>x??'—')])
  for(let i=0;i<3;i++){
   const diff=delta(v[i],old[i])
   changes.push([yr,lv,compareNames[i],old[i]??'—',v[i]??'—',diff??'—',old[i]&&diff!=null?(100*diff/old[i]).toFixed(2)+'%':'—',state(yr,lv,list)])
  }
  for(const dept of uniq(list.map(r=>r[1]))){
   const part=list.filter(r=>r[1]===dept)
   const key=JSON.stringify([yr,dept,lv])
   const full=part.length===rows.filter(r=>r[0]===yr&&r[1]===dept&&r[11]===lv).length&&lv!=='待確認'
   const q=full?annualRecords.transferQuota(key):null
   const counts=trStats(part)
   units.push([yr,dept,lv,...counts,q??'—',q?(counts[0]/q).toFixed(2)+' 倍':'—',full?key:''])
  }
 }
 const cards=levels.map(lv=>{
  const list=selected.filter(r=>r[11]===lv)
  const values=trStats(list)
  const actual=uniq(list.map(r=>r[10]))
  const label=lv==='待確認'?'年級待確認':actual.length===1?actual[0]+' · '+lv:lv+(actual.length>1?' · '+actual.join('、'):'')
  return '<article><b>'+label+'</b><strong>'+(list.length?trFmt(values[0])+' 人次':state(+f.year,lv,list))+'</strong>報名 ／ 繳費 ／ 產號　'+values.map(trFmt).join(' ／ ')+'</article>'
 }).join('')
 const colors=['#294e73','#128073','#ba7518','#857496']
 const axis=['全部',...levels]
 const data=years.map(yr=>axis.map((lv,i)=>trStats(at(yr,i?lv:null))[0]))
 const max=2*Math.max(1,...data.map(t=>Math.ceil(t[0]/2)))
 const x=i=>years.length===1?380:52+i*655/Math.max(1,years.length-1),h=v=>185-150*v/max
 let svg='<svg viewBox="0 0 748 '+(years.length===1?223:370)+'" role="img" aria-label="'+(years.length===1?years[0]+' 學年度報名人次':'歷年報名趨勢')+'及相當年級分布">'
 for(const n of [0,0.5,1])svg+='<path d="M46 '+h(max*n)+'H727" stroke="#dce6e5"/><text x="40" text-anchor="end" y="'+(h(max*n)+4)+'">'+Math.round(max*n)+'</text>'
 axis.forEach((lv,j)=>{
  data.forEach((t,i)=>{
   const v=t[j],prev=data[i-1]?.[j]
   if(v==null||(!j&&(levels.length===1||years.length===1)))return
   if(prev!=null&&years[i-1]+1===years[i])svg+='<path fill="none" stroke="'+colors[j]+'" stroke-width="2" '+(!j?'stroke-dasharray="4 3"':'')+' d="M'+x(i-1)+' '+h(prev)+'L'+x(i)+' '+h(v)+'"/>'
   const tip='<title>'+years[i]+' 年 '+lv+' 報名 '+v+'</title>'
   if(years.length>1)svg+='<circle cx="'+x(i)+'" cy="'+h(v)+'" r="'+(j?3:5)+'" fill="'+colors[j]+'">'+tip+'</circle>'
   if(years.length===1){
    const bx=374+(j-1-(levels.length-1)/2)*130
    svg+='<rect x="'+(bx-34)+'" y="'+h(v)+'" width="68" height="'+(185-h(v))+'" fill="'+colors[j]+'">'+tip+'</rect><text x="'+bx+'" y="'+(h(v)-8)+'" text-anchor="middle">'+v+'</text><text x="'+bx+'" y="206" text-anchor="middle">'+lv+'</text>'
    return
   }
   if(j)svg+='<rect x="'+(x(i)-10)+'" y="'+(342-107*t.slice(1,j+1).reduce((a,b)=>a+b,0)/max)+'" width="20" height="'+107*v/max+'" fill="'+colors[j]+'">'+tip+'</rect>'
  })
 })
 if(years.length>1)years.forEach((yr,i)=>{svg+='<text text-anchor="middle" x="'+x(i)+'" y="207">'+yr+'</text><text text-anchor="middle" x="'+x(i)+'" y="360">'+yr+'</text>'})
 svg+='</svg>'
 const heat=levels.map(lv=>'<div><b>'+lv+'</b>'+annual.filter(r=>r[1]===lv).map(([yr,,status,v])=>'<button type="button" data-tr-year="'+yr+'" title="'+yr+' '+lv+' '+status+'" class="'+(v==='—'?(status==='未招生'?'off':'na'):v?'yes':'zero')+'">'+yr+'<br>'+(v==='—'?status:v)+'</button>').join('')+'</div>').join('')
 const sheets=[
 {name:'相當年級統計',headers:['學年度','大學相當年級','招生狀態','報名','已繳費','已產出准考證號'],rows:annual},
 {name:'前一學年度比較',headers:['學年度','大學相當年級','項目','前一年','本年','增減','增減率','本年狀態'],rows:changes},
 {name:'系所倍率',headers:['學年度','系所','大學相當年級','報名','已繳費','已產出准考證號','名額','報名倍率'],rows:units.map(r=>r.slice(0,-1))}]
 const grid=(s,editable)=>'<div class="tr-grid" tabindex="0"><table><thead><tr>'+s.headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+s.rows.map((r,i)=>'<tr>'+r.map((v,j)=>'<td>'+(editable&&j===6&&units[i][8]?'<button type="button" data-seat="'+i+'">'+(v==='—'?'填名額':v)+'</button>':trFmt(v))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
 const legend=axis.map((v,i)=>!i&&(levels.length===1||years.length===1)?'':'<b style="color:'+colors[i]+'">● '+v+'</b>').join('　')
 const html='<div class="tr-cards">'+cards+'</div><section class="tr-stats"><h3>報名趨勢與年級分布</h3><p>'+legend+'　'+(f.year?f.year+' 學年度報名人次，選「全部」可查看歷年趨勢。':'依目前篩選跨年度比較，缺資料不連線。')+'</p><div class="tr-lines'+(years.length===1?' tr-single':'')+'">'+svg+'</div><h3>歷年招生狀態</h3><p>綠色為報名人次，金色 0 表示快照中無人報名。未招生與資料待確認不計增減。</p><div class="tr-heat">'+heat+'</div><details open><summary>前一學年度比較</summary>'+grid(sheets[1])+'</details><details open><summary>系所比較與報名倍率</summary><p>依年度、系所和相當年級登錄轉學考名額。未填名額、僅篩選部分組別或年級未明時不計倍率。</p>'+grid(sheets[2],true)+'</details></section>'
 const scope=trDimensions.map(([i])=>transferHeaders[i])
 const values=trDimensions.map(([,k])=>f[k]||'全部')
 const filters=scope.map((h,i)=>'篩選 · '+h)
 const reports=sheets.map(sheet=>({...sheet,headers:[...sheet.headers,...filters],rows:sheet.rows.map(r=>[...r,...values])}))
 reports.push({name:'報名趨勢與總覽',headers:['學年度','系組筆數','報名','已繳費','已產出准考證號','繳費率','准考證號產出率',...filters],rows:trend.map(([yr,n,a,b,z])=>[yr,n,a,b,z,pct(b,a),pct(z,a),...values])})
 return {html,sheets:reports,units,trend}
}
function transferSheet(data,legacy=false){
 const rows=data.reports.filter(isTransfer).sort((a,b)=>b.y-a.y).flatMap(({y,c,rows})=>{
 const stamp=data.timestamps?.['applications'+y+'|'+c]||data.date
 return rows.map(([code,dept,raw,...counts])=>{
 const match=raw.trim().match(/^(七年一貫制)?([一二三四五六七八九十0-9]+年級)(.*)$/)
 const grade=match?match[2]:'未註明'
 const group=(match?match[3]:raw).trim().replace(/^[（(]([^()（）]*)[）)]$/,'$1').replace(/\s+[（(]/g,'（').replace(/\)$/,'）')
 const original=[y,dept,grade,(match?.[1]||'')+(group||(!match?.[1]?'未分組':'')),code,...counts,raw,stamp]
 if(legacy)return original
 original[3]=group||'未分組'
 return [...original,...trGrade(y,dept,grade,counts[0])]
 })
 })
 return {name:transferName,headers:legacy?oldTransferHeaders:transferHeaders,rows}
}
let transferFilter={},transferSort=-1,transferDir=1
function drawTransfers(){
 const root=$('transfers'),f=transferFilter
 const {rows}=transferSheet(db)
 const channels=db.reports.filter(isTransfer).sort((a,b)=>a.y-b.y)
 const years=channels.map(r=>String(r.y))
 if(!years.includes(f.year))f.year=''
 const select=(k,label,opts)=>'<label>'+label+'<select id="tr-'+k+'" data-filter="'+k+'"><option value="">全部</option>'+
 opts.map(v=>'<option value="'+esc(v)+'" '+(f[k]===v?'selected':'')+'>'+esc(k==='eq'&&v==='大二'?'大二（含舞蹈五年級）':k==='eq'&&v==='大三'?'大三（含舞蹈六年級）':v)+'</option>').join('')+'</select></label>'
 let controls=select('year','學年度',years.slice().reverse())
 let selected=rows.filter(r=>!f.year||r[0]===+f.year)
 const cleared=[]
 for(const [i,k] of trDimensions){
  const opts=uniq(selected.map(r=>r[i])).sort((a,b)=>a.localeCompare(b,'zh-TW',{numeric:true}))
  if(f[k]&&!opts.includes(f[k])){cleared.push(transferHeaders[i]+'「'+f[k]+'」');f[k]=''}
  controls+=select(k,transferHeaders[i],opts)
  if(f[k])selected=selected.filter(r=>r[i]===f[k])
 }
 const filtered=trDimensions.some(([,k])=>f[k])
 const displayYears=f.year?[+f.year]:filtered?uniq(selected.map(r=>r[0])).sort((a,b)=>a-b):channels.map(r=>r.y)
 const analysis=transferAnalysis(rows,selected,displayYears,f)
 const {trend}=analysis
 const max=Math.max(1,...trend.map(t=>t[2]))
 const chart=trend.map(([y,n,a,b,z])=>{
 const label=y+' 學年度 '+(n?'報名 '+a+'、已繳費 '+b+'、已產出准考證號 '+z:'無符合明細')
 return '<button data-tr-year="'+y+'" aria-pressed="'+(y===+f.year)+'" title="'+label+'" aria-label="'+label+'"><span>'+(n?a:'—')+'</span><div>'+[a,b,z].map(v=>'<i style="height:'+100*v/max+'%"></i>').join('')+'</div>'+y+'</button>'
 }).join('')
 const [a,b,z]=[5,6,7].map(i=>sum(selected,i))
 const metrics=[['報名人次',a],['已繳費',b],['已產出准考證號',z],['繳費率',pct(b,a)],['准考證號產出率',pct(z,a)]]
 const table=selected.slice()
 if(transferSort>=0)table.sort((r,s)=>transferDir*String(r[transferSort]).localeCompare(String(s[transferSort]),'zh-TW',{numeric:true}))
 const order=[0,1,10,11,12,3,4,5,6,7,13,2,8,14,9]
 const th=order.map(i=>'<th scope="col" aria-sort="'+(i!==transferSort?'none':transferDir>0?'ascending':'descending')+'"><button data-tr-sort="'+i+'">'+transferHeaders[i]+(i===transferSort?(transferDir>0?' ↑':' ↓'):'')+'</button></th>').join('')
 const missing=channels.filter(r=>displayYears.includes(r.y)&&!r.rows.length).map(r=>r.y)
 const title=(f.year?f.year+' 學年度':'歷年')+'轉學考'
 const scope=trDimensions.map(([,k])=>f[k]).filter(Boolean).join(' ／ ')
 root.innerHTML='<div class="ep"><header><div><small>R009　／　獨立統計 · 不計入新生招生及年度結算</small><h2>'+title+'</h2></div><div><button id="tr-reset">重設</button><button id="tr-export" '+(!table.length?'disabled':'')+'>匯出目前篩選</button><button id="tr-print">列印</button></div></header>'+
 '<div class="ep-controls">'+controls+'</div>'+
 (cleared.length?'<p role="status" class="ep-warn">目前條件不含 '+esc(cleared.join('、'))+'，已將該篩選重設為全部。</p>':'')+
 (scope?'<p class="tr-scope">'+esc(title+' ／ '+scope)+'</p>':'')+
 (selected.length?'<div class="ep-kpi">'+metrics.map(([k,v])=>'<div>'+k+'<strong>'+v.toLocaleString()+'</strong></div>').join('')+'</div>':'<p class="ep-warn">此條件沒有系組明細，無法計算人數。</p>')+
 '<p>'+(missing.length?missing.join('、')+' 學年度原表無系組明細。':'')+'101–103 學年度僅招大二。106 學年度傳統音樂學系未標年級的 5 筆列入大二。舞蹈五、六年級分別相當於大二、大三。原表年級及組別另列。</p>'+analysis.html+
 '<h3>'+(f.year?f.year+' 學年度報名、繳費及產號':'歷年趨勢')+'</h3><p>依系所、年級及組別篩選。點選年度查看明細，再按一次回到歷年。</p><div class="ep-chart">'+chart+'</div>'+
 '<div class="tr-key"><span>報名</span><span>已繳費</span><span>已產出准考證號</span></div>'+
 '<h3>系組明細 · '+table.length+' 筆</h3><div class="ep-scroll" tabindex="0" aria-label="轉學考系組明細"><table><thead><tr>'+th+'</tr></thead><tbody>'+table.map(r=>'<tr>'+order.map(i=>'<td>'+esc(r[i])+'</td>').join('')+'</tr>').join('')+'</tbody></table></div></div>'
 const render=id=>{drawTransfers();$(id)?.focus({preventScroll:true})}
 root.onchange=e=>{const k=e.target.dataset.filter;if(k){f[k]=e.target.value;render(e.target.id)}}
 root.onclick=e=>{
 const t=e.target.closest('button');if(!t)return
 const {trYear,trSort}=t.dataset
 if(t.dataset.seat!==undefined){
 const unit=analysis.units[+t.dataset.seat]
 const value=prompt(unit.slice(0,3).join(' · ')+' 轉學考名額（留白清除）',unit[6]==='—'?'':String(unit[6]))
 if(value==null)return
 try{annualRecords.saveTransferQuota(unit[8],value.trim()?Number(value):null);drawTransfers()}catch(err){alert(err.message)}
 }
 if(trYear){f.year=f.year===trYear?'':trYear;render('tr-year')}
 if(trSort!==undefined){transferDir=transferSort===+trSort?-transferDir:1;transferSort=+trSort;drawTransfers();root.querySelector('[data-tr-sort="'+trSort+'"]').focus({preventScroll:true})}
 if(t.id==='tr-reset'){transferFilter={};transferSort=-1;render('tr-reset')}
 if(t.id==='tr-print')window.print()
 if(t.id==='tr-export'){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([ctx().xlsx([{name:'轉學考篩選',headers:transferHeaders,rows:table},...analysis.sheets])]))
 a.download=(title+(scope?'_'+scope.replace(/[\\/:*?"<>|／]/g,'_'):'')).slice(0,145)+'明細.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 }
 if(f.year){
 const stamp=db.timestamps?.['applications'+f.year+'|'+transferName]||db.date
 manage(root,{channel:transferName},'applications',+f.year,false,stamp,ctx().xlsx)
 }
}

function fullSheets(db){
 const reports=db.reports
 return [
 {name:'管道核對',headers:['日期','年度','管道','系所','報名','已繳費','已產出准考證號','系組列數','查核'],rows:reports.map(r=>[db.timestamps?.['applications'+r.y+'|'+r.c]||db.date,r.y,r.c,'全校',...r.tot,r.rows.length,note(r.y,r.c,r.tot)])},
 {name:'報名系組',headers:['日期','年度','管道','代碼','系所','組別或主修','報名','已繳費','已產出准考證號'],rows:reports.flatMap(r=>r.rows.map(row=>[db.timestamps?.['applications'+r.y+'|'+r.c]||db.date,r.y,r.c,...row]))},
 {name:'正備取報到',headers:['日期','年度','管道','系所','組別或主修','錄取','總報到','缺額','正取報到','備取生人數','報到狀況','推算備取報到'],rows:Object.entries(db.rounds).flatMap(([k,list])=>list.map(row=>[db.timestamps?.['arrival'+k]||db.date,...k.split('|'),...row,row[3]-row[5]]))}
 ]
}
function backupSheets(){
 if(web())loadDevice()
 if(!db)return []
 const n=events.length
 const data=snapshot(base,n),sheets=fullSheets(data)
 sheets.push(transferSheet(data))
 if(!base.rounds){
 const history=events.slice(0,n).map(({kind,y,c,date,rows,tot})=>({kind,y,c,date,rows,tot}))
 const json=JSON.stringify({...base,history})
 const rows=json.match(/[\s\S]{1,8000}/gu).map((s,i)=>[i+1,'校內分享 v1','@'+s+'@'])
 sheets.push({name:'版本紀錄',headers:['段次','系所','版本資料（請勿編輯）'],rows})
 }
 return sheets
}
const protectedDevice=()=>!web()||valid()||!!localStorage.getItem(cacheName)
window.progressBackup={
 async readDaily(action='daily'){
  if(!['daily','centerOpen','centerResult'].includes(action))throw Error('未知的更新操作')
  if(!web()||!valid())throw Error('請先至「資料明細」登入管理員，再回來更新。')
  const token=proof
  const result=await requestLocal(action,{},true)
  if(!valid()||proof!==token)throw Error('管理登入已到期，請重新登入。')
  return result
 },
 canClose:()=>web()&&valid()&&revision===events.length, sheets:backupSheets,
 async preview(file){
 const before=localStorage.getItem(sharedKey)
 return {...await readShare(file),before,protected:protectedDevice()}
 },
 stage(updates,value,before){
 if(protectedDevice()||(before!==undefined&&before!==localStorage.getItem(sharedKey)))throw Error('招生進度已變更或受管理員保護，請重新選檔。')
 updates.set(sharedKey,value)
 }
}
function verify(ok){if(!ok)throw Error('資料不完整或內容不符，請重新匯出校內分享 Excel。')}
const dateOK=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d)
const countOK=v=>Number.isSafeInteger(v)&&v>=0&&v<10000000
const keyOf=(y,c)=>y+'|'+c
function checkRows(rows,reg){
 const ids=new Set()
 for(const row of rows){
 const start=reg?2:3,id=JSON.stringify(row.slice(0,start))
 verify(Array.isArray(row)&&row.length===(reg?8:6)&&!ids.has(id)&&row.slice(0,start).every(x=>typeof x==='string'&&x.length<250)&&row[start-2].trim()&&row.slice(start,reg?7:6).every(countOK))
 if(reg)verify(row[3]>=row[5]&&row[3]+row[4]===row[2]&&typeof row[7]==='string'&&/^(正取|備取\d+|)$/.test(row[7]))
 ids.add(id)
 }
}
async function readShare(file){
 if(!/\.xlsx$/i.test(file.name)||file.size>32*1024*1024)throw Error('請選擇 32 MB 以內的 .xlsx 檔。')
 const bytes=await file.arrayBuffer()
 const read=name=>TNUAXlsx.parseWorkbook(bytes,name)
 const matrices=[]
 for(const name of ['管道核對','報名系組','正備取報到'])matrices.push(await read(name))
 const record=await read('版本紀錄')
 const transfer=await read('轉學考')
 const [channels,groups,arrival]=matrices.map(m=>m.slice(1))
 const reports=[],lookup=new Map(),rounds={},timestamps={}
 for(const [date,y,c,,...values] of channels){
 const key=keyOf(y,c)
 verify(dateOK(date)&&Number.isInteger(y)&&y>=96&&y<=130&&typeof c==='string'&&c.trim()&&c.length<250&&!c.includes('|')&&!lookup.has(key))
 const r={y,c,tot:values.slice(0,3),rows:[]}
 reports.push(r);lookup.set(key,r);timestamps['applications'+key]=date
 }
 verify(reports.filter(r=>r.y<=116).length===190&&groups.length>=3840&&arrival.length>=17)
 for(const [,y,c,...row] of groups){
 const r=lookup.get(keyOf(y,c));verify(r);r.rows.push(row)
 }
 for(const [date,y,c,...row] of arrival){
 const key=keyOf(y,c)
 verify(dateOK(date)&&+y>=116&&+y<=130&&lookup.has(key))
 ;(rounds[key]??=[]).push(row.slice(0,8));timestamps['arrival'+key]=date
 }
 for(const r of reports){
 checkRows(r.rows,false)
 verify(r.tot.every((v,i)=>countOK(v)&&sum(r.rows,i+3)===v))
 }
 for(const list of Object.values(rounds))checkRows(list,true)
 const first=rounds['116|'+grad];verify(first?.length>=17)
 let data={reports,rounds,arrival:first,date:Object.values(timestamps).sort()[0],timestamps,history:[]}
 if(record){
 const raw=JSON.parse(record.slice(1).map(([i,tag,chunk],j)=>{
 verify(i===j+1&&tag==='校內分享 v1'&&chunk.startsWith('@')&&chunk.endsWith('@'));return chunk.slice(1,-1)
 }).join(''))
 verify(dateOK(raw.date)&&Array.isArray(raw.history)&&raw.history.length<=2000)
 data={date:raw.date,reports:raw.reports,arrival:raw.arrival,history:raw.history}
 const original=JSON.stringify([raw.date,raw.reports.map(r=>[r.y,r.c,r.tot,r.rows]),raw.arrival])
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(original))
 verify(Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')==='e8e68bdf52446cc012628a4df1867657f9a852c6cc4b1dc279d5318a399a7f30')
 data.reports=raw.reports.map(({y,c,rows,tot})=>({y,c,rows,tot}))
 data.history=raw.history.map(({kind,y,c,date,rows,tot})=>{verify(dateOK(date)&&typeof c==='string');return {kind,y,c,date,rows,tot}})
 }
 const probe=structuredClone(data)
 probe.rounds??={['116|'+grad]:probe.arrival}
 for(const e of data.history)applyAdmissionBatch(probe,e)
 fullSheets(probe).forEach(({headers,rows},i)=>{
 const matrix=matrices[i]
 matrix[0]=matrix[0].map(normalizeHeader)
 if(i===0)for(const row of matrix)if(row[8]==='編號進度待查')row[8]='准考證號產出進度待查'
 verify(matrix.length===rows.length+1&&[headers,...rows].every((row,j)=>row.length===matrix[j].length&&row.every((v,k)=>String(v)===String(matrix[j][k]))))
 })
 const detail=transferSheet(probe)
 if(transfer){
 const format=transfer[0]?.length===oldTransferHeaders.length?transferSheet(probe,true):detail
 const expected=[format.headers,...format.rows]
 if(transfer.length!==expected.length||expected.some((r,i)=>r.length!==transfer[i].length||r.some((v,j)=>String(v)!==String(transfer[i][j]))))throw Error('轉學考工作表與報名系組不一致，未匯入。')
 }
 return {data,summary:'含轉學考 '+detail.rows.length+' 筆（獨立統計）。96–'+Math.max(...reports.map(r=>r.y))+' 學年度，共 '+reports.length+' 個年度與管道組合、'+groups.length+' 筆報名系組、'+arrival.length+' 筆報到明細。最新資料日期 '+Object.values(timestamps).sort().pop()+'，含 '+data.history.length+' 次更新。'}
}
function openShare(file){
 if(!web()||valid()||localStorage.getItem(cacheName)){alert('本機已有管理員資料或正在管理，請使用其他瀏覽器設定檔匯入。');return}
 const old=localStorage.getItem(sharedKey)
 const dialog=document.createElement('dialog')
 dialog.className='ep ep-transfer'
 dialog.setAttribute('aria-labelledby','ep-transfer-title')
 dialog.innerHTML='<h2 id="ep-transfer-title">匯入校內分享 Excel</h2><p>一次載入「報名與繳費」、「正備取報到」和「轉學考」。請只使用校內可信來源的檔案。資料留在此瀏覽器，共用設定檔的人可查看與匯出。</p><label>選取完整分享檔 <input type="file" accept=".xlsx"></label><p role="status"></p><button disabled>確認匯入本機</button> <button>取消</button>'
 document.body.append(dialog)
 const input=dialog.querySelector('input'),msg=dialog.querySelector('p[role]'),[save,cancel]=dialog.querySelectorAll('button')
 dialog.onclose=()=>dialog.remove();cancel.onclick=()=>dialog.close()
 function commit(value){
 try{
 if(!web()||valid()||localStorage.getItem(cacheName)||old!==localStorage.getItem(sharedKey))throw Error('本機狀態已變更，請重新整理。')
 if(value)localStorage.setItem(sharedKey,value)
 else localStorage.removeItem(sharedKey)
 for(const page of pages)state[page]={year:116,channel:grad,detail:'組別'}
 sort=-1;feedback=value?'已匯入校內分享檔。':'已清除校內分享資料。'
 dialog.close();loadDevice();draw()
 if(value&&!pages.includes(ctx().page))location.hash='applications'
 }catch(e){msg.textContent=e.name==='QuotaExceededError'?'瀏覽器空間不足，未更新資料。':e.message}
 }
 if(old){
 const clear=document.createElement('button');clear.textContent='清除本機分享資料'
 clear.onclick=()=>{if(confirm('確定清除此瀏覽器的招生進度及轉學考資料？'))commit(null)}
 dialog.append(clear)
 }
 async function preview(f){
 save.disabled=true;input.disabled=true;msg.textContent='正在核對工作表與系組總計…'
 try{
 const {data,summary}=await readShare(f)
 msg.textContent=f.name+'　'+summary+(old?' 確認後將取代本機原有的分享資料。':'')
 save.onclick=()=>commit(JSON.stringify(data));save.disabled=false
 }catch(e){msg.textContent='未匯入。'+e.message}
 finally{input.disabled=false;input.value=''}
 }
 input.onchange=()=>{if(input.files.length)preview(input.files[0])}
 dialog.showModal();if(file)preview(file)
}
window.importProgressExcel=openShare

const compressedProgress='tnua:deflate:1:'
function readProgressText(value){
 if(!value.startsWith(compressedProgress))return value
 const bytes=Uint8Array.from(atob(value.slice(compressedProgress.length)),c=>c.charCodeAt(0))
 return new TextDecoder('utf-8',{fatal:true}).decode(pako.inflate(bytes))
}
function packProgress(text){
 const bytes=pako.deflate(new TextEncoder().encode(text))
 let binary=''
 for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384))
 const packed=compressedProgress+btoa(binary)
 if(readProgressText(packed)!==text)throw Error('本機壓縮核對失敗，未更新。')
 return packed
}
function writeProgress(text){
 const packed=packProgress(text)
 try{localStorage.setItem(cacheName,packed)}
 catch(e){
 if(e.name!=='QuotaExceededError')throw e
 const previous=localStorage.getItem(sharedKey)
 if(!localStorage.getItem(cacheName)&&previous===cached&&previous&&!previous.startsWith(compressedProgress)){
 const smaller=packProgress(previous)
 if(smaller.length<previous.length){
 localStorage.setItem(sharedKey,smaller)
 cached=smaller
 try{localStorage.setItem(cacheName,packed);return}
 catch(retry){if(retry.name!=='QuotaExceededError')throw retry}
 }
 }
 throw Error('本機空間不足，原資料已保留，未寫入更新。')
 }
}
function loadDevice(){
 const text=localStorage.getItem(cacheName)||localStorage.getItem(sharedKey)||''
 if(text===cached)return
 if(text)initialize(JSON.parse(readProgressText(text)))
 else{db=base=null;events=[];revision=0;annualRecords.setIssued([])}
 cached=text
}
function storeDevice(payload,history){
 if(!valid())throw Error('管理已逾時，請重新登入。')
 const probe=structuredClone(payload)
 for(const entry of history)applyAdmissionBatch(probe,entry)
 if((localStorage.getItem(cacheName)||localStorage.getItem(sharedKey)||'')!==cached)throw Error('其他分頁已更新，請重新整理。')
 const text=JSON.stringify({...payload,history})
 writeProgress(text)
}
function alignReportNames(batch,previous){
 if(!previous?.length)return
 const size=batch.kind==='applications'?3:2
 const key=r=>JSON.stringify(r.slice(0,size).map(v=>v.trim().replace(/\s+/g,' ')))
 const names=new Map(previous.map(r=>[key(r),r.slice(0,size)]))
 if(names.size!==previous.length)throw Error('有同名系組，請核對對照表')
 batch.rows=batch.rows.map(r=>names.has(key(r))?[...names.get(key(r)),...r.slice(size)]:r)
}
async function syncBackup(text){
 if(!text)return
 await new Promise((resolve,reject)=>{
 const request=indexedDB.open('tnua-admissions-local-backup',1)
 request.onupgradeneeded=()=>request.result.createObjectStore('previous')
 request.onerror=request.onblocked=()=>reject(Error('本機備份無法開啟，未更新。'))
 request.onsuccess=()=>{
 const database=request.result
 const tx=database.transaction('previous','readwrite')
 tx.objectStore('previous').put({time:new Date().toISOString(),text},cacheName)
 tx.oncomplete=()=>{database.close();resolve()}
 tx.onabort=()=>{database.close();reject(Error('本機備份失敗，未更新。'))}
 }
 })
}
const receiptKey=kind=>'tnua-check-182-'+kind
function validateReceipt(b){
 if(!b?.runId||typeof b.runId!=='string'||!Number.isSafeInteger(b.queriedAt)||!Number.isSafeInteger(b.verifiedAt)||b.verifiedAt<b.queriedAt)
  throw Error('無法驗證批次。請重新載入 1.8.2 外掛、重新開啟更新中心並全面更新。未匯入舊資料。')
}
window.recordAdmissionCheck=(kind,y,b)=>{
 const now=Date.now(),fmt=t=>new Date(t).toLocaleString('zh-TW',{timeZone:'Asia/Taipei',hour12:false})
 const label=kind+' '+y+' 學年度 ｜ '+(b?({full:'全面更新',smart:'智慧更新',single:'指定管道'}[b.mode]||'中心')+' '+b.runId.slice(0,8)+' ｜ 最後查詢 '+fmt(b.queriedAt)+' ｜ 中心核對 '+fmt(b.verifiedAt):'直接查詢')+' ｜ 網站核對 '+fmt(now)
 const item=document.getElementById('check-'+kind)
 if(item)item.textContent=label
 try{localStorage.setItem(receiptKey(kind),label)}catch{return label+'（時間未能保存）'}
 return label
}
function requestLocal(action,job=null,unified=false){
 const protocol=unified?'160':'v2'
 const id=crypto.randomUUID()
 return new Promise((resolve,reject)=>{
 const stop=()=>{clearTimeout(timeout);window.removeEventListener('message',receive)}
 const receive=e=>{
 if(e.source!==window||e.origin!==location.origin||e.data?.type!=='tnua-result-'+protocol||e.data.id!==id)return
 stop()
 const r=e.data.result
 if(action==='daily'&&r?.error==='不支援的項目')return reject(Error('請至擴充功能重新載入 1.6.1 外掛，再重新整理本頁。'))
 if(!r||r.error)reject(Error(r?.error||'本機工具未回應'))
 else {
 try{if(['centerResult','eipResult'].includes(action))validateReceipt(r);resolve(r)}catch(err){reject(err)}
 }
 }
 const timeout=setTimeout(()=>{stop();reject(Error(unified?'本機外掛未回應，請檢查連線。EIP 批次需使用 1.8.0 以上。':'請確認已載入 EIP-Bridge 本機擴充功能，並重新整理本頁。'))},action==='daily'?260000:job?120000:action==='applications'?65000:4500)
 window.addEventListener('message',receive)
 window.postMessage({type:'tnua-read-'+protocol,id,action,proof,job},location.origin)
 })
}
const exam='研究所碩博士班(含碩士在職專班)'
const eligible=['單獨招生','特殊選才',grad,exam,'舞蹈學系七年一貫制','學士後學士學位學程']
let closeYear,closeChannel,closeMessage=''
const signed=x=>x>0?'+'+x:String(x)
const julyYear=()=>{const [year,month]=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei'}).format(new Date()).split('-').map(Number);return month===7?year-1911:null}
function grouped(report){
 const groups=new Map(),c=report.c
 for(const [id,name,g,a,b,z] of report.rows){
 const dance=report.y===116&&name.startsWith('舞蹈學系')&&annualRecords.dance116(c,id)
 let dept=name.trim(),level='學士班',channel=c
 if(c==='單獨招生'||c==='特殊選才'){
 dept=dept.replace(/\([甲乙]\)$/,'').replace('舞蹈學系七年一貫制(四年級)','舞蹈學系')
 if(dance)channel=dance.channel
 else if(c==='單獨招生'&&g.includes('原住民'))channel='原住民'
 }else if(c==='大學申請入學'){
 channel=/青年|領航/.test(g)||report.y===116&&id==='821'?'申請入學領航計畫':'申請入學'
 }else if(c==='新住民(學士班)'||c==='新住民(碩博士班)'){
 channel='新住民'
 if(c==='新住民(碩博士班)')level=dept.includes('博士')?'博士班':'碩士班'
 }else if(c===grad||c===exam){
 level=dept.includes('博士')?'博士班':'碩士班'
 channel=c===grad?'甄試入學':'一般考試'
 if(dept.includes('碩士在職專班')){level='碩士在職專班';channel=''}
 }else if(c==='舞蹈學系七年一貫制'){
 level='七年一貫制';channel=''
 dept=dance?dance.dept:c+(g.includes('男生')?'（男生）':g.includes('女生')?'（女生）':'')
 }else if(c==='學士後學士學位學程'){
 level='學士後學士（歷史）';channel='';dept=dept.replace(/學士學位學程$/,'')
 }
 const key=JSON.stringify([level,channel,dept])
 const item=groups.get(key)||{level,channel,dept,key,count:0,paid:0,applied:0}
 item.count+=z;item.paid+=b;item.applied+=a;groups.set(key,item)
 }
 return groups
}
// Only the latest imported revision drives 116. Browsing old snapshots must not rewind admissions.
function syncIssued(){
 const sources=statisticalReports(db.reports.filter(r=>r.y===116))
 const supported=new Set([...eligible,'大學申請入學','新住民(學士班)','新住民(碩博士班)'])
 const entries=[]
 for(const r of sources){
  if(!supported.has(r.c)||!r.rows.length||sum(r.rows,5)!==r.tot[2])continue
  if(r.rows.some(t=>!countOK(t[5])||t[5]>t[3]))continue
  for(const g of grouped(r).values()){
   entries.push({...g,waiting:r.tot[1]>0&&r.tot[2]===0})
  }
 }
 annualRecords.setIssued(entries)
}
function planClose(report){
 const {y,c}=report,records=annualRecords.rows(y),groups=grouped(report)
 const priorEvents=events.filter(e=>e.kind==='applications'&&e.y===y&&e.c===c)
 const prev=priorEvents.length?(priorEvents.at(-2)||base.reports.find(r=>r.y===y&&r.c===c)):null
 const before=prev?grouped(prev):new Map()
 const items=[],issues=[]
 const norm=d=>String(d).replace('(單獨招生)','').replaceAll('（','(').replaceAll('）',')').trim()
 const stamp=db.timestamps?.['applications'+y+'|'+c]||db.date
 const last=annualRecords.history().filter(e=>e.y===y&&e.c===c).at(-1)
 if(!eligible.includes(c))issues.push('此管道保留獨立統計口徑，請人工核對，不自動寫入。')
 if(!report.tot[2])issues.push('本管道尚無產號紀錄，暫不結算。')
 if(!records.length)issues.push('請先建立本學年度資料明細。')
 if(revision!==events.length)issues.push('請先切回最新快照。')
 if(report.rows.some(r=>r[5]>r[3]||r[4]>r[3]))issues.push('產號或繳費超過報名人數，請先核對來源。')
 const owned=new Set(annualRecords.history().filter(e=>e.y===y&&e.c!==c).flatMap(e=>e.items.map(i=>i.id)))
 for(const g of groups.values()){
 g.previous=before.get(g.key)?.count
 if(!eligible.includes(c)||!records.length)continue
 const type=g.channel?'招生管道明細':'系所明細'
 const same=r=>r.level===g.level&&norm(r.department)===norm(g.dept)
 const matches=records.filter(r=>r.record_type===type&&same(r)&&(!g.channel||r.channel===g.channel))
 let row=matches[0],create
 if(!matches.length&&g.channel){
 const departments=records.filter(r=>r.record_type==='系所明細'&&same(r)&&r.include!=='否')
 const template=records.find(r=>r.level===g.level&&r.channel===g.channel&&r.record_type===type)
 if(departments.length===1&&template){
 const {college,department}=departments[0]
 row=create={record_id:'ROLL-'+y+'-EIP-'+(records.length+items.length+1),record_type:type,year:y,level:g.level,channel_group:template.channel_group,channel:g.channel,college,department,status:'進行中',include:'是',source:'年度結算',quota:null,admitted:null,adopted:null}
 }
 }
 if(!row||matches.length>1||row.include==='否'||owned.has(row.record_id)){
 g.problem='請核對對應列';issues.push(g.dept+' '+g.channel+' 找不到唯一可用的明細。');continue
 }
 g.added=!!create;g.old=row.applicants??null
 items.push({id:row.record_id,old:g.old,count:g.count,create})
 }
 const details=items.length
 for(const r of records.filter(r=>r.include!=='否'&&['招生管道年度總計','年度總計'].includes(r.record_type))){
 const part=[...groups.values()].filter(g=>g.level===r.level&&(g.channel?r.record_type==='招生管道年度總計'&&r.channel===g.channel:r.record_type==='年度總計'))
 if(!part.length)continue
 const scope=records.filter(v=>v.include!=='否'&&v.level===r.level&&(part[0].channel?v.record_type==='招生管道明細'&&v.channel===r.channel:v.record_type==='系所明細'))
 if(scope.some(v=>!items.some(i=>i.id===v.record_id)))continue
 items.push({id:r.record_id,old:r.applicants??null,count:part.reduce((a,g)=>a+g.count,0)})
 }
 if(!details||sum(report.rows,5)!==report.tot[2]||new Set(items.map(i=>i.id)).size!==items.length)issues.push('尚無完整且唯一的可寫入對照。')
 if(last&&last.items.some(i=>!items.some(j=>j.id===i.id)))issues.push('前次結算包含本次缺少的明細，請先核對。')
 const changed=items.some(i=>i.old!==i.count)||last?.stamp!==stamp
 if(last&&last.stamp>stamp)issues.push('本機進度日期早於結算來源，請先更新 EIP。')
 return {entry:{y,c,stamp,items,revision},details,groups:[...groups.values()],last,changed,issues,empty:!records.length}
}
function closingPanel(){
 const panel=$('annual-close'),box=$('close-body')
 panel.hidden=!web()||!db||ctx().page!=='data-detail'
 if(panel.hidden)return
 const eligible=statisticalReports(db.reports)
 const years=uniq(eligible.map(r=>r.y).filter(y=>y>=116)).sort((a,b)=>b-a)
 if(!years.includes(closeYear))closeYear=years[0]
 const reports=eligible.filter(r=>r.y===closeYear)
 const report=reports.find(r=>r.c===closeChannel)||reports.find(r=>r.c===grad)||reports[0]
 if(!report){box.textContent='尚無 116 學年度以後的資料。';return}
 closeChannel=report.c
 const p=planClose(report),{entry,last}=p
 const log=annualRecords.history().filter(e=>e.y===closeYear)
 const options=(list,value)=>list.map(x=>'<option '+(x===value?'selected':'')+'>'+esc(x)+'</option>').join('')
 const status=last?(p.changed?'已結算 · 有更新待覆核':'已結算'):report.tot[2]?'暫定':'待產號'
 const ready=valid()&&!p.issues.length&&(!last||p.changed)
 box.innerHTML='<p>116 學年度可對應的報名人數自動帶入最新產號數，尚未結算前會隨匯入更新。無對應的管道請手填。每年 7 月請重新擷取 EIP，確認退費及資格審查後再逐管道結算。</p>'+
 '<div class="ep-controls"><label>學年度<select id="close-year">'+options(years,closeYear)+'</select></label><label>招生管道<select id="close-channel">'+options(reports.map(r=>r.c),closeChannel)+'</select></label><strong>'+status+'</strong></div>'+
 '<p>來源日期 '+esc(entry.stamp)+'　報名 '+report.tot[0]+'　已繳費 '+report.tot[1]+'　已產出准考證號 '+report.tot[2]+'　｜　預計更新 '+p.details+' 筆明細、'+(entry.items.length-p.details)+' 筆完整小計</p>'+
 '<div class="ep-scroll"><table><thead><tr>'+['學制','管道','系所','上次產號','本次產號','產號增減','原報名','寫入差額'].map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+
 p.groups.map(g=>'<tr>'+[g.level,g.channel||'系所明細',g.dept,g.previous??'—',g.count,g.previous==null?'—':signed(g.count-g.previous),g.problem||(g.added?'新增列':g.old??'—'),g.old==null?'—':signed(g.count-g.old)].map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+
 '<p>'+esc(uniq(p.issues).join(' '))+'</p>'+
 (p.empty?'<button id="close-roll">前往年度結轉</button> ':'')+
 (!valid()?'<button id="close-login">登入管理員以結算</button>':ready?'<label><input id="close-check" type="checkbox"> 已重新取得最終資料，確認考試、退費及審查完畢，並核對新增列及零值</label> <button id="close-save" disabled>'+(last?'修訂結算':'確認結算')+'</button>':'')+
 '<p id="close-msg" role="status"></p><h4>本學年度結算紀錄（'+log.length+'）</h4>'+
 log.slice().reverse().map(e=>'<details><summary>'+esc(e.c)+' · '+esc(new Date(e.at).toLocaleString('zh-TW'))+' · 來源 '+esc(e.stamp)+'</summary>'+e.items.map(i=>'<p>'+esc([i.level,i.channel,i.department].join(' '))+'　'+esc(i.old??'—')+' → '+i.count+'</p>').join('')+'</details>').join('')
 $('close-msg').textContent=closeMessage
 $('close-year').onchange=e=>{closeYear=+e.target.value;closeMessage='';closingPanel()}
 $('close-channel').onchange=e=>{closeChannel=e.target.value;closeMessage='';closingPanel()}
 if($('close-login'))$('close-login').onclick=goManage
 if($('close-roll'))$('close-roll').onclick=()=>{location.hash='data-detail';$('rollFrom').value=closeYear-1;$('rollFrom').closest('details').open=true;requestAnimationFrame(()=>$('rollStart').focus())}
 if(!ready)return
 $('close-check').onchange=e=>{$('close-save').disabled=!e.target.checked}
 $('close-save').onclick=()=>{
 try{
 if(!$('close-check').checked||!valid()||!confirm(closeYear+' 學年度 '+closeChannel+'，確認以 '+report.tot[2]+' 人次'+(last?'修訂原結算':'結算')+'？只更新上列對應報名數及完整小計。'))return
 if(!valid()||cached!==(localStorage.getItem(cacheName)||localStorage.getItem(sharedKey))||JSON.stringify(planClose(report).entry)!==JSON.stringify(entry))throw Error('資料或權限已變更，請重新整理。')
 annualRecords.commit(entry)
 closeMessage=closeYear+' '+closeChannel+' 已結算，請匯出全部 Excel 備份。'
 closingPanel()
 }catch(e){$('close-msg').textContent=e.message}
 }
}

function owner(){
 closingPanel()
 const panel=$('ep-owner-panel'),root=$('ep-storage')
 panel.hidden=!web()||ctx().page!=='data-detail'
 root.replaceChildren()
 if(panel.hidden)return
 root.innerHTML='<p>資料只儲存在這個瀏覽器設定檔。共用此設定檔的人都能查看與匯出，登出不會清除報表。請在可信任的電腦使用。</p>'+
 (db?'<p>已儲存 '+db.reports.length+' 組招生項目，'+events.length+' 次更新。 <a href="#applications">報名與繳費</a> · <a href="#arrival">正備取報到</a> · <a href="#transfers">轉學考</a></p>':'<p>尚未儲存招生進度。</p>')+
 '<p role="status" id="ep-msg"></p>'
 const msg=$('ep-msg');msg.textContent=feedback
 if(shared()&&!valid()){
 const clear=document.createElement('button')
 clear.textContent='清除本機招生進度副本'
 clear.onclick=()=>{if(confirm('清除此瀏覽器的招生進度與轉學考副本？')){localStorage.removeItem(sharedKey);loadDevice();draw()}}
 root.append(clear)
 }

 if(!valid()){
 const form=document.createElement('form');form.className='ep ep-auth'
 form.innerHTML='<h3>管理員登入</h3><p>僅供更新資料。請使用招生網站個人登入碼，勿輸入校務系統密碼。</p><label>帳號<input required autocomplete="username" name="username"></label><label>個人登入碼<input type="password" name="code" required autocomplete="current-password"></label><button>登入管理</button><p role="alert"></p>'
 root.append(form)
 form.onsubmit=async e=>{
 e.preventDefault()
 const username=form.elements.username.value.trim(),code=form.elements.code.value.trim()
 form.elements.code.value='';form.querySelector('button').disabled=true
 const token=++version
 try{
 const response=await fetch('/api/progress',{method:'POST',redirect:'error',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({username,code})})
 if(!response.ok)throw Error(response.status===401?'帳號或登入碼不符。':'登入服務暫時無法使用。')
 const auth=await response.json()
 if(auth.role!=='admin'||!auth.proof)throw Error('權限不足。')
 const old=!db&&localStorage.getItem(legacy)
 let rounds=[]
 if(old){
 const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(code),'HKDF',false,['deriveKey'])
 const key=await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:new TextEncoder().encode(username),info:new TextEncoder().encode('tnua-browser-rounds')},material,{name:'AES-GCM',length:256},false,['decrypt'])
 const bytes=Uint8Array.from(atob(old),c=>c.charCodeAt(0))
 rounds=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12))))
 }
 if(token!==version||!form.isConnected)return
 webUser=username;role='admin';proof=auth.proof;legacyHistory=rounds;expires=Date.now()+900000
 timer=setTimeout(lock,900000);feedback='管理員已登入，15 分鐘後結束管理權限。';draw()
 }catch(error){form.querySelector('[role=alert]').textContent=error.message}
 finally{form.querySelector('button').disabled=false}
 }
 return
 }
 logoutButton(root)
 const box=document.createElement('div')
 box.innerHTML='<p>單表讀取可使用 1.6.0 或舊版 EIP-Bridge。請先在後台開啟對應統計表。</p>'+
 (!db?'<button data-read="baseline">載入本機歷年資料</button> <label>或選取本機 progress.json <input id="ep-import-base" type="file" accept=".json"></label>':'')+
 ' <button data-read="applications">讀取目前報名管道</button> <button data-read="arrival">讀取目前報到一覽表</button><p id="ep-review" role="status"></p><button id="ep-save" disabled>確認儲存在本機</button>'
 root.append(box)
 const review=$('ep-review'),save=$('ep-save')
 let pending=null
 const sync=document.createElement('section')
 sync.className='ep-sync'
 const channels=uniq((db||base)?.reports.filter(r=>r.y>=116&&r.c!=='test').map(r=>r.c)||[])
 const years=uniq([116,...((db||base)?.reports||[]).filter(r=>r.y>=116).map(r=>r.y)]).sort((a,b)=>b-a)
 sync.innerHTML='<h3>本機招生資料更新中心</h3><p>請使用 1.8.2 以上的更新中心。核對時間採臺灣時間，僅在資料異動並儲存後自動備份完整 Excel。</p><div><button id="center-open">開啟本機更新中心</button><button id="center-import">匯入每日報名已核對批次</button><button id="center-backup">下載每日報名匯入前備份</button></div><p id="center-note" role="status"></p><h3>EIP 批次核對</h3><p>使用本機中心 1.8.2 的 EIP 頁面完成查詢後，選擇相同學年度再預覽。預覽會列出整個批次，確認儲存前不變更網站資料。</p><button id="eip-import" data-sync="verified">預覽 EIP 已核對批次</button><h3>招生資料同步中心</h3><p id="sync-link" role="status">正在確認外掛連線…</p>'+
 '<p>在同一個 Edge 登入 <a target="_blank" rel="noopener noreferrer" href="https://eip3.tnua.edu.tw/">學校 EIP</a>，開啟報名管理系統及招生試務（管理員）。請先將報名後台切到指定年度，更新時請勿操作後台。</p>'+
 '<label>學年度 <select id="sync-year">'+years.map(y=>'<option>'+y+'</option>').join('')+'</select></label> '+
 '<label>招生管道 <select id="sync-channel"><option value="">全部招生管道</option>'+channels.map(c=>'<option>'+esc(c)+'</option>').join('')+'</select></label>'+
 '<div><button data-sync="all">一鍵更新全部資料</button><button data-sync="applications">僅更新報名、繳費及准考證</button><button data-sync="arrival">僅更新正備取報到</button><button id="sync-check">檢查連線</button></div>'+
 '<p>先核對差異，再確認儲存。未開放或核對失敗的項目會保留原資料。本操作不會結算。</p><div id="sync-results"></div>'
 box.prepend(sync)
 for(const kind of ['每日報名','EIP']){
 const item=document.createElement('p');item.id='check-'+kind
 item.textContent=localStorage.getItem(receiptKey(kind))||''
 $(kind==='EIP'?'eip-import':'center-note').after(item)
 }
 window.admissionBackup.mount(sync)
 const cancel=document.createElement('button')
 cancel.textContent='取消更新';cancel.disabled=true;save.after(cancel)
 const results=$('sync-results'),link=$('sync-link'),yearInput=$('sync-year'),channelInput=$('sync-channel')
 let integrated=false
 const probe=async()=>{
 try{
 const status=await requestLocal('status',null,true)
 integrated=true
 link.textContent='本機外掛 '+status.version+'　報名後台 '+(status.applications?'已連線':'請登入並保留一個分頁')+'　報到後台 '+(status.arrival?'已連線':'請登入')
 return status
 }catch(e){integrated=false;link.textContent=e.message;return null}
 }
 $('sync-check').onclick=probe
 for(const action of ['open','import','backup'])$('center-'+action).onclick=()=>window.dailyReports.center(action,$('center-note'))
 probe()
 const inputs=[...box.querySelectorAll('select,input,[data-read],[data-sync],#sync-check')]
 function resetSync(){
 pending=null;save.disabled=true;cancel.disabled=true
 inputs.forEach(el=>el.disabled=false)
 results.replaceChildren();review.textContent=''
 }
 cancel.onclick=()=>{++version;resetSync();review.textContent='已取消，未寫入本機。'}
 yearInput.onchange=channelInput.onchange=resetSync
 async function synchronize(mode){
 const token=++version
 resetSync()
 const y=+yearInput.value,channel=channelInput.value
 const active=()=>token===version&&valid()&&save.isConnected
 inputs.forEach(el=>el.disabled=true);cancel.disabled=false
 try{
 if(shared()&&base?.rounds)throw Error('請先匯入含版本紀錄的完整 Excel。')
 const fromCenter=mode==='verified'
 review.textContent=fromCenter?'正在讀取本機 EIP 批次…':'正在確認兩個後台的連線…'
 const batch=fromCenter?await requestLocal('eipResult',null,true):null
 if(!active())return
 if(fromCenter&&(batch?.y!==y||!Array.isArray(batch.batches)||!batch.batches.length||!Array.isArray(batch.skips)))throw Error('請確認本機中心有完成批次，並選擇相同學年度 '+(batch?.y||''))
 const status=fromCenter?{applications:true,arrival:true}:await probe()
 if(!status)throw Error('請在 Edge 重新載入「北藝大招生資料本機更新」1.6.0，並重新整理網站。')
 const original=cached
 const source=base||(await requestLocal('baseline',null,true)).baseline
 const history=db?[...events]:[...legacyHistory],before=history.length
 const test=structuredClone(source)
 history.forEach(e=>applyAdmissionBatch(test,e))
 const names=channel?[channel]:uniq(test.reports.filter(r=>(r.y===y||r.y===116)&&r.c!=='test').map(r=>r.c))
 const jobs=fromCenter?[...batch.batches,...batch.skips].map(b=>({kind:b.kind,c:b.c,y:b.y,result:b.skip?{skip:b.skip}:{batch:b}})):(mode==='all'?['applications','arrival']:[mode]).flatMap(kind=>names.map(c=>({kind,c,y})))
 if(fromCenter&&(jobs.some(j=>(j.y!==y&&!j.result.skip)||!['applications','arrival'].includes(j.kind)||typeof j.c!=='string')||new Set(jobs.map(j=>j.kind+'|'+j.c)).size!==jobs.length))throw Error('批次含重複或不符的招生項目')
 if(!jobs.length)throw Error('無可核對的管道，請確認歷年資料。')
 const table=document.createElement('table')
 table.innerHTML='<thead><tr><th>招生管道</th><th>項目</th><th>更新前 → 更新後（增減）</th><th>結果</th></tr></thead>'
 const tbody=table.createTBody()
 results.append(table)
 let failed=0,same=0,skipped=0,arrivalOptions
 for(const [i,job] of jobs.entries()){
 if(!active())return
 const {kind,c}=job,reg=kind==='arrival'
 const tr=tbody.insertRow()
 const cell=t=>{const td=tr.insertCell();td.textContent=t;return td}
 cell(c);cell(reg?'報到':'報名')
 const diff=cell('—'),out=cell('查詢中')
 review.textContent=(i+1)+' / '+jobs.length+'　'+c+' · '+(reg?'正備取報到':'報名、繳費及准考證')
 if(!status[kind]){out.textContent='後台未連線';failed++;continue}
 if(reg&&arrivalOptions&&!arrivalOptions.includes(c)){out.textContent='未開放';skipped++;continue}
 try{
 const result=fromCenter?job.result:await requestLocal(kind,job,true)
 if(!active())return
 if(reg&&result.options?.length)arrivalOptions=result.options
 if(result.skip){out.textContent=result.skip;skipped++;continue}
 const b=result.batch
 if(!b||b.kind!==kind||b.c!==c||b.y!==y)throw Error('年度或管道不符')
 const old=reg?(test.rounds?.[y+'|'+c]??(y===116&&c===grad?test.arrival:null)):test.reports.find(r=>r.y===y&&r.c===c)?.rows
 alignReportNames(b,old)
 const labels=reg?['錄取','總報到','缺額','正取報到','備取名單']:['報名','繳費','已產出准考證號']
 const lines=labels.map((label,j)=>{
 const v=old?.length?sum(old,j+(reg?2:3)):null,n=b.tot[j]
 return label+' '+(v??'—')+' → '+n+(v==null?'':'（'+signed(n-v)+'）')
 })
 if(old?.length&&JSON.stringify(old)===JSON.stringify(b.rows)){
 const verify=structuredClone(test)
 try{applyAdmissionBatch(verify,b)}catch(e){if(!e.message.includes('資料相同'))throw e}
 out.textContent='無變動';same++
 }else{
 applyAdmissionBatch(test,b);history.push(b);out.textContent=b.rows.length+' 筆 · 待確認'
 }
 if(reg){
 const prev=new Map((old||[]).map(r=>[JSON.stringify(r.slice(0,2)),r[7]]))
 for(const row of b.rows){
 const was=prev.get(JSON.stringify(row.slice(0,2)))||'—',now=row[7]||'—'
 if(was!==now)lines.push(row[0]+' '+row[1]+' '+was+' → '+now)
 }
 }
 diff.textContent=lines.join('\n')
 if(fromCenter){
 const details=document.createElement('details'),head=document.createElement('summary')
 head.textContent='核對 '+b.rows.length+' 筆系組（前 → 後） · '+labels.join(' / ')+(reg?' / 遞補順位':'')
 details.append(head)
 const size=reg?2:3,code=r=>JSON.stringify(r.slice(0,size))
 const prev=new Map((old||[]).map(r=>[code(r),r]))
 for(const row of b.rows){
 const line=document.createElement('div'),was=prev.get(code(row))
 const value=r=>r.slice(size).map(n=>n===''?'—':n).join(' / ')
 line.textContent=row.slice(0,size).join(' ')+'　'+(was?value(was):'新增')+' → '+value(row)
 if(was&&row.slice(size,reg?7:6).some((n,i)=>n<was[i+size]))line.prepend('⚠ 人數減少　')
 details.append(line)
 }
 diff.append(details)
 }
 }catch(e){out.textContent=e.message;out.className='sync-error';failed++}
 }
 if(!active())return
 const count=history.length-before
 if(fromCenter&&failed){review.textContent='批次有 '+failed+' 項異常，已停止整批儲存，請先核對。';return}
 if(original!==cached)throw Error('本機資料已更新，請重新查詢。')
 if(!failed&&count+same)window.recordAdmissionCheck('EIP',y,batch)
 review.textContent=(fromCenter?'EIP 批次 '+batch.at+'　':'')+'待儲存 '+count+' 項，無變動 '+same+' 項，略過 '+skipped+' 項，失敗 '+failed+' 項。'+(count?'僅儲存核對成功的項目。':'未更動本機資料。')
 if(count)pending={source,history,token,original}
 save.disabled=!count
 }catch(e){if(active())review.textContent=e.message}
 finally{if(active()){inputs.forEach(el=>el.disabled=false);cancel.disabled=!pending}}
 }
 for(const b of sync.querySelectorAll('[data-sync]'))b.onclick=()=>synchronize(b.dataset.sync)
 const preview=async(action,file)=>{
 const token=++version
 resetSync();review.textContent='正在讀取本機資料…'
 try{
 if(shared()&&base?.rounds)throw Error('舊版分享檔缺少原始版本，請先備份並改用含版本紀錄的完整 Excel。')
 let source=base,history=db?[...events]:[...legacyHistory]
 if(!source){
 if(file){
 const bytes=await file.arrayBuffer()
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('')
 if(digest!=='e517780e9f5caf31ba806f29871a40d20ae40575f040dfdb4d905fcedfed1adf')throw Error('請選取原始 EIP-work/progress.json。')
 source=JSON.parse(new TextDecoder().decode(bytes))
 }else source=(await requestLocal('baseline',null,integrated)).baseline
 }
 if(!valid()||version!==token||!save.isConnected)return
 let info='歷年 '+source.reports.length+' 組，'+source.reports.flatMap(r=>r.rows).length+' 筆系組，報到 '+source.arrival.length+' 筆。'
 if(action!=='baseline'){
 const {batch}=await requestLocal(action,null,integrated)
 if(!valid()||version!==token||!save.isConnected)return
 const test=structuredClone(source)
 for(const entry of history)applyAdmissionBatch(test,entry)
 if(action==='applications'){
 const previous=test.reports.find(r=>r.y===batch.y&&r.c===batch.c)
 if(previous)info+=' 產號 '+previous.tot[2]+' → '+batch.tot[2]+'（'+signed(batch.tot[2]-previous.tot[2])+'）'
 }
 alignReportNames(batch,action==='applications'?test.reports.find(r=>r.y===batch.y&&r.c===batch.c)?.rows:test.rounds?.[batch.y+'|'+batch.c])
 try{applyAdmissionBatch(test,batch);history.push(batch)}
 catch(e){if(!e.message.includes('資料相同'))throw e;info+='與現有數字相同，不新增版本。'}
 info+=' '+batch.y+' '+batch.c+' · '+batch.date+' · '+batch.rows.length+' 筆　'+(action==='applications'?'報名／繳費／已產出准考證號':'錄取／總報到／缺額／正取報到／備取名單')+' '+batch.tot.join('／')
 }
 if(db&&history.length===events.length){pending=null;review.textContent=info;save.disabled=true;return}
 pending={source,history,token,original:cached};review.textContent=info;save.disabled=false;cancel.disabled=false
 }catch(e){if(token===version)review.textContent=e.message}
 }
 for(const b of box.querySelectorAll('[data-read]'))b.onclick=()=>preview(b.dataset.read)
 const input=$('ep-import-base')
 if(input)input.onchange=()=>{if(input.files.length)preview('baseline',input.files[0])}
 save.onclick=async()=>{
 const item=pending
 if(!item||item.token!==version||!valid())return
 save.disabled=true
 try{
 if(item.original!==cached)throw Error('資料已變更，請重新查詢。')
 await syncBackup(readProgressText(item.original)||JSON.stringify({...item.source,history:legacyHistory}))
 if(item!==pending||item.token!==version||!save.isConnected||item.original!==cached)return
 storeDevice(item.source,item.history);feedback='已儲存在這個瀏覽器。';loadDevice();draw()
 await window.admissionBackup.run('EIP 更新')
 }catch(e){review.textContent=e.message;save.disabled=false}
 }
 if(db&&!shared()){
 const clear=document.createElement('button');clear.textContent='清除此瀏覽器的招生進度'
 clear.onclick=()=>{
 if(valid()&&confirm('將清除本瀏覽器的招生進度及歷次更新。若有需要請先匯出備份。原有自行填報資料與外部檔案會保留。')){
 indexedDB.deleteDatabase('tnua-admissions-local-backup');localStorage.removeItem(cacheName);localStorage.removeItem(legacy);loadDevice();lock()
 }}
 root.append(clear)
 }
}
window.addEventListener('storage',e=>{if(web()&&(e.key===cacheName||e.key===sharedKey||e.key===null)){loadDevice();draw()}})
window.addEventListener('pagehide',()=>{if(webUser)lock()})
document.addEventListener('visibilitychange',()=>{if(webUser&&!valid())lock()})


function initialize(x){
 events=local?JSON.parse(localStorage.getItem('tnua-progress-20261223')||'[]'):x.history||[]
 base={reports:x.reports,arrival:x.arrival,date:x.date,...(x.rounds?{rounds:x.rounds,timestamps:x.timestamps}:{})}
 rebuild(events.length)
}
function rebuild(n){
 db=snapshot(base,n)
 revision=n
 if(n===events.length)syncIssued()
 draw()
}
let db,role,err='',sort=-1,dir=-1,version=0
const state=Object.fromEntries(pages.map(k=>[k,JSON.parse(sessionStorage.getItem('progress-'+k)||'null')||{year:116,channel:grad,detail:'組別'}]))
const note=(y,c,t)=>c==='test'?'測試項目':!t[0]?'全零待查':t[2]>t[1]||t[1]>t[0]||y===112&&c==='大學申請入學'?'數值待查':y===116&&!t[2]?'准考證號產出進度待查':''
function load(){
 if(web()){role=valid()?'admin':'reader';loadDevice();return}
 const key=local?'file':ctx().user
 if(role===key)return
 role=key;db=null;base=null;events=[];revision=0;err=''
 const token=++version
 if(local){
 const script=document.createElement('script');script.src='../EIP-work/private.js'
 script.onload=()=>{initialize(window.localAdmissions)};script.onerror=()=>{err='找不到本機進度資料，請確認 EIP-work 資料夾。';draw()};document.head.append(script)
 }else if(['editor','admin'].includes(role)){
 fetch('/api/progress',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('登入已逾時或尚未匯入，請重新登入確認。');return r.json()}).then(x=>{if(version===token){initialize(x)}}).catch(e=>{if(token===version){err=e.message;draw()}})
 }
}
function aggregate(rows,n,indices){
 const m=new Map()
 for(const r of rows){
 const k=JSON.stringify(r.slice(0,n))
 if(!m.has(k))m.set(k,r.slice())
 else {const v=m.get(k);for(const i of indices)v[i]+=r[i]}
 }
 return [...m.values()]
}
// Analytics are read-only projections of the selected local revision.
function pendingChannels(reports,y){
 return new Set(reports.filter(r=>r.y===y&&r.tot[1]>0&&r.tot[2]===0).map(r=>r.c))
}
const insightUI={years:5,rank:0,heat:0}
const processSteps=['依快照判讀','尚未開放','報名中','繳費中','資格審查','產號作業中','考試完成']
function stageKey(r){return 'tnua-progress-label-v1:'+r.y+'|'+r.c}
function processStage(r){
 try{return processSteps[Number(localStorage.getItem(stageKey(r)))]||processSteps[0]}catch{return processSteps[0]}
}
const thresholdLabels=['最少報名人數','衰退 %','大幅衰退 %','繳費率下限 %','繳費率下降百分點','成長 %','產號率下限 %']
const thresholdKey='tnua-insight-limits-v1'
let limits=[10,10,20,85,5,20,90]
try{
 const saved=JSON.parse(localStorage.getItem(thresholdKey))
 if(Array.isArray(saved)&&saved.length===7&&saved.every(v=>Number.isFinite(v)&&v>0&&v<=100))limits=saved
}catch{}
const rate=(a,b)=>b>0&&a!=null?100*a/b:null
const delta=(a,b)=>a==null||b==null?null:a-b
const num=(v,end='',signed=false)=>v==null?'—':typeof v==='string'?esc(v):(signed&&v>0?'+':'')+v.toLocaleString('zh-TW',{maximumFractionDigits:2})+end
function seatKey(y,c,row){
 const [id,d,g]=row
 const dance=y===116&&d.startsWith('舞蹈學系')&&annualRecords.dance116(c,id)
 if(dance)return [dance.label,dance.quota]
 const name=d.replace(/\([甲乙]\)$/,'').replace('舞蹈學系七年一貫制(四年級)','舞蹈學系七年一貫制(學士班)')
 const channel=c===grad?'甄試入學':c===exam?'一般考試':c.startsWith('新住民')?'新住民':c==='大學申請入學'?(/青年|領航/.test(g)||y===116&&id==='821'?'申請入學青年生涯領航計畫':'申請入學'):c==='單獨招生'&&/原住民/.test(g)?'單獨招生原住民':c
 const part=channel==='單獨招生'&&['電影創作學系','美術學系'].includes(name)?String(g).match(/[甲乙]類/)?.[0]||'':''
 return [JSON.stringify([name,channel,part]),null,name,channel,part]
}
function analysisLevel(s){
 return ['管道','系所','組別'].includes(s.detail)?s.detail:'組別'
}
function analysisDepartment(y,c,d,id){
 const dance=y===116&&d.startsWith('舞蹈學系')&&annualRecords.dance116(c,id)
 return dance?'舞蹈學系（'+dance.label+'）':d
}
function insightSeries(reports,y,s,tests,detail=analysisLevel(s)){
 const quotas=new Map()
 for(const q of annualRecords.quotaRows()){
  const key=JSON.stringify([+q.year,q.department,q.channel,q.channel==='單獨招生'?q.group||'':''])
  if(q.quota>0)quotas.set(key,(quotas.get(key)||0)+Number(q.quota))
 }
 const byYear=new Map(),closed=new Set(annualRecords.history().map(e=>e.y+'|'+e.c))
 for(const r of reports){
  if(r.y>y||r.c==='test'||s.channel&&s.channel!==r.c)continue
  const base=new Map()
  const step=processStage(r)
  for(const row of r.rows){
   const [id,d,g,a,b,z]=row
   const [key,fixed,name,ch,part]=seatKey(r.y,r.c,row)
   const seat=base.get(key)||{quota:fixed??quotas.get(JSON.stringify([r.y,name,ch,part])),count:0}
   base.set(key,seat);seat.count++
   if(!tests.every(fn=>fn([r.c,d,g,id,a,b,z])))continue
   if(!byYear.has(r.y))byYear.set(r.y,new Map())
   const dept=detail==='系所'?analysisDepartment(r.y,r.c,d,id):d
   const identity=detail==='管道'?[r.c]:detail==='系所'?[r.c,dept]:detail==='組別'?[r.c,d,id,(g||'').normalize('NFKC').replace(/\s/g,'')]:[r.c,d,key]
   const pool=byYear.get(r.y),k=JSON.stringify(identity)
   const entry=pool.get(k)||{k,step,c:r.c,d:dept,seats:new Map(),rows:[],a:0,b:0,z:0,wait:r.tot[1]>0&&r.tot[2]===0,closed:closed.has(r.y+'|'+r.c)}
   entry.seats.set(seat,(entry.seats.get(seat)||0)+1)
   entry.rows.push(row);entry.a+=a;entry.b+=b;entry.z+=z;pool.set(k,entry)
  }
 }
 for(const [yr,pool] of byYear)for(const t of pool.values()){
  // A shared quota counts once, only when the entire seat pool is represented.
  const seats=[...t.seats]
  t.q=seats.every(([seat,n])=>n===seat.count&&seat.quota>0)?seats.reduce((v,[seat])=>v+Number(seat.quota),0):null
  t.pay=rate(t.b,t.a)
  t.issue=t.wait?null:rate(t.z,t.b)
  t.effective=t.wait?null:rate(t.z,t.a)
  t.ratios=[t.a,t.b,t.wait?null:t.z].map(v=>v!=null&&t.q?v/t.q:null)
  const last=byYear.get(yr-1)?.get(t.k)
  t.last=last
  t.changes=[delta(t.a,last?.a),delta(t.b,last?.b),rate(delta(t.a,last?.a),last?.a),rate(delta(t.b,last?.b),last?.b),t.wait||last?.wait?null:rate(delta(t.z,last?.z),last?.z),delta(t.pay,last?.pay)]
  const [code,,major]=t.rows[0]
  t.label=detail==='管道'?t.c:[!s.channel?t.c:'',t.d,detail==='組別'?[(major||'未分組'),code].filter(Boolean).join(' '):''].filter(Boolean).join(' · ')
  t.stage=t.closed?'已結算':t.wait?'待產號':!t.a?'尚無報名':!t.b?'待繳費':!t.z?'待核對':t.z<t.b?'已有產號 · 差額待核':'已產號'
  if(!t.closed&&t.step!==processSteps[0])t.stage=t.step+(t.wait?' · 待產號':'')
  t.incomplete=!t.closed&&processSteps.slice(1,6).includes(t.step)
 }
 return byYear
}
function insightAlerts(t){
 const [min,fall,severe,low,drop,rise,issue]=limits
 const flags=[],diff=t.changes[2]
 if(t.incomplete||t.wait||!t.b||!t.a)return flags
 if(t.a>=min&&t.pay<low)flags.push('繳費率偏低')
 if(t.last?.a>=min&&t.a>=min){
  if(diff<=-severe)flags.push('報名大幅衰退')
  else if(diff<=-fall)flags.push('報名下降')
  if(diff>=rise)flags.push('報名成長')
  if(t.changes[5]!=null&&t.changes[5]<=-drop)flags.push('繳費率下降')
 }
 if((t.closed||t.step===processSteps[6])&&t.q&&t.z<t.q)flags.push('產號人數低於名額')
 if((t.closed||t.step===processSteps[6])&&t.b>=min&&t.issue<issue)flags.push('產號率偏低')
 return flags
}
function insightTotal(pool){
 if(!pool?.size)return null
 const rows=[...pool.values()]
 const total=k=>rows.reduce((n,t)=>n+t[k],0)
 return {a:total('a'),b:total('b'),z:total('z'),wait:rows.some(t=>t.wait),pay:rate(total('b'),total('a'))}
}
const countKeys=['a','b','z'],inks=['#285d89','#08796f','#bc791b']
const rankingNames=['報名增減人數','繳費增減人數','報名增減率','繳費增減率','產號增減率','繳費率增減（百分點）']
function insightTrend(history,y){
 const points=history.filter(([yr])=>yr>y-insightUI.years)
 if(!points.length)return '無歷年資料'
 const max=Math.max(1,...points.flatMap(([,v])=>[v.a,v.b,v.z]))
 const x=yr=>55+680*(yr-points[0][0])/Math.max(1,y-points[0][0]),h=v=>195-165*v/max
 let svg='<svg viewBox="0 0 770 229" role="img" aria-label="報名、繳費、產號歷年折線圖">'
 for(let i=0;i<=4;i++){
  const val=Math.round(max*i/4)
  svg+='<path stroke="#dce5e6" d="M50 '+h(val)+'H745"/><text x="44" text-anchor="end" y="'+(h(val)+4)+'">'+num(val)+'</text>'
 }
 for(const [yr] of points)svg+='<text x="'+x(yr)+'" text-anchor="middle" y="217">'+yr+'</text>'
 const prior=history.filter(([yr])=>yr>=y-5&&yr<y)
 const avg=prior.length===5?prior.reduce((a,[,v])=>a+v.a,0)/5:null
 if(avg!=null&&avg<=max)svg+='<path stroke="#865d79" stroke-dasharray="6 4" d="M50 '+h(avg)+'H745"/>'
 countKeys.forEach((k,i)=>{
  let prev
  for(const [yr,v] of points){
   if(k==='z'&&v.wait){prev=null;continue}
   const a=x(yr),b=h(v[k])
   if(prev&&prev.yr===yr-1)svg+='<path stroke="'+inks[i]+'" fill="none" stroke-width="2.5" d="M'+prev.a+' '+prev.b+'L'+a+' '+b+'"/>'
   svg+='<circle cx="'+a+'" cy="'+b+'" r="4" fill="'+inks[i]+'"><title>'+yr+' 年 '+compareNames[i]+' '+v[k]+'</title></circle>'
   prev={yr,a,b}
  }
 })
 return svg+'</svg><p>'+compareNames.map((v,i)=>'<b style="color:'+inks[i]+'">● '+v+'</b>').join('　')+'　前五年平均報名 '+num(avg)+'　與平均差 '+num(delta(history.find(([yr])=>yr===y)?.[1].a,avg),'',true)+'</p>'
}
function renderInsights(box,reports,y,s,tests,stamp,scope,comparisons,waiting){
 const detail=analysisLevel(s)
 const series=insightSeries(reports,y,s,tests)
 const history=[...series].sort(([a],[b])=>a-b).map(([yr,pool])=>[yr,insightTotal(pool)])
 const current=insightTotal(series.get(y)),prior=insightTotal(series.get(y-1))
 if(!current)return
 const rows=[...series.get(y).values()]
 const stage=t=>t.stage
 const host=document.createElement('section')
 host.className='ia'
 host.setAttribute('aria-label','招生進度分析')
 box.before(host)
 const opts=(labels,index)=>labels.map((v,i)=>'<option value="'+i+'" '+(i===index?'selected':'')+'>'+v+'</option>').join('')
 const meter=(v,max,color)=>'<span class="ia-track"><i style="background:'+color+';width:'+Math.max(0,100*v/Math.max(1,max))+'%"></i></span>'
 const drill=t=>'<button type="button" class="ia-drill" data-unit="'+rows.indexOf(t)+'">'+esc(t.label)+'</button>'
 const grid=(heads,body)=>'<div class="ia-grid" tabindex="0"><table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+body.map(line=>'<tr>'+line.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
 const ratio=v=>num(v,' 倍')
 const panel=(title,content)=>'<details open><summary>'+title+'</summary>'+content+'</details>'
 const categories=uniq(rows.map(t=>t.c))
 const single=s.channel&&reports.find(r=>r.y===y&&r.c===s.channel)
 const manual=single&&!rows.some(t=>t.closed)?'<label>作業階段 <select id="ia-step">'+opts(processSteps,processSteps.indexOf(rows[0].step))+'</select>　僅標記於本機，不執行結算</label>':''
 const stages=categories.map(c=>{
  const source=rows.filter(t=>t.c===c)
  return '<span>'+esc(c)+'　<b>'+uniq(source.map(stage)).join('／')+'</b></span>'
 }).join('')
 const summary=countKeys.map((k,i)=>{
  const v=current[k],old=prior?.[k],pending=k==='z'&&(current.wait||prior?.wait)
  return '<div class="ia-line"><span>'+compareNames[i]+'</span><b>'+num(v)+'</b>'+meter(v,current.a,inks[i])+'<small>'+(pending?'待產號':num(rate(v,current.a),'%'))+'</small></div>'
 }).join('')
 const bars=countKeys.map((k,i)=>{
  const v=current[k],old=prior?.[k],max=Math.max(v,old||0),wait=k==='z'&&(current.wait||prior?.wait)
  return '<div class="ia-pair"><b>'+compareNames[i]+'</b><strong>'+(wait?'待產號':num(delta(v,old),'',true)+' ／ '+num(rate(delta(v,old),old),'%',true))+'</strong></div>'+[[y-1,old,'#b7c8d0'],[y,v,inks[i]]].map(([yr,n,color])=>'<div class="ia-bar">'+yr+meter(n||0,max,color)+num(n)+'</div>').join('')
 }).join('')
 function paint(){
  const flags=rows.flatMap(t=>insightAlerts(t).map(f=>[t,f]))
  const metric=insightUI.rank,sorted=rows.filter(t=>t.changes[metric]!=null).sort((a,b)=>b.changes[metric]-a.changes[metric])
  const maximum=Math.max(1,...sorted.map(t=>Math.abs(t.changes[metric])))
  const rank=sorted.map(t=>{
   const val=t.changes[metric]
   return '<div class="ia-rank">'+drill(t)+'<span><i style="width:'+Math.abs(val)*50/maximum+'%;'+(val<0?'right:50%;background:#b95346':'left:50%;background:#167b72')+'"></i></span><b>'+num(val,metric===5?' 點':metric>=2?'%':'',true)+'</b></div>'
  }).join('')
  const dots=rows.filter(t=>t.changes[2]!=null&&t.pay!=null)
  const range=Math.max(1,...dots.map(t=>Math.abs(t.changes[2])))
  const scatter='<div class="ia-map" style="--split:'+(100-limits[3])+'%"><small>下降 · 高繳費率</small><small>成長 · 高繳費率</small><small>下降 · 低繳費率</small><small>成長 · 低繳費率</small>'+dots.map(t=>{
   const size=9+21*Math.sqrt(t.a/current.a),color=t.changes[2]>=0?t.pay>=limits[3]?'#08796f':'#b98025':t.pay>=limits[3]?'#386899':'#b95346'
   const label=esc(t.label+'　報名 '+t.a+'　增減 '+num(t.changes[2],'%')+'　繳費率 '+num(t.pay,'%'))
   return '<button type="button" data-unit="'+rows.indexOf(t)+'" title="'+label+'" aria-label="'+label+'" style="background:'+color+';width:'+size+'px;height:'+size+'px;left:'+(50+46*t.changes[2]/range)+'%;top:'+(100-t.pay)+'%"></button>'
  }).join('')+'</div>'
  const years=history.map(v=>v[0]).filter(yr=>yr>y-insightUI.years)
  const heatNames=['報名人數','繳費率','產號率','報名競爭倍率','報名增減率']
  const hm=insightUI.heat
  const values=rows.map(t=>years.map(yr=>{
   const u=series.get(yr)?.get(t.k)
   return u?[u.a,u.pay,u.issue,u.ratios[0],u.changes[2]][hm]:null
  }))
  const peak=Math.max(1,...values.flat().map(v=>Math.abs(v||0)))
  const heat=grid([detail,...years],rows.map((t,i)=>[drill(t),...values[i].map(v=>'<span class="ia-tile" style="background:rgba('+(v<0?'185,83,70':'12,134,119')+','+(v==null?0:.05+.4*Math.abs(v)/peak)+')">'+num(v,['','%','%',' 倍','%'][hm])+'</span>')]))
  const maxCount=Math.max(1,...rows.map(t=>Math.max(t.a,t.b,t.z)))
  const breakdown=grid([detail,...compareNames],rows.map(t=>[drill(t),...countKeys.map((k,i)=>num(t[k])+(i===2&&t.wait?' 待產號':'')+meter(t[k],maxCount,inks[i]))]))
  host.innerHTML='<header><h3>招生進度分析　'+y+' 學年度 · '+detail+'彙整</h3><button type="button" id="ia-export">下載完整招生分析報表 · 10 張</button></header><div class="ia-stage">'+stages+'</div>'+manual+'<p>依所選快照判讀，尚未結算的數字僅供進度參考。報名、繳費、審查與考試是否截止，須以校方公告為準。</p>'+
   '<section class="ia-breakdown"><h4>'+detail+'比較 · '+rows.length+' 項</h4>'+breakdown+'</section>'+
   '<div class="ia-duo"><article><h4>招生轉換漏斗</h4>'+summary+'<p>未繳費 '+num(current.a-current.b)+' 人（'+num(rate(current.a-current.b,current.a),'%')+'）<br>繳費後尚未產號 '+(current.wait?'待產號，暫不計流失':num(current.b-current.z)+' 人')+'　有效報名率 '+(current.wait?'—':num(rate(current.z,current.a),'%'))+'</p></article><article><h4>與前一學年度比較</h4>'+bars+'<p>繳費率變化 '+num(delta(current.pay,prior?.pay),' 個百分點',true)+'</p></article></div>'+
   panel('歷年趨勢','<label>趨勢與熱力圖期間 <select id="ia-years">'+[3,5,10,1000].map(n=>'<option value="'+n+'" '+(insightUI.years===n?'selected':'')+'>'+(n===1000?'全部年度':'近 '+n+' 年')+'</option>').join('')+'</select></label><div class="ia-trend">'+insightTrend(history,y)+'</div><p>缺少資料的年份不連線。含待產號的年度不繪製產號點。</p>')+
   panel('招生預警與重點觀察 · '+flags.length+' 項','<p>待產號、尚無繳費及小樣本暫不列入一般預警。名額不足與產號率僅在標記考試完成或結算後檢查。快照日期可能不同。</p><details><summary>調整本機提醒門檻</summary><form id="ia-settings">'+thresholdLabels.map((label,i)=>'<label>'+label+' <input type="number" required min="1" max="100" value="'+limits[i]+'"></label>').join('')+'<button>套用門檻</button></form></details>'+(flags.length?grid([detail,'觀察項目','報名增減','繳費率'],flags.map(([t,f])=>[drill(t),f,num(t.changes[2],'%',true),num(t.pay,'%')])):'<p>目前沒有符合門檻的項目。</p>'))+
   panel('名額與競爭倍率','<p>每個名額對應的報考人次。名額未明或僅選取共用名額中的部分組別時，不推算倍率。</p>'+grid([detail,'名額','報名','繳費','已產號','報名倍率','繳費倍率','產號倍率','狀態'],rows.map(t=>[drill(t),num(t.q),t.a,t.b,t.z,...t.ratios.map(ratio),stage(t)])))+
   panel(detail+'增減排行','<select aria-label="排行指標" id="ia-rank">'+opts(rankingNames,metric)+'</select><div class="ia-list">'+(rank||'沒有可比較的項目')+'</div>')+
   panel('招生健康度四象限','<p>橫軸為報名增減率，中央為 0%。縱軸為繳費率，分界為 '+limits[3]+'%。圓點大小代表報名人數，點選可查看組別。</p>'+(dots.length?scatter:'沒有可比較的項目'))+
   panel('歷年熱力圖','<select id="ia-heat" aria-label="熱力圖指標">'+opts(heatNames,hm)+'</select><p>以本年度所選層級為準，顏色越深代表數值絕對值越大，紅色表示負值。</p>'+heat)
  for(const k of ['rank','heat','years'])host.querySelector('#ia-'+k).onchange=e=>{
   insightUI[k]=+e.target.value;paint();host.querySelector('#ia-'+k).focus({preventScroll:true})
  }
  if(manual)host.querySelector('#ia-step').onchange=e=>{
   try{localStorage.setItem(stageKey(single),e.target.value)}catch{alert('無法儲存本機階段');return}
   draw()
  }
  host.querySelector('form').onsubmit=e=>{
   e.preventDefault()
   const next=Array.from(e.target.querySelectorAll('input'),v=>+v.value)
   if(next[2]<next[1]){alert('大幅衰退門檻須大於或等於衰退門檻');return}
   limits=next
   try{localStorage.setItem(thresholdKey,JSON.stringify(limits))}catch{}
   paint()
  }
  host.querySelector('#ia-export').onclick=()=>downloadAnalysis({y,scope,stamp,comparisons,rows,history,current,prior,flags,sorted,metric,reports,tests,s})
 }
 const dialog=document.createElement('dialog')
 dialog.className='ia-modal'
 box.before(dialog)
 host.onclick=e=>{
  const target=e.target.closest('[data-unit]')
  if(!target)return
  const t=rows[+target.dataset.unit]
  dialog.innerHTML='<form method="dialog"><button>關閉</button></form><h3>'+esc(t.label)+'</h3><p>'+esc(t.c)+' · '+stage(t)+'</p>'+grid(['代碼','系所','組別','報名','繳費','產號'],t.rows.map(r=>r.map(v=>esc(v??'—'))))
  dialog.showModal()
 }
 paint()
}
function analysisSheet(name,scope,heads,body){
 const cols='ABCDEFGHIJKLMNOPQRSTUVWXYZ'
 const widths=heads.map((h,j)=>Math.min(46,Math.max(16,h.length*2+6,...body.map(row=>typeof row[j]==='string'?row[j].length*2+4:0))))
 const cell=(v,i,j,style)=>'<c r="'+cols[j]+i+'" s="'+style+'"'+(Number.isFinite(v)?'><v>'+v+'</v>':' t="inlineStr"><is><t>'+esc(v??'—')+'</t></is>')+'</c>'
 const line=(r,i,h,style)=>'<row r="'+i+'" ht="'+h+'" customHeight="1">'+r.map((v,j)=>cell(v,i,j,style??((i%2?10:5)+(typeof v==='number'?2:1)))).join('')+'</row>'
 const last=cols[heads.length-1]
 const xml='<worksheet xmlns="'+compareNS+'"><sheetPr><tabColor rgb="FF165D59"/><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'+line([name],1,36,1)+line([scope],2,48,2)+line(heads,3,34,3)+body.map((r,i)=>line(r,i+4,46)).join('')+'</sheetData><autoFilter ref="A3:'+last+(3+body.length)+'"/><mergeCells count="2"><mergeCell ref="A1:'+last+'1"/><mergeCell ref="A2:'+last+'2"/></mergeCells><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>'
 return {name,xml}
}
function downloadAnalysis({y,scope,stamp,comparisons,rows,history,current,prior,flags,sorted,metric,reports,tests,s}){
 const title=y+' 學年度　'+scope+'　｜　'+stamp+'　｜　進度快照，非同日比較'
 const tab=(name,headers,body)=>analysisSheet(name,title,headers.replace('系所與類別',analysisLevel(s)+'彙整').split(' '),body)
 const overview=countKeys.map((k,i)=>{
  const wait=i===2&&(current.wait||prior?.wait)
  return [compareNames[i],prior?.[k],current[k],wait?'待產號':delta(current[k],prior?.[k]),wait?'待產號':num(rate(delta(current[k],prior?.[k]),prior?.[k]),'%'),'■'.repeat(Math.round(14*current[k]/Math.max(1,current.a)))]
 })
 overview.push(['繳費率',num(prior?.pay,'%'),num(current.pay,'%'),num(delta(current.pay,prior?.pay),' 個百分點'),'—',''],['預警及觀察項目','—',flags.length,'—','—','詳見第 9 表'])
 const raw=db.reports.filter(r=>r.y===y&&(!s.channel||r.c===s.channel)&&r.c!=='test'&&!isTransfer(r)).flatMap(r=>r.rows.filter(([id])=>rows.some(t=>t.c===r.c&&t.rows.some(row=>row[0]===id))).map(([id,d,g,...v])=>[r.c,d,g,id,...v]))
 const sheets=[
  tab('01 招生分析總覽','指標 '+(y-1)+'學年度 '+y+'學年度 增減 增減率 占本年報名',overview),
  ...comparisons().map((sheet,i)=>({...sheet,name:'0'+(i+2)+' '+sheet.name+'比較'})),
  tab('05 招生轉換分析','招生管道 系所與類別 報名 繳費 已產號 未繳費 繳費率 繳費後未產號 產號率 有效報名率 進度',rows.map(t=>[t.c,t.label,t.a,t.b,t.z,t.a-t.b,num(t.pay,'%'),t.wait?'待產號':t.b-t.z,t.wait?'待產號':num(t.issue,'%'),num(t.effective,'%'),t.stage])),
  tab('06 招生競爭倍率','管道 系所與類別 名額 報名倍率 繳費倍率 產號倍率 進度',rows.map(t=>[t.c,t.label,t.q,...t.ratios.map(v=>num(v,' 倍')),t.stage])),
  tab('07 '+analysisLevel(s)+'增減排行','名次 管道 系所與類別 '+rankingNames.join(' '),sorted.map((t,i)=>[i+1,t.c,t.label,...t.changes.map((v,j)=>j===4&&t.wait?'待產號':j<2?v:num(v,j===5?' 點':'%'))])),
  tab('08 歷年趨勢','學年度 報名 繳費 已產號 繳費率 產號率',history.map(([yr,t])=>[yr,t.a,t.b,t.z,num(t.pay,'%'),t.wait?'待產號':num(rate(t.z,t.b),'%')])),
  tab('09 異常預警','管道 系所與類別 觀察項目 報名增減 繳費率',flags.length?flags.map(([t,f])=>[t.c,t.label,f,num(t.changes[2],'%'),num(t.pay,'%')]):[['—','—','目前沒有符合門檻的項目','—','—']]),
  tab('10 系組原始資料','管道 系所 組別 代碼 報名 繳費 已產號',raw)
 ]
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([ctx().xlsx(sheets,compareStyles())],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
 a.download=y+'學年度_'+(s.channel||'全部管道')+'_完整招生分析.xlsx'
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
const compareNames=['報名人數','已繳費人數','已產出准考證號人數']
let compareIndex=0,compareOpen=true
const comparisonHint='依本機 EIP 快照統計，兩年進度可能不同。— 表示缺少對應資料或前一年為零而無法計算百分比。'
function comparisonData(reports,y,s,tests){
 const detail=analysisLevel(s)
 const groups=new Map()
 for(const year of [y,y-1]){
  for(const report of reports.filter(r=>r.y===year&&(!s.channel||s.channel===r.c))){
   for(const [code,dept,major,...counts] of report.rows){
    if(!tests.every(fn=>fn([report.c,dept,major,code,...counts])))continue
    const name=detail==='管道'?report.c:detail==='系所'?analysisDepartment(year,report.c,dept,code):dept
    const key=JSON.stringify([report.c,name])
    if(!groups.has(key))groups.set(key,{channel:report.c,dept:name,items:new Map()})
    const items=groups.get(key).items
    const id=detail!=='組別'?key:JSON.stringify([code,(major||'').normalize('NFKC').replace(/\s/g,'')])
    if(!items.has(id))items.set(id,detail==='組別'?{code,name:dept+' '+(major||'')}:{code:'',name})
    const item=items.get(id),side=year===y?'now':'prev'
    item[side]=counts.map((v,i)=>v+(item[side]?.[i]||0))
   }
  }
 }
 return Array.from(groups.values(),g=>({...g,items:Array.from(g.items.values())}))
}
function comparisonRows(groups,index,all,pending,detail){
 const rows=[],totals=[]
 const add=(code,name,prev,now,kind='',start=0)=>{
  const change=prev==null||now==null?null:now-prev
  const wait=index===2&&now!=null&&(kind==='total'?totals.some(r=>r.values[5]==='待產號'):pending.has(channel))
  const row={kind,start,values:[code,name,prev,now,wait?'待產號':change,wait?'待產號':prev&&change!=null?change/prev:null]}
  rows.push(row)
  return row
 }
 const count=(list,i)=>list.some(r=>r.values[i]!=null)?list.reduce((n,r)=>n+(r.values[i]??0),0):null
 let channel=all?null:groups[0]?.channel
 for(const group of groups){
  if(all&&channel!==group.channel){
   channel=group.channel
   add('',channel,null,null,'channel')
  }
  channel=group.channel
  const start=rows.length+5
  const list=group.items.map(item=>add(item.code,item.name,item.prev?.[index],item.now?.[index]))
  if(detail!=='組別'){totals.push(...list);continue}
  totals.push(add('小計',group.dept+' 小計',count(list,2),count(list,3),'sub',start))
 }
 if(totals.length)add('總計','全部'+detail,count(totals,2),count(totals,3),'total',5)
 return rows
}
function comparisonCell(v,i){
 if(typeof v==='string')return esc(v)
 if(v==null)return '—'
 if(i<2)return esc(v)
 const sign=i>=4&&v>0?'+':''
 return sign+(i===5?(v*100).toFixed(2)+'%':v.toLocaleString())
}
function renderComparison(root,reports,y,s,tests,stamp){
 const groups=comparisonData(reports,y,s,tests)
 const box=document.createElement('details')
 box.className='ep-compare'
 box.open=compareOpen
 box.ontoggle=()=>{compareOpen=box.open}
 const title=(s.channel||'全部招生管道')+' · '+(s.department||'全部系所')
 const detail=analysisLevel(s)
 const scope=[title,s.level,s.college,s.group,detail+'彙整'].filter(Boolean).join(' ／ ')
 const headers=['代碼',detail==='組別'?'主修名稱':detail,y-1+' 學年度',y+' 學年度','增減人數','增減百分比']
 const waiting=pendingChannels(reports,y)
 const data=compareNames.map((_,i)=>comparisonRows(groups,i,!s.channel&&detail!=='管道',waiting,detail))
 const pending=data[2].at(-1)?.values[5]==='待產號'
 const hint=i=>i===2&&pending?'含待產號管道，保留快照數值，暫不計算相關增減。 '+comparisonHint:comparisonHint
 box.innerHTML='<summary>前一學年度比較　'+(y-1)+' → '+y+'</summary><div class="yc-tools"><div>'+compareNames.map((name,i)=>'<button type="button" data-metric="'+i+'">'+name+'</button>').join('')+'</div><button type="button" id="yc-download" '+(!groups.length?'disabled':'')+'>下載比較 Excel（3 張工作表）</button></div><p>'+esc(scope)+'　·　'+esc(stamp)+'</p><div class="yc-result" aria-live="polite"></div><p>'+comparisonHint+'</p>'
 const result=box.querySelector('.yc-result')
 function show(){
  box.lastElementChild.textContent=hint(compareIndex)
  box.querySelectorAll('[data-metric]').forEach(btn=>btn.setAttribute('aria-pressed',String(+btn.dataset.metric===compareIndex)))
  const rows=data[compareIndex]
  if(!rows.length){result.textContent='這兩個學年度沒有符合條件的系組。';return}
  const line=({kind,values})=>kind==='channel'?'<tr class="channel"><th colspan="6">'+esc(values[1])+'</th></tr>':'<tr class="'+kind+'">'+values.map((v,i)=>'<td class="'+(i>=4&&typeof v==='number'&&v?(v>0?'up':'down'):'')+'">'+comparisonCell(v,i)+'</td>').join('')+'</tr>'
  result.innerHTML='<div class="yc-scroll" tabindex="0" role="region" aria-label="年度比較明細"><table aria-label="'+compareNames[compareIndex]+'年度比較"><thead><tr>'+headers.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.slice(0,-1).map(line).join('')+'</tbody><tfoot>'+line(rows.at(-1))+'</tfoot></table></div>'
 }
 box.querySelectorAll('[data-metric]').forEach(btn=>btn.onclick=()=>{compareIndex=+btn.dataset.metric;show()})
 const comparisons=()=>data.map((rows,i)=>({name:compareNames[i],xml:compareSheet(rows,headers,y,scope,stamp,compareNames[i],hint(i))}))
 box.querySelector('#yc-download').onclick=()=>{
  const sheets=comparisons()
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([ctx().xlsx(sheets,compareStyles())],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
  a.download=y+'學年度_'+(s.channel||'全部管道')+'_報名繳費及產號比較.xlsx'
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 show()
 root.querySelector('.ep-kpi')?.after(box)
 if(!box.parentNode)root.querySelector('.ep-controls').after(box)
 renderInsights(box,reports,y,s,tests,stamp,scope,comparisons,waiting)
}
const compareNS='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
function compareStyles(){
 const fonts=[['233D48',11],['FFFFFF',17,1],['F2D89E',10,1],['FFFFFF',11,1],['0E554F',11,1],['224452',11,1]]
 const colors=['132F40','1B5959','FFFFFF','F3F7F7','DCEDE9','F6EBD4']
 const formats=['#,##0','[Color10]"+"#,##0;[Color9]"-"#,##0;0','[Color10]"+"0.00%;[Color9]"-"0.00%;0.00%']
 const xf=(font,fill,align,fmt=0)=>'<xf xfId="0" fontId="'+font+'" fillId="'+fill+'" borderId="0" numFmtId="'+fmt+'" applyAlignment="1" applyFill="1" applyFont="1" applyNumberFormat="1"><alignment vertical="center" horizontal="'+align+'" wrapText="1" indent="1"/></xf>'
 const styles=[xf(0,0,'left'),xf(1,2,'left'),xf(2,2,'left'),xf(3,3,'center'),xf(5,7,'left')]
 for(const [font,fill] of [[0,4],[0,5],[4,6],[3,2]]){
  styles.push(xf(font,fill,'center'),xf(font,fill,'left'),xf(font,fill,'right',164),xf(font,fill,'right',font===3?167:165),xf(font,fill,'right',font===3?168:166))
 }
 formats.push('"+"#,##0;"-"#,##0;0','"+"0.00%;"-"0.00%;0.00%')
 return '<styleSheet xmlns="'+compareNS+'"><numFmts count="5">'+formats.map((f,i)=>'<numFmt numFmtId="'+(164+i)+'" formatCode="'+esc(f)+'"/>').join('')+'</numFmts><fonts count="6">'+fonts.map(([color,size,b])=>'<font>'+(b?'<b/>':'')+'<sz val="'+size+'"/><color rgb="FF'+color+'"/><name val="Microsoft JhengHei"/></font>').join('')+'</fonts><fills count="8"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'+colors.map(c=>'<fill><patternFill patternType="solid"><fgColor rgb="FF'+c+'"/><bgColor indexed="64"/></patternFill></fill>').join('')+'</fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="'+styles.length+'">'+styles.join('')+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'
}
function compareSheet(rows,headers,y,scope,stamp,metric,hint){
 const merges=[]
 const cell=(ref,style,v,formula)=>'<c r="'+ref+'" s="'+style+'"'+(typeof v==='number'?'>'+(formula?'<f>'+esc(formula)+'</f>':'')+'<v>'+v+'</v>':' t="inlineStr"><is><t>'+esc(v??'—')+'</t></is>')+'</c>'
 const row=(n,h,body)=>'<row r="'+n+'" ht="'+h+'" customHeight="1">'+body+'</row>'
 const band=(n,h,style,v)=>{
  merges.push('A'+n+':F'+n)
  return row(n,h,cell('A'+n,style,v))
 }
 const cols='ABCDEF'
 let body=band(1,38,1,y+' 學年度　'+metric+'比較　／　國立臺北藝術大學')+band(2,36,2,scope+'　｜　'+stamp)+band(3,40,4,hint)+row(4,30,headers.map((v,i)=>cell(cols[i]+4,3,v)).join(''))
 rows.forEach(({kind,values,start},i)=>{
  const n=i+5
  if(kind==='channel'){body+=band(n,26,4,values[1]);return}
  const base=kind==='sub'?15:kind==='total'?20:i%2?10:5
  const height=values[1].length>48?64:values[1].length>24?44:28
  body+=row(n,height,values.map((v,j)=>{
   const col=cols[j]
   let formula=''
   if(start&&(j===2||j===3))formula='SUBTOTAL(9,'+col+start+':'+col+(n-1)+')'
   if(j===4)formula='D'+n+'-C'+n
   if(j===5)formula='IF(C'+n+'=0,"—",E'+n+'/C'+n+')'
   return cell(col+n,base+[0,1,2,2,3,4][j],v,formula)
  }).join(''))
 })
 return '<worksheet xmlns="'+compareNS+'"><sheetPr><tabColor rgb="FF1B5959"/><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="4" topLeftCell="A5" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+[13,58,18,18,16,19].map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'+body+'</sheetData><mergeCells count="'+merges.length+'">'+merges.map(ref=>'<mergeCell ref="'+ref+'"/>').join('')+'</mergeCells><pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="0"/></worksheet>'
}
// REC250 snapshots are numbered by channel in import order, including same-day revisions.
function arrivalRounds(y,c){
 const key=y+'|'+c
 const first=base.rounds?.[key]??(y===116&&c===grad?base.arrival:null)
 const list=first?.length?[{date:base.timestamps?.['arrival'+key]||base.date,rows:first,version:0}]:[]
 events.slice(0,revision).forEach((e,i)=>{
  if(e.kind==='arrival'&&e.y===y&&e.c===c)list.push({...e,version:i+1})
 })
 return list.map((e,i)=>({...e,label:'第 '+(i+1)+' 次 · '+e.date}))
}
const arKey='tnua-arrival-thresholds-v1'
let arLimits=[70,80,2]
try{
 const v=JSON.parse(localStorage.getItem(arKey))
 if(Array.isArray(v)&&v.length===3&&v.every(n=>Number.isFinite(n)&&n>0&&n<=100))arLimits=v
}catch{}
function vacancies(q,offers,reported,channel){
 const admission=q==null?null:Math.max(0,q-offers)
 const gap=Math.max(0,offers-reported)
 const unfilled=q==null?null:Math.max(0,q-reported)
 const target=channel===grad?'研究所一般考試':channel==='特殊選才'?'單獨招生':''
 return {admission,gap,unfilled,target,route:!target?'—':unfilled==null?'名額待核對':unfilled?target+'（待確認）':'—'}
}
function arTotal(rows){
 const [offers,reported,gap,direct,reserve]=[4,5,6,7,8].map(i=>sum(rows,i))
 return {offers,reported,gap,direct,reserve,added:reported-direct,rate:rate(direct,offers),fill:rate(reported,offers)}
}
function arrivalStatus(part){
 return part.length===1?part[0][9]:part.map(r=>(r[2]||'未分組')+'：'+(r[9]||'—')).join(' ／ ')
}
function arModel(raw,all,sources,y,s,college,rounds,active,status){
 const grouped=s.detail==='組別',level=grouped?'組別':'系所'
 const key=r=>JSON.stringify([r[1],r[2]])
 const label=r=>grouped?r[1]+' · '+(r[2]||'未分組'):r[1]
 const selected=new Set(raw.map(key))
 const split=rows=>rows.map(([d,g,...v])=>[s.channel,d,g,'',...v])
 const clean=d=>d.replace(/\([甲乙]\)$/,'')
 const normalize=g=>String(g||'').normalize('NFKC').replace(/\s/g,'')
 // REC250 can combine several R009 majors in one reporting group.
 const pools=[...(insightSeries(sources,y,s,[],'名額池').get(y)?.values()||[])]
 const owners=new Map()
 for(const pool of pools){
  const candidates=all.filter(r=>clean(r[1])===clean(pool.d))
  for(const row of pool.rows){
   const major=normalize(row[2])
   let matches=candidates.filter(r=>normalize(r[2])===major)
   if(!matches.length&&major){
    const track=major.match(/^([甲乙丙丁戊己庚辛壬癸]組)/)?.[1]
    if(track)matches=candidates.filter(r=>normalize(r[2]).includes(track))
   }
   if(matches.length===1)owners.set(row,key(matches[0]))
  }
 }
 function linked(part){
  const keys=new Set(part.map(key)),departments=new Set(part.map(r=>clean(r[1])))
  const full=new Set([...departments].filter(d=>all.every(r=>clean(r[1])!==d||keys.has(key(r)))))
  const covered=new Set(),matched=[],rows=[]
  for(const pool of pools){
   const d=clean(pool.d)
   if(!departments.has(d))continue
   if(!full.has(d)&&pool.rows.some(r=>!owners.has(r)))return {}
   const subset=pool.rows.filter(r=>full.has(d)||keys.has(owners.get(r)))
   if(!subset.length)continue
   if(full.has(d))part.filter(r=>clean(r[1])===d).forEach(r=>covered.add(key(r)))
   else subset.forEach(r=>covered.add(owners.get(r)))
   rows.push(...subset)
   matched.push({pool,whole:subset.length===pool.rows.length})
  }
  if(!rows.length||covered.size!==keys.size)return {}
  // A shared quota is counted only once and only for complete pools.
  const q=matched.every(v=>v.whole&&v.pool.q!=null)?matched.reduce((n,v)=>n+v.pool.q,0):null
  return {q,a:sum(rows,3),b:sum(rows,4),z:sum(rows,5),pending:matched.some(v=>v.pool.wait)}
 }
 function unit(part,name){
  const total=arTotal(part),apps=linked(part),{q,z,pending}=apps
  return {...total,...apps,...vacancies(q,total.offers,total.reported,s.channel),part,name,college:college(part[0][1]),dept:part[0][1],group:grouped?part[0][2]||'未分組':'',
   ratio:q&&!pending&&z!=null?z/q:null,reach:rate(total.reported,q),diff:q==null?null:q-total.offers}
 }
 const id=r=>grouped?key(r):r[1]
 const units=uniq(raw.map(id)).map(k=>{
  const part=raw.filter(r=>id(r)===k)
  return {...unit(part,label(part[0])),id:k}
 })
 const colleges=uniq(units.map(t=>t.college)).map(c=>unit(units.filter(t=>t.college===c).flatMap(t=>t.part),c))
 const sharedTotals=grouped?uniq(units.filter(u=>u.q==null).map(u=>u.dept))
  .map(d=>unit(raw.filter(r=>r[1]===d),d+'（系所小計）')).filter(u=>u.q!=null):[]
 const total=unit(raw,'合計')
 const ranks=units.slice().sort((a,b)=>(b.rate??-1)-(a.rate??-1))
 const series=rounds.map(e=>{
  const part=split(e.rows).filter(r=>selected.has(key(r)))
  const lookup=new Map(part.map(r=>[key(r),r]))
  const details=units.map(u=>{
   const rows=u.part.map(r=>lookup.get(key(r)))
   return {name:u.name,dept:u.dept,group:u.group,...(rows.every(Boolean)?{...arTotal(rows),order:arrivalStatus(rows)}:{order:'快照資料不全'})}
  })
  return {...e,details,...(details.every(v=>v.reported!=null)?arTotal(part):{})}
 })
 const timeline=series.flatMap((e,i)=>[e,...e.details].map((v,j)=>{
  const prev=series[i-1]
  return [e.label,v.dept||'合計',v.group||'',v.offers,v.direct,v.added,v.reported,v.gap,delta(v.reported,j?prev?.details[j-1]?.reported:prev?.reported),v.order||'']
 }))
 const warnings=[]
 const depth=units.map(t=>{
  if(t.diff)warnings.push([t.name,'名額差異待確認','原名額 '+t.q+'，錄取 '+t.offers+'。請核對流用或不足額錄取'])
  if(t.offers>=arLimits[2]&&t.rate<arLimits[0])warnings.push([t.name,'正取報到率偏低',pct(t.direct,t.offers)])
  const items=t.part.map(r=>{
   const match=/^備取(\d+)$/.exec(r[9])
   const position=match?Number(match[1]):r[9]==='正取'?0:null
   const remaining=position!=null&&position<=r[8]?r[8]-position:null
   const use=remaining==null?null:rate(position,r[8])
   const warn=(reason,text)=>warnings.push([t.name,reason,(!grouped&&r[2]?r[2]+' · ':'')+text])
   if(r[6])warn(remaining===0||!r[8]?'備取名單已用盡或未列備取':remaining!=null&&remaining<r[6]?'備取可能不足':'尚有缺額','缺 '+r[6]+' 名')
   if(use!=null&&use>=arLimits[1])warn('備取順位使用率偏高',r[9]+' ／ 名單 '+r[8]+' 人')
   if(position!=null&&(position>r[8]||position<r[5]-r[7]))warn('順位待核對','請確認原表順位與備取名單')
   return {position,remaining,use}
  })
  const perList=k=>items.length===1?items[0][k]:items.map((v,i)=>(t.part[i][2]||'未分組')+'：'+num(v[k],k==='use'?'%':'')).join(' ／ ')
  return {position:Math.max(...items.map(v=>v.position??-1)),values:[t.name,arrivalStatus(t.part)||'—',t.reserve,t.added,items.length===1?num(perList('use'),'%'):perList('use'),perList('remaining'),status([,,,,t.offers,t.reported,t.gap,t.direct])]}
 }).sort((a,b)=>b.position-a.position).map(v=>v.values)
 return {total,units,colleges,ranks,depth,warnings,series,raw,active,level,timeline,sharedTotals}
}
function arrivalWorkbook(m,scope){
 const {total:t,units,colleges,ranks,depth,warnings,level,timeline}=m
 const tab=(name,headers,body)=>analysisSheet(name,scope,headers.split(' '),body)
 const summary=v=>[v.name,v.q,v.offers,v.admission,v.direct,v.added,v.reported,v.gap,v.unfilled,pct(v.direct,v.offers),pct(v.reported,v.offers),pct(v.reported,v.q)]
 const heads='名稱 原名額 錄取 錄取缺額 正取報到 備取報到 總報到 報到缺額 總缺額 正取報到率 報到完成率 名額達成率'
 const sheets=[
  tab('01 報到分析總覽','指標 數值 說明',[
   ['原招生名額',t.q,'部分組別無獨立名額時留空'],['錄取人數',t.offers,'報到表錄取名額'],['正取報到',t.direct,pct(t.direct,t.offers)],['備取遞補報到',t.added,'總報到減正取報到'],['總報到',t.reported,'不等同註冊人數'],['錄取缺額',t.admission,'原名額減錄取，最低為零'],['報到缺額',t.gap,'錄取減總報到，最低為零'],['總缺額',t.unfilled,'原名額減總報到，最低為零'],['流用方向',t.route,'快照供評估，未調整名額'],...m.sharedTotals.map(v=>[v.name,v.unfilled,'總缺額已含於合計。錄取缺額 '+v.admission+'，報到缺額 '+v.gap]),['報到完成率',pct(t.reported,t.offers),'總報到 ÷ 錄取'],['原名額達成率',pct(t.reported,t.q),'總報到 ÷ 原名額'],['原名額與報到差額',delta(t.q,t.reported),'含名額差異，非全數報到流失'],['提醒項目',warnings.length,'詳見第 10 表']]),
  tab('02 正備取報到明細','系所 組別 原名額 錄取 錄取缺額 總報到 報到缺額 總缺額 正取報到 備取名單 原表狀態 備取報到',units.map(v=>[v.dept,v.group,v.q,v.offers,v.admission,v.reported,v.gap,v.unfilled,v.direct,v.reserve,arrivalStatus(v.part),v.added])),
  tab('03 學院統計',heads,colleges.map(summary)),
  tab('04 '+level+'統計',heads,units.map(summary)),
  tab('05 正取報到率排行','名次 '+level+' 錄取 正取報到 正取報到率',ranks.map((v,i)=>[v.rate==null?'—':i+1,v.name,v.offers,v.direct,pct(v.direct,v.offers)])),
  tab('06 備取遞補分析',level+' 原表順位 備取名單 備取報到 順位使用率 名單餘額估計 狀態',depth),
  tab('07 各輪報到變化','快照 系所 組別 錄取 正取報到 備取報到 總報到 報到缺額 報到淨增減 原表狀態',timeline),
  tab('08 招生轉換分析',level+' 報名 繳費 產號 競爭倍率 錄取 正取報到 備取報到 總報到 正取報到率',units.map(v=>[v.name,v.a,v.b,v.z,num(v.ratio,' 倍'),v.offers,v.direct,v.added,v.reported,pct(v.direct,v.offers)])),
  tab('09 名額差異',level+' 原名額 錄取 原名額減錄取 錄取缺額 總報到 報到缺額 原名額減報到 總缺額 名額達成率 流用方向',[...units,t].map(v=>[v.name,v.q,v.offers,v.diff,v.admission,v.reported,v.gap,delta(v.q,v.reported),v.unfilled,pct(v.reported,v.q),v.route])),
  tab('10 異常預警',level+' 提醒 觀察值',warnings.length?warnings:[['—','無符合目前門檻的項目','—']])
 ]
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([ctx().xlsx(sheets,compareStyles())],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
 a.download=scope.split(' ／ ').slice(0,3).join('_')+'_'+level+'_正備取報到分析.xlsx'
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function roundPlot(series){
 const max=Math.max(1,...series.map(t=>t.offers||0))
 const x=i=>series.length===1?350:50+605*i/(series.length-1),y=v=>166-143*v/max
 const colors=['#156e65','#b2721c','#274d81','#bc493d']
 const labels=['正取報到','備取報到','總報到','報到缺額']
 let svg='<svg viewBox="0 0 700 198" role="img" aria-label="各次快照報到變化">'
 for(const n of [0,0.5,1]){
  const value=Math.round(n*max)
  svg+='<path stroke="#dce6e6" d="M38 '+y(value)+'H680"/><text x="30" y="'+(y(value)+4)+'" text-anchor="end">'+value+'</text>'
 }
 for(const [j,key] of ['direct','added','reported','gap'].entries()){
  series.forEach((t,i)=>{
   if(t[key]==null)return
   if(i&&series[i-1][key]!=null)svg+='<path stroke="'+colors[j]+'" stroke-width="2" d="M'+x(i-1)+' '+y(series[i-1][key])+'L'+x(i)+' '+y(t[key])+'"/>'
   svg+='<circle cx="'+x(i)+'" cy="'+y(t[key])+'" r="4" fill="'+colors[j]+'"><title>'+esc(t.label)+' '+labels[j]+t[key]+'</title></circle>'
  })
 }
 series.forEach((t,i)=>{if(i%Math.ceil(series.length/15)===0)svg+='<text x="'+x(i)+'" text-anchor="middle" y="188">第 '+(i+1)+' 次</text>'})
 return '<div class="ia-trend">'+svg+'</svg></div>'+labels.map((v,i)=>'<b style="color:'+colors[i]+'">● '+v+'</b>').join('　')
}
function showArrival(root,m,scope){
 const {total:t,units,colleges,ranks,depth,warnings,series,level}=m
 const host=document.createElement('section')
 host.className='ia ar'
 root.querySelector('.ep-kpi').after(host)
 const section=(title,content)=>'<details open><summary>'+title+'</summary>'+content+'</details>'
 const grid=(heads,body)=>'<div class="ia-grid" tabindex="0"><table><thead><tr>'+heads.split(' ').map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+body.map(line=>'<tr>'+line.map(v=>'<td>'+esc(v??'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
 const bar=(n,max,color)=>'<span class="ia-track"><i style="width:'+(100*n/Math.max(1,max))+'%;background:'+color+'"></i></span>'
 const composition=items=>items.map(v=>'<div class="ar-row"><span>'+esc(v.name)+'</span><span class="ar-stack">'+[v.direct,v.added,v.gap].map((n,i)=>'<i style="width:'+(100*n/Math.max(v.offers,1))+'%;background:'+['#156e65','#c08830','#bc493d'][i]+'"></i>').join('')+'</span><b>'+[v.direct,v.added,v.gap].join(' ／ ')+'</b></div>').join('')
 const steps=[['報名',t.a],['繳費',t.b],['已產出准考證號',t.z],['錄取',t.offers],['正取報到',t.direct]]
 const funnel=steps.map(([title,v],i)=>'<div class="ia-line"><span>'+title+'</span><b>'+num(v)+'</b>'+bar(v,Math.max(t.a,t.offers),i<3?'#285d89':'#08796f')+'<small>'+pct(v,t.a)+'</small></div>').join('')
 const trend=points=>roundPlot(points)+grid('快照 正取 備取 總報到 報到缺額 淨增減',points.map((r,i)=>[r.label,r.direct,r.added,r.reported,r.gap,num(delta(r.reported,points[i-1]?.reported),'',true)]))
 const dots=units.filter(u=>u.ratio!=null&&u.rate!=null)
 const mean=dots.length?dots.reduce((a,b)=>a+b.ratio,0)/dots.length:0
 const max=Math.max(1,...dots.map(u=>Math.abs(u.ratio-mean)))
 const scatter=dots.map(u=>{
  const size=9+22*Math.sqrt(u.q/Math.max(...dots.map(v=>v.q)))
  const label=esc(u.name+'　'+num(u.ratio,' 倍')+'　正取報到率 '+pct(u.direct,u.offers))
  return '<button type="button" title="'+label+'" aria-label="'+label+'" data-point="'+units.indexOf(u)+'" style="left:'+(50+45*(u.ratio-mean)/max)+'%;top:'+(100-u.rate)+'%;width:'+size+'px;height:'+size+'px;background:'+(u.rate>=arLimits[0]?'#13776b':'#c45b3b')+'"></button>'
 }).join('')
 const flags=warnings.length?grid('系所或組別 觀察項目 說明',warnings):'<p>目前沒有符合門檻的項目。</p>'
 const ranking=ranks.map(u=>'<div class="ar-row"><span>'+esc(u.name)+'</span>'+bar(u.rate,100,u.rate<arLimits[0]?'#b45845':'#17776a')+'<b>'+pct(u.direct,u.offers)+'</b></div>').join('')
 const flow=t.target?'流用方向為'+t.target+'，實際名額待確認。':''
 const breakdown=grid(level+' 原名額 報名 繳費 產號 錄取 錄取缺額 正取報到 備取報到 總報到 報到缺額 總缺額',units.map(v=>[v.name,v.q,v.a,v.b,v.z,v.offers,v.admission,v.direct,v.added,v.reported,v.gap,v.unfilled]))
 host.innerHTML='<header><h3>報到與遞補分析 · '+level+'彙整</h3><button type="button" id="ar-export">下載完整正備取分析 Excel（10 張）</button></header>'+
 '<p>'+esc(scope)+'</p><p>正取報到與備取報到合計為總報到。錄取缺額 '+num(t.admission)+' 名，報到缺額 '+num(t.gap)+' 名。'+flow+'</p>'+
 '<div class="ia-duo"><article><h4>報到組成</h4><p>正取 ／ 備取 ／ 報到缺額</p>'+composition([t,...colleges])+'</article><article><h4>招生轉換漏斗</h4>'+funnel+'<p>正取 '+t.direct+' ＋ 備取 '+t.added+' ＝ 總報到 '+t.reported+'。百分比以報名人數為基準。</p></article></div>'+
 '<section class="ia-breakdown"><h4>'+level+'報到組成 · '+units.length+' 項</h4><p>正取 ／ 備取 ／ 報到缺額。共用名額未完整選取或無法確實對應時以「—」表示。</p>'+composition(units)+breakdown+'</section>'+
 section('各輪報到變化','<label>趨勢範圍<select id="ar-trend-unit"><option value="">全部選取項目</option>'+units.map((u,i)=>'<option value="'+i+'">'+esc(u.name)+'</option>').join('')+'</select></label><div id="ar-plot">'+trend(series)+'</div>'+'<p>'+(series.length===1?'僅有一次快照，後續匯入後可比較。':'')+'依匯入順序編號，同一批系組逐次比較。淨變化無法區分新增報到與放棄人數。</p>'+grid('快照 系所 組別 錄取 正取報到 備取報到 總報到 報到缺額 淨增減 原表狀態',m.timeline.filter(r=>r[1]!=='合計')))+
 section('預警與待核對事項 · '+warnings.length+' 項',flags+'<form id="ar-settings">'+['正取報到率下限 %','備取順位使用率上限 %','正取率提醒最低錄取人數'].map((name,i)=>'<label>'+name+' <input required type="number" min="1" max="100" value="'+arLimits[i]+'"></label>').join('')+'<button>套用本機門檻</button></form>')+
 section(level+'正取報到率排行',ranking+'<p>正取報到人數 ÷ 錄取名額。無錄取名額者不計比率。</p>'+composition(units))+
 section('備取遞補深度排行','<p>原表順位和實際遞補報到人數分列。多組時依最深順位排序，各組順位與剩餘名單分開呈現。名單餘額以名單人數減最後順位估算，未扣除其他放棄或失去資格者。</p>'+grid(level+' 原表順位 備取名單 備取報到 順位使用率 名單餘額估計 狀態',depth))+
 section('招生報到健康度四象限',dots.length?'<p>橫軸為產號人數 ÷ 原名額，中央為'+level+'平均 '+num(mean,' 倍')+'。縱軸為正取報到率，分界 '+arLimits[0]+'%。圓點大小代表原名額。</p><div class="ia-map" style="--split:'+(100-arLimits[0])+'%"><small>低競爭 · 高報到</small><small>高競爭 · 高報到</small><small>低競爭 · 低報到</small><small>高競爭 · 低報到</small>'+scatter+'</div><p id="ar-point" aria-live="polite">點選圓點查看'+level+'。共用名額未完整選取的項目不計倍率。</p>'+grid(level+' 原名額 競爭倍率 正取報到率 名額達成率',dots.map(u=>[u.name,u.q,num(u.ratio,' 倍'),pct(u.direct,u.offers),pct(u.reported,u.q)])):'<p>尚無可核對完整名額、產號及錄取的項目。</p>')
 const gaps=units.slice().sort((a,b)=>(b.unfilled??b.gap)-(a.unfilled??a.gap))
 const missing=units.some(v=>v.q==null)
 const sharedNote=m.sharedTotals.length?'<h4>共用名額 · 系所小計</h4><p>以下已含在合計中，請勿再加總。</p>'+grid('系所 原名額 錄取 錄取缺額 總報到 報到缺額 總缺額',m.sharedTotals.map(v=>[v.name,v.q,v.offers,v.admission,v.reported,v.gap,v.unfilled])):''
 host.insertAdjacentHTML('beforeend',section('缺額分析',
  '<h4>錄取缺額 '+num(t.admission)+' 名　／　報到缺額 '+num(t.gap)+' 名　／　總缺額 '+num(t.unfilled)+' 名</h4>'+
  '<p>'+flow+'本表依所選報到快照試算，遞補期間仍會變動，未調整任何管道名額。</p>'+
  sharedNote+grid(level+' 原名額 錄取 錄取缺額 總報到 報到缺額 報到缺額率 總缺額 流用方向',[t,...gaps].map(u=>[u.name,u.q,u.offers,u.admission,u.reported,u.gap,pct(u.gap,u.offers),u.unfilled,u.route]))+
  '<p>錄取缺額＝原名額－錄取。報到缺額＝錄取－總報到。總缺額＝原名額－總報到。各欄最低為零，合計依所選範圍重新計算。'+(missing?'「—」表示沒有獨立名額或尚待核對，請切換系所查看共用名額。':'')+'</p>'))
 host.querySelectorAll('[data-point]').forEach(b=>b.onclick=()=>{host.querySelector('#ar-point').textContent=b.title})
 host.querySelector('#ar-trend-unit').onchange=e=>{
  const index=e.target.value
  const points=index===''?series:series.map(v=>({...v.details[+index],label:v.label}))
  host.querySelector('#ar-plot').innerHTML=trend(points)
 }
 host.querySelector('#ar-export').onclick=()=>arrivalWorkbook(m,scope)
 host.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  arLimits=Array.from(e.target.querySelectorAll('input'),el=>+el.value)
  try{localStorage.setItem(arKey,JSON.stringify(arLimits))}catch{}
  draw();$('ar-settings').querySelector('button').focus()
 }
}
// Only expose aggregate registration counts from the current reporting view.
window.dailyRegistrationTotals=()=>db?[...statisticalReports(db.reports),...db.reports.filter(isTransfer)]
 .map(({y,c,rows,tot})=>[y,c,tot[0],rows.map(r=>[r[1],r[3]])]):[]
function draw(){
 window.dailyReports?.refreshComparison?.()
 const {page,model,xlsx}=ctx(),summary=$('eipSummary')
 const year=(['checkup','warnings','strategy'].includes(page)&&$('stYear').value)||ctx().year
 $('close-reminder').hidden=true
 summary.hidden=true;summary.replaceChildren();owner()
 for(const id of pages){$(id).replaceChildren();$(id).onclick=$(id).onchange=null}
 if(!db){
 if(pages.includes(page)&&web()){
 $(page).innerHTML='<div class="ep"><h2>這個瀏覽器尚無招生進度資料</h2><p>請至「資料明細」匯入全部 Excel，即可同時查看報名、繳費、准考證、正備取報到與轉學考。</p><button id="ep-go">前往資料明細</button></div>'
 $('ep-go').onclick=()=>{location.hash='data-detail';$('editor').open=true;requestAnimationFrame(()=>$('importDetailXlsx').focus())};return
 }
 if(pages.includes(page))$(page).textContent=err||(['file','editor','admin'].includes(role)?'讀取中…':'請使用本機版，或登入中央模式的管理員、編輯者帳號查看內部統計。')
 return
 }
 if(page==='transfers'){drawTransfers();return}
 const reports=statisticalReports(db.reports)
 const reminder=$('close-reminder'),due=julyYear()
 if(reminder){
 reminder.hidden=!web()||!due||due<116||!['overview','data-detail','applications'].includes(page)
 reminder.textContent=due+' 學年度 7 月提醒｜重新擷取 EIP 並核對最終產號人數，前往年度結算'
 reminder.onclick=()=>{
 if(!reports.some(r=>r.y===due)){goManage();return}
 closeYear=due;location.hash='data-detail';requestAnimationFrame(()=>{closingPanel();$('annual-close').open=true;$('annual-close').scrollIntoView()})
 }
 }
 const date=events[revision-1]?.date||db.date
 const arrival=db.rounds['116|'+grad]
 const totalArrival=sum(arrival,3)+'／'+sum(arrival,2)
 if(!pages.includes(page)){
 if(['overview','report','checkup','warnings','trends','strategy'].includes(page)){
 const ys=reports.filter(r=>r.y===+year),issues=ys.filter(r=>note(r.y,r.c,r.tot))
 const unit=page==='checkup'?$('advDept').value:ctx().dept
 const matched=ys.flatMap(r=>r.rows.filter(row=>row[1]===unit))
 const narrowed=page==='checkup'||(unit&&unit!=='全部'&&!['warnings','strategy'].includes(page))
 const scope=narrowed?matched:ys.filter(r=>r.c!=='test').flatMap(r=>r.rows)
 const name=(['overview','report'].includes(page)?'EIP 參考（僅依年度及系所）':'')+(narrowed?esc(unit):'全校')
 const info=scope.length?name+'跨管道人次　報名 '+sum(scope,3)+'　已繳費 '+sum(scope,4)+'　已產出准考證號 '+sum(scope,5):name+'無同名明細'
 summary.hidden=false
 summary.innerHTML='<b>招生進度 · 第 '+revision+' 版</b>　'+year+' 年度 '+info+'　<a href="#applications">報名與繳費 ↗</a>　<a href="#arrival">116 甄試全校報到 '+totalArrival+' ↗</a>'
 if(page==='warnings'&&issues.length)summary.innerHTML+='<details><summary>全校資料查核 '+issues.length+' 項，未計入招生風險</summary>'+issues.map(r=>esc(r.c)+' · '+note(r.y,r.c,r.tot)).join('　')+'</details>'
 summary.querySelector('a').onclick=()=>{if(ys.length)state.applications={year:+year,department:narrowed&&scope.length?unit:'',detail:'管道'}}
 summary.querySelector('a:last-of-type').onclick=()=>{state.arrival={year:116,channel:grad,detail:'系所'}}

 }
 return
 }
 const root=$(page),s=state[page],reg=page==='arrival',y=+s.year
 const lookup=new Map(model.map(x=>[x.department,x.college]))
 if(reg)for(const r of annualRecords.rows(y))if(r.record_type==='系所明細'&&r.college)lookup.set(r.department,r.college)
 const college=d=>lookup.get(d)||lookup.get(d.replace(/\([甲乙]\)$/,''))||(/^(音樂與影像)/.test(d)?'跨域學程':/音樂|管絃/.test(d)?'音樂學院':/電影|新媒體|動畫|科技藝術/.test(d)?'電影與新媒體學院':/舞蹈/.test(d)?'舞蹈學院':/美術|藝術跨域/.test(d)?'美術學院':/戲劇|劇場|劇本/.test(d)?'戲劇學院':/文學/.test(d)?'人文學院':/博物館|文化|古蹟|藝術行政|藝術與人文|藝術創意|傳統藝術/.test(d)?'文化資源學院':'未對照')
 const level=(d,c)=>c.includes('七年')?'七年一貫制':d.includes('博士')?'博士班':d.includes('在職')?'碩士在職專班':/研究所|碩士/.test(d)?'碩士班':d.includes('學士後')?'學士後':'學士班'
 const select=(k,label,a,all=true)=>{
 const options=uniq(a)
 if(all&&!options.includes(s[k]))s[k]=''
 return '<label>'+label+'<select id="ep-'+k+'" data-k="'+k+'">'+(all?'<option value="">全部</option>':'')+options.map(v=>'<option '+(String(v)===String(s[k])?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>'
 }
 if(!reg&&s.channel===transferName)s.channel=''
 const chosen=reports.filter(r=>r.y===y)
 const omitted=!reg&&y===116?db.reports.filter(r=>r.y===y&&legacy116.has(r.c)).reduce((n,r)=>n+r.rows.filter(row=>legacy116.get(r.c).has(String(row[0]))).length,0):0
 let controls=select('year','學年度',uniq(reports.map(r=>r.y)).reverse(),false)
 if(reg){const available=uniq([grad,exam,'特殊選才','單獨招生',...Object.keys(db.rounds||{}).filter(k=>k.startsWith(y+'|')).map(k=>k.split('|')[1])]);if(!available.includes(s.channel))s.channel=grad;controls+=select('channel','報到招生別',available,false)}
 else controls+=select('channel','招生項目',chosen.map(r=>r.c))
 const sources=chosen.filter(r=>!s.channel||r.c===s.channel)
 const youthNote=!reg&&sources.find(r=>r.youthNote)?.youthNote
 const snapshots=reg?arrivalRounds(y,s.channel):[]
 const active=snapshots.find(e=>e.label===s.round)||snapshots.at(-1)
 if(active){
  if(!snapshots.some(e=>e.label===s.round))s.round='最新快照'
  controls+=select('round','報到快照',['最新快照',...snapshots.map(e=>e.label)],false)
 }
 const allArrival=active?active.rows.map(([d,g,...v])=>[s.channel,d,g,'',...v]):[]
 let raw=reg?allArrival:sources.flatMap(r=>r.rows.map(([id,d,g,...v])=>[r.c,d,g,id,...v]))
 const tests=[]
 for(const [k,label,get] of [['level','學制',r=>level(r[1],r[0])],['college','學院',r=>college(r[1])],['department','系所',r=>r[1]],['group','組別／主修',r=>r[2]||'未分組']]){
 controls+=select(k,label,raw.map(get))
 if(s[k]){const test=r=>get(r)===s[k];tests.push(test);raw=raw.filter(test)}
 }
 controls+=select('detail','彙整層級',reg?['系所','組別']:['管道','系所','組別'],false)
 if(reg)controls+=select('status','名額情形',['正取額滿','遞補額滿','仍有缺額','未錄取'])
 const status=r=>!r[4]?'未錄取':r[6]?'仍有缺額':r[5]>r[7]?'遞補額滿':'正取額滿'
 if(reg&&s.status)raw=raw.filter(r=>status(r)===s.status)
 const n=s.detail==='管道'?1:s.detail==='系所'?2:4
 const danceGroups=new Map()
 const split=!reg&&y===116?raw.map(r=>{
 const group=r[1].startsWith('舞蹈學系')&&annualRecords.dance116(r[0],r[3])
 if(!group)return r
 if(!danceGroups.has(group.label))danceGroups.set(group.label,{...group,items:[]})
 danceGroups.get(group.label).items.push(r)
 return [r[0],'舞蹈學系（'+group.label+'）',...r.slice(2)]
 }):raw
 const danceRows=[...danceGroups.values()].map(g=>[g.label,g.items.map(r=>r[3]).join('、'),g.quota,...[4,5,6].map(i=>sum(g.items,i))])
 const danceHeads=['舞蹈學系','篩選代碼','招生名額','報名','已繳費','已產出准考證號']
 let rows=n===4?raw.slice():aggregate(n===2?split:raw,n,reg?[4,5,6,7,8]:[4,5,6])
 if(!reg&&n===1&&!tests.length)for(const r of sources)if(!r.rows.length)rows.push([r.c,'','','',0,0,0])
 const nums=[4,5,6,7].map(i=>sum(raw,i)),[a,b,c,d]=nums
 const waitingChannels=pendingChannels(reports,y)
 const waits=!reg&&raw.some(r=>waitingChannels.has(r[0]))
 const linkedSources=active&&active!==snapshots.at(-1)
  ?statisticalReports(snapshot(base,active.version).reports.filter(r=>r.y===y&&r.c===s.channel)):sources
 const ar=reg&&raw.length?arModel(raw,allArrival,linkedSources,y,s,college,snapshots,active,status):null
 const metrics=reg?[['原招生名額',ar?.total.q??'—'],['錄取',a],['錄取缺額',ar?.total.admission??'—'],['正取報到',d],['備取報到',b-d],['總報到',b],['報到缺額',ar?.total.gap??'—'],['總缺額',ar?.total.unfilled??'—'],['正取報到率',pct(d,a)],['報到完成率',pct(b,a)],['原名額達成率',pct(b,ar?.total.q)]]:[['報名',a],['已繳費',b],['已產出准考證號',c],['繳費率',pct(b,a)],['產號率（占繳費）',waits?'待產號':pct(c,b)]]
 const heads=['招生項目','系所','組別／主修','代碼'].slice(0,n).concat(reg?['原名額','錄取','錄取缺額','正取報到','備取報到¹','總報到','報到缺額','總缺額','流用方向','正取率','含遞補','備取名單人數','名額情形','狀態']:['報名','已繳費','已產出准考證號','報名−繳費','繳費−已產出准考證號','繳費率','註記'])
 const departmentStatus=r=>arrivalStatus(raw.filter(v=>v[1]===r[1]))
 const table=rows.map(r=>{
 const [a,b,c,d,k,z]=r.slice(4)
 const u=ar?.units.find(v=>v.dept===r[1]&&(n!==4||v.part[0][2]===r[2]))
 return r.slice(0,n).concat(reg?[u?.q??'—',a,u?.admission??'—',d,b-d,b,u?.gap??'—',u?.unfilled??'—',u?.route??'—',pct(d,a),pct(b,a),k,status(r),n===4?z:departmentStatus(r)]:[a,b,c,a-b,b-c,pct(b,a),waitingChannels.has(r[0])?'待產號':note(y,r[0],sources.find(v=>v.c===r[0]).tot)||(c>b||b>a?'數值待查':'')])
 })
 if(sort>=0)table.sort((a,b)=>dir*(typeof a[sort]==='number'?a[sort]-b[sort]:String(a[sort]).localeCompare(String(b[sort]),'zh-TW',{numeric:true})))
 const stamp=active?.date||db.timestamps?.[page+y+'|'+s.channel]||(!s.channel&&revision?'各管道分批更新':db.date)
 const label=y+' 學年度 · '+(s.channel||'全部管道')+' · '+s.detail
 let chart='',history=[]
 if(!reg){
 for(const yr of uniq(reports.map(r=>r.y)).filter(t=>t<=y)){
 const pool=reports.filter(r=>r.y===yr&&(!s.channel||r.c===s.channel)&&r.c!=='test'&&r.tot[0])
 const items=pool.flatMap(r=>r.rows.map(([id,d,g,...v])=>[r.c,d,g,id,...v])).filter(r=>tests.every(fn=>fn(r)))
 if(items.length)history.push([yr,...[4,5,6].map(i=>sum(items,i))])
 }
 const max=Math.max(1,...history.flatMap(r=>r.slice(1)))
 chart='<details open><summary>歷年趨勢　<span>同名管道 · 不含測試及全零管道 · 各年度作業進度可能不同</span></summary><div class="ep-chart">'+history.map(([yr,...v])=>'<button data-year="'+yr+'" title="'+yr+' 年 報名／繳費／已產出准考證號 '+v.join('／')+'"><div>'+v.map((x,i)=>'<i style="height:'+100*x/max+'%"></i>').join('')+'</div>'+yr+'</button>').join('')+'</div><p>深綠 報名　金色 已繳費　藍色 已產出准考證號　｜　選年度查看明細</p><details><summary>查看趨勢數字</summary>'+history.map(r=>r.join('　／　')).join('<br>')+'</details></details>'
 }else if(raw.length)chart='<div class="ep-stack">'+[d,b-d,c].map((v,i)=>'<i style="flex:'+v+'"></i>').join('')+'</div><p>正取 '+d+'　備取 '+(b-d)+'　報到缺額 '+c+'　｜　¹ 總報到減正取報到。備取順位與報到人數分列。該次報到不等同正式註冊。</p>'
 if(!reg&&raw.length){
 const prior=history.find(r=>r[0]===y-1)
 if(prior&&prior[1]&&a)chart='<p>與 '+(y-1)+' 學年度相比　'+['報名','已繳費','已產出准考證號'].map((k,i)=>{
 const diff=nums[i]-prior[i+1]
 if(i===2&&waits)return k+' 待產號'
 return k+' '+(diff>0?'+':'')+diff+'（'+pct(diff,prior[i+1])+'）'
 }).join('　')+'　｜　僅供參考，非同日進度</p>'+chart
 }
 if(reg&&y===116&&raw.length){
 const rounds=snapshots
 chart='<p>目前查看 '+esc(active.label)+'，共 '+rounds.length+' 次報到快照。</p>'
 }
 const empty=reg?(y!==116?'REC250 僅提供 116 學年度，其他年度未提供。':!db.rounds[y+'|'+s.channel]?'EIP 查無此管道報到資料，不計為零。':'所選條件無符合組別。'):'來源無系組明細，保留原始零總計。'
 const flags=reg?'':sources.filter(r=>note(y,r.c,r.tot)).map(r=>r.c+' · '+note(y,r.c,r.tot)).join('　')
 root.innerHTML='<div class="ep"><header><div><small>招生進度　／　'+(reg?'REC250':'R009')+'　·　'+stamp+' 快照</small><h2>'+esc(label)+'</h2></div><div><button id="ep-reset">重設</button> <button id="ep-export">匯出 Excel</button> <button id="ep-print">列印</button></div></header><div class="ep-controls">'+controls+'</div>'+
 (raw.length?'<div class="ep-kpi">'+metrics.map(([k,v])=>'<div>'+k+'<strong>'+v.toLocaleString()+'</strong></div>').join('')+'</div>':'<p>'+empty+'</p>')+
 (reg?'':'<p>含跨考人次　｜　已產出准考證號不代表列印或到考。差額僅供查核。學制依名稱推定，學院按同名系所及名稱推定，僅供篩選。</p>')+
 (omitted?'<details><summary>116 學年度全校統計已排除 '+omitted+' 筆舊制系組</summary>音樂與美術在職專班採現行研究所管道，音樂專業師資教育只計 761。戲劇 C10、舞蹈 431、學士後 993、994 不列入本年度統計。完整 Excel 仍保留原始紀錄。</details>':'')+
 (youthNote?'<p class="ep-warn">'+esc(youthNote)+'</p>':'')+
 (danceRows.length?'<details id="dance-quota" open><summary>舞蹈學系七年一貫制 · 對外招生名額</summary><p>430、440 共用 4 名。篩選單一性別時，人數依篩選顯示，名額仍為男女共用。</p><div class="ep-scroll"><table><thead><tr>'+danceHeads.map(v=>'<th>'+v+'</th>').join('')+'</tr></thead><tbody>'+danceRows.map(row=>'<tr>'+row.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div></details>':'')+
 (flags?'<details class="ep-warn"><summary>資料範圍與待查項目</summary>'+esc(flags)+'</details>':'')+chart+
 '<h3>明細　'+table.length+' 筆</h3><div class="ep-scroll"><table><thead><tr>'+heads.map((h,i)=>'<th><button data-sort="'+i+'">'+h+(i===sort?(dir===1?' ↑':' ↓'):'')+'</button></th>').join('')+'</tr></thead><tbody>'+table.map(r=>'<tr>'+r.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div></div>'
 if(!reg&&web()&&y>=116){
 const link=document.createElement('button')
 const closed=annualRecords.history().filter(e=>e.y===y&&(!s.channel||e.c===s.channel))
 link.textContent=(closed.length?'已結算 '+uniq(closed.map(e=>e.c)).length+' 個管道':'進度快照')+' · 查看年度結算'
 link.onclick=()=>{closeYear=y;closeChannel=s.channel;location.hash='data-detail';requestAnimationFrame(()=>{$('annual-close').open=true;$('annual-close').scrollIntoView()})}
 root.querySelector('header').after(link)
 }
 if(!reg)renderComparison(root,reports,y,s,tests,stamp)
 if(ar)showArrival(root,ar,[y+'學年度',s.channel,active.label,ar.level+'彙整',s.level,s.college,s.department,s.group,s.status].filter(Boolean).join(' ／ '))
 manage(root,s,page,y,reg,stamp,xlsx)

 $('ep-export').textContent='匯出目前篩選'
 root.onchange=e=>{const k=e.target.dataset.k;if(k){if(reg&&['year','channel'].includes(k))s.round='' ;s[k]=e.target.value;sort=-1;draw();$('ep-'+k).focus()}}
 root.onclick=e=>{
 const t=e.target.closest('button');if(!t)return
 if(t.dataset.sort){let i=+t.dataset.sort;dir=i===sort?-dir:-1;sort=i;draw();root.querySelector('[data-sort="'+i+'"]').focus()}
 if(t.dataset.year){s.year=+t.dataset.year;draw()}
 if(t.id==='ep-reset'){state[page]={year:116,channel:grad,detail:'組別'};sort=-1;draw()}
 if(t.id==='ep-print')window.print()
 if(t.id==='ep-export'){
 const cols=['日期','學年度',...heads],list=table.map(r=>[stamp,y,...r])
 if(n===1){cols.splice(3,0,'系所');list.forEach(r=>r.splice(3,0,'全校'))}
 const sheets=[{name:reg?'正備取報到':'報名與繳費',headers:cols,rows:list}]
 if(danceRows.length)sheets.push({name:'舞蹈對外招生',headers:danceHeads,rows:danceRows})
 if(history.length)sheets.push({name:'歷年趨勢',headers:['年度','管道','系所','報名','已繳費','已產出准考證號'],rows:history.map(([yr,...v])=>[yr,s.channel||'全部',s.department||'全部',...v])})
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([xlsx(sheets)]));a.download=label+'_'+stamp+'.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 }
 if(!web())sessionStorage.setItem('progress-'+page,JSON.stringify(s))
}
function logoutButton(parent){
 const el=document.createElement('button')
 el.textContent='登出管理';el.onclick=lock;parent.append(el)
}

function manage(root,s,kind,y,reg,stamp,xlsx){
 const c=s.channel
 const can=(!reg||!s.round||s.round==='最新快照')&&(c!==transferName||db.reports.some(r=>r.y===y&&isTransfer(r)&&r.rows.length))&&!shared()&&(local||role==='admin')&&revision===events.length&&c&&c!=='test'&&(!reg||y===116)
 const names=reg?['系所','組別','錄取','總報到','缺額','正取報到','備取生人數','報到狀況']:['代碼','系所','組別','報名','已繳費','已產出准考證號']
 const src=reg?db.rounds[y+'|'+c]||[]:db.reports.find(r=>r.y===y&&r.c===c)?.rows||[]
 const offset=reg?2:3,count=reg?5:3
 const before=Array.from({length:count},(_,i)=>sum(src,i+offset))
 const headers=['學年度','招生項目',...names]
 const panel=document.createElement('details')
 panel.className='ep-management'
 panel.innerHTML='<summary>歷次快照與更新　·　第 '+revision+' 版</summary><label>回看版本 <select id="ep-rev">'+[db.date+' 原始 EIP',...events.map(e=>e.date+' '+e.y+' '+e.c+(e.kind==='arrival'?' 報到':' 報名'))].map((v,i)=>'<option value="'+i+'" '+(i===revision?'selected':'')+'>'+i+'　'+esc(v)+'</option>').join('')+'</select></label>'+
 (can?'<p>整個管道更新，不受系所篩選影響。保留原列，按 EIP 填入最新數字及末列總計。僅接受本頁範本。'+(webUser?'更新只保存在本瀏覽器，共用此設定檔者可查閱。':local?'更新只存在此瀏覽器。':'儲存後中央模式共用。')+'</p><button id="ep-form">下載更新範本</button> <label>快照日期 <input id="ep-date" type="date" min="'+stamp+'" value="'+stamp+'"></label> <input id="ep-file" aria-label="載入更新範本" type="file" accept=".xlsx"><p role="status" id="ep-preview"></p><button id="ep-commit" disabled>覆核並新增快照</button>':shared()?'<p>請至資料明細匯入新版完整 Excel。</p>':'<p>更新時請在最新版選擇單一管道，使用本機版或中央管理員帳號。</p>')
 root.querySelector('.ep').append(panel)
 $('ep-rev').onchange=e=>{if(reg)s.round='';rebuild(+e.target.value);root.querySelector('.ep-management').open=true}
 if(!can)return
 const preview=$('ep-preview'),commit=$('ep-commit'),file=$('ep-file'),date=$('ep-date')
 let draft
 $('ep-form').onclick=()=>{
 const rows=src.map(r=>[y,c,...r])
 rows.push([y,c,'總計',...Array(offset-1).fill(''),...before])
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([xlsx([{name:'進度',headers,rows}])]))
 a.download=y+c+(reg?'報到':'報名')+'更新範本.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 date.onchange=()=>{commit.disabled=true;file.value='';preview.textContent='請重新載入檔案'}
 file.onchange=async()=>{
 commit.disabled=true
 try{
 const m=await TNUAXlsx.parseWorkbook(await file.files[0].arrayBuffer(),true)
 if(m.shift().map(normalizeHeader).join('|')!==headers.join('|'))throw Error('欄名不符')
 const records=m.filter(r=>r.some(v=>v!==''&&v!=null))
 if(records.some(r=>+r[0]!==y||r[1]!==c))throw Error('學年度或招生項目不符')
 const foot=records.pop()
 if(foot?.[2]!=='總計')throw Error('缺少總計')
 const num=v=>/^\d+$/.test(String(v))?Number(v):NaN
 const rows=records.map(r=>names.map((_,i)=>i>=offset&&i<offset+count?num(r[i+2]):String(r[i+2]??'').trim()))
 const tot=before.map((_,i)=>num(foot[2+offset+i]))
 draft={kind,y,c,date:date.value,rows,tot}
 applyAdmissionBatch(structuredClone(db),draft)
 preview.textContent=rows.length+' 筆　'+names.slice(offset,offset+count).map((n,i)=>n+' '+before[i]+' → '+tot[i]).join('　')
 commit.disabled=false
 }catch(e){preview.textContent=e.message}
 }
 commit.onclick=async()=>{
 commit.disabled=true
 try{
 if(web()){storeDevice(base,[...events,draft]);loadDevice();return}
 else if(local)localStorage.setItem('tnua-progress-20261223',JSON.stringify([...events,draft]))
 else{
 const r=await fetch('/api/progress',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({batch:draft,revision})})
 if(!r.ok)throw Error((await r.json()).error)
 }
 events.push(draft);rebuild(events.length)
 }catch(e){preview.textContent=e.message}
 }
}

document.addEventListener('change',e=>{if(['advDept','stYear','stLevel'].includes(e.target.id))draw()})
window.eipRefresh=()=>{load();draw()};window.eipRefresh()
if(web()&&ctx().manage==='progress'&&ctx().page==='data-detail')goManage()
})()
