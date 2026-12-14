import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, perform, saveGame, loadGame, assets, synchronize, STORAGE_KEY } from './game.mjs?v=0.26-561';
import { createBuyer } from './trade.mjs?v=0.26-561';
import { compactState } from './save-archive.mjs?v=0.26-561';
import { financeReport } from './finance.mjs?v=0.26-561';
import { encodeSave, decodeSave } from './save-codec.mjs?v=0.26-561';
import { BANKS, evaluateCreditApplication, paymentContext, paymentBlock } from './trade-finance.mjs?v=0.26-561';
import { createFinanceView } from './finance-view.mjs?v=0.26-561';
import { DAY_MS } from './clock.mjs?v=0.26-561';

const WALL = 1800000000000;

function makeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k),
  };
}

function build350DayState() {
  let s = synchronize({ ...newGame(), cash: 1_234_567, debt: 50_000 }, WALL).state;
  s.version = 9;
  s.day = 350;
  s.clock = { ...s.clock, wall: WALL, offset: 0 };
  s.ledger = [];
  s.sales = [];
  s.financeSnapshots = [];
  s.trade = { reputation: 72, history: [], customers: {} };
  for (let d = 1; d <= 350; d++) {
    const rev = 250_000;
    const cost = 200_000;
    s.ledger.push({ day: d, kind: 'income', category: 'sale', amount: rev, branchId: 1, label: `Satış Gün ${d}` });
    s.ledger.push({ day: d, kind: 'expense', category: 'purchase', amount: cost, branchId: 1, label: `Alış Gün ${d}` });
    s.sales.push({ id: `s-${d}`, bikeId: `b-${d}`, name: `Motor ${d}`, day: d, price: rev, spent: cost, branchId: 1, dishonest: false });
    if (d < 350) {
      s.financeSnapshots.push({ day: d, cash: 500_000 + d * 1000, debt: 50_000, netWorth: 700_000 + d * 1000 });
    }
    s.trade.history.push({
      id: `t-${d}`, kind: 'sale', outcome: 'sold', day: d, name: `Motor ${d}`,
      person: `Müşteri ${d}`, price: rev, rounds: 1, satisfaction: 85, dishonest: false,
    });
  }
  return s;
}

function makeMockDom(periodValue = '0') {
  const nodes = new Map();
  const makeNode = (tag = 'div', text = '', cls = '') => {
    const node = {
      tagName: tag.toUpperCase(),
      textContent: text,
      className: cls,
      value: '',
      valueAsNumber: NaN,
      hidden: false,
      disabled: false,
      children: [],
      listeners: {},
      classList: {
        set: new Set(cls ? cls.split(' ') : []),
        add(c) { this.set.add(c); },
      },
      style: { setProperty() {} },
      setAttribute() {},
      addEventListener(ev, fn) { (this.listeners[ev] ??= []).push(fn); },
      append(...items) { this.children.push(...items); },
      replaceChildren(...items) { this.children = [...items]; },
      getContext() { return null; },
      getBoundingClientRect() { return { left: 0, width: 100 }; },
      clientWidth: 0,
      clientHeight: 0,
    };
    return node;
  };
  const ids = [
    'finance-period', 'finance-filters', 'chart-panel', 'finance-branch', 'finance-charts',
    'finance-category', 'finance-from-day', 'finance-to-day', 'transactions',
    'more-history', 'finance-reputation', 'trade-history', 'sales',
    'more-finance-archives', 'finance-summary', 'finance-period-summary',
    'finance-activity', 'finance-after-sales', 'credit-summary',
    'credit-available', 'borrow', 'repay',
  ];
  for (const id of ids) nodes.set(id, makeNode('div'));
  nodes.get('chart-panel').open = true;
  nodes.get('finance-period').value = periodValue;

  const byId = id => nodes.get(id);
  const element = (tag, text = '', cls = '') => makeNode(tag, text, cls);
  const metric = (label, value) => makeNode('div', `${label}: ${value}`);
  return { byId, element, metric, nodes };
}

