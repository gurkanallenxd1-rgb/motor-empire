import {chooseWarrantyRepair} from '../customer-service.mjs?v=0.26-562';
import {sample,accept,jobOf,warranty} from './service-fixture.mjs';
import {moveService,schedule} from '../service-runtime.mjs?v=0.26-562';
// Run against the opt-in build-transfer-test directory, never a player's profile.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {newGame,perform,synchronize,assets,loadGame,STORAGE_KEY} from '../game.mjs?v=0.26-562';
import {createBuyer} from '../trade.mjs?v=0.26-562';
import {financeReport} from '../finance.mjs?v=0.26-562';
import {compactState} from '../save-archive.mjs?v=0.26-562';
import {encodeSave,decodeSave,encodeArchiveChunk,decodeArchiveChunk} from '../save-codec.mjs?v=0.26-562';

const root=process.argv[2], previous=process.argv[3], wall=1800000000000;
const {webkit,chromium,devices}=createRequire(import.meta.url)('playwright');
import {makeEmployee} from '../business.mjs?v=0.26-562';
const workshop=process.env.WORKSHOP_JOBS==='1';
const running=workshop&&!previous&&process.env.SERVICE_RUNNING==='1';
const sourceEngine=previous && workshop ? await import(previous+'/game.mjs') : {perform,newGame,synchronize};
function career(){
  let s=sourceEngine.synchronize({...sourceEngine.newGame(),cash:1200000,debt:50000,listings:[]},wall).state;
  s.branches[0].garage=[{id:'held',name:'Yamaha R25',year:2021,km:22000,price:65000,value:110000,
    province:34,stage:'ready',slot:0,spent:65000,condition:100,faults:[],damageHistory:[],color:'#3560ab',colorName:'Mavi'}];
  s=perform(s,'list-strategy','held',{strategy:'repaired',price:120000}).state;
  s.day=400;
  const bike=s.branches[0].garage[0];
  const m=createBuyer(bike,400,0,65,110000);
  m.price=100000;
  m.profile.cashBudget=100000;
  m.depositOffer={deposit:10000,days:2};
  bike.meetings=[m];
  s=sourceEngine.perform(s,'reserve-bike','held',{meetingId:m.id,deposit:10000,days:4}).state;
  if (workshop) {
    const b=s.branches[0];
    b.level=4;
    if (!previous) b.workshopLevel=5;
    b.workers=['master','master','technician','apprentice','inspector'].map((role,i)=>makeEmployee('P'+(i+1),role));
    s.employeeSequence=5;
    for(let i=1;i<=4;i++) b.garage.push({
      id:'j'+i,name:'Yamaha MT-07',year:2022,color:'#2b4c7e',km:12000,price:180000,value:210000,
      spent:180000,condition:75,slot:i,stage:i===4?'unchecked':'inspected',
      faults:['yag','motor','grenaj'],damageHistory:[],costs:{purchase:180000}
    });
    for(let i=1;i<=4;i++)s=sourceEngine.perform(s,i===4?'internal-inspect':'internal-repair','j'+i,
      previous ? undefined : {motor:'aftermarket',grenaj:'used',yag:'oem'}).state;
  }
  if(workshop&&!previous){
    const b=s.branches[0];
    const live=accept(sample(2),1);
    const claim=warranty();
    const old=jobOf(claim);
    s.ledger.push(...claim.ledger.filter(r=>r.category.startsWith('service_')));
    s.cash+=8400;
    const waiting=jobOf(live,1);
    const closed={...jobOf(sample()),id:'service:1:1:2',status:'closed',closedDay:2};
    b.service.jobs=[old,waiting,closed];
    b.service.settled=claim.branches[0].service.settled;
    b.service.customers=claim.branches[0].service.customers;
    if(running){
      assert.ok(chooseWarrantyRepair(old,s.day));
      b.workers.push(makeEmployee('P6','master'),makeEmployee('P7','master'));
      s.employeeSequence=7;
      moveService(s,b,500,schedule(b,s.day,s.cash));
      assert.equal(s.ledger.filter(r=>r.category==='service_warranty').length,1);
      assert.equal(s.ledger.filter(r=>r.category==='service_parts').length,2);
    }
    schedule(b,s.day,s.cash);
  }
  s.clock.paused=true;
  s.financeSnapshots=Array.from({length:399},(_,i)=>({day:i+1,cash:500000+i,netWorth:700000+i}));
  s.trade.customers={client:{id:'client',name:'Ece',purchases:1,visits:2,totalSpent:100000}};
  s.trade.history=[{kind:'sale',outcome:'sold',day:2,name:'Arşiv modeli',person:'Ece',price:100000,rounds:1,satisfaction:85}];
  s.pendingPayouts=[];
  for(let day=1;day<=400;day++){
    const name=day===2?'Arşiv modeli':'Motor '+day;
    const split=day===2 || day===400;
    const id='sale-'+day;
    s.sales.unshift({day,id,name,price:100000,spent:80000,branchId:1,settlementSplit:split});
    s.ledger.push({day,branchId:1,category:'sale',kind:'income',label:name+' satışı',model:name,amount:split?30000:100000});
    if(split){
      s.pendingPayouts.push({id:'p'+id,saleId:id,bankName:'Anadolu',bikeName:name,branchId:1,dueDay:day+1,amount:70000,settled:day===2});
      if(day===2) s.ledger.push({day:3,branchId:1,kind:'income',category:'bank_transfer',payoutId:'p'+id,label:'Anadolu havalesi',amount:70000});
    }
  }
  return s;
}
const source=career();
const periods=[1,30,365,0];
function verify(s){
  for(const key of ['cash','debt','depositLiabilities','day']) assert.equal(s[key],source[key]);
  assert.equal(s.trade.reputation,source.trade.reputation);
  assert.deepEqual(s.trade.customers,source.trade.customers);
  assert.equal(s.branches[0].garage.length,workshop?5:1);
  if (workshop) {
    const jobs=a=>a.branches[0].garage.slice(1).map(b=>[b.id,b.stage,b.internalJob.remaining,
      b.internalJob.order,b.internalJob.cost,b.spent,b.internalJob.partSelections,b.internalJob.failureRisk]);
    assert.deepEqual(jobs(s),jobs(source));
    const loaded=loadGame({getItem:k=>k===STORAGE_KEY?encodeSave(s,{force:true}):null});
    assert.equal(loaded.branches[0].workshopLevel,previous?1:5);
    assert.equal(loaded.branches[0].garage.filter(b=>b.internalJob?.leadWorkerId).length,previous?1:2);
    assert.deepEqual(jobs(loaded),jobs(source));
    if(!previous){
      const active=source.branches[0].service.jobs.slice(0,2);
      assert.deepEqual(s.branches[0].service.jobs,active);
      assert.deepEqual(loaded.branches[0].service.jobs,active);
      assert.equal(active[0].status,running?'warrantyWorking':'warrantyDecision');
      assert.equal(active[1].status,running?'working':'queued');
    }
    if (!previous) assert.deepEqual(jobs(s)[0][6],{motor:'aftermarket',grenaj:'used',yag:'oem'});
  }
  assert.deepEqual(s.branches[0].garage[0].reservation,source.branches[0].garage[0].reservation);
  assert.deepEqual(s.pendingPayouts.filter(p=>!p.settled),source.pendingPayouts.filter(p=>!p.settled));
  for(const period of periods){
    const report=financeReport(s,assets(s),period);
    assert.deepEqual(report.periodTotals,financeReport(source,assets(source),period).periodTotals);
    const contribution=workshop&&!previous&&period===0?8400:0;
    assert.equal(report.periodTotals.profit,(period||400)*20000+contribution-(running?16380:0));
    assert.equal(report.series.length,period||400);
    assert.ok(report.series.every(row=>Number.isFinite(row.netWorth)));
  }
}
const pack=previous?(await import(previous+'/save-archive.mjs')).compactState:compactState;
const first=pack({...source,day:190});
const second=pack({...first.activeState,day:400});
const state={...second.activeState,version:10};
const records=[...first.chunks,...second.chunks].map(encodeArchiveChunk);
assert.equal(records.length,2);
if(workshop&&!previous)assert.equal(first.chunks[0].serviceJobs[0].status,'closed');
assert.equal(pack(state).changed,false);
if (!previous) verify(loadGame({getItem:k=>k===STORAGE_KEY?encodeSave(state,{force:true}):null}));
for(const engine of ['WebKit','Chromium']){
  const browser=engine==='WebKit'?await webkit.launch():await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
  const errors=[];
  async function fresh(build=root){
    const context=await browser.newContext({...devices['iPhone 13'],acceptDownloads:true});
    const page=await context.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://motor.test/**',async route=>{
      const path=new URL(route.request().url()).pathname;
      const body=await readFile(build+(path==='/'?'/index.html':path)).catch(()=>null);
      await route.fulfill({status:body?200:404,body:body??'',contentType:path.endsWith('.mjs')?'text/javascript':path.endsWith('.css')?'text/css':'text/html'});
    });
    await page.goto('https://motor.test/transfer.html');
    return page;
  }
  try {
    const original=await fresh(previous);
    await original.evaluate(({raw,records})=>new Promise((resolve,reject)=>{
      const req=indexedDB.open('motor-empire-clock',2);
      req.onupgradeneeded=()=>{
        req.result.createObjectStore('lock').put(raw,'active-save');
        const store=req.result.createObjectStore('archive_chunks',{keyPath:'id'});
        for(const r of records) store.put(r);
      };
      req.onsuccess=()=>{req.result.close();resolve();};
      req.onerror=()=>reject(req.error);
    }),{raw:encodeSave(state,{force:true}),records});
    const [download]=await Promise.all([original.waitForEvent('download'),original.click('#export')]);
    const buffer=await readFile(await download.path());
    if (previous) {
      // Open the legacy IndexedDB career directly in the new build, without a transfer.
      const direct=await original.context().newPage();
      await direct.route('https://motor.test/**',async route=>{
        const path=new URL(route.request().url()).pathname;
        const body=await readFile(root+(path==='/'?'/index.html':path)).catch(()=>null);
        await route.fulfill({status:body?200:404,body:body??'',contentType:path.endsWith('.mjs')?'text/javascript':path.endsWith('.css')?'text/css':'text/html'});
      });
      await direct.goto('https://motor.test/');
      await direct.tap('.bottom-nav [data-page=finance]');
      await direct.getByText('+8.000.000 TL',{exact:true}).first().waitFor();
      await direct.close();
    }
    await original.context().close();
    const page=await fresh();
    assert.equal(await page.evaluate(()=>localStorage.length),0);
    assert.equal(await page.evaluate(async()=> (await indexedDB.databases()).length),0);
    await page.setInputFiles('#file',{name:'test.mec',mimeType:'application/octet-stream',buffer});
    await page.waitForFunction(()=>!document.querySelector('#preview').hidden || document.querySelector('#status').textContent.includes('korunuyor'));
    assert.ok(await page.isVisible('#confirm'),await page.textContent('#status'));
    await page.click('#confirm');
    await page.waitForURL('https://motor.test/');
    await page.waitForFunction(()=>document.querySelector('#save').innerText.includes('açık'));
    const restored=await page.evaluate(()=>new Promise((resolve,reject)=>{
      const req=indexedDB.open('motor-empire-clock',2);
      req.onsuccess=()=>{
        const tx=req.result.transaction(['lock','archive_chunks']);
        const active=tx.objectStore('lock').get('active-save');
        const all=tx.objectStore('archive_chunks').getAll();
        tx.oncomplete=()=>{req.result.close();resolve([active.result,all.result]);};
        tx.onabort=()=>reject(tx.error);
      };
    }));
    verify(decodeSave(restored[0]));
    assert.equal(restored[1].length,records.length);
    for(const rec of records) assert.deepEqual(decodeArchiveChunk(restored[1].find(r=>r.id===rec.id)),decodeArchiveChunk(rec));
    if (workshop) {
      await page.tap('.bottom-nav [data-page=service]');
      await page.waitForFunction(()=>window.__motorEmpireServiceStage?.getSnapshot()?.staticCacheActive);
      const snap=await page.evaluate(()=>window.__motorEmpireServiceStage.getSnapshot());
      assert.equal(snap.activeLevel,previous?1:5);
      assert.equal(snap.liveAllocation.workingCount,running?4:previous?1:2);
      console.log(engine,snap.activeLevel,snap.liveAllocation);
    }
    await page.tap('.bottom-nav [data-page=finance]');
    await page.tap('.sale-finance details:nth-of-type(2) summary');
    await page.getByText(/Gün 3 · Anadolu · Arşiv modeli/).waitFor();
    await page.tap('.sale-finance details:first-of-type summary');
    assert.match(await page.innerText('#payout-due'),/Gün 401/);
    await page.selectOption('#finance-period','0');
    assert.match(await page.innerText('#finance-summary'),running?/7\.992\.020 TL/:workshop&&!previous?/8\.008\.400 TL/:/8\.000\.000 TL/);
    assert.match(await page.innerText('#finance-period-summary'),workshop&&!previous?/39\.963\.800 TL/:/39\.940\.000 TL/);
    if(workshop&&!previous){
      // Gross inflow includes 23,800 TL. Profit includes only 23,800 minus 15,400 TL.
      assert.match(await page.innerText('#finance-period-summary'),running?/Nakit çıkışı\s+69\.510 TL/:/Nakit çıkışı\s+53\.130 TL/);
      await page.tap('#service-accounts summary');
      await page.locator('#service-accounts h4').last().waitFor();
      assert.match(await page.innerText('#service-accounts'),running?/7\.980/:/8\.400/);
    }
    await page.tap('#chart-panel summary');
    const chart=page.locator('.finance-chart').filter({hasText:'Net servet gelişimi'});
    await chart.locator('input').evaluate(el=>{el.value='99';el.dispatchEvent(new Event('input'));});
    assert.match(await chart.locator('output').innerText(),/Gün 100.*700.099 TL/);
    await page.tap('details:has(#sales) > summary');
    for(let i=0;i<14 && await page.isVisible('#more-finance-archives');i++) await page.click('#more-finance-archives');
    assert.equal(await page.locator('#sales > *').count(),400);
    assert.match(await page.innerText('#sales'),/Arşiv modeli/);
    assert.match(await page.innerText('#trade-history'),/Ece/);
    assert.deepEqual(errors,[]);
    console.log(engine,'fresh .mec OK',buffer.length,'bytes / 2 chunks / 400 sales / 399 snapshots / pending+paid / reservation / 1,30,365,all');
  } finally {await browser.close();}
}
