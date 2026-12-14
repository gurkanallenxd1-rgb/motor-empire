import {macroFor} from '../economy.mjs?v=0.26-562';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { cp, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { buildRelease } from '../tools/build-release.mjs';
import { newGame, perform, synchronize, STORAGE_KEY } from '../game.mjs?v=0.26-562';
import { roadValue } from '../damage.mjs?v=0.26-562';
import { createBuyer } from '../trade.mjs?v=0.26-562';

const require = createRequire(import.meta.url);
const { webkit, chromium, devices } = require('playwright');

import {reservationEvent} from '../trade-finance.mjs?v=0.26-562';
import {DAY_MS} from '../clock.mjs?v=0.26-562';
const T = 1800000000000;
const contentTypes = {
  html: 'text/html',
  mjs: 'text/javascript',
  css: 'text/css',
  csv: 'text/csv',
  webp: 'image/webp',
  js: 'text/javascript',
  glb: 'model/gltf-binary',
  wasm: 'application/wasm',
};

let releaseDir, publicRoot, webKitBrowser, chromiumBrowser;

before(async () => {
  releaseDir = await mkdtemp(join(tmpdir(), 'motor-stage16-'));
  publicRoot = join(releaseDir, 'public');
  await buildRelease('public', publicRoot);
  for (const name of ['_private/transfer.html', '_private/transfer.mjs', '_private/save-files.mjs']) {
    await cp(name, join(publicRoot, name.endsWith('.html') ? 'transfer.html' : name), { recursive: true });
  }
  webKitBrowser = await webkit.launch();
  chromiumBrowser = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
});

after(async () => {
  await webKitBrowser?.close();
  await chromiumBrowser?.close();
  if (releaseDir) await rm(releaseDir, { recursive: true, force: true });
});

function createStage16Seed() {
  const baseBike = {
    id: 'stage16-ui-bike',
    modelId: 'yamaha-r25',
    name: 'Yamaha R25',
    year: 2022,
    km: 14000,
    price: 210000,
    value: 210000,
    condition: 86,
    stage: 'inspected',
    slot: 0,
    spent: 180000,
    province: 34,
    faults: [],
    damageHistory: [],
    disclosureMode: 'disclose',
    garageInspection: { package: 'full', title: 'Garaj ekspertizi', result: [], completedDay: 1 },
  };
  let s = synchronize({ ...newGame(), listings: [baseBike] }, T).state;
  s.cash = 600000;
  s.listings = [];
  s.branches[0].garage = [baseBike];
  s = perform(s, 'list-strategy', baseBike.id, { strategy: 'documented', price: 235000 }).state;
  const bike = s.branches[0].garage[0];

  let tiBuyer = null, crBuyer = null, depBuyer = null;
  for (let i = 0; i < 600; i++) {
    const candidate = createBuyer(bike, 1, i, 70, roadValue(bike));
    if (!tiBuyer && candidate.tradeIn && candidate.profile.creditEligible) tiBuyer = candidate;
    if (!crBuyer && candidate.creditRequest && candidate.profile.creditEligible) crBuyer = candidate;
    if (!depBuyer && candidate.depositOffer) depBuyer = candidate;
    if (tiBuyer && crBuyer && depBuyer) break;
  }
  assert.ok(tiBuyer && crBuyer && depBuyer, 'Must find tradeIn, creditRequest, and depositOffer buyers');
  const buyer = {
    ...tiBuyer,
    creditRequest: crBuyer.creditRequest,
    depositOffer: depBuyer.depositOffer,
    financingProfile: crBuyer.financingProfile,
    creditDecisions: { hizli: { approved: true }, anadolu: { approved: true } },
    profile: { ...crBuyer.profile, id: tiBuyer.profile.id, name: tiBuyer.profile.name },
  };
  while(reservationEvent({meetingId:buyer.id,createdDay:s.day})!=='return') buyer.id+='a';
  buyer.profile.cashBudget=buyer.price;
  buyer.financingProfile.cashBudget=buyer.price;
  buyer.tradeIn.customerAsk=buyer.tradeIn.offeredValue=Math.floor(buyer.price*.25);
  buyer.depositOffer.deposit=Math.floor(buyer.price*.1);
  buyer.creditRequest.downPayment=Math.floor(buyer.price*.35);
  bike.meetings = [buyer];
  return { state: s, buyer };
}

async function setupRoute(page, root) {
  await page.route('https://motor.test/**', async route => {
    const reqPath = new URL(route.request().url()).pathname;
    if (reqPath === '/favicon.ico') return route.fulfill({ status: 204 });
    const rel = reqPath === '/' ? '/index.html' : reqPath;
    const ext = rel.split('.').pop();
    const body = await readFile(root + rel).catch(() => null);
    await route.fulfill({
      status: body ? 200 : 404,
      body: body ?? '',
      contentType: contentTypes[ext] ?? 'application/octet-stream',
    });
  });
}

async function runStage16UICheck(browser, engineName, w, h) {
  const { state, buyer } = createStage16Seed();
  const page = await browser.newPage({ ...devices['iPhone 13'], viewport: { width: w, height: h } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', e => {
    if (e.type() === 'error' && !e.text().includes('status of 404')) errors.push(e.text());
  });
  try {
    await setupRoute(page, publicRoot);
    await page.addInitScript(({ key, seed, wall }) => {
      window.testWall = Number(sessionStorage.getItem('testWall')) || wall;
      Date.now = () => window.testWall;
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(seed));
    }, { key: STORAGE_KEY, seed: state, wall: state.clock.wall });

    const t0 = Date.now();
    await page.goto('https://motor.test/');
    await page.waitForSelector('.bottom-nav [data-page=garage]');
    const loadMs = Date.now() - t0;

    await page.click('.bottom-nav [data-page=garage]');
    await page.click('[data-action=open-buyer]');
    await page.waitForSelector('#meeting[open]');

    const estimate = await page.innerText('#sale-estimate');
    assert.match(estimate,/Tahmini net zarar/);
    assert.ok(estimate.includes((buyer.price-180000).toLocaleString('tr-TR')+' TL'));
    assert.ok(await page.isEnabled('#meeting-confirm'));
    // 1. Dynamic dialogue & no horizontal overflow
    const speechText = await page.innerText('#meeting-speech');
    assert.ok(speechText.includes('Peşinat') || speechText.trim()===buyer.speech.trim());
    const overflow = await page.evaluate(() => {
      const m = document.querySelector('#meeting');
      return m.scrollWidth > m.clientWidth + 1;
    });
    assert.equal(overflow, false, `${engineName} ${w}x${h} #meeting overflowed horizontally`);

    // 2. Highlighted panels when customer has requests
    for (const id of ['#credit-panel', '#tradein-panel', '#reservation-panel']) {
      const hasClass = await page.locator(id).evaluate(n => n.classList.contains('panel-requested'));
      assert.equal(hasClass, true, `${id} should have .panel-requested`);
    }

    // 3. No redundant bank <select>
    assert.equal(await page.locator('select#credit-bank-select').count(), 0);

    // 4. Customer financing profile in #person-finance & #credit-preview
    await page.click('#sale-person > summary');
    const personFinance = await page.innerText('#person-finance');
    assert.ok(!personFinance.includes('Bildirilmedi'));
    assert.ok(personFinance.includes('Aylık gelir'));
    assert.ok(personFinance.includes('Kredi kapasitesi'));
    await page.click('#sale-person > summary');

    // 5. Credit prefill & bank logo selection
    await page.click('#credit-panel > summary');
    assert.equal(await page.inputValue('#credit-bank-select'), buyer.creditRequest.bankId);
    assert.equal(await page.inputValue('#credit-down-input'), String(buyer.creditRequest.downPayment));
    const creditPreview = await page.innerText('#credit-preview');
    assert.ok(!creditPreview.includes('Bildirilmedi'));
    assert.ok(creditPreview.includes('Kredi onay durumu'));

    await page.click('[data-bank=hizli]');
    assert.equal(await page.inputValue('#credit-bank-select'), 'hizli');
    await page.click('#credit-apply-btn');
    await page.waitForFunction(() => !document.querySelector('#credit-use-check').disabled);
    await page.check('#credit-use-check');

    await page.tap('#credit-return');
    assert.ok(await page.locator('#meeting-confirm').evaluate(button=>{
      const rect=button.getBoundingClientRect();
      return rect.top>=0 && rect.bottom<=innerHeight;
    }));
    // 6. Trade-in 5-row breakdown
    await page.click('#tradein-panel > summary');
    assert.match(await page.innerText('#tradein-net-diff'),/Tahmini nakit farkı/);
    assert.match(await page.innerText('#tradein-net-diff'),/Anlaşma yok/);
    await page.click('#tradein-appraise-btn');
    await page.waitForFunction(() => document.querySelector('#tradein-appraise-btn').disabled);
    await page.click('#tradein-negotiate-btn');
    await page.waitForFunction(() => document.querySelector('#tradein-summary').textContent.includes('kabul'));
    const tiRows = await page.innerText('#tradein-net-diff');
    for (const label of ['Piyasa değeri', 'Ekspertiz değeri', 'Müşteri beklentisi', 'Anlaşma fiyatı', 'Nakit farkı']) {
      assert.ok(tiRows.includes(label), `Missing trade-in row: ${label}`);
    }
    await page.check('#tradein-use-check');
    assert.ok(await page.isDisabled('#credit-use-check'));
    await page.click('#credit-apply-btn');
    await page.waitForFunction(()=>!document.querySelector('#credit-use-check').disabled);
    await page.check('#credit-use-check');

    assert.equal(await page.innerText('#sale-estimate'),estimate);
    assert.ok((await page.innerText('#meeting-confirm')).includes(buyer.price.toLocaleString('tr-TR')));
    // 7. Deposit offer prefill & real return window (never 'Tarih bildirilmedi')
    await page.click('#reservation-panel > summary');
    assert.equal(await page.inputValue('#reservation-deposit-input'), String(buyer.depositOffer.deposit));
    assert.equal(await page.inputValue('#reservation-days-select'), String(buyer.depositOffer.days+1));
    await page.fill('#reservation-deposit-input','15000');
    await page.selectOption('#reservation-days-select','2');
    const edited=await page.innerText('#reservation-status');
    assert.ok(edited.includes((buyer.price-15000).toLocaleString('tr-TR')+' TL'));
    assert.match(edited,/Son gün\s+Gün 3/);
    await page.fill('#reservation-deposit-input',String(buyer.depositOffer.deposit));
    await page.selectOption('#reservation-days-select',String(buyer.depositOffer.days+1));
    const preResStatus = await page.innerText('#reservation-status');
    assert.ok(preResStatus.includes('Teklif edilen kapora'));
    await page.click('#reservation-create-btn');
    await page.waitForSelector('#reservation-cancel-actions:not([hidden])');
    const postResStatus = await page.innerText('#reservation-status');
    assert.ok(!postResStatus.includes('Tarih bildirilmedi'));
    assert.ok(postResStatus.includes('Gün '));

    for(const label of ['Kalan ödeme','Tahmini dönüş','Son gün']){
      const value=text=>text.split(label)[1].trim().split('\n')[0];
      assert.equal(value(preResStatus),value(postResStatus));
    }
    assert.equal(await page.innerText('#sale-estimate'),estimate);
    // 8. Pre-sale summary & no unissued official documents
    await page.click('#sale-docs > summary');
    const docsSummary = await page.innerText('#sale-docs > summary');
    assert.ok(!docsSummary.includes('İşlem belgeleri'));
    const saleTerms = await page.innerText('#sale-terms');
    assert.ok(saleTerms.includes('Banka havalesi'));
    assert.ok(saleTerms.includes('Anlık nakit'));
    assert.ok(saleTerms.includes('Satış tamamlanana kadar resmî işlem belgesi oluşturulmaz.'));

    // 9. Complete combined sale & verify no double collection / stock loss
    assert.ok(await page.isDisabled('#meeting-confirm'));
    assert.equal(await page.locator('[data-cancel-reason=customer],[data-cancel-reason=bank]').count(),0);
    await page.evaluate(ms=>{window.testWall+=ms;},DAY_MS*buyer.depositOffer.days);
    await page.waitForFunction(()=>!document.querySelector('#meeting-confirm').disabled);
    await page.click('#meeting-confirm');
    await page.waitForSelector('#meeting', { state: 'hidden' });

    const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), STORAGE_KEY);
    assert.equal(saved.sales.length, 1);
    assert.equal(saved.sales[0].totalCollected,buyer.price);
    assert.ok(saved.sales[0].bankPayout>0 && saved.sales[0].tradeInCredit>0);
    assert.equal(saved.pendingPayouts[0].settled,true);
    assert.equal(saved.branches[0].garage.length, 1);
    assert.equal(saved.depositLiabilities, 0);

    await page.tap('.bottom-nav [data-page=finance]');
    await page.tap('.sale-finance details:nth-of-type(2) summary');
    assert.ok((await page.innerText('#payout-paid')).includes(saved.sales[0].bankPayout.toLocaleString('tr-TR')));
    assert.equal(await page.locator('#finance-charts canvas').count(),0);
    await page.tap('#chart-panel summary');
    await page.waitForSelector('#finance-charts canvas');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const mem = await page.evaluate(() => {
      const m = performance.memory;
      return m ? { usedMB: Math.round((m.usedJSHeapSize / 1048576) * 10) / 10 } : null;
    });
    assert.deepEqual(errors, [], `${engineName} ${w}x${h} had console/page errors: ${errors.join('; ')}`);
    console.log({engineName,w,h,loadMs,mem});
    return { loadMs, mem };
  } finally {
    await page.close();
  }
}

