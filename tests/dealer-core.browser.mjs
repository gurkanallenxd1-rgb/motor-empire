// Synthetic, same-origin pages. Clock jumps run through the actual ticker.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {sample} from './service-fixture.mjs';
import {STORAGE_KEY} from '../game.mjs?v=0.27-34';
import {encodeSave} from '../save-codec.mjs?v=0.27-34';
const {chromium,webkit,devices}=createRequire(import.meta.url)('playwright');
const root=resolve(process.argv[2]);
for(const type of [webkit,chromium]){
  const browser=await type.launch(type===chromium?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:{});
  try{
    for(const [width,height] of [[390,844]]){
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
        await p.tap('.bottom-nav [data-page=business]');
        return p;
      }
      const a=await enter(),b=await enter();
      const invest=p=>p.locator('.dealer-panel button').filter({hasText:'Showroom 2'});
      // Keep the exact quoted command even if storage sync replaces the other tab's button.
      const [left,right]=await Promise.all([invest(a).getAttribute('data-index'),invest(b).getAttribute('data-index')]);
      assert.equal(left,right);
      const submit=p=>p.evaluate(index=>{
        const button=document.createElement('button');
        Object.assign(button.dataset,{action:'dealer',id:'1',index});
        document.body.append(button);button.click();button.remove();
      },left);
      await Promise.all([submit(a),submit(b)]);
      await a.getByText('Showroom S2 · Depo D0').waitFor();
      const check=await enter();
      await check.locator('.dealer-panel h4').first().waitFor();
      assert.match(await check.innerText('.dealer-panel'),/Showroom S2 · Depo D0/);
      const read=()=>check.evaluate(key=>localStorage.getItem(key),STORAGE_KEY);
      const {decodeSave}=await import('../save-codec.mjs?v=0.27-34');
      const s=decodeSave(await read());
      assert.equal(s.cash,4900000);assert.equal(s.ledger.filter(r=>r.dealerOp).length,1);
      await check.locator('.dealer-panel button').filter({hasText:'Depo 1'}).click();
      await check.getByText('Showroom S2 · Depo D1').waitFor();
      await check.getByRole('button',{name:/Transfer için yer ayır/}).click();
      await check.getByRole('button',{name:'Son ayrılan yeri bırak'}).click();
      await check.getByRole('button',{name:'Son ayrılan yeri bırak'}).waitFor({state:'detached'});
      await check.locator('.dealer-panel select').selectOption('Honda');
      for(const label of ['Başvur','Onayla','Etkinleştir','Askıya al','Devam ettir'])
        await check.getByRole('button',{name:label,exact:true}).click();
      await check.locator('.dealer-panel select option:checked').filter({hasText:'Honda · Aktif'}).waitFor({state:'attached'});
      await check.tap('.bottom-nav [data-page=garage]');
      await check.locator('#garage-stock-summary').waitFor();
      assert.match(await check.innerText('#garage-stock-summary'),/Kapasite 7/);
      assert.deepEqual(errors,[]);
      console.log(type.name(),process.env.IDB_ONLY?'IDB':'default','PASS two tabs, single charge, warehouse, contract, garage');
      await context.close();
    }
  }finally{await browser.close();}
}
