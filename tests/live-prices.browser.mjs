import {decodeSave,encodeSave} from '../save-codec.mjs';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildRelease } from '../tools/build-release.mjs';
import { pathToFileURL } from 'node:url';
import { after, before, test } from 'node:test';
import { DAY_MS,HOUR_MS } from '../clock.mjs';
import { newGame,perform,purchaseAnalysis,synchronize } from '../game.mjs';
import { createPartInstance } from '../modifications.mjs';
import { buyerComplaint } from '../risk.mjs';
import { chance } from '../characters.mjs';
import { roadValue } from '../damage.mjs';
import { createBuyer } from '../trade.mjs';
import { purchasePreview } from '../valuation.mjs';
import { catalog,paintOptions } from '../bikes.mjs';
import { worldBays } from '../graphics/config.mjs';
import { fitGarage,garageLayout,garageParking } from '../garage-layout.mjs';

const require = createRequire(import.meta.url);
const {webkit,chromium,devices} = require(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const T = 1800000000000;
const contentTypes = {html:'text/html',mjs:'text/javascript',css:'text/css',csv:'text/csv',webp:'image/webp',js:'text/javascript',glb:'model/gltf-binary',wasm:'application/wasm'};
const fixture = {id:'holiday-prices',name:'Yamaha R25',year:2021,km:22000,price:48000,value:100000,
  province:41,condition:47,faults:['saseDegisim','lastik'],damageHistory:['saseDegisim'],color:'#3560ab',colorName:'Mavi',
  disclosure:{trust:.11,condition:85,hidden:['saseDegisim','lastik']}};
const number = new Intl.NumberFormat('tr-TR');
const pct = new Intl.NumberFormat('tr-TR',{style:'percent',maximumFractionDigits:2});
const money = amount=>number.format(amount)+' TL';
const signed = (amount,share)=>amount===0 ? money(0) : (amount>0?'+':'')+money(amount)+' · '+pct.format(share || 0);
const act = (state,...args)=>perform(state,...args).state;
const initial = ()=>synchronize({...newGame(),listings:[fixture]},T).state;
const inspected = ()=>{
  const requested = act(initial(),'pre-inspect',fixture.id,'full');
  return synchronize(requested,T+6*HOUR_MS).state;
};

let browser, releaseDirectory, publicRoot, privateRoot;
before(async()=>{
  releaseDirectory = await mkdtemp(join(tmpdir(),'motor-release-test-'));
  publicRoot = join(releaseDirectory,'public');
  privateRoot = process.env.MOTOR_BASE_ROOT ?? join(releaseDirectory,'private');
  await Promise.all([buildRelease('public',publicRoot),
    process.env.MOTOR_BASE_ROOT ? undefined : buildRelease('private',privateRoot)]);
  browser = process.env.GRAPHICS_CHROMIUM
    ? await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
    : await webkit.launch();
});
after(async()=>{
  await browser?.close();
  if (releaseDirectory) await rm(releaseDirectory,{recursive:true,force:true});
});

async function open(t,width,height,seed,encoded,{expectedAsset404,release='private',search='',basePath='/'}={}) {
  const page = await browser.newPage({...devices['iPhone 13'],viewport:{width,height}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',entry=>{
    if (entry.type()!=='error') return;
    const url = entry.location().url;
    if ((release==='public' || (expectedAsset404 && (!url || new URL(url).pathname===expectedAsset404)))
        && entry.text().includes('status of 404')) return;
    errors.push(entry.text());
  });
  t.after(async()=>{
    try {
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      assert.deepEqual(errors,[]);
    } finally { await page.close(); }
  });
  await page.addInitScript(({seed,T,encoded})=>{
    window.testWall=Number(sessionStorage.getItem('testWall')) || T;
    Date.now=()=>window.testWall;
    if (!localStorage.getItem('motor-empire.v9')) localStorage.setItem('motor-empire.v9',encoded??JSON.stringify(seed));
  },{seed:encoded?null:seed,T:seed.clock.wall,encoded});
  await page.route('https://motor.test'+basePath+'**',async route=>{
    const url = new URL(route.request().url());
    const file = url.pathname.slice(basePath.length)||'index.html';
    if(file==='favicon.ico')return route.fulfill({status:204});
    const root = (release==='public' ? publicRoot : privateRoot)+'/';
    try {
      const source = release==='private' && file==='tests/fixtures/checker-basis.glb'
        ? new URL('./fixtures/checker-basis.glb',import.meta.url)
        : new URL(file,pathToFileURL(root));
      const body = await readFile(source);
      return route.fulfill({body,contentType:contentTypes[file.split('.').at(-1)]});
    } catch (error) {
      if (error.code!=='ENOENT') throw error;
      return route.fulfill({status:404});
    }
  });
  const tap = selector=>page.locator(selector).first().tap();
  const ready = ()=>page.waitForFunction(()=>document.querySelector('#save').textContent.includes('açık'));
  const state = ()=>page.evaluate(()=>JSON.parse(localStorage.getItem('motor-empire.v9')));
  const jump = ms=>page.evaluate(ms=>{window.testWall+=ms;sessionStorage.setItem('testWall',window.testWall);},ms);
  const text = (selector,value)=>page.waitForFunction(([selector,value])=>
    document.querySelector(selector)?.textContent===value,[selector,value]);
  const market = ()=>tap('.bottom-nav [data-page=market]');
  const row = ()=>tap('.listing-row');
  const negotiation = ()=>tap('#listing-detail-actions [data-action=meet-seller]');
  const editOffer = ()=>tap('#purchase-offer-editor > summary');
  await page.goto('https://motor.test'+basePath+search);
  await ready().catch(error=>{throw new Error(errors.join(' | ') || error.message);});
  return {page,tap,ready,state,jump,text,market,row,negotiation,editOffer};
}

test('320×568 WebKit shows stored before and after estimates and both units directly in negotiation',async t=>{
  const ui = await open(t,320,568,initial());
  await ui.market();
  await ui.row();
  await ui.tap('#listing-analysis > summary');
  assert.doesNotMatch(await ui.page.locator('#listing-analysis-content').innerText(),/Şase değişmiş/);
  await ui.tap('[data-action=pre-inspect][data-index=full]');
  await ui.page.waitForFunction(()=>JSON.parse(localStorage.getItem('motor-empire.v9')).listings[0].inspectionBaseline===85000);
  await ui.jump(6*HOUR_MS);
  await ui.page.waitForFunction(()=>document.querySelector('#listing-inspections').textContent.includes('Rapor hazır'));
  await ui.negotiation();
  await ui.page.locator('#live-inspection-difference').waitFor();
  const {listings} = await ui.state();
  const bike = listings.find(item=>item.id===fixture.id);
  const analysis = purchaseAnalysis(bike,bike.seller);
  await ui.text('#live-after-value',money(analysis.beforeValue));
  await ui.text('#live-inspection-difference',signed(-analysis.difference,-analysis.differenceShare));
  assert.equal(await ui.page.locator('#meeting-analysis').evaluate(el=>el.open),false);
  assert.equal(await ui.page.locator('#live-before-value').isVisible(),false);
  assert.equal(await ui.page.locator('#player-offer').isVisible(),false);
  await ui.text('#meeting-negotiate','Pazarlık yap');
  const before = (await ui.state()).listings.find(item=>item.id===fixture.id).seller;
  await ui.editOffer();
  await ui.text('#meeting-submit-offer','Teklifi gönder');
  assert.equal(await ui.page.locator('#purchase-offer-editor').evaluate(el=>el.open),true);
  assert.ok(await ui.page.locator('#player-offer').isVisible());
  assert.ok(await ui.page.locator('#player-offer-range').isVisible());
  assert.ok(await ui.page.locator('#offer-shortcuts').isVisible());
  assert.deepEqual((await ui.state()).listings.find(item=>item.id===fixture.id).seller,before);
  const order = await ui.page.evaluate(()=>['#meeting-bike','#live-seller-price','#meeting-inspection-summary','#meeting-speech','#player-offer','#live-sale-profit']
    .map(selector=>document.querySelector(selector).getBoundingClientRect().top));
  assert.deepEqual(order,[...order].sort((a,b)=>a-b));
  await ui.page.locator('#meeting-image').waitFor();
  assert.match(await ui.page.locator('#meeting-spec').innerText(),/2021.*km.*Kondisyon/);
  await ui.tap('#meeting-analysis > summary');
  await ui.text('#live-before-value',money(85000));
});

test('390×844 WebKit separates seller and conditional discounts, persists anchor across refresh and save',async t=>{
  const seed = act(inspected(),'meet-seller',fixture.id);
  delete seed.listings[0].inspectionBaseline; // v0.12.2 stored reports without the baseline.
  const active = seed.listings[0].seller;
  active.profile.name = 'Selin Demir';
  active.profile.avatar = '👨';
  const ui = await open(t,390,844,seed);
  await ui.market();
  await ui.row();
  await ui.negotiation();
  await ui.text('#meeting-avatar','👩');
  await ui.page.waitForFunction(()=>JSON.parse(localStorage.getItem('motor-empire.v9')).listings[0].inspectionBaseline===85000);
  await ui.tap('#meeting-analysis > summary');
  await ui.editOffer();
  const input = ui.page.locator('#player-offer');
  await input.fill('30000');
  await ui.text('#live-start-price','48.000 TL');
  await ui.text('#live-seller-price','48.000 TL');
  await ui.text('#live-seller-discount',signed(0,0));
  const analysis = purchaseAnalysis(seed.listings[0],active);
  await ui.text('#live-damage-loss',signed(-analysis.damageLoss,-analysis.damageLossShare));
  await ui.text('#live-potential-discount',signed(18000,18000/48000));
  await ui.tap('#meeting-submit-offer');
  await ui.page.waitForFunction(()=>JSON.parse(localStorage.getItem('motor-empire.v9')).listings.find(x=>x.id==='holiday-prices').seller.round===1);
  const submitted = (await ui.state()).listings.find(item=>item.id===fixture.id).seller;
  assert.equal(submitted.id,active.id);
  assert.equal(submitted.playerOffer,30000);
  await ui.jump(2*DAY_MS);
  await ui.page.waitForFunction(()=>JSON.parse(localStorage.getItem('motor-empire.v9')).day===3);
  await ui.page.reload();await ui.ready();await ui.market();
  await ui.tap('#inspection-follow > summary');
  await ui.tap('#inspection-follow [data-action=meet-seller]');
  await ui.tap('#meeting-analysis > summary');
  await ui.text('#live-start-price','48.000 TL');
  await ui.text('#live-seller-price',money(submitted.price));
  await ui.text('#live-seller-discount',signed(48000-submitted.price,(48000-submitted.price)/48000));
  assert.equal((await ui.state()).listings.find(item=>item.id===fixture.id).seller.round,1);
});

test('844×390 WebKit number, slider and discount shortcuts stay synchronized without a saved offer',async t=>{
  const seed = act(inspected(),'meet-seller',fixture.id);
  const ui = await open(t,844,390,seed);
  await ui.market();await ui.row();await ui.negotiation();
  const bike = seed.listings[0];
  const analysis = purchaseAnalysis(bike,bike.seller);
  await ui.editOffer();
  const numberInput = ui.page.locator('#player-offer');
  const range = ui.page.locator('#player-offer-range');
  const check = async amount=>{
    const preview = purchasePreview(analysis,amount);
    await ui.text('#live-potential-discount',signed(preview.discount,preview.discountShare));
    await ui.text('#live-advantage',signed(preview.advantage,preview.advantageShare));
    await ui.text('#live-total-cost',money(preview.total));
    await ui.text('#live-sale-profit',signed(preview.profit,preview.profitShare));
  };
  await numberInput.fill('90000');
  assert.equal(Number(await range.inputValue()),90000);
  await check(90000);
  const bounds = await range.boundingBox();
  await range.tap({position:{x:bounds.width*.24,y:bounds.height/2}});
  const sliderAmount = Number(await range.inputValue());
  assert.notEqual(sliderAmount,90000);
  assert.equal(Number(await numberInput.inputValue()),sliderAmount);
  await check(sliderAmount);
  await numberInput.fill('90000');
  assert.ok(await ui.page.locator('#meeting-submit-offer').isDisabled());
  assert.ok(await ui.page.locator('#meeting-negotiate').isEnabled());
  assert.match(await ui.page.locator('#live-sale-profit').getAttribute('class'),/negative/);
  for (const discount of [5000,10000,20000]) {
    await ui.tap(`#offer-shortcuts [data-discount="${discount}"]`);
    const amount = analysis.offer-discount;
    assert.equal(Number(await numberInput.inputValue()),amount);
    assert.equal(Number(await range.inputValue()),amount);
    await ui.text('#live-extra-discount',signed(discount,discount/analysis.offer));
    await check(amount);
  }
  await numberInput.fill('');
  await ui.text('#live-total-cost','—');
  assert.equal((await ui.state()).listings[0].seller.round,0);
  assert.equal((await ui.state()).listings[0].seller.playerOffer,undefined);
});

test('zero valuation deltas render as 0 TL and shortcuts cannot produce a nonpositive offer',async t=>{
  const listing = {...fixture,price:10000,condition:100,faults:[],damageHistory:[],
    disclosure:{trust:.8,condition:100,hidden:[]}};
  let seed = synchronize({...newGame(),listings:[listing]},T).state;
  seed = act(synchronize(act(seed,'pre-inspect',fixture.id,'full'),T+6*HOUR_MS).state,'meet-seller',fixture.id);
  const ui = await open(t,320,568,seed);
  await ui.market(); await ui.row();
  await ui.page.locator('#listing-image').waitFor();
  assert.equal(await ui.page.locator('#listing-analysis').evaluate(el=>el.open),false);
  assert.match(await ui.page.locator('#listing-inspection-summary').innerText(),/Ekspertizle bulunan ek kayıp\s+0 TL/);
  await ui.negotiation();
  assert.equal(await ui.page.locator('#live-inspection-difference').innerText(),'0 TL');
  assert.equal(await ui.page.locator('#live-damage-loss').innerText(),'0 TL');
  await ui.editOffer();
  assert.ok(await ui.page.locator('[data-discount="10000"]').isDisabled());
  assert.ok(await ui.page.locator('[data-discount="20000"]').isDisabled());
  await ui.tap('[data-discount="5000"]');
  assert.equal(await ui.page.locator('#player-offer').inputValue(),'5000');
  assert.equal((await ui.state()).listings[0].seller.round,0);
});

test('mobile customer sales retain the offer and sale controls without showing the purchase editor',async t=>{
  const seed = initial();
  seed.listings = [];
  const bike = {...fixture,stage:'listed',slot:0,spent:30000,ask:65000,nextVisit:1,faults:[]};
  bike.meetings = [createBuyer(bike,1,0,50,65000)];
  seed.branches[0].garage = [bike];
  const ui = await open(t,390,844,seed);
  await ui.tap('.bottom-nav [data-page=garage]');
  await ui.tap('[data-action=open-buyer]');
  await ui.text('#meeting-price-label','Müşteri teklifi');
  await ui.text('#meeting-negotiate','Pazarlık yap');
  assert.equal(await ui.page.locator('#live-purchase-prices').isVisible(),false);
  assert.ok(await ui.page.locator('#meeting-metrics').isVisible());
  await ui.tap('#meeting-confirm');
  await ui.page.waitForFunction(()=>JSON.parse(localStorage.getItem('motor-empire.v9')).sales.length===1);
  const state = await ui.state();
  assert.equal(state.sales[0].price,bike.meetings[0].price);
  assert.equal(state.branches[0].garage.length,0);
});

test('zero rounds lock all offer controls and show seller-price costs and profit',async t=>{
  const seed = act(inspected(),'meet-seller',fixture.id);
  const seller = seed.listings[0].seller;
  seller.round = 2;
  seller.patience = 2;
  seller.price = 45000;
  const ui = await open(t,320,568,seed);
  await ui.market(); await ui.row(); await ui.negotiation();
  await ui.editOffer();
  await ui.tap('[data-discount="20000"]');
  await ui.text('#live-extra-discount',signed(20000,20000/45000));
  await ui.tap('#meeting-submit-offer');
  await ui.page.waitForFunction(()=>document.querySelector('#meeting-round').textContent.includes('Kalan hak 0'));
  const saved = (await ui.state()).listings[0];
  assert.equal(saved.seller.round,3);
  assert.equal(saved.seller.playerOffer,25000);
  assert.notEqual(saved.seller.price,saved.seller.playerOffer);
  const stats = purchaseAnalysis(saved,saved.seller);
  const real = purchasePreview(stats,saved.seller.price);
  await ui.text('#live-total-cost',money(real.total));
  await ui.text('#live-sale-profit',signed(real.profit,real.profitShare));
  await ui.text('#live-extra-discount','0 TL');
  await ui.text('#live-seller-discount',signed(48000-saved.seller.price,(48000-saved.seller.price)/48000));
  const actual = String(saved.seller.price);
  assert.equal(await ui.page.locator('#player-offer').inputValue(),actual);
  assert.equal(await ui.page.locator('#player-offer-range').inputValue(),actual);
  for (const selector of ['#player-offer','#player-offer-range','#meeting-negotiate','#meeting-submit-offer',
    '[data-discount="5000"]','[data-discount="10000"]','[data-discount="20000"]']) {
    assert.ok(await ui.page.locator(selector).isDisabled(),selector);
  }
  assert.equal(await ui.page.locator('#purchase-offer-editor').isVisible(),false);
  assert.equal(await ui.page.locator('#meeting-negotiate').isVisible(),false);
  assert.ok(await ui.page.locator('#meeting-reject').isEnabled());
  assert.ok(await ui.page.locator('#meeting-confirm').isEnabled());
  assert.equal(await ui.page.locator('#live-total-cost').evaluate(el=>getComputedStyle(el).textAlign),'right');
  assert.equal(await ui.page.locator('#live-sale-profit').evaluate(el=>getComputedStyle(el).textAlign),'right');
});

for (const [id,urgency,discounted] of [['auto-0','urgent',true],['auto-2','patient',false]]) {
  test(`automatic purchase consumes one round and ${discounted ? 'updates the offer' : 'can refuse a discount'}`,async t=>{
    const listing = {...fixture,id,urgency};
    const start = synchronize({...newGame(),listings:[listing]},T).state;
    const inspectedState = synchronize(act(start,'pre-inspect',id,'full'),T+6*HOUR_MS).state;
    const seed = act(inspectedState,'meet-seller',id);
    const seller = seed.listings[0].seller;
    seller.profile.skill = 5;
    seller.patience = 3;
    const ui = await open(t,390,844,seed);
    await ui.market(); await ui.row(); await ui.negotiation();
    await ui.text('#meeting-negotiate','Pazarlık yap');
    assert.equal(await ui.page.locator('#player-offer').isVisible(),false);
    assert.equal(await ui.page.locator('#meeting-submit-offer').isVisible(),false);
    await ui.page.locator('#meeting-negotiate').waitFor({state:'visible'});
    const mainButtons = await ui.page.locator('#meeting-actions button:visible').allTextContents();
    assert.deepEqual(mainButtons.slice(0,2),['Pazarlık yap','Reddet']);
    assert.match(mainButtons[2],/^Satın al/);
    await ui.tap('#meeting-negotiate');
    await ui.page.waitForFunction(()=>JSON.parse(localStorage.getItem('motor-empire.v9')).listings[0].seller.round===1);
    const current = (await ui.state()).listings[0];
    assert.equal(current.seller.patience,2);
    assert.equal(current.seller.playerOffer,undefined);
    assert.equal(current.seller.price<seller.price,discounted);
    assert.ok(current.seller.price>=seller.limit);
    if (!discounted) assert.match(current.seller.speech,/indirim yapamam/);
    const analysis = purchaseAnalysis(current,current.seller);
    await ui.text('#meeting-speech',current.seller.speech);
    await ui.text('#live-seller-price',money(current.seller.price));
    await ui.text('#live-seller-discount',signed(analysis.discount,analysis.discountShare));
    await ui.text('#live-total-cost',money(analysis.total));
    await ui.text('#live-sale-profit',signed(analysis.profit,analysis.profitShare));
    await ui.editOffer();
    assert.equal(Number(await ui.page.locator('#player-offer').inputValue()),current.seller.price);
  });
}

function strategyFixture(strategy) {
  const seed = initial();
  seed.listings = [];
  seed.branches[0].garage = [{...fixture,stage:'inspected',slot:0,spent:29000,
    garageInspection:{package:'full',title:'Garaj ekspertizi',result:[],completedDay:1}}];
  const selling = act(seed,'list-strategy',fixture.id,{strategy,price:60000});
  const bike = selling.branches[0].garage[0];
  let meeting;
  for (let index=0;index<250;index++) {
    meeting = createBuyer(bike,1,index,50,roadValue(bike));
    if (strategy!=='conceal' || buyerComplaint(bike,`${meeting.id}:settled`)) break;
  }
  meeting.request='history';
  bike.meetings=[meeting];
  return selling;
}

test('mobile documented trade saves a customer answer and shows reviews and reputation',async t=>{
  const ui = await open(t,390,844,strategyFixture('documented'));
  await ui.tap('.bottom-nav [data-page=garage]');
  await ui.tap('[data-action=open-buyer]');
  await ui.tap('#meeting-questions > summary');
  await ui.tap('#meeting-answer-actions button:text-is("Belgeyi göster")');
  await ui.page.waitForFunction(()=>document.querySelector('#meeting-answer-history').textContent.includes('Belgeyi göster'));
  await ui.tap('#meeting-confirm');
  await ui.page.waitForFunction(()=>JSON.parse(localStorage.getItem('motor-empire.v9')).trade.reviews?.length===1);
  await ui.tap('.bottom-nav [data-page=home]');
  await ui.tap('[data-page=gallery-profile]');
  assert.match(await ui.page.locator('#gallery-rating').textContent(),/1 yorum/);
  assert.match(await ui.page.locator('#gallery-reviews').innerText(),/Deniz|\d\/5 ★/);
  await ui.tap('.bottom-nav [data-page=finance]');
  await ui.tap('summary:text-is("Satış stratejileri ve şikâyetler")');
  assert.match(await ui.page.locator('#finance-after-sales').innerText(),/Dürüst satış kârı/);
});

test('offline concealed sale shows choices after reload and books partial compensation once',async t=>{
  const seed = strategyFixture('conceal');
  const buyer = seed.branches[0].garage[0].meetings[0];
  const sold = act(seed,'sell',fixture.id,buyer.id);
  const ui = await open(t,320,568,sold);
  await ui.jump(sold.sales[0].complaint.due);
  await ui.page.waitForFunction(()=>JSON.parse(localStorage.getItem('motor-empire.v9')).sales[0].openComplaint);
  await ui.page.reload(); await ui.ready();
  await ui.tap('#complaint-shortcut');
  await ui.tap('summary:text-is("Çözüm seç")');
  assert.equal(await ui.page.locator('[data-action=resolve-complaint]').count(),4);
  await ui.tap('[data-action=resolve-complaint][data-index=compensation]');
  await ui.page.waitForFunction(()=>JSON.parse(localStorage.getItem('motor-empire.v9')).sales[0].complaintResult);
  const state = await ui.state();
  assert.equal(state.ledger.filter(row=>row.category==='compensation').length,1);
  assert.equal(state.sales[0].complaintResult.outcome,'compensation');
  assert.match(await ui.page.locator('#complaint-list').innerText(),/Tazminat/);
});

test('customer answer updates previous offer, live profit and saved price on mobile',async t=>{
  const seed = strategyFixture('documented');
  const bike = seed.branches[0].garage[0];
  const meeting = bike.meetings[0];
  meeting.price=30000;
  meeting.limit=45000;
  Object.assign(meeting.profile,{trust:100,mechanical:90,skepticism:0,budget:60000});
  while (chance(meeting.id,'answer:history:document')>=.8) meeting.id+='x';
  const ui = await open(t,320,568,seed);
  await ui.tap('.bottom-nav [data-page=garage]');
  await ui.tap('[data-action=open-buyer]');
  await ui.tap('#meeting-questions > summary');
  await ui.tap('#meeting-answer-actions button:text-is("Belgeyi göster")');
  await ui.page.waitForFunction(()=>document.querySelector('#buyer-price-change').textContent.includes('Önceki teklif'));
  const change = await ui.page.locator('#buyer-price-change').innerText();
  const buyer = (await ui.state()).branches[0].garage[0].meetings[0];
  assert.ok(buyer.price>meeting.price);
  assert.match(change,/30\.000 TL/);
  assert.ok(change.includes(money(buyer.price)) && change.includes('%'));
  assert.ok((await ui.page.locator('#meeting-metrics').innerText()).includes(money(buyer.price-bike.spent)));
  assert.equal(buyer.round,0);
  await ui.page.reload(); await ui.ready();
  await ui.tap('.bottom-nav [data-page=garage]'); await ui.tap('[data-action=open-buyer]');
  await ui.page.locator("#buyer-price-change").waitFor({state:"visible"});
  assert.equal(await ui.page.locator('#buyer-price-change').innerText(),change);
});

test('320×568 WebKit opens a branch, hires a manager and saves optional trading limits',async t=>{
  const ui = await open(t,320,568,{...initial(),cash:1000000});
  const {page} = ui;
  await ui.tap('.bottom-nav [data-page=business]');
  assert.equal(await page.locator('#business-title').innerText(),'Şubelerim');
  await ui.tap('#business-page > details > summary');
  assert.equal(await page.locator('#office-province option').count(),81);
  await page.selectOption('#office-province','6');
  await page.selectOption('#office-tier','1');
  await ui.tap('#open-office-form button');
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('motor-empire.v9')).branches.length===2);
  await page.waitForFunction(()=>document.querySelector('#branch option[value="2"]'));
  await page.selectOption('#branch','2');
  await ui.tap('#business-page [data-page=staff]');
  assert.match(await page.locator('#staff-branch').innerText(),/Ankara/);
  await page.selectOption('#staff-role','manager');
  await ui.tap('#hire-worker-form button');
  await page.waitForFunction(()=>document.querySelector('#staff-list').textContent.includes('Müdür'));
  await ui.tap('#staff-page [data-page=business]');
  await ui.tap('.business-card:nth-child(2) .risk-panel summary');
  const settings = page.locator('form[data-office-action=set-automation][data-branch="2"]');
  await settings.locator('[name=maxPrice]').fill('60000');
  await settings.locator('[name=budget]').fill('70000');
  await settings.locator('[name=buy]').check();
  await settings.locator('button').tap();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('motor-empire.v9')).branches[1].automation?.buy);
  const branch = (await ui.state()).branches[1];
  assert.equal(branch.tier,1);
  assert.equal(branch.automation.budget,70000);
});

