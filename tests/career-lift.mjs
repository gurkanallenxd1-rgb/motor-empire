import assert from 'node:assert/strict';
export async function career(page,url,engine){
  const setup=url.replace('index.html','setup.html');
  await page.goto(setup);
  const proof=async advance=>page.evaluate(async advance=>{
    const {loadGame,saveGame,synchronize,perform}=await import('./game.mjs?v=0.27-442');
    const {DAY_MS}=await import('./clock.mjs');
    const {risk}=await import('./dealer-economy.mjs');
    let s=loadGame(localStorage);
    if(advance){
      s.clock.paused=false;
      s=synchronize(s,s.clock.wall+3*DAY_MS).state;
      s.clock.paused=true;
      if(advance===true)s=perform(s,'hire-worker',undefined,'master').state;
      saveGame(localStorage,s);
    }
    const {garage,dealer,factoryOrders}=s.branches[0];
    return {garage,dealer,factoryOrders,cash:s.cash,debt:risk(s).debt,rows:s.ledger.filter(x=>x.factoryId)};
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
  const [d]=await Promise.all([page.waitForEvent('download'),page.tap('#export')]);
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
  const [file]=await Promise.all([page.waitForEvent('download'),page.tap('#export')]);
  await page.evaluate(()=>localStorage.clear());
  await page.setInputFiles('#file',await file.path());
  await page.tap('#confirm');
  await page.waitForURL(new URL('/',url).href);
  assert.deepEqual(await proof(false),reserved);
  await page.locator('button[data-page=garage]:visible').last().tap();
  await tap('Showroom’da teslim et');
  page.once('dialog',dialog=>dialog.accept());
  await tap('Tahsil et ve teslim et');
  await page.getByText('Teslimat tamamlandı',{exact:true}).waitFor();
  const delivered=await proof(false);
  assert.equal(delivered.garage.length,0);
  assert.equal(delivered.cash,reserved.cash+reserved.garage[0].newBuyer.price);
  assert.equal(delivered.debt,reserved.debt);
  assert.equal(delivered.rows.length,reserved.rows.length+1);
  await page.screenshot({path:'comparison/'+engine+'-delivery.png'});
  console.log(engine,'reservation MEC restore, delivery, cash, debt PASS');
  console.log(engine,'MEC contract, order, receipt, credit and PDI PASS');
}
export async function lifts(page,url,engine){
  await page.goto(url.replace('index.html','setup.html'));
  await page.setViewportSize({width:844,height:390});
  await page.evaluate(async()=>{
    const {createServiceWorkshopStage}=await import('./service-workshop-stage.mjs');
    const {newGame,perform}=await import('./game.mjs?v=0.27-442');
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
  await page.evaluate(()=>stage.leave());
}
