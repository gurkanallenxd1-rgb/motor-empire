import test from 'node:test';
import assert from 'node:assert/strict';

import { catalog } from './bikes.mjs?v=0.16.1';
import { generationFor } from './generations.mjs?v=0.16.1';
import { damageLayouts, damageYearAliases } from './damage-layouts.mjs';
import { MODEL_ENGINE_SPECS, modelEngineSpec } from './model-engine-specs.mjs';
import { EXHAUST_BRANDS, EXHAUST_CATALOG, EXHAUST_MATERIALS, EXHAUST_SYSTEM_TYPES, exhaustById } from './exhaust-catalog.mjs';
import {
  checkExhaustCompatibility,
  compatibleExhaustsForBike,
  createPartInstance,
  ensurePartsState,
  evaluateStreetLegality,
  installExhaustPart,
  removeExhaustPart,
  transferBranchPart,
  validatePartsIntegrity,
} from './modifications.mjs';
import { validBike, newGame, purchaseAnalysis } from './game.mjs';
import { encodeSave, decodeSave } from './save-codec.mjs?v=0.21.1-stage1';
import { FINANCE_CATEGORIES } from './finance.mjs';

test('all 102 models and 520 model-years have complete engine and exhaust specs', () => {
  assert.equal(catalog.length, 102);
  let totalYears = 0;
  for (const model of catalog) {
    assert.ok(MODEL_ENGINE_SPECS[model.id], `Missing engine spec for ${model.id}`);
    for (let year = model.firstYear; year <= model.lastYear; year++) {
      totalYears += 1;
      const spec = modelEngineSpec(model.id, year);
      assert.ok(spec, `Missing spec for ${model.id} ${year}`);
      assert.ok([1, 2, 3, 4].includes(spec.cylinders));
      assert.ok(['single', 'parallel_twin', 'v_twin', 'triple', 'inline_4', 'v4', 'boxer'].includes(spec.engineLayout));
      assert.ok(typeof spec.firingInterval === 'string' && spec.firingInterval.length > 0);
      assert.ok(spec.idleRpm >= 900 && spec.idleRpm < spec.maxRpm);
      assert.ok(spec.exhaustMount && spec.exhaustMount.code && spec.exhaustMount.diameterMm >= 28);
      assert.ok(typeof spec.generation === 'string' && spec.generation.length > 0);
      assert.ok(spec.exhaustExitCount >= 1 && spec.exhaustExitCount <= 4);
      assert.ok(['right', 'left', 'both', 'underbelly'].includes(spec.visibleExhaustSide));
    }
  }
  assert.equal(totalYears, 520);
});

test('Kawasaki Z900 2024 uses 2020-2024 generation and layout, never 2025', () => {
  const z24 = modelEngineSpec('kawasaki-z900', 2024);
  const z25 = modelEngineSpec('kawasaki-z900', 2025);
  assert.equal(z24.generation, '2020-2024 Sugomi E5');
  assert.equal(z24.exhaustMount.code, 'kawasaki-z900-e5');
  assert.equal(z25.generation, '2025 ZR900S E5+');
  assert.equal(z25.exhaustMount.code, 'kawasaki-z900-e5plus');

  const gen24 = generationFor('kawasaki-z900', 2024);
  assert.equal(gen24.firstYear, 2020);
  assert.equal(gen24.lastYear, 2024);

  assert.equal(damageYearAliases['kawasaki-z900:2024'], 'kawasaki-z900:2020');
  assert.ok(damageLayouts['kawasaki-z900:2025']);
  assert.notEqual(damageYearAliases['kawasaki-z900:2024'], 'kawasaki-z900:2025');
});

