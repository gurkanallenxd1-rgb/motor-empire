import {legacyFinanceReader} from '../save-archive.mjs?v=0.26-550';
import {readStoredSave,saveGame} from '../game.mjs?v=0.26-550';
import {checksumString,encodeSave} from '../save-codec.mjs';
import {decodeSaveFile,validateSaveFile,MAX_SAVE_FILE} from './save-files.mjs?v=0.26-550';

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
  const reader=legacyFinanceReader(state.archiveSummary);
  let sales=0,snapshots=0,paidCents=0;
  const paid=new Set();
  // Validate both sides even when parts and handover live in separate archive chunks.
  const orders=new Set(),expected=new Map(),posted=new Map();
  function collectJobs(jobs,archived=false){
    check(Array.isArray(jobs));
    for(const job of jobs){
      check(typeof job?.id==='string'&&!orders.has(job.id));
      orders.add(job.id);
      if(archived)check(job.status==='closed'||(job.status==='delivered'&&job.warrantyEnd<state.day&&(!job.claim||job.claim.resolvedDay)));
      const amounts={service_parts:-job.quote?.cost,service_income:job.quote?.amount,
        service_refund:-job.quote?.amount,service_warranty:-job.claim?.cost};
      for(const key of job.posted??[]){
        const category=key.slice(job.id.length+1);
        check(key===job.id+':'+category&&Number.isSafeInteger(amounts[category])&&!expected.has(key));
        expected.set(key,amounts[category]);
      }
    }
  }
  function collectEntries(rows){
    for(const r of rows)if(r.category?.startsWith('service_')){
      check(r.id===r.jobId+':'+r.category&&r.jobId.startsWith('service:'+r.branchId+':')&&!posted.has(r.id)
        &&Number.isSafeInteger(r.cents)&&r.amount===Math.abs(r.cents)/100&&r.kind===(r.cents>0?'income':'expense'));
      posted.set(r.id,r.cents);
    }
  }
  for(const b of state.branches)collectJobs(b.service?.jobs??[]);
  collectEntries(state.ledger);
  const live=new Set((state.pendingPayouts??[]).map(p=>p.saleId??p.id));
  for(const id of ids){
    const payload=await next(),chunk=decodeSaveFile(payload);
    check(typeof id==='string' && chunk.id===id && ['sales','ledger','reviews','tradeHistory'].every(k=>Array.isArray(chunk[k])));
    collectJobs(chunk.serviceJobs??[],true);
    collectEntries(chunk.ledger);
    reader?.read(chunk);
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
  check(expected.size===posted.size);
  for(const [key,cents] of expected)check(posted.get(key)===cents);
  const summary=state.archiveSummary;
  check((summary?.settledPayoutsCount??paid.size)===paid.size &&
    (summary?.settledPayoutsAmountCents??paidCents)===paidCents &&
    (summary?.archivedSnapshotsCount??snapshots)===snapshots);
  if (reader) state.archiveSummary=reader.finish();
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
for(const mode of ['export','backup']) el(mode).onclick=()=>perform(async()=>{
  const blob=await transfer(mode);
  if(url) URL.revokeObjectURL(url);
  url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;
  a.download='motor-empire-'+(mode==='backup'?'yedek':'kariyer')+'-'+Date.now()+'.mec';
  document.body.append(a);a.click();a.remove();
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
