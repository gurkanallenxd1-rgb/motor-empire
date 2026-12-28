import {serviceAudit} from '../service-audit.mjs?v=0.27-4431';
import {readStoredSave,saveGame} from '../game.mjs?v=0.27-4431';
import {checksumString,encodeSave} from '../save-codec.mjs?v=0.27-431';
import {decodeSaveFile,validateSaveFile,MAX_SAVE_FILE} from './save-files.mjs?v=0.27-4431';

const magic='ME-CAREER-1\n';
const backupKey='manual-before-import';
const check=ok=>{if(!ok) throw Error('Eksik veya bozuk kayıt. Mevcut kariyer korunuyor.');};
const idsOf=state=>state.archiveSummary?.chunkIds ?? [];
function frame(raw) {
  const body=new Blob([raw]);
  return new Blob([body.size.toString(16).padStart(8,'0'),checksumString(raw),body]);
}

// Read one framed payload at a time, retaining only compressed archive records.
async function inspect(file) {
  let offset=magic.length;
  async function next(){
    const header=await file.slice(offset,offset+16).text();
    check(/^[0-9a-f]{16}$/.test(header));
    const n=parseInt(header.slice(0,8),16);
    offset+=16;
    check(n>0 && n<=MAX_SAVE_FILE && offset+n<=file.size);
    const raw=await file.slice(offset,offset+n).text();
    offset+=n;
    check(checksumString(raw)===header.slice(8));
    return raw;
  }
  const packed=await file.slice(0,offset).text()===magic;
  check(packed || file.size<=MAX_SAVE_FILE);
  const input=decodeSaveFile(packed ? await next() : await file.text());
  const state=validateSaveFile(input,{completeArchive:packed});
  const ids=idsOf(state), records=[];
  check((packed || !ids.length) && new Set(ids).size===ids.length);
  let sales=0,snapshots=0,paidCents=0;
  const paid=new Set();
  const audit=serviceAudit(state);
  const live=new Set((state.pendingPayouts??[]).map(p=>p.saleId??p.id));
  for(const id of ids){
    const payload=await next(),chunk=decodeSaveFile(payload);
    check(typeof id==='string' && chunk.id===id && ['sales','ledger','reviews','tradeHistory'].every(k=>Array.isArray(chunk[k])));
    audit.read(chunk);
    sales+=chunk.sales.length;
    check(Array.isArray(chunk.settledPayouts??[]) && Array.isArray(chunk.financeSnapshots??[]));
    for(const payout of chunk.settledPayouts??[]){
      const key=payout?.saleId??payout?.id;
      check(typeof key==='string' && !live.has(key) && !paid.has(key) && payout.settled===true &&
        Number.isFinite(payout.amount) && payout.amount>0 && Number.isSafeInteger(payout.dueDay));
      paid.add(key);
      paidCents+=Math.round(payout.amount*100);
    }
    for(const point of chunk.financeSnapshots??[]){
      check(Number.isSafeInteger(point?.day) && point.day>0 && point.day<state.day && Number.isFinite(point.netWorth));
      snapshots++;
    }
    records.push({id,minDay:chunk.minDay,maxDay:chunk.maxDay,payload,checksum:checksumString(payload)});
  }
  check((!packed || offset===file.size) && sales===(state.archiveSummary?.salesRecords??0));
  audit.finish();
  const summary=state.archiveSummary;
  check((summary?.settledPayoutsCount??paid.size)===paid.size &&
    (summary?.settledPayoutsAmountCents??paidCents)===paidCents &&
    (summary?.archivedSnapshotsCount??snapshots)===snapshots);
  return {state,records};
}