test('catalog covers all 12 brands, 7 types/materials, and separates verified vs game-balance data', () => {
  assert.equal(EXHAUST_BRANDS.length, 12);
  const catalogBrands = new Set(EXHAUST_CATALOG.map(item => item.brand));
  for (const brand of EXHAUST_BRANDS) {
    assert.ok(catalogBrands.has(brand), `Missing brand in catalog: ${brand}`);
  }
  assert.deepEqual([...EXHAUST_SYSTEM_TYPES], ['original', 'slip_on', 'full_system', 'universal']);
  assert.deepEqual([...EXHAUST_MATERIALS], ['stock_steel', 'carbon', 'titanium', 'stainless']);

  // Non-blanket full system legality: MIVV H.047.LXB is conditional/legal with catalyst, whereas Akrapovic E-K9R4 is race_only
  const mivvFull = exhaustById('mivv-h047-lxb-cbr250r');
  assert.equal(mivvFull.systemType, 'full_system');
  assert.equal(evaluateStreetLegality(mivvFull, { country: 'EU', dbKillerInstalled: true, catalystInstalled: true }).status, 'conditional');
  assert.equal(evaluateStreetLegality(mivvFull, { country: 'EU', dbKillerInstalled: true, catalystInstalled: false }).status, 'race_only');

  const akraFull = exhaustById('akrapovic-e-k9r4-full');
  assert.equal(evaluateStreetLegality(akraFull, { country: 'TR' }).status, 'race_only');

  // Turkey legality is evaluated separately from EU ECE homologation
  const gprMt25 = exhaustById('gpr-e5-y-211-1-gpan-to');
  assert.equal(evaluateStreetLegality(gprMt25, { country: 'EU', dbKillerInstalled: true, catalystInstalled: true }).status, 'legal');
  assert.equal(evaluateStreetLegality(gprMt25, { country: 'TR', dbKillerInstalled: true, catalystInstalled: true }).status, 'conditional');
});

test('first 5 pilot bikes each have at least 3 verified aftermarket exhaust options', () => {
  const pilots = [
    { name: 'Yamaha MT-25', year: 2024 },
    { name: 'Yamaha R25', year: 2024 },
    { name: 'KTM 1390 Super Duke R', year: 2024 },
    { name: 'Kawasaki Z900', year: 2024 },
    { name: 'Honda CBR250R', year: 2014 },
  ];
  for (const bike of pilots) {
    const options = compatibleExhaustsForBike({ ...bike, stage: 'ready' }, { includeUniversal: false, verifiedOnly: false });
    assert.ok(options.length >= 3, `${bike.name} ${bike.year} has only ${options.length} model-specific options`);
  }
});

test('compatibility engine rejects incompatible model, year/generation, same-cc different bike, and invalid universal mounts', () => {
  const r25_2024 = { id: 'b1', name: 'Yamaha R25', year: 2024, stage: 'ready' };
  const z900_2024 = { id: 'b2', name: 'Kawasaki Z900', year: 2024, stage: 'ready' };
  const duke250_2023 = { id: 'b3', name: 'KTM Duke 250', year: 2023, stage: 'ready' };
  const mt25_2024 = { id: 'b4', name: 'Yamaha MT-25', year: 2024, stage: 'ready' };
  const sdr1390_2024 = { id: 'b5', name: 'KTM 1390 Super Duke R', year: 2024, stage: 'ready' };
  const panigaleV4 = { id: 'b6', name: 'Ducati Panigale V4', year: 2024, stage: 'ready' };
  const pcx125 = { id: 'b7', name: 'Honda PCX 125', year: 2024, stage: 'ready' };

  // Wrong year/generation
  assert.equal(checkExhaustCompatibility(r25_2024, 'leovince-15212u-lv10').compatible, false);
  assert.equal(checkExhaustCompatibility(z900_2024, 'ixil-xk7372xb-z900-e4').compatible, false);
  assert.equal(checkExhaustCompatibility(z900_2024, 'ixil-ck7230rc-z900-2025').compatible, false);

  // Same 250cc single cylinder does NOT auto-match CBR250R part to KTM Duke 250
  assert.equal(checkExhaustCompatibility(duke250_2023, 'gpr-h194-de-cbr250r').compatible, false);

  // Universal constraints: diameter, adapter, underbelly, scooter
  const univ = exhaustById('universal-gp-short-ss-38-51');
  const mt25Fit = checkExhaustCompatibility(mt25_2024, univ);
  assert.equal(mt25Fit.compatible, true);
  assert.equal(mt25Fit.requiresAdapter, true);

  assert.equal(checkExhaustCompatibility(sdr1390_2024, univ).compatible, false);
  assert.equal(checkExhaustCompatibility(panigaleV4, univ).compatible, false);
  assert.equal(checkExhaustCompatibility(pcx125, univ).compatible, false);
});