test('320px WebKit configures staff stages and shows queue, deadline and completed automation',async t=>{
  const bike = {...fixture,id:'auto-webkit',province:34,disclosure:undefined,
    faults:['lastik'],damageHistory:[],condition:80};
  let state = act({...initial(),cash:190000,listings:[bike]},'buy',bike.id);
  for (const role of ['manager','inspector','master','sales']) state = act(state,'hire-worker',undefined,role);
  const ui = await open(t,320,568,state);
  const {page} = ui;
  await ui.tap('.bottom-nav [data-page=business]');
  await ui.tap('#business .business-card > details:first-of-type summary');
  const settings = page.locator('form[data-office-action=set-automation]');
  await settings.locator('[name=reserve]').fill('25000');
  for (const stage of ['inspect','repair','list','negotiate','sell']) await settings.locator(`[name=${stage}]`).check();
  await settings.locator('button').tap();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('motor-empire.v9')).branches[0].automation?.inspect);
  await ui.tap('.automation-report > summary');
  await ui.jump(DAY_MS);
  await page.waitForFunction(()=>document.querySelector('.automation-report')?.textContent.includes('Ekspertiz sırası'));
  assert.equal(await page.locator('.automation-report').evaluate(item=>item.open),true);
  assert.match(await page.locator('[data-next-office]').innerText(),/sa\./);
  await ui.jump(16*HOUR_MS);
  await page.waitForFunction(()=>document.querySelector('.automation-report')?.textContent.includes('İlan açma'));
  assert.match(await page.locator('.automation-report').innerText(),/Yamaha R25/);
  assert.equal((await ui.state()).branches[0].garage[0].stage,'listed');
  await ui.tap('.bottom-nav [data-page=garage]');
  await ui.tap('[data-action=pause-bike-automation]');
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('motor-empire.v9')).branches[0].garage[0].autoPaused);
  await ui.text('[data-action=pause-bike-automation]','Otomasyona bırak');
});

test('390px WebKit renders both Primavera generations and changes only masked pixels',async t=>{
  const vespa = {...fixture,id:'vespa-webkit',name:'Vespa Primavera 125',year:2024,
    condition:94,disclosure:undefined,faults:[],damageHistory:[],color:'#c93838',colorName:'Kırmızı'};
  const ui = await open(t,390,844,{...initial(),listings:[vespa]});
  await ui.market();
  await ui.page.locator('.listing-row canvas').waitFor({state:'visible'});
  const colors = await ui.page.evaluate(async ()=>{
    const {loadSprite} = await import('/sprite.mjs?v=0.16.1');
    const name = 'Vespa Primavera 125';
    const red = await loadSprite({name,year:2024,color:'#c93838'});
    const white = await loadSprite({name,year:2024,color:'#eae6da'});
    const original = await loadSprite({name,year:2021,color:'#c93838'});
    const yusuf = await loadSprite({name:'KTM 1390 Super Duke R',year:2024,color:'#e86920',paintAccent:'#292b2e'});
    const pixels = ({image})=>image.getContext('2d').getImageData(0,0,image.width,image.height).data;
    const a = pixels(red), b = pixels(white), c = pixels(original);
    let changes=0, preserved=0, changedAlpha=0, newGeneration=0;
    for (let i=0;i<a.length;i+=4) {
      if (a[i+3]!==b[i+3]) changedAlpha++;
      if (a[i+3] && a[i]!==b[i]) changes++;
      else if (a[i+3] && a[i+1]===b[i+1] && a[i+2]===b[i+2]) preserved++;
      if (a[i+3]!==c[i+3]) newGeneration++;
    }
    return {changes,preserved,changedAlpha,newGeneration,yusufWidth:yusuf?.image.width,representative:red.representative};
  });
  assert.ok(colors.changes>1000 && colors.preserved>1000 && colors.newGeneration>1000);
  assert.equal(colors.changedAlpha,0);
  assert.equal(colors.yusufWidth,640);
  assert.equal(colors.representative,true);
});

function notificationSeed({auto=false,price=65000}={}) {
  const listing = {...fixture,province:34,disclosure:undefined,faults:[],damageHistory:[],condition:100};
  let state = act(act(act({...initial(),listings:[listing]},'buy',fixture.id),'inspect',fixture.id),'list',fixture.id);
  const bike = state.branches[0].garage[0];
  bike.nextVisit = 12;
  bike.meetings = [createBuyer(bike,1,0,50,100000,{name:'Deniz Kaya',price})];
  if (auto) {
    state = act(act(state,'hire-worker',undefined,'manager'),'hire-worker',undefined,'sales');
    state = act(state,'set-automation',undefined,{buy:false,sell:true,maxPrice:0,minProfit:1000,budget:0,brand:'',minCc:0,maxCc:3000});
  }
  return state;
}

test('320px WebKit live manual sale opens loss details, filters history and persists read and cleared states',async t=>{
  const ui = await open(t,320,568,notificationSeed({price:40000}));
  const {page} = ui;
  await ui.tap('.bottom-nav [data-page=garage]');
  await ui.tap('[data-action=open-buyer]');
  await ui.tap('#meeting-confirm');
  await page.locator('.sale-toast[data-tone=loss]').waitFor({state:'visible'});
  assert.equal(await page.locator('#notification-count').innerText(),'3');
  await ui.tap('.sale-toast');
  await page.locator('#notification-detail-content canvas').waitFor({state:'visible'});
  const detail = await page.locator('#notification-detail-content').innerText();
  assert.match(detail,/Yamaha R25/);
  assert.match(detail,/Oyuncu · Manuel satış/);
  assert.match(detail,/Model yılı 2021/);
  assert.match(detail,/Alış fiyatı\s+48\.000 TL/);
  assert.match(detail,/Gerçekleşen zarar\s+-8\.450 TL/);
  assert.match(detail,/Yatırım getirisi\s+-%17,44/);
  await ui.text('#notification-count','2');
  await ui.tap('#notification-back');
  await page.selectOption('#notification-filter','sale');
  assert.equal(await page.locator('.notification-row').count(),1);
  await ui.tap('#notification-clear');
  await ui.tap('#notification-clear');
  await page.waitForFunction(()=>!JSON.parse(localStorage.getItem('motor-empire.v9')).inbox.items.some(item=>item.type==='sale'));
  await page.reload(); await ui.ready();
  assert.equal(await page.locator('.sale-toast').count(),0);
  await ui.tap('#notification-bell');
  assert.equal(await page.locator('.notification-row').count(),2);
  await ui.tap('#notification-read-all');
  await page.locator('#notification-count').waitFor({state:'hidden'});
});

test('390px WebKit automatic sale appears on Finance and dismisses after eight seconds',async t=>{
  const ui = await open(t,390,844,notificationSeed({auto:true}));
  await ui.tap('.bottom-nav [data-page=finance]');
  await ui.jump(DAY_MS);
  const toast = ui.page.locator('.sale-toast[data-tone=gain]');
  await toast.waitFor({state:'visible'});
  assert.match(await toast.innerText(),/Yamaha R25 · 2021/);
  assert.equal(await ui.page.locator('#finance-page').isVisible(),true);
  await toast.waitFor({state:'detached',timeout:9200});
  await ui.tap('#notification-bell');
  await ui.page.selectOption('#notification-filter','sale');
  assert.equal(await ui.page.locator('.notification-row').count(),1);
});

test('844px WebKit offline sale is retained without a replay toast and type settings persist',async t=>{
  const seed = notificationSeed({auto:true});
  const ui = await open(t,844,390,seed);
  await ui.jump(DAY_MS);
  await ui.page.reload(); await ui.ready();
  await ui.page.locator('#offline-summary[open]').waitFor();
  await ui.tap('#offline-summary form button');
  assert.equal(await ui.page.locator('.sale-toast').count(),0);
  await ui.tap('#notification-bell');
  await ui.page.selectOption('#notification-filter','sale');
  assert.equal(await ui.page.locator('.notification-row').count(),1);
  await ui.tap('#notification-history details summary');
  await ui.page.getByLabel('Motosiklet satışı',{exact:true}).uncheck();
  await ui.page.waitForFunction(()=>JSON.parse(localStorage.getItem('motor-empire.v9')).inbox.muted.sale);
  await ui.page.reload(); await ui.ready();
  await ui.tap('#notification-bell');
  await ui.tap('#notification-history details summary');
  assert.equal(await ui.page.getByLabel('Motosiklet satışı',{exact:true}).isChecked(),false);
});

test('mobile WebKit can open an automatic sale notification over an active seller dialogue',async t=>{
  const seed = notificationSeed({auto:true});
  seed.listings = [{...fixture,id:'other-listing'}];
  const ui = await open(t,390,844,seed);
  await ui.market(); await ui.row(); await ui.negotiation();
  await ui.page.locator('#meeting[open]').waitFor();
  await ui.jump(DAY_MS);
  await ui.page.locator('#meeting .sale-toast').waitFor({state:'visible'});
  await ui.tap('.sale-toast');
  assert.equal(await ui.page.locator('#notification-detail').isVisible(),true);
  assert.equal(await ui.page.locator('#meeting').evaluate(item=>item.open),true);
});

function garageFixture(tier,count) {
  const state = initial();
  state.listings = [];
  state.branches[0].tier = tier;
  state.branches[0].garage = catalog.slice(0,count).map((model,slot)=>{
    const paint = paintOptions(model,model.lastYear)[0];
    return {id:`garage-test-${slot}`,name:model.name,slot,stage:'ready',condition:100,year:model.lastYear,km:2000,
      value:100000,price:60000,spent:60000,faults:[],color:paint.hex,paintAccent:paint.accent,colorName:paint.name};
  });
  return state;
}

for (const [tier,bays,area,width,height] of [[0,2,80,320,568],[1,5,180,390,844],[2,10,350,390,844],[3,20,700,390,844],[4,40,1400,390,844]]) {
  test(`mobile WebKit renders all ${bays} garage bays in one scene with tap selection`,async t=>{
    const seed = garageFixture(tier,bays);
    const ui = await open(t,width,height,seed);
    const {page} = ui;
    await ui.tap('.bottom-nav [data-page=garage]');
    const canvas = page.locator('#garage-art');
    await canvas.scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>document.querySelector('#garage-art').width!==1536);
    assert.equal(await page.locator('#garage-page canvas#garage-art').count(),1);
    assert.equal(await page.locator('#bay-pages').count(),0);
    assert.match(await page.locator('.garage-overview').innerText(),new RegExp(`${number.format(area)} m² · ${bays}/${bays} parkta`.replaceAll('.','\\.')));
    const plan = garageLayout(bays);
    const parking = garageParking(plan,seed.branches[0].garage);
    const {bike,bay} = parking.at(-1);
    const bounds = await canvas.boundingBox();
    const scale = fitGarage(plan,bounds.width,bounds.height);
    const location = {
      x:bounds.width/2+(bay.x-plan.width/2)*scale,
      y:bounds.height/2+(bay.y-plan.height/2-plan.bikeWidth*.28)*scale,
    };
    if (process.env.GARAGE_SCREENSHOTS) {
      const centerScene = ()=>canvas.evaluate(node=>node.scrollIntoView({block:'center'}));
      await centerScene();
      await page.waitForTimeout(1300);
      await canvas.screenshot({path:`${process.env.GARAGE_SCREENSHOTS}/garage-${bays}.png`});
      const focus = [...parking].sort((a,b)=>Math.hypot(a.bay.x-plan.width/2,a.bay.y-plan.height/2)-
        Math.hypot(b.bay.x-plan.width/2,b.bay.y-plan.height/2))[0].bay;
      const anchor = {x:bounds.width/2+(focus.x-plan.width/2)*scale,y:bounds.height/2+(focus.y-plan.height/2-28)*scale};
      for (const magnification of [2,3,5]) {
        await canvas.evaluate((node,{x,y,magnification})=>{
          const box = node.getBoundingClientRect();
          const send = (type,id,delta)=>node.dispatchEvent(new PointerEvent(type,{
            pointerType:'touch',pointerId:id,clientX:box.left+x+delta,clientY:box.top+y,bubbles:true,
          }));
          send('pointerdown',1,-12);
          send('pointerdown',2,12);
          send('pointermove',1,-12*magnification);
          send('pointermove',2,12*magnification);
          send('pointerup',1,-12*magnification);
          send('pointerup',2,12*magnification);
        },{...anchor,magnification});
        await ui.text('.zoom-value',`%${magnification*100}`);
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        await canvas.screenshot({path:`${process.env.GARAGE_SCREENSHOTS}/garage-${bays}-${magnification*100}.png`});
        await ui.tap('#zoom-reset');
        await centerScene();
      }
    }
    await canvas.tap({position:location});
    await ui.text('#detail-name',bike.name);
    await ui.tap('#bike-detail form button');
    if (bays===40) {
      // Track paints of this canvas only, after the art and thumbnail requests have settled.
      await canvas.evaluate(node=>{
        const context = node.getContext('2d');
        const draw = context.drawImage.bind(context);
        node.scenePaints = 0;
        context.drawImage = (...args)=>{
          if (args.length===9) node.scenePaints++;
          return draw(...args);
        };
      });
      await page.waitForTimeout(550);
      const idle = await canvas.evaluate(node=>node.scenePaints);
      await page.waitForTimeout(280);
      assert.equal(await canvas.evaluate(node=>node.scenePaints),idle);
      await canvas.evaluate(canvas=>{
        const box = canvas.getBoundingClientRect();
        const send = (type,id,x,y)=>canvas.dispatchEvent(new PointerEvent(type,{
          pointerType:'touch',pointerId:id,clientX:box.left+x,clientY:box.top+y,bubbles:true,
        }));
        const {width:w,height:h} = box;
        send('pointerdown',1,w*.47,h*.48);
        send('pointerdown',2,w*.53,h*.52);
        send('pointermove',1,w*.15,h*.30);
        send('pointermove',2,w*.85,h*.70);
        send('pointerup',1,w*.15,h*.30);
        send('pointerup',2,w*.85,h*.70);
      });
      assert.ok(parseInt((await page.locator('.zoom-value').innerText()).slice(1),10)>200);
      const frame = ()=>canvas.evaluate(el=>el.toDataURL());
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      const before = await frame();
      const rect = await canvas.boundingBox();
      await page.mouse.move(rect.x+rect.width*.5,rect.y+rect.height*.5);
      await page.mouse.down();
      await page.mouse.move(rect.x+rect.width*.72,rect.y+rect.height*.71,{steps:9});
      await page.mouse.up();
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      assert.notEqual(await frame(),before);
      assert.equal(await page.locator('#bike-detail').evaluate(node=>node.open),false);
      await ui.tap('#zoom-reset');
      await ui.text('.zoom-value','%100');
      await canvas.tap({position:location});
      await ui.text('#detail-name',bike.name);
    }
  });
}

test('mobile WebKit previews and confirms the existing upgrade price and immediately uses the larger garage',async t=>{
  const state = {...garageFixture(0,1),cash:2000000};
  const ui = await open(t,390,844,state);
  await ui.tap('.bottom-nav [data-page=business]');
  await ui.tap('[data-action=preview-upgrade]');
  const {page} = ui;
  assert.match(await page.locator('#garage-upgrade-spec').innerText(),/180 m² · 5 bölme/);
  assert.match(await page.locator('#garage-upgrade-confirm').innerText(),/500\.000 TL/);
  assert.equal((await ui.state()).cash,state.cash);
  await ui.tap('#garage-upgrade-confirm');
  await page.waitForFunction(()=>document.querySelector('.garage-overview').textContent.includes('1/5 parkta'));
  assert.equal((await ui.state()).cash,state.cash-500000);
  assert.equal((await ui.state()).branches[0].garage[0].id,state.branches[0].garage[0].id);
});

test('mobile WebKit leaves a shipping motorcycle in stock and off the scene',async t=>{
  const seed = garageFixture(2,0);
  seed.listings = [fixture];
  const state = act(seed,'buy',fixture.id);
  const ui = await open(t,390,844,state);
  await ui.tap('.bottom-nav [data-page=garage]');
  await ui.text('.garage-overview','Servis ve galeri · 350 m² · 0/10 parkta');
  assert.match(await ui.page.locator('#garage').innerText(),/Yolda/);
});

test('320px WebKit shows sparse real market history, period selection, regional prices and a touch chart after catch-up',async t=>{
  const seed = initial();
  delete seed.economy;
  const ui = await open(t,320,568,seed);
  const {page} = ui;
  await ui.market();
  await ui.tap('#market-analysis-open');
  await page.locator('#market-analysis-page').waitFor({state:'visible'});
  assert.match(await page.locator('#analysis-history-status').innerText(),/yeterli geçmiş veri/);
  assert.equal(await page.locator('#analysis-chart').isVisible(),false);
  assert.equal(await page.locator('#analysis-current-price').innerText(),'Güncel ilan yok');
  assert.match(await page.locator('#analysis-latest-price').innerText(),/48\.000 TL · Gün 1/);
  await page.selectOption('#analysis-period','30');
  await page.selectOption('#analysis-year','2021');
  assert.match(await page.locator('#analysis-current-price').innerText(),/48\.000 TL/);
  await ui.tap('#analysis-tab-cities');
  assert.equal(await page.locator('#analysis-regions > article').count(),81);
  await page.fill('#analysis-city-search','Bayburt');
  assert.match(await page.locator('#analysis-regions').innerText(),/Bayburt/);
  assert.equal(await page.locator('#analysis-regions > article').count(),1);
  await ui.tap('#analysis-tab-summary');
  await ui.jump(31*DAY_MS);
  await page.locator('#analysis-chart').waitFor({state:'visible'});
  assert.match(await page.locator('#analysis-history-status').innerText(),/30 günlük aralıkta/);
  assert.equal((await ui.state()).economy.history.length,32);
  await ui.tap('#analysis-chart');
  assert.match(await page.locator('#analysis-point-value').innerText(),/Gün .* TL .* ilan/);
  await page.selectOption('#analysis-period','90');
  assert.match(await page.locator('#analysis-history-status').innerText(),/90 günlük aralıkta/);
  await page.selectOption('#analysis-period','7');
  assert.match(await page.locator('#analysis-history-status').innerText(),/7 günlük aralıkta/);
});

