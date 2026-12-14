import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY_MS } from './clock.mjs?v=0.26-561';
import { assets, newGame, perform, synchronize, STORAGE_KEY, LEGACY_STORAGE_KEY } from './game.mjs?v=0.26-561';
import { financeReport, reputationFinance } from './finance.mjs?v=0.26-561';
import { encodeSave, decodeArchiveChunk, encodeArchiveChunk } from './save-codec.mjs?v=0.26-561';
import { compactState, totalSalesRecords } from './save-archive.mjs?v=0.26-561';
import { createTimeStore } from './time-store.mjs?v=0.26-561';
import { tradeSummary } from './trade.mjs?v=0.26-561';
import { gallerySummary } from './gallery-view.mjs?v=0.26-561';

function deepFreeze(obj) {
  if (!obj || typeof obj !== 'object' || Object.isFrozen(obj)) return obj;
  Object.freeze(obj);
  for (const key of Object.keys(obj)) deepFreeze(obj[key]);
  return obj;
}

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, val) => { map.set(key, String(val)); },
    removeItem: key => { map.delete(key); },
    _map: map,
  };
}

function createMockIdbLock() {
  let active = null;
  let backup = null;
  let migrationBackup = null;
  const chunks = new Map();
  let failNext = null;

  const lock = async task => {
    const stagedChunks = new Map();
    let nextActive = active;
    let nextBackup = backup;
    let nextMig = migrationBackup;

    const result = task({
      raw: active,
      backupRaw: backup,
      readReceipts(ids,reader){
        const archived=ids.map(id=>decodeArchiveChunk(chunks.get(id)));
        for(const chunk of archived)reader?.read(chunk);
        return task({...this,archived,reconciled:reader?.finish()});
      },
      write: (raw, prevGood) => {
        if (failNext) {
          const err = failNext;
          failNext = null;
          throw err;
        }
        if (prevGood && prevGood !== raw) nextBackup = prevGood;
        nextActive = raw;
      },
      writeMigrationBackup: raw => { nextMig = raw; },
      writeChunk: rec => { stagedChunks.set(rec.id, rec); },
    });

    active = nextActive;
    backup = nextBackup;
    migrationBackup = nextMig;
    for (const [k, v] of stagedChunks) chunks.set(k, v);
    return result;
  };

  return {
    lock,
    get active() { return active; },
    set active(v) { active = v; },
    get backup() { return backup; },
    get migrationBackup() { return migrationBackup; },
    get chunks() { return chunks; },
    failNextWrite: err => { failNext = err; },
  };
}

test('deep-frozen state is never mutated by perform() or synchronize(), and failed actions roll back cleanly', () => {
  const wall = 1_800_000_000_000;
  let state = synchronize({ ...newGame(), cash: 2_000_000 }, wall).state;
  state = perform(state, 'open-office', null, { province: 17, tier: 1 }).state;
  for (const role of ['manager', 'inspector', 'master', 'sales']) {
    state = perform(state, 'hire-worker', null, role, 1).state;
  }
  state = perform(state, 'set-automation', null, {
    buy: true, inspect: true, repair: true, list: true, negotiate: true, sell: true,
    maxPrice: 180000, budget: 300000, reserve: 150000, minProfit: 0, brand: '', minCc: 0, maxCc: 3000
  }, 1).state;
  state = synchronize(state, wall + 5 * DAY_MS).state;

  const frozen = deepFreeze(JSON.parse(JSON.stringify(state)));
  const snapBefore = JSON.stringify(frozen);

  // Actions on frozen state
  const b1 = perform(frozen, 'borrow', null, 50_000);
  assert.equal(b1.state.cash, frozen.cash + 50_000);
  assert.equal(JSON.stringify(frozen), snapBefore);

  const r1 = perform(b1.state, 'repay', null, 25_000);
  assert.equal(r1.state.debt, 25_000);

  // Failed action must throw without mutating
  assert.throws(() => perform(frozen, 'repay', null, 999_999));
  assert.equal(JSON.stringify(frozen), snapBefore);

  // Synchronize on frozen state
  const synced = synchronize(frozen, wall + 12 * DAY_MS);
  assert.ok(synced.state.day > frozen.day);
  assert.equal(JSON.stringify(frozen), snapBefore);
});