test('Stage 1.7.3.1: 350-day archived career preserves netWorth graph without 259-day gap, including .mec roundtrip and legacy archives', () => {
  const raw = build350DayState();
  const worthBefore = assets(raw);
  const repBefore = financeReport(raw, worthBefore, 0);

  const { activeState, chunks } = compactState(raw);
  const archivedSnapshots = chunks.flatMap(c => c.financeSnapshots ?? []);
  assert.equal(archivedSnapshots.length, 259);

  // 1. With archivedSnapshots from IndexedDB chunks
  const repAfterChunks = financeReport(activeState, worthBefore, 0, { archivedSnapshots });
  const nullDaysChunks = repAfterChunks.series.filter(pt => pt.day > 1 && pt.day <= 260 && pt.netWorth === null);
  assert.equal(nullDaysChunks.length, 0);
  assert.equal(repAfterChunks.series.length, repBefore.series.length);
  for (let i = 0; i < repBefore.series.length; i++) {
    assert.equal(repAfterChunks.series[i].day, repBefore.series[i].day);
    assert.equal(repAfterChunks.series[i].netWorth, repBefore.series[i].netWorth);
  }
  assert.deepEqual(repAfterChunks.totals, repBefore.totals);
  assert.deepEqual(financeReport(activeState, worthBefore, 30).periodTotals, financeReport(raw, worthBefore, 30).periodTotals);
  assert.deepEqual(financeReport(activeState, worthBefore, 365, { archivedSnapshots }).periodTotals, financeReport(raw, worthBefore, 365).periodTotals);
  assert.deepEqual(financeReport(activeState, worthBefore, 1).today, financeReport(raw, worthBefore, 1).today);

  // 2. .mec export/import without IndexedDB chunks preserves netWorth via archiveSummary.dailyNetWorth
  const mec = encodeSave(activeState, { force: true });
  const decoded = decodeSave(mec);
  const imported = loadGame(makeStorage({ [STORAGE_KEY]: JSON.stringify(decoded) }));
  const repMec = financeReport(imported, assets(imported), 0);
  assert.equal(repMec.series.filter(pt => pt.day > 1 && pt.day <= 260 && pt.netWorth === null).length, 0);
  assert.equal(repMec.series.length, repBefore.series.length);

  // 3. Legacy archive compatibility (archiveSummary without dailyNetWorth, only chunk.financeSnapshots)
  const legacyActive = structuredClone(activeState);
  delete legacyActive.archiveSummary.dailyNetWorth;
  const repLegacy = financeReport(legacyActive, worthBefore, 0, { archivedSnapshots });
  assert.equal(repLegacy.series.filter(pt => pt.day > 1 && pt.day <= 260 && pt.netWorth === null).length, 0);
});

