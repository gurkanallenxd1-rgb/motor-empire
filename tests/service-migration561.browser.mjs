// Arguments: current transfer build, old transfer build, matching git archive directory, 55 or 56.
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {decodeSave,checksumString} from '../save-codec.mjs?v=0.26-561';
import {STORAGE_KEY} from '../game.mjs?v=0.26-561';
const [root,old,src,version]=process.argv.slice(2);
const {sample,warranty,accept,run,jobOf}=await import(src+'/tests/service-fixture.mjs');
const {synchronize,perform}=await import(src+'/game.mjs');
const {compactState}=await import(src+'/save-archive.mjs');
const {encodeSave,encodeArchiveChunk}=await import(src+'/save-codec.mjs');
const {chromium,webkit,devices}=createRequire(import.meta.url)('playwright');
const origin='https://motor.test';
function career(mode){
  let s=mode==='sold'?run(synchronize(accept(sample()),55000).state,'deliver'):warranty();
  if(mode==='refund')s=run(s,'refund');
  if(mode==='active')s=synchronize(version==='55'?s:run(s,'repair'),55001).state;
  if(mode==='sold'){assert.equal(s.cash,5008400);s.clock.paused=true;return [s,[]];}
  s.clock.paused=true;
  s.debt=7500;
  s.branches[0].garage.push({id:'stock',name:'Yamaha MT-07',year:2022,color:'#2b4c7e',km:12000,
    price:180000,value:210000,spent:180000,condition:75,slot:0,stage:'inspected',faults:['yag'],damageHistory:[]});
  s=perform(s,'internal-repair','stock',{yag:'oem'}).state;
  if(mode==='refund'){
    const a=compactState({...s,day:190}),b=compactState({...a.activeState,day:400});
    const chunks=[...a.chunks,...b.chunks];assert.equal(chunks.length,2);
    return [{...b.activeState,version:10},chunks];
  }
  return [s,[]];
}
function frame(x){
  const raw=JSON.stringify(x);
  return Buffer.byteLength(raw).toString(16).padStart(8,'0')+checksumString(raw)+raw;
}
for(const type of [chromium,webkit]){
  const browser=await type.launch(type===webkit?{}:{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  async function open(dir){
    const page=await browser.newPage({...devices['iPhone 13'],acceptDownloads:true});
    await page.route('**/*',async r=>{
      const url=new URL(r.request().url());
      if(url.origin!==origin)return r.abort();
      const path=url.pathname==='/'?'/index.html':url.pathname;
      if(path==='/favicon.ico')return r.fulfill({status:204});
      return r.fulfill({path:dir+path,...(path.endsWith('.mjs')?{contentType:'text/javascript'}:{})});
    });
    await page.goto(origin+'/transfer.html');
    return page;
  }
  try{
    for(const mode of ['sold','pending','active','refund']){
      const [s,chunks]=career(mode);
      const source=await open(old);
      await source.evaluate(({raw,records})=>new Promise((ok,fail)=>{
        const r=indexedDB.open('motor-empire-clock',2);
        r.onupgradeneeded=()=>{r.result.createObjectStore('lock');r.result.createObjectStore('archive_chunks',{keyPath:'id'});};
        r.onsuccess=()=>{
          const tx=r.result.transaction(['lock','archive_chunks'],'readwrite');
          tx.objectStore('lock').put(raw,'active-save');
          for(const row of records)tx.objectStore('archive_chunks').put(row);
          tx.oncomplete=()=>{r.result.close();ok();};tx.onabort=()=>fail(tx.error);
        };
      }),{raw:encodeSave(s,{force:true}),records:chunks.map(encodeArchiveChunk)});
      const [d]=await Promise.all([source.waitForEvent('download'),source.tap('#export')]);
      const bytes=await readFile(await d.path());await source.close();
      const p=await open(root);
      const select=async buffer=>{
        await p.setInputFiles('#file',{name:mode+'.mec',mimeType:'application/octet-stream',buffer});
        await p.waitForFunction(()=>!document.querySelector('#export').disabled);
      };
      if(mode==='sold'||mode==='refund'){
        const good=JSON.stringify(sample());
        await p.evaluate(([key,v])=>localStorage.setItem(key,v),[STORAGE_KEY,good]);
        const bad=structuredClone(s),cold=structuredClone(chunks);
        if(mode==='sold'){
          const j=jobOf(bad);
          j.status='ready';delete j.deliveredDay;delete j.warrantyEnd;
          j.posted=j.posted.filter(id=>!id.endsWith('service_income'));
          bad.ledger=bad.ledger.filter(r=>r.category!=='service_income');
        }else{
          const j=cold.flatMap(c=>c.serviceJobs??[]).find(j=>j.deliveredDay);
          j.quote.amount+=100;
          for(const r of cold.flatMap(c=>c.ledger))if(['service_income','service_refund'].includes(r.category)){
            r.amount++;r.cents+=Math.sign(r.cents)*100;
          }
        }
        await select(Buffer.from('ME-CAREER-1\n'+frame(bad)+cold.map(frame).join('')));
        assert.equal(await p.isVisible('#confirm'),false);
        assert.match(await p.innerText('#status'),/Servis finansı/);
        assert.equal(await p.evaluate(k=>localStorage.getItem(k),STORAGE_KEY),good);
      }
      await select(bytes);
      assert.equal(await p.isVisible('#confirm'),true,await p.innerText('#status'));
      const start=performance.now();
      await p.tap('#confirm');await p.waitForURL(origin+'/');
      await p.waitForFunction(()=>document.querySelector('#save').innerText.includes('açık'));
      const ms=Math.round(performance.now()-start);
      const restore=async()=>decodeSave(await p.evaluate(k=>new Promise(ok=>{
        const req=indexedDB.open('motor-empire-clock',2);
        req.onsuccess=()=>{const r=req.result.transaction('lock').objectStore('lock').get('active-save');
          r.onsuccess=()=>{req.result.close();ok(r.result??localStorage.getItem(k));};};
      }),STORAGE_KEY));
      for(let i=0;i<2;i++){
        if(i){await p.reload();await p.waitForFunction(()=>document.querySelector('#save').innerText.includes('açık'));}
        const x=await restore();
        assert.equal(x.cash,s.cash);assert.equal(x.debt,s.debt);
        assert.deepEqual(x.ledger,s.ledger);
        if(mode==='sold'){assert.equal(x.cash,5008400);if(version==='56')assert.equal(x.trade.serviceContacts[jobOf(x).customerId].visits,1);}
        else assert.equal(x.branches[0].garage[0].internalJob.remaining,s.branches[0].garage[0].internalJob.remaining);
        if(mode==='refund')assert.equal(x.archiveSummary.serviceProofs.length,2);
        else{
          assert.ok(x.branches[0].service.settled[jobOf(s).id]);
          assert.equal(jobOf(x).status,mode==='pending'?'warrantyDecision':jobOf(s).status);
          assert.equal(jobOf(x).remaining,jobOf(s).remaining);
        }
      }
      console.log(type.name(),version,mode,'PASS',bytes.length,'bytes',ms,'ms');
      await p.close();
    }
  }finally{await browser.close();}
}