test('v10 archiving preserves 250 recent sales, keeps late-closing items active, prevents duplicates, and matches v9 economy 100%', () => {
  const wall = 1_800_000_000_000;
  let state = synchronize({ ...newGame(), cash: 8_000_000 }, wall).state;
  state = perform(state, 'open-office', null, { province: 6, tier: 2 }).state;
  for (const b of state.branches) {
    for (const role of ['manager', 'inspector', 'master', 'sales']) state = perform(state, 'hire-worker', null, role, b.id).state;
    state = perform(state, 'set-automation', null, {
      buy: true, inspect: true, repair: true, list: true, negotiate: true, sell: true,
      maxPrice: 250000, budget: 400000, reserve: 150000, minProfit: 0, brand: '', minCc: 0, maxCc: 3000
    }, b.id).state;
  }
  // Create a marketing campaign & borrow/repay to test all categories
  state = perform(state, 'borrow', null, 100_000).state;
  state = perform(state, 'marketing-create', null, {
    name: 'Test Kampanya', kind: 'ad', channel: 'instagram', budget: 1500, days: 10,
    branchId: 1, city: 34, category: '', minPrice: 0, maxPrice: 1_000_000
  }).state;

  // Advance 220 days
  let elapsed = 0;
  while (elapsed < 220) {
    const step = Math.min(30, 220 - elapsed);
    elapsed += step;
    state = synchronize(state, wall + elapsed * DAY_MS).state;
  }

  // Inject a synthetic open complaint on an older sale & pending inspection ledger to test late-closing lock
  const targetSaleIdx = state.sales.length - 1;
  state.sales[targetSaleIdx] = {
    ...state.sales[targetSaleIdx],
    openComplaint: { day: state.sales[targetSaleIdx].day + 2, refund: false, requiresDecision: true, item: state.branches[0].garage[0] ?? state.listings[0] },
  };
  const lockedSaleId = state.sales[targetSaleIdx].id;

  const v9Worth = assets(state);
  const v9AllReport = financeReport(state, v9Worth, 0);
  const v9ThirtyReport = financeReport(state, v9Worth, 30);
  const v9Rep = reputationFinance(state);
  const v9Trade = tradeSummary(state.trade, state.archiveSummary);
  const v9Gallery = gallerySummary(state);
  const v9TotalSales = totalSalesRecords(state);

  // Compact to v10
  const { activeState, chunks, changed } = compactState(state);
  assert.equal(changed, true);
  assert.equal(chunks.length, 1);
  assert.ok(activeState.sales.length >= 250);
  assert.ok(activeState.sales.some(s => s.id === lockedSaleId), 'Open complaint sale must stay active');
  assert.equal(totalSalesRecords(activeState), v9TotalSales);

  // Second compact immediately must be a no-op (no duplicate archiving)
  const second = compactState(activeState);
  assert.equal(second.changed, false);
  assert.equal(second.chunks.length, 0);

  // Verify 100% economy parity
  const v10Worth = assets(activeState);
  const v10AllReport = financeReport(activeState, v10Worth, 0);
  const v10ThirtyReport = financeReport(activeState, v10Worth, 30);
  const v10Rep = reputationFinance(activeState);
  const v10Trade = tradeSummary(activeState.trade, activeState.archiveSummary);
  const v10Gallery = gallerySummary(activeState);

  assert.deepEqual(v10AllReport.totals, v9AllReport.totals);
  assert.deepEqual(v10ThirtyReport.periodTotals, v9ThirtyReport.periodTotals);
  assert.deepEqual(v10Rep, v9Rep);
  assert.deepEqual(v10Trade, v9Trade);
  assert.deepEqual(v10Gallery, v9Gallery);
  assert.equal(v10AllReport.series.length, v9AllReport.series.length);
  assert.deepEqual(v10AllReport.series.at(-1), v9AllReport.series.at(-1));
  assert.deepEqual(v10AllReport.series[0], v9AllReport.series[0]);

  // Verify chunk integrity encoding & decoding
  const encodedChunk = encodeArchiveChunk(chunks[0]);
  const decodedChunk = decodeArchiveChunk(encodedChunk);
  assert.equal(decodedChunk.sales.length, chunks[0].sales.length);
  assert.throws(() => decodeArchiveChunk({ ...encodedChunk, payload: encodedChunk.payload + 'x' }));
});