test('Stage 1.7.3.1: finance-view loads archived snapshots on demand only once, handles loading/error UI, and avoids redundant IDB reads', async () => {
  globalThis.window ??= { addEventListener() {} };
  globalThis.window.addEventListener ??= () => {};
  globalThis.Option ??= function(text, value) { return { text, value }; };
  const raw = build350DayState();
  const { activeState, chunks } = compactState(raw);
  // Simulate legacy archive without dailyNetWorth so chart relies on loadArchive
  delete activeState.archiveSummary.dailyNetWorth;
  const worth = assets(activeState);

  // A. Active-period (30d) should NOT trigger loadArchive
  let loadCalls = 0;
  const dom30 = makeMockDom('30');
  const view30 = createFinanceView({
    ...dom30,
    money: v => `${v} TL`,
    signed: v => `${v} TL`,
    repairForecast: () => ({ cost: 0 }),
    inspectionFee: 500,
    loanLimit: 250000,
    tradeSummary: () => ({ success: 80, average: 85 }),
    issueDetails: () => dom30.element('div'),
    reportCard: () => dom30.element('div'),
    loadArchive: async () => { loadCalls++; return { financeSnapshots: chunks[0].financeSnapshots }; },
  });
  view30(activeState, worth);
  assert.equal(loadCalls, 0);

  // B. All-time (0) loads archive once, shows loading state then clears it
  let resolveLoad;
  let allCalls = 0;
  const domAll = makeMockDom('0');
  const viewAll = createFinanceView({
    ...domAll,
    money: v => `${v} TL`,
    signed: v => `${v} TL`,
    repairForecast: () => ({ cost: 0 }),
    inspectionFee: 500,
    loanLimit: 250000,
    tradeSummary: () => ({ success: 80, average: 85 }),
    issueDetails: () => domAll.element('div'),
    reportCard: () => domAll.element('div'),
    loadArchive: () => {
      allCalls++;
      return new Promise(res => { resolveLoad = res; });
    },
  });
  viewAll(activeState, worth);
  await Promise.resolve();
  assert.equal(allCalls, 1);
  const netCardLoading = domAll.byId('finance-charts').children.find(c => c.children?.[0]?.textContent === 'Net servet gelişimi');
  assert.ok(netCardLoading.children.some(c => c.textContent?.includes('yükleniyor')));

  // Calling display again while loading should not trigger a 2nd IDB read
  domAll.byId('finance-period').listeners.change[0]();
  assert.equal(allCalls, 1);

  resolveLoad({ financeSnapshots: chunks[0].financeSnapshots, sales: [], ledger: [], tradeHistory: [] });
  await new Promise(r => setTimeout(r, 10));
  const netCardLoaded = domAll.byId('finance-charts').children.find(c => c.children?.[0]?.textContent === 'Net servet gelişimi');
  assert.ok(!netCardLoaded.children.some(c => c.textContent?.includes('yükleniyor') || c.textContent?.includes('yüklenemedi')));

  // C. Archive load failure shows explicit error and does not retry infinitely
  let errCalls = 0;
  const domErr = makeMockDom('0');
  const viewErr = createFinanceView({
    ...domErr,
    money: v => `${v} TL`,
    signed: v => `${v} TL`,
    repairForecast: () => ({ cost: 0 }),
    inspectionFee: 500,
    loanLimit: 250000,
    tradeSummary: () => ({ success: 80, average: 85 }),
    issueDetails: () => domErr.element('div'),
    reportCard: () => domErr.element('div'),
    loadArchive: async () => { errCalls++; throw new Error('IDB read failed'); },
  });
  viewErr(activeState, worth);
  await new Promise(r => setTimeout(r, 10));
  assert.equal(errCalls, 1);
  const netCardErr = domErr.byId('finance-charts').children.find(c => c.children?.[0]?.textContent === 'Net servet gelişimi');
  assert.ok(netCardErr.children.some(c => c.textContent?.includes('Arşiv verisi yüklenemedi')));
  domErr.byId('finance-period').listeners.change[0]();
  assert.equal(errCalls, 1);
});

