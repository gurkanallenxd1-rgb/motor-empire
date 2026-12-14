import test from 'node:test';
import assert from 'node:assert/strict';
import { CUSTOMER_ARCHETYPES, chance, characterFor } from './characters.mjs?v=0.26-562';
import { arrive, createBuyer, findRivalBenchmark, finishTrade, isActive } from './trade.mjs?v=0.26-562';
import { newGame, perform } from './game.mjs?v=0.26-562';
import { createCompetition } from './rivals.mjs?v=0.26-562';
import { createEconomy } from './economy.mjs?v=0.26-562';

const act = (state, type, id, amount, branchId = 1) => perform(state, type, id, amount, branchId).state;

function listedState() {
  let state = newGame();
  state.cash = 500000;
  state.competition = createCompetition(1, createEconomy(1));
  state.branches[0].garage = [{
    id: 'test-bike-1', name: 'Honda PCX 125', year: 2023, km: 12000, condition: 92,
    price: 95000, value: 110000, spent: 90000, faults: [], stage: 'ready', slot: 0,
  }];
  state = act(state, 'list-strategy', 'test-bike-1', { strategy: 'repaired', price: 115000 });
  return state;
}

test('Stage 1.1: 10 customer archetypes vary individually and shift with season, economy, and province', () => {
  assert.equal(CUSTOMER_ARCHETYPES.length, 10);
  const winterCrisis = Array.from({ length: 200 }, (_, i) =>
    characterFor(`w-${i}`, { province: 2, season: 'Kış', regime: 'Kriz', category: 'scooter', cc: 125 }).archetypeId);
  const summerBoom = Array.from({ length: 200 }, (_, i) =>
    characterFor(`s-${i}`, { province: 34, season: 'Yaz', regime: 'Büyüme', category: 'sport', cc: 1000 }).archetypeId);

  const count = (arr, id) => arr.filter(x => x === id).length;
  assert.ok(count(winterCrisis, 'courier') > count(summerBoom, 'courier'));
  assert.ok(count(summerBoom, 'performance') > count(winterCrisis, 'performance'));

  const students = Array.from({ length: 40 }, (_, i) => characterFor(`st-${i}`))
    .filter(p => p.archetypeId === 'student');
  if (students.length >= 2) {
    assert.ok(new Set(students.map(s => s.budget)).size > 1);
  }
});

test('Stage 1.1: player counter-offer (offer-sale) validates bounds, negotiates, and blocks duplicate sales', () => {
  let state = listedState();
  while (!state.branches[0].garage[0].meetings.length && state.day < 30) {
    state = act(state, 'advance');
  }
  const bike = state.branches[0].garage[0];
  const meeting = bike.meetings[0];
  assert.ok(meeting && isActive(meeting));

  assert.throws(() => act(state, 'offer-sale', bike.id, { meetingId: meeting.id, price: -500 }), /pozitif/);
  assert.throws(() => act(state, 'offer-sale', bike.id, { meetingId: meeting.id, price: 0 }), /pozitif/);
  assert.throws(() => act(state, 'offer-sale', bike.id, { meetingId: meeting.id, price: Number.NaN }), /pozitif/);
  assert.throws(() => act(state, 'offer-sale', bike.id, { meetingId: meeting.id, price: bike.ask * 3 }), /sınırını/);

  const counter = meeting.price + 1000;
  state = act(state, 'offer-sale', bike.id, { meetingId: meeting.id, price: counter });
  const updated = state.branches[0].garage[0].meetings.find(m => m.id === meeting.id);
  assert.ok(updated.round === 1);
  assert.ok(updated.negotiationLog.some(e => e.actor === 'player' && e.price === counter));

  const cashBefore = state.cash;
  if (updated.status === 'left') return;
  state = act(state, 'sell', bike.id, updated.id);
  assert.equal(state.cash, cashBefore + updated.price);
  assert.throws(() => act(state, 'sell', bike.id, updated.id), /geçerli değil/);
  assert.throws(() => act(state, 'offer-sale', bike.id, { meetingId: updated.id, price: counter }), /geçerli değil/);
});

test('Stage 1.1: rival benchmark uses only real rival stock and influences buyer objections', () => {
  const world = createCompetition(1, createEconomy(1));
  const bike = { id: 'b1', name: 'Honda PCX 125', year: 2023, km: 5000, condition: 95, ask: 200000 };
  const bench = findRivalBenchmark(world, bike, 34);
  if (bench) {
    assert.ok(world.companies.some(c => c.name === bench.company && c.stock.some(s => s.state === 'ready' && s.ask === bench.price)));
  }
  assert.equal(findRivalBenchmark({ companies: [] }, bike, 34), null);
});