test('landscape WebKit retrieves offline market news once through the existing bell',async t=>{
  const seed = initial();
  delete seed.economy;
  seed.day = 68;
  const ui = await open(t,844,390,seed);
  await ui.jump(10*DAY_MS);
  await ui.page.reload();
  await ui.ready();
  await ui.page.locator('#offline-summary[open]').waitFor();
  await ui.tap('#offline-summary form button');
  await ui.tap('#notification-bell');
  await ui.page.selectOption('#notification-filter','economy');
  const news = ui.page.locator('.notification-row');
  assert.equal(await news.count(),1);
  await ui.tap('.notification-row');
  assert.match(await ui.page.locator('#notification-detail-content').innerText(),/Denge dönemi|Piyasa haberi/);
  await ui.page.reload();
  await ui.ready();
  const saved = await ui.state();
  assert.equal(saved.inbox.items.filter(row=>row.type==='economy').length,1);
});

test('390px WebKit four full-screen tabs show deals, ranked cities and persisted economics without writing to the save',async t=>{
  let seed = synchronize(synchronize(initial(),T+60*DAY_MS).state,T+78*DAY_MS).state;
  const ui = await open(t,390,844,seed);
  const {page} = ui;
  await ui.market();
  await ui.tap('#market-analysis-open');
  const saved = await ui.state();
  const screenshot = async id=>{
    if (!process.env.MARKET_SCREENSHOTS) return;
    const viewport = page.viewportSize();
    const height = {ozet:1130,ekonomi:1020}[id];
    if (height) await page.setViewportSize({...viewport,height});
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.waitForTimeout(220);
    await page.screenshot({path:`${process.env.MARKET_SCREENSHOTS}/${id}.png`});
    if (height) await page.setViewportSize(viewport);
  };
  await page.locator('#analysis-bike').waitFor({state:'visible'});
  await page.selectOption('#analysis-period','30');
  await screenshot('ozet');
  await ui.tap('#analysis-tab-opportunities');
  assert.match(await page.locator('#analysis-opportunities').innerText(),/Tahmini satış.*Nakliye.*Net kâr.*ROI/s);
  await screenshot('firsatlar');
  await ui.tap('.analysis-deal button');
  await page.locator('#listing-detail[open]').waitFor();
  await ui.tap('#listing-detail form button');
  assert.equal(await page.locator('#analysis-deals').isVisible(),true);
  await ui.tap('#analysis-tab-cities');
  const amounts = index=>page.locator(`.analysis-city dd:nth-of-type(${index})`).allTextContents()
    .then(values=>values.map(value=>Number(value.replace(/[^0-9-]/g,''))));
  const prices = await amounts(1);
  assert.deepEqual(prices,[...prices].sort((a,b)=>a-b));
  await page.selectOption('#analysis-city-sort','profit');
  const profits = await amounts(3);
  assert.deepEqual(profits,[...profits].sort((a,b)=>b-a));
  await screenshot('sehirler');
  await page.fill('#analysis-city-search','sanliurfa');
  assert.equal(await page.locator('.analysis-city h4').innerText(),'Şanlıurfa');
  await ui.tap('#analysis-tab-economy');
  assert.equal(await page.locator('#analysis-macro .analysis-reading').count(),7);
  assert.match(await page.locator('#analysis-news').innerText(),/Denge dönemi/);
  await screenshot('ekonomi');
  assert.deepEqual(await ui.state(),saved);
  await ui.tap('.market-center-back');
  assert.equal(await page.locator('#market-page').isVisible(),true);
});

test('landscape WebKit shows an empty opportunity list and allows keyboard tab navigation',async t=>{
  const ui = await open(t,844,390,{...initial(),listings:[]});
  await ui.market();
  await ui.tap('#market-analysis-open');
  await ui.page.locator('#analysis-tab-summary').press('ArrowRight');
  assert.equal(await ui.page.locator('#analysis-tab-opportunities').getAttribute('aria-selected'),'true');
  assert.match(await ui.page.locator('#analysis-opportunities').innerText(),/beklenen net kârı pozitif olan ilan yok/);
  await ui.page.locator('#analysis-tab-opportunities').press('End');
  assert.equal(await ui.page.locator('#analysis-economy').isVisible(),true);
});

test('graphics 3D settings are opt-in and a non-prototype garage retains 2D and its save',async t=>{
  const seed = garageFixture(1,1);
  const ui = await open(t,320,568,seed);
  await ui.tap('[data-page=garage]');
  assert.ok(await ui.page.locator('#garage-art').isVisible());
  assert.equal(await ui.page.locator('#garage-3d-host canvas').count(),0);
  await ui.tap('#graphics-settings summary');
  await ui.page.selectOption('#graphics-form [name=mode]','3d');
  assert.ok(await ui.page.locator('#garage-art').isVisible());
  assert.match(await ui.page.locator('#graphics-message').innerText(),/10/);
  assert.deepEqual((await ui.state()).branches,JSON.parse(JSON.stringify(seed.branches)));
  await ui.page.reload();
  await ui.ready();
  await ui.tap('[data-page=garage]');
  assert.equal(await ui.page.locator('#graphics-form [name=mode]').inputValue(),'3d');
});

test('graphics WebGL failure falls back to the original 2D garage',async t=>{
  const ui = await open(t,390,844,garageFixture(2,1));
  await ui.page.evaluate(()=>{
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...options){
      return kind==='webgl2' ? null : get.call(this,kind,...options);
    };
  });
  await ui.tap('[data-page=garage]');
  await ui.tap('#graphics-settings summary');
  await ui.page.selectOption('#graphics-form [name=mode]','3d');
  await ui.page.waitForFunction(()=>/WebGL/.test(document.querySelector('#graphics-message').textContent));
  assert.ok(await ui.page.locator('#garage-art').isVisible());
  assert.equal((await ui.state()).branches[0].garage.length,1);
});

test('graphics garage loads GLB, applies quality, moves camera and switches back to 2D',async t=>{
  const seed = garageFixture(2,0);
  const models = [['yamaha-mt25',2024,'#292b2e'],['kawasaki-z900',2025,'#639d34'],['ktm-super-duke1390',2024,'#e86920','#292b2e']];
  seed.branches[0].garage = models.map(([id,year,color,paintAccent],slot)=>({
    id:'graphics-'+id,name:catalog.find(model=>model.key===id || model.id===id).name,slot:[0,4,8][slot],
    stage:slot===0?'inspected':'ready',year,color,paintAccent,condition:100,km:1390,value:160000,price:120000,spent:120000,
    faults:slot===0?['lastik']:[],
  }));
  const ui = await open(t,390,844,seed);
  const {page} = ui;
  await page.emulateMedia({reducedMotion:'reduce'});
  await ui.tap('[data-page=garage]');
  await ui.tap('#graphics-settings summary');
  await page.selectOption('#graphics-form [name=fps]','30');
  await page.selectOption('#graphics-form [name=quality]','medium');
  await page.locator('#graphics-form [name=meter]').check();
  const webgl = await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'));
  await page.selectOption('#graphics-form [name=mode]','3d');
  if (!webgl) {
    await page.waitForFunction(()=>/WebGL/.test(document.querySelector('#graphics-message').textContent));
    assert.ok(await page.locator('#garage-art').isVisible());
    t.diagnostic('Browser has no WebGL2. Verified fallback.');
    return;
  }
  const canvas = page.locator('#garage-3d-host canvas');
  await page.waitForFunction(()=>document.querySelector('#garage-3d-host canvas')?.dataset.glb==='ready');
  await canvas.evaluate(node=>node.scrollIntoView({block:'center'}));
  assert.equal(await canvas.getAttribute('data-quality'),'medium');
  assert.equal(await canvas.getAttribute('data-visible-bikes'),'3');
  assert.match(await page.locator('#graphics-stock-note').innerText(),/3 motosiklet özgün 2D/);
  assert.ok(await page.locator('#graphics-meter').isVisible());
  const name = process.env.GRAPHICS_SCREENSHOTS;
  if(name) await canvas.screenshot({path:name+'/garage-angle-1.png'});
  const before = await canvas.screenshot();
  const bounds = await canvas.boundingBox();
  await page.mouse.move(bounds.x+bounds.width*.55,bounds.y+bounds.height*.55);
  await page.mouse.down();
  await page.mouse.move(bounds.x+bounds.width*.79,bounds.y+bounds.height*.62,{steps:12});
  await page.mouse.up();
  await page.waitForTimeout(350);
  assert.notDeepEqual(await canvas.screenshot(),before);
  if(name) await canvas.screenshot({path:name+'/garage-angle-2.png'});
  if (process.env.GRAPHICS_CHROMIUM) {
    const session=await page.context().newCDPSession(page);
    const x=bounds.x+bounds.width/2, y=bounds.y+bounds.height/2;
    const gesture=(type,spacing=0)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'
      ? [] : [{x:x-spacing,y,id:1},{x:x+spacing,y,id:2}]});
    const unzoomed=await canvas.screenshot();
    await gesture('touchStart',18);
    for(const distance of [25,35,49,62]) await gesture('touchMove',distance);
    await gesture('touchEnd');
    await page.waitForTimeout(300);
    assert.notDeepEqual(await canvas.screenshot(),unzoomed);
    await session.detach();
  }
  t.diagnostic('Three render sample '+await canvas.getAttribute('data-measure'));
  for (const {bike,bay} of garageParking(garageLayout(10),seed.branches[0].garage)) {
    await ui.tap('#graphics-reset-camera');
    await canvas.evaluate(node=>node.scrollIntoView({block:'center'}));
    await page.waitForTimeout(520);
    const [x,z]=worldBays[bay.index];
    const point=await canvas.evaluate(async (node,{x,z,y})=>{
      const Three=await import('/graphics/vendor/three.module.min.js');
      const {width,height}=node.getBoundingClientRect();
      const camera=new Three.PerspectiveCamera(39,width/height,.07,110);
      camera.position.set(15,17.2,21);
      camera.lookAt(0,.2,0);
      camera.updateMatrixWorld();
      const p=new Three.Vector3(x,y,z).project(camera);
      return {x:(p.x+1)*width/2,y:(1-p.y)*height/2};
    },{x,z,y:(bay.index<3?.466:.109)+.58});
    await canvas.tap({position:point});
    const detail=page.locator('#bike-detail');
    await detail.waitFor({state:'visible',timeout:4000});
    assert.equal(await page.locator('#detail-name').innerText(),bike.name);
    assert.match(await page.locator('#graphics-detail-status').innerText(),/Özgün 2D/);
    if(name) {
      await page.locator('#detail-image').waitFor();
      await detail.screenshot({path:name+'/'+bike.id+'.png'});
    }
    await ui.tap('#bike-detail form button');
  }
  const canLose=await canvas.evaluate(node=>{
    const extension=node.getContext('webgl2').getExtension('WEBGL_lose_context');
    if (!extension) return false;
    window.restoreTestContext=()=>extension.restoreContext();
    extension.loseContext();
    return true;
  });
  if (canLose) {
    await page.locator('#garage-3d[data-renderer=lost]').waitFor({state:'attached'});
    assert.ok(await page.locator('#garage-art').isVisible());
    await page.evaluate(()=>window.restoreTestContext());
    await canvas.waitFor({state:'visible'});
  }
  await page.selectOption('#graphics-form [name=mode]','2d');
  assert.ok(await page.locator('#garage-art').isVisible());
  assert.equal(await canvas.count(),0);
  assert.equal((await ui.state()).branches[0].garage.length,3);
});

test('graphics inventory refreshes after manager sale and excludes transport',async t=>{
  const seed=notificationSeed({auto:true});
  seed.branches[0].tier=2;
  const listing={...fixture,id:'graphics-shipping',province:65};
  seed.cash=150000;
  seed.listings=[listing];
  const withTransport=act(seed,'buy',listing.id);
  assert.equal(withTransport.branches[0].garage.length,2);
  const ui=await open(t,390,844,withTransport);
  await ui.tap('.bottom-nav [data-page=garage]');
  await ui.page.locator('#graphics-settings summary').press('Enter');
  await ui.page.selectOption('#graphics-form [name=mode]','3d');
  await ui.page.waitForFunction(()=>['ready','unavailable'].includes(document.querySelector('#garage-3d').dataset.renderer));
  const canvas=ui.page.locator('#garage-webgl');
  if(await canvas.count()) assert.equal(await canvas.getAttribute('data-visible-bikes'),'1');
  assert.match(await ui.page.locator('#garage-stock-summary').innerText(),/Parkta 1 · Nakliyede 1 · Rezerve 1 · Boş 8/);
  await ui.jump(DAY_MS);
  await ui.page.locator('.sale-toast').waitFor({state:'visible'});
  assert.equal((await ui.state()).sales.length,1);
  assert.match(await ui.page.locator('#garage-stock-summary').innerText(),/Parkta 0 · Nakliyede 1 · Rezerve 1 · Boş 9/);
  if(await canvas.count()) {
    await ui.page.waitForFunction(()=>document.querySelector('#garage-webgl')?.dataset.visibleBikes==='0');
  }
});

test('graphics UASTC GLB transcodes, uploads and releases shared texture and geometry once',async t=>{
  const {page}=await open(t,390,844,initial());
  const outcome=await page.evaluate(async ()=>{
    const three=await import('/graphics/vendor/three.module.min.js');
    const {createAssets}=await import('/graphics/assets.mjs');
    const canvas=document.createElement('canvas');
    if (!canvas.getContext('webgl2')) return null;
    const renderer=new three.WebGLRenderer({canvas});
    renderer.setSize(64,64,false);
    const pool=createAssets(renderer);
    const url='/tests/fixtures/checker-basis.glb';
    const a=pool.acquire(url), b=pool.acquire(url);
    const [first,second]=await Promise.all([a.model,b.model]);
    let mesh,clone;
    first.traverse(node=>{if(node.isMesh) mesh=node;});
    second.traverse(node=>{if(node.isMesh) clone=node;});
    const texture=mesh.material.map;
    const scene=new three.Scene();
    const camera=new three.PerspectiveCamera(45,1,.1,10);
    camera.position.z=3;
    scene.add(first,new three.AmbientLight(0xffffff,3));
    renderer.render(scene,camera);
    const gl=renderer.getContext();
    const texels=[[16,16],[26,16]].map(([x,y])=>{
      const pixel=new Uint8Array(4);gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
      return [...pixel];
    });
    const before={...renderer.info.memory};
    let disposed=0;
    texture.addEventListener('dispose',()=>disposed++);
    a.release();
    await Promise.resolve();
    const afterFirst=disposed;
    first.removeFromParent();
    b.release();
    await Promise.resolve();
    const result={shared:mesh.geometry===clone.geometry&&texture===clone.material.map,
      width:texture.image.width,height:texture.image.height,mips:texture.mipmaps.length,
      compressed:texture.isCompressedTexture,texels,before,after:{...renderer.info.memory},afterFirst,disposed};
    const pending=pool.acquire(url);
    pool.dispose();
    pool.dispose();
    result.canceled=await pending.model.then(()=>false,error=>error.name==='AbortError');
    renderer.dispose();
    renderer.forceContextLoss();
    return result;
  });
  if(!outcome) {t.skip('WebGL2 unavailable');return;}
  assert.deepEqual([outcome.width,outcome.height,outcome.mips],[32,32,6]);
  assert.equal(outcome.shared,true);
  assert.equal(outcome.compressed,true);
  assert.notDeepEqual(outcome.texels[0],outcome.texels[1]);
  assert.equal(outcome.afterFirst,0);
  assert.equal(outcome.disposed,1);
  assert.ok(outcome.after.textures<outcome.before.textures);
  assert.ok(outcome.after.geometries<outcome.before.geometries);
  assert.equal(outcome.canceled,true);
  t.diagnostic(JSON.stringify(outcome));
});

test('graphics four profiles apply distinct real render settings and explicit reflection and MSAA overrides',async t=>{
  const {page}=await open(t,390,844,initial());
  const result=await page.evaluate(async ()=>{
    const {createRenderer}=await import('/graphics/renderer.mjs');
    const {DEFAULT_GRAPHICS}=await import('/graphics/config.mjs');
    const canvas=document.createElement('canvas');
    canvas.style.cssText='position:fixed;inset:0;width:320px;height:210px';
    if(!canvas.getContext('webgl2',{antialias:false})) return null;
    document.body.append(canvas);
    const settings={...DEFAULT_GRAPHICS,aa:false};
    const scene=createRenderer(canvas,settings,{status(){}});
    const profiles=[];
    for (const quality of ['low','medium','high','ultra']) {
      scene.updateOptions({...settings,quality});
      profiles.push(scene.metrics());
    }
    scene.updateOptions({...settings,reflections:'off',shadows:'off'});
    const off=scene.metrics();
    scene.dispose();
    canvas.remove();
    return {profiles,off};
  });
  if(!result) {t.skip('WebGL2 unavailable');return;}
  assert.deepEqual(result.profiles.map(p=>p.surface),[128,256,512,1024]);
  assert.deepEqual(result.profiles.map(p=>p.shadow),[0,512,1024,2048]);
  assert.deepEqual(result.profiles.map(p=>p.reflection),[.22,.50,.78,1]);
  for(const pair of result.profiles.slice(1).entries()) assert.ok(pair[1].width>result.profiles[pair[0]].width);
  assert.equal(result.off.aa,false);
  assert.deepEqual(result.profiles.map(p=>p.environmentSize),[64,128,128,256]);
  assert.deepEqual(result.profiles.map(p=>p.detailedSurfaces),[false,false,true,true]);
  assert.equal(result.off.environment,false);
  assert.equal(result.off.environmentSize,0);
  assert.equal(result.off.shadow,0);
});

test('graphics canvas bounds orbit and dolly, reveals the interior and isolates touch callouts',async t=>{
  const {page}=await open(t,844,390,initial());
  await page.emulateMedia({reducedMotion:'reduce'});
  const state=await page.evaluate(async ()=>{
    const {createRenderer}=await import('/graphics/renderer.mjs');
    const {DEFAULT_GRAPHICS}=await import('/graphics/config.mjs');
    const canvas=document.createElement('canvas');
    canvas.className='orbit-test';
    const host=document.createElement('div');
    host.className='graphics-canvas';
    host.style.cssText='position:fixed;inset:4px auto auto 15px;width:425px;z-index:30';
    host.append(canvas);
    document.body.append(host);
    if(!canvas.getContext('webgl2',{antialias:false})) return null;
    const renderer=createRenderer(canvas,{...DEFAULT_GRAPHICS,quality:'low',shadows:'off',reflections:'off',aa:false},
      {status(){},select(){window.orbitSelected=true;}});
    window.orbitTest={renderer,canvas,host};
    return renderer.cameraState();
  });
  if(!state) {t.skip('WebGL2 unavailable');return;}
  const styles=await page.locator('.orbit-test').evaluate(canvas=>{
    const css=getComputedStyle(canvas);
    const prevented=canvas.dispatchEvent(new Event('contextmenu',{cancelable:true}));
    return [css.touchAction,css.getPropertyValue('user-select')||css.getPropertyValue('-webkit-user-select'),css.getPropertyValue('-webkit-touch-callout'),prevented,
      getComputedStyle(document.body).userSelect];
  });
  assert.deepEqual(styles.slice(0,2),['none','none']);
  if(styles[2]) assert.equal(styles[2],'none');
  assert.equal(styles[3],false);
  assert.notEqual(styles[4],'none');
  const result=await page.evaluate(async ()=>{
    const {renderer,canvas}=window.orbitTest;
    const wheel=deltaY=>canvas.dispatchEvent(new WheelEvent('wheel',{deltaY,cancelable:true}));
    for(let i=0;i<55;i++) wheel(-140);
    await new Promise(requestAnimationFrame);
    const closest=renderer.cameraState();
    for(let i=0;i<90;i++) wheel(140);
    await new Promise(requestAnimationFrame);
    const farthest=renderer.cameraState();
    renderer.reset();
    await new Promise(requestAnimationFrame);
    return {closest,farthest,reset:renderer.cameraState()};
  });
  assert.ok(Math.abs(result.closest.distance-10.5)<.15,JSON.stringify(result.closest));
  assert.ok(result.closest.eye[1]>=4.5);
  assert.ok(Math.abs(result.farthest.distance-40)<.15,JSON.stringify(result.farthest));
  assert.deepEqual(result.reset.target,state.target);
  const canvas=page.locator('.orbit-test');
  const rect=await canvas.boundingBox();
  await page.mouse.move(rect.x+100,rect.y+100);
  await page.mouse.down();
  await page.mouse.move(rect.x+190,rect.y+100,{steps:9});
  await page.mouse.up();
  await page.evaluate(()=>new Promise(requestAnimationFrame));
  const orbit=await page.evaluate(()=>({pose:window.orbitTest.renderer.cameraState(),selected:window.orbitSelected}));
  assert.notDeepEqual(orbit.pose.eye,state.eye);
  assert.ok(orbit.pose.hidden.length>0,JSON.stringify(orbit.pose));
  assert.ok(orbit.pose.eye[1]>=4.5);
  assert.equal(orbit.selected,undefined);
  await page.mouse.move(rect.x+130,rect.y+150);
  await page.mouse.down();
  await page.mouse.move(rect.x+130,rect.y+18,{steps:8});
  await page.mouse.up();
  const shallow=await page.evaluate(async ()=>{
    const {renderer,canvas}=window.orbitTest;
    for (let i=0;i<45;i++) canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:-140,cancelable:true}));
    await new Promise(requestAnimationFrame);
    return renderer.cameraState();
  });
  assert.ok(shallow.eye[1]>=4.5,JSON.stringify(shallow));
  assert.ok(Math.abs(shallow.distance-10.5)<.15,JSON.stringify(shallow));
  assert.equal(await page.evaluate(()=>window.orbitSelected),undefined);
  await page.evaluate(()=>{window.orbitTest.renderer.dispose();window.orbitTest.host.remove();});
});

