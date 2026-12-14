import {sample,accept,run,jobOf} from './service-fixture.mjs';
import {dealerCommand,getInvestmentQuote} from '../dealer-core.mjs?v=0.27-34';
import {perform,synchronize} from '../game.mjs?v=0.27-34';
import {compactState} from '../save-archive.mjs?v=0.27-34';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {decodeSave,checksumString} from '../save-codec.mjs?v=0.27-34';
import {STORAGE_KEY} from '../game.mjs?v=0.27-34';
const {chromium,webkit,devices}=createRequire(import.meta.url)('playwright');
const origin='https://motor.test';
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
    let sold=run(synchronize(accept(sample()),55000).state,'deliver');
    if(process.env.DEALER_ARCHIVE){
      const branch=sold.branches[0];
      sold=perform(sold,'dealer',undefined,dealerCommand(branch,'invest',getInvestmentQuote(branch,'showroom'))).state;
    }
    const {activeState:s,chunks}=compactState({...sold,day:500});
    s.version=10;s.clock.paused=true;
    const p=await open(process.argv[2]);
    async function select(){
      const buffer=Buffer.from('ME-CAREER-1\n'+frame(s)+chunks.map(frame).join(''));
      await p.setInputFiles('#file',{name:'finance.mec',mimeType:'application/octet-stream',buffer});
      await p.waitForFunction(()=>!document.querySelector('#export').disabled);
    }
    const restore=async()=>decodeSave(await p.evaluate(k=>new Promise(ok=>{
      const req=indexedDB.open('motor-empire-clock',2);
      req.onsuccess=()=>{const r=req.result.transaction('lock').objectStore('lock').get('active-save');
        r.onsuccess=()=>{req.result.close();ok(r.result??localStorage.getItem(k));};};
    }),STORAGE_KEY));
    await select();
    await p.tap('#confirm');await p.waitForURL(origin+'/');
    await p.waitForFunction(()=>document.querySelector('#save').innerText.includes('açık'));
    await p.tap('.bottom-nav [data-page=finance]');
    await p.selectOption('#finance-period','0');
    const report=await p.innerText('#finance-summary');
    assert.match(report,/Toplam gerçekleşen net kâr\s*\+?\s*₺?\s*8\.400/);
    await p.goto(origin+'/transfer.html');
    const good=await restore();
    assert.equal(good.cash,process.env.DEALER_ARCHIVE?4908400:5008400);
    assert.equal(good.trade.serviceContacts[jobOf(sold).customerId].visits,1);
    s.archiveSummary.dailyRollups[0][3]+=2380000;
    await select();
    assert.equal(await p.isVisible('#confirm'),false);
    assert.match(await p.innerText('#status'),/Arşiv finans/);
    assert.deepEqual(await restore(),good);
    if(process.env.DEALER_ARCHIVE){
      s.archiveSummary.dailyRollups[0][3]-=2380000;
      chunks.flatMap(c=>c.ledger).find(r=>r.dealerOp).dealerOp='dealer:1:88';
      await select();
      assert.equal(await p.isVisible('#confirm'),false);
      assert.match(await p.innerText('#status'),/Bayilik yatırım/);
      assert.deepEqual(await restore(),good);
    }
    console.log(type.name(),'PASS 8400 profit,',good.cash,'cash, 1 visit, rejected, unchanged');
  }finally{await browser.close();}
}