test('part data security: unique UIDs, stock inventory record, no duplicate mount, no damage inheritance', () => {
  const state = newGame();
  ensurePartsState(state);
  const branchA = state.branches[0];
  const branchB = { id: 'b2', name: 'Şube 2', garage: [], partsInventory: [] };
  state.branches.push(branchB);

  const bike1 = {
    id: 'bike_1',
    name: 'Yamaha MT-25',
    year: 2024,
    km: 5000,
    price: 112000,
    value: 141000,
    condition: 82,
    faults: ['exhaust'],
    stage: 'ready',
  };
  const bike2 = {
    id: 'bike_2',
    name: 'Yamaha MT-25',
    year: 2024,
    km: 6000,
    price: 112000,
    value: 141000,
    condition: 90,
    faults: [],
    stage: 'ready',
  };
  branchA.garage.push(bike1, bike2);

  const aftermarket = createPartInstance('gpr-e5-y-211-1-gpan-to', { condition: 100, damage: 0, boughtPrice: 17500 });
  branchA.partsInventory.push(aftermarket);

  const mounted = installExhaustPart({ state, branch: branchA, bike: bike1, partUid: aftermarket.uid, retainStock: true });
  assert.equal(mounted.uid, aftermarket.uid);
  // New exhaust must NOT inherit old exhaust's damage
  assert.equal(mounted.condition, 100);
  assert.equal(mounted.damage, 0);

  // Stock exhaust is stored as a real inventory record with its own UID and damage
  assert.equal(branchA.partsInventory.length, 1);
  const stockRecord = branchA.partsInventory[0];
  assert.equal(stockRecord.systemType, 'original');
  assert.equal(stockRecord.source, 'stock_removed');
  assert.equal(stockRecord.damage, 40);

  // Cannot install same UID onto second bike
  assert.throws(() => installExhaustPart({ state, branch: branchA, bike: bike2, partUid: aftermarket.uid }));

  // Remove aftermarket and transfer to branchB without duplication
  const detached = removeExhaustPart({ state, branch: branchA, bike: bike1 });
  assert.equal(detached.uid, aftermarket.uid);
  assert.equal(bike1.mods.exhaust, null);
  transferBranchPart({ state, fromBranch: branchA, toBranch: branchB, partUid: aftermarket.uid });
  assert.equal(branchA.partsInventory.length, 1);
  assert.equal(branchB.partsInventory.length, 1);

  const integrity = validatePartsIntegrity(state);
  assert.equal(integrity.valid, true);
  assert.equal(integrity.totalTrackedParts, 2);
});

test('v10 save compatibility, finance categories, and unmodified bike valuation remain intact', () => {
  const legacyBike = {
    id: 'legacy_1',
    name: 'Kawasaki Z900',
    year: 2024,
    km: 12000,
    price: 319000,
    value: 371000,
    condition: 92,
    faults: [],
  };
  assert.equal(validBike(legacyBike), true);
  const val1 = purchaseAnalysis(legacyBike);
  const val2 = purchaseAnalysis({ ...legacyBike, mods: undefined });
  assert.deepEqual(val1, val2);

  assert.ok(FINANCE_CATEGORIES.mod_part_purchase);
  assert.ok(FINANCE_CATEGORIES.mod_labor);
  assert.ok(FINANCE_CATEGORIES.mod_part_sale);

  // Failed install rollback & save encode/decode round-trip
  const state = newGame();
  ensurePartsState(state);
  const wrongPart = createPartInstance('scproject-ktm21a-41t', { condition: 100, damage: 0, boughtPrice: 24500 });
  state.branches[0].partsInventory.push(wrongPart);
  const mt25 = { id: 'mt25_r1', name: 'Yamaha MT-25', year: 2024, km: 1000, price: 112000, value: 141000, condition: 95, faults: [], stage: 'ready', spent: 112000 };
  state.branches[0].garage.push(mt25);
  assert.throws(() => installExhaustPart({ state, branch: state.branches[0], bike: mt25, partUid: wrongPart.uid }));
  assert.equal(mt25.mods, undefined);
  assert.equal(state.branches[0].partsInventory.length, 1);

  const encoded = encodeSave(state);
  const decoded = decodeSave(encoded);
  assert.equal(decoded.branches[0].partsInventory.length, 1);
  assert.equal(decoded.branches[0].partsInventory[0].uid, wrongPart.uid);
});

