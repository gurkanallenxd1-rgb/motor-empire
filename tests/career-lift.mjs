import assert from 'node:assert/strict';
export async function career(page,url,engine){
  const setup=url.replace('index.html','setup.html');
  await page.goto(setup);
  const proof=async advance=>page.evaluate(async advance=>{
    const {loadGame,saveGame,synchronize,perform}=await import('./game.mjs?v=0.27-45');
    const {DAY_MS}=await import('./clock.mjs');
    const {risk}=await import('./dealer-economy.mjs?v=0.27-45');
    let s=loadGame(localStorage);
    if(advance){
      s.clock.paused=false;
      s=synchronize(s,s.clock.wall+3*DAY_MS).state;
      s.clock.paused=true;
      if(advance===true)s=perform(s,'hire-worker',undefined,'master').state;
      saveGame(localStorage,s);
    }
    const {garage,dealer,factoryOrders}=s.branches[0];
    const {factoryCatalog}=await import('./factory.mjs?v=0.27-471');
    const inventory=factoryCatalog(s,s.branches[0],'Yamaha').map(p=>[p.modelId,p.remaining,p.nextDay,p.expected]);
    return {inventory,garage,dealer,factoryOrders,cash:s.cash,debt:risk(s).debt,rows:s.ledger.filter(x=>x.factoryId)};
  },advance);
  await proof(true);
  await page.goto(url);
  await page.locator('button[data-page=garage]:visible').last().tap();
  await page.locator('#garage [data-action=start-pdi]').tap();
  await page.locator('#garage').getByText(/PDI yapılıyor/).first().waitFor();
  await page.locator('button[data-page=service]:visible').last().tap();
  await page.waitForFunction(()=>window.__motorEmpireServiceStage?.getSnapshot().liftGeometry[0]?.customerWidth>0);
  await page.waitForTimeout(550);
  await page.screenshot({path:'comparison/'+engine+'-pdi-service.png'});
  const original=await proof(false);
  assert.equal(original.garage[0].stage,'internalRepair');
  assert.ok(original.debt>0);
  await page.goto(url);
  await page.getByText('Kariyer ve yedekleme',{exact:true}).tap();
  await page.waitForSelector('#export');
  await page.waitForFunction(()=>typeof document.querySelector('#export')?.onclick==='function');
  const [d]=await Promise.all([page.waitForEvent('download',{timeout:15000}).catch(async e=>{console.error(await page.textContent('#status'));throw e}),page.tap('#export')]);
  assert.match(d.suggestedFilename(),/\.mec$/);
  await page.evaluate(()=>localStorage.clear());
  await page.setInputFiles('#file',await d.path());
  await page.waitForSelector('#confirm',{timeout:5000}).catch(async e=>{console.error(await page.textContent('#status'));throw e});
  await page.tap('#confirm');
  await page.waitForURL(new URL('/',url).href);
  assert.deepEqual(await proof(false),original);
  await page.goto(setup);
  const finished=await proof('offline');
  assert.ok(finished.garage[0].pdi.completedAt);
  assert.equal(finished.debt,original.debt);
  assert.deepEqual(finished.rows,original.rows);
  await page.goto(url);
  await page.locator('button[data-page=garage]:visible').last().tap();
  await page.locator('#garage').getByText(/Satışa hazır/).first().waitFor();
  assert.equal(await page.locator('#garage [data-action=list]').count(),0);
  await page.screenshot({path:'comparison/'+engine+'-pdi-ready.png'});
  const tap=name=>page.getByRole('button',{name,exact:true}).tap();
  const readySave=await page.evaluate(()=>({...localStorage}));
  await tap('Showroom’da satış');
  await tap('Demo aracı olarak ata');
  await tap('Test sürüşü talebi al');
  await tap('Talebi reddet');
  await tap('Talebi kapat');
  await tap('Demodan çıkar');
  await tap('Demo aracı olarak ata');
  await tap('Test sürüşü talebi al');
  await tap('Kabul et ve sürüşü başlat');
  await page.locator('[data-return-at]').waitFor();
  await page.screenshot({path:'comparison/'+engine+'-demo.png'});
  const onRoad=await proof(false);
  assert.ok(onRoad.garage[0].demo.ride);
  await page.reload();
  assert.deepEqual(await proof(false),onRoad);
  await page.getByText('Kariyer ve yedekleme',{exact:true}).tap();
  await page.waitForFunction(()=>typeof document.querySelector('#export')?.onclick==='function');
  const [backup]=await Promise.all([page.waitForEvent('download',{timeout:15000}).catch(async e=>{console.error(await page.textContent('#status'));throw e}),page.tap('#export')]);
  await page.evaluate(()=>localStorage.clear());
  await page.setInputFiles('#file',await backup.path());
  await page.tap('#confirm');
  await page.waitForURL(new URL('/',url).href);
  assert.deepEqual(await proof(false),onRoad);
  await page.goto(setup);
  const roadSave=await page.evaluate(()=>({...localStorage}));
  const returned=await proof('offline');
  assert.equal(returned.garage[0].demo.history.length,1);
  assert.ok(returned.garage[0].km>0);
  assert.equal(returned.debt,finished.debt);
  await page.evaluate(save=>{localStorage.clear();Object.assign(localStorage,save)},roadSave);
  await page.evaluate(async()=>{
    const {loadGame,saveGame}=await import("./game.mjs?v=0.27-45");
    const s=loadGame(localStorage);
    s.clock.wall=Date.now(); // undo the synthetic six-day wall-clock shift in this fixture
    saveGame(localStorage,s);
  });
  await page.goto(url);
  await page.tap("#toggle-clock");
  const key=await page.evaluate(async()=>(await import('./game.mjs?v=0.27-45')).STORAGE_KEY);
  await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).branches[0].garage[0].demo.history.length===1,key,{timeout:8000,polling:200});
  await page.tap('#toggle-clock');
  await page.getByRole('button',{name:'Devam et',exact:true}).first().waitFor();
  const live=await proof(false);
  assert.equal(live.garage[0].km,returned.garage[0].km);
  assert.equal(live.garage[0].demo.history.length,1);
  console.log(engine,'live demo clock return PASS');
  console.log(engine,'demo request, reject, ride, reload, MEC and offline return PASS');
  await page.reload();
  assert.deepEqual(await proof(false),live);
  await page.locator('button[data-page=garage]:visible').last().tap();
  await page.locator('#garage').getByRole('button',{name:'Demo yönetimi',exact:true}).tap();
  await tap('Talebi kapat');
  await tap('Demodan çıkar');
  await page.getByText(/İkinci el piyasa değeri/).waitFor();
  await page.goto(url);
  await page.locator('button[data-page=garage]:visible').last().tap();
  await tap('İkinci el satış');
  await page.locator('#live-showroom input[type=number]').fill('120000');
  await tap('İkinci el müşteriyle görüş');
  await tap('Teklifi kabul et ve rezerve et');
  await page.getByText(/Ödeme teslimatta/).waitFor();
  const used=await proof(false);
  assert.equal(used.garage[0].newBuyer.anchor,120000);
  await page.screenshot({path:'comparison/'+engine+'-used-demo.png'});
  await page.goto(url);
  await page.getByText('Kariyer ve yedekleme',{exact:true}).tap();
  await page.waitForFunction(()=>typeof document.querySelector('#export')?.onclick==='function');
  const [usedBackup]=await Promise.all([page.waitForEvent('download',{timeout:15000}),page.tap('#export')]);
  await page.evaluate(()=>localStorage.clear());
  await page.setInputFiles('#file',await usedBackup.path());
  await page.tap('#confirm');
  await page.waitForURL(new URL('/',url).href);
  assert.deepEqual(await proof(false),used);
  await page.locator('button[data-page=garage]:visible').last().tap();
  await tap('İkinci el satış');
  page.once('dialog',dialog=>dialog.accept());
  await tap('Tahsil et ve teslim et');
  await page.getByText('Teslimat tamamlandı',{exact:true}).waitFor();
  await page.reload();
  const soldUsed=await proof(false);
  assert.equal(soldUsed.garage.length,0);
  assert.equal(soldUsed.cash,used.cash+used.garage[0].newBuyer.price);
  assert.equal(soldUsed.debt,used.debt);
  assert.equal(soldUsed.factoryOrders[0].deliveries[0].origin,'used-demo');
  assert.deepEqual(soldUsed.factoryOrders[0].deliveries[0].demo,used.garage[0].demo);
  await page.goto(setup);
  console.log(engine,'used demo negotiation, MEC, sale, history, debt and reload PASS');
  await page.evaluate(save=>{localStorage.clear();Object.assign(localStorage,save)},readySave);
  await page.goto(url);
  await page.locator('button[data-page=garage]:visible').last().tap();
  await tap('Showroom’da satış');
  await tap('Müşteriyle görüş');
  await tap('Teklifi kabul et ve rezerve et');
  await tap('Rezervasyonu iptal et');
  await tap('Müşteriyle görüş');
  await tap('Teklifi kabul et ve rezerve et');
  await page.getByText(/Ödeme teslimatta/).waitFor();
  const reserved=await proof(false);
  assert.equal(reserved.garage[0].newBuyer.status,'agreed');
  assert.equal(reserved.cash,finished.cash);
  await page.screenshot({path:'comparison/'+engine+'-reservation.png'});
  await page.goto(url);
  await page.getByText('Kariyer ve yedekleme',{exact:true}).tap();
  await page.waitForFunction(()=>typeof document.querySelector('#export')?.onclick==='function');
  const [file]=await Promise.all([page.waitForEvent('download',{timeout:15000}).catch(async e=>{console.error(await page.textContent('#status'));throw e}),page.tap('#export')]);
  await page.evaluate(()=>localStorage.clear());
  await page.setInputFiles('#file',await file.path());
  await page.tap('#confirm');
  await page.waitForURL(new URL('/',url).href);
  assert.deepEqual(await proof(false),reserved);
  await page.locator('button[data-page=garage]:visible').last().tap();
  await tap('Showroom’da teslim et');
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:/Kampanyalı teslim et/}).tap();
  await page.getByText('Teslimat tamamlandı',{exact:true}).waitFor();
  const delivered=await proof(false);
  assert.equal(delivered.garage.length,0);
  const promo=delivered.factoryOrders[0].deliveries[0];
  assert.ok(promo.support>0);
  assert.equal(delivered.cash,reserved.cash+promo.agreed-promo.support-promo.dealerDiscount);
  assert.equal(delivered.debt,reserved.debt);
  assert.equal(delivered.rows.length,reserved.rows.length+1);
  await page.screenshot({path:'comparison/'+engine+'-delivery.png'});
  console.log(engine,'reservation MEC restore, delivery, cash, debt PASS');
  console.log(engine,'MEC contract, order, receipt, credit and PDI PASS');
  await page.goto(setup);
  await proof('offline');
  await page.goto(url);
  const service=async()=>page.locator('button[data-page=service]:visible').last().tap();
  await service();
  await page.locator('#oem-service summary').first().tap();
  await tap('Üreticiye talep gönder');
  await page.locator('#oem-service summary').filter({hasText:'yanıtı bekleniyor'}).waitFor();
  await page.goto(setup);
  await page.evaluate(async()=>{
    const {loadGame,saveGame,synchronize}=await import('./game.mjs?v=0.27-45');
    const {DAY_MS}=await import('./clock.mjs?v=0.27-45');
    let s=loadGame(localStorage);
    s.clock.paused=false;
    s=synchronize(s,s.clock.wall+DAY_MS-s.clock.offset+200).state;
    s.clock.paused=true;
    if(s.branches[0].oemJobs[0].status!=='working')throw Error('Garanti işi liftte başlamadı');
    saveGame(localStorage,s);
  });
  await page.goto(url);
  await service();
  await page.waitForFunction(()=>window.__motorEmpireServiceStage?.getSnapshot().liftGeometry[0]?.customerWidth>0);
  await page.waitForTimeout(600);
  await page.screenshot({path:'comparison/'+engine+'-warranty-lift.png'});
  console.log(engine,'manufacturer lift PASS');
  await page.goto(setup);
  await proof('offline');
  const warranty=async()=>page.evaluate(async()=>{
    const {loadGame}=await import('./game.mjs?v=0.27-45');
    const s=loadGame(localStorage);
    return {jobs:s.branches[0].oemJobs,rows:s.ledger.filter(r=>r.category?.startsWith('oem_')),count:s.branches[0].garage.length};
  });
  const done=await warranty();
  assert.equal(done.jobs[0].status,'receivable');
  assert.equal(done.rows.length,2);
  assert.equal(done.count,0);
  await page.goto(url);
  await service();
  await page.locator('#oem-service summary').first().tap();
  await page.locator('#oem-service').getByText(/Müşteri 0 TL/).waitFor();
  await page.locator('#oem-service summary').first().scrollIntoViewIfNeeded();
  await page.screenshot({path:'comparison/'+engine+'-warranty.png'});
  await page.goto(url);
  await page.getByText('Kariyer ve yedekleme',{exact:true}).tap();
  await page.waitForFunction(()=>typeof document.querySelector('#export')?.onclick==='function');
  const [oemFile]=await Promise.all([page.waitForEvent('download',{timeout:15000}),page.tap('#export')]);
  await page.evaluate(()=>localStorage.clear());
  await page.setInputFiles('#file',await oemFile.path());
  await page.tap('#confirm');
  await page.waitForURL(new URL('/',url).href);
  assert.deepEqual(await warranty(),done);
  assert.equal((await proof(false)).factoryOrders[0].deliveries[0].support,promo.support);
  await page.goto(setup);
  await proof('offline');await proof('offline');
  const paid=await warranty();
  assert.equal(paid.jobs[0].status,'paid');
  assert.equal(paid.rows.length,3);
  assert.equal(paid.rows[0].category,'oem_payment');
  // The two simulated offline jumps moved the test wall six minutes into the future.
  await page.evaluate(async()=>{
    const {loadGame,saveGame}=await import("./game.mjs?v=0.27-45");
    const s=loadGame(localStorage);
    s.clock.wall=Date.now();
    saveGame(localStorage,s);
  });
  await page.goto(url);
  assert.equal(await page.locator('#dev-pace').isVisible(),false);
  const initial=await page.evaluate(async()=>{
    const {loadGame}=await import('./game.mjs?v=0.27-45');
    const s=loadGame(localStorage);
    return (s.day-1)*60000+s.clock.offset;
  });
  await page.goto(url+'?dev=1');
  const speed=page.locator('#dev-pace');
  await speed.waitFor();
  await page.locator('#toggle-clock').filter({hasText:'Devam et'}).waitFor();
  for(const [width,height] of [[320,568],[844,390],[390,844]]){
    await page.setViewportSize({width,height});
    await speed.locator('[data-speed="4"]').tap();
    await speed.locator('[data-speed="4"][aria-pressed=true]').waitFor();
    assert.ok(await speed.evaluate(el=>el.getBoundingClientRect().right<=innerWidth && el.parentElement.scrollWidth<=el.parentElement.clientWidth+1));
    await page.screenshot({path:'comparison/'+engine+'-speed-'+width+'.png'});
  }
  await page.tap('#toggle-clock');
  await page.locator('#toggle-clock').filter({hasText:'Duraklat'}).waitFor();
  await page.waitForTimeout(1300);
  await speed.locator('[data-speed="2"]').tap();
  await page.waitForTimeout(650);
  await page.tap('#toggle-clock');
  await page.locator('#toggle-clock').filter({hasText:'Devam et'}).waitFor();
  const offset=()=>page.evaluate(async()=>{
    const {loadGame}=await import('./game.mjs?v=0.27-45');
    const s=loadGame(localStorage);
    return (s.day-1)*60000+s.clock.offset;
  });
  const stopped=await offset();
  assert.ok(stopped-initial>=6000);
  await page.waitForTimeout(300);
  assert.equal(await offset(),stopped);
  await page.screenshot({path:'comparison/'+engine+'-speed.png'});
  await page.reload();
  assert.equal(await speed.locator('[aria-pressed=true]').getAttribute('data-speed'),'1');
  assert.equal(await offset(),stopped);
  await speed.locator('[data-speed="4"]').tap();
  await page.evaluate(()=>history.replaceState(history.state,'',location.pathname));
  await page.reload();
  await speed.waitFor();
  assert.equal(await speed.locator('[aria-pressed=true]').getAttribute('data-speed'),'1');
  // Safari may discard both history state and session storage on reopening.
  await page.evaluate(()=>{sessionStorage.clear();history.replaceState(null,'',location.pathname);});
  await page.reload();
  await speed.waitFor();
  const reopen=async(expected)=>{
    const tab=await page.context().newPage();
    try{
      await tab.goto(url);
      const picker=tab.locator('#dev-pace');
      assert.equal(await picker.isVisible(),expected);
      if(expected){
        assert.equal(await picker.locator('[aria-pressed=true]').getAttribute('data-speed'),'1');
        await picker.locator('[data-speed="4"]').tap();
      }
    }finally{await tab.close();}
  };
  await reopen(true);
  await reopen(true);
  for(const query of ['?dev=0','','?dev=1','?dev=0']){
    await page.goto(url+query);
    await page.reload();
    assert.equal(await speed.isVisible(),query==='?dev=1');
    assert.equal(await offset(),stopped);
  }
  await reopen(false);
  console.log(engine,'dev pace 4x/2x pause, stripped URL, cleared session, reopen and normal/dev reload PASS');
  await verifyYamaha(page,url,engine);
  console.log(engine,'manufacturer review, workshop, receivable, MEC restore, offline payment PASS');
}
export async function lifts(page,url,engine){
  await page.goto(url.replace('index.html','setup.html'));
  await page.setViewportSize({width:844,height:390});
  await page.evaluate(async()=>{
    const {createServiceWorkshopStage}=await import('./service-workshop-stage.mjs');
    const {newGame,perform}=await import('./game.mjs?v=0.27-45');
    const canvas=document.createElement('canvas');
    canvas.style='width:100vw;height:100vh;display:block';
    document.body.style='margin:0';document.body.append(canvas);
    const b=perform(newGame(),'hire-worker',undefined,'master').state.branches[0];
    window.stage=createServiceWorkshopStage({canvas,devMode:true});
    window.worker=b.workers[0].id;
    await stage.init(b);
  });
  for(const [name,year,kind] of [['Honda PCX 125',2025,'scooter'],['Yamaha MT-25',2025,'naked'],['Honda CBR600RR',2024,'sport'],['BMW R1300GS',2024,'adventure']]){
    await page.evaluate(([name,year])=>stage.setBikes([{name,year,id:name,serviceKind:'Müşteri',color:'#111111',faults:[],condition:95,stage:'internalRepair',internalJob:{remaining:30000,totalWork:60000,liftNo:1,leadWorkerId:worker,prepaid:true}}]),[name,year]);
    await page.waitForFunction(()=>stage.getSnapshot().liftGeometry[0].customerWidth>0);
    const width=await page.evaluate(()=>stage.getSnapshot().liftGeometry[0].customerWidth);
    assert.ok(width>170&&width<290);
    await page.waitForFunction(()=>Math.abs(stage.getSnapshot().liftGeometry[0].progress-.5)<.01);
    await page.waitForTimeout(350);
    await page.screenshot({path:'comparison/'+engine+'-lift-'+kind+'.png'});
    console.log(engine,kind,width,'PASS');
  }
  for(const [height,target] of [['lowered',0],['raised',1]]){
    await page.evaluate(height=>stage.setLiftState(0,height),height);
    await page.waitForFunction(t=>Math.abs(stage.getSnapshot().liftGeometry[0].progress-t)<.01,target);
    await page.waitForTimeout(350);
    await page.screenshot({path:'comparison/'+engine+'-lift-'+height+'.png'});
  }
  for(let level=1;level<=5;level++){
    await page.evaluate(level=>stage.setLevel(level),level);
    await page.waitForFunction(level=>{
      const s=stage.getSnapshot();
      return s.activeLevel===level && !s.missingAssets && s.liftGeometry.length;
    },level,{timeout:9000});
    await page.waitForTimeout(400);
    const metrics=await page.evaluate(()=>{
      const s=stage.getSnapshot();
      return [s.liftGeometry.length,s.missingAssets,s.frameStats.avgFrameMs,s.liftGeometry[0].customerWidth];
    });
    console.log(engine,'workshop',level,...metrics);
    await page.screenshot({path:'comparison/'+engine+'-workshop-'+level+'.png'});
  }
  await page.evaluate(()=>stage.leave());
  const storage=await page.evaluate(async()=>{
    const request=req=>new Promise((ok,fail)=>{
      req.onsuccess=()=>ok(req.result);
      req.onerror=()=>fail(req.error);
    });
    const name='a46-qa-only';
    const open=indexedDB.open(name,1);
    open.onupgradeneeded=()=>open.result.createObjectStore('chunks');
    const db=await request(open);
    try{
      const data=new Uint8Array(1024*1024);
      const t=performance.now();
      for(let i=0;i<64;i++){
        data[0]=i;
        await request(db.transaction('chunks','readwrite').objectStore('chunks').put(data,i));
      }
      const mid=performance.now();
      for(let i=0;i<64;i++){
        const r=await request(db.transaction('chunks').objectStore('chunks').get(i));
        if(r[0]!==i||r.length!==data.length)throw Error('IDB mismatch');
      }
      return [Math.round(mid-t),Math.round(performance.now()-mid),(await navigator.storage?.estimate?.())?.quota];
    }finally{
      db.close();
      await request(indexedDB.deleteDatabase(name));
    }
  });
  console.log(engine,'IDB 64 MiB write read quota',...storage);
}

