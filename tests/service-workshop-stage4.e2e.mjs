import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(process.env.PW_PACKAGE_JSON || '/tmp/pw/package.json');
const { chromium, webkit } = require('playwright');

const ROOT = process.cwd();
const OUT_DIR = process.env.E2E_OUT_DIR || path.resolve('../artifacts/file_generation/ttl=63d/intermediate');
await fs.mkdir(OUT_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
};

const server = http.createServer(async (req, res) => {
  try {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    if (urlPath==='/favicon.ico') { res.writeHead(204); res.end(); return; }
    const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
    const full = path.join(ROOT, rel);
    const data = await fs.readFile(full);
    const ext = path.extname(full);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
});

await new Promise(r => server.listen(0, '127.0.0.1', r));
const { port } = server.address();
const BASE_URL = `http://127.0.0.1:${port}/`;

const viewports = [
  { name: '320x568', width: 320, height: 568 },
  { name: '390x844', width: 390, height: 844 },
  { name: '844x390', width: 844, height: 390 },
];

const report = {
  playerModeChecks: null,
  stage42RuleChecks: null,
  realUiFlowChecks: null,
  liftGeometryChecks: null,
  memoryAndLifecycleChecks: null,
  rapidSwitchRaceCheck: null,
  matrix: [],
};

// 1. Normal Player Mode (no ?dev=1), Stage 4.2 Rules & Codex Architecture Alignment
{
  const browser = await chromium.launch({ headless: true, executablePath:process.env.CHROMIUM_PATH });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });

  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.querySelector('#save').innerText.includes('açık'));
  const t0 = await page.evaluate(() => performance.now());
  await page.locator('.bottom-nav button[data-page="service"]').click();
  await page.waitForFunction(() => (window.__motorEmpireServiceStage?.getSnapshot()?.loadedAssetCount ?? 0) > 0 && window.__motorEmpireServiceStage?.getSnapshot()?.staticCacheActive === true);
  const coldInitMs = await page.evaluate(t => Number((performance.now() - t).toFixed(1)), t0);

  const playerState = await page.evaluate(() => {
    const stage = window.__motorEmpireServiceStage;
    const snap = stage.getSnapshot();
    const devControlsHidden = [...document.querySelectorAll('[data-svc-dev-only]')].every(el => el.hidden);

    // 1. Ekspertiz kuralları: raporsuz veya sadece 'basic' pakette motor/şasi untested kalmalı
    const uncheckedZones = stage.computeBikeInspectionZones({ id: 'u1', stage: 'unchecked', faults: ['motor'] });
    const noReportInspected = stage.computeBikeInspectionZones({ id: 'u2', stage: 'inspected', faults: ['motor'] });
    const basicZones = stage.computeBikeInspectionZones({
      id: 'b_basic',
      stage: 'inspected',
      faults: ['motor', 'fren'],
      inspections: [{ package: 'basic', result: [
        { area: 'electric', checked: true, codes: [] },
        { area: 'brakes', checked: true, codes: ['fren'] },
        { area: 'tires', checked: true, codes: [] },
        { area: 'body', checked: true, codes: [] },
        { area: 'engine', checked: false, codes: [] },
        { area: 'frame', checked: false, codes: [] },
      ] }],
    });
    const fullGarageInspected = stage.computeBikeInspectionZones({
      id: 'i1',
      stage: 'inspected',
      faults: ['motor'],
      garageInspection: {
        package: 'full',
        title: 'Garaj ekspertizi',
        completedDay: 2,
        result: [
          { area: 'engine', checked: true, codes: ['motor'] },
          { area: 'frame', checked: true, codes: [] },
        ],
      },
    });
    const engineZone = fullGarageInspected.find(z => z.id === 'engine_compression');

    return {
      devMode: snap.devMode,
      devControlsHidden,
      activeLevel: snap.activeLevel,
      occupancyMode: snap.occupancyMode,
      staticCacheActive: snap.staticCacheActive,
      allUntestedWhenUnchecked: uncheckedZones.every(z => z.status === 'untested'),
      allUntestedWhenNoReport: noReportInspected.every(z => z.status === 'untested'),
      basicEngineUntested: basicZones.find(z => z.id === 'engine_compression')?.status === 'untested',
      basicChassisUntested: basicZones.find(z => z.id === 'chassis_geometry')?.status === 'untested',
      basicBrakesWear: basicZones.find(z => z.id === 'brake_system')?.status === 'wear',
      engineCriticalWhenChecked: engineZone?.status === 'critical',
      noFakeCompressionText: !/kompresyon|bar|psi/i.test(engineZone?.findingText ?? ''),
      heapMB: performance.memory ? Number((performance.memory.usedJSHeapSize / 1048576).toFixed(2)) : null,
    };
  });

  assert.equal(playerState.devMode, false);
  assert.equal(playerState.devControlsHidden, true);
  assert.equal(playerState.activeLevel, 1);
  assert.equal(playerState.occupancyMode, 'live');
  assert.equal(playerState.staticCacheActive, true);
  assert.equal(playerState.allUntestedWhenUnchecked, true);
  assert.equal(playerState.allUntestedWhenNoReport, true);
  assert.equal(playerState.basicEngineUntested, true);
  assert.equal(playerState.basicChassisUntested, true);
  assert.equal(playerState.basicBrakesWear, true);
  assert.equal(playerState.engineCriticalWhenChecked, true);
  assert.equal(playerState.noFakeCompressionText, true);
  report.playerModeChecks = { ...playerState, coldInitMs, errors };

  // 2. Stage 4.2 Kuralları: workshopLevel bağımsızlığı, yetki matrisi, çırak engeli, harici repairing ayrımı
  const ruleCheck = await page.evaluate(async () => {
    const stage = window.__motorEmpireServiceStage;
    const mod = await import('./service-workshop-stage.mjs?v=0.26-562');

    // İşlem eşleştirme testleri
    const opMap = {
      debriyaj: mod.resolveOperationForBike({ stage: 'internalRepair', faults: ['debriyaj'] }),
      grenaj: mod.resolveOperationForBike({ stage: 'internalRepair', faults: ['grenaj'] }),
      ayna: mod.resolveOperationForBike({ stage: 'internalRepair', faults: ['ayna'] }),
      fren: mod.resolveOperationForBike({ stage: 'internalRepair', faults: ['fren'] }),
      zincir: mod.resolveOperationForBike({ stage: 'internalRepair', faults: ['zincir'] }),
      yag: mod.resolveOperationForBike({ stage: 'internalRepair', faults: ['yag'] }),
      motor: mod.resolveOperationForBike({ stage: 'internalRepair', faults: ['motor'] }),
      sase: mod.resolveOperationForBike({ stage: 'internalRepair', faults: ['saseIslem'] }),
    };

    // Tier'dan bağımsız workshopLevel: tier=4 olsa bile workshopLevel yoksa seviye 1
    stage.setBranch({ id: 1, tier: 4, staff: 0, workers: [], garage: [] });
    const legacyLevel = stage.getSnapshot().activeLevel;

    // Aşama 5.1: Gerçek backend verisi olmadan sahte personel/lift ataması yapılmaz; ustasız lift lowered/duraklatılmış kalır
    stage.setBranch({
      id: 1,
      tier: 4,
      workshopLevel: 3, // 3 lift
      workers: [
        { id: 'w_master', role: 'master', name: 'Usta Kemal' },
        { id: 'w_app', role: 'apprentice', name: 'Çırak Ali' },
        { id: 'w_tech', role: 'technician', name: 'Teknisyen Mert' },
        { id: 'w_ins', role: 'inspector', name: 'Eksper Ece' },
        { id: 'w_mgr', role: 'manager', name: 'Müdür Can' },
      ],
      garage: [
        // 1: Lift 1'de master Kemal + yardımcı Mert ile aktif şasi onarımı
        { id: 'b_chassis', name: 'Ducati Panigale V4', year: 2024, color: '#c93838', stage: 'internalRepair', faults: ['saseIslem'], internalJob: { order: 1, remaining: 10, cost: 13400, liftNo: 1, leadWorkerId: 'w_master', helperIds: ['w_tech'] } },
        // 2: Lift 2'de yetkili master yok (tek başına çırak/teknisyen gösterilmez, activeWorking=false, lift lowered)
        { id: 'b_motor', name: 'KTM 1390 Super Duke R', year: 2024, color: '#e85d1a', stage: 'internalRepair', faults: ['motor'], internalJob: { order: 2, remaining: 8, cost: 15400, liftNo: 2, leadWorkerId: null, helperIds: [] } },
        // 3: Lift 3 boş, b_oil henüz liftNo atanmamış bekleyen kuyrukta
        { id: 'b_oil', name: 'Yamaha MT-10', year: 2024, color: '#2b4c7e', stage: 'internalRepair', faults: ['yag'], internalJob: { order: 3, remaining: 2, cost: 980 } },
        // 4: Harici repairing -> liftlere taşınmaz!
        { id: 'b_ext', name: 'BMW S1000RR', year: 2024, color: '#c93838', stage: 'repairing', faults: ['lastik'], remainingHours: 3, repairProgress: 0 },
        // 5: İç ekspertiz -> ayrı uzman sırası, lifti bloke etmez, Ece atanır
        { id: 'b_ins', name: 'Kawasaki Ninja H2', year: 2024, color: '#383a40', stage: 'internalInspection', faults: [], internalJob: { order: 4, remaining: 4, cost: 0 } },
        // 6: Ready -> bekleme alanına konmaz
        { id: 'b_ready', name: 'Yamaha MT-03', year: 2024, color: '#2b4c7e', stage: 'ready', faults: [] },
        // 7: Bitişi gelmiş sahte internalRepair (remaining: 0) -> aktif liftlere alınmaz
        { id: 'b_done', name: 'Ducati Monster', year: 2024, color: '#c93838', stage: 'internalRepair', faults: ['yag'], internalJob: { order: 5, remaining: 0, cost: 980 } },
      ],
    });
    const snap = stage.getSnapshot();
    return { opMap, legacyLevel, snap };
  });

  assert.equal(ruleCheck.opMap.debriyaj, 'general');
  assert.equal(ruleCheck.opMap.grenaj, 'general');
  assert.equal(ruleCheck.opMap.ayna, 'general');
  assert.equal(ruleCheck.opMap.fren, 'general');
  assert.equal(ruleCheck.opMap.zincir, 'chain');
  assert.equal(ruleCheck.opMap.yag, 'oil');
  assert.equal(ruleCheck.opMap.motor, 'engine');
  assert.equal(ruleCheck.opMap.sase, 'chassis');
  assert.equal(ruleCheck.legacyLevel, 1);
  assert.equal(ruleCheck.snap.activeLevel, 3);
  assert.equal(ruleCheck.snap.liveAllocation.serviceQueueCount, 2); // sadece b_chassis, b_motor, b_oil
  assert.equal(ruleCheck.snap.liveAllocation.inspectionQueueCount, 1); // b_ins ayrı sırada
  assert.equal(ruleCheck.snap.viewModel.lifts[0].leadWorkerId, 'w_master'); // lift 1'de master Kemal
  assert.deepEqual(ruleCheck.snap.viewModel.lifts[0].helperIds, []); // şasi yalnızca usta
  assert.equal(ruleCheck.snap.liveAllocation.workingCount,1);
  assert.equal(ruleCheck.snap.liveAllocation.waitingMasterCount,1);
  assert.equal(ruleCheck.snap.liveAllocation.waitingLiftCount,1);
  assert.equal(ruleCheck.snap.viewModel.lifts[0].activeWorking, true);
  assert.equal(ruleCheck.snap.viewModel.lifts[1].leadWorkerId, null); // lift 2'de usta yok -> sahte atama yok
  assert.equal(ruleCheck.snap.viewModel.lifts[1].activeWorking, false);
  assert.equal(ruleCheck.snap.liftGeometry[1].liftState, 'lowered'); // ustasız lift lowered kalır
  assert.ok(ruleCheck.snap.viewModel.lifts[1].authWarning);
  assert.equal(ruleCheck.snap.viewModel.lifts[2].bikeId, null); // liftNo atanmamış iş sahte olarak lifte konmaz
  assert.equal(ruleCheck.snap.viewModel.queue.length, 1); // b_oil bekleme kuyruğunda
  assert.equal(ruleCheck.snap.viewModel.inspections[0].inspectorId, 'w_ins'); // ekspertize Ece atandı
  assert.equal(ruleCheck.snap.liveAllocation.waitingCount, 2); // b_oil (kuyruk) + b_ins (ekspertiz)
  report.stage42RuleChecks = {
    opMap: ruleCheck.opMap,
    legacyLevel: ruleCheck.legacyLevel,
    activeLevel: ruleCheck.snap.activeLevel,
    lifts: ruleCheck.snap.viewModel.lifts,
    inspections: ruleCheck.snap.viewModel.inspections,
    liveAllocation: ruleCheck.snap.liveAllocation,
  };

  // 3. Gerçek Oyun Arayüzü Üzerinden Başlatılan Servis İşlemleri E2E Akışı
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.querySelector('#save').innerText.includes('açık'));
  // İşletmeler -> Personellerim sekmesinden Ekspertiz uzmanı ve Usta işe al
  await page.locator('.bottom-nav button[data-page="business"]').click();
  await page.locator('#business-page button[data-page="staff"]').click();
  await page.waitForSelector('#hire-worker-form');
  await page.selectOption('#staff-role', 'inspector');
  await page.click('#hire-worker-form button[type="submit"]');
  await page.waitForTimeout(150);
  await page.selectOption('#staff-role', 'master');
  await page.click('#hire-worker-form button[type="submit"]');
  await page.waitForTimeout(150);

  // İlanlar sekmesinden bütçeye uygun ilk motosikleti seç ve satın al
  await page.locator('.bottom-nav button[data-page="market"]').click();
  await page.waitForTimeout(200);
  let boughtFromMarket = false;
  const listingBtns = page.locator('#market button');
  const count = await listingBtns.count();
  for (let i = 0; i < Math.min(count, 12); i++) {
    await listingBtns.nth(i).click();
    await page.waitForTimeout(100);
    const buyBtn = page.locator('#listing-detail-actions button[data-action="buy"]');
    if (await buyBtn.count() && !(await buyBtn.isDisabled())) {
      await buyBtn.click();
      boughtFromMarket = true;
      break;
    }
    const backBtn = page.locator('#listing-page button[data-page="market"]');
    if (await backBtn.count()) await backBtn.click();
    await page.waitForTimeout(80);
  }
  await page.waitForTimeout(300);

  // Garaj sekmesine geç ve gerçek UI butonundan Şirket içi ekspertiz veya Şirket içi tamir başlat
  await page.locator('.bottom-nav button[data-page="garage"]').click();
  await page.waitForTimeout(250);
  const triggeredServiceFromUI = await page.evaluate(() => {
    const btn = [...document.querySelectorAll('#garage button, #garage-page button')].find(b =>
      (b.dataset.action === 'internal-repair' || b.dataset.action === 'internal-inspect') && !b.disabled
    );
    if (!btn) return null;
    const action = btn.dataset.action;
    btn.click();
    return action;
  });
  await page.waitForTimeout(300);

  await page.locator('.bottom-nav button[data-page="service"]').click();
  await page.waitForFunction(() => (window.__motorEmpireServiceStage?.getSnapshot()?.loadedAssetCount ?? 0) > 0 && window.__motorEmpireServiceStage?.getSnapshot()?.staticCacheActive === true);
  await page.waitForTimeout(250);
  const realUiSnap = await page.evaluate(() => window.__motorEmpireServiceStage.getSnapshot());
  assert.ok(boughtFromMarket, 'Marketten gerçek UI ile motosiklet alınabilmeli');
  assert.ok(triggeredServiceFromUI, 'Garaj UI üzerinden şirket içi servis işlemi başlatılabilmeli');
  const hasRealLiveItem = triggeredServiceFromUI === 'internal-repair'
    ? realUiSnap.liveAllocation.serviceQueueCount >= 1
    : realUiSnap.liveAllocation.inspectionQueueCount >= 1;
  assert.equal(hasRealLiveItem, true, 'Gerçek UI ile başlatılan işlem Servis sekmesine canlı yansımalı');

  // İkinci gerçek UI senaryosu: Arızalı bir motoru Garajdaki anlık Ekspertiz -> Şirket içi tamir akışıyla lifte al
  await page.locator('.bottom-nav button[data-page="market"]').click();
  await page.waitForTimeout(150);
  let secondBought = false;
  const listingBtns2 = page.locator('#market button');
  const count2 = await listingBtns2.count();
  for (let i = 1; i < Math.min(count2, 15); i++) {
    await listingBtns2.nth(i).click();
    await page.waitForTimeout(80);
    const buyBtn = page.locator('#listing-detail-actions button[data-action="buy"]');
    if (await buyBtn.count() && !(await buyBtn.isDisabled())) {
      await buyBtn.click();
      secondBought = true;
      break;
    }
    const backBtn = page.locator('#listing-page button[data-page="market"]');
    if (await backBtn.count()) await backBtn.click();
    await page.waitForTimeout(60);
  }
  let startedInternalRepairFromUI = false;
  if (secondBought) {
    await page.locator('.bottom-nav button[data-page="garage"]').click();
    await page.waitForTimeout(200);
    // Önce anlık ekspertiz butonu varsa tıkla ki internal-repair açılsın
    await page.evaluate(() => {
      const inspectBtn = [...document.querySelectorAll('#garage button, #garage-page button')].find(b =>
        b.dataset.action === 'inspect' && !b.disabled
      );
      if (inspectBtn) inspectBtn.click();
    });
    await page.waitForTimeout(200);
    startedInternalRepairFromUI = await page.evaluate(() => {
      const repBtn = [...document.querySelectorAll('#garage button, #garage-page button')].find(b =>
        b.dataset.action === 'internal-repair' && !b.disabled
      );
      if (repBtn) { repBtn.click(); return true; }
      return false;
    });
  }
  await page.waitForTimeout(200);
  await page.locator('.bottom-nav button[data-page="service"]').click();
  await page.waitForFunction(() => (window.__motorEmpireServiceStage?.getSnapshot()?.loadedAssetCount ?? 0) > 0);
  await page.waitForTimeout(200);
  const realRepairSnap = await page.evaluate(() => window.__motorEmpireServiceStage.getSnapshot());
  if (startedInternalRepairFromUI) {
    assert.ok(realRepairSnap.liveAllocation.serviceQueueCount >= 1, 'Gerçek UI ile başlatılan Şirket içi tamir lifte yansımalı');
  }

  report.realUiFlowChecks = {
    boughtFromMarket,
    triggeredServiceFromUI,
    secondBought,
    startedInternalRepairFromUI,
    liveAllocation: realRepairSnap.liveAllocation,
    viewModel: realRepairSnap.viewModel,
  };

  // 4. Memory Release on leave() and Re-load on Re-enter
  await page.locator('.bottom-nav button[data-page="garage"]').click();
  await page.waitForTimeout(250);
  const afterLeave = await page.evaluate(() => ({
    ...window.__motorEmpireServiceStage.getSnapshot(),
    heapMB: performance.memory ? Number((performance.memory.usedJSHeapSize / 1048576).toFixed(2)) : null,
  }));
  assert.equal(afterLeave.loadedAssetCount, 0);
  assert.equal(afterLeave.bikeSpriteCacheCount, 0);
  assert.equal(afterLeave.staticCacheActive, false);
  assert.equal(afterLeave.rafActive, false);

  const t1 = await page.evaluate(() => performance.now());
  await page.locator('.bottom-nav button[data-page="service"]').click();
  await page.waitForFunction(() => (window.__motorEmpireServiceStage?.getSnapshot()?.loadedAssetCount ?? 0) > 0 && window.__motorEmpireServiceStage?.getSnapshot()?.staticCacheActive === true);
  const warmReenterMs = await page.evaluate(t => Number((performance.now() - t).toFixed(1)), t1);
  const afterReenter = await page.evaluate(() => ({
    loadedAssetCount: window.__motorEmpireServiceStage.getSnapshot().loadedAssetCount,
    staticCacheActive: window.__motorEmpireServiceStage.getSnapshot().staticCacheActive,
    heapMB: performance.memory ? Number((performance.memory.usedJSHeapSize / 1048576).toFixed(2)) : null,
  }));
  assert.ok(afterReenter.loadedAssetCount > 0);
  assert.equal(afterReenter.staticCacheActive, true);

  report.memoryAndLifecycleChecks = {
    afterLeaveLoadedAssets: afterLeave.loadedAssetCount,
    afterLeaveSpriteCache: afterLeave.bikeSpriteCacheCount,
    afterLeaveStaticCache: afterLeave.staticCacheActive,
    afterLeaveHeapMB: afterLeave.heapMB,
    warmReenterMs,
    afterReenterLoadedAssets: afterReenter.loadedAssetCount,
    afterReenterStaticCache: afterReenter.staticCacheActive,
    afterReenterHeapMB: afterReenter.heapMB,
  };

  assert.equal(errors.length, 0);
  await browser.close();
}

