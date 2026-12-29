'use strict';
(()=>{
 const target='資料庫備份',opts={mode:'readwrite'},key='tnua-auto-backup-v1';
 const panels=new Set();
 let queue=Promise.resolve(),message='';
 function show(s){
   message=s;
   for(const el of panels){
     if(!el.isConnected){panels.delete(el);continue}
     el.textContent=s;
   }
 }
 async function folder(value){
   const db=await new Promise((resolve,reject)=>{
     const req=indexedDB.open(key,1);
     req.onupgradeneeded=()=>req.result.createObjectStore('settings');
     req.onsuccess=()=>resolve(req.result);
     req.onerror=()=>reject(req.error);
   });
   try{return await new Promise((resolve,reject)=>{
     const tx=db.transaction('settings',value?'readwrite':'readonly'),store=tx.objectStore('settings');
     const req=value?store.put(value,'folder'):store.get('folder');
     tx.oncomplete=()=>resolve(req.result);
     tx.onabort=()=>reject(tx.error);
   })}finally{db.close()}
 }
 function stamp(){
   const d=new Date(),pad=n=>String(n).padStart(2,'0');
   return d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+'_'+pad(d.getHours())+pad(d.getMinutes())+pad(d.getSeconds());
 }
 async function save(dir,data){
   const base='北藝大招生完整資料庫_'+stamp();
   for(let i=0;i<1000;i++){
     const name=base+(i?'_'+i:'')+'.xlsx';
     try{await dir.getFileHandle(name);continue}catch(e){if(e.name!=='NotFoundError')throw e}
     const handle=await dir.getFileHandle(name,{create:true});
     if((await handle.getFile()).size)continue;
     const out=await handle.createWritable({mode:'exclusive'});
     try{await out.write(data);await out.close()}catch(e){await out.abort().catch(()=>{});throw e}
     const file=await handle.getFile();
     const bytes=new Uint8Array(await file.arrayBuffer());
     if(bytes.length!==data.length||!bytes.every((v,i)=>v===data[i]))throw Error('檔案寫入後核對失敗，請重新備份。');
     return name;
   }
   throw Error('同名檔案過多，請重試。');
 }
 function remember(s){
   show(s);
   try{localStorage.setItem(key,s)}catch{}
 }
 async function write(source,ask){
   const prefix=ask?'':source+'已儲存。';
   try{
     const dir=await folder();
     if(!dir)throw Error('請設定「資料庫備份」資料夾，再按立即備份。');
     if(await dir.queryPermission(opts)!=='granted'&&(!ask||await dir.requestPermission(opts)!=='granted'))throw Error('需要資料夾授權，請按立即備份。');
     show(prefix+'正在產生完整 Excel，請勿關閉網頁。');
     const data=new Uint8Array(window.buildAutoExcel());
     const name=await navigator.locks.request(key,()=>save(dir,data));
     remember(source+'｜已備份並核對 '+target+'／'+name);
   }catch(e){
     remember(prefix+'完整 Excel 尚未確認備份。'+(e.name==='NotAllowedError'?'請重新授權資料夾。':e.message));
   }
   return message;
 }
 function run(source,ask=false){
   queue=queue.then(()=>write(source,ask),()=>write(source,ask));
   return queue;
 }
 async function resolveTarget(picked){
   const name=picked.name.normalize('NFC').trim();
   if(name===target)return picked;
   const project='招生統計資料(極詳細)';
   try{
     const parent=name==='招生統計資料'?await picked.getDirectoryHandle(project):picked;
     return await parent.getDirectoryHandle(target);
   }catch(e){
     if(e.name!=='NotFoundError'&&e.name!=='TypeMismatchError')throw e;
   }
   // A display alias is safe only if both known backup files are present.
   try{
     for(const file of ['北藝大招生完整資料庫_20261224.xlsx','北藝大招生完整資料庫_20261229_125552.xlsx'])
       await picked.getFileHandle(file);
     return picked;
   }catch{
     throw Error('Edge 回傳「'+(picked.name||'未提供名稱')+'」，找不到既有的「資料庫備份」。未更改設定，也沒有建立資料夾。');
   }
 }
 function mount(host){
   const section=document.createElement('section');
   section.className='autoBackup';
   section.innerHTML='<h3>完整 Excel 自動備份</h3><p>每日報名或 EIP 更新寫入本機後，另存日期與時間命名的完整 Excel，保留既有檔案及快照。請選取 D 槽招生統計資料下的「資料庫備份」資料夾。</p><button type="button" class="btn secondary">設定備份資料夾</button> <button type="button" class="btn">立即備份</button><p role="status" aria-live="polite"></p>';
   host.append(section);
   const status=section.querySelector('[role=status]'),[pick,now]=section.querySelectorAll('button');
   status.style.cssText='font-weight:600;white-space:pre-line;overflow-wrap:anywhere';
   panels.add(status);
   const label=async()=>{
     try{
       const dir=await folder();
       if(dir&&await dir.queryPermission(opts)==='granted')pick.textContent='已設定 · 變更備份資料夾';
       else if(dir)pick.textContent='重新授權備份資料夾';
     }catch(e){show('無法讀取資料夾設定：'+e.message)}
   };
   label();
   status.textContent=message||localStorage.getItem(key)||'尚未設定資料夾。';
   pick.onclick=async()=>{
     try{
       if(!window.showDirectoryPicker)throw Error('請使用桌面版 Edge 開啟正式站。');
       show('等待 Edge 回傳資料夾，請在選擇視窗確認。');
       const picked=await window.showDirectoryPicker({id:'tnua-backups',...opts});
       show('Edge 已選取「'+picked.name+'」，正在核對資料夾。');
       const dir=await resolveTarget(picked);
       if(await dir.requestPermission(opts)!=='granted')throw Error('未取得寫入權限。');
       await folder(dir);
       const saved=await folder();
       if(!saved||!await saved.isSameEntry(dir)||await saved.queryPermission(opts)!=='granted')throw Error('無法驗證已儲存的資料夾權限。');
       await label();
       remember('已設定「'+saved.name+'」，已驗證寫入授權。下次更新成功後自動備份。');
     }catch(e){show(e.name==='AbortError'?'Edge 取消了選取，未變更設定。':'設定未完成：'+e.message)}
   };
   now.onclick=async()=>{now.disabled=true;try{await run('手動備份',true)}finally{now.disabled=false}};
 }
 window.admissionBackup={mount,run};
 mount(document.getElementById('autoBackupHost'));
})();
