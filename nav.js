(()=>{
'use strict'
const $=s=>document.querySelector(s), all=(s,r=document)=>[...r.querySelectorAll(s)]
const pages={
 applications:'進度總覽 年度比較 名額與競爭倍率 系所排名 歷年趨勢 異常提醒 系組明細',
 daily:'每日進度 歷年同期 截止前分析 報名預估 系所比較 資料核對 報名期間管理',
 arrival:'報到總覽 正備取分析 遞補進度 缺額分析 各輪次比較 風險預警 系組明細',
 transfers:'招生總覽 年級與趨勢 年度比較 系所與倍率 系組明細',
 overview:'全校概況 學制分析 學院與系所 管道分析 健康矩陣',
 trends:'歷年趨勢 系所熱力圖 管道結構 競爭倍率排名',
 warnings:'預警清單 歷年排名 長期風險 保留學籍 報名情境 預警設定',
 checkup:'體檢與歷年表現 管道實績 未來預測 名額與特色 改善追蹤',
 strategy:'統計口徑 競爭力 缺額分析 報名增減 管道效益 名額配置 調整成效 內外加比較',
 report:'主管摘要 年度指標 缺額分析 優先行動 衰退與缺額排行',
 toolkit:'比較分析 招生預警 系所報告 情境模擬 資料檢核 版本紀錄 中央管理',
 'quota-adjustments':'調整總覽 異動歷程 政策背景 年度矩陣',
 'quota-archive':'名額總覽 一般名額 外加名額 特殊計畫 完整明細',
 rewards:'獎勵總覽 系所明細 計算規則',
 features:'填報總覽 系所特色 年度調查',
 downloads:'填報進度 教育部學24 教育部學25 招生總量 國倫系統 代碼對照 填報檢核',
 'data-detail':'招生明細 完整匯入匯出 EIP資料更新 年度結轉 年度結算 新增與編輯 離島外加'
}
const titles={},rail=$('.brand-nav'),main=$('#main')
all('.nav-section',rail).forEach(e=>e.remove())
for(const [k,t] of Object.entries(pages)){
 pages[k]=t.split(' ')
 const a=rail.querySelector('[data-page-link="'+k+'"]')
 titles[k]=a.title
 const group={applications:'招生進度',overview:'招生分析','quota-adjustments':'招生業務','data-detail':'系統管理'}[k]
 if(group){const g=document.createElement('div');g.className='nav-section';g.textContent=group;rail.append(g)}
 rail.append(a)
}
$('.edition').insertAdjacentHTML('afterend',`
<div id="nvDock"><nav aria-label="子分頁"></nav><button type="button" id="nvFind" title="搜尋功能 Ctrl K">搜尋功能</button></div>
<div id="nvEmpty" role="status" hidden></div>`)
document.body.insertAdjacentHTML('beforeend',`
<button id="nvUp" hidden aria-label="回到頁首">↑</button>
<dialog id="nvDialog" aria-label="功能搜尋與圖表檢視"><header><strong></strong><button>關閉</button></header><div></div></dialog>`)
const dock=$('#nvDock'),nav=$('#nvDock nav'),dialog=$('#nvDialog'),box=$('#nvDialog>div')
const active=()=>document.body.dataset.activePage
let page='',tab=0,previous='',frame,resize,first=true
const read=k=>Number(localStorage.getItem('tnua-subview-v1:'+k))||0
function choose(n,scroll=true){
 tab=n
 localStorage.setItem('tnua-subview-v1:'+page,String(n))
 sync(true)
 if(scroll) window.scrollTo(0,0)
}
function tabs(){
 nav.replaceChildren()
 pages[page].forEach((label,i)=>{
  const b=document.createElement('button')
  b.textContent=label;b.onclick=()=>choose(i);nav.append(b)
 })
}
nav.onkeydown=e=>{
 const x=['ArrowLeft','ArrowRight','Home','End'].indexOf(e.key)
 if(x<0)return
 e.preventDefault()
 const l=nav.children.length
 const n=[(tab+l-1)%l,(tab+1)%l,0,l-1][x]
 choose(n);nav.children[n].focus()
}
function openDialog(title){
 dialog.querySelector('strong').textContent=title
 box.replaceChildren()
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
dialog.querySelector('button').onclick=()=>dialog.close()
dialog.onclose=()=>box.replaceChildren()
function search(){
 openDialog('前往功能')
 box.innerHTML='<input type="search" placeholder="搜尋分頁、報名、備取、年度結轉…" aria-label="搜尋功能"><div></div>'
 const input=box.firstChild,list=box.lastChild
 input.oninput=()=>{
  list.replaceChildren()
  for(const [k,names] of Object.entries(pages))names.forEach((label,i)=>{
   const text=titles[k]+'　／　'+label
   const tags={'data-detail1':'Excel 備份 還原 分享','data-detail2':'登入 密碼 管理員','toolkit5':'備份 還原','daily5':'差異 異常','arrival2':'備取 排名 順位','applications0':'准考證 產號','report0':'列印','downloads1':'招生特色','quota-archive3':'青年生涯領航'}[k+i]||''
   if(!input.value.trim().toLowerCase().split(/\s+/).every(v=>(text+tags).toLowerCase().includes(v)))return
   const b=document.createElement('button');b.textContent=text
   b.onclick=()=>{dialog.close();if(k===page)choose(i);else{localStorage.setItem('tnua-subview-v1:'+k,i);location.hash=k}}
   list.append(b)
  })
  if(!list.children.length)list.textContent='查無相符功能，請換個關鍵字。'
 }
 input.onkeydown=e=>{if(e.key==='Enter')list.firstElementChild?.click()}
 input.oninput();input.focus()
}
$('#nvFind').onclick=search
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){e.preventDefault();search()}})
$('#nvUp').onclick=()=>window.scrollTo(0,0)
window.addEventListener('scroll',()=>$('#nvUp').hidden=scrollY<380,{passive:true})
// Only pass compatible filters to a newly opened view. Never touch import or settlement controls.
const filters={applications:['ep-year','ep-channel','ep-department'],arrival:['ep-year','ep-channel','ep-department'],daily:['dr-y','dr-c','dr-d'],transfers:['tr-year',null,'tr-dept'],rewards:['rewardYear'],strategy:['stYear'],warnings:['stYear'],checkup:['stYear',null,'advDept'],'quota-archive':['quotaDetailYear','quotaDetailChannel','quotaDetailDepartment'],'quota-adjustments':['quotaYear'],features:['featureYear']}
for(const k of ['overview','report','trends','data-detail'])filters[k]=['year','channel','department']
let last=[]
function carry(){
 if(!filters[page]||filters[page]===filters[previous]||page==='data-detail'&&tab!==0)return
 for(const [i,id] of filters[page].entries()){
  const e=document.getElementById(id),v=last[i]
  if(!e?.options||!v||v==='全部'||e.value===v||id==='featureYear')continue
  if(![...e.options].some(o=>o.value===v)){if(i<2)break;continue}
  e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))
 }
}
function areas(k){
 const region=$('#'+(['checkup','warnings','strategy'].includes(k)?'strategy':k))
 const mark=(nodes,ids)=>nodes.forEach((e,i)=>{
  const list=ids[i]
  if(!e||list==null)return
  const on=String(list).split(' ').includes(String(tab))
  e.toggleAttribute('data-nv-off',!on)
  if(on&&e.matches('details')&&(first||!e.dataset.nvSeen)){e.open=true;e.dataset.nvSeen='1'}
 })
 const part=(sel,ids,r=region)=>mark(all(sel,r),ids)
 const unit=(sel,id,r=region)=>all(sel,r).forEach(e=>mark([e],[id]))
 const kids=(sel,ids)=>mark([...(region.matches(sel)?region:region.querySelector(sel))?.children||[]].filter(e=>!e.hasAttribute('data-nv-ui')),ids)
 let pin
 if(k==='applications'||k==='arrival'){
  const app=k==='applications'
  pin=$('#'+k+' .ep-controls')
  unit('.ep>.ep-kpi,.ia>.ia-breakdown,.ia>.ia-duo,.ia>p,.ia>.ia-stage,.ia>label',0)
  part('.ia>details',app?[4,5,2,3,3,4]:[4,5,1,2,1,3])
  if(app)part('.ep>p',[null,1]);unit('.ep-compare',1);unit('#dance-quota',2);unit('details.ep-warn',5)
  unit('.ep>details:not(.ep-warn,.ep-management,.ep-compare,#dance-quota)',4)
  unit('.ep>h3,.ep>.ep-scroll,.ep>.ep-management',6)
 }else if(k==='daily'){
  pin=$('.dr-filters')
  unit('#dr-periods',6)
  unit('#dr-main','0 1 2 3 4 5')
  $('#dr-d').parentElement.toggleAttribute('data-nv-off',tab===4)
  if(!$('#dr-main>.dr-check')){unit('#dr-main>*','0 1 2 3 4 5');return}
  kids('#dr-main',[5,0,0,0,0,0,3,3,1,1,1,2,4,4,4,4])
  if($('#dr-n').disabled)unit('#dr-main>*','0 1 2 3 4 5')
  unit('#dr-departments',4)
  unit('#dr-main>.dr-metrics','0 2 3')
  if(!$('#dr-n').disabled)unit('#dr-main>.dr-check>details',5)
 }else if(k==='transfers'){
  pin=$('#transfers .ep-controls')
  unit('.ep-kpi,.tr-cards',0);unit('.ep-management',4);unit('.ep>h3+p',1)
  kids('.tr-stats',[1,1,1,1,1,1,2,3])
  unit('.ep>h3,.ep>.ep-scroll',4)
  unit('.ep>.ep-chart,.ep>.tr-key',1)
  part('.ep>h3',[1,4])
 }else if(k==='overview'){
  unit('#overview>*:not(.nv-summary),.insight',0,main);unit('#overview','0 1 2 3',main)
  part('.viz-grid>.panel',[0,4],main)
  unit('#nvColleges',2);unit('#nvLevels',1);unit('#nvChannels',3)
 }else if(k==='trends')part('.dashboard-page[data-page="trends"]',[0,1,2,3],main)
 else if(k==='report'){
  unit('#reportSnapshot',0);unit('#vacancyBreakdown',2)
  unit('.report-layout','1 3');part('.report-layout>div',[1,3]);unit('.report-visual-grid',4)
 }else if(['strategy','warnings','checkup'].includes(k)){
  pin=$('#strategy>.st-tools')
  if(k==='strategy'){
   unit('.st-tabs',-1)
   const mode=tab<4?$('#stCore'):$('#stPlan')
   if(mode.getAttribute('aria-pressed')!=='true')mode.click()
  }
  const ids=[null,0,1,2,2,3,4,5,5,6,7,0,1,2,2,3,0,1,2,4]
  all('[data-st]',region).forEach(e=>mark([e],[ids[e.dataset.st]]))
  if(k==='checkup'){
   const note=$('#stBody .advNotes')?.parentElement
   if(note){mark([note],['3 4']);mark([...note.children],[null,4,3,3,3,3,4])}
  }
  if(k==='warnings')unit('#alertPrefs',5)
  else $('#alertPrefs').removeAttribute('data-nv-off')
 }else if(k==='toolkit'){
  part('.tool-grid>.tool-card',[0,1,2,6,5,3,4]);unit('#analysisReminder',1)
 }else if(k==='quota-adjustments'){
  pin=$('.quota-controls');part('.quota-card',[0,1,2,3]);unit('#quotaKpis',0)
 }else if(k==='quota-archive'){
  pin=$('.quota-detail-controls')
  unit('#quotaDetailKpis',0);unit('#nvQuota',3)
  unit('.table-wrap,#quotaDetailCards,.quota-scroll-hint,.quota-pivot-note','1 2 4')
  if([1,2,4].includes(tab)){
   const scope=$('#quotaDetailScope'),v=['全部','總量內名額','外加名額'][tab]||'全部'
   if(scope.value!==v&&[...scope.options].some(o=>o.value===v)){scope.value=v;scope.dispatchEvent(new Event('change'))}
  }
 }else if(k==='rewards'){
  pin=$('#rewards>.panel-head');unit('#rewardSnapshot',0);unit('.table-wrap',1);unit('#rewardNote',2)
 }else if(k==='features'){
  pin=$('.feature-controls');unit('#surveyCount',0);unit('.featureDesk','1 2')
  unit('.feature-entry>.feature-fields',1);unit('.feature-entry>label,.feature-entry>details',2)
 }else if(k==='downloads'){
  kids('#downloads',[0,'0 6',4,4,2,2,1,1,3,3])
  const ops=$('#downloads>.ops')
  mark([ops],['0 5']);part(':scope>details',[5],ops)
  kids('.filing-check',[6,6,0,6,6]);unit('#progressPanel',0);unit('#nvToRoll',0)
 }else if(k==='data-detail'){
  part('.dashboard-page[data-page="data-detail"]',['0 1 6','1 5','2 4'],main)
  unit('#islandEntry',6);unit('#deskSearch,.detail-legend,.table-wrap,#detailCards',0)
  unit('#editor','1 5',main);unit('#editor .excel-card',1,main);unit('#customForm,#customList',5,main)
  unit('#annual-close',4,main);unit('#ep-owner',2,main)
  unit('#nvRoll',3,main);unit('#data-detail>.panel-head','0 1');unit('#nvDataLinks',1,main)
 }
 if(!$('#dashboardFilters').hidden)pin=$('#dashboardFilters')
 all('.nv-pin').forEach(e=>{if(e!==pin)e.classList.remove('nv-pin')})
 pin?.classList.add('nv-pin')
}

