import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WORKSHOP_LIFTS, workshopLevel, workshopLiftCount, makeEmployee,
  reconcileWorkshopAssignments, repairTeamRate, workerRate,
} from './business.mjs?v=0.26-562';
import { newGame, perform, synchronize, loadGame, saveGame, STORAGE_KEY } from './game.mjs?v=0.26-562';
import { encodeSave, decodeSave } from './save-codec.mjs?v=0.26-562';
import { DAY_MS, HOUR_MS } from './clock.mjs?v=0.26-562';
import { workerAssignment } from './automation.mjs?v=0.26-562';

function makeMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: k => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k),
  };
}

function makeBrokenBike(id, slot, faults = ['yag']) {
  return {
    id,
    name: 'Yamaha MT-07',
    year: 2022,
    color: '#2b4c7e',
    km: 12000,
    price: 180000,
    value: 210000,
    spent: 180000,
    condition: 75,
    slot,
    stage: 'inspected',
    faults: [...faults],
    damageHistory: [],
    costs: { purchase: 180000 },
  };
}

test('workshopLevel is independent of branch tier and provides 1/2/3/5/8 lifts', () => {
  assert.deepEqual(WORKSHOP_LIFTS, [1, 2, 3, 5, 8]);
  assert.equal(workshopLevel({ tier: 4, level: 4 }), 1);
  assert.equal(workshopLiftCount({ tier: 4, level: 4 }), 1);
  for (let lvl = 1; lvl <= 5; lvl++) {
    assert.equal(workshopLevel({ workshopLevel: lvl }), lvl);
    assert.equal(workshopLiftCount({ workshopLevel: lvl }), WORKSHOP_LIFTS[lvl - 1]);
  }
});

test('8 lifts with 1 master advances only 1 repair, keeps others waiting, and preserves stability', () => {
  let state = synchronize(newGame(), 1_700_000_000_000).state;
  state.cash = 5_000_000;
  const b = state.branches[0];
  b.level = 4; // 20 garage slots
  b.workshopLevel = 5; // 8 lifts
  b.workers = [
    makeEmployee('P1', 'master'),
    makeEmployee('P2', 'technician'),
    makeEmployee('P3', 'apprentice'),
    makeEmployee('P4', 'manager'),
    makeEmployee('P5', 'sales'),
  ];
  // 9 broken bikes in garage
  for (let i = 0; i < 9; i++) {
    b.garage.push(makeBrokenBike(`bk-${i}`, i, ['yag', 'zincir']));
  }
  const storage = makeMemoryStorage();
  saveGame(storage, state);

  const cashBefore = state.cash;
  for (let i = 0; i < 9; i++) {
    state = perform(state, 'internal-repair', `bk-${i}`, undefined, 1).state;
  }
  const branch = state.branches[0];
  // Parça bedeli yalnızca girişte bir kez çekilir
  const totalCost = branch.garage.reduce((s, x) => s + (x.internalJob?.cost ?? 0), 0);
  assert.equal(state.cash, cashBefore - totalCost);

  // 8 lift atanır, 9. iş kuyrukta bekler
  const withLift = branch.garage.filter(x => x.internalJob?.liftNo);
  const queued = branch.garage.filter(x => !x.internalJob?.liftNo);
  assert.equal(withLift.length, 8);
  assert.equal(queued.length, 1);

  // Tek usta olduğu için yalnızca 1 işte leadWorkerId vardır; diğer 7 lift bekler
  const activeLeads = branch.garage.filter(x => x.internalJob?.leadWorkerId);
  assert.equal(activeLeads.length, 1);
  assert.equal(activeLeads[0].id, 'bk-0');
  assert.equal(activeLeads[0].internalJob.liftNo, 1);

  // Tüm yardımcılar sadece aktif lifte veya tekil olarak atanır; aynı işçi iki liftte olmaz
  const seenWorkers = new Set();
  for (const bike of branch.garage) {
    if (bike.internalJob?.leadWorkerId) {
      assert.equal(seenWorkers.has(bike.internalJob.leadWorkerId), false);
      seenWorkers.add(bike.internalJob.leadWorkerId);
    }
    for (const hid of bike.internalJob?.helperIds ?? []) {
      assert.equal(seenWorkers.has(hid), false);
      seenWorkers.add(hid);
    }
  }
  // Manager ve sales asla atanmaz
  assert.equal(seenWorkers.has('P4'), false);
  assert.equal(seenWorkers.has('P5'), false);

  // 1 saat ilerlet: yalnızca bk-0 ilerler, bk-1..bk-8 ilerlemez!
  const remBefore = branch.garage.map(x => x.internalJob.remaining);
  const syncRes = synchronize(state, state.clock.wall + HOUR_MS);
  const afterBranch = syncRes.state.branches[0];
  assert.ok(afterBranch.garage[0].stage === 'ready' || afterBranch.garage[0].internalJob.remaining < remBefore[0]);
  for (let i = 1; i < 8; i++) {
    assert.equal(afterBranch.garage[i].internalJob.remaining, remBefore[i]);
  }
});