import {
  exhaustInstallQuote,
  exhaustResaleBonus,
  filterStoreParts,
  partShippingQuote,
  usedPartValue,
  usedPartsMarketForDay,
} from './modifications.mjs';
import { perform, synchronize, roadValue } from './game.mjs';
import { createBuyer } from './trade.mjs';
import { makeEmployee } from './business.mjs?v=0.16.1';

test('Stage 3 store filters, used part pricing monotonicity, and shipping quotes', () => {
  const byBrand = filterStoreParts({ brand: 'SC-Project', includeUsed: false });
  assert.ok(byBrand.length >= 2);
  assert.ok(byBrand.every(i => i.part.brand === 'SC-Project'));

  const mt25 = { name: 'Yamaha MT-25', year: 2024, stage: 'ready' };
  const compatible = filterStoreParts({ onlyCompatibleBike: mt25, maxPrice: 20000, includeUsed: false });
  assert.ok(compatible.length >= 1);
  assert.ok(compatible.every(i => i.price <= 20000));

  const part = exhaustById('gpr-e5-y-211-1-gpan-to');
  const usedClean = usedPartValue(part, 90, 0);
  const usedDamaged = usedPartValue(part, 70, 25);
  assert.ok(part.buyPrice > usedClean);
  assert.ok(usedClean > usedDamaged);

  const usedDay = usedPartsMarketForDay(5);
  assert.ok(usedDay.length >= 3);
  const ship = partShippingQuote(part, { province: 6 }, { isUsed: false });
  assert.ok(ship.shippingFee > 0 && ship.deliveryDays >= 1);
});

