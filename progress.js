(()=>{
const $=id=>document.getElementById(id),ctx=window.eipContext,local=location.protocol==='file:'
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const uniq=a=>[...new Set(a)],pct=(a,b)=>b?(100*a/b).toFixed(2)+'%':'—',sum=(a,i)=>a.reduce((s,r)=>s+r[i],0)
const grad='研究所碩博士班甄試', pages=['applications','arrival']
let base,events=[],revision=0
let webUser='',webKey,expires=0,timer
const scope=()=> 'tnua-private-rounds:'+webUser
function lock(){
 clearTimeout(timer)
 webUser='';webKey=null;expires=0;version++
 role=undefined;db=base=null;events=[];revision=0
 for(const id of pages){
   sessionStorage.removeItem('progress-'+id)
   state[id]={year:116,channel:grad,detail:'組別'}
   $(id).onclick=$(id).onchange=null
 }
 window.eipRefresh()
}
function login(root){
 root.innerHTML='<form class="ep ep-auth"><h2>校內招生進度</h2><p>限授權人員登入。登入後 15 分鐘自動鎖定，重新整理後須再登入。</p><label>帳號<input required name="username" autocomplete="username"></label><label>個人登入碼<input required name="code" type="password" autocomplete="current-password"></label><button type="submit">登入查看</button><p role="alert"></p></form>'
 const form=root.querySelector('form')
 form.onsubmit=async e=>{
   e.preventDefault()
   const button=form.querySelector('button'),message=form.querySelector('[role=alert]')
   const username=form.elements.username.value.trim(),code=form.elements.code.value.trim()
   form.elements.code.value='';button.disabled=true
   const token=++version
   try{
     const response=await fetch('/api/progress',{method:'POST',redirect:'error',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({username,code})})
     if(!response.ok)throw Error(response.status===401?'帳號或登入碼不符，或尚未授權。':'目前無法連接登入服務。')
     const {role:access,payload}=await response.json()
     const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(code),'HKDF',false,['deriveKey'])
     const key=await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:new TextEncoder().encode(username),info:new TextEncoder().encode('tnua-browser-rounds')},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
     const stored=localStorage.getItem('tnua-private-rounds:'+username)
     if(stored){
       const bytes=Uint8Array.from(atob(stored),c=>c.charCodeAt(0))
       payload.history=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12))))
     }
     if(token!==version||!form.isConnected)return
     webUser=username;webKey=key;role=access;expires=Date.now()+900000
     timer=setTimeout(lock,900000);initialize(payload)
   }catch(error){
     if(webUser)lock()
     message.textContent=error.message
   }finally{button.disabled=false}
 }
}
async function saveLocalRounds(rounds){
 const iv=crypto.getRandomValues(new Uint8Array(12)),user=webUser
 const encrypted=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},webKey,new TextEncoder().encode(JSON.stringify(rounds))))
 if(!user||webUser!==user||Date.now()>=expires)throw Error('請重新登入')
 localStorage.setItem(scope(),btoa(Array.from([...iv,...encrypted],v=>String.fromCharCode(v)).join('')))
}
window.addEventListener('pagehide',()=>{if(webUser)lock()})
document.addEventListener('visibilitychange',()=>{if(webUser&&Date.now()>=expires)lock()})
function initialize(x){
 events=local?JSON.parse(localStorage.getItem('tnua-progress-20261223')||'[]'):x.history||[]
 base={reports:x.reports,arrival:x.arrival,date:x.date}
 rebuild(events.length)
}
function rebuild(n){
 db=structuredClone(base)
 db.rounds={['116|'+grad]:db.arrival}
 for(const e of events.slice(0,n))applyAdmissionBatch(db,e)
 revision=n
 draw()
}
let db,role,err='',sort=-1,dir=-1,version=0
const state=Object.fromEntries(pages.map(k=>[k,JSON.parse(sessionStorage.getItem('progress-'+k)||'null')||{year:116,channel:grad,detail:'組別'}]))
const note=(y,c,t)=>c==='test'?'測試項目':!t[0]?'全零待查':t[2]>t[1]||t[1]>t[0]||y===112&&c==='大學申請入學'?'數值待查':y===116&&!t[2]?'編號進度待查':''
function load(){
 if(webUser)return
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
function draw(){
 const {page,model,xlsx}=ctx(),summary=$('eipSummary')
 const year=(['checkup','warnings','strategy'].includes(page)&&$('stYear').value)||ctx().year
 summary.hidden=true;summary.replaceChildren()
 for(const id of pages)$(id).replaceChildren()
 if(!db){
 if(pages.includes(page)&&!local&&!ctx().central){login($(page));return}
 if(pages.includes(page))$(page).textContent=err||(['file','editor','admin'].includes(role)?'讀取中…':'請使用本機版，或登入中央模式的管理員、編輯者帳號查看內部統計。')
 return
 }
 const {reports}=db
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
 const name=narrowed?esc(unit):'全校'
 const info=scope.length?name+'跨管道人次　報名 '+sum(scope,3)+'　已繳費 '+sum(scope,4)+'　已編號 '+sum(scope,5):name+'無同名明細'
 summary.hidden=false
 summary.innerHTML='<b>招生進度 · 第 '+revision+' 版</b>　'+year+' 年度 '+info+'　<a href="#applications">報名與繳費 ↗</a>　<a href="#arrival">116 甄試全校報到 '+totalArrival+' ↗</a>'
 if(page==='warnings'&&issues.length)summary.innerHTML+='<details><summary>全校資料查核 '+issues.length+' 項，未計入招生風險</summary>'+issues.map(r=>esc(r.c)+' · '+note(r.y,r.c,r.tot)).join('　')+'</details>'
 summary.querySelector('a').onclick=()=>{if(ys.length)state.applications={year:+year,department:narrowed&&scope.length?unit:'',detail:'管道'}}
 summary.querySelector('a:last-of-type').onclick=()=>{state.arrival={year:116,channel:grad,detail:'系所'}}
 if(webUser)logoutButton(summary)
 }
 return
 }
 const root=$(page),s=state[page],reg=page==='arrival',y=+s.year
 const lookup=new Map(model.map(x=>[x.department,x.college]))
 const college=d=>lookup.get(d)||lookup.get(d.replace(/\([甲乙]\)$/,''))||(/^(音樂與影像)/.test(d)?'跨域學程':/音樂|管絃/.test(d)?'音樂學院':/電影|新媒體|動畫|科技藝術/.test(d)?'電影與新媒體學院':/舞蹈/.test(d)?'舞蹈學院':/美術|藝術跨域/.test(d)?'美術學院':/戲劇|劇場|劇本/.test(d)?'戲劇學院':/文學/.test(d)?'人文學院':/博物館|文化|古蹟|藝術行政|藝術與人文|藝術創意|傳統藝術/.test(d)?'文化資源學院':'未對照')
 const level=(d,c)=>c.includes('七年')?'七年一貫制':d.includes('博士')?'博士班':d.includes('在職')?'碩士在職專班':/研究所|碩士/.test(d)?'碩士班':d.includes('學士後')?'學士後':'學士班'
 const select=(k,label,a,all=true)=>{
 const options=uniq(a)
 if(all&&!options.includes(s[k]))s[k]=''
 return '<label>'+label+'<select id="ep-'+k+'" data-k="'+k+'">'+(all?'<option value="">全部</option>':'')+options.map(v=>'<option '+(String(v)===String(s[k])?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>'
 }
 const chosen=reports.filter(r=>r.y===y)
 let controls=select('year','學年度',uniq(reports.map(r=>r.y)).reverse(),false)
 if(reg){if(![grad,'特殊選才','單獨招生'].includes(s.channel))s.channel=grad;controls+=select('channel','報到招生別',[grad,'特殊選才','單獨招生'],false)}
 else controls+=select('channel','招生項目',chosen.map(r=>r.c))
 const sources=chosen.filter(r=>!s.channel||r.c===s.channel)
 let raw=reg?(y===116?(db.rounds[y+"|"+s.channel]||[]).map(([d,g,...v])=>[s.channel,d,g,'',...v]):[]):sources.flatMap(r=>r.rows.map(([id,d,g,...v])=>[r.c,d,g,id,...v]))
 const tests=[]
 for(const [k,label,get] of [['level','學制',r=>level(r[1],r[0])],['college','學院',r=>college(r[1])],['department','系所',r=>r[1]],['group','組別／主修',r=>r[2]||'未分組']]){
 controls+=select(k,label,raw.map(get))
 if(s[k]){const test=r=>get(r)===s[k];tests.push(test);raw=raw.filter(test)}
 }
 controls+=select('detail','彙整層級',reg?['系所','組別']:['管道','系所','組別'],false)
 if(reg)controls+=select('status','報到狀態',['正取額滿','遞補額滿','仍有缺額','未錄取'])
 const status=r=>!r[4]?'未錄取':r[6]?'仍有缺額':r[5]>r[7]?'遞補額滿':'正取額滿'
 if(reg&&s.status)raw=raw.filter(r=>status(r)===s.status)
 const n=s.detail==='管道'?1:s.detail==='系所'?2:4
 let rows=n===4?raw.slice():aggregate(raw,n,reg?[4,5,6,7,8]:[4,5,6])
 if(!reg&&n===1&&!tests.length)for(const r of sources)if(!r.rows.length)rows.push([r.c,'','','',0,0,0])
 const nums=[4,5,6,7].map(i=>sum(raw,i)),[a,b,c,d]=nums
 const metrics=reg?[['錄取',a],['正取報到',d],['推算備取',b-d],['總報到',b],['缺額',c],['正取率',pct(d,a)],['含遞補',pct(b,a)]]:[['報名',a],['已繳費',b],['已編號',c],['繳費率',pct(b,a)],['編號占比',pct(c,a)]]
 const heads=['招生項目','系所','組別／主修','代碼'].slice(0,n).concat(reg?['錄取','正取報到','備取報到¹','總報到','缺額','正取率','含遞補','備取名單人數','原表狀況','狀態']:['報名','已繳費','已編號','報名−繳費','繳費−編號','繳費率','註記'])
 const table=rows.map(r=>{
 const [a,b,c,d,k,z]=r.slice(4)
 return r.slice(0,n).concat(reg?[a,d,b-d,b,c,pct(d,a),pct(b,a),k,n===4?z:'—',status(r)]:[a,b,c,a-b,b-c,pct(b,a),note(y,r[0],sources.find(v=>v.c===r[0]).tot)||(c>b||b>a?'數值待查':'')])
 })
 if(sort>=0)table.sort((a,b)=>dir*(typeof a[sort]==='number'?a[sort]-b[sort]:String(a[sort]).localeCompare(String(b[sort]),'zh-TW',{numeric:true})))
 const stamp=db.timestamps?.[page+y+'|'+s.channel]||(!s.channel&&revision?'各管道分批更新':db.date)
 const label=y+' 學年度 · '+(s.channel||'全部管道')+' · '+s.detail
 let chart='',history=[]
 if(!reg){
 for(const yr of uniq(reports.map(r=>r.y)).filter(t=>t<=y)){
 const pool=reports.filter(r=>r.y===yr&&(!s.channel||r.c===s.channel)&&r.c!=='test'&&r.tot[0])
 const items=pool.flatMap(r=>r.rows.map(([id,d,g,...v])=>[r.c,d,g,id,...v])).filter(r=>tests.every(fn=>fn(r)))
 if(items.length)history.push([yr,...[4,5,6].map(i=>sum(items,i))])
 }
 const max=Math.max(1,...history.flatMap(r=>r.slice(1)))
 chart='<details open><summary>歷年趨勢　<span>同名管道 · 不含測試及全零管道 · 各年度作業進度可能不同</span></summary><div class="ep-chart">'+history.map(([yr,...v])=>'<button data-year="'+yr+'" title="'+yr+' 年 報名／繳費／編號 '+v.join('／')+'"><div>'+v.map((x,i)=>'<i style="height:'+100*x/max+'%"></i>').join('')+'</div>'+yr+'</button>').join('')+'</div><p>深綠 報名　金色 已繳費　藍色 已編號　｜　選年度查看明細</p><details><summary>查看趨勢數字</summary>'+history.map(r=>r.join('　／　')).join('<br>')+'</details></details>'
 }else if(raw.length)chart='<div class="ep-stack">'+[d,b-d,c].map((v,i)=>'<i style="flex:'+v+'"></i>').join('')+'</div><p>正取 '+d+'　備取 '+(b-d)+'　缺額 '+c+'　｜　¹ 總報到減正取報到。備取順位與報到人數分列。該次報到不等同正式註冊。</p>'
 if(!reg&&raw.length){
 const prior=history.find(r=>r[0]===y-1)
 if(prior&&prior[1]&&a)chart='<p>與 '+(y-1)+' 學年度相比　'+['報名','已繳費','已編號'].map((k,i)=>{
 const diff=nums[i]-prior[i+1]
 return k+' '+(diff>0?'+':'')+diff+'（'+pct(diff,prior[i+1])+'）'
 }).join('　')+'　｜　僅供參考，非同日進度</p>'+chart
 }
 if(reg&&y===116&&raw.length){
 const rounds=[{date:db.date,c:grad,kind:'arrival',rows:base.arrival},...events.slice(0,revision)].filter(e=>e.kind==='arrival'&&e.c===s.channel)
 if(rounds.length>1)chart+='<details open><summary>各輪報到變化 · 整個管道</summary>'+rounds.map(e=>'<p>'+e.date+'　正取 '+sum(e.rows,5)+'　推算備取 '+(sum(e.rows,3)-sum(e.rows,5))+'　缺額 '+sum(e.rows,4)+'</p>').join('')+'</details>'
 }
 const empty=reg?(y!==116?'REC250 僅提供 116 學年度，其他年度未提供。':!db.rounds[y+'|'+s.channel]?'EIP 查無此管道報到資料，不計為零。':'所選條件無符合組別。'):'來源無系組明細，保留原始零總計。'
 const flags=reg?'初始快照中僅研究所甄試有資料。其他兩項查無報到資料。':sources.filter(r=>note(y,r.c,r.tot)).map(r=>r.c+' · '+note(y,r.c,r.tot)).join('　')
 root.innerHTML='<div class="ep"><header><div><small>招生進度　／　'+(reg?'REC250':'R009')+'　·　'+stamp+' 快照</small><h2>'+esc(label)+'</h2></div><div><button id="ep-reset">重設</button> <button id="ep-export">匯出 Excel</button> <button id="ep-print">列印</button></div></header><div class="ep-controls">'+controls+'</div>'+
 (raw.length?'<div class="ep-kpi">'+metrics.map(([k,v])=>'<div>'+k+'<strong>'+v.toLocaleString()+'</strong></div>').join('')+'</div>':'<p>'+empty+'</p>')+
 (reg?'':'<p>含跨考人次　｜　已編號不代表列印或到考。差額僅供查核。學制依名稱推定，學院按同名系所及名稱推定，僅供篩選。</p>')+
 (flags?'<details class="ep-warn"><summary>資料範圍與待查項目</summary>'+esc(flags)+'</details>':'')+chart+
 '<h3>明細　'+table.length+' 筆</h3><div class="ep-scroll"><table><thead><tr>'+heads.map((h,i)=>'<th><button data-sort="'+i+'">'+h+(i===sort?(dir===1?' ↑':' ↓'):'')+'</button></th>').join('')+'</tr></thead><tbody>'+table.map(r=>'<tr>'+r.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div></div>'
 manage(root,s,page,y,reg,stamp,xlsx)
 if(webUser)logoutButton(root.querySelector('header>div:last-child'))
 const full=document.createElement('button')
 full.textContent='匯出歷年全表'
 $('ep-print').before(full)
 full.onclick=()=>{
 const sheets=[
 {name:'管道核對',headers:['日期','年度','管道','系所','報名','已繳費','已編號','系組列數','查核'],rows:reports.map(r=>[db.timestamps?.['applications'+r.y+'|'+r.c]||db.date,r.y,r.c,'全校',...r.tot,r.rows.length,note(r.y,r.c,r.tot)])},
 {name:'報名系組',headers:['日期','年度','管道','代碼','系所','組別或主修','報名','已繳費','已編號'],rows:reports.flatMap(r=>r.rows.map(row=>[db.timestamps?.['applications'+r.y+'|'+r.c]||db.date,r.y,r.c,...row]))},
 {name:'正備取報到',headers:['日期','年度','管道','系所','組別或主修','錄取','總報到','缺額','正取報到','備取生人數','報到狀況','推算備取報到'],rows:Object.entries(db.rounds).flatMap(([k,list])=>list.map(row=>[db.timestamps?.['arrival'+k]||db.date,...k.split('|'),...row,row[3]-row[5]]))}
 ]
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([xlsx(sheets)]));a.download='招生進度全表_第'+revision+'版.xlsx';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 root.onchange=e=>{const k=e.target.dataset.k;if(k){s[k]=e.target.value;sort=-1;draw();$('ep-'+k).focus()}}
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
 if(history.length)sheets.push({name:'歷年趨勢',headers:['年度','管道','系所','報名','已繳費','已編號'],rows:history.map(([yr,...v])=>[yr,s.channel||'全部',s.department||'全部',...v])})
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([xlsx(sheets)]));a.download=label+'_'+stamp+'.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 }
 if(!webUser)sessionStorage.setItem('progress-'+page,JSON.stringify(s))
}
function logoutButton(parent){
 const el=document.createElement('button')
 el.textContent='登出招生進度';el.onclick=lock;parent.append(el)
}

function manage(root,s,kind,y,reg,stamp,xlsx){
 const c=s.channel
 const can=(local||role==='admin')&&revision===events.length&&c&&c!=='test'&&(!reg||y===116)
 const names=reg?['系所','組別','錄取','總報到','缺額','正取報到','備取生人數','報到狀況']:['代碼','系所','組別','報名','已繳費','已編號']
 const src=reg?db.rounds[y+'|'+c]||[]:db.reports.find(r=>r.y===y&&r.c===c)?.rows||[]
 const offset=reg?2:3,count=reg?5:3
 const before=Array.from({length:count},(_,i)=>sum(src,i+offset))
 const headers=['學年度','招生項目',...names]
 const panel=document.createElement('details')
 panel.className='ep-management'
 panel.innerHTML='<summary>歷次快照與更新　·　第 '+revision+' 版</summary><label>回看版本 <select id="ep-rev">'+[db.date+' 原始 EIP',...events.map(e=>e.date+' '+e.y+' '+e.c+(e.kind==='arrival'?' 報到':' 報名'))].map((v,i)=>'<option value="'+i+'" '+(i===revision?'selected':'')+'>'+i+'　'+esc(v)+'</option>').join('')+'</select></label>'+
 (can?'<p>整個管道更新，不受系所篩選影響。保留原列，按 EIP 填入最新數字及末列總計。僅接受本頁範本。'+(webUser?'更新僅加密保存在本瀏覽器，不會同步到其他裝置。':local?'更新只存在此瀏覽器。':'儲存後中央模式共用。')+'</p><button id="ep-form">下載更新範本</button> <label>快照日期 <input id="ep-date" type="date" min="'+stamp+'" value="'+stamp+'"></label> <input id="ep-file" aria-label="載入更新範本" type="file" accept=".xlsx"><p role="status" id="ep-preview"></p><button id="ep-commit" disabled>覆核並新增快照</button>':'<p>更新時請在最新版選擇單一管道，使用本機版或中央管理員帳號。</p>')
 root.querySelector('.ep').append(panel)
 $('ep-rev').onchange=e=>{rebuild(+e.target.value);root.querySelector('.ep-management').open=true}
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
 if(m.shift().join('|')!==headers.join('|'))throw Error('欄名不符')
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
 if(webUser)await saveLocalRounds([...events,draft])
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
})()