async function verifyYamaha(page,url,engine){
  const tab=await page.context().newPage();
  try{
    await tab.goto(url.replace('index.html','setup.html'));
    await tab.evaluate(async()=>{
      const {newGame,perform,synchronize}=await import('./game.mjs?v=0.27-4711');
      const {testDealerCommand}=await import('./dealer-core.mjs?v=0.27-45');
      const {factoryCommand,factoryCatalog}=await import('./factory.mjs?v=0.27-471');
      const {openShowroom}=await import('./showroom-live.mjs?v=0.27-4711');
      let s={...newGame(),cash:60000000,clock:{wall:0,offset:0,paused:false}};
      const b=()=>s.branches[0],brandId='Yamaha';
      const act=(a,data,id)=>s=perform(s,a,id,data).state;
      const dealer=a=>act('dealer',testDealerCommand(b(),a,{brandId}));
      for(const a of ['apply','approve','activate'])dealer(a);
      const p=factoryCatalog(s,b(),brandId).find(x=>x.modelId==='yamaha-mt09');
      const order=(type,data)=>act('factory',factoryCommand(b(),type,{brandId,...data}));
      for(let i=0;i<9;i++){
        order('create',{modelId:p.modelId,qty:1,color:p.colors[0].hex,term:30});
        order(i===8?'pay':'cancel',{id:b().factoryOrders.at(-1).id,total:p.unit});
      }
      act('hire-worker','master');
      s=synchronize(s,3*60000).state;
      act('start-pdi',undefined,'F1-0009:0');
      s=synchronize(s,4*60000).state;
      window.changeDealer=dealer;
      window.late=()=>{s=synchronize(s,32*60000).state;};
      openShowroom(b,'Honda',{state:()=>s,saleId:'F1-0009:0'});
    });
    const badge=tab.locator('.sale-authority');
    const meet=tab.getByRole('button',{name:'Müşteriyle görüş',exact:true});
    await meet.waitFor({timeout:8000});
    assert.match(await badge.textContent(),/Yamaha · Şube 1 · Aktif/);
    await tab.evaluate(()=>window.changeDealer('suspend'));
    await tab.getByText(/Yamaha · Şube 1 · Askıda/).waitFor({timeout:5000});
    assert.equal(await meet.count(),0);
    await tab.evaluate(()=>window.changeDealer('resume'));
    await meet.waitFor({timeout:5000});
    await tab.evaluate(()=>window.late());
    await tab.getByText(/Fabrika borcunun vadesi geçti/).waitFor({timeout:5000});
    assert.equal(await meet.count(),0);
    console.log(engine,'F1-0009:0 MT-09 active, suspended, resumed, overdue PASS');
  }finally{await tab.close();}
}