test('390px competition center filters companies, opens growth details and shows rankings',async t=>{
  const seed=synchronize(initial(),T+8*DAY_MS).state;
  const ui=await open(t,390,844,seed);
  await ui.tap('.bottom-nav [data-page=business]');
  await ui.tap('#competition-open');
  await ui.page.locator('#competition-summary .analysis-hero').waitFor();
  assert.match(await ui.page.locator('#competition-summary').innerText(),/Pazar payım|Yeni galeri koruması/);
  const captures=process.env.COMPETITION_SCREENSHOTS;
  if(captures)await ui.page.screenshot({path:captures+'/summary.png',fullPage:true});
  await ui.tap('#competition-tab-rivals');
  assert.equal(await ui.page.locator('#rival-city option').count(),82);
  if(captures)await ui.page.screenshot({path:captures+'/rivals.png'});
  await ui.page.fill('#rival-search',seed.competition.companies[0].name);
  assert.equal(await ui.page.locator('#rival-list .competition-row').count(),1);
  await ui.tap('#rival-list button');
  const detail=ui.page.locator('#rival-detail');
  assert.ok(await detail.isVisible());
  assert.match(await detail.innerText(),/Kasa · tahmin/);
  await ui.tap('#rival-detail summary:text-is("Operasyon özeti")');
  assert.match(await detail.innerText(),/Yatırıma açık nakit/);
  await ui.tap('#rival-detail summary:text-is("Operasyon özeti")');
  await ui.page.selectOption('#rival-period','7');
  assert.ok(await ui.page.locator('#rival-history svg').isVisible());
  await ui.page.selectOption('#rival-period','365');
  await ui.page.selectOption('#rival-chart-metric','cash');
  assert.match(await ui.page.locator('#rival-history svg').getAttribute('aria-label'),/Nakit/);
  assert.ok(await ui.page.locator('#rival-profile-mark .rival-mark').isVisible());
  if(captures)await ui.page.screenshot({path:captures+'/profile.png'});
  await ui.tap('#rival-detail [aria-label="Şirket ayrıntısını kapat"]');
  await ui.tap('#competition-tab-ranks');
  assert.ok(await ui.page.locator('#rival-rank-list [data-player]').isVisible());
  await ui.page.selectOption('#rival-rank-city','34');
  await ui.page.selectOption('#rival-rank-metric','sold');
  assert.match(await ui.page.locator('#rival-rank-list').innerText(),/MOTOR EMPIRE/);
  if(captures)await ui.page.screenshot({path:captures+'/ranks.png'});
  await ui.tap('#competition-tab-news');
  assert.match(await ui.page.locator('#competition-news').innerText(),/rekabet haberi|Gün/);
});

test('320px acquisition requires review and confirmation and commits one deal',async t=>{
  const player=initial();player.cash=5000000;
  const ui=await open(t,320,568,player);
  await ui.tap('.bottom-nav [data-page=business]');
  await ui.tap('#competition-open');
  await ui.tap('#competition-tab-acquisitions');
  if(process.env.COMPETITION_SCREENSHOTS)await ui.page.screenshot({path:process.env.COMPETITION_SCREENSHOTS+'/acquisitions.png'});
  await ui.tap('#competition-acquisitions [data-rival-detail]');
  await ui.page.fill('#rival-price','1');
  await ui.tap('#rival-review-offer');
  await ui.page.waitForFunction(()=>document.querySelector('#rival-offer-status').textContent.includes('reddetti'));
  assert.equal((await ui.state()).cash,player.cash);
  await ui.tap('#rival-detail form button');
  await ui.tap('#competition-acquisitions [data-rival-detail]');
  await ui.tap('#rival-review-offer');
  assert.ok(await ui.page.locator('#rival-confirm-area').isVisible());
  if(process.env.COMPETITION_SCREENSHOTS)await ui.page.screenshot({path:process.env.COMPETITION_SCREENSHOTS+'/acquisition.png'});
  assert.equal((await ui.state()).branches.length,1);
  await ui.tap('#rival-confirm');
  await ui.page.locator('#rival-detail').waitFor({state:'hidden'});
  const result=await ui.state();
  assert.equal(result.competition.acquired,1);
  assert.equal(result.branches.length,2);
  assert.equal(result.competition.companies.length,49);
  const dealFilter='#competition-acquisitions select';
  await ui.page.selectOption(dealFilter,'rival');
  assert.match(await ui.page.locator('#competition-acquisitions').innerText(),/Bu filtrede tamamlanmış devralma yok/);
  await ui.page.selectOption(dealFilter,'player');
  assert.match(await ui.page.locator('#competition-acquisitions').innerText(),/MOTOR EMPIRE/);
  await ui.tap('#competition-tab-rivals');
  assert.match(await ui.page.locator('#rival-roster').innerText(),/49 aktif · 50 kurulmuş · 1 devralınmış/);

  await ui.tap('#notification-bell');
  await ui.page.selectOption('#notification-filter','competition');
  assert.equal(await ui.page.locator('.notification-row').count(),1);
});

test('844px competition center keeps business navigation and keyboard tabs',async t=>{
  const ui=await open(t,844,390,initial());
  await ui.tap('.bottom-nav [data-page=business]');
  await ui.tap('#competition-open');
  assert.equal(await ui.page.locator('.bottom-nav [data-page=business]').getAttribute('aria-current'),'page');
  await ui.page.locator('#competition-tab-summary').focus();
  await ui.page.keyboard.press('ArrowRight');
  assert.equal(await ui.page.locator('#competition-tab-rivals').getAttribute('aria-selected'),'true');
  assert.ok(await ui.page.locator('#competition-rivals').isVisible());
  await ui.tap('#competition-page [data-page=business]');
  assert.ok(await ui.page.locator('#business-page').isVisible());
});

test('320px compact sale tray keeps nine chronological sales available and closes without clearing history',async t=>{
  const initialBranch=notificationSeed({auto:true});
  initialBranch.cash=500000;
  initialBranch.branches=Array.from({length:9},(_,index)=>{
    const branch=structuredClone(initialBranch.branches[0]);
    branch.id=index+1;branch.name=`Şube ${index+1}`;
    branch.garage[0].id='parallel-sale-'+index;
    branch.garage[0].meetings[0].id='parallel-buyer-'+index;
    return branch;
  });
  const ui=await open(t,320,568,initialBranch);
  await ui.tap('.bottom-nav [data-page=finance]');
  await ui.jump(DAY_MS);
  await ui.page.locator('.sale-toast').first().waitFor({state:'visible'});
  const shots=process.env.HOTFIX_SCREENSHOTS;
  if(shots)await ui.page.screenshot({path:shots+'/sales.png'});
  if(process.env.MOTOR_BASE_ROOT)return;
  assert.equal(await ui.page.locator('.sale-toast').count(),9);
  const rows=await ui.page.locator('.sale-toast-copy .spec').allTextContents();
  assert.deepEqual(rows,Array.from({length:9},(_,i)=>`Şube ${i+1}`));
  const layout=await ui.page.evaluate(()=>{
    const tray=document.querySelector('#sale-toast-list');
    return {height:tray.clientHeight,inner:tray.scrollHeight,bottom:tray.getBoundingClientRect().bottom,
      nav:document.querySelector('.bottom-nav').getBoundingClientRect().top};
  });
  assert.ok(layout.inner>layout.height && layout.bottom<=layout.nav);
  await ui.tap('#sale-dismiss-all');
  assert.equal(await ui.page.locator('.sale-toast').count(),0);
  const inbox=(await ui.state()).inbox.items.filter(row=>row.type==='sale');
  assert.equal(inbox.length,9);
});

test('390px reputation filters keep legacy reviews and rival detail scroll stays contained',async t=>{
  const seed=initial();
  seed.trade.reviews=[
    {saleId:'legacy',person:'Aslı',day:1,stars:4,text:'Önceki yorum.'},
    {saleId:'recent',person:'Bora',day:1,stars:5,branchId:1,text:'Temiz motosiklet.'},
  ];
  seed.trade.reputationHistory=[{day:1,score:50,reason:'Başlangıç'},{day:1,score:55,reason:'Satış'}];
  const ui=await open(t,390,844,seed);
  const shots=process.env.HOTFIX_SCREENSHOTS;
  if(process.env.MOTOR_BASE_ROOT)await ui.tap('summary:text-is("Galeri profili")');
  else await ui.tap('[data-page=gallery-profile]');
  if(shots)await ui.page.screenshot({path:shots+'/gallery.png',fullPage:true});
  if(!process.env.MOTOR_BASE_ROOT){
    assert.equal(await ui.page.locator('#gallery-distribution progress').count(),5);
    await ui.page.selectOption('#gallery-stars-filter','4');
    assert.match(await ui.page.locator('#gallery-reviews').innerText(),/Önceki yorum/);
    await ui.page.selectOption('#gallery-branch-filter','1');
    assert.match(await ui.page.locator('#gallery-reviews').innerText(),/yorum yok/);
  }
  await ui.tap('.bottom-nav [data-page=business]');
  await ui.tap('#competition-open');
  await ui.tap('#competition-tab-rivals');
  await ui.tap('#rival-list button');
  if(shots)await ui.page.screenshot({path:shots+'/rival.png'});
  if(!process.env.MOTOR_BASE_ROOT){
    assert.equal(await ui.page.evaluate(()=>getComputedStyle(document.documentElement).overflow),'hidden');
    assert.match(await ui.page.locator('#rival-detail-data').innerText(),/Türkiye \/ merkez ili/);
    await ui.tap('#rival-detail [aria-label="Şirket ayrıntısını kapat"]');
    assert.notEqual(await ui.page.evaluate(()=>getComputedStyle(document.documentElement).overflow),'hidden');
  }
});

test('320px rival identity migration survives reload without replacing historic labels',async t=>{
  const seed=initial();
  delete seed.competition.identityVersion;
  const legacy=seed.competition.companies[0];
  legacy.name='Kıvıltaş Eski Moto';
  delete legacy.identity;
  seed.competition.news=[{day:1,id:legacy.id,type:'entry',text:'Kıvıltaş Eski Moto kuruldu.'}];
  const ui=await open(t,320,568,seed);
  await ui.tap('.bottom-nav [data-page=business]');
  await ui.tap('#competition-open');
  await ui.tap('#competition-tab-rivals');
  const first=ui.page.locator('#rival-list .rival-mark').first();
  assert.ok(await first.isVisible());
  const style=await first.getAttribute('style');
  const label=await first.innerText();
  const saved=(await ui.state()).competition;
  assert.equal(saved.companies[0].id,legacy.id);
  assert.equal(saved.companies[0].formerName,legacy.name);
  await ui.page.reload();
  await ui.ready();
  await ui.tap('.bottom-nav [data-page=business]');
  await ui.tap('#competition-open');
  await ui.tap('#competition-tab-rivals');
  assert.equal(await first.getAttribute('style'),style);
  assert.equal(await first.innerText(),label);
  await ui.tap('#competition-tab-news');
  assert.match(await ui.page.locator('#competition-news').innerText(),/Kıvıltaş Eski Moto kuruldu/);
});

test('mobile WebKit loads a compacted save and restores the live garage after reload',async t=>{
  const seed=garageFixture(2,8);
  seed.archivedAudit=Array.from({length:60_000},(_,index)=>[index,'Çanakkale servis kaydı',1500]);
  const packed=encodeSave(seed);
  assert.ok(packed.startsWith('motor:gzip:1:'));
  const ui=await open(t,390,844,seed,packed);
  await ui.tap('.bottom-nav [data-page=garage]');
  assert.match(await ui.page.locator('#garage-stock-summary').innerText(),/Kapasite 10 · Parkta 8/);
  await ui.jump(DAY_MS);
  await ui.page.waitForFunction(()=>document.querySelector('#day').textContent.trim()==='02');
  const result=await ui.page.evaluate(async()=>{
    const {decodeSave}=await import('/save-codec.mjs?v=0.18.4');
    const raw=localStorage.getItem('motor-empire.v9');
    const start=performance.now();
    const save=decodeSave(raw);
    return {packed:raw.startsWith('motor:gzip:1:'),bytes:raw.length,day:save.day,
      history:save.archivedAudit.length,decodeMs:Math.round(performance.now()-start)};
  });
  assert.equal(result.packed,true);
  assert.equal(result.day,2);
  assert.equal(result.history,60_000);
  t.diagnostic(JSON.stringify(result));
  await ui.page.reload();
  await ui.ready();
  await ui.tap('.bottom-nav [data-page=garage]');
  assert.match(await ui.page.locator('#garage-stock-summary').innerText(),/Kapasite 10 · Parkta 8/);
});

for (const [width,height] of [[320,568],[390,844],[844,390]]) {
  test(`v0.19 ${width}×${height} displays branch staff deadlines and linked customer history without saving UI actions`,async t=>{
    let state = strategyFixture('documented');
    const bike = state.branches[0].garage[0];
    const meeting = bike.meetings[0];
    state = act(state,'sell',bike.id,meeting.id);
    const customer = state.trade.customers[meeting.profile.id];
    state.sales[0].complaintResult = {day:state.day,outcome:'compensation',amount:250,seen:true};
    customer.returningVisits = 1;
    customer.visits = 3;
    state = act({...state,cash:1_000_000},'open-office',undefined,{province:17,tier:0});
    state = act(state,'hire-worker',undefined,'manager',1);
    state = act(state,'hire-worker',undefined,'inspector',1);
    state = act(state,'set-automation',undefined,{buy:true,sell:false,budget:50000,maxPrice:50000,minProfit:0,
      brand:'',minCc:0,maxCc:3000},1);
    const [manager,inspector] = state.branches[0].workers;
    state = act(state,'train-worker',manager.id);
    state = act(state,'transfer-worker',inspector.id,2);
    const ui = await open(t,width,height,state);
    const {page} = ui;
    const before = await ui.state();
    await ui.tap('.bottom-nav [data-page=business]');
    await ui.tap('#business-page [data-page=staff]');
    assert.match(await page.locator('#staff-overview').innerText(),/Eğitimde/);
    assert.match(await page.locator('#staff-missing-list').innerText(),/Müdür bekleniyor/);
    assert.match(await page.locator('#staff-list [data-staff-due]').innerText(),/Kalan 24 sa/);
    if (width===390 && process.env.MOTOR_MANAGEMENT_SCREENSHOTS) {
      await page.locator('#staff-page').evaluate(node=>node.scrollIntoView({block:'start'}));
      await page.screenshot({scale:'css',path:`${process.env.MOTOR_MANAGEMENT_SCREENSHOTS}/v019-personel-istanbul.png`});
    }
    await page.selectOption('#branch','2');
    assert.match(await page.locator('#staff-branch').innerText(),/Çanakkale/);
    assert.match(await page.locator('#staff-list').innerText(),/Bu şubeye transferde/);
    if (width===390 && process.env.MOTOR_MANAGEMENT_SCREENSHOTS) {
      await page.locator('#staff-page').evaluate(node=>node.scrollIntoView({block:'start'}));
      await page.screenshot({scale:'css',path:`${process.env.MOTOR_MANAGEMENT_SCREENSHOTS}/v019-personel-canakkale.png`});
    }
    await ui.tap('.bottom-nav [data-page=home]');
    await ui.tap('[data-page=gallery-profile]');
    await ui.tap('#gallery-show-customers');
    assert.equal(await page.locator('#gallery-reputation-panel').isVisible(),false);
    await page.selectOption('#customer-filter','returning');
    assert.equal(await page.locator('#customer-list [data-customer-id]').count(),1);
    await ui.tap('#customer-list [data-customer-id]');
    assert.equal(await page.locator('#customer-title').innerText(),meeting.profile.name);
    assert.match(await page.locator('#customer-detail').innerText(),/3 ziyaret · 1 tekrar ziyaret · 1 alım/);
    assert.ok((await page.locator('#customer-detail').innerText()).includes(bike.name));
    assert.match(await page.locator('#customer-detail').innerText(),/★/);
    assert.match(await page.locator('#customer-detail').innerText(),/Kısmi tazminat/);
    if (width===390 && process.env.MOTOR_MANAGEMENT_SCREENSHOTS) {
      await page.screenshot({scale:'css',path:`${process.env.MOTOR_MANAGEMENT_SCREENSHOTS}/v019-musteri-ayrinti.png`});
    }
    await ui.tap('#customer-back');
    assert.equal(await page.locator('#customer-filter').inputValue(),'returning');
    await ui.tap('#gallery-show-reputation');
    assert.equal(await page.locator('#gallery-profile-metrics').isVisible(),true);
    assert.deepEqual(await ui.state(),before);
  });
}

test('v0.19 legacy sales remain visible separately even without customer memory',async t=>{
  const seed = initial();
  seed.sales = Array.from({length:21},(_,index)=>({
    id:`legacy-sale-${index}`,name:index===20?'Honda PCX':'Yamaha R25',day:seed.day,price:50000,spent:30000,branchId:1,
    ...(index===0 ? {complaintResult:{day:seed.day,outcome:'repair',amount:650,seen:true}} : {}),
  }));
  seed.trade.reviews = [{saleId:'legacy-sale-0',person:'Eski müşteri',day:seed.day,stars:4,text:'Servis kaydı mevcut.'}];
  const ui=await open(t,320,568,seed);
  const before=await ui.state();
  await ui.tap('[data-page=gallery-profile]');
  await ui.tap('#gallery-show-customers');
  await ui.tap('#customer-legacy-title');
  await ui.page.locator('#customer-legacy-list li').first().waitFor();
  assert.equal(await ui.page.locator('#customer-legacy-list li').count(),20);
  assert.match(await ui.page.locator('#customer-legacy-list li').first().innerText(),/İstanbul Merkez.*50\.000 TL/s);
  assert.match(await ui.page.locator('#customer-legacy-list li').first().innerText(),/4\/5 ★.*Ücretsiz onarım/s);
  await ui.tap('#customer-legacy-more');
  assert.equal(await ui.page.locator('#customer-legacy-list li').count(),21);
  assert.match(await ui.page.locator('#customer-legacy-list li').last().innerText(),/Honda PCX/);
  assert.deepEqual(await ui.state(),before);
});

test('Stage 1 real localStorage quota uses IndexedDB and preserves the latest save if both stores reject writes',async t=>{
  const seed=garageFixture(2,8);
  seed.archivedAudit=Array.from({length:60_000},(_,index)=>[index,'Çanakkale servis kaydı',1500]);
  const packed=encodeSave(seed);
  assert.ok(packed.startsWith('motor:gzip:1:'));
  assert.ok(encodeSave(synchronize(seed,seed.clock.wall+DAY_MS).state).length>packed.length);
  const ui=await open(t,390,844,seed,packed);
  const capacity=await ui.page.evaluate(()=>{
    let low=0,high=12*1024*1024;
    while (low<high) {
      const size=Math.ceil((low+high)/2);
      try {
        localStorage.setItem('test-quota-padding','x'.repeat(size));
        low=size;
      } catch (error) {
        if (error.name!=='QuotaExceededError') throw error;
        high=size-1;
      }
    }
    return {save:localStorage.getItem('motor-empire.v9').length,padding:low};
  });
  assert.ok(capacity.padding>0 && capacity.padding<12*1024*1024);
  t.diagnostic(JSON.stringify(capacity));
  await ui.jump(DAY_MS);
  await ui.page.waitForFunction(()=>document.querySelector('#day').textContent==='02');
  await ui.ready();
  const local = ()=>ui.page.evaluate(()=>localStorage.getItem('motor-empire.v9'));
  assert.equal(await local(),packed);
  await ui.page.reload();
  await ui.ready();
  assert.equal(await ui.page.locator('#day').textContent(),'02');
  await ui.tap('#save-settings summary');
  const [download]=await Promise.all([ui.page.waitForEvent('download'),ui.tap('#save-export')]);
  const durable = await readFile(await download.path(),'utf8');
  assert.equal(decodeSave(durable).day,2);
  assert.equal(decodeSave(durable).branches[0].garage.length,8);

  await ui.page.evaluate(()=>{
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function(value,key) {
      if (key==='active-save') throw new DOMException('Test storage full','QuotaExceededError');
      return put.call(this,value,key);
    };
  });
  await ui.jump(2*DAY_MS);
  await ui.page.waitForFunction(()=>document.querySelector('#save').textContent.includes('kullanılamıyor'));
  assert.match(await ui.page.locator('#notice').innerText(),/Son sağlam kayıt korunuyor/);
  const [backup]=await Promise.all([ui.page.waitForEvent('download'),ui.tap('#save-export')]);
  assert.equal(await readFile(await backup.path(),'utf8'),durable);
  assert.equal(await local(),packed);
});

test('Stage 1 manual restore rejects broken and incompatible saves and reloads a valid one',async t=>{
  const seed = garageFixture(2,3);
  const ui = await open(t,390,844,seed);
  const {page} = ui;
  await ui.tap('#save-settings summary');
  const file = page.locator('#save-file');
  const choose = content=>file.setInputFiles({name:'motor-empire-kayit.txt',mimeType:'text/plain',buffer:Buffer.from(content)});
  const source = await ui.state();
  await choose('motor:gzip:1:truncated');
  await page.getByText('Kayıt okunamadı. Mevcut kayıt korunuyor.',{exact:true}).waitFor();
  assert.equal(await page.locator('#save-import-confirm').isVisible(),false);
  await choose(JSON.stringify({...source,version:99}));
  await page.getByText('Bu kayıt sürümü desteklenmiyor.',{exact:true}).waitFor();
  assert.deepEqual(await ui.state(),source);

  const candidate = {...source,cash:321000};
  await choose(encodeSave(candidate,{force:true}));
  await page.locator('#save-import-confirm').waitFor();
  assert.equal((await ui.state()).cash,source.cash);
  await Promise.all([page.waitForNavigation(),ui.tap('#save-import-confirm')]);
  await ui.ready();
  const restored = await ui.state();
  assert.equal(restored.cash,321000);
  assert.deepEqual(restored.branches,source.branches);
});