test('time-store handles v9->v10 migration safely, recovers from corrupted active-save via last-good, and preserves save on write failure', async () => {
  const wall = 1_800_000_000_000;
  let state = synchronize({ ...newGame(), cash: 4_000_000 }, wall).state;
  for (const role of ['manager', 'inspector', 'master', 'sales']) state = perform(state, 'hire-worker', null, role, 1).state;
  state = perform(state, 'set-automation', null, {
    buy: true, inspect: true, repair: true, list: true, negotiate: true, sell: true,
    maxPrice: 180000, budget: 300000, reserve: 150000, minProfit: 0, brand: '', minCc: 0, maxCc: 3000
  }, 1).state;
  for (let d = 0; d < 140; d += 20) state = synchronize(state, wall + (d + 20) * DAY_MS).state;

  const v9Raw = encodeSave(state);
  const storage = createMemoryStorage({ [STORAGE_KEY]: v9Raw });
  const idb = createMockIdbLock();
  let nowMs = wall + 140 * DAY_MS;
  const store = createTimeStore(storage, idb.lock, () => nowMs);

  // First run migrates v9 -> v10 in IDB while preserving localStorage v9Raw intact!
  const first = await store();
  assert.equal(first.state.version, 10);
  assert.equal(storage.getItem(STORAGE_KEY), v9Raw);
  assert.equal(idb.migrationBackup, v9Raw);
  assert.ok(idb.chunks.size >= 1);

  // Advance 1 day to create a last-good backup
  nowMs += DAY_MS;
  const day2 = await store();
  assert.ok(idb.backup !== null);

  // Simulate write failure (e.g. Safari closed / QuotaExceededError) -> previous active-save must remain intact
  const prevActive = idb.active;
  idb.failNextWrite(new DOMException('Abort', 'AbortError'));
  nowMs += DAY_MS;
  await assert.rejects(() => store());
  assert.equal(idb.active, prevActive);

  // Simulate corrupted active-save -> must recover cleanly from last-good
  idb.active = '{"version":10,"corrupted":true';
  const store2 = createTimeStore(storage, idb.lock, () => nowMs);
  const recovered = await store2('refresh');
  assert.equal(recovered.recoveredFromBackup, true);
  assert.equal(recovered.state.version, 10);
  assert.ok(recovered.state.archiveSummary.chunkIds.every(id => idb.chunks.has(id)));
});

test('60-day offline cap and clock rollback protection hold on v10 compacted saves', async () => {
  const wall = 1_800_000_000_000;
  let state = synchronize({ ...newGame(), cash: 2_000_000 }, wall).state;
  for (let d = 0; d < 130; d += 30) state = synchronize(state, wall + (d + 30) * DAY_MS).state;
  const { activeState } = compactState(state);
  const v10State = { ...activeState, version: 10 };

  // Rollback clock (earlier timestamp) -> 0 days elapsed
  const rolledBack = synchronize(v10State, wall + 50 * DAY_MS);
  assert.equal(rolledBack.state.day, v10State.day);

  // 120 real days elapsed -> capped at 60 game days
  const offline = synchronize(v10State, v10State.clock.wall + 120 * DAY_MS);
  assert.equal(offline.summary.capped, true);
  assert.equal(offline.summary.days, 60);
});