test('Stage 1.7.3.1: bank re-evaluation allows capacity/limit recovery, blocks small risk-reroll exploits & worsened terms, and persists across reload', () => {
  const bike = { id: 'bike-10', brand: 'Yamaha', model: 'R7', year: 2023, marketPrice: 450000, value: 450000, condition: 90, faults: [], damageRecords: [] };
  const economy = { inflation: 1.0, baseInterest: 0.03 };

  // 1. Capacity rejection -> improved terms re-evaluated (and approved when riskRoll < prob)
  let capCustId = null;
  for (let i = 1; i <= 50; i++) {
    const mLow = { id: `m-${i}`, price: 450000, profile: { id: `cap-${i}`, trust: 60, monthlyIncome: 50000, cashBudget: 350000, creditEligible: true }, creditDecisions: {} };
    const mHigh = { id: `m-${i}`, price: 450000, profile: { id: `cap-${i}`, trust: 60, monthlyIncome: 50000, cashBudget: 350000, creditEligible: true }, creditDecisions: {} };
    const rL = evaluateCreditApplication({ meeting: mLow, bike, bankId: 'anadolu', downPayment: 120000, termMonths: 12, economy, day: 10 });
    const rH = evaluateCreditApplication({ meeting: mHigh, bike, bankId: 'anadolu', downPayment: 315000, termMonths: 36, economy, day: 10 });
    if (rL.rejectionCode === 'capacity' && rH.approved) {
      capCustId = `cap-${i}`;
      break;
    }
  }
  assert.ok(capCustId, 'Found capacity-rejected then approvable customer');

  const mCap = { id: 'm-cap', price: 450000, profile: { id: capCustId, trust: 60, monthlyIncome: 50000, cashBudget: 350000, creditEligible: true }, creditDecisions: {} };
  const c1 = evaluateCreditApplication({ meeting: mCap, bike, bankId: 'anadolu', downPayment: 120000, termMonths: 12, economy, day: 10 });
  assert.equal(c1.approved, false);
  assert.equal(c1.rejectionCode, 'capacity');
  mCap.creditDecisions.anadolu = c1;

  // Same terms -> still rejected
  const cSame = evaluateCreditApplication({ meeting: mCap, bike, bankId: 'anadolu', downPayment: 120000, termMonths: 12, economy, day: 10 });
  assert.equal(cSame.approved, false);
  assert.equal(cSame.rejectionCode, 'capacity');

  // Improved terms -> re-evaluated and approved
  const cImproved = evaluateCreditApplication({ meeting: mCap, bike, bankId: 'anadolu', downPayment: 315000, termMonths: 36, economy, day: 10 });
  assert.equal(cImproved.approved, true);

  // 2. Risk rejection -> small changes (e.g. +5% down payment) CANNOT flip decision, and worsened terms CANNOT flip decision
  let riskCustId = null;
  for (let i = 1; i <= 100; i++) {
    const m = { id: `mr-${i}`, price: 200000, profile: { id: `risk-${i}`, trust: 20, monthlyIncome: 150000, cashBudget: 200000, creditEligible: true }, creditDecisions: {} };
    const r = evaluateCreditApplication({ meeting: m, bike: { ...bike, id: 'bike-r' }, bankId: 'anadolu', downPayment: 50000, termMonths: 24, economy, day: 10 });
    if (r.rejectionCode === 'risk') {
      riskCustId = `risk-${i}`;
      break;
    }
  }
  assert.ok(riskCustId, 'Found risk-rejected customer');
  const mRisk = { id: 'm-risk', price: 200000, profile: { id: riskCustId, trust: 20, monthlyIncome: 150000, cashBudget: 200000, creditEligible: true }, creditDecisions: {} };
  const rk1 = evaluateCreditApplication({ meeting: mRisk, bike: { ...bike, id: 'bike-r' }, bankId: 'anadolu', downPayment: 50000, termMonths: 24, economy, day: 10 });
  assert.equal(rk1.approved, false);
  assert.equal(rk1.rejectionCode, 'risk');
  mRisk.creditDecisions.anadolu = rk1;

  // Small tweak (+5% down payment, 25% -> 30%, and term 24 -> 36) must stay rejected
  const rkSmall = evaluateCreditApplication({ meeting: mRisk, bike: { ...bike, id: 'bike-r' }, bankId: 'anadolu', downPayment: 60000, termMonths: 36, economy, day: 10 });
  assert.equal(rkSmall.approved, false);

  // Worsened terms (lower down payment / shorter term) must stay rejected
  const rkWorse = evaluateCreditApplication({ meeting: mRisk, bike: { ...bike, id: 'bike-r' }, bankId: 'anadolu', downPayment: 50000, termMonths: 12, economy, day: 10 });
  assert.equal(rkWorse.approved, false);

  // Different bank evaluates independently
  const rkOtherBank = evaluateCreditApplication({ meeting: mRisk, bike: { ...bike, id: 'bike-r' }, bankId: 'marmara', downPayment: 120000, termMonths: 36, economy, day: 10 });
  assert.equal(typeof rkOtherBank.approved, 'boolean');

  // 3. Save/reload persistence of creditDecisions through game.mjs perform('apply-credit')
  let gs = synchronize({ ...newGame(), cash: 1_000_000 }, WALL).state;
  gs.branches[0].garage = [{
    id: 'b1', name: 'Yamaha R7', year: 2023, km: 5000, price: 350000, value: 450000,
    province: 34, stage: 'ready', slot: 0, spent: 350000, condition: 95, faults: [], damageHistory: [],
    color: '#111', colorName: 'Siyah',
  }];
  gs = perform(gs, 'list-strategy', 'b1', { strategy: 'repaired', price: 450000 }, 1).state;
  const gBike = gs.branches[0].garage[0];
  const mb = createBuyer(gBike, 1, 0, 65, 450000, undefined, gs.trade, { branchId: 1, province: 34 });
  mb.id = 'm-persist';
  mb.price = 450000;
  mb.limit = 450000;
  mb.profile.id = capCustId;
  mb.profile.trust = 60;
  mb.profile.monthlyIncome = 50000;
  mb.profile.cashBudget = 350000;
  mb.profile.creditEligible = true;
  mb.creditRequest = { requestedBy: 'buyer', bankId: 'anadolu', downPayment: 120000, termMonths: 12, preference: 'preferred' };
  gBike.meetings = [mb];
  gBike.nextVisit = 99;

  gs = perform(gs, 'apply-credit', 'b1', { meetingId: 'm-persist', bankId: 'anadolu', downPayment: 120000, termMonths: 12 }, 1).state;
  const store = makeStorage();
  saveGame(store, gs);
  const reloaded = loadGame(store);
  const savedDec = reloaded.branches[0].garage[0].meetings[0].creditDecisions.anadolu;
  assert.equal(savedDec.approved, false);
  assert.equal(savedDec.rejectionCode, 'capacity');

  // Same terms after reload -> still rejected
  const afterSame = perform(reloaded, 'apply-credit', 'b1', { meetingId: 'm-persist', bankId: 'anadolu', downPayment: 120000, termMonths: 12 }, 1).state;
  assert.equal(afterSame.branches[0].garage[0].meetings[0].creditApplication.approved, false);

  // Improved terms after reload -> re-evaluated & approved
  const afterImproved = perform(reloaded, 'apply-credit', 'b1', { meetingId: 'm-persist', bankId: 'anadolu', downPayment: 315000, termMonths: 36 }, 1).state;
  assert.equal(afterImproved.branches[0].garage[0].meetings[0].creditApplication.approved, true);

  // 4. Combined credit + trade-in + deposit safety: stale approval invalidated if trade-in or deposit changes
  const mCombined = afterImproved.branches[0].garage[0].meetings[0];
  mCombined.tradeIn = { agreedValue: 100000, status: 'agreed' };
  const ctxTrade = paymentContext(mCombined, null, true);
  assert.equal(paymentBlock(mCombined, null, 1, ctxTrade, true), 'Geçerli kredi onayı gerekli');
});

test('1.8: compaction cannot revive a stale pending copy of a settled payment',()=>{
  const s=build350DayState();
  const row={saleId:'s-2',id:'paid',dueDay:3,branchId:1,amount:70000,settled:true};
  s.pendingPayouts=[row,{...row,id:'stale',settled:false}];
  const {chunks,activeState}=compactState(s);
  assert.deepEqual(chunks[0].settledPayouts,[row]);
  assert.deepEqual(activeState.pendingPayouts,[]);
  assert.equal(compactState(activeState).changed,false);
  assert.equal(s.pendingPayouts.length,2);
});