for (const [w, h] of [[320, 568], [390, 844], [844, 390]]) {
  test(`Stage 1.6 WebKit ${w}x${h}: full UI + combined trade-in/credit/deposit sale`, async () => {
    await runStage16UICheck(webKitBrowser, 'WebKit', w, h);
  });

  test(`Stage 1.6 Chromium ${w}x${h}: full UI + combined trade-in/credit/deposit sale + RAM check`, async () => {
    const res = await runStage16UICheck(chromiumBrowser, 'Chromium', w, h);
    if (res.mem) {
      assert.ok(res.mem.usedMB < 128, `Chromium JS heap too high: ${res.mem.usedMB} MB`);
    }
  });
}

test('Stage 1.6 Chromium: manual .mec career export and import preserves integrated state', async () => {
  const { state } = createStage16Seed();
  const page = await chromiumBrowser.newPage({ ...devices['iPhone 13'], acceptDownloads: true });
  try {
    await setupRoute(page, publicRoot);
    await page.addInitScript(({ key, seed }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(seed));
    }, { key: STORAGE_KEY, seed: state });
    await page.goto('https://motor.test/transfer.html');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#export')]);
    const buf = await readFile(await dl.path());
    assert.ok(buf.length > 100);

    const other = { ...newGame(), cash: 777777 };
    await page.evaluate(({ key, other }) => {
      localStorage.setItem(key, JSON.stringify(other));
    }, { key: STORAGE_KEY, other });

    await page.setInputFiles('#file', { name: 'career.mec', mimeType: 'application/octet-stream', buffer: buf });
    await page.waitForSelector('#confirm:not([disabled])');
    await page.click('#confirm');
    await page.waitForURL('https://motor.test/');
    const restoredCash = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).cash, STORAGE_KEY);
    assert.equal(restoredCash, state.cash);
  } finally {
    await page.close();
  }
});

