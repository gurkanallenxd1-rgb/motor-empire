import assert from 'node:assert/strict';
export async function factoryBrowser(page,url,engine){
  page.setDefaultTimeout(8000);
  await page.goto(url.replace('index.html','setup.html'));
  await page.evaluate(async()=>{
    const {newGame,perform,saveGame}=await import('./game.mjs?v=0.27-42');
    const {dealerCommand}=await import('./dealer-core.mjs?v=0.27-42');
    let s={...newGame(),clock:{offset:0,wall:Date.now(),paused:true},cash:1000000};
    for(const action of ['apply','approve','activate'])s=perform(s,'dealer',undefined,dealerCommand(s.branches[0],action,{brandId:'Yamaha'})).state;
    saveGame(localStorage,s);
  });
  const open=async()=>{
    await page.locator('button[data-page="business"]:visible').last().tap();
    await page.getByText('Showroom’u aç',{exact:true}).first().tap();
    await page.locator('#live-showroom .sr-brands button').first().tap();
  };
  const shot=name=>page.screenshot({path:'comparison/'+engine+'-'+name+'.png'});
  await page.goto(url);
  await open();
  await page.getByLabel('Fabrika modeli').selectOption('yamaha-mt25');
  await page.getByLabel('Fabrika rengi').selectOption({index:1});
  await page.getByLabel('Sipariş adedi').selectOption('2');
  await page.waitForFunction(()=>document.querySelector('.factory-area canvas')?.width>300);
  await page.locator('.factory-card').first().evaluate(el=>el.scrollIntoView({block:'start'}));
  await shot('catalog');
  await page.getByText('Stok yeri ayır',{exact:true}).tap();
  await page.getByText('Rezervasyonu iptal et',{exact:true}).tap();
  await page.getByText(/F1-0001 · İptal edildi/).waitFor();
  await page.getByRole('button',{name:'Katalog',exact:true}).tap();
  await page.getByLabel('Fabrika modeli').selectOption('yamaha-mt25');
  await page.getByLabel('Sipariş adedi').selectOption('2');
  await page.getByText('Stok yeri ayır',{exact:true}).tap();
  await page.getByText(/Onayla ve nakit öde/).tap();
  await page.getByText(/F1-0002 · Ödeme onaylandı/).waitFor();
  await shot('payment');
  await page.reload();
  await open();
  await page.getByRole('button',{name:'Siparişler',exact:true}).tap();
  await page.getByText(/F1-0002 · Ödeme onaylandı/).waitFor();
  await page.goto(url.replace('index.html','setup.html'));
  const proof=await page.evaluate(async()=>{
    const {loadGame,saveGame}=await import('./game.mjs?v=0.27-42');
    const s=loadGame(localStorage);
    const b=s.branches[0];
    s.clock.wall=Date.now()-130000;s.clock.paused=false;
    saveGame(localStorage,s);
    return [b.garage.length,s.ledger.filter(r=>r.factoryId).length,s.cash];
  });
  assert.deepEqual(proof,[0,1,746200]);
  await page.goto(url);
  await page.waitForFunction(()=>document.querySelector('#clock-time')?.textContent.includes('Gün 3'));
  await page.evaluate(()=>document.querySelector('#offline-summary[open]')?.close());
  await open();
  await page.getByRole('button',{name:'Sevkiyat',exact:true}).tap();
  await page.getByText(/F1-0002 · Teslimat öncesi kontrol bekliyor/).waitFor();
  await shot('pdi');
  assert.deepEqual(await page.evaluate(async()=>{
    const {loadGame}=await import('./game.mjs?v=0.27-42');
    const s=loadGame(localStorage);
    return [s.branches[0].garage.map(v=>v.stage),s.ledger.filter(r=>r.factoryId).length];
  }),[['pdi','pdi'],1]);
  console.log(engine,'factory reload + offline PDI PASS');
}
