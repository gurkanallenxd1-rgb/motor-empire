// Synthetic, same-origin pages. Clock jumps run through the actual ticker.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {sample} from './service-fixture.mjs';
import {STORAGE_KEY} from '../game.mjs?v=0.26-562';
import {encodeSave} from '../save-codec.mjs?v=0.26-562';
const {chromium,webkit,devices}=createRequire(import.meta.url)('playwright');
const root=resolve(process.argv[2]);
for(const type of [webkit,chromium]){
  const browser=await type.launch(type===chromium?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:{});
  try{
    for(const [width,height] of [[320,568],[390,844],[844,390]]){
      const context=await browser.newContext({...devices['iPhone 13'],viewport:{width,height},deviceScaleFactor:1});
      if(process.env.IDB_ONLY)await context.addInitScript(()=>Object.defineProperty(navigator,'locks',{value:undefined}));
      const errors=[];
      context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
      await context.route('**/*',route=>{
        const u=new URL(route.request().url());
        if(u.hostname!=='motor.test')return route.abort();
        if(u.pathname==='/favicon.ico')return route.fulfill({status:204});
        return route.fulfill({path:root+(u.pathname==='/'?'/index.html':u.pathname),...(u.pathname.endsWith('.mjs')?{contentType:'text/javascript'}:{})});
      });
      await context.addInitScript(({key,raw})=>{
        if(location.origin!=='https://motor.test')return;
        if(!localStorage.getItem(key))localStorage.setItem(key,raw);
        window.wall=0; Date.now=()=>window.wall;
      },{key:STORAGE_KEY,raw:encodeSave(sample())});
      async function enter(){
        const p=await context.newPage();
        await p.goto('https://motor.test/');
        await p.waitForFunction(()=>document.querySelector('#save').innerText.includes('açık'));
        await p.tap('.bottom-nav [data-page=service]');
        return p;
      }
      const page=await enter();
      assert.equal(await page.evaluate(()=>!!navigator.locks?.request),!process.env.IDB_ONLY);
      async function open(p,key){
        const section=p.locator('#service-orders details').filter({has:p.locator('summary').filter({hasText:key})}).first();
        await section.waitFor({state:'attached'});
        if(!await section.evaluate(d=>d.open))await section.locator('summary').first().tap();
      }
      const tap=async name=>{
        const btn=page.locator('[data-order='+name+']');
        await btn.waitFor();
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
        assert.ok((await btn.boundingBox()).height>=44);
        await btn.tap();
      };
      await open(page,'Talepler');await tap('book');
      await open(page,'Randevular');await tap('check');
      await open(page,'Teklifler');await tap('quote');await tap('decide');
      await page.waitForFunction(()=>document.querySelector('#service-desk progress'));
      await page.evaluate(()=>window.wall=2000);
      await page.waitForFunction(()=>document.querySelector('#service-desk progress')?.value>0);
      assert.match(await page.innerText('#service-desk'),/Müşteri/);
      assert.equal(await page.evaluate(()=>window.__motorEmpireServiceStage.getSnapshot().liveAllocation.workingCount),1);
      await page.evaluate(()=>window.wall=55000);
      await open(page,'Teslimatlar');
      const other=await enter();
      await open(other,'Teslimatlar');
      await Promise.all([page,other].map(p=>p.locator('[data-order=deliver]').evaluate(el=>el.click())));
      await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).branches[0].service.customers.length===1,STORAGE_KEY);
      await page.reload();
      const result=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),STORAGE_KEY);
      assert.equal(result.ledger.filter(l=>l.category==='service_income').length,1);
      assert.equal(result.ledger.filter(l=>l.category==='service_parts').length,1);
      assert.equal(result.cash,5008400);
      assert.equal(result.branches[0].garage.length,0);
      await page.tap('.bottom-nav [data-page=finance]');
      await page.tap('#service-accounts summary');
      await page.locator('#service-accounts h4').first().waitFor();
      assert.match(await page.innerText('#service-accounts'),/8\.400/);
      assert.deepEqual(errors,[]);
      console.log(type.name(),width,height,'quote, lift, dual-tab handover, finance PASS');
      await context.close();
    }
  }finally{await browser.close();}
}