for (const engine of ['WebKit','Chromium']) for(const required of [true,false]){
  test('1.7.1 '+engine+(required?' · Ducati ret sonrası satış kilidi':' · RKS nakit müşterisine kredi dayatılamaz'),async()=>{
    const {state,buyer}=createStage16Seed();
    const b=state.branches[0].garage[0];
    b.ask=required?736007:100650;
    buyer.price=buyer.limit=buyer.anchor=required?719000:100650;
    buyer.profile.cashBudget=buyer.financingProfile.cashBudget=required?361716:1587328;
    buyer.profile.monthlyIncome=buyer.financingProfile.monthlyIncome=85650;
    // Physical capture: Hızlı monthly rate 6.42%, day-one default is 3.46%.
    if(required) state.economy.macro=macroFor(153);
    buyer.creditRequest=required?{requestedBy:'buyer',bankId:'hizli',termMonths:12,downPayment:251650}:null;
    delete buyer.request;
    delete buyer.creditDecisions;
    const page=await (engine==='WebKit'?webKitBrowser:chromiumBrowser).newPage({...devices['iPhone 13']});
    try {
      await setupRoute(page,publicRoot);
      await page.addInitScript(({key,state})=>{
        Date.now=()=>state.clock.wall;
        localStorage.setItem(key,JSON.stringify(state));
      },{key:STORAGE_KEY,state});
      await page.goto('https://motor.test/');
      await page.click('.bottom-nav [data-page=garage]');
      await page.click('[data-action=open-buyer]');
      await page.waitForSelector('#meeting[open]');
      assert.equal(await page.isDisabled('#meeting-confirm'),required);
      assert.equal(await page.isVisible('#credit-panel'),required);
      if(required){
        const speech=await page.innerText('#meeting-speech');
        for(const n of ['361.716','357.284','251.650','467.350']) assert.ok(speech.includes(n),speech);
        await page.click('#credit-panel > summary');
        await page.click('#credit-apply-btn');
        await page.waitForFunction(()=>document.querySelector('#credit-result').textContent.includes('Kredi '));
        assert.match(await page.innerText('#credit-result'),/reddedildi/);
        assert.match(await page.innerText('#credit-preview'),/57\.026,75/);
        assert.ok(await page.isDisabled('#meeting-confirm'));
        assert.ok(await page.isDisabled('#credit-use-check'));
        assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).sales.length,STORAGE_KEY),0);
      } else {
        await page.click('#meeting-confirm');
        await page.waitForSelector('#meeting',{state:'hidden'});
        assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).sales[0].price,STORAGE_KEY),100650);
      }
    } finally { await page.close(); }
  });
}