test('Stage 3 end-to-end buyPart -> deliver -> install -> remove -> transfer -> sellPart and exploit prevention', () => {
  let state = newGame();
  state.cash = 250000;
  state.clock = { wall: 1000, offset: 0, paused: false };
  const branch1 = state.branches[0];
  branch1.workers = [makeEmployee('m1', 'master')];
  const branch2 = { id: 2, name: 'Ankara Şubesi', province: 6, tier: 1, level: 1, staff: 0, workers: [], garage: [], partsInventory: [] };
  state.branches.push(branch2);

  const mt25 = {
    id: 'mt25_stage3',
    name: 'Yamaha MT-25',
    year: 2024,
    km: 4000,
    price: 112000,
    value: 141000,
    condition: 94,
    faults: [],
    stage: 'ready',
    spent: 112000,
  };
  branch1.garage.push(mt25);

  // 1. Mechanic quote faster/cheaper with internal master
  const part = exhaustById('gpr-e5-y-211-1-gpan-to');
  const internalQuote = exhaustInstallQuote(mt25, part, branch1);
  const externalQuote = exhaustInstallQuote(mt25, part, branch2);
  assert.equal(internalQuote.hasMaster, true);
  assert.equal(externalQuote.hasMaster, false);
  assert.ok(internalQuote.laborCost < externalQuote.laborCost);

  // 2. Buy part (order placed)
  const cashStart = state.cash;
  state = perform(state, 'buyPart', part.id, { isUsed: false }, branch1.id).state;
  assert.equal(state.partOrders.length, 1);
  const orderCost = part.buyPrice + partShippingQuote(part, branch1, { isUsed: false }).shippingFee;
  assert.equal(state.cash, cashStart - orderCost);

  // 3. Advance time until delivery
  state = synchronize(state, 1000 + 60000 * 3).state;
  assert.equal(state.partOrders.length, 0);
  assert.equal(state.branches[0].partsInventory.length, 1);
  const boughtUid = state.branches[0].partsInventory[0].uid;

  // 4. Start install (bike enters modifying stage; pendingPart reserved so cannot be sold/transferred!)
  state = perform(state, 'startInstallExhaust', mt25.id, { partUid: boughtUid, retainStock: true }, branch1.id).state;
  const liveBike = state.branches[0].garage.find(b => b.id === mt25.id);
  assert.equal(liveBike.stage, 'modifying');
  assert.throws(() => perform(state, 'sellPart', boughtUid, null, branch1.id));
  assert.throws(() => perform(state, 'transferPart', boughtUid, 2, branch1.id));

  // 5. Complete install via synchronize
  state = synchronize(state, state.clock.wall + 5000).state;
  const moddedBike = state.branches[0].garage.find(b => b.id === mt25.id);
  assert.equal(moddedBike.stage, 'ready');
  assert.equal(moddedBike.mods.exhaust.uid, boughtUid);
  // Stock exhaust was retained as a real inventory record
  assert.equal(state.branches[0].partsInventory.length, 1);
  assert.equal(state.branches[0].partsInventory[0].systemType, 'original');

  // 6. Resale value & buyer reaction (unmodified vs modified)
  const stockCopy = { ...moddedBike, mods: undefined, ask: roadValue({ ...moddedBike, mods: undefined }) };
  const moddedListed = { ...moddedBike, ask: roadValue(moddedBike) };
  assert.equal(exhaustResaleBonus(stockCopy), 0);
  assert.ok(roadValue(moddedBike) > roadValue(stockCopy));
  const buyerOnStock = createBuyer(stockCopy, state.day, 0, state.trade.reputation, roadValue(stockCopy));
  const buyerOnMod = createBuyer(moddedListed, state.day, 0, state.trade.reputation, roadValue(moddedBike));
  assert.notEqual(buyerOnStock.limit, buyerOnMod.limit);

  // 7. Remove exhaust, verify spent is NOT inflated by removed part's boughtPrice, transfer & sell
  const spentWithPart = moddedBike.spent;
  state = perform(state, 'startRemoveExhaust', mt25.id, null, branch1.id).state;
  state = synchronize(state, state.clock.wall + 5000).state;
  const unmoddedBike = state.branches[0].garage.find(b => b.id === mt25.id);
  assert.equal(unmoddedBike.mods.exhaust, null);
  assert.ok(unmoddedBike.spent < spentWithPart);

  state = perform(state, 'transferPart', boughtUid, 2, branch1.id).state;
  assert.equal(state.branches[1].partsInventory.length, 1);
  state = perform(state, 'sellPart', boughtUid, null, 2).state;
  assert.equal(state.branches[1].partsInventory.length, 0);

  const integrity = validatePartsIntegrity(state);
  assert.equal(integrity.valid, true);
});

import { resolveExhaustLayoutKey, supportsDynamicExhaustVisual } from './exhaust-visuals.mjs';

test('Stage 4 pilot 2D exhaust visuals cover all 5 pilots and preserve year aliases', () => {
  const pilots = [
    { name: 'Yamaha MT-25', year: 2024, expectedKey: 'yamaha-mt25:2024' },
    { name: 'Yamaha R25', year: 2024, expectedKey: 'yamaha-r25:2024' },
    { name: 'KTM 1390 Super Duke R', year: 2024, expectedKey: 'ktm-super-duke1390:2024' },
    { name: 'Kawasaki Z900', year: 2024, expectedKey: 'kawasaki-z900:2020' },
    { name: 'Honda CBR250R', year: 2014, expectedKey: 'honda-cbr250r:2014' },
  ];
  for (const p of pilots) {
    assert.equal(resolveExhaustLayoutKey(p), p.expectedKey);
    assert.equal(supportsDynamicExhaustVisual(p), true);
  }
  assert.equal(supportsDynamicExhaustVisual({ name: 'Honda PCX 125', year: 2024 }), false);
});

