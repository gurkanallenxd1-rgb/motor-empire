// node tests/workshop-safety.browser.mjs /path/to/opt-in-build [lifecycle|perf|screens|parts]
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {newGame,synchronize,perform,STORAGE_KEY} from '../game.mjs?v=0.26-561';
import {encodeSave} from '../save-codec.mjs?v=0.26-561';
const {chromium,webkit,devices}=createRequire(import.meta.url)('playwright');
const root=resolve(process.argv[2]),mode=process.argv[3] ?? 'lifecycle';
const capacity=[0,1,2,3,5,8],wall=1800000000000;
function fixture(level,three=false,parts=false){
  let s=synchronize({...newGame(),cash:50000000},wall).state;
  const run=(...args)=>{s=perform(s,...args).state};
  if(three)for(const province of [17,6])run('open-office',null,{province,tier:4});
  for(const {id} of s.branches){
    const b=s.branches[id-1],l=id===1?level:id===2?3:5;
    b.level=4;
    if(parts)b.tier=1;
    b.workshopLevel=l;
    for(let i=0;i<capacity[l];i++)b.garage.push({
      id:id+'-'+i,name:'Yamaha MT-07',year:2022,color:'#2b4c7e',km:12000,price:180000,value:210000,
      spent:180000,condition:75,slot:i,stage:'inspected',faults:['yag','motor','grenaj'],damageHistory:[]
    });
    for(let i=0;i<capacity[l];i++)run('hire-worker',null,'master',id);
    run('hire-worker',null,'technician',id);
    if(!parts)for(const bike of b.garage)run('internal-repair',bike.id,{motor:'aftermarket',grenaj:'used',yag:'oem'},id);
  }
  s.clock.paused=true;
  return encodeSave(s,{force:true});
}
async function exercise(browser,level,scenario){
  const page=await browser.newPage({...devices['iPhone 13'],userAgent:undefined,viewport:{width:390,height:844},deviceScaleFactor:2});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  let resume,notify,manifest=0,failed=0;
  const gate=new Promise(r=>resume=r),seen=new Promise(r=>notify=r);
  await page.route('**/*',route=>{
    const url=new URL(route.request().url()),file=url.pathname==='/'?'/index.html':url.pathname;
    if(url.hostname!=='motor.test')return route.abort();
    if(file==='/favicon.ico')return route.fulfill({status:204});
    if(file.endsWith('design_manifest.json')){
      manifest++;
      notify();
      if(scenario==='retry' && manifest===1)return route.fulfill({status:503});
      if(scenario==='late')return gate.then(()=>route.fulfill({path:root+file}));
    }
    if(scenario==='image' && file.includes('level1_clean_bg') && failed++===0)return route.fulfill({status:503});
    if(scenario==='mixed' && file==='/business.mjs' && url.search!=='?v=0.26-561')return route.fulfill({body:'export const old=true;',contentType:'text/javascript'});
    return route.fulfill({path:root+file,...(file.endsWith('.mjs')?{contentType:'text/javascript'}:{})});
  });
  await page.addInitScript(({key,raw})=>localStorage.setItem(key,raw),{key:STORAGE_KEY,raw:fixture(level,scenario==='switch',scenario==='parts')});
  const nav=name=>page.tap('.bottom-nav [data-page='+name+']');
  const snap=()=>page.evaluate(()=>window.__motorEmpireServiceStage.getSnapshot());
  const ready=async lvl=>page.waitForFunction(l=>{
    const s=window.__motorEmpireServiceStage.getSnapshot();
    return s.staticCacheActive&&s.activeLevel===l&&!s.missingAssets&&s.liveAllocation.workingCount===s.liftGeometry.length;
  },lvl);
  const clear=async()=>{
    const s=await snap();
    assert.deepEqual([s.loadedAssetCount,s.bikeSpriteCacheCount,s.staticCacheActive,s.rafActive],[0,0,false,false]);
  };
  try{
    await page.goto('https://motor.test/');
    await page.waitForFunction(()=>document.querySelector('#save').innerText.includes('açık'));
    if (scenario==='parts') {
      await nav('garage');
      const button=page.locator('[data-action=internal-repair]').first();
      await button.waitFor();
      const selections=async()=>JSON.parse(await button.getAttribute('data-part-selections'));
      assert.deepEqual(await selections(),{motor:'oem',yag:'oem',grenaj:'oem'});
      await page.tap('.part-bulk-btn:nth-child(3)');
      assert.deepEqual(await selections(),{motor:'used',yag:'aftermarket',grenaj:'used'});
      await page.locator('.part-select').first().selectOption('oem');
      assert.deepEqual(await selections(),{motor:'used',yag:'oem',grenaj:'used'});
      await button.tap();
      await button.waitFor({state:'detached'});
      await nav('business');
      await page.locator('[data-action=upgrade-workshop]').first().tap();
      await page.waitForSelector('[data-action=upgrade-workshop][data-index="3"]',{state:'attached'});
      await nav('service');
      await page.waitForFunction(()=>window.__motorEmpireServiceStage.getSnapshot().activeLevel===2 && window.__motorEmpireServiceStage.getSnapshot().staticCacheActive);
      const s=await snap();
      assert.equal(s.liveAllocation.workingCount,1);
      assert.equal(s.activeLevel,2);
      assert.deepEqual(errors,[]);
      console.log(browser.browserType().name(),'bulk, single, repair, upgrade PASS');
      return;
    }
    const t=performance.now();
    await nav('service');
    if(scenario==='late'){
      await seen;
      await nav('home');
      resume();
      await page.waitForTimeout(800);
      await clear();
      await nav('service');
    }
    if(scenario==='retry'){
      await page.getByText(/Atölye yüklenemedi/).waitFor();
      await nav('home');await nav('service');
    }
    await ready(level);
    const open=Math.round(performance.now()-t);
    if(scenario==='retry')assert.equal(manifest,2);
    if(scenario==='image')assert.ok(failed>=2);
    if(scenario==='switch'){
      for(let i=0;i<6;i++){
        await page.evaluate(()=>{
          const select=document.querySelector('#branch');
          for(const id of [3,1,2,3,2,1,3]){
            select.value=String(id);
            select.dispatchEvent(new Event('change'));
          }
        });
        await ready(5);
        await page.waitForTimeout(180);
        const s=await snap();
        assert.ok(s.viewModel.lifts.every(l=>l.bikeId.startsWith('3-')));
        assert.ok(s.bikeSpriteCacheCount<=8);
        await nav('home');await clear();
        await page.selectOption('#branch','1');
        await nav('service');await ready(1);
      }
    }
    await page.waitForFunction(()=>!window.__motorEmpireServiceStage.getSnapshot().rafActive);
    const active=await snap();
    assert.equal(active.viewModel.lifts.filter(l=>l.activeWorking).length,capacity[level]);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
    let stats={};
    if(scenario==='perf'){
      stats=await page.evaluate(async()=>{
        const stage=window.__motorEmpireServiceStage;
        const samples=[];
        for(let i=0;i<4;i++){
          const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
          let previous=await frame();
          stage.zoomBy(i%2?-.3:.3);
          for(let k=0;k<120;k++){
            const now=await frame();
            samples.push(now-previous);
            previous=now;
            if(!stage.getSnapshot().rafActive)break;
          }
        }
        samples.sort((a,b)=>a-b);
        return {count:samples.length,median:samples[Math.floor(samples.length*.5)],p95:samples[Math.floor(samples.length*.95)],heap:performance.memory?.usedJSHeapSize};
      });
    }
    if(scenario==='screens')await page.screenshot({path:resolve(process.env.E2E_OUT_DIR,browser.browserType().name()+'-level'+level+'.png')});
    await nav('home');await clear();
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({engine:browser.browserType().name(),level,scenario,open,active:active.liveAllocation.workingCount,assets:active.loadedAssetCount,sprites:active.bikeSpriteCacheCount,...stats}));
  } finally {resume();await page.close()}
}
for(const type of [webkit,chromium]){
  const browser=await type.launch(type===chromium&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:{});
  try{
    if(mode==='parts')await exercise(browser,1,mode);
    else if(mode==='lifecycle')for(const name of ['late','retry','image','mixed','switch'])await exercise(browser,1,name);
    else for(let level=1;level<=5;level++)await exercise(browser,level,mode);
  } finally{await browser.close()}
}
