import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, perform, synchronize, saveGame, loadGame } from './game.mjs?v=0.26-562';
import { createBuyer } from './trade.mjs?v=0.26-562';
import { evaluateCreditApplication } from './trade-finance.mjs?v=0.26-562';
import { compactState } from './save-archive.mjs?v=0.26-562';
import { financeReport } from './finance.mjs?v=0.26-562';
import { encodeSave, decodeSave } from './save-codec.mjs?v=0.26-562';
import { persistGame } from './time-store.mjs?v=0.26-562';
import { roadValue } from './damage.mjs?v=0.26-562';
import { DAY_MS } from './clock.mjs?v=0.26-562';

const WALL = 1800000000000;

function reload(state) {
  const map = new Map();
  const storage = { getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) };
  saveGame(storage, state);
  return loadGame(storage);
}

function makeSaleFixture({ cash = 300_000, price = 200_000, preference = 'flexible', creditRequest = true, depositOffer = false, tradeIn = false } = {}) {
  let s = synchronize({ ...newGame(), cash: 1_000_000, listings: [] }, WALL).state;
  s.branches[0].garage = [{
    id: 'b1', name: 'Yamaha R25', year: 2022, km: 10000, price: 120_000, value: 200_000,
    province: 34, stage: 'ready', slot: 0, spent: 120_000, condition: 96, faults: [], damageHistory: [],
    color: '#3560ab', colorName: 'Mavi',
  }];
  s = perform(s, 'list-strategy', 'b1', { strategy: 'repaired', price }, 1).state;
  const bike = s.branches[0].garage[0];
  const m = createBuyer(bike, 1, 0, 65, price, undefined, s.trade, { branchId: 1, province: 34 });
  m.id = 'buyer-172';
  m.price = price;
  m.limit = price;
  m.profile.cashBudget = cash;
  m.profile.budget = cash;
  m.profile.creditEligible = true;
  m.profile.monthlyIncome = 100_000;
  if (m.financingProfile) {
    m.financingProfile.cashBudget = cash;
    m.financingProfile.creditEligible = true;
    m.financingProfile.monthlyIncome = 100_000;
  }
  m.creditRequest = creditRequest ? { requestedBy: 'buyer', bankId: 'anadolu', downPayment: Math.min(cash, 60_000), termMonths: 24, preference } : null;
  m.depositOffer = depositOffer ? { requestedBy: 'buyer', deposit: 20_000, remainingBalance: price - 20_000, days: 3 } : null;
  if (tradeIn) {
    m.tradeIn = {
      bike: { id: 'ti-172', name: 'Honda PCX 125', brand: 'Honda', year: 2022, km: 12000, condition: 90, faults: [], damageHistory: [], cleanBase: 90_000, value: 90_000 },
      marketValue: 85_000, customerAsk: 90_000, offeredValue: 90_000, agreedValue: null, round: 0, maxRounds: 3, status: 'open', log: [],
    };
  }
  bike.meetings = [m];
  bike.nextVisit = 99;
  return s;
}

function enableAutoSell(s) {
  let next = perform(s, 'hire-worker', null, 'manager', 1).state;
  next = perform(next, 'hire-worker', null, 'sales', 1).state;
  return perform(next, 'set-automation', null, {
    buy: false, sell: true, inspect: false, repair: false, list: false, negotiate: false,
    maxPrice: 500_000, minProfit: 0, budget: 500_000, reserve: 10_000, brand: '', minCc: 0, maxCc: 3000,
  }, 1).state;
}

test('Stage 1.7.2: automate skips insufficient cash, preferred credit, and depositOffer, but sells eligible cash buyer', () => {
  const lowCash = enableAutoSell(makeSaleFixture({ cash: 50_000, price: 200_000, preference: 'flexible', creditRequest: true }));
  assert.equal(synchronize(lowCash, WALL + DAY_MS).state.sales.length, 0);

  const prefCredit = enableAutoSell(makeSaleFixture({ cash: 300_000, price: 200_000, preference: 'preferred', creditRequest: true }));
  assert.equal(synchronize(prefCredit, WALL + DAY_MS).state.sales.length, 0);

  const depBuyer = enableAutoSell(makeSaleFixture({ cash: 300_000, price: 200_000, creditRequest: false, depositOffer: true }));
  assert.equal(synchronize(depBuyer, WALL + DAY_MS).state.sales.length, 0);

  const okFlex = enableAutoSell(makeSaleFixture({ cash: 300_000, price: 200_000, preference: 'flexible', creditRequest: true, depositOffer: false }));
  assert.equal(synchronize(okFlex, WALL + DAY_MS).state.sales.length, 1);
});

