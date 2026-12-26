(function(scope){
function check(ok,msg){if(!ok)throw Error(msg)}
function apply(db,b){
 const {y,c,date,kind,rows,tot}=b
 check(['arrival','applications'].includes(kind)&&/^\d{4}-\d\d-\d\d$/.test(date)&&Number.isFinite(Date.parse(date)),'日期或種類錯誤')
 let source=db.reports.find(r=>r.y===y&&r.c===c)
 const fresh=!source&&kind==='applications'&&Number.isInteger(y)&&y>116&&y<=130&&db.reports.some(r=>r.y===116&&r.c===c)
 check((source||fresh)&&c!=='test','未知招生項目')
 if(fresh)source={y,c,rows:[]}
 const reg=kind==='arrival'
 check(!reg||(Number.isInteger(y)&&y>=116&&y<=130),'正備取報到自116學年度開始支援')
 const key=y+'|'+c
 db.rounds??={'116|研究所碩博士班甄試':db.arrival}
 db.timestamps??={}
 const previous=reg?db.rounds[key]||[]:source.rows
 const id=r=>JSON.stringify(r.slice(0,reg?2:3))
 const number=x=>Number.isSafeInteger(x)&&x>=0&&x<10000000
 check(Array.isArray(rows)&&rows.length>0&&rows.length<=3000,'明細筆數不符')
 const ids=new Set()
 for(const r of rows){
 check(Array.isArray(r)&&r.length===(reg?8:6)&&r.slice(0,reg?2:3).every(x=>typeof x==='string'&&x.length<250)&&r[reg?0:1].trim()&&r.slice(reg?2:3,reg?7:6).every(number),'明細欄位或數字錯誤')
 if(reg)check(r[3]>=r[5]&&r[3]+r[4]===r[2]&&typeof r[7]==='string'&&/^(正取|備取\d+|)$/.test(r[7]),'報到狀況或缺額不符')
 check(!ids.has(id(r)),'重複系組');ids.add(id(r))
 }
 check(previous.every(r=>ids.has(id(r))),'缺少既有組別，請核對對照表')
 check(Array.isArray(tot)&&tot.length===(reg?5:3)&&tot.every((x,i)=>number(x)&&x===rows.reduce((s,r)=>s+r[i+(reg?2:3)],0)),'來源總計與明細不符')
 const stamp=kind+key
 check(date>=(db.timestamps[stamp]||db.date),'日期早於現有資料')
 check(JSON.stringify(previous)!==JSON.stringify(rows)||(y>=116&&date>(db.timestamps[stamp]||db.date)),'資料相同，不重複匯入')
 if(fresh)db.reports.push(source)
 db.timestamps[stamp]=date
 if(reg)db.rounds[key]=rows
 else Object.assign(source,{rows,tot})
 return db
}
scope.applyAdmissionBatch=apply
})(globalThis)