test('worker training/transfer excludes worker from capacity, preserves remaining work and cost, and resumes when replaced', () => {
  let state = synchronize(newGame(), 1_700_000_000_000).state;
  state.cash = 2_000_000;
  state.branches[0].workshopLevel = 2;
  state.branches[0].workers = [makeEmployee('P1', 'master')];
  state.branches[0].garage.push(makeBrokenBike('b1', 0, ['motor']));
  const storage = makeMemoryStorage();
  saveGame(storage, state);

  state = perform(state, 'internal-repair', 'b1', undefined, 1).state;
  const paidCost = state.branches[0].garage[0].internalJob.cost;
  state = synchronize(state, state.clock.wall + 2 * HOUR_MS).state;
  const remMid = state.branches[0].garage[0].internalJob.remaining;
  assert.ok(remMid > 0);
  saveGame(storage, state);

  // Ustayı eğitime gönder: iş durur, kalan süre ve ödenen bedel korunur
  state = perform(state, 'train-worker', 'P1', undefined, 1).state;
  assert.equal(state.branches[0].garage[0].internalJob.leadWorkerId, undefined);
  assert.equal(state.branches[0].garage[0].internalJob.remaining, remMid);
  assert.equal(state.branches[0].garage[0].internalJob.cost, paidCost);

  // Eğitim bitene kadar (12 saat) iş ilerlemez
  const stalled = synchronize(state, state.clock.wall + 12 * HOUR_MS).state;
  assert.equal(stalled.branches[0].garage[0].internalJob.remaining, remMid);

  // Yeni usta işe al: mevcut liftNo korunur, iş kaldığı yerden devam eder ve bedel ikinci kez çekilmez
  const cashBeforeHire = stalled.cash;
  const hired = perform(stalled, 'hire-worker', undefined, 'master', 1).state;
  assert.equal(hired.branches[0].garage[0].internalJob.liftNo, 1);
  assert.equal(hired.branches[0].garage[0].internalJob.cost, paidCost);
  assert.equal(hired.cash, cashBeforeHire); // parça bedeli tekrar çekilmedi
});