// 5. Dev Mode (?dev=1): 6-cell Chromium + WebKit Matrix, Lift Geometry, Rapid Switch Race, Frame Timing
for (const [bName, bType] of [['chromium', chromium], ['webkit', webkit]]) {
  const browser = await bType.launch({ headless: true, executablePath:bName==='chromium'?process.env.CHROMIUM_PATH:undefined });
  for (const vp of viewports) {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });

    await page.goto(`${BASE_URL}?dev=1`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.querySelector('#save').innerText.includes('açık'));
    await page.locator('.bottom-nav button[data-page="service"]').click();
    await page.waitForFunction(() => (window.__motorEmpireServiceStage?.getSnapshot()?.loadedAssetCount ?? 0) > 0 && window.__motorEmpireServiceStage?.getSnapshot()?.staticCacheActive === true);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    assert.equal(overflow, false, `${bName} ${vp.name} horizontal overflow`);

    if (bName === 'chromium' && vp.name === '390x844') {
      const raceRes = await page.evaluate(async () => {
        const st = window.__motorEmpireServiceStage;
        st.setLevel(1);
        st.setLevel(5);
        st.setLevel(2);
        st.setLevel(4);
        await new Promise(r => setTimeout(r, 500));
        return st.getSnapshot();
      });
      assert.equal(raceRes.activeLevel, 4);
      report.rapidSwitchRaceCheck = { finalLevel: raceRes.activeLevel, loadedAssetCount: raceRes.loadedAssetCount };

      await page.evaluate(() => window.__motorEmpireServiceStage.setOccupancyMode('full'));
      await page.waitForTimeout(300);
      await page.locator('#service-lift-btns button[data-svc-lift="lowered"]').click();
      await page.waitForTimeout(800);
      const lowGeo = await page.evaluate(() => window.__motorEmpireServiceStage.getSnapshot().liftGeometry[0]);
      await page.locator('#service-lift-btns button[data-svc-lift="raised"]').click();
      await page.waitForTimeout(350);
      const midGeo = await page.evaluate(() => window.__motorEmpireServiceStage.getSnapshot().liftGeometry[0]);
      await page.waitForTimeout(900);
      const highSnap = await page.evaluate(() => window.__motorEmpireServiceStage.getSnapshot());
      const highGeo = highSnap.liftGeometry[0];

      assert.equal(lowGeo.bikeX, midGeo.bikeX);
      assert.equal(lowGeo.bikeX, highGeo.bikeX);
      assert.equal(lowGeo.bikeScale, midGeo.bikeScale);
      assert.equal(lowGeo.bikeScale, highGeo.bikeScale);
      const lowOffset = lowGeo.bikeY - lowGeo.deckDy;
      const midOffset = midGeo.bikeY - midGeo.deckDy;
      const highOffset = highGeo.bikeY - highGeo.deckDy;
      assert.ok(Math.abs(lowOffset - midOffset) < 0.01);
      assert.ok(Math.abs(lowOffset - highOffset) < 0.01);
      assert.equal(highSnap.rafActive, false);

      report.liftGeometryChecks = {
        bikeXInvariant: lowGeo.bikeX === highGeo.bikeX,
        bikeScaleInvariant: lowGeo.bikeScale === highGeo.bikeScale,
        bikeDeckContactDeltaPx: Number(Math.abs(lowOffset - highOffset).toFixed(4)),
        frameStats: highSnap.frameStats,
      };
    }

    for (const lvl of [1, 2, 3, 4, 5]) {
      await page.locator(`#service-level-btns button[data-svc-level="${lvl}"]`).click();
      await page.waitForTimeout(250);
      for (const occ of ['empty', 'half_full', 'full']) {
        await page.locator(`#service-occupancy-btns button[data-svc-occ="${occ}"]`).click();
        await page.waitForTimeout(150);
      }
      if (bName === 'chromium' && vp.name === '390x844') {
        await page.locator('.service-viewport').scrollIntoViewIfNeeded();
        await page.waitForTimeout(450);
        if (process.env.WORKSHOP_SCREENSHOTS) await page.screenshot({ path: path.join(OUT_DIR, `stage42_chromium_390x844_L${lvl}_full.png`) });
      }
      if (bName === 'webkit' && vp.name === '844x390' && lvl === 5) {
        await page.locator('.service-viewport').scrollIntoViewIfNeeded();
        await page.waitForTimeout(450);
        if (process.env.WORKSHOP_SCREENSHOTS) await page.screenshot({ path: path.join(OUT_DIR, `stage42_webkit_844x390_L5_full.png`) });
      }
    }

    // Also run lift animation on WebKit to capture real WebKit frameStats with static offscreen cache
    if (bName === 'webkit') {
      await page.locator('#service-lift-btns button[data-svc-lift="lowered"]').click();
      await page.waitForTimeout(500);
      await page.locator('#service-lift-btns button[data-svc-lift="raised"]').click();
      await page.waitForFunction(() => window.__motorEmpireServiceStage?.getSnapshot()?.rafActive === false, { timeout: 3000 });
    }

    const finalSnap = await page.evaluate(() => ({
      ...window.__motorEmpireServiceStage.getSnapshot(),
      heapMB: performance.memory ? Number((performance.memory.usedJSHeapSize / 1048576).toFixed(2)) : null,
    }));
    assert.equal(finalSnap.rafActive, false, `${bName} ${vp.name} rAF stayed active while idle`);
    assert.equal(errors.length, 0, `${bName} ${vp.name} errors: ${errors.join('; ')}`);

    report.matrix.push({
      browser: bName,
      viewport: vp.name,
      status: 'PASS',
      loadedAssets: finalSnap.loadedAssetCount,
      staticCacheActive: finalSnap.staticCacheActive,
      heapMB: finalSnap.heapMB,
      frameStats: finalSnap.frameStats,
      rafIdle: !finalSnap.rafActive,
      errors: 0,
    });
    await context.close();
  }
  await browser.close();
}

server.close();
console.log(JSON.stringify(report, null, 2));