for (const engine of ['WebKit','Chromium']) {
  test('1.7.4 '+engine+' · edited deposit, finance and closed panels',async()=>{
    const {state,buyer}=createStage16Seed();
    const browser=engine==='WebKit'?webKitBrowser:chromiumBrowser;
    const page=await browser.newPage({...devices['iPhone 13']});
    try {
      await setupRoute(page,publicRoot);
      await page.addInitScript(({key,state})=>{
        Date.now=()=>state.clock.wall;
        localStorage.setItem(key,JSON.stringify(state));
      },{key:STORAGE_KEY,state});
      await page.goto('https://motor.test/');
      await page.tap('.bottom-nav [data-page=garage]');
      await page.tap('[data-action=open-buyer]');
      await page.tap('#credit-panel > summary');
      const mutations=await page.evaluate(()=>{
        const observer=new MutationObserver(()=>{});
        for (const id of ['sale-terms','person-info']) {
          observer.observe(document.getElementById(id),{childList:true,subtree:true,characterData:true});
        }
        const input=document.querySelector('#credit-down-input');
        input.value='55000';
        input.dispatchEvent(new Event('input',{bubbles:true}));
        return observer.takeRecords().length;
      });
      assert.equal(mutations,0);
      await page.tap('#reservation-panel > summary');
      await page.fill('#reservation-deposit-input','15000');
      await page.selectOption('#reservation-days-select','2');
      const balance=(buyer.price-15000).toLocaleString('tr-TR')+' TL';
      assert.ok((await page.innerText('#reservation-status')).includes(balance));
      await page.tap('#reservation-create-btn');
      await page.waitForSelector('#reservation-cancel-actions:not([hidden])');
      assert.ok(await page.isDisabled('#meeting-confirm'));
      const r=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).branches[0].garage[0].reservation,STORAGE_KEY);
      assert.equal(r.deposit,15000);
      assert.equal(r.expiresDay,3);
      await page.tap('#meeting header form button');
      await page.tap('.bottom-nav [data-page=finance]');
      await page.tap('.sale-finance details:nth-of-type(3) summary');
      const held=await page.innerText('#held-bikes');
      for(const label of [balance,'15.000 TL','Tahmini dönüş · Gün '+r.returnDay,'Son gün 3']) assert.ok(held.includes(label),held);
    } finally {await page.close();}
  });
}