test('Stage 1.7.2: trade-in appraisal and negotiation are locked during active reservation and resume after cancel', () => {
  let s = makeSaleFixture({ cash: 300_000, price: 200_000, creditRequest: false, tradeIn: true });
  s = perform(s, 'reserve-bike', 'b1', { meetingId: 'buyer-172', deposit: 20_000, days: 3 }, 1).state;
  assert.throws(() => perform(s, 'appraise-trade-in', 'b1', 'buyer-172', 1), /rezervasyon/i);
  assert.throws(() => perform(s, 'negotiate-trade-in', 'b1', { meetingId: 'buyer-172', offer: 80_000 }, 1), /rezervasyon/i);

  s = perform(s, 'cancel-reservation', 'b1', { reason: 'gallery' }, 1).state;
  assert.equal(s.branches[0].garage[0].stage, 'listed');
  // Create a new open buyer with tradeIn after cancellation to verify normal flow works when listed
  const bike = s.branches[0].garage[0];
  const m2 = createBuyer(bike, s.day, 1, 65, 200_000, undefined, s.trade, { branchId: 1, province: 34 });
  m2.id = 'buyer-172-2';
  m2.tradeIn = {
    bike: { id: 'ti-172-2', name: 'Honda PCX 125', brand: 'Honda', year: 2022, km: 12000, condition: 90, faults: [], damageHistory: [], cleanBase: 90_000, value: 90_000 },
    marketValue: 85_000, customerAsk: 90_000, offeredValue: 90_000, agreedValue: null, round: 0, maxRounds: 3, status: 'open', log: [],
  };
  bike.meetings.push(m2);
  const appraised = perform(s, 'appraise-trade-in', 'b1', 'buyer-172-2', 1).state;
  assert.ok(appraised.branches[0].garage[0].meetings.find(x => x.id === 'buyer-172-2').tradeIn.appraisal);
  const negotiated = perform(appraised, 'negotiate-trade-in', 'b1', { meetingId: 'buyer-172-2', offer: 85_000 }, 1).state;
  assert.equal(negotiated.branches[0].garage[0].meetings.find(x => x.id === 'buyer-172-2').tradeIn.round, 1);
});

test('Stage 1.7.2: compactState archives settled pendingPayouts & old financeSnapshots while preserving unsettled payouts, totals, and .mec roundtrip', () => {
  let s = newGame();
  s.day = 220;
  s.cash = 500_000;
  s.sales = Array.from({ length: 300 }, (_, i) => ({
    id: `sale-${i + 1}`,
    day: i < 250 ? 10 + (i % 80) : 180 + (i % 40),
    name: 'Yamaha R25',
    price: 150_000,
    spent: 120_000,
    branchId: 1,
  }));
  s.ledger = s.sales.map(sale => ({
    day: sale.day, branchId: 1, kind: 'income', category: 'sale', label: `${sale.name} satışı`, model: sale.name, amount: sale.price,
  }));
  s.financeSnapshots = Array.from({ length: 219 }, (_, i) => ({
    day: i + 1, cash: 500_000 + i * 100, netWorth: 500_000 + i * 100,
  }));
  s.pendingPayouts = [
    ...Array.from({ length: 80 }, (_, i) => ({
      id: `p-old-${i}`, saleId: `sale-${i + 1}`, dueDay: 20 + (i % 50), settled: true,
      amount: 50_000, bankName: 'Marmara Finans', bikeName: 'Yamaha R25', branchId: 1,
    })),
    {
      id: 'p-unsettled-old', saleId: 'sale-unsettled', dueDay: 50, settled: false,
      amount: 75_000, bankName: 'Anadolu Taşıt Bankası', bikeName: 'Yamaha R25', branchId: 1,
    },
    {
      id: 'p-settled-recent', saleId: 'sale-299', dueDay: 200, settled: true,
      amount: 60_000, bankName: 'Hızlı Motor Kredi', bikeName: 'Yamaha R25', branchId: 1,
    },
  ];

  const beforeBytes = encodeSave(s).length;
  const beforeReport = financeReport(s, { net: 500_000 });
  const { activeState, chunks, changed } = compactState(s);
  assert.equal(changed, true);
  assert.equal(chunks.length, 1);
  assert.equal(chunks[0].settledPayouts.length, 80);
  assert.equal(chunks[0].financeSnapshots.length, 129); // days 2..130 (day 1 kept for v9 series[0] parity)
  assert.equal(activeState.pendingPayouts.length, 2);
  assert.ok(activeState.pendingPayouts.some(p => p.id === 'p-unsettled-old' && p.settled === false));
  assert.ok(activeState.pendingPayouts.some(p => p.id === 'p-settled-recent' && p.settled === true));
  assert.equal(activeState.financeSnapshots.length, 90); // day 1 + days 131..219
  assert.equal(activeState.archiveSummary.settledPayoutsCount, 80);
  assert.equal(activeState.archiveSummary.settledPayoutsAmountCents, 80 * 50_000 * 100);

  const afterBytes = encodeSave(activeState).length;
  assert.ok(afterBytes < beforeBytes, `Expected compacted size (${afterBytes}) < before (${beforeBytes})`);

  const afterReport = financeReport(activeState, { net: 500_000 });
  assert.deepEqual(afterReport.totals, beforeReport.totals);

  // .mec export/import roundtrip
  const exported = encodeSave(activeState, { force: true });
  const imported = decodeSave(exported);
  const map = new Map([['motor-empire.v9', JSON.stringify(imported)]]);
  const loaded = loadGame({ getItem: k => map.get(k) ?? null });
  assert.equal(loaded.pendingPayouts.length, 2);
  assert.equal(loaded.archiveSummary.settledPayoutsCount, 80);
});