for (const [width,height] of [[320,568],[390,844],[844,390]]) {
  test(`v0.20 ${width}×${height} creates and pauses a marketing campaign and reads the period chart`,async t=>{
    let seed=initial();
    seed=act({...seed,cash:950000},'open-office',null,{province:17,tier:0});
    const ui=await open(t,width,height,seed);
    const {page}=ui;
    await ui.tap('.bottom-nav [data-page=business]');
    await ui.tap('[data-page=marketing]');
    await ui.tap('.marketing-builder > summary');
    const form=page.locator('#marketing-form');
    assert.equal(await form.locator('[name=city] option').count(),81);
    assert.equal(await form.locator('[name=channel] option').count(),7);
    await form.locator('[name=campaignName]').fill('Çanakkale Scooter');
    await form.locator('[name=branch]').selectOption('2');
    assert.equal(await form.locator('[name=city]').inputValue(),'17');
    await form.locator('[name=channel]').selectOption('instagram');
    await form.locator('[name=category]').selectOption('scooter');
    assert.match(await page.locator('#marketing-estimate').innerText(),/3\.500 TL.*Satış garantisi yok/);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    if(width===390 && process.env.MOTOR_MARKETING_SCREENSHOTS) {
      await page.locator('#marketing-form').evaluate(node=>node.scrollIntoView({block:'start'}));
      await page.screenshot({scale:'css',path:`${process.env.MOTOR_MARKETING_SCREENSHOTS}/v020-kampanya.png`});
    }
    await form.locator('button[type=submit]').tap();
    const card=page.locator('#marketing-campaigns article').first();
    await card.waitFor();
    assert.match(await card.innerText(),/Çanakkale Scooter.*Aktif/s);
    await ui.tap('.marketing-builder > summary');
    await ui.jump(DAY_MS);
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('motor-empire.v9')).ledger.some(row=>row.category==='advertising'));
    assert.equal((await ui.state()).ledger.find(row=>row.category==='advertising').branchId,2);
    const before=await ui.state();
    await page.locator('#marketing-period').selectOption('90');
    assert.equal(await page.locator('#marketing-chart svg').getAttribute('aria-label'),'Son 90 gün reklam gideri ve net katkı grafiği');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    assert.deepEqual(await ui.state(),before);
    if(width===390 && process.env.MOTOR_MARKETING_SCREENSHOTS) {
      await page.locator('#marketing-page').evaluate(node=>node.scrollIntoView({block:'start'}));
      await page.screenshot({scale:'css',path:`${process.env.MOTOR_MARKETING_SCREENSHOTS}/v020-merkez.png`});
    }
    await card.locator('button:text-is("Duraklat")').tap();
    await page.waitForFunction(()=>document.querySelector('.marketing-card')?.textContent.includes('Duraklatıldı'));
    await card.locator('button:text-is("Sonlandır")').tap();
    await page.waitForFunction(()=>document.querySelector('.marketing-card')?.textContent.includes('Sonlandırıldı'));
    await ui.tap('.bottom-nav [data-page=finance]');
    assert.equal(await page.getByRole('option',{name:'Reklam gideri',exact:true}).count(),1);
  });
}

for (const [width,height] of [[320,568],[390,844],[844,390]]) {
  test(`${width}×${height} WebKit renders the 2D pilot and repaints the body without changing transparency`,async t=>{
    const bike = {...fixture,name:'Yamaha MT-07',year:2025,color:'#3564ba'};
    const ui = await open(t,width,height,{...initial(),listings:[bike]});
    await ui.market();
    const thumbnail = ui.page.locator('.listing-row canvas').first();
    await thumbnail.waitFor({state:'visible'});
    assert.equal(await thumbnail.getAttribute('width'),'640');
    await ui.row();
    const detail = ui.page.locator('#listing-image');
    await detail.waitFor({state:'visible'});
    assert.equal(await detail.getAttribute('width'),'640');
    const results = await ui.page.evaluate(async()=>{
      const {loadSprite} = await import('/sprite-display.mjs?v=0.21.1-tr-25');
      const models = [
        ['Yamaha MT-07',2025], ['Yamaha MT-09',2024], ['BMW S1000RR',2024],
        ['Suzuki Hayabusa',2024], ['Kawasaki Ninja H2',2024],
        ['Mondial Drift L',2016],
        ['Bajaj Dominar 400',2019],
        ['RKS Arome 125',2021],
        ['BMW G310R',2021],
        ['CFMoto 250NK',2022],
        ['CFMoto 650NK',2021], ['CFMoto 800NK',2023],
        ['RKS Freccia 150',2022], ['Mondial 125 UAG',2015],
        ['Kuba Bluebird 125',2022], ['Benelli TNT 125',2018],
      ];
      const pixels = image=> image.getContext('2d').getImageData(0,0,640,480).data;
      const rendered = [];
      for (const [name,year] of models) {
        const {image,representative} = await loadSprite({name,year,color:'#ab2323'});
        const other = await loadSprite({name,year,color:'#235dab'});
        const a = pixels(image), b = pixels(other.image);
        let changed=0, preserved=0, changedAlpha=0;
        for (let i=0;i<a.length;i+=4) {
          if (a[i+3]!==b[i+3]) changedAlpha++;
          if (!a[i+3]) continue;
          if (a[i]===b[i] && a[i+1]===b[i+1] && a[i+2]===b[i+2]) preserved++;
          else changed++;
        }
        rendered.push({name,width:image.width,height:image.height,representative,changed,preserved,changedAlpha});
      }
      return rendered;
    });
    for (const row of results) {
      assert.equal(row.width,640,row.name);
      assert.equal(row.height,480,row.name);
      assert.equal(row.representative,true,row.name);
      assert.equal(row.changedAlpha,0,row.name);
      assert.ok(row.changed>1000 && row.preserved>1000,row.name);
    }
  });
}

test('390px WebKit shows the 2D pilot in the garage and opens the same model in bike details',async t=>{
  const seed = garageFixture(0,1);
  const bike = seed.branches[0].garage[0];
  Object.assign(bike,{name:'BMW S1000RR',year:2024,color:'#c93838',colorName:'Kırmızı'});
  const ui = await open(t,390,844,seed);
  await ui.tap('.bottom-nav [data-page=garage]');
  await ui.page.locator('#garage-art').waitFor({state:'visible'});
  await ui.page.waitForFunction(()=>performance.getEntriesByType('resource').some(entry=>
    new URL(entry.name).pathname.endsWith('/2d-pilot/bmw-s1000rr-2024.webp')));
  await ui.page.getByRole('button',{name:'Motosiklet detayı',exact:true}).tap();
  const detail = ui.page.locator('#detail-image');
  await detail.waitFor({state:'visible'});
  assert.equal(await detail.getAttribute('width'),'640');
});

test('v0.21.1 uses the same model-year image in garage, listing, details, market analysis and sale history',
  {timeout:2700000},async t=>{
  const allYears = catalog.flatMap(model=>Array.from({length:model.lastYear-model.firstYear+1},(_,index)=>{
    const year = model.firstYear+index;
    const paint = paintOptions(model,year)[0];
    return {id:`graphics-${model.id}-${year}`,name:model.name,modelId:model.id,year,eventOnly:model.eventOnly,
      color:paint.hex,paintAccent:paint.accent,colorName:paint.name};
  }));
  assert.equal(allYears.length,519);
  for (let offset=0;offset<allYears.length;offset+=40) {
    const batch = allYears.slice(offset,offset+40);
    const seed = garageFixture(4,0);
    const items = batch.map((bike,slot)=>({...fixture,...bike,slot,province:34,condition:100,
      stage:'unchecked',faults:[],damageHistory:[],spent:fixture.price}));
    seed.branches[0].garage = items;
    seed.listings = items.map(bike=>({...bike,id:`listing-${bike.id}`}));
    seed.inbox = {sequence:items.length,muted:{},sound:false,items:items.map((bike,index)=>({
      id:index+1,type:'sale',time:0,title:bike.id,branch:seed.branches[0].name,read:true,
      sale:{bike,worker:'Oyuncu',price:65000,total:60000,profit:5000,roi:.0833,costs:null},
    }))};
    await t.test(`catalog years ${offset+1}–${offset+batch.length}`,async sub=>{
      const {page} = await open(sub,390,844,seed);
      const failures = await page.evaluate(async bikes=>{
        const {loadSprite} = await import('/sprite-display.mjs?v=0.21.1-tr-25');
        const failures = [];
        const find = selector=>document.querySelector(selector);
        const click = selector=>find(selector).click();
        const go = name=>click(`.bottom-nav [data-page="${name}"]`);
        const search = find('#market-search');
        const select = (id,value)=>{
          const field = document.getElementById(id);
          field.value = value;
          field.dispatchEvent(new Event('change',{bubbles:true}));
        };
        const sample = source=>{
          const width = source.naturalWidth ?? source.width;
          const height = source.naturalHeight ?? source.height;
          let context = source.getContext?.('2d');
          if (!context) {
            const copy = document.createElement('canvas');
            copy.width = width;
            copy.height = height;
            context = copy.getContext('2d',{willReadFrequently:true});
            context.drawImage(source,0,0);
          }
          // Read both canvases at native resolution so browser scaling cannot affect the comparison.
          const full = context.getImageData(0,0,width,height).data;
          const pixels = new Uint8ClampedArray(32*24*4);
          for (let row=0;row<24;row++) {
            const y = Math.floor((row+.5)*height/24);
            for (let column=0;column<32;column++) {
              const x = Math.floor((column+.5)*width/32);
              const offset = (y*width+x)*4;
              pixels.set(full.subarray(offset,offset+4),(row*32+column)*4);
            }
          }
          return {width,height,pixels};
        };
        const until = async (predicate,label)=>{
          const deadline=performance.now()+4000;
          while (!predicate()) {
            if (performance.now()>deadline) throw Error(label);
            await new Promise(resolve=>requestAnimationFrame(resolve));
          }
        };
        async function check(canvas,label,expected) {
          await until(()=>canvas && !canvas.hidden,`${label} yüklenmedi`);
          const actual = sample(canvas);
          const difference = actual.pixels.reduce((sum,value,index)=>sum+Math.abs(value-expected.pixels[index]),0);
          if (actual.width!==expected.width || actual.height!==expected.height || difference/actual.pixels.length>.75) {
            throw Error(`${label} · ${actual.width}×${actual.height} / ${expected.width}×${expected.height} · ${difference}`);
          }
        }
        const expected = new Map();
        for (const bike of bikes) {
          const asset = await loadSprite(bike);
          if (asset) expected.set(bike.id,sample(asset.image));
          else failures.push(`${bike.name} ${bike.year} · shared renderer`);
        }
        const checkBikes = async verify=>{
          for (const bike of bikes) {
            const image = expected.get(bike.id);
            if (!image) continue;
            try {
              await verify(bike,image);
            } catch(error) {
              failures.push(`${bike.name} ${bike.year} · ${error.message}`);
              for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
              await new Promise(resolve=>requestAnimationFrame(resolve));
            }
          }
        };

        go('garage');
        await checkBikes(async (bike,image)=>{
          const stock = find(`#garage [data-stock-key$=":${bike.id}"]`);
          stock.open = true;
          await until(()=>stock.querySelector('canvas'),'garage inspection card');
          await check(stock.querySelector('canvas'),'garage inspection image',image);
          stock.querySelector('button').click();
          await check(find('#detail-image'),'bike detail',image);
          find('#bike-detail').close();
          stock.open = false;
        });

        go('market');
        await checkBikes(async (bike,image)=>{
          search.value=bike.name;
          find('#filter-year').value=bike.year;
          find('#filter-year-max').value=bike.year;
          search.dispatchEvent(new Event('input',{bubbles:true}));
          const listing=find(`[data-action="open-listing"][data-id="listing-${bike.id}"]`);
          listing.scrollIntoView({block:'center'});
          await check(listing.querySelector('canvas'),'listing card',image);
          listing.click();
          await check(find('#listing-image'),'listing detail',image);
          click('#listing-detail-actions [data-action="meet-seller"]');
          await until(()=>find('#meeting').open,'seller meeting');
          await check(find('#meeting-image'),'seller meeting image',image);
          find('#meeting').close();
          await until(()=>find('#listing-detail').open,'return to listing detail');
          find('#listing-detail').close();
        });

        click('#market-analysis-open');
        await checkBikes(async (bike,image)=>{
          if (bike.eventOnly) return;
          select('analysis-model',bike.modelId);
          select('analysis-year',bike.year);
          await check(find('#analysis-bike'),'market analysis',image);
        });

        await checkBikes(async (bike,image)=>{
          click('#notification-bell');
          const notice=[...document.querySelectorAll('.notification-row')].find(row=>row.querySelector('strong')?.textContent===bike.id);
          notice.click();
          await check(find('#notification-detail-content canvas'),'sale notification',image);
          find('#notification-dialog').close();
        });
        go('home');
        click('[data-page="gallery-profile"]');
        if (find('#gallery-profile-page').hidden || find('#gallery-profile-page canvas')) failures.push('gallery profile');
        return failures;
      },batch);
      assert.deepEqual(failures,[]);
    });
  }
});

test('Group 11 compares all requested years and keeps both earlier export previews',async t=>{
  const {page} = await open(t,390,844,initial());
  const audit = 'https://motor.test/visual-audit.html?dev=1&group=';
  const revised = page.waitForResponse(response=>response.url().includes('/suzuki-gsxr1000-2019-mask.webp'));
  await page.goto(audit+'11');
  assert.equal(await page.locator('main h1').textContent(),'Grup 11 görsel karşılaştırması');
  assert.match(await page.locator('#audit-summary').textContent(),/23 model yılı · 19 eşleştirme · 4 açık yıl/);
  assert.equal(await page.locator('#audit-grid select option').count(),23);
  const suzuki = page.locator('article').filter({has:page.getByRole('heading',{name:'Suzuki GSX-R1000',exact:true})});
  const suzukiYear = suzuki.getByRole('combobox');
  await suzuki.scrollIntoViewIfNeeded();
  assert.equal((await revised).ok(),true);
  const original = page.waitForResponse(response=>response.url().includes('/suzuki-gsxr1000-2017-mask.webp'));
  await suzukiYear.selectOption('2018');
  assert.equal((await original).ok(),true);
  for (const [group,asset] of [[11,'ktm-duke200-led-export'],[10,'suzuki-gn125f-export'],[8,'yamaha-tmax560-2025']]) {
    await page.goto(audit+group);
    const preview = page.locator(`img[src*="${asset}"]`);
    await preview.scrollIntoViewIfNeeded();
    await preview.evaluate(image=>image.decode());
    assert.equal(await preview.evaluate(image=>image.naturalWidth),640);
  }
});

test('Group 12 compares nineteen years and distinguishes mapped artwork from a reference',async t=>{
  const {page} = await open(t,390,844,initial());
  const audit = 'https://motor.test/visual-audit.html?dev=1&group=';
  const spMask = page.waitForResponse(response=>response.url().includes('/honda-cbr1000rr-r-2022-mask.webp'));
  await page.goto(audit+'12');
  assert.equal(await page.locator('main h1').textContent(),'Grup 12 görsel karşılaştırması');
  assert.match(await page.locator('#audit-summary').textContent(),/19 model yılı · 8 eşleştirme · 11 açık yıl/);
  assert.equal(await page.locator('#audit-grid select option').count(),19);
  const card = name=>page.locator('article').filter({has:page.getByRole('heading',{name,exact:true})});
  const fireblade = card('Honda CBR1000RR-R');
  await fireblade.scrollIntoViewIfNeeded();
  assert.equal((await spMask).ok(),true);
  await fireblade.getByText('Yeni Türkiye Fireblade SP çizimi',{exact:true}).waitFor();
  const h2 = card('Kawasaki Ninja H2');
  await h2.scrollIntoViewIfNeeded();
  await h2.getByText('2024 kasa referansı · Türkiye model yılı açık',{exact:true}).waitFor();
  await h2.getByRole('combobox').selectOption('2020');
  await h2.getByText('Mevcut onaylı kasa çizimi',{exact:true}).waitFor();
  await page.goto(audit+'11');
  const duke = page.locator('img[src*="ktm-duke200-led-export.webp"]');
  await duke.evaluate(image=>image.decode());
  assert.equal(await duke.evaluate(image=>image.naturalWidth),640);
});

test('Group 13 displays all internationally verified years and distinguishes the CB125R TFT',async t=>{
  const {page} = await open(t,390,844,initial());
  const audit = 'https://motor.test/visual-audit.html?dev=1&group=';
  await page.goto(audit+'13');
  assert.equal(await page.locator('main h1').textContent(),'Grup 13 görsel karşılaştırması');
  assert.match(await page.locator('#audit-summary').textContent(),/20 model yılı · 20 eşleştirme · 3 yeni çizim/);
  assert.equal(await page.locator('#audit-grid select option').count(),20);
  const cb = page.locator('article').filter({has:page.getByRole('heading',{name:'Honda CB125R',exact:true})});
  await cb.scrollIntoViewIfNeeded();
  await cb.getByText('2024 TFT ve yeni gidon kumandaları',{exact:true}).waitFor();
  const previousMask = page.waitForResponse(response=>response.url().includes('/honda-cb125r-2021-mask.webp'));
  await cb.getByRole('combobox').selectOption('2023');
  assert.equal((await previousMask).ok(),true);
  await cb.getByText('Üretici kaynaklarıyla doğrulanan mevcut çizim',{exact:true}).waitFor();
  await page.goto(audit+'12');
  const oldCb = page.locator('article').filter({has:page.getByRole('heading',{name:'Honda CB125R',exact:true})});
  await oldCb.scrollIntoViewIfNeeded();
  await oldCb.getByText('2021 kasa referansı · Türkiye model yılı açık',{exact:true}).waitFor();
});

test('Group 14 compares 27 standard model years and preserves earlier variant previews',async t=>{
  const {page} = await open(t,390,844,initial());
  const audit = 'https://motor.test/visual-audit.html?dev=1&group=';
  const gnMask = page.waitForResponse(response=>response.url().includes('/suzuki-gn125-2005-mask.webp'));
  await page.goto(audit+'14');
  assert.equal(await page.locator('main h1').textContent(),'Grup 14 görsel karşılaştırması');
  assert.match(await page.locator('#audit-summary').textContent(),/27 model yılı · 27 mevcut çizim eşleştirmesi/);
  assert.equal(await page.locator('#audit-grid select option').count(),27);
  const card = name=>page.locator('article').filter({has:page.getByRole('heading',{name,exact:true})});
  const suzuki = card('Suzuki GN 125');
  await suzuki.scrollIntoViewIfNeeded();
  assert.equal((await gnMask).ok(),true);
  await suzuki.getByRole('combobox').selectOption('2006');
  await suzuki.getByText('Standart GN125H · krom çamurluk ve yuvarlak far',{exact:true}).waitFor();
  const duke = card('KTM Duke 200');
  await duke.scrollIntoViewIfNeeded();
  await duke.getByText('Standart Duke 200 · halojen far',{exact:true}).waitFor();
  await page.goto(audit+'12');
  const h2 = card('Kawasaki Ninja H2');
  await h2.scrollIntoViewIfNeeded();
  await h2.getByText('2024 kasa referansı · Türkiye model yılı açık',{exact:true}).waitFor();
});

test('Group 15 compares nineteen years using each model’s own body',async t=>{
  const {page} = await open(t,390,844,initial());
  const masks = new Set();
  page.on('response',response=>{
    if (response.ok()) masks.add(new URL(response.url()).pathname);
  });
  await page.goto('https://motor.test/visual-audit.html?dev=1&group=15');
  assert.equal(await page.locator('main h1').textContent(),'Grup 15 görsel karşılaştırması');
  assert.match(await page.locator('#audit-summary').textContent(),/19 model yılı · 19 mevcut çizim eşleştirmesi/);
  assert.equal(await page.locator('#audit-grid select option').count(),19);
  for (const [name,year,stem,caption] of [
    ['Kawasaki Z125','2020','kawasaki-z125-2019','2019 Avrupa Z125 · 17 inç jantlı tam boy kasa'],
    ['Kawasaki Ninja 250','2014','kawasaki-ninja250-2013','2013 Ninja 250 · çift silindirli EX250 grenajı'],
    ['BMW G310R','2022','bmw-g310r-2021','2021 G 310 R · LED farlı roadster'],
    ['BMW G310GS','2022','bmw-g310gs-2021','2021 G 310 GS · LED farlı GS kasası'],
    ['Suzuki GSX-S750','2018','suzuki-gsxs750-2017','2017 GSX-S750 · standart kasa ve egzoz'],
  ]) {
    const card = page.locator('article').filter({has:page.getByRole('heading',{name,exact:true})});
    await card.scrollIntoViewIfNeeded();
    await card.getByRole('combobox').selectOption(year);
    await card.getByText(caption,{exact:true}).waitFor();
    await card.getByRole('img',{name:name+' kasa görseli',exact:true}).waitFor({state:'visible'});
    assert.equal(masks.has('/assets/2d-pilot/'+stem+'-mask.webp'),true,stem);
  }
});

test('Group 16 compares 22 years and uses the factory black Iron 883 exhaust drawing',async t=>{
  const {page} = await open(t,390,844,initial());
  const masks = new Map();
  page.on('response',response=>{
    if (response.ok()) masks.set(new URL(response.url()).pathname,response);
  });
  await page.goto('https://motor.test/visual-audit.html?dev=1&group=16');
  assert.equal(await page.locator('main h1').textContent(),'Grup 16 görsel karşılaştırması');
  assert.match(await page.locator('#audit-summary').textContent(),/22 model yılı · 22 eşleştirme · 1 yeni çizim/);
  assert.equal(await page.locator('#audit-grid select option').count(),22);
  for (const [name,year,stem] of [
    ['Harley-Davidson Iron 883','2017','harley-iron883-2017'],
    ['Harley-Davidson Sportster S','2022','harley-sportster-s-2021'],
    ['Benelli TNT 125','2019','benelli-tnt125-2018'],
    ['KTM Duke 250','2021','ktm-duke250-2017'],
    ['Suzuki GSX-R125','2019','suzuki-gsxr125-2017'],
  ]) {
    const card = page.locator('article').filter({has:page.getByRole('heading',{name,exact:true})});
    const path = '/assets/2d-pilot/'+stem+'-mask.webp';
    const mask = masks.get(path) ?? page.waitForResponse(response=>new URL(response.url()).pathname===path);
    await card.scrollIntoViewIfNeeded();
    await card.getByRole('combobox').selectOption(year);
    assert.equal((await mask).ok(),true,stem);
    await card.getByRole('img',{name:name+' kasa görseli',exact:true}).waitFor({state:'visible'});
  }
});

