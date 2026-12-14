import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PART_TIERS,
  PARTS,
  allowedPartTiers,
  completeRepair,
  normalizePartSelections,
  permanentDiscount,
  repairPartCost,
  repairQuote,
  roadValue,
} from './damage.mjs?v=0.26-561';
import { WORKSHOP_LEVELS, makeEmployee, workshopLevel, workshopLiftCount, workshopUpgradeOption } from './business.mjs?v=0.26-561';
import { resolveAutomationPartTier } from './automation.mjs?v=0.26-561';
import { buyerComplaint, serviceQuote } from './risk.mjs?v=0.26-561';
import { newGame, perform, synchronize } from './game.mjs?v=0.26-561';
import { decodeSave, encodeSave } from './save-codec.mjs?v=0.26-561';
import { HOUR_MS } from './clock.mjs?v=0.26-561';

function makeBike(id, faults, extra = {}) {
  return {
    id,
    name: 'Yamaha MT-07',
    year: 2023,
    color: '#2b4c7e',
    km: 12000,
    condition: 65,
    value: 280000,
    cleanBase: 300000,
    paid: 190000,
    spent: 190000,
    stage: 'inspected',
    faults,
    damageHistory: faults.filter(c => PARTS[c]?.kind !== 'maintenance'),
    inspections: [{ package: 'full', result: [{ area: 'engine', checked: true, codes: faults }] }],
    ...extra,
  };
}

test('part tier eligibility: used banned on jant, masa & maintenance; chassis/heavy OEM-only; per-part & bulk selection work', () => {
  assert.deepEqual(allowedPartTiers('jant'), ['oem', 'aftermarket']);
  assert.deepEqual(allowedPartTiers('masa'), ['oem', 'aftermarket']);
  for (const code of ['yag', 'fren', 'zincir', 'lastik', 'akü', 'debriyaj']) {
    assert.deepEqual(allowedPartTiers(code), ['oem', 'aftermarket'], `${code} forbids used`);
  }
  for (const code of ['saseIslem', 'saseDegisim', 'agir', 'pert']) {
    assert.deepEqual(allowedPartTiers(code), ['oem'], `${code} is OEM-only`);
  }
  for (const code of ['grenaj', 'motor', 'radyator', 'sanziman']) {
    assert.deepEqual(allowedPartTiers(code), ['oem', 'aftermarket', 'used'], `${code} allows all 3`);
  }

  const bike = makeBike('b1', ['jant', 'masa', 'saseIslem', 'grenaj', 'fren']);
  // Toplu 'used' seçimi: jant/masa/fren -> aftermarket, saseIslem -> oem, grenaj -> used
  const bulkUsed = normalizePartSelections(bike, 'used');
  assert.deepEqual(bulkUsed, {
    jant: 'aftermarket',
    masa: 'aftermarket',
    saseIslem: 'oem',
    grenaj: 'used',
    fren: 'aftermarket',
  });

  // Parça bazlı özel seçim
  const perPart = normalizePartSelections(bike, {
    jant: 'oem',
    masa: 'aftermarket',
    saseIslem: 'used', // zorla OEM kalmalı
    grenaj: 'used',
    fren: 'oem',
  });
  assert.equal(perPart.jant, 'oem');
  assert.equal(perPart.masa, 'aftermarket');
  assert.equal(perPart.saseIslem, 'oem');
  assert.equal(perPart.grenaj, 'used');
  assert.equal(perPart.fren, 'oem');
});

test('OEM parts do not reduce permanent accident loss and damageHistory is preserved', () => {
  const bike = makeBike('b-perm', ['saseIslem', 'grenaj'], { condition: 70 });
  const permBefore = permanentDiscount(bike);
  assert.ok(permBefore > 0);
  assert.equal(PART_TIERS.oem.lossMult, 1.00);

  completeRepair(bike, 5, { partSelections: { saseIslem: 'oem', grenaj: 'oem' } });
  assert.deepEqual(bike.faults, []);
  assert.ok(bike.damageHistory.includes('saseIslem'));
  assert.ok(bike.damageHistory.includes('grenaj'));
  assert.equal(permanentDiscount(bike), permBefore);
});

test('warrantyDays and durabilityDays are evaluated separately and failure/complaint risk is deterministic', () => {
  assert.notEqual(PART_TIERS.oem.warrantyDays, PART_TIERS.oem.durabilityDays);
  assert.notEqual(PART_TIERS.aftermarket.warrantyDays, PART_TIERS.aftermarket.durabilityDays);
  assert.notEqual(PART_TIERS.used.warrantyDays, PART_TIERS.used.durabilityDays);

  const bike = makeBike('b-det', ['grenaj', 'fren']);
  const q = repairQuote(bike, { grenaj: 'used', fren: 'aftermarket' });
  assert.equal(q.warrantyDays, 30);
  assert.equal(q.durabilityDays, 90);
  assert.ok(q.failureRisk > 0.15);

  const testBike = { ...bike, lastRepair: { partFailureRisk: 0.99, partSelections: q.partSelections } };
  const c1 = buyerComplaint(testBike, 'sale-det-1');
  const c2 = buyerComplaint(testBike, 'sale-det-1');
  assert.deepEqual(c1, c2);
  assert.equal(c1.reason, 'part_failure');
});

