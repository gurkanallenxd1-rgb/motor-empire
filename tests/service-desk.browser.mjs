// Run on an isolated opt-in build. No real player storage is used.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
const {chromium,webkit,devices}=createRequire(import.meta.url)('playwright');
import {newGame,synchronize,perform,STORAGE_KEY} from '../game.mjs?v=0.26-562';
import {encodeSave} from '../save-codec.mjs?v=0.26-562';

const root=resolve(process.argv[2]);
function seed(staff){
  let s=synchronize({...newGame(),cash:50000000},Date.now()).state;
  const b=s.branches[0];
  b.workshopLevel=2;
  b.tier=1;
  for(let i=0;i<4;i++)b.garage.push({
    id:'b'+i,name:'Yamaha MT-07',year:2022,color:'#2b4c7e',km:12000,price:180000,value:210000,
    spent:180000,condition:75,slot:i,stage:i===3?'unchecked':'inspected',faults:['yag','motor','grenaj'],damageHistory:[]
  });
  if(staff)for(const role of ['master','inspector','apprentice'])s=perform(s,'hire-worker',null,role).state;
  s.clock.paused=true;
  return encodeSave(s,{force:true});
}
async function check(browser,width,height,staff=true){
  const page=await browser.newPage({...devices['iPhone 13'],userAgent:undefined,viewport:{width,height},deviceScaleFactor:2});
  page.setDefaultTimeout(15000);
  const errors=[],modules=new Map();
  page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)});
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.hostname!=='motor.test')return route.abort();
    const file=url.pathname==='/'?'/index.html':url.pathname;
    if(file.endsWith('.mjs')&&!file.includes('/vendor/')){
      if(!modules.has(file))modules.set(file,new Set());
      modules.get(file).add(url.search);
    }
    if(file==='/favicon.ico')return route.fulfill({status:204});
    return route.fulfill({path:root+file,...(file.endsWith('.mjs')?{contentType:'text/javascript'}:{})});
  });
  await page.addInitScript(({key,raw})=>localStorage.setItem(key,raw),{key:STORAGE_KEY,raw:seed(staff)});
  try{
    await page.goto('https://motor.test/');
    await page.waitForFunction(()=>document.querySelector('#save').innerText.includes('açık'));
    await page.tap('.bottom-nav [data-page=service]');
    await page.waitForFunction(()=>window.__motorEmpireServiceStage.getSnapshot().staticCacheActive);
    const desk=page.locator('#service-desk');
    const choose=i=>page.selectOption('#service-bike','b'+i);
    const targets=async()=>assert.deepEqual(await page.evaluate(()=>[
      document.documentElement.scrollWidth>innerWidth+1,
      ...[...document.querySelectorAll('#service-page :is(button,select,summary)')].filter(e=>e.offsetWidth&&(e.offsetWidth<44||e.offsetHeight<44)).map(e=>e.textContent)
    ]),[false]);
    await targets();
    if(!staff){
      assert.match(await desk.innerText(),/Uygun usta yok/);
      await choose(3);
      assert.match(await desk.innerText(),/Uygun ekspertiz uzmanı yok/);
      assert.equal(await desk.locator('[data-action=internal-inspect]:enabled').count(),0);
      console.log(browser.browserType().name(),'missing staff PASS');
      return;
    }
    assert.match(await desk.innerText(),/Sıra dahil tahmini süre/);
    await desk.locator('.part-bulk-btn').last().tap();
    const repair=desk.locator('[data-action=internal-repair]');
    assert.deepEqual(JSON.parse(await repair.getAttribute('data-part-selections')),{motor:'used',grenaj:'used',yag:'aftermarket'});
    await repair.tap();
    await desk.locator('progress').waitFor();
    await choose(1);
    assert.match(await desk.innerText(),/usta bekleyecek/);
    await repair.tap();
    await desk.getByText(/Usta bekliyor/).first().waitFor();
    await choose(2);
    assert.match(await desk.innerText(),/lift sırasına/);
    await repair.tap();
    await desk.getByText(/Lift bekliyor/).first().waitFor();
    await choose(3);
    const css=await desk.evaluate(root=>{
      const styles=['gray','green','yellow','orange','red'].map(color=>{
        const e=document.createElement('li');
        e.className='insp-system-row insp-status--'+color;
        root.append(e);
        const cs=getComputedStyle(e),result=[cs.borderLeftColor,cs.gridTemplateColumns];
        e.remove();return result;
      });
      const packages=[...root.querySelectorAll('[data-action=internal-inspect]')].map(b=>[b.dataset.index,b.offsetHeight,b.offsetWidth]);
      return {styles,packages};
    });
    assert.deepEqual(css.styles.map(x=>x[0]),['rgb(124, 133, 129)','rgb(76, 175, 80)','rgb(224, 179, 65)','rgb(232, 122, 36)','rgb(217, 72, 72)']);
    if(width<=420)assert.ok(css.styles.every(x=>!x[1].includes(' ')));
    assert.deepEqual(css.packages.map(x=>x[0]),['basic','detailed','full']);
    assert.ok(css.packages.every(([,h,w])=>h>=44&&w>=44));
    assert.ok(modules.size>20);
    for(const [file,versions] of modules)assert.deepEqual([...versions],['?v=0.26-562'],file);
    console.log(browser.browserType().name(),width,modules.size,JSON.stringify(css));
    await desk.locator('[data-action=internal-inspect]').first().locator('..').evaluate(el=>el.scrollIntoView({block:'center'}));
    if(process.env.E2E_OUT_DIR)await desk.locator('[data-action=internal-inspect]').first().locator('..').screenshot({path:resolve(process.env.E2E_OUT_DIR,'packages-'+browser.browserType().name()+'-'+width+'.png')});
    for(const size of [{width:height,height:width},{width,height}]){
      await page.setViewportSize(size);
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
      await page.waitForFunction(w=>document.documentElement.clientWidth===w,size.width);
      await targets();
    }
    await desk.locator('[data-action=internal-inspect][data-index=detailed]').tap();
    await desk.locator('.order-detail').getByText(/Ekspertiz · Çalışıyor/).waitFor();
    await targets();
    const canvas=page.locator('#service-workshop-canvas');
    await canvas.evaluate(c=>c.scrollIntoView({block:'center'}));
    const scene=await canvas.boundingBox();
    if(process.env.E2E_OUT_DIR)await canvas.screenshot({path:resolve(process.env.E2E_OUT_DIR,browser.browserType().name()+'-'+width+'.png')});
    const cam=async()=>page.evaluate(()=>window.__motorEmpireServiceStage.getSnapshot().cam);
    const idle=()=>page.waitForFunction(()=>!window.__motorEmpireServiceStage.getSnapshot().rafActive);
    for(const sign of [-1,1]){
      await page.tap('[data-svc-cam=zoom_in]');
      await idle();
      await canvas.evaluate(c=>c.scrollIntoView({block:'center'}));
      const box=await canvas.boundingBox();
      await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
      await page.mouse.down();
      await page.mouse.move(box.x+box.width*(.5+sign*.45),box.y+box.height*(.5+sign*.45),{steps:4});
      await page.mouse.up();
      await idle();
      const {x,y,zoom}=await cam();
      assert.ok(zoom>1 && (x-960)*sign<0 && (y-540)*sign<0);
      assert.ok(Math.abs(x-960)+960/zoom<=960.01 && Math.abs(y-540)+540/zoom<=540.01);
      await page.tap('[data-svc-cam=reset]');
      await idle();
      const reset=await cam();
      assert.deepEqual([reset.x,reset.y,reset.zoom],[960,540,1]);
    }
    const lifts=await page.evaluate(()=>window.__motorEmpireServiceStage.getSnapshot().liftGeometry);
    for(const [i,l] of lifts.entries()){
      assert.ok(l.bikeScale>0 && l.bikeX>0 && l.bikeX<1920 && l.bikeY>0 && l.bikeY<1080);
      await canvas.tap({position:{x:l.bikeX*scene.width/1920,y:l.bikeY*scene.height/1080}});
      assert.match(await desk.locator('.order-detail').innerText(),new RegExp('Lift '+(i+1)));
    }
    await desk.locator('button').filter({hasText:/Lift 1/}).first().tap();
    await page.tap('#toggle-clock');
    await page.waitForFunction(()=>document.querySelector('#service-desk progress')?.value>0);
    assert.deepEqual(errors,[]);
    console.log(browser.browserType().name(),width,height,'PASS');
  }finally{await page.close()}
}
for(const type of [webkit,chromium]){
  const browser=await type.launch(type===chromium&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:{});
  try{await check(browser,390,844,false);for(const dims of [[320,568],[390,844],[844,390]])await check(browser,...dims)}
  finally{await browser.close()}
}
