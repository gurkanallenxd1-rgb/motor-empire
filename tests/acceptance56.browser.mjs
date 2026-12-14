// Test-only profiles, no network.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {warranty} from './service-fixture.mjs';
import {STORAGE_KEY} from '../game.mjs?v=0.26-561';
import {checksumString} from '../save-codec.mjs?v=0.26-561';
import {createEmptyArchiveSummary} from '../save-archive.mjs?v=0.26-561';
const {chromium,webkit,devices}=createRequire(import.meta.url)('playwright');
const root=resolve(process.argv[2]),out=process.env.E2E_OUT_DIR;
function frame(obj){
  const raw=JSON.stringify(obj);
  return Buffer.byteLength(raw).toString(16).padStart(8,'0')+checksumString(raw)+raw;
}
for(const engine of [webkit,chromium]){
  const browser=await engine.launch(engine===webkit?{}:{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    for(const [width,height] of [[320,568],[390,844],[844,390]]){
      const p=await browser.newPage({...devices['iPhone 13'],viewport:{width,height},deviceScaleFactor:1});
      const seed=warranty();seed.clock.paused=true;
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      await p.route('**/*',r=>{
        const u=new URL(r.request().url());
        if(u.hostname!=='motor.test')return r.abort();
        if(u.pathname==='/favicon.ico')return r.fulfill({status:204});
        return r.fulfill({path:root+(u.pathname==='/'?'/index.html':u.pathname),...(u.pathname.endsWith('.mjs')?{contentType:'text/javascript'}:{})});
      });
      await p.addInitScript(({key,s})=>{
        if(location.origin==='https://motor.test'&&!localStorage.getItem(key))localStorage.setItem(key,s);
      },{key:STORAGE_KEY,s:JSON.stringify(seed)});
      const nav=key=>p.tap('.bottom-nav [data-page='+key+']');
      async function panel(id){
        const loc=p.locator('#service-'+id);
        await loc.evaluate(el=>el.scrollIntoView({block:'center'}));
        const bad=await loc.evaluate(el=>[...el.querySelectorAll('summary,button,select')].some(e=>e.offsetWidth&&(e.offsetWidth<44||e.offsetHeight<44))||document.documentElement.scrollWidth>innerWidth+1);
        assert.equal(bad,false,id);
        if(out)await p.screenshot({path:resolve(out,[engine.name(),width,id].join('-')+'.png')});
      }
      await p.goto('https://motor.test/');
      await p.waitForFunction(()=>document.querySelector('#save').textContent.includes('açık'));
      await nav('service');
      await p.selectOption('[aria-label="İş önceliği"]','customer');
      await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).branches[0].service.priority==='customer',STORAGE_KEY);
      await p.tap('#service-orders summary');
      await p.locator('[data-order=repair]').waitFor();
      await panel('orders');
      await p.tap(width===390?'[data-order=refund]':'[data-order=repair]');
      await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).branches[0].service.jobs[0].status!=='warrantyDecision',STORAGE_KEY);
      await nav('finance');await p.tap('#service-accounts summary');
      await p.locator('#service-accounts h4').first().waitFor();await panel('accounts');
      await nav('home');await p.tap('[data-page=gallery-profile]');await p.tap('#gallery-show-customers');await p.tap('#service-crm summary');
      await p.locator('#service-crm p').first().waitFor();await panel('crm');
      assert.doesNotMatch(await p.innerText('#service-crm'),/service:/);
      const raw=()=>p.evaluate(k=>localStorage.getItem(k),STORAGE_KEY);
      const before=await raw();
      if(width===390){
        const duplicate=seed.ledger.find(e=>e.category==='service_income');
        assert.equal(duplicate.amount,23800);
        const chunk={id:'bad',sales:[],reviews:[],tradeHistory:[],ledger:[duplicate]};
        seed.version=10;seed.archiveSummary={...createEmptyArchiveSummary(),chunkIds:['bad']};
        await p.goto('https://motor.test/transfer.html');
        await p.setInputFiles('#file',{name:'duplicate.mec',mimeType:'application/octet-stream',
          buffer:Buffer.from('ME-CAREER-1\n'+frame(seed)+frame(chunk))});
        await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('Servis finansı'));
        assert.ok(!await p.isVisible('#confirm'));assert.equal(await raw(),before);
      }
      assert.deepEqual(errors,[]);
      console.log(engine.name(),width,'PASS',width===390?'refund + forged archive rejected':'repair');
      await p.close();
    }
  } finally {await browser.close();}
}