test('Stage 1.1.1: deterministic 15-25% follow-up rate, strict budget cap, nextVisit bypass, and no-loss on rejection', () => {
  let state = listedState();
  const bike = state.branches[0].garage[0];

  // 1. Verify deterministic follow-up rate across a large sample (N=2000) stays strictly in 15%-25%
  const sampleCount = 2000;
  let queued = 0;
  for (let i = 0; i < sampleCount; i += 1) {
    const simState = { day: 1, trade: { reputation: 50, history: [], followUps: [] } };
    const m = createBuyer(bike, 1, i, 50, 110000, undefined, simState.trade);
    finishTrade(simState, m, bike, 'left', undefined, 1);
    if (simState.trade.followUps.length) queued += 1;
  }
  const rate = queued / sampleCount;
  assert.ok(rate >= 0.15 && rate <= 0.25, `Expected 15%-25% follow-ups over ${sampleCount}, got ${(rate * 100).toFixed(2)}%`);

  // 2. Find a deterministic index that triggers follow-up
  let chosenIndex = 0;
  for (let i = 0; i < 100; i += 1) {
    if (chance(`buyer:${bike.id}:${state.day}:${i}`, 'followup-roll') < 0.15) {
      chosenIndex = i;
      break;
    }
  }
  const buyer = createBuyer(bike, state.day, chosenIndex, state.trade.reputation, 110000, undefined, state.trade);
  const tightLimit = buyer.price + 500; // Smaller than 4.5% bump to test strict limit cap
  buyer.limit = tightLimit;
  buyer.budgetCap = tightLimit;
  buyer.patience = 1;
  buyer.dialogue.answers.push({ topic: 'price', choice: 'disclose' });
  bike.meetings.push(buyer);

  state = act(state, 'offer-sale', bike.id, { meetingId: buyer.id, price: bike.ask * 2 });
  assert.equal(state.trade.followUps.length, 1);
  const follow = state.trade.followUps[0];
  const returnDay = follow.returnDay;
  assert.ok(returnDay >= state.day + 2 && returnDay <= state.day + 5);

  // 3. Transferring the bike clears followUps
  let transferBranch = act(state, 'open-branch', null, null);
  transferBranch = act(transferBranch, 'unlist', bike.id);
  transferBranch = act(transferBranch, 'transfer-bike', bike.id, 2, 1);
  assert.equal(transferBranch.trade.followUps.length, 0);

  // 4. If accept() rejects the returning buyer, it must remain in followUps (not lost)
  const testBike = state.branches[0].garage[0];
  testBike.nextVisit = returnDay + 20; // Even when nextVisit is far in the future, follow-up arrives on returnDay
  const rejectedCount = arrive(testBike, returnDay, state.trade.reputation, 110000, state.trade, () => false);
  assert.equal(rejectedCount, 0);
  assert.equal(state.trade.followUps.length, 1, 'Rejected returning buyer must stay in followUps queue');

  // 5. When admitted, returning buyer respects strict limit cap, profile, answers, and log
  const admittedCount = arrive(testBike, returnDay, state.trade.reputation, 110000, state.trade, () => true);
  assert.equal(admittedCount, 1);
  assert.equal(state.trade.followUps.length, 0);
  const ret = testBike.meetings.find(m => m.returningOffer);
  assert.ok(ret);
  assert.ok(ret.price <= tightLimit, `Returning price ${ret.price} must not exceed tightLimit ${tightLimit}`);
  assert.equal(ret.limit, tightLimit);
  assert.equal(ret.profile.id, buyer.profile.id);
  assert.deepEqual(ret.financingProfile,buyer.financingProfile);
  assert.equal(ret.patience, buyer.profile.patience);
  assert.ok(ret.dialogue.answers.some(a => a.topic === 'price'));
  assert.ok(ret.negotiationLog.length >= 2);
});