test('simultaneous completion is deterministic and single-shot; separate inspection queue is non-blocking', () => {
  let state = synchronize(newGame(), 1_700_000_000_000).state;
  state.cash = 2_000_000;
  const b = state.branches[0];
  b.level = 2; // 5 slots
  b.workshopLevel = 2; // 2 lifts
  const m1 = makeEmployee('P1', 'master');
  const m2 = makeEmployee('P2', 'master');
  const ins = makeEmployee('P3', 'inspector');
  // Eşit hızlar
  m1.speed = m2.speed = 60; m1.skill = m2.skill = 60; m1.motivation = m2.motivation = 80; m1.experience = m2.experience = 5;
  b.workers = [m1, m2, ins];
  b.garage.push(
    makeBrokenBike('b1', 0, ['yag']),
    makeBrokenBike('b2', 1, ['yag']),
    { ...makeBrokenBike('b3', 2, ['fren']), stage: 'unchecked' },
  );
  const storage = makeMemoryStorage();
  saveGame(storage, state);

  state = perform(state, 'internal-repair', 'b1', undefined, 1).state;
  state = perform(state, 'internal-repair', 'b2', undefined, 1).state;
  state = perform(state, 'internal-inspect', 'b3', undefined, 1).state;

  assert.equal(workerAssignment(state.branches[0], m1), 'Yamaha MT-07 · Lift #1 (Sorumlu)');
  assert.equal(workerAssignment(state.branches[0], m2), 'Yamaha MT-07 · Lift #2 (Sorumlu)');
  assert.equal(workerAssignment(state.branches[0], ins), 'Yamaha MT-07 · Ekspertiz');

  // 10 saat ilerlet: hem 2 tamir aynı anda tamamlanır hem de ekspertiz lifti beklemeden biter
  const res = synchronize(state, state.clock.wall + 10 * HOUR_MS);
  assert.equal(res.summary.completed, 2);
  assert.equal(res.summary.inspected, 1);
  assert.equal(res.state.branches[0].garage[0].stage, 'ready');
  assert.equal(res.state.branches[0].garage[1].stage, 'ready');
  assert.equal(res.state.branches[0].garage[2].stage, 'inspected');
});

test('offline synchronize matches incremental live stepping with identical initial conditions', () => {
  let base = synchronize(newGame(), 1_700_000_000_000).state;
  base.cash = 3_000_000;
  const b = base.branches[0];
  b.level = 3; // 10 slots
  b.workshopLevel = 3; // 3 lifts
  b.workers = [
    makeEmployee('P1', 'master'),
    makeEmployee('P2', 'master'),
    makeEmployee('P3', 'technician'),
    makeEmployee('P4', 'inspector'),
  ];
  b.garage.push(
    makeBrokenBike('b1', 0, ['yag']),
    makeBrokenBike('b2', 1, ['zincir']),
    makeBrokenBike('b3', 2, ['lastik']),
    makeBrokenBike('b4', 3, ['fren']),
  );
  const storage = makeMemoryStorage();
  saveGame(storage, base);
  for (const id of ['b1', 'b2', 'b3', 'b4']) {
    base = perform(base, 'internal-repair', id, undefined, 1).state;
  }

  // 1. Tek adımda 12 saat çevrimdışı
  const offline = synchronize(base, base.clock.wall + 12 * HOUR_MS);

  // 2. 15 dakikalık adımlarla canlı ilerleme
  let liveState = base;
  const stepMs = HOUR_MS / 4;
  let totalCompleted = 0;
  for (let i = 0; i < 48; i++) {
    const r = synchronize(liveState, liveState.clock.wall + stepMs);
    liveState = r.state;
    if (r.summary) totalCompleted += r.summary.completed;
  }

  assert.equal(offline.summary.completed, totalCompleted);
  assert.equal(offline.state.cash, liveState.cash);
  assert.deepEqual(
    offline.state.branches[0].garage.map(x => [x.id, x.stage, x.internalJob?.remaining ?? 0]),
    liveState.branches[0].garage.map(x => [x.id, x.stage, x.internalJob?.remaining ?? 0]),
  );
});

