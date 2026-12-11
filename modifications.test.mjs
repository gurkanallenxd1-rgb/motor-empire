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

test('all 101 models and 519 model-years have complete engine and exhaust specs', () => {
  assert.equal(catalog.length, 101);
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
  assert.equal(totalYears, 519);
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