test('Stage 1.7.2: failed archive write preserves source records without mutation', () => {
  const s = newGame();
  s.day = 200;
  s.sales = Array.from({ length: 260 }, (_, i) => ({
    id: `s-${i}`, day: i < 200 ? 10 : 190, name: 'Yamaha R25', price: 100_000, spent: 80_000, branchId: 1,
  }));
  s.financeSnapshots = Array.from({ length: 199 }, (_, i) => ({ day: i + 1, cash: 75_000, netWorth: 75_000 }));
  s.pendingPayouts = [{ id: 'p1', dueDay: 15, settled: true, amount: 40_000, branchId: 1 }];
  const snapshotBefore = JSON.stringify(s);
  const failingOverflow = {
    raw: 'existing-raw',
    writeChunk: () => { throw new Error('Disk dolu'); },
    write: () => { throw new Error('Should not write'); },
  };
  assert.throws(() => persistGame(null, failingOverflow, s, { forceCompact: true }), /Disk dolu/);
  assert.equal(JSON.stringify(s), snapshotBefore);
});

test('Stage 1.7.2: cloneStateForMutation isolates trade.followUps on failed actions', () => {
  const s = makeSaleFixture({ cash: 50_000, price: 200_000 });
  s.trade.followUps = [{ customerId: 'c1', bikeId: 'b1', branchId: 1, returnDay: 2 }];
  assert.throws(() => perform(s, 'sell', 'b1', { meetingId: 'buyer-172', useCredit: false }, 1));
  assert.equal(s.trade.followUps.length, 1);
  assert.equal(s.trade.followUps[0].returnDay, 2);
});

test('Stage 1.7.2: validSave accepts legacy saves without new fields and rejects corrupted financial fields', () => {
  const legacy = reload(newGame());
  delete legacy.depositLiabilities;
  delete legacy.pendingPayouts;
  delete legacy.trade.customers;
  const legacyLoaded = reload(legacy);
  assert.equal(legacyLoaded.cash, 75_000);

  const badDeposit = { ...newGame(), depositLiabilities: -500 };
  const map1 = new Map([['motor-empire.v9', JSON.stringify(badDeposit)]]);
  assert.throws(() => loadGame({ getItem: k => map1.get(k) ?? null }), /geçersiz/i);

  const badPayout = { ...newGame(), pendingPayouts: [{ id: 'p1', settled: 'yes', amount: -10, dueDay: 1, branchId: 1 }] };
  const map2 = new Map([['motor-empire.v9', JSON.stringify(badPayout)]]);
  assert.throws(() => loadGame({ getItem: k => map2.get(k) ?? null }), /geçersiz/i);

  const badCustomer = newGame();
  badCustomer.trade.customers = { c1: { id: 'c1', purchases: -1, visits: 1 } };
  const map3 = new Map([['motor-empire.v9', JSON.stringify(badCustomer)]]);
  assert.throws(() => loadGame({ getItem: k => map3.get(k) ?? null }), /geçersiz/i);
});