test('Stage 1.1.2: limitCap uses min(previousLimit, previousBudgetCap), capacity-full defers without loss, and 2000-sample bounds hold', () => {
  const baseState = listedState();
  const bike = baseState.branches[0].garage[0];

  // 1. Lower-bound (15%) and upper-bound (25%) deterministic rates over 2000 samples each
  const lowBike = { ...bike, condition: 82 };
  const highBike = { ...bike, condition: 95 };
  let lowQueued = 0;
  let highQueued = 0;
  for (let i = 0; i < 2000; i += 1) {
    const sLow = { day: 1, trade: { reputation: 50, history: [], followUps: [] } };
    const mLow = createBuyer(lowBike, 1, i, 50, 110000, undefined, sLow.trade);
    mLow.profile = { ...mLow.profile, patience: 2 };
    finishTrade(sLow, mLow, lowBike, 'left', undefined, 1);
    if (sLow.trade.followUps.length) lowQueued += 1;

    const sHigh = { day: 1, trade: { reputation: 50, history: [], followUps: [] } };
    const mHigh = createBuyer(highBike, 1, i, 50, 110000, undefined, sHigh.trade);
    mHigh.profile = { ...mHigh.profile, patience: 5 };
    finishTrade(sHigh, mHigh, highBike, 'left', undefined, 1);
    if (sHigh.trade.followUps.length) highQueued += 1;
  }
  const lowRate = lowQueued / 2000;
  const highRate = highQueued / 2000;
  assert.ok(lowRate >= 0.13 && lowRate <= 0.17, `Expected ~15% lower bound, got ${(lowRate * 100).toFixed(2)}%`);
  assert.ok(highRate >= 0.23 && highRate <= 0.27, `Expected ~25% upper bound, got ${(highRate * 100).toFixed(2)}%`);

  // 2. limitCap = min(previousLimit, previousBudgetCap) — Case A: previousBudgetCap < previousLimit
  const basePrice = 80000;
  const bikeA = { ...bike, id: 'cap-bike-a', nextVisit: 99, meetings: [] };
  const tradeA = {
    followUps: [{
      customerId: 'cust-a',
      bikeId: bikeA.id,
      branchId: 1,
      returnDay: 10,
      previousPrice: basePrice,
      previousLimit: basePrice + 5000,
      previousBudgetCap: basePrice + 400,
      maxRounds: 3,
    }],
  };
  assert.equal(arrive(bikeA, 10, 50, 110000, tradeA, () => true, undefined, { branchId: 1 }), 1);
  const retA = bikeA.meetings.find(m => m.returningOffer);
  assert.equal(retA.limit, basePrice + 400);
  assert.equal(retA.budgetCap, basePrice + 400);
  assert.ok(retA.price <= basePrice + 400);

  // Case B: previousLimit < previousBudgetCap
  const bikeB = { ...bike, id: 'cap-bike-b', nextVisit: 99, meetings: [] };
  const tradeB = {
    followUps: [{
      customerId: 'cust-b',
      bikeId: bikeB.id,
      branchId: 1,
      returnDay: 10,
      previousPrice: basePrice,
      previousLimit: basePrice + 300,
      previousBudgetCap: basePrice + 5000,
      maxRounds: 3,
    }],
  };
  assert.equal(arrive(bikeB, 10, 50, 110000, tradeB, () => true, undefined, { branchId: 1 }), 1);
  const retB = bikeB.meetings.find(m => m.returningOffer);
  assert.equal(retB.limit, basePrice + 300);
  assert.equal(retB.budgetCap, basePrice + 300);
  assert.ok(retB.price <= basePrice + 300);

  // 3. When 5 active meetings are full, due follow-up is explicitly deferred (not dropped) and admitted once a slot opens
  const fullBike = {
    ...bike,
    id: 'full-bike-1',
    nextVisit: 99,
    meetings: Array.from({ length: 5 }, (_, idx) => createBuyer(bike, 8, idx, 50, 110000)),
  };
  const deferTrade = {
    followUps: [{
      customerId: 'cust-defer',
      bikeId: fullBike.id,
      branchId: 1,
      returnDay: 10,
      previousPrice: 82000,
      previousLimit: 90000,
      previousBudgetCap: 88000,
      maxRounds: 3,
    }],
  };
  assert.equal(arrive(fullBike, 10, 50, 110000, deferTrade, () => true, undefined, { branchId: 1 }), 0);
  assert.equal(fullBike.meetings.filter(isActive).length, 5);
  assert.equal(deferTrade.followUps.length, 1);
  assert.equal(deferTrade.followUps[0].returnDay, 11);
  assert.equal(deferTrade.followUps[0].originalReturnDay, 10);
  assert.equal(deferTrade.followUps[0].deferredCount, 1);

  // Repeated call on the same day does not double-increment deferredCount
  assert.equal(arrive(fullBike, 10, 50, 110000, deferTrade, () => true, undefined, { branchId: 1 }), 0);
  assert.equal(deferTrade.followUps[0].deferredCount, 1);

  // One slot opens on day 11 -> deferred returning buyer is admitted cleanly
  fullBike.meetings[0].status = 'left';
  assert.equal(arrive(fullBike, 11, 50, 110000, deferTrade, () => true, undefined, { branchId: 1 }), 1);
  assert.equal(deferTrade.followUps.length, 0);
  assert.equal(fullBike.meetings.filter(isActive).length, 5);
  assert.ok(fullBike.meetings.some(m => m.returningOffer && m.limit === 88000));
});