test('Group 17 shows five models, distinguishes open years and loads the Classic 350 LED paint mask',async t=>{
  const {page} = await open(t,390,844,initial());
  await page.goto('https://motor.test/visual-audit.html?dev=1&group=17');
  assert.equal(await page.locator('main h1').textContent(),'Grup 17 görsel karşılaştırması');
  assert.match(await page.locator('#audit-summary').textContent(),/20 model yılı · 5 eşleştirme · 15 açık yıl · 1 yeni çizim/);
  assert.equal(await page.locator('#audit-grid article').count(),5);
  assert.equal(await page.locator('#audit-grid select option').count(),20);

  const classic = page.locator('article').filter({has:page.getByRole('heading',{name:'Royal Enfield Classic 350',exact:true})});
  const classicMask = page.waitForResponse(response=>
    new URL(response.url()).pathname==='/assets/2d-pilot/royal-enfield-classic350-2024-mask.webp');
  await classic.scrollIntoViewIfNeeded();
  await classic.getByRole('combobox').selectOption('2024');
  await classic.getByText('2024 LED far ve pilot lambaları',{exact:true}).waitFor();
  assert.ok((await classicMask).ok());
  await classic.getByRole('img',{name:'Royal Enfield Classic 350 kasa görseli',exact:true}).waitFor({state:'visible'});
  await classic.getByRole('combobox').selectOption('2023');
  await classic.getByText('J platformu · Halojen farlı çizim',{exact:true}).waitFor();

  const arome = page.locator('article').filter({has:page.getByRole('heading',{name:'RKS Arome 125',exact:true})});
  await arome.scrollIntoViewIfNeeded();
  await arome.getByRole('combobox').selectOption('2022');
  await arome.getByText('Açık · Model yılına ait Arome 125 kasa doğrulaması eksik',{exact:true}).waitFor();
  await arome.getByRole('combobox').selectOption('2023');
  await arome.getByText('Üretici görselleriyle doğrulanan mevcut çizim',{exact:true}).waitFor();

  const kuba = page.locator('article').filter({has:page.getByRole('heading',{name:'Kuba Bluebird 125',exact:true})});
  await kuba.scrollIntoViewIfNeeded();
  await kuba.getByText('Açık · 125 cc varyantına ait kasa doğrulaması eksik',{exact:true}).waitFor();
});

for (const surface of ['garage','listing','detail','analysis','notification']) {
  test(`Stage 1 recovers a temporary Classic 350 asset failure in ${surface}`,async t=>{
    const seed = garageFixture(0,1);
    const bike = {...seed.branches[0].garage[0],name:'Royal Enfield Classic 350',year:2024};
    if (surface==='garage' || surface==='detail') seed.branches[0].garage = [bike];
    else seed.branches[0].garage = [];
    seed.listings = surface==='listing' ? [{...bike,id:'audit-listing',province:34,faults:[],damageHistory:[]}] : [];
    if (surface==='notification') seed.inbox = {sequence:1,muted:{},sound:false,items:[{
      id:1,type:'sale',time:0,title:'Classic satış denetimi',branch:seed.branches[0].name,read:true,
      sale:{bike,worker:'Oyuncu',price:65000,total:60000,profit:5000,roi:.0833,costs:null},
    }]};
    const path = '/assets/2d-pilot/royal-enfield-classic350-2024-mask.webp';
    const ui = await open(t,390,844,seed,undefined,{expectedAsset404:path});
    const {page} = ui;
    let unavailable = true;
    await page.route(url=>url.pathname===path,route=>unavailable ? route.fulfill({status:404}) : route.fallback());
    const failed = page.waitForResponse(response=>new URL(response.url()).pathname===path && response.status()===404);
    await page.reload();
    await ui.ready();
    let canvas;
    if (surface==='garage' || surface==='detail') {
      await ui.tap('.bottom-nav [data-page=garage]');
      canvas = page.locator('#garage-art');
      if (surface==='detail') {
        await page.getByRole('button',{name:'Motosiklet detayı',exact:true}).tap();
        canvas = page.locator('#detail-image');
      }
    } else if (surface==='listing') {
      await ui.market();
      await ui.row();
      canvas = page.locator('#listing-image');
    } else if (surface==='analysis') {
      await ui.market();
      await ui.tap('#market-analysis-open');
      await page.locator('#analysis-model').selectOption('royal-enfield-classic350');
      await page.locator('#analysis-year').selectOption('2024');
      canvas = page.locator('#analysis-bike');
    } else {
      await ui.tap('#notification-bell');
      await page.getByText('Classic satış denetimi',{exact:true}).click();
      canvas = page.locator('#notification-detail-content canvas');
    }
    await failed;
    const before = surface==='garage' ? await canvas.evaluate(value=>value.toDataURL()) : null;
    const recovered = page.waitForResponse(response=>new URL(response.url()).pathname===path && response.ok());
    unavailable = false;
    await recovered;
    if (surface==='garage') {
      await page.waitForFunction(saved=>document.querySelector('#garage-art').toDataURL()!==saved,before);
    } else {
      await page.waitForFunction(el=>el.width===640 && !el.hidden,await canvas.elementHandle());
    }
  });
}

test('Stage 1 restores the original KTM 1390 after the mask fails and retries the same source',async t=>{
  const path = '/assets/generations/ktm-super-duke1390-2024-mask.webp';
  const ui = await open(t,390,844,initial(),undefined,{expectedAsset404:path});
  const {page} = ui;
  let attempts = 0;
  await page.route(url=>url.pathname===path,route=>++attempts===1 ? route.fulfill({status:404}) : route.fallback());
  const result = await page.evaluate(async()=>{
    const {watchSprite} = await import('/sprite-display.mjs?v=0.21.1-tr-25');
    const states = [];
    await watchSprite({name:'KTM 1390 Super Duke R',year:2024},asset=>states.push(asset?.image.width ?? null));
    return states;
  });
  assert.deepEqual(result,[null,640]);
  assert.equal(attempts,2);
});

test('public release rejects developer URL flags and private routes while IndexedDB autosave survives reload',async t=>{
  const seed = garageFixture(2,8);
  seed.archivedAudit = Array.from({length:60_000},(_,index)=>[index,'Çanakkale servis kaydı',1500]);
  const packed = encodeSave(seed);
  const {page,ready,jump} = await open(t,390,844,seed,packed,{release:'public',basePath:'/motor-empire/',search:'?dev=1&group=17&debug=1'});
  await page.locator('.bottom-nav [data-page=market]').tap();
  assert.equal(await page.locator('#dev-audit-link,#save-settings,#save-export,#save-import,a[href*="visual-audit"]').count(),0);
  const response = await page.evaluate(async()=>{
    const paths = ['visual-audit.html?dev=1','visual-audit.mjs','_private/save-tools.mjs',
      '_private/save-files.mjs','_private/visual-audit.html?dev=1','graphics-comparison.mjs','graphics-inventory.csv'];
    return Promise.all(paths.map(async path=>{
      const result = await fetch(path);
      return result.status;
    }));
  });
  assert.deepEqual(response,[404,404,404,404,404,404,404]);
  await page.evaluate(()=>{
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key,value) {
      if (key==='motor-empire.v9') throw new DOMException('Test quota','QuotaExceededError');
      return set.call(this,key,value);
    };
  });
  await jump(DAY_MS);
  await page.waitForFunction(()=>document.querySelector('#day').textContent==='02');
  assert.equal(await page.evaluate(()=>localStorage.getItem('motor-empire.v9')),packed);
  await page.reload();
  await ready();
  assert.equal(await page.locator('#day').textContent(),'02');
  assert.equal(await page.locator('#save-settings').count(),0);
});

test('mobile graphics comparison filters without image requests and loads only visible cards',async t=>{
  const {page} = await open(t,390,844,initial());
  const images = [];
  page.on('request',request=>{
    if (request.resourceType()==='image') images.push(new URL(request.url()).pathname);
  });
  await page.goto('https://motor.test/visual-audit.html?dev=1');
  await page.getByText('519 model yılı listeleniyor').waitFor();
  assert.equal(await page.locator('[data-model-year]').count(),519);
  await page.getByLabel('Marka',{exact:true}).selectOption('KTM');
  await page.getByLabel('Model ara').fill('Duke 390');
  await page.getByLabel('İlk yıl').selectOption('2023');
  await page.getByLabel('Son yıl').selectOption('2023');
  const match = page.locator('[data-model-year]');
  assert.equal(await match.count(),1);
  assert.deepEqual(images,[]);
  await match.tap();
  assert.match(page.url(),/model=ktm-duke390&year=2023/);
  const current = page.locator('.graphics-card').first();
  await current.scrollIntoViewIfNeeded();
  await current.getByText(/Planlanan kaynak yüklendi/).waitFor();
  assert.ok(!images.some(path=>path.includes('ktm-super-duke1390')));
  const before = await current.locator('canvas').evaluate(canvas=>canvas.toDataURL());
  await page.getByLabel('Görünüm').selectOption('b');
  await current.getByText(/Planlanan kaynak yüklendi/).waitFor();
  assert.notEqual(await current.locator('canvas').evaluate(canvas=>canvas.toDataURL()),before);
  await page.getByLabel('Görünüm').selectOption('mask');
  await current.getByText(/Maske · 640 × 480 px/).waitFor();
  await page.getByLabel('Ölçek').selectOption('native');
  assert.equal(await current.locator('canvas').evaluate(canvas=>canvas.getBoundingClientRect().width),640);
  const reference = page.locator('.graphics-card').last();
  await reference.scrollIntoViewIfNeeded();
  await reference.getByText(/Planlanan kaynak yüklendi/).waitFor();
  assert.ok(images.some(path=>path.includes('ktm-super-duke1390')));
  await page.reload();
  await page.getByRole('heading',{name:'KTM Duke 390 · 2023',exact:true}).waitFor();
});

test('graphics comparison shows fallback, recovery, and a separate mask dimensions finding',async t=>{
  const path = '/assets/2d-pilot/royal-enfield-classic350-2024-mask.webp';
  const {page} = await open(t,320,568,initial(),undefined,{expectedAsset404:path});
  let attempts = 0;
  const recovery = Promise.withResolvers();
  await page.route(url=>url.pathname===path,async route=>{
    if (++attempts===1) return route.fulfill({status:404});
    await recovery.promise;
    return route.fallback();
  });
  const current = page.locator('.graphics-card').first();
  try {
    await page.goto('https://motor.test/visual-audit.html?dev=1&model=royal-enfield-classic350&year=2024#comparison');
    await current.scrollIntoViewIfNeeded();
    await current.getByText(/Geri dönüş · yeniden deneniyor/).waitFor();
  } finally {
    recovery.resolve();
  }
  await current.getByText(/Özgün kaynağa toparlandı/).waitFor();

  await page.unroute(url=>url.pathname===path);
  const smallMask = await readFile(join(privateRoot,'assets','models','honda-cb125f.webp'));
  await page.route(url=>url.pathname===path,route=>route.fulfill({body:smallMask,contentType:'image/webp'}));
  await page.reload();
  const planned = page.locator('[data-role="planned"]');
  await planned.scrollIntoViewIfNeeded();
  await planned.getByText(/Maske ölçüsü geçersiz/).waitFor();
});

for (const [width,height] of [[320,568],[844,390]]) {
  test(`Group 18 compares all KTM years and preserves game coverage at ${width}×${height}`,async t=>{
    const {page} = await open(t,width,height,initial());
    await page.goto('https://motor.test/visual-audit.html?dev=1&group=18');
    await page.getByRole('heading',{name:'Grup 18 · KTM Duke kasa karşılaştırması'}).waitFor();
    assert.match(await page.locator('#audit-summary').textContent(),/5 model · 22 model yılı · 15 oyun eşleştirmesi · 7 önizleme yılı · 462\/519/);
    const model = page.getByLabel('Model',{exact:true});
    const year = page.getByLabel('Model yılı',{exact:true});
    assert.equal(await model.locator('option').count(),5);
    for (const [id,first,last] of [['ktm-duke125',2017,2023],['ktm-duke250',2017,2023],
      ['ktm-duke790',2018,2020],['ktm-duke890',2021,2023],['ktm-duke990',2024,2025]]) {
      await model.selectOption(id);
      assert.deepEqual(await year.locator('option').evaluateAll(rows=>rows.map(row=>Number(row.value))),
        Array.from({length:last-first+1},(_,offset)=>first+offset));
    }
    const before = page.getByRole('img',{name:'Eski çizim',exact:true});
    const after = page.getByRole('img',{name:'Yeni çizim',exact:true});
    await before.waitFor();
    await after.waitFor();
    const oldAsset = await before.evaluate(canvas=>canvas.toDataURL());
    const newAsset = await after.evaluate(canvas=>({url:canvas.toDataURL(),width:canvas.width,height:canvas.height}));
    assert.deepEqual([newAsset.width,newAsset.height],[640,480]);
    assert.notEqual(oldAsset,newAsset.url);
    assert.ok((await before.boundingBox()).x<(await after.boundingBox()).x);
    await page.getByRole('combobox',{name:'Boya rengi',exact:true}).selectOption('1');
    await after.waitFor();
    assert.notEqual(await after.evaluate(canvas=>canvas.toDataURL()),newAsset.url);
    await year.selectOption('2025');
    await page.getByText(/Oyundaki eski çizim korunuyor/).waitFor();
    await page.getByRole('img',{name:'Yeni çizim adayı'}).waitFor();
    await page.getByText('KTM 1390 kalite referansını göster',{exact:true}).tap();
    await page.getByRole('img',{name:/KTM 1390 Super Duke R 2024/}).waitFor();
  });
}

for (const [width,height] of [[320,568],[844,390]]) {
  test(`Group 19 shows archived art, current art and source gaps at ${width}×${height}`,async t=>{
    const {page} = await open(t,width,height,initial());
    await page.goto('https://motor.test/visual-audit.html?dev=1&group=19');
    await page.getByRole('heading',{name:/Grup 19/}).waitFor();
    assert.match(await page.locator('#audit-summary').textContent(),/462\/519/);
    const model = page.getByLabel('Model',{exact:true});
    assert.equal(await model.locator('option').count(),5);
    const before = page.getByRole('img',{name:'Eski çizim',exact:true});
    const after = page.getByRole('img',{name:'Yeni çizim',exact:true});
    const readImage = async canvas=>{
      await canvas.waitFor();
      return canvas.evaluate(element=>({
        width:element.width,height:element.height,content:element.toDataURL(),
      }));
    };
    for (const id of ['ktm-super-duke1290','rks-freccia150','bajaj-pulsar-ns200']) {
      await model.selectOption(id);
      const current = await readImage(after);
      assert.deepEqual([current.width,current.height],[640,480]);
      assert.notEqual((await readImage(before)).content,current.content);
    }
    const panelPixels = async canvas=>canvas.evaluate(element=>[[305,130],[140,185],[504,244],[550,370]].map(([x,y])=>
      Array.from(element.getContext('2d').getImageData(x,y,1,1).data)));
    const originalPaint = await panelPixels(after);
    await page.getByRole('combobox',{name:'Boya rengi',exact:true}).selectOption('1');
    await after.waitFor();
    const selectedPaint = await panelPixels(after);
    for (const [index,pixel] of selectedPaint.slice(0,3).entries()) {
      assert.notDeepEqual(pixel,originalPaint[index]);
      assert.equal(pixel[3],originalPaint[index][3]);
    }
    assert.deepEqual(selectedPaint[3],originalPaint[3]);
    await model.selectOption('mondial-uag125');
    const mondial = await readImage(after);
    assert.deepEqual([mondial.width,mondial.height],[640,480]);
    assert.notEqual((await readImage(before)).content,mondial.content);
    await model.selectOption('kuba-bluebird125');
    await before.waitFor();
    await page.getByText('125 cc çizimi için üretici kanıtı bekleniyor.').waitFor();
    assert.equal(await after.count(),0);
    await page.getByText('KTM 1390 kalite referansını göster',{exact:true}).tap();
    await page.getByRole('img',{name:/KTM 1390 Super Duke R 2024/}).waitFor();
  });
}

for (const [width,height] of [[320,568],[390,844],[844,390]]) {
  test(`Group 20 compares and recolors all CFMoto model years at ${width}×${height}`,async t=>{
    const {page} = await open(t,width,height,initial());
    await page.goto('https://motor.test/visual-audit.html?dev=1&group=20');
    await page.getByRole('heading',{name:/Grup 20/}).waitFor();
    assert.match(await page.locator('#audit-summary').textContent(),/10 model yılı.*464\/519/);
    const model = page.getByLabel('Model',{exact:true});
    const year = page.getByLabel('Model yılı',{exact:true});
    const color = page.getByRole('combobox',{name:'Boya rengi',exact:true});
    const before = page.getByRole('img',{name:'Eski çizim',exact:true});
    const after = page.getByRole('img',{name:'Yeni çizim',exact:true});
    assert.equal(await model.locator('option').count(),3);
    const readImage = async (locator,points=[])=>{
      await locator.waitFor();
      return locator.evaluate((canvas,pixels)=>({
        dimensions:[canvas.width,canvas.height],
        image:canvas.toDataURL(),
        pixels:pixels.map(([x,y])=>Array.from(canvas.getContext('2d').getImageData(x,y,1,1).data)),
      }),points);
    };
    const newDrawings = new Set();
    for (const [id,years,paintPoint,wheelPoint] of [
      ['cfmoto-250nk',[2022,2023,2024,2025],[303,153],[511,332]],
      ['cfmoto-650nk',[2021,2022,2023],[348,201],[515,333]],
      ['cfmoto-800nk',[2023,2024,2025],[334,147],[518,332]],
    ]) {
      await model.selectOption(id);
      assert.deepEqual(await year.locator('option').evaluateAll(options=>options.map(option=>Number(option.value))),years);
      for (const value of years) {
        await year.selectOption(String(value));
        const current = await readImage(after);
        assert.deepEqual(current.dimensions,[640,480]);
        assert.notEqual((await readImage(before)).image,current.image);
      }
      const points = [paintPoint,wheelPoint];
      const current = await readImage(after,points);
      newDrawings.add(current.image);
      await color.selectOption('1');
      const recolored = await readImage(after,points);
      assert.notDeepEqual(recolored.pixels[0],current.pixels[0],id);
      assert.deepEqual(recolored.pixels[1],current.pixels[1],id);
    }
    assert.equal(newDrawings.size,3);
    await page.getByText(/Kuba Bluebird 125 için fabrika kasası/).waitFor();
    await page.getByText('KTM 1390 kalite referansını göster',{exact:true}).tap();
    await page.getByRole('img',{name:/KTM 1390 Super Duke R 2024/}).waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  });
}

for (const [width,height] of [[320,568],[390,844],[844,390]]) {
  test(`Group 21 compares four verified model years at ${width}×${height}`,async t=>{
    const {page} = await open(t,width,height,initial());
    await page.goto('https://motor.test/visual-audit.html?dev=1&group=21');
    await page.getByRole('heading',{name:/Grup 21/}).waitFor();
    assert.match(await page.locator('#audit-summary').textContent(),/4 model yılı.*468\/519/);
    const model = page.getByLabel('Model',{exact:true});
    const year = page.getByLabel('Model yılı',{exact:true});
    const color = page.getByRole('combobox',{name:'Boya rengi',exact:true});
    const before = page.getByRole('img',{name:'Eski çizim',exact:true});
    const after = page.getByRole('img',{name:'Eşleşen kasa çizimi',exact:true});
    for (const [id,value] of [['yamaha-mt10','2025'],['yamaha-r125','2025'],
      ['honda-cbr600rr','2025'],['kawasaki-zx10r','2022']]) {
      await model.selectOption(id);
      assert.equal(await year.inputValue(),value);
      await before.waitFor();
      await after.waitFor();
      assert.deepEqual(await after.evaluate(canvas=>[canvas.width,canvas.height]),[640,480]);
      const original = await after.evaluate(canvas=>canvas.toDataURL());
      assert.notEqual(await before.evaluate(canvas=>canvas.toDataURL()),original);
      await color.selectOption('1');
      await after.waitFor();
      assert.notEqual(await after.evaluate(canvas=>canvas.toDataURL()),original,id);
    }
    await page.getByText(/Kuba Bluebird 125 araştırma listesinde/).waitFor();
    await page.getByText('KTM 1390 kalite referansını göster',{exact:true}).tap();
    await page.getByRole('img',{name:/KTM 1390 Super Duke R 2024/}).waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  });
}

for (const [width,height] of [[320,568],[390,844],[844,390]]) {
  test(`Group 22 compares all seven model years at ${width}×${height}`,async t=>{
    const {page} = await open(t,width,height,initial());
    await page.goto('https://motor.test/visual-audit.html?dev=1&group=22');
    await page.getByRole('heading',{name:/Grup 22/}).waitFor();
    assert.match(await page.locator('#audit-summary').textContent(),/7 model yılı.*475\/519/);
    const model = page.getByLabel('Model',{exact:true});
    const year = page.getByLabel('Model yılı',{exact:true});
    const color = page.getByRole('combobox',{name:'Boya rengi',exact:true});
    const before = page.getByRole('img',{name:'Eski çizim',exact:true});
    const after = page.getByRole('img',{name:'Grup 22 çizimi',exact:true});
    for (const [id,years] of [['yamaha-tenere700',['2024']],['bmw-s1000r',['2022']],
      ['ducati-multistrada',['2022','2023','2024']],['suzuki-hayabusa',['2021']],
      ['royal-enfield-himalayan450',['2025']]]) {
      await model.selectOption(id);
      assert.deepEqual(await year.locator('option').evaluateAll(options=>options.map(option=>option.value)),years);
      for (const value of years) {
        await year.selectOption(value);
        await before.waitFor();
        await after.waitFor();
        assert.deepEqual(await after.evaluate(canvas=>[canvas.width,canvas.height]),[640,480]);
        const rendered = await after.evaluate(canvas=>canvas.toDataURL());
        assert.notEqual(await before.evaluate(canvas=>canvas.toDataURL()),rendered);
        if (await color.locator('option').count()>1) {
          await color.selectOption('1');
          await after.waitFor();
          assert.notEqual(await after.evaluate(canvas=>canvas.toDataURL()),rendered,id);
        }
      }
    }
    await page.getByText(/Kuba Bluebird 125 araştırma listesinde/).waitFor();
    await page.getByText('KTM 1390 kalite referansını göster',{exact:true}).tap();
    await page.getByRole('img',{name:/KTM 1390 Super Duke R 2024/}).waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  });
}