test('Stage 1.7.2: creditDecisions is deterministic for same conditions and re-evaluates on term or downPayment band change', () => {
  const s = makeSaleFixture({ cash: 250_000, price: 300_000, creditRequest: true });
  const bike = s.branches[0].garage[0];
  const m = bike.meetings[0];

  const d1 = evaluateCreditApplication({ meeting: m, bike, bankId: 'hizli', downPayment: 60_000, termMonths: 12, economy: s.economy, day: 1 });
  const d1Again = evaluateCreditApplication({
    meeting: { ...m, creditDecisions: { hizli: { approved: d1.approved, sealKey: d1.sealKey } } },
    bike, bankId: 'hizli', downPayment: 60_000, termMonths: 12, economy: s.economy, day: 1,
  });
  assert.equal(d1Again.sealKey, d1.sealKey);
  assert.equal(d1Again.approved, d1.approved);

  // Changing termMonths or downPayment band (>= 5% of price) changes sealKey
  const d2 = evaluateCreditApplication({
    meeting: { ...m, creditDecisions: { hizli: { approved: d1.approved, sealKey: d1.sealKey } } },
    bike, bankId: 'hizli', downPayment: 180_000, termMonths: 36, economy: s.economy, day: 1,
  });
  assert.notEqual(d2.sealKey, d1.sealKey);

  // Reloading preserves deterministic decision for d2
  const sApplied = perform(s, 'apply-credit', 'b1', { meetingId: m.id, bankId: 'hizli', downPayment: 180_000, termMonths: 36 }, 1).state;
  const reloaded = reload(sApplied);
  const d2Reloaded = evaluateCreditApplication({
    meeting: reloaded.branches[0].garage[0].meetings[0],
    bike: reloaded.branches[0].garage[0],
    bankId: 'hizli', downPayment: 180_000, termMonths: 36, economy: reloaded.economy, day: reloaded.day,
  });
  assert.equal(d2Reloaded.approved, sApplied.branches[0].garage[0].meetings[0].creditApplication.approved);
});

test('Stage 1.7.2: 100-day economy simulation maintains boundedness and valid save integrity', () => {
  let state = newGame();
  state.cash = 350_000;
  for (let d = 1; d <= 100; d++) {
    for (const b of [...state.branches[0].garage]) {
      if (b.stage === 'unchecked' && state.cash >= 1000) {
        try { state = perform(state, 'inspect', b.id, undefined, 1).state; } catch {}
      }
      const cur = state.branches[0].garage.find(x => x.id === b.id);
      if (cur?.stage === 'inspected' && state.cash >= 35_000) {
        try { state = perform(state, 'repair', cur.id, 'private', 1).state; } catch {}
      }
      const cur2 = state.branches[0].garage.find(x => x.id === b.id);
      if (cur2?.stage === 'ready') {
        try { state = perform(state, 'list-strategy', cur2.id, { strategy: 'repaired', price: Math.max(cur2.spent + 6000, roadValue(cur2)) }, 1).state; } catch {}
      }
      const cur3 = state.branches[0].garage.find(x => x.id === b.id);
      if (cur3?.stage === 'listed' && cur3.meetings.length) {
        const best = cur3.meetings.filter(m => m.status === 'open' || m.status === 'agreed').sort((a, b) => b.price - a.price)[0];
        if (best && best.price >= cur3.spent + 4000) {
          try { state = perform(state, 'sell', cur3.id, { meetingId: best.id }, 1).state; } catch {}
        }
      }
    }
    if (state.branches[0].garage.length < 2) {
      const affordable = state.listings.find(l => l.price < state.cash * 0.6 && !l.seller);
      if (affordable) {
        try { state = perform(state, 'buy', affordable.id, undefined, 1).state; } catch {}
      }
    }
    state = perform(state, 'advance', undefined, undefined, 1).state;
  }
  assert.equal(state.day, 101);
  assert.ok(Number.isFinite(state.cash) && state.cash >= 0);
  const reloaded = reload(state);
  assert.equal(reloaded.day, 101);
});