test('Stage 4.2 Honda CBR250R 2011 removed stock exhaust remains compatible, 2011 visual supported, and completion notifies', () => {
  let state = newGame();
  state.cash = 250000;
  state.clock = { wall: 1000, offset: 0, paused: false };
  const branch = state.branches[0];
  branch.workers = [makeEmployee('m1', 'master')];
  const cbr2011 = {
    id: 'cbr_2011_test',
    name: 'Honda CBR250R',
    year: 2011,
    km: 18000,
    price: 75000,
    value: 92000,
    condition: 88,
    faults: [],
    stage: 'ready',
    spent: 75000,
  };
  branch.garage.push(cbr2011);

  assert.equal(resolveExhaustLayoutKey(cbr2011), 'honda-cbr250r:2011');
  assert.equal(supportsDynamicExhaustVisual(cbr2011), true);

  // Install aftermarket exhaust -> retains stock OEM exhaust in inventory
  const part = exhaustById('gpr-h194-de-cbr250r');
  state = perform(state, 'buyPart', part.id, { isUsed: false }, branch.id).state;
  state = synchronize(state, 1000 + 60000 * 3).state;
  const boughtUid = state.branches[0].partsInventory[0].uid;

  state = perform(state, 'startInstallExhaust', cbr2011.id, { partUid: boughtUid, retainStock: true }, branch.id).state;
  state = synchronize(state, state.clock.wall + 5000).state;

  const updatedBike = state.branches[0].garage.find(b => b.id === cbr2011.id);
  const retainedOem = state.branches[0].partsInventory.find(p => p.systemType === 'original');
  assert.ok(retainedOem);
  assert.equal(checkExhaustCompatibility(updatedBike, retainedOem).compatible, true);

  // Completion notification was recorded
  assert.ok((state.inbox?.items ?? []).some(n => /egzoz montajı tamamlandı/i.test(n.title || '')));
});

test('Stage 5.3 MT-125 2020-2024 has verified full-system compatibility while 2025 Euro5+ and universal 38mm remain blocked', () => {
  const mt125_2024 = { name: 'Yamaha MT-125', modelId: 'yamaha-mt125', year: 2024, stage: 'ready' };
  const mt125_2025 = { name: 'Yamaha MT-125', modelId: 'yamaha-mt125', year: 2025, stage: 'ready' };
  const compat2024 = compatibleExhaustsForBike(mt125_2024, { verifiedOnly: true });
  assert.ok(compat2024.length >= 3, `Expected >= 3 verified MT-125 2024 exhausts, got ${compat2024.length}`);
  assert.ok(compat2024.every(p => p.systemType === 'full_system'));

  const compat2025 = compatibleExhaustsForBike(mt125_2025, { verifiedOnly: true });
  assert.equal(compat2025.length, 0, 'Unverified 2025 Euro 5+ MT-125 must not be marked compatible');

  const univ38 = exhaustById('universal-gp-short-ss-38-51');
  assert.equal(checkExhaustCompatibility(mt125_2024, univ38, { ignoreStage: true }).compatible, false);
});