for (const [width,height] of [[320,568],[390,844],[844,390]]) {
  test(`Group 23 compares verified and unresolved KTM years at ${width}×${height}`,async t=>{
    const {page} = await open(t,width,height,initial());
    await page.goto('https://motor.test/visual-audit.html?dev=1&group=23');
    await page.getByRole('heading',{name:/Grup 23/}).waitFor();
    assert.match(await page.locator('#audit-summary').textContent(),/9 model yılı.*6 eşleştirme.*3 açık yıl.*481\/519/);
    const model = page.getByLabel('Model',{exact:true});
    const year = page.getByLabel('Model yılı',{exact:true});
    const color = page.getByRole('combobox',{name:'Boya rengi',exact:true});
    const before = page.getByRole('img',{name:'Eski çizim',exact:true});
    const after = page.getByRole('img',{name:'Eşleşen çizim',exact:true});
    const cases = [
      ['ktm-duke125',['2019','2021']],['ktm-duke790',['2019','2020']],
      ['ktm-duke890',['2022','2023'],'2023'],['ktm-duke990',['2025'],'2025'],
      ['ktm-rc125',['2019','2021'],'2021'],
    ];
    for (const [id,years,pendingYear] of cases) {
      await model.selectOption(id);
      assert.deepEqual(await year.locator('option').evaluateAll(options=>options.map(option=>option.value)),years);
      for (const modelYear of years) {
        await year.selectOption(modelYear);
        await before.waitFor();
        if (modelYear===pendingYear) {
          await page.getByText(/fabrika model yılı doğrulanamadı/).waitFor();
          assert.equal(await after.count(),0);
          continue;
        }
        await after.waitFor();
        assert.deepEqual(await after.evaluate(canvas=>[canvas.width,canvas.height]),[640,480]);
        const sample = ()=>after.evaluate(canvas=>canvas.toDataURL());
        const rendered = await sample();
        assert.notEqual(await before.evaluate(canvas=>canvas.toDataURL()),rendered);
        if (await color.locator('option').count()>1) {
          await color.selectOption('1');
          await after.waitFor();
          assert.notEqual(await sample(),rendered,id);
        }
      }
    }
    await page.getByText('KTM 1390 kalite referansını göster',{exact:true}).tap();
    await page.getByRole('img',{name:/KTM 1390 Super Duke R 2024/}).waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  });
}

for (const [width,height] of [[320,568],[390,844],[844,390]]) {
  test(`Group 24 compares all ten standard model years at ${width}×${height}`,async t=>{
    const {page} = await open(t,width,height,initial());
    await page.goto('https://motor.test/visual-audit.html?dev=1&group=24');
    await page.getByRole('heading',{name:/Grup 24/}).waitFor();
    assert.match(await page.locator('#audit-summary').textContent(),/10 model yılı.*491\/519/);
    const model = page.getByLabel('Model',{exact:true});
    const year = page.getByLabel('Model yılı',{exact:true});
    const color = page.getByRole('combobox',{name:'Boya rengi',exact:true});
    const before = page.getByRole('img',{name:'Eski çizim',exact:true});
    const after = page.getByRole('img',{name:'Eşleşen çizim',exact:true});
    for (const [id,years] of [
      ['suzuki-vstrom650',['2018','2019','2023','2024']],
      ['aprilia-rs125',['2022','2023','2024']],
      ['aprilia-tuono660',['2022','2023','2024']],
    ]) {
      await model.selectOption(id);
      assert.deepEqual(await year.locator('option').evaluateAll(options=>options.map(option=>option.value)),years);
      for (const modelYear of years) {
        await year.selectOption(modelYear);
        await before.waitFor();
        await after.waitFor();
        assert.deepEqual(await after.evaluate(canvas=>[canvas.width,canvas.height]),[640,480]);
        const rendered = await after.evaluate(canvas=>canvas.toDataURL());
        assert.notEqual(await before.evaluate(canvas=>canvas.toDataURL()),rendered);
        await color.selectOption('1');
        await after.waitFor();
        assert.notEqual(await after.evaluate(canvas=>canvas.toDataURL()),rendered,id);
      }
    }
    await page.getByText('KTM 1390 kalite referansını göster',{exact:true}).tap();
    await page.getByRole('img',{name:/KTM 1390 Super Duke R 2024/}).waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  });
}

for (const [width,height] of [[320,568],[390,844],[844,390]]) {
  test(`Group 25 compares eight verified and two pending model years at ${width}×${height}`,async t=>{
    const {page} = await open(t,width,height,initial());
    await page.goto('https://motor.test/visual-audit.html?dev=1&group=25');
    await page.getByRole('heading',{name:/Grup 25/}).waitFor();
    assert.match(await page.locator('#audit-summary').textContent(),/10 model yılı.*499\/519/);
    const model = page.getByLabel('Model',{exact:true});
    const year = page.getByLabel('Model yılı',{exact:true});
    const color = page.getByRole('combobox',{name:'Boya rengi',exact:true});
    const before = page.getByRole('img',{name:'Eski çizim',exact:true});
    const after = page.getByRole('img',{name:'Eşleşen çizim',exact:true});
    for (const [id,years] of [
      ['yamaha-ybr125',['2010']],
      ['tvs-apache-rtr160',['2017','2018','2019','2021']],
      ['mondial-drift-l',['2017','2018']],
      ['yamaha-delight125',['2019','2020']],
      ['bajaj-dominar400',['2022']],
    ]) {
      await model.selectOption(id);
      assert.deepEqual(await year.locator('option').evaluateAll(options=>options.map(option=>option.value)),years);
      for (const modelYear of years) {
        await year.selectOption(modelYear);
        await before.waitFor();
        if (id==='mondial-drift-l') {
          await page.getByText(new RegExp(modelYear+' Drift L fabrika model yılı doğrulanamadı')).waitFor();
          assert.equal(await after.count(),0);
          continue;
        }
        await after.waitFor();
        assert.deepEqual(await after.evaluate(canvas=>[canvas.width,canvas.height]),[640,480]);
        const rendered = await after.evaluate(canvas=>canvas.toDataURL());
        assert.notEqual(await before.evaluate(canvas=>canvas.toDataURL()),rendered);
        await color.selectOption('1');
        await after.waitFor();
        assert.notEqual(await after.evaluate(canvas=>canvas.toDataURL()),rendered,id);
      }
    }
    await page.getByText('KTM 1390 kalite referansını göster',{exact:true}).tap();
    await page.getByRole('img',{name:/KTM 1390 Super Duke R 2024/}).waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  });
}

for (const [width,height] of [[320,568],[390,844],[844,390]]) {
  test(`Group 26 compares three verified and nine pending model years at ${width}×${height}`,async t=>{
    const {page} = await open(t,width,height,initial());
    await page.goto('https://motor.test/visual-audit.html?dev=1&group=26');
    await page.getByRole('heading',{name:/Grup 26/}).waitFor();
    assert.match(await page.locator('#audit-summary').textContent(),/12 model yılı.*502\/519/);
    const model = page.getByLabel('Model',{exact:true});
    const year = page.getByLabel('Model yılı',{exact:true});
    const color = page.getByRole('combobox',{name:'Boya rengi',exact:true});
    const before = page.getByRole('img',{name:'Eski çizim',exact:true});
    const after = page.getByRole('img',{name:'Eşleşen çizim',exact:true});
    for (const [id,years] of [
      ['rks-arome125',['2022','2024','2025']],
      ['rks-freccia150',['2023','2025']],
      ['mondial-uag125',['2016','2017','2018','2019','2020','2021','2022']],
    ]) {
      await model.selectOption(id);
      assert.deepEqual(await year.locator('option').evaluateAll(options=>options.map(option=>option.value)),years);
      for (const modelYear of years) {
        await year.selectOption(modelYear);
        await before.waitFor();
        if (id==='mondial-uag125' || (id==='rks-arome125' && modelYear!=='2024')) {
          await page.getByText(/fabrika model yılı ve kasası birlikte doğrulanamadı|125 cc çizimi için üretici kanıtı bekleniyor/).waitFor();
          assert.equal(await after.count(),0);
          continue;
        }
        await after.waitFor();
        assert.deepEqual(await after.evaluate(canvas=>[canvas.width,canvas.height]),[640,480]);
        const rendered = await after.evaluate(canvas=>canvas.toDataURL());
        assert.notEqual(await before.evaluate(canvas=>canvas.toDataURL()),rendered);
        await color.selectOption('1');
        await after.waitFor();
        assert.notEqual(await after.evaluate(canvas=>canvas.toDataURL()),rendered,id);
      }
    }
    await page.getByText('KTM 1390 kalite referansını göster',{exact:true}).tap();
    await page.getByRole('img',{name:/KTM 1390 Super Duke R 2024/}).waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  });
}

for (const [width,height] of [[320,568],[390,844],[844,390]]) {
  test(`Group 27 compares 18 representative model years at ${width}×${height}`,async t=>{
    const {page} = await open(t,width,height,initial());
    await page.goto('https://motor.test/visual-audit.html?dev=1&group=27');
    await page.getByRole('heading',{name:/Grup 27/}).waitFor();
    assert.match(await page.locator('#audit-summary').textContent(),/519\/519.*501 önceki eşleşme.*18 temsili eşleşme/);
    const model = page.getByLabel('Model',{exact:true});
    const year = page.getByLabel('Model yılı',{exact:true});
    const color = page.getByRole('combobox',{name:'Boya rengi',exact:true});
    const before = page.getByRole('img',{name:'Eski çizim',exact:true});
    const after = page.getByRole('img',{name:'Temsili çizim',exact:true});
    for (const [id,years] of [
      ['rks-arome125',['2022','2025']],
      ['mondial-uag125',['2016','2017','2018','2019','2020','2021','2022']],
      ['mondial-drift-l',['2017','2018']],
      ['kuba-bluebird125',['2022','2023','2024','2025']],
      ['ktm-duke890',['2023']],
      ['ktm-duke990',['2025']],
      ['ktm-rc125',['2021']],
    ]) {
      await model.selectOption(id);
      assert.deepEqual(await year.locator('option').evaluateAll(options=>options.map(option=>option.value)),years);
      for (const modelYear of years) {
        await year.selectOption(modelYear);
        await before.waitFor();
        await after.waitFor();
        assert.deepEqual(await after.evaluate(canvas=>[canvas.width,canvas.height]),[640,480]);
        const rendered = await after.evaluate(canvas=>canvas.toDataURL());
        assert.notEqual(await before.evaluate(canvas=>canvas.toDataURL()),rendered);
        const colors = await color.locator('option').count();
        for (let index=1;index<colors;index++) {
          await color.selectOption(String(index));
          await after.waitFor();
          assert.notEqual(await after.evaluate(canvas=>canvas.toDataURL()),rendered,id);
        }
      }
    }
    await page.getByText('KTM 1390 kalite referansını göster',{exact:true}).tap();
    await page.getByRole('img',{name:/KTM 1390 Super Duke R 2024/}).waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  });
}

test('graphics final catalogue paints all 519 model years in every factory color',{timeout:300000},async t=>{
  const {page} = await open(t,390,844,initial());
  const counts = await page.evaluate(async()=>{
    const {catalog,paintOptions} = await import('/bikes.mjs?v=0.16.1');
    const {displaySpriteSources,loadSprite} = await import('/sprite-display.mjs?v=0.21.1-tr-25');
    let years=0, colors=0;
    const errors=[];
    for (const model of catalog) for (let year=model.firstYear;year<=model.lastYear;year++) {
      years++;
      for (const paint of paintOptions(model,year)) {
        colors++;
        const bike={name:model.name,modelId:model.id,year,color:paint.hex,paintAccent:paint.accent,colorName:paint.name};
        const [primary] = displaySpriteSources(bike);
        const sprite = await loadSprite(bike);
        if (sprite?.source.base!==primary?.base || sprite?.source.mask!==primary?.mask ||
            sprite?.image.width!==640 || sprite?.image.height!==480 || sprite.retry) {
          errors.push([model.id,year,paint.name,sprite?.source]);
        }
      }
    }
    return {years,colors,errors};
  });
  assert.deepEqual(counts,{years:519,colors:1068,errors:[]});
});

test('graphics Bluebird mask failure keeps the 125 cc drawing and retries its mask',async t=>{
  const path = '/assets/2d-pilot/kuba-bluebird125-2022-mask.webp';
  const {page} = await open(t,390,844,initial(),undefined,{expectedAsset404:path});
  let attempts=0;
  await page.route(url=>url.pathname===path,route=>
    ++attempts===1 ? route.fulfill({status:404}) : route.fallback());
  const result = await page.evaluate(async()=>{
    const {displaySpriteSources,loadSprite} = await import('/sprite-display.mjs?v=0.21.1-tr-25');
    const bike={name:'Kuba Bluebird 125',year:2022};
    const [primary,...fallbacks] = displaySpriteSources(bike);
    const fallback = await loadSprite(bike);
    const recovered = await loadSprite(bike);
    return {fallbacks,first: fallback.source,firstRetry:fallback.retry,next:recovered.source,primary};
  });
  assert.deepEqual(result.fallbacks,[]);
  assert.equal(result.first.base,result.primary.base);
  assert.equal(result.first.mask,null);
  assert.equal(result.firstRetry,true);
  assert.deepEqual(result.next,result.primary);
  assert.equal(attempts,2);
});

test('v0.22 damage comparison renders all pilots, zoom and individual repairs on mobile',async t=>{
  const pilots = ['yamaha-tenere700:2024','bmw-g310gs:2021','bmw-g310r:2021','ducati-multistrada:2024',
    'royal-enfield-himalayan450:2024','kawasaki-z1000:2014','kawasaki-zx10r:2021','suzuki-gsxs750:2017',
    'cfmoto-450nk:2024','cfmoto-650nk:2021'];
  for (const [width,height] of [[320,568],[390,844],[844,390]]) {
    const {page} = await open(t,width,height,initial());
    await page.goto('https://motor.test/damage-preview.html');
    const cards = page.locator('#views canvas');
    const modelBox = await page.locator('#model').boundingBox();
    const paintBox = await page.locator('#paint').boundingBox();
    assert.ok(modelBox.x+modelBox.width<=paintBox.x || modelBox.y+modelBox.height<=paintBox.y);
    assert.ok(paintBox.x+paintBox.width<=width);
    async function pixels() {
      await page.waitForFunction(()=>[...document.querySelectorAll('#views canvas')].every(canvas=>!canvas.hidden));
      return cards.evaluateAll(nodes=>nodes.map(node=>{
        const image=node.toDataURL();
        let hash=2166136261;
        for (let i=0;i<image.length;i++) hash=Math.imul(hash^image.charCodeAt(i),16777619);
        return hash>>>0;
      }));
    }
    assert.equal(await page.locator('#model option').count(),519);
    const reviewed = width===390 ? [...pilots,'yamaha-r6:2020','ducati-monster:2024','kuba-bluebird125:2025','benelli-tnt125:2024','kawasaki-z1000:2020','honda-cbr600rr:2025','honda-cb125f:2021','mondial-drift-l:2016','vespa-primavera125:2024','harley-iron883:2017','cfmoto-675srr:2025','ktm-super-duke1390:2024'] : [pilots[0],'yamaha-r6:2020','benelli-tnt125:2024'];
    for (const pilot of reviewed) {
      await page.locator('#model').selectOption(pilot);
      const [clean,light,medium,heavy,repaired] = await pixels();
      assert.equal(repaired,clean,pilot);
      assert.equal(new Set([clean,light,medium,heavy]).size,4,pilot);
      if (width===390) {
        const layer = page.getByLabel('Kırık ayna',{exact:true});
        await layer.uncheck();
        assert.notEqual((await pixels())[3],heavy,pilot);
        await layer.check();
        await page.locator('#reset').tap();
        await page.locator('#repair-part').selectOption('ayna');
        await page.locator('#repair').tap();
        const partial=(await pixels())[4];
        assert.notEqual(partial,heavy,pilot);
        assert.notEqual(partial,clean,pilot);
        await page.locator('#repair-part').selectOption('all');
        await page.locator('#repair').tap();
        await page.locator('#repair[disabled]').waitFor();
        const [reference,,,,fullyRepaired]=await pixels();
        assert.equal(fullyRepaired,reference,pilot);
        if (await page.locator('#paint option').count()>1) {
          await page.locator('#paint').selectOption({index:1});
          assert.notEqual((await pixels())[0],clean,pilot);
        }
      }
    }
    await page.locator('#reset').tap();
    await page.locator('#reset[disabled]').waitFor();
    const [clean,,,heavy,unrepaired] = await pixels();
    assert.notEqual(unrepaired,clean);
    const activeLayers = (await cards.nth(3).getAttribute('aria-label')).split(' · ').slice(2);
    const restoredLayers = (await cards.nth(4).getAttribute('aria-label')).split(' · ').slice(2);
    assert.deepEqual(restoredLayers,activeLayers);
    await page.locator('#repair-part').selectOption('ayna');
    await page.locator('#repair').tap();
    const partiallyRepaired = (await pixels())[4];
    assert.notEqual(partiallyRepaired,heavy);
    assert.notEqual(partiallyRepaired,clean);
    await page.locator('#repair-part').selectOption('all');
    await page.locator('#repair').tap();
    await page.locator('#repair[disabled]').waitFor();
    const [reference,,,,fullyRepaired]=await pixels();
    assert.equal(fullyRepaired,reference,`all layers repaired at ${width} px`);
    await page.locator('#zoom').focus();
    await page.keyboard.press('End');
    await page.waitForFunction(()=>document.querySelector('.damage-lab-frame').scrollWidth>
      document.querySelector('.damage-lab-frame').clientWidth);
    assert.equal(await page.locator('#zoom-value').textContent(),'%250');
  }
});

test('v0.22 damage garage hides undisclosed faults until inspection and restores the clean image after repair',async t=>{
  const seed = garageFixture(0,1);
  const bike = seed.branches[0].garage[0];
  Object.assign(bike,{name:'Kawasaki Z1000',year:2020,stage:'unchecked',condition:75,
    faults:['depo','ayna','manet'],damageHistory:['depo','ayna','manet'],
    disclosure:{condition:95,hidden:['depo','ayna','manet']}});
  const ui = await open(t,390,844,seed);
  await ui.tap('.bottom-nav [data-page=garage]');
  const inspectionCanvas=ui.page.locator('.inspection-media canvas').first();
  const detail=ui.page.locator('#detail-image');
  const close=ui.page.getByRole('button',{name:'Yakın planı kapat'});
  const openDetail=ui.page.getByRole('button',{name:'Motosiklet detayı',exact:true});
  const image=async locator=>{
    await locator.waitFor();
    return locator.evaluate(canvas=>canvas.toDataURL());
  };
  const beforeInspection=await image(inspectionCanvas);
  await openDetail.tap();
  assert.equal(await image(detail),beforeInspection);
  assert.equal(await detail.getAttribute('aria-label'),bike.name);
  assert.equal(await ui.page.locator('#detail-reference').isVisible(),false);
  await close.tap();
  await ui.page.locator('[data-action=inspect]').first().tap();
  await ui.page.waitForFunction(()=>JSON.parse(localStorage.getItem('motor-empire.v9')).branches[0].garage[0].stage==='inspected');
  const afterInspection=await image(inspectionCanvas);
  assert.notEqual(afterInspection,beforeInspection);
  await openDetail.tap();
  async function comparison() {
    await ui.page.locator('#detail-image').waitFor();
    await ui.page.locator('#detail-reference-image').waitFor();
    return ui.page.locator('#detail-reference-image, #detail-image')
      .evaluateAll(nodes=>nodes.map(node=>node.toDataURL()));
  }
  const [clean,damaged] = await comparison();
  assert.equal(clean,beforeInspection);
  assert.equal(damaged,afterInspection);
  await ui.page.getByRole('button',{name:'Yakın planı kapat'}).tap();
  await ui.page.locator('[data-action=repair]').first().tap();
  await ui.page.waitForFunction(()=>JSON.parse(localStorage.getItem('motor-empire.v9')).branches[0].garage[0].stage==='repairing');
  await ui.jump(3*DAY_MS);
  await ui.page.waitForFunction(()=>JSON.parse(localStorage.getItem('motor-empire.v9')).branches[0].garage[0].stage==='ready');
  await ui.page.getByRole('button',{name:'Motosiklet detayı',exact:true}).tap();
  const [previous,repaired] = await comparison();
  assert.equal(repaired,clean);
  assert.equal(previous,damaged);
});

test('v0.22 damage effects stay on their components and change with severity on dark and light factory paint',async t=>{
  const {page} = await open(t,390,844,initial());
  const results = await page.evaluate(async()=>{
    const {catalog,paintOptions} = await import('/bikes.mjs?v=0.16.1');
    const {damageLayouts,groupFivePilotKeys,groupSixPilotKeys,groupSevenPilotKeys} = await import('/damage-layouts.mjs?v=0.22-stage3-g7');
    const {drawVisualDamage} = await import('/visual-damage.mjs?v=0.22-stage3-g7');
    const {loadSprite} = await import('/sprite-display.mjs?v=0.22-stage3-g7');
    const canvas = document.createElement('canvas');
    canvas.width=640;
    canvas.height=480;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const checks=[];
    function brightness({hex}) {
      const rgb=Number.parseInt(hex.slice(1),16);
      return (rgb>>16)*.21+((rgb>>8)&255)*.72+(rgb&255)*.07;
    }
    for (const [key,{base,character,...parts}] of Object.entries(damageLayouts)) {
      const [id,year]=key.split(':');
      const model=catalog.find(item=>item.id===id);
      const palette=paintOptions(model,Number(year)).toSorted((a,b)=>brightness(a)-brightness(b));
      const paints=(groupFivePilotKeys.includes(key) || groupSixPilotKeys.includes(key) || groupSevenPilotKeys.includes(key)) ? [...new Set([palette[0],palette.at(-1)])] : [palette[0]];
      for (const paint of paints) {
        const bike={name:model.name,year:Number(year),color:paint.hex,colorName:paint.name,paintAccent:paint.accent};
        const sprite=await loadSprite(bike);
        ctx.clearRect(0,0,640,480);
        ctx.drawImage(sprite.image,0,0);
        const original=ctx.getImageData(0,0,640,480);
        for (const [type,region] of Object.entries(parts)) {
          const boundary=new Path2D(region[5]);
          const counts=[];
          let leaks=0;
          let removed=0;
          for (const severity of [1,2,3]) {
            ctx.putImageData(original,0,0);
            drawVisualDamage(ctx,sprite.source,bike,[{type,severity}]);
            const {data}=ctx.getImageData(0,0,640,480);
            let changed=0;
            for (let i=0;i<data.length;i+=4) {
              if (data[i]===original.data[i] && data[i+1]===original.data[i+1] &&
                  data[i+2]===original.data[i+2] && data[i+3]===original.data[i+3]) continue;
              const x=(i/4)%640;
              const y=Math.floor(i/4/640);
              // Include the one-pixel antialiasing fringe of the clipped path.
              const nearBoundary=[-.5,.5,1.5].some(dx=>[-.5,.5,1.5].some(dy=>ctx.isPointInPath(boundary,x+dx,y+dy)));
              if (!nearBoundary || data[i+3]>original.data[i+3]) leaks++;
              if (severity===3 && original.data[i+3]>240 && data[i+3]<20) removed++;
              if (Math.abs(data[i]-original.data[i])+Math.abs(data[i+1]-original.data[i+1])+
                  Math.abs(data[i+2]-original.data[i+2])>65) changed++;
            }
            counts.push(changed);
          }
          checks.push({key,type,counts,leaks,removed,paint:paint.name});
        }
      }
    }
    return checks;
  });
  assert.equal(new Set(results.map(({key,type})=>key+'/'+type)).size,1517);
  for (const {key,type,counts,leaks,removed,paint} of results) {
    const label=key+'/'+type+'/'+paint;
    assert.equal(leaks,0,label);
    assert.ok(counts.every(count=>count>=5),label+' '+counts);
    assert.ok(counts[2]>counts[0],label+' '+counts);
    if (type==='mirror') assert.ok(removed>30,label);
  }
});