test('internal repair separates partsCost and laborValue without double-charging wages, and records serviceHistory', () => {
  let state = synchronize(newGame(), 1_700_000_000_000).state;
  state.cash = 1_000_000;
  const b = state.branches[0];
  b.workers = [makeEmployee('P1', 'master')];
  const bike = makeBike('b-cost', ['grenaj', 'motor']);
  b.garage.push(bike);

  const sel = { grenaj: 'used', motor: 'aftermarket' };
  const quote = repairQuote(bike, sel);
  assert.equal(quote.partsCost, repairPartCost(bike, 'grenaj', 'used') + repairPartCost(bike, 'motor', 'aftermarket'));
  assert.ok(quote.laborValue > 0);
  assert.equal(quote.laborCost, 0);

  const cashBefore = state.cash;
  state = perform(state, 'internal-repair', 'b-cost', sel, 1).state;
  // Kasadan sadece partsCost çekilir, laborValue çekilmez!
  assert.equal(cashBefore - state.cash, quote.partsCost);
  const job = state.branches[0].garage[0].internalJob;
  assert.equal(job.partsCost, quote.partsCost);
  assert.equal(job.laborValue, quote.laborValue);

  // Tamir tamamlanınca serviceHistory yazılır
  state = synchronize(state, state.clock.wall + 24 * HOUR_MS).state;
  const doneBike = state.branches[0].garage[0];
  assert.equal(doneBike.stage, 'ready');
  assert.equal(doneBike.serviceHistory.length, 1);
  assert.equal(doneBike.serviceHistory[0].partsCost, quote.partsCost);
  assert.equal(doneBike.serviceHistory[0].laborValue, quote.laborValue);
  assert.equal(doneBike.serviceHistory[0].laborCost, 0);

  // Harici servis quote'u parça + dış işçilik ayrımı yapar
  const extBike = makeBike('b-ext', ['motor']);
  const sq = serviceQuote(extBike, 'authorized');
  assert.ok(sq.partsCost > 0 && sq.laborCost > 0);
  assert.equal(sq.partsCost + sq.laborCost, sq.cost);
});

test('workshop upgrade pricing, requirements, and preservation of active repairs & staff assignments', () => {
  assert.deepEqual(WORKSHOP_LEVELS.map(l => l.cost), [0, 350000, 850000, 1950000, 4200000]);

  let state = synchronize(newGame(), 1_700_000_000_000).state;
  state.cash = 10_000_000;
  const b = state.branches[0];
  b.tier = 1; // Orta şube (minTier=1 sağlanır)
  b.workers = [makeEmployee('P1', 'master')];
  b.garage.push(makeBike('b-active', ['motor']));

  // Aktif tamir başlat
  state = perform(state, 'internal-repair', 'b-active', { motor: 'oem' }, 1).state;
  const beforeJob = { ...state.branches[0].garage[0].internalJob };
  assert.equal(beforeJob.liftNo, 1);
  assert.equal(beforeJob.leadWorkerId, 'P1');

  const opt = workshopUpgradeOption(state.branches[0], state.trade.reputation);
  assert.equal(opt.level, 2);
  assert.equal(opt.cost, 350000);
  assert.equal(opt.eligible, true);

  const cashBefore = state.cash;
  state = perform(state, 'upgrade-workshop', undefined, undefined, 1).state;
  assert.equal(cashBefore - state.cash, 350000);
  assert.equal(workshopLevel(state.branches[0]), 2);
  assert.equal(workshopLiftCount(state.branches[0]), 2);

  // Aktif tamir ve personel ataması korunmalı
  const afterJob = state.branches[0].garage[0].internalJob;
  assert.equal(afterJob.liftNo, 1);
  assert.equal(afterJob.leadWorkerId, 'P1');
  assert.equal(afterJob.remaining, beforeJob.remaining);
});

test('automation partTier preference and legacy .mec save round-trip work cleanly', () => {
  const bike = makeBike('b-auto', ['fren', 'grenaj', 'saseIslem']);
  const usedPref = resolveAutomationPartTier({ partTier: 'used' }, bike, 500000, 100000);
  assert.deepEqual(usedPref, { fren: 'aftermarket', grenaj: 'used', saseIslem: 'oem' });

  const balLow = resolveAutomationPartTier({ partTier: 'balanced' }, bike, 110000, 100000);
  assert.equal(balLow.fren, 'aftermarket');
  assert.equal(balLow.saseIslem, 'oem');

  let state = synchronize(newGame(), 1_700_000_000_000).state;
  state.branches[0].garage.push(makeBike('b-mec', ['grenaj'], {
    serviceHistory: [{ day: 1, branchId: 1, method: 'internal', codes: ['yag'], partsCost: 980, laborCost: 0, laborValue: 350 }],
  }));
  const decoded = decodeSave(encodeSave(state));
  assert.equal(decoded.branches[0].garage[0].serviceHistory.length, 1);
});