const roll=$('#rollFrom').closest('details')
roll.insertAdjacentHTML('beforebegin','<button class="btn secondary" id="nvToRoll">前往年度結轉</button>')
$('#nvToRoll').onclick=()=>jump('data-detail',3)
roll.id='nvRoll'
$('#data-detail').after(roll)
$('#editor .excel-card').insertAdjacentHTML('afterend','<div id="nvDataLinks"><button type="button" class="btn secondary">資料檢核</button> <button type="button" class="btn secondary">備份與版本紀錄</button></div>')
all('#nvDataLinks button').forEach((b,i)=>b.onclick=()=>jump('toolkit',4+i))
function jump(k,n){
 if(active()===k&&page===k)choose(n)
 else{localStorage.setItem('tnua-subview-v1:'+k,n);location.hash=k}
}
function pager(table){
 const list=['customList','detailCards','quotaDetailCards'].includes(table.id)
 const body=list?table:table.tBodies[0]
 if(!body||table.closest('dialog')||table.tBodies?.length>1)return
 const rows=list?[...body.children].filter(e=>!e.hasAttribute('data-nv-ui')):Array.from(body.rows)
 const wrap=table.parentElement
 let bar=table._nvBar
 if(bar&&!bar.isConnected)bar=null
 if(rows.length<=10){
  bar?.remove();rows.forEach(r=>r.removeAttribute('data-nv-row'));return
 }
 if(bar&&bar._first===rows[0]&&bar._last===rows.at(-1)&&bar._count===rows.length)return
 bar?.remove()
 bar=document.createElement('div');bar.className='nv-pager';bar.dataset.nvUi='';bar._table=table
 table._nvBar=bar;bar._first=rows[0];bar._last=rows.at(-1);bar._count=rows.length
 bar.innerHTML='<label>每頁 <select><option>10</option><option>25</option><option>50</option><option>100</option><option value="0">全部</option></select></label><span role="status"></span><button type="button">上一頁</button><button type="button">下一頁</button>'
 const [prev,next]=all('button',bar),sel=bar.querySelector('select')
 sel.value=localStorage.getItem('tnua-page-size')||'25'
 let pos=0,back=[]
 // Keep each multi-row cell on one page, including nested department groups.
 const boundaries=new Set([0])
 let end=0
 rows.forEach((r,i)=>{
  for(const cell of r.querySelectorAll('[rowspan]'))end=Math.max(end,i+cell.rowSpan)
  if(i+1>=end)boundaries.add(i+1)
 })
 let stop
 function show(){
  const size=Number(sel.value)||rows.length
  stop=Math.min(pos+size,rows.length)
  while(stop>pos&&!boundaries.has(stop))stop--
  if(stop===pos){stop++;while(stop<rows.length&&!boundaries.has(stop))stop++}
  rows.forEach((r,i)=>r.toggleAttribute('data-nv-row',i<pos||i>=stop))
  bar.querySelector('span').textContent=(pos+1)+'–'+stop+' ／ '+rows.length+' 筆'
  prev.disabled=!pos;next.disabled=stop>=rows.length
  if(!list)wrap.scrollTop=0
 }
 sel.onchange=()=>{localStorage.setItem('tnua-page-size',sel.value);pos=0;back=[];show()}
 prev.onclick=()=>{pos=back.pop()??0;show()}
 next.onclick=()=>{back.push(pos);pos=stop;show()}
 if(list)table.prepend(bar)
 else wrap.insertBefore(bar,table)
 show()
}
function zoom(chart){
 if(chart.previousElementSibling?.classList.contains('nv-zoom'))return
 const b=document.createElement('button')
 b.className='nv-zoom';b.dataset.nvUi='';b.type='button';b.textContent='放大圖表'
 b.onclick=()=>{
  openDialog(chart.getAttribute('aria-label')||'圖表檢視')
  const clone=chart.cloneNode(true)
  // Keep SVG markers and gradients usable without duplicating identifiers.
  all('[id]',clone).forEach(e=>{
   const old=e.id;e.id='nv-copy-'+old
   for(const child of all('[fill],[stroke],[clip-path],[marker-end],[href]',clone)){
    for(const attr of ['fill','stroke','clip-path','marker-end','href']){
     const value=child.getAttribute(attr)
     if(value==='url(#'+old+')'||value==='#'+old)child.setAttribute(attr,value.replace('#'+old,'#'+e.id))
    }
   }
  })
  clone.removeAttribute('id')
  if(chart.tagName==='CANVAS')clone.getContext('2d').drawImage(chart,0,0)
  all('button',clone).forEach(e=>e.disabled=true)
  all('.nv-pager,.nv-zoom',clone).forEach(e=>e.remove())
  all('[data-nv-row]',clone).forEach(e=>e.removeAttribute('data-nv-row'))
  if(chart.closest('.ia')){
   const shell=document.createElement('div');shell.className='ep'
   const panel=document.createElement('section');panel.className=chart.closest('.ia').className
   panel.append(clone);shell.append(panel);box.append(shell)
  }else if(chart.closest('.ep')){
   const shell=document.createElement('div');shell.className='ep';shell.append(clone);box.append(shell)
  }else box.append(clone)
 }
 chart.before(b);b._chart=chart
}
function enhance(){
 const region=active()==='warnings'||active()==='checkup'?'strategy':active()
 const roots=all('#main .dashboard-page[data-page="'+region+'"]')
 for(const r of roots){
  for(const b of all('.nv-zoom',r))if(!b._chart?.isConnected)b.remove();else b.hidden=!!b._chart.closest('[data-nv-off],[hidden]')
  for(const b of all('.nv-pager',r))if(!b._table?.isConnected)b.remove();else b.hidden=!!b._table.closest('[data-nv-off],[hidden]')
  for(const t of all('table:not(.dc-scroll table),#customList,#detailCards,#quotaDetailCards',r))if(!t.closest('[data-nv-off],[hidden]'))pager(t)
  for(const chart of all('svg[viewBox],canvas,.ia-map,.ia-heat,.ep-chart,.tr-lines,.tr-heat,.ia-trend,.heatmap-wrap,.ia-list,.ia-duo,.funnel-chart,.health-wrap',r)){
   if(chart.closest('button,dialog,[data-nv-off],[hidden],.nav-icon,.title-icon')||chart.matches('svg')&&chart.viewBox.baseVal.width<100)continue
   if(chart.parentElement.closest('.ia-map,.ia-heat,.ep-chart,.tr-lines,.tr-heat,.ia-trend,.heatmap-wrap,.ia-list,.ia-duo,.funnel-chart,.health-wrap'))continue
   if(!chart.classList.contains('ia-rank'))zoom(chart)
  }
 }
}
const observer=new MutationObserver(()=>schedule())
function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>sync(false))}
function sync(force){
 const k=active()
 if(!pages[k])return
 observer.disconnect()
 try{
  const changed=k!==page
  first=changed||force
  if(changed){
   previous=page;page=k;tab=pages[k][read(k)]?read(k):0
   if(k==='data-detail'&&new URLSearchParams(location.search).get('editor')==='1'&&!previous)tab=5
   if(k==='data-detail'&&new URLSearchParams(location.search).get('manage')==='progress'&&!previous)tab=2
   tabs()
   if(previous)carry()
  }
  if(first)all('[data-nv-off]',main).forEach(e=>e.removeAttribute('data-nv-off'))
  if(page!=='data-detail')roll.setAttribute('data-nv-off','')
  areas(page)
  last=(filters[page]||[]).map(id=>document.getElementById(id)?.value)
  ;[...nav.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===tab)))
  if(page==='daily'){
   const count=$('.dr-check>details summary')?.textContent.match(/(\d+) 項/)?.[1]
   nav.children[5].textContent='資料核對'+(count?' · '+count:'')
  }
  if(first){
   const b=nav.children[tab];nav.scrollLeft=b.offsetLeft-nav.clientWidth/2+b.offsetWidth/2
  }
  const empty=$('#nvEmpty')
  empty.hidden=true
  if(['applications','arrival','transfers'].includes(page)&&tab>0&&!$('#'+page+' .ep-controls')){
   empty.hidden=false;empty.textContent='此分析需要本機招生資料。請先從資料明細匯入完整 Excel。'
  }
  if(page==='data-detail'&&[2,4].includes(tab)&&($('#ep-owner-panel').hidden||$(tab===2?'#ep-owner':'#annual-close').hidden)){
   empty.textContent='此模式未提供這項管理功能。請確認本機資料及管理權限。';empty.hidden=false
  }
  enhance()
 }finally{
  observer.observe(main,{childList:true,subtree:true})
  observer.observe(document.body,{attributes:true,attributeFilter:['data-active-page']})
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a')
 if(!b)return
 const id=b.id
 if(id==='quotaDetailReset'&&page==='quota-archive'&&[1,2].includes(tab))choose(4)
 if(id==='close-login')jump('data-detail',2)
 if(id==='close-roll')jump('data-detail',3)
 if(['openNew','importDetailXlsx','importDetailCsv','ep-go','close-reminder'].includes(id)||b.textContent.includes('查看年度結算')||b.textContent.includes('前往管理員登入')){
  const i=id==='openNew'?5:id==='close-reminder'||b.textContent.includes('查看年度結算')?4:b.textContent.includes('管理員登入')?2:1
  jump('data-detail',i)
 }
},true)
document.addEventListener('change',e=>{
 if(e.target.id==='quotaDetailScope'&&page==='quota-archive'&&e.isTrusted)choose({'總量內名額':1,'外加名額':2}[e.target.value]||4)
 if(e.target.closest('.nv-pin'))schedule()
})
window.addEventListener('hashchange',schedule)
window.addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(schedule,120)})
sync(true)
})()