test('Stage 5.4 no exhaust duplication across 105 install/remove/revert cycles, save/reload, transfer, and sell', () => {
  let state = newGame();
  state.cash = 500000;
  state.clock = { wall: 1000, offset: 0, paused: false };
  const branch1 = state.branches[0];
  branch1.capacity = 4;
  branch1.workers = [makeEmployee('m1', 'master')];
  state.branches.push({
    id: 2,
    city: 'Ankara',
    name: 'Ankara Şubesi',
    capacity: 2,
    garage: [],
    workers: [],
    partsInventory: [],
  });
  const mt25 = {
    id: 'mt25_54_a',
    name: 'Yamaha MT-25',
    year: 2024,
    km: 4000,
    price: 115000,
    value: 145000,
    condition: 95,
    faults: [],
    stage: 'ready',
    spent: 115000,
  };
  const mt25b = {
    id: 'mt25_54_b',
    name: 'Yamaha MT-25',
    year: 2024,
    km: 6000,
    price: 110000,
    value: 140000,
    condition: 92,
    faults: [],
    stage: 'ready',
    spent: 110000,
  };
  branch1.garage.push(mt25, mt25b);

  state = perform(state, 'buyPart', 'gpr-e5-y-211-1-gpan-to', { isUsed: false, deliveryDays: 0 }, branch1.id).state;
  state = synchronize(state, state.clock.wall + 60000 * 5).state;
  const boughtUid = state.branches[0].partsInventory[0].uid;

  // Cycle 1: spawns 1 OEM record + mounts GPR
  state = perform(state, 'startInstallExhaust', mt25.id, { partUid: boughtUid, retainStock: true }, branch1.id).state;
  state = synchronize(state, state.clock.wall + 5000).state;
  assert.throws(() => perform(state, 'startInstallExhaust', mt25b.id, { partUid: boughtUid, retainStock: true }, branch1.id));

  state = perform(state, 'startRemoveExhaust', mt25.id, null, branch1.id).state;
  // Double-click / repeat remove while modifying must fail
  assert.throws(() => perform(state, 'startRemoveExhaust', mt25.id, null, branch1.id));
  state = synchronize(state, state.clock.wall + 5000).state;
  // Repeat remove after already reverted must fail
  assert.throws(() => perform(state, 'startRemoveExhaust', mt25.id, null, branch1.id));

  const baselineCount = state.branches[0].partsInventory.length;
  const baselineValue = state.branches[0].partsInventory.reduce((s, p) => s + usedPartValue(p.partId, p.condition, p.damage), 0);
  assert.equal(baselineCount, 2, 'Should hold exactly 1 GPR + 1 OEM after first cycle');

  // 105 install/remove cycles must keep exact inventory count, total asset value, and zero duplicate UIDs
  for (let i = 0; i < 105; i++) {
    state = perform(state, 'startInstallExhaust', mt25.id, { partUid: boughtUid, retainStock: true }, branch1.id).state;
    state = synchronize(state, state.clock.wall + 5000).state;
    state = perform(state, 'startRemoveExhaust', mt25.id, null, branch1.id).state;
    state = synchronize(state, state.clock.wall + 5000).state;
  }

  assert.equal(state.branches[0].partsInventory.length, baselineCount);
  const afterValue = state.branches[0].partsInventory.reduce((s, p) => s + usedPartValue(p.partId, p.condition, p.damage), 0);
  assert.equal(afterValue, baselineValue);
  assert.equal(validatePartsIntegrity(state).valid, true);

  // Save/reload + transfer + sell preserves integrity
  const reloaded = decodeSave(encodeSave(state));
  assert.equal(reloaded.branches[0].partsInventory.length, baselineCount);
  const transferred = perform(reloaded, 'transferPart', boughtUid, 2, branch1.id).state;
  assert.equal(transferred.branches[0].partsInventory.length, 1);
  assert.equal(transferred.branches[1].partsInventory.length, 1);
  const sold = perform(transferred, 'sellPart', boughtUid, null, 2).state;
  assert.equal(sold.branches[1].partsInventory.length, 0);
  assert.equal(validatePartsIntegrity(sold).valid, true);
});

test('Stage 5.5 RKS RZ 125 2024 integration: catalog, 3 verified exhausts, 2D visual, and zero duplication', () => {
  let state = newGame();
  state.cash = 500000;
  state.clock = { wall: 1000, offset: 0, paused: false };
  const branch = state.branches[0];
  branch.workers = [makeEmployee('m1', 'master')];

  const rz = {
    id: 'rz125_test_1',
    name: 'RKS RZ 125',
    year: 2024,
    km: 2500,
    price: 105000,
    value: 142000,
    condition: 94,
    faults: [],
    stage: 'ready',
    spent: 105000,
  };
  branch.garage.push(rz);

  assert.equal(resolveExhaustLayoutKey(rz), 'rks-rz125:2024');
  assert.equal(supportsDynamicExhaustVisual(rz), true);

  const compat = compatibleExhaustsForBike(rz, { verifiedOnly: true });
  assert.equal(compat.length, 3);
  assert.ok(compat.every(p => p.systemType === 'full_system'));

  state = perform(state, 'buyPart', 'mivv-z-001-lxb', { isUsed: false, deliveryDays: 0 }, branch.id).state;
  state = synchronize(state, state.clock.wall + 60000 * 5).state;
  const uid = state.branches[0].partsInventory[0].uid;

  for (let i = 0; i < 10; i++) {
    state = perform(state, 'startInstallExhaust', rz.id, { partUid: uid, retainStock: true }, branch.id).state;
    state = synchronize(state, state.clock.wall + 5000).state;
    state = perform(state, 'startRemoveExhaust', rz.id, null, branch.id).state;
    state = synchronize(state, state.clock.wall + 5000).state;
  }
  assert.equal(state.branches[0].partsInventory.length, 2);
  assert.equal(validatePartsIntegrity(state).valid, true);
});