// Use the game's existing database and lock. No game process runs on this page.
function transfer(mode,candidate){
  const run=()=>new Promise((resolve,reject)=>{
    const req=indexedDB.open('motor-empire-clock',2);
    req.onupgradeneeded=()=>{
      const db=req.result;
      if(!db.objectStoreNames.contains('lock')) db.createObjectStore('lock');
      if(!db.objectStoreNames.contains('archive_chunks')) db.createObjectStore('archive_chunks',{keyPath:'id'});
    };
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db=req.result;
      const tx=db.transaction(['lock','archive_chunks'],candidate?'readwrite':'readonly');
      const saves=tx.objectStore('lock'), chunks=tx.objectStore('archive_chunks');
      let result,failure,local;
      tx.oncomplete=()=>{
        db.close();
        try {
          // Keep small local saves in their original store, after the backup commits.
          if(local) saveGame(localStorage,local);
          resolve(result);
        } catch(error){reject(error);}
      };
      tx.onabort=()=>{db.close();reject(failure??tx.error);};
      function read(store,key,callback){
        const get=store.get(key);
        get.onsuccess=()=>{
          try { callback(get.result); }
          catch(error){failure=error;tx.abort();}
        };
      }
      const backup=mode==='backup';
      read(saves,backup?backupKey:'active-save',active=>{
        if(backup && !active) throw Error('Henüz içe aktarma yedeği yok.');
        const raw=active??readStoredSave(localStorage).raw;
        if(!raw && !candidate) throw Error('Kayıt bulunamadı.');
        const current=raw ? decodeSaveFile(raw) : null;
        const parts=candidate ? [] : [magic,frame(raw)];
        if(candidate && raw){
          saves.delete(IDBKeyRange.bound(backupKey+':',backupKey+':\uffff'));
          saves.put(raw,backupKey);
        }
        const ids=idsOf(current??{});
        let i=0;
        function advance(){
          if(i<ids.length){
            const id=ids[i++];
            return read(backup?saves:chunks,backup?backupKey+':'+id:id,row=>{
              check(row?.id===id && checksumString(row.payload)===row.checksum);
              if(candidate) saves.put(row,backupKey+':'+id);
              else parts.push(frame(row.payload));
              advance();
            });
          }
          if(!candidate){result=new Blob(parts,{type:'application/octet-stream'});return;}
          const {state,records}=candidate;
          if(state.clock) state.clock={...state.clock,wall:Date.now(),
            revision:Math.max(current?.clock?.revision??0,state.clock.revision??0)+1};
          if(active==null && state.version===9 && !records.length && !ids.length){
            local=state;
            return;
          }
          for(const record of records) chunks.put(record);
          // A stale fallback could point at newly replaced chunk IDs.
          saves.delete('last-good');
          saves.put(encodeSave(state,{force:true}),'active-save');
        }
        advance();
      });
    };
  });
  return navigator.locks ? navigator.locks.request('motor-empire-game',run) : run();
}

const el=id=>document.getElementById(id);
let pending,url;
function clear(){pending=null;el('preview').hidden=true;}
async function perform(task){
  clear();
  el('status').textContent='İşleniyor…';
  const buttons=document.querySelectorAll('button');
  buttons.forEach(b=>b.disabled=true);
  try {el('status').textContent=await task();}
  catch(error){el('status').textContent=error.name==='QuotaExceededError'?
    'Depolama alanı yetersiz. Önceki kayıt korundu.':error.message;}
  finally{buttons.forEach(b=>b.disabled=false);}
}
let prepared;
function resetFile(){
  if(url) URL.revokeObjectURL(url);
  url=null;prepared=null;
  el('share').hidden=el('download').hidden=true;
  el('download').removeAttribute('href');
}
el('share').onclick=async()=>{
  if(!prepared)return;
  try{await navigator.share({files:[prepared]});}
  catch(error){if(error.name!=='AbortError')el('status').textContent='Paylaşım açılamadı. Hazır dosyayı indir bağlantısını kullan.';}
};
for(const mode of ['export','backup']) el(mode).onclick=()=>perform(async()=>{
  resetFile();
  const blob=await transfer(mode);
  url=URL.createObjectURL(blob);
  const a=el('download');
  a.href=url;
  a.download='motor-empire-'+(mode==='backup'?'yedek':'kariyer')+'-'+Date.now()+'.mec';
  prepared=new File([blob],a.download,{type:blob.type});
  a.hidden=false;
  a.textContent=(mode==='backup'?'Önceki kariyeri':'Mevcut kariyeri')+' indir (.mec)';
  el('share').hidden=!(navigator.share&&navigator.canShare?.({files:[prepared]}));
  a.click();
  return 'Dosya hazır. İndirilenler klasörünü kontrol et.';
});
el('choose').onclick=()=>{clear();el('file').click();};
el('file').onchange=()=>{
  const file=el('file').files[0];
  el('file').value='';
  if(file) perform(async()=>{
    pending=await inspect(file);
    const s=pending.state;
    el('summary').textContent='Gün '+s.day+' · '+s.cash.toLocaleString('tr-TR')+' TL · '+s.branches.length+
      ' şube · '+(s.sales.length+(s.archiveSummary?.salesRecords??0))+' satış';
    el('preview').hidden=false;
    return '';
  });
};
el('cancel').onclick=clear;
el('confirm').onclick=()=>{
  const candidate=pending;
  if(candidate) perform(async()=>{
    await transfer('import',candidate);
    location.replace('./');
    return 'Kayıt yüklendi.';
  });
};