test('v0.22 damage listing reveals a hidden visual fault only after the checked report is ready',async t=>{
  const seed=initial();
  const listing={...fixture,name:'Yamaha R3',year:2024,faults:['ayna'],damageHistory:['ayna'],
    disclosure:{condition:95,hidden:['ayna']}};
  seed.listings=[listing];
  const ui=await open(t,390,844,seed);
  await ui.market();
  await ui.row();
  const image=ui.page.locator('#listing-image');
  async function pixels() {
    await image.waitFor();
    return image.evaluate(canvas=>canvas.toDataURL());
  }
  const undisclosed=await pixels();
  assert.equal(await image.getAttribute('aria-label'),listing.name);
  await ui.tap('[data-action=pre-inspect][data-index=basic]');
  await ui.page.waitForFunction(()=>JSON.parse(localStorage.getItem('motor-empire.v9')).listings[0].inspections?.length);
  assert.equal(await pixels(),undisclosed);
  await ui.jump(2*HOUR_MS);
  await ui.page.waitForFunction(()=>document.querySelector('#listing-image').getAttribute('aria-label').includes('Kırık ayna'));
  assert.notEqual(await pixels(),undisclosed);
});

for (const [width,height,name='Honda CBR250R',year=2011,part='gpr-h194-de-cbr250r'] of [
  [320,568],[390,844],[844,390],[390,844,'Yamaha MT-25',2024,'gpr-e5-y-211-1-gpan-to'],
]) {
  test(`Stage 4.4 exhaust sprites fit ${width}×${height} for ${name} and match across the garage, detail and workshop`,async t=>{
    const seed = garageFixture(0,1);
    const bike = seed.branches[0].garage[0];
    const exhaust = createPartInstance(part,{uid:'test-exhaust',damage:20});
    Object.assign(bike,{name,year,mods:{exhaust}});
    exhaust.installedOnBikeId = bike.id;
    const ui = await open(t,width,height,seed);
    const {page} = ui;
    await page.evaluate(()=>{
      const draw = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function(image,...args) {
        if (this.canvas.id==='garage-art' && image instanceof HTMLCanvasElement &&
            image.width===640 && image.height===480 && args.length===4) window.exhaustGarageSprite = image;
        return draw.call(this,image,...args);
      };
    });

    await ui.tap('.bottom-nav [data-page=garage]');
    await page.locator('#garage-art').scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>Boolean(window.exhaustGarageSprite));
    const garage = await page.evaluate(()=>window.exhaustGarageSprite.toDataURL());
    await page.getByRole('button',{name:'Motosiklet detayı',exact:true}).tap();
    const detail = page.locator('#detail-image');
    await detail.waitFor();
    const verifyCanvas = async canvas=> {
      assert.deepEqual(await canvas.evaluate(node=>[node.width,node.height,getComputedStyle(node).objectFit]),
        [640,480,'contain']);
      assert.ok((await canvas.boundingBox()).width<=width);
      assert.equal(await canvas.evaluate(node=>node.toDataURL()),garage);
    };
    await verifyCanvas(detail);
    await page.getByRole('button',{name:'Modifiye Et',exact:true}).last().tap();
    const workshop = page.locator('.mod-hero-canvas');
    await workshop.waitFor();
    await verifyCanvas(workshop);
  });
}

test('Stage 4.4 comparison renders six fitments on narrow touch layouts and restores the factory pixels',async t=>{
  const {page} = await open(t,320,568,garageFixture(0,0));
  await page.goto('https://motor.test/_private/mod-preview.html');
  const picker = page.locator('#pilot-bike');
  const options = await picker.locator('option').evaluateAll(items=>items.map(item=>item.value));
  assert.equal(options.length,6);
  const stock = page.locator('#canvas-original');
  const modified = page.locator('#canvas-modified');
  const image = async canvas=>{
    await canvas.waitFor();
    const size = await canvas.boundingBox();
    assert.ok(Math.abs(size.width/size.height - 4/3)<.01);
    assert.ok(size.x>=0 && size.x+size.width<=320);
    return canvas.evaluate(node=>node.toDataURL());
  };
  for (const key of options) {
    await picker.selectOption(key);
    assert.notEqual(await image(modified),await image(stock),key);
    await page.locator('#remove-exhaust').tap();
    assert.equal(await image(modified),await image(stock),key);
  }
});

for (const [width,height] of [[375,812],[390,844],[768,1024],[1440,900]]) {
  test(`Stage 4.4.2 fills ${width}×${height} and magnifies matching exhaust pixels`,async t=>{
    const {page} = await open(t,width,height,garageFixture(0,0));
    await page.goto('https://motor.test/_private/mod-preview.html');
    if (width<=390) {
      const controlWidths = await page.locator('#pilot-bike, #exhaust-part, #paint-color, #exhaust-damage, #remove-exhaust')
        .evaluateAll(nodes=>nodes.map(node=>Math.round(node.getBoundingClientRect().width)));
      assert.equal(new Set(controlWidths).size,1);
      assert.ok(controlWidths[0]>=width-64);
    }
    const picker = page.locator('#pilot-bike');
    const keys = await picker.locator('option').evaluateAll(items=>items.map(item=>item.value));
    assert.equal(keys.length,6);
    for (const key of keys) {
      await picker.selectOption(key);
      await page.locator('#closeup-grid').waitFor();
      for (const region of ['muffler','outlet','header']) {
        await page.selectOption('#exhaust-area',region);
        const result = await page.evaluate(async()=>{
          const {exhaustFitments,exhaustInspectionRect} = await import('/exhaust-fitments.mjs?v=0.24-stage4.4.4');
          const {resolveExhaustLayoutKey} = await import('/exhaust-visuals.mjs?v=0.24-stage4.4.4');
          const picker = document.querySelector('#pilot-bike');
          const [modelId,year] = picker.value.split(':');
          const {catalog} = await import('/bikes.mjs?v=0.16.1');
          const bike = {name:catalog.find(model=>model.id===modelId).name,year:Number(year)};
          const fit = exhaustFitments[resolveExhaustLayoutKey(bike)];
          const [left,top] = exhaustInspectionRect(fit,document.querySelector('#exhaust-area').value);
          const pipeMask = new Path2D(fit.pipeMask);
          const original = document.querySelector('#canvas-original');
          const modified = document.querySelector('#canvas-modified');
          const sourceContext = original.getContext('2d');
          const a = sourceContext.getImageData(0,0,640,480).data;
          const b = modified.getContext('2d').getImageData(0,0,640,480).data;
          let changed = 0, outside = 0;
          for(let i=0;i<a.length;i+=4) {
            if(a[i]===b[i] && a[i+1]===b[i+1] && a[i+2]===b[i+2] && a[i+3]===b[i+3]) continue;
            changed++;
            const px = i/4%640, py = Math.floor(i/4/640);
            if ((px<45 || px>=285 || py<229 || py>=410) &&
                !sourceContext.isPointInPath(pipeMask,px+.5,py+.5)) {
              // A mask edge can cover a corner of a pixel without covering its center.
              if (![0,1].some(dx=>[0,1].some(dy=>sourceContext.isPointInPath(pipeMask,px+dx,py+dy)))) outside++;
            }
          }
          const exact = [[original,'#closeup-original'],[modified,'#closeup-modified']].every(([source,selector])=>{
            const canvas = document.querySelector(selector);
            const expected = source.getContext('2d').getImageData(left,top,canvas.width,canvas.height).data;
            const actual = canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
            // RGB round trips can differ for translucent pixels, whose alpha must still match.
            return expected.every((value,i)=>i%4===3 || expected[i-i%4+3]===255 ? value===actual[i] : true);
          });
          return {changed,outside,exact,
            widths:[original,modified].map(node=>node.getBoundingClientRect().width),
            mainWidth:document.querySelector('main').getBoundingClientRect().width};
        });
        assert.ok(result.changed>0,key);
        assert.equal(result.outside,0,key);
        assert.equal(result.exact,true,key);
        assert.equal(result.widths[0],result.widths[1],key);
        assert.equal(result.mainWidth,Math.min(width,1360));
      }
    }
    await page.locator('#remove-exhaust').tap();
    await page.locator('#closeup-grid').waitFor();
    const canvases = await page.locator('#closeup-grid canvas').evaluateAll(nodes=>nodes.map(node=>node.toDataURL()));
    assert.equal(canvases[0],canvases[1]);
  });
}

test('Stage 4.4.2 changes only the exposed header for a full system and distinguishes finishes',async t=>{
  const {page} = await open(t,390,844,garageFixture(0,0));
  const rows = await page.evaluate(async()=>{
    const {exhaustFitments} = await import('/exhaust-fitments.mjs?v=0.24-stage4.4.4');
    const {catalog} = await import('/bikes.mjs?v=0.16.1');
    const {loadSprite,drawBikeSprite} = await import('/sprite-display.mjs?v=0.24-stage4.4.4');
    const canvas = document.createElement('canvas');
    canvas.width=640;
    canvas.height=480;
    const ctx = canvas.getContext('2d',{willReadFrequently:true});
    const rows = [];
    for (const [key,fit] of Object.entries(exhaustFitments)) {
      const [modelId,year] = key.split(':');
      const bike = {modelId,year:Number(year),name:catalog.find(model=>model.id===modelId).name};
      const sprite = await loadSprite(bike);
      const draw = (systemType,material)=>{
        ctx.clearRect(0,0,640,480);
        drawBikeSprite(ctx,sprite,{...bike,mods:{exhaust:{systemType,material}}});
        return ctx.getImageData(0,0,640,480).data;
      };
      const slip = draw('slip_on','stainless');
      const full = draw('full_system','stainless');
      const mask = new Path2D(fit.pipeMask);
      let changed = 0, outside = 0;
      for (let i=0;i<slip.length;i+=4) {
        if(slip[i]===full[i] && slip[i+1]===full[i+1] && slip[i+2]===full[i+2] && slip[i+3]===full[i+3]) continue;
        const x=i/4%640, y=Math.floor(i/4/640);
        changed++;
        if (![0,.5,1].some(dx=>[0,.5,1].some(dy=>ctx.isPointInPath(mask,x+dx,y+dy)))) outside++;
      }
      const carbon = draw('slip_on','carbon');
      const titanium = draw('slip_on','titanium');
      const differentFinishes = [slip,carbon,titanium].every((a,index,all)=>
        all.slice(index+1).every(b=>a.some((value,i)=>value!==b[i])));
      rows.push({key,changed,outside,differentFinishes});
    }
    return rows;
  });
  assert.equal(rows.length,6);
  for (const row of rows) {
    assert.ok(row.changed>10,row.key);
    assert.equal(row.outside,0,row.key);
    assert.equal(row.differentFinishes,true,row.key);
  }
});

test('Stage 4.4.3 product geometry retains MT-25 paint, independent wear and factory pixels',async t=>{
  const {page} = await open(t,390,844,garageFixture(0,0));
  await page.goto('https://motor.test/_private/mod-preview.html');
  assert.equal(await page.locator('#pilot-bike').inputValue(),'yamaha-mt25:2024');
  assert.equal(await page.locator('#exhaust-part').inputValue(),'gpr-e5-y-211-1-gpan-to');
  const read = async()=>{
    await page.locator('#closeup-grid').waitFor();
    return page.evaluate(()=>{
      const readCanvas = (id,...rect)=>document.getElementById(id).getContext('2d').getImageData(...rect).data;
      const a = readCanvas('canvas-original',0,0,640,480);
      const b = readCanvas('canvas-modified',0,0,640,480);
      let outside = 0, modified = 0;
      for (let i=0;i<a.length;i+=4) {
        if(a[i]===b[i] && a[i+1]===b[i+1] && a[i+2]===b[i+2] && a[i+3]===b[i+3]) continue;
        modified++;
        const x=i/4%640,y=Math.floor(i/4/640);
        if(x<136 || x>=285 || y<287 || y>=377) outside++;
      }
      return {outside,modified,
        sleeve:[...readCanvas('canvas-modified',175,328,15,8)],
        stock:document.getElementById('canvas-original').toDataURL(),
        tank:[...readCanvas('canvas-original',250,112,120,75)]};
    });
  };
  const clean = await read();
  assert.ok(clean.modified>0);
  assert.equal(clean.outside,0);
  const initialPaint = await page.locator('#paint-color').inputValue();
  await page.selectOption('#paint-color',initialPaint==='#f2f2f2' ? '#e86a17' : '#f2f2f2');
  const painted = await read();
  assert.notDeepEqual(painted.tank,clean.tank);
  assert.deepEqual(painted.sleeve,clean.sleeve);
  assert.equal(painted.outside,0);
  await page.locator('#body-damage').check();
  const withBodyDamage = await read();
  assert.notEqual(withBodyDamage.stock,painted.stock);
  assert.deepEqual(withBodyDamage.sleeve,clean.sleeve);
  await page.locator('#exhaust-damage').evaluate(node=>{
    node.value='75';
    node.dispatchEvent(new Event('input',{bubbles:true}));
  });
  const damaged = await read();
  assert.equal(damaged.stock,withBodyDamage.stock);
  assert.notDeepEqual(damaged.sleeve,withBodyDamage.sleeve);
  assert.equal(damaged.outside,0);
  await page.locator('#remove-exhaust').tap();
  assert.equal((await read()).modified,0);
});

for (const [width,height] of [[320,568],[375,812],[390,844],[844,390]]) {
  test(`Stage 4.4.4 pilot product references and exhaust controls fit ${width}×${height}`,async t=>{
    const {page} = await open(t,width,height,garageFixture(0,0));
    await page.goto('https://motor.test/_private/mod-preview.html');
    await page.addStyleTag({content:'.mod-history .jump {font-size:190%}'});
    const pilots = [
      ['honda-cbr250r:2011','H.194.DE','www.gprexhaustsystems.com'],
      ['honda-cbr250r:2014','H.194.DE','www.gprexhaustsystems.com'],
      ['yamaha-r25:2024','S-Y3R3-APC','www.akrapovic.com'],
      ['ktm-super-duke1390:2024','KTM21A-41T','shop.sc-project.com'],
      ['kawasaki-z900:2024','S-K9SO7-ASZT','www.akrapovic.com'],
      ['yamaha-mt25:2024','E5.Y.211.1.GPAN.TO','www.gpr.it'],
    ];
    for (const [bike,code,host] of pilots) {
      await page.selectOption('#pilot-bike',bike);
      await page.locator('#closeup-grid').waitFor();
      assert.ok((await page.locator('#product-reference-label').textContent()).includes(code),bike);
      assert.equal(new URL(await page.locator('#product-reference-link').getAttribute('href')).hostname,host);
      const overflowing = await page.evaluate(()=>[...document.querySelectorAll('.mod-lab :is(select,button,input,canvas,img,a)')]
        .filter(node=>node.getBoundingClientRect().width>0 && node.getBoundingClientRect().right>innerWidth+1)
        .map(node=>node.id||node.tagName));
      assert.deepEqual(overflowing,[],bike);
    }
  });
}

for (const [width,height] of [[320,568],[375,812],[390,844],[1440,900]]) {
  test(`Stage 4.4.5 R25 study uses synchronized crops and preserves the foreground at ${width}×${height}`,async t=>{
    const {page} = await open(t,width,height,garageFixture(0,0));
    // Reference photos are hosted by the manufacturer. Keep its CDN outside
    // the layout test so intermittent network errors cannot fail a crop check.
    await page.route('https://d1sfhav1wboke3.azureedge.net/ImageServer/Apim2Media/Images/22346/**',route=>
      route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="4" height="3"/>'}));
    await page.goto('https://motor.test/_private/r25-study.html');
    await page.locator('#study-grid').waitFor();
    assert.equal(await page.locator('.references img').count(),3);
    assert.equal(await page.locator('[data-study]').count(),4);
    const view = page.locator('#study-view');
    for (const [mode,dimensions] of [['whole',[640,480]],['outlet',[160,102]],['header',[181,126]],['exhaust',[335,139]]]) {
      await view.selectOption(mode);
      const cards = await page.locator('[data-study]').evaluateAll(nodes=>nodes.map(node=>({
        size:[node.width,node.height],image:node.toDataURL(),
        displayWidth:node.getBoundingClientRect().width,
        right:node.getBoundingClientRect().right,
      })));
      assert.equal(new Set(cards.map(card=>card.image)).size,4,mode);
      for (const card of cards) {
        assert.deepEqual(card.size,dimensions);
        assert.equal(card.displayWidth,cards[0].displayWidth);
        assert.ok(card.right<=width);
      }
    }
    await view.selectOption('whole');
    const preservation = await page.locator('[data-study]').evaluateAll(async nodes=>{
      const {loadSprite}=await import('/sprite-display.mjs?v=0.24-stage4.4.4');
      const sprite=await loadSprite({name:'Yamaha R25',modelId:'yamaha-r25',year:2024});
      const source=document.createElement('canvas');
      source.width=640;
      source.height=480;
      source.getContext('2d').drawImage(sprite.image,0,0);
      const regions = [[245,100,100,60],[424,241,140,130],[201,279,8,6],[263,337,22,12]];
      return regions.map(rect=>{
        const values=[source,...nodes.slice(1)].map(node=>Array.from(node.getContext('2d').getImageData(...rect).data).join(','));
        return new Set(values).size;
      });
    });
    assert.deepEqual(preservation,[1,1,1,1]);
  });
}

for (const [stage,route,total] of [['4.4.6','r25-reference',2],['4.4.7','r25-photoreal',3]]) {
  for (const [width,height] of [[375,812],[390,844],[1440,900]]) {
    test(`Stage ${stage} R25 keeps synchronized reference crops at ${width}×${height}`,async t=>{
      const {page} = await open(t,width,height,garageFixture(0,0));
      await page.route('https://d1sfhav1wboke3.azureedge.net/ImageServer/Apim2Media/Images/22346/**',route=>
        route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="4" height="3"/>'}));
      await page.goto(`https://motor.test/_private/${route}.html`);
      await page.locator('#study-grid').waitFor();
      assert.equal(await page.locator('.references img').count(),3);
      for (const [mode,w,h] of [['whole',640,480],['outlet',160,102],['header',181,126],['exhaust',335,139]]) {
        await page.selectOption('#study-view',mode);
        const cards=await page.locator('[data-study]').evaluateAll(nodes=>nodes.map(canvas=>({
          size:[canvas.width,canvas.height],right:canvas.getBoundingClientRect().right,
          scale:canvas.getBoundingClientRect().width,content:canvas.toDataURL(),
        })));
        assert.equal(cards.length,total);
        assert.ok(cards.every(i=>i.size[0]===w && i.size[1]===h && Math.abs(i.scale-cards[0].scale)<.5));
        assert.ok(cards.every(i=>i.right<=width));
        assert.equal(new Set(cards.map(card=>card.content)).size,total);
      }
    });
  }
}

for (const [width,height] of [[375,812],[390,844],[844,390],[1440,960]]) {
  test(`4.5 private PBR comparison fits ${width}×${height}`, async t=>{
    const {page}=await open(t,width,height,initial());
    await page.route(url=>url.hostname!=='motor.test',route=>route.fulfill({
      contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="70"/>',
    }));
    await page.goto('https://motor.test/_private/pbr45/index.html');
    const ready=()=>page.locator('#compare').waitFor({state:'visible'});
    await ready();
    assert.equal(await page.locator('#pilot option').count(),7);
    if(width===390) {
      for(const key of ['r25','mt25','ktm','z900','cbr11','cbr14','rks']) {
        await page.selectOption('#pilot',key);
        await ready();
        const result=await page.evaluate(()=>{
          const old=document.querySelector('#old'), next=document.querySelector('#new');
          return [old.width,old.height,next.width,next.height,old.toDataURL()!==next.toDataURL()];
        });
        assert.deepEqual(result.slice(0,2),result.slice(2,4),key);
        assert.equal(result[4],true,key);
        if(process.env.MOTOR_PBR_CAPTURES) {
          await page.locator('#compare').screenshot({path:join(process.env.MOTOR_PBR_CAPTURES,key+'-390.png')});
        }
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,key);
      }
      assert.match(await page.locator('#pilot-note').innerText(),/RKS montaj onayı/);
      await page.selectOption('#pilot','r25');
      await ready();
      await page.selectOption('#view','whole');
      const measurements=[];
      for(const size of [640,1280,2560]) {
        await page.selectOption('#size',String(size));
        await ready();
        assert.equal(await page.locator('#new').getAttribute('width'),String(size));
        if(process.env.MOTOR_PBR_CAPTURES) measurements.push(await page.evaluate(async size=>{
          const blob=await fetch('./r25-'+size+'.webp').then(response=>response.blob());
          const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
          ctx.canvas.width=size;
          ctx.canvas.height=size*.75;
          const decode=[],draw=[];
          for(let n=0;n<5;n++) {
            const url=URL.createObjectURL(blob),image=new Image();
            const start=performance.now();
            image.src=url;
            await image.decode();
            decode.push(performance.now()-start);
            const drawing=performance.now();
            ctx.drawImage(image,0,0);
            ctx.getImageData(100,100,1,1);
            draw.push(performance.now()-drawing);
            URL.revokeObjectURL(url);
          }
          const median=values=>values.sort((a,b)=>a-b)[2];
          return {size,bytes:blob.size,rgbaBytes:size*size*3,decodeMs:median(decode),drawMs:median(draw)};
        },size));
      }
      if(process.env.MOTOR_PBR_CAPTURES) {
        await writeFile(join(process.env.MOTOR_PBR_CAPTURES,'webkit-resolution.json'),JSON.stringify(measurements,null,2));
      }
    }
  });
}