test('legacy save migration and .mec export/import preserve active internal jobs and finance', () => {
  let state = synchronize(newGame(), 1_700_000_000_000).state;
  state.cash = 1_500_000;
  const b = state.branches[0];
  delete b.workshopLevel; // eski kayıt simülasyonu
  b.workers = [makeEmployee('P1', 'master')];
  b.garage.push({
    ...makeBrokenBike('old-1', 0, ['motor']),
    stage: 'internalRepair',
    internalJob: { remaining: 500000, order: 1, cost: 15400 }, // liftNo ve leadWorkerId yok
  });
  const encodedMec = encodeSave(state, { force: true });
  const storage = makeMemoryStorage({ [STORAGE_KEY]: encodedMec });
  const loaded = loadGame(storage);

  assert.equal(loaded.branches[0].workshopLevel, 1);
  assert.equal(loaded.branches[0].garage[0].internalJob.liftNo, 1);
  assert.equal(loaded.branches[0].garage[0].internalJob.leadWorkerId, 'P1');
  assert.equal(loaded.branches[0].garage[0].internalJob.remaining, 500000);
  assert.equal(loaded.branches[0].garage[0].internalJob.cost, 15400);
  assert.equal(loaded.cash, 1_500_000);

  // .mec decode/encode round-trip
  const decoded = decodeSave(encodeSave(loaded));
  assert.equal(decoded.branches[0].garage[0].internalJob.liftNo, 1);
});


test('multi-branch workshops operate independently with separate workshopLevel and staff', () => {
  let state = synchronize(newGame(), 1_700_000_000_000).state;
  state.cash = 5_000_000;
  state = perform(state, 'open-office', undefined, { province: 6, tier: 1 }).state;
  assert.equal(state.branches.length, 2);
  state.branches[0].workshopLevel = 1; // 1 lift
  state.branches[1].workshopLevel = 2; // 2 lifts
  state.branches[0].workers = [makeEmployee('P1', 'master')];
  state.branches[1].workers = [makeEmployee('P2', 'master'), makeEmployee('P3', 'master')];
  state.branches[0].garage.push(makeBrokenBike('b1-1', 0, ['yag']));
  state.branches[1].garage.push(makeBrokenBike('b2-1', 0, ['yag']), makeBrokenBike('b2-2', 1, ['zincir']));

  state = perform(state, 'internal-repair', 'b1-1', undefined, 1).state;
  state = perform(state, 'internal-repair', 'b2-1', undefined, 2).state;
  state = perform(state, 'internal-repair', 'b2-2', undefined, 2).state;

  assert.equal(state.branches[0].garage[0].internalJob.liftNo, 1);
  assert.equal(state.branches[0].garage[0].internalJob.leadWorkerId, 'P1');
  assert.equal(state.branches[1].garage[0].internalJob.liftNo, 1);
  assert.equal(state.branches[1].garage[0].internalJob.leadWorkerId, 'P2');
  assert.equal(state.branches[1].garage[1].internalJob.liftNo, 2);
  assert.equal(state.branches[1].garage[1].internalJob.leadWorkerId, 'P3');

  const res = synchronize(state, state.clock.wall + 8 * HOUR_MS);
  assert.equal(res.summary.completed, 3);
});

test('100 and 1000 day economy simulations stay finite, valid and bounded in save size', () => {
  for (const days of [100, 1000]) {
    let state = synchronize(newGame(), 1_700_000_000_000).state;
    state.cash = 10_000_000;
    state.branches[0].workshopLevel = 3;
    state.branches[0].workers = [makeEmployee('P1', 'master'), makeEmployee('P2', 'inspector')];
    const t0 = performance.now();
    // OFFLINE_LIMIT (60 gün) adımlarıyla ilerlet
    let leftDays = days;
    while (leftDays > 0) {
      const stepDays = Math.min(60, leftDays);
      state = synchronize(state, state.clock.wall + stepDays * DAY_MS).state;
      leftDays -= stepDays;
    }
    const ms = Number((performance.now() - t0).toFixed(1));
    const saveBytes = encodeSave(state).length;
    assert.ok(Number.isFinite(state.cash), `${days}d cash finite`);
    assert.ok(state.day >= days, `${days}d day advanced`);
    assert.ok(saveBytes > 0 && saveBytes < 5_000_000, `${days}d save size reasonable: ${saveBytes}`);
    console.log(`Simulation ${days}d: ${ms}ms, cash=${state.cash}, saveBytes=${saveBytes}`);
  }
});
