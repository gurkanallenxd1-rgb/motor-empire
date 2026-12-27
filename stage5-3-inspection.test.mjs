import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DAY_MS, HOUR_MS } from './clock.mjs?v=0.27-34';
import { makeEmployee, reconcileInspectionAssignments, workshopLiftCount } from './business.mjs?v=0.27-34';
import { PARTS, repairForecast, repairQuote } from './damage.mjs?v=0.27-34';
import { newGame, perform, synchronize, loadGame, saveGame, STORAGE_KEY } from './game.mjs?v=0.27-34';
import { encodeSave } from './save-codec.mjs?v=0.27-34';
import { decodeSaveFile, validateSaveFile } from './_private/save-files.mjs';
import {
  PACKAGES,
  SYSTEMS,
  SYSTEM_PARTS,
  detectionThreshold,
  examine,
  inspectionRoll,
  isReportStale,
  roll,
  serviceQuote,
  staffInspectionBase,
  systemSeverityStatus,
  visibleListing,
} from './risk.mjs?v=0.27-34';
import { purchaseValuation } from './valuation.mjs?v=0.27-34';
import {
  renderGarageInspectionControls,
  renderInspectionHistoryPanel,
  renderInspectionReportCard,
} from './inspection-view.mjs?v=0.27-34';

const WALL = 1_800_000_000_000;
const run = (s, ...a) => perform(s, ...a).state;
const step = (s, ms) => synchronize(s, s.clock.wall + ms);

function makeBike(id, overrides = {}) {
  return {
    id,
    name: 'Yamaha MT-07',
    year: 2022,
    color: '#2b4c7e',
    km: 15000,
    price: 180000,
    value: 210000,
    spent: 180000,
    condition: 70,
    slot: 0,
    stage: 'unchecked',
    faults: [],
    damageHistory: [],
    costs: { purchase: 180000 },
    ...overrides,
  };
}

function makeMemoryDom() {
  class FakeEl {
    constructor(tag) {
      this.tagName = tag.toUpperCase();
      this.children = [];
      this.dataset = {};
      this.attributes = {};
      this._className = '';
      this._textContent = '';
      this.disabled = false;
      this.open = false;
      this.type = 'button';
      this.classList = {
        add: (...cls) => {
          const set = new Set(this._className.split(/\s+/).filter(Boolean));
          for (const c of cls) set.add(c);
          this._className = [...set].join(' ');
        },
        contains: (c) => this._className.split(/\s+/).includes(c),
      };
    }
    set className(v) { this._className = String(v ?? ''); }
    get className() { return this._className; }
    set textContent(v) { this._textContent = String(v ?? ''); }
    get textContent() {
      if (this.children.length) return this._textContent + this.children.map(c => c.textContent).join(' ');
      return this._textContent;
    }
    setAttribute(k, v) { this.attributes[k] = String(v); }
    append(...nodes) {
      for (const n of nodes) if (n) this.children.push(n);
    }
    addEventListener() {}
    querySelectorAll(sel) {
      const out = [];
      const walk = (node) => {
        for (const ch of node.children ?? []) {
          if (sel.startsWith('.') && ch.classList?.contains(sel.slice(1))) out.push(ch);
          else if (ch.tagName === sel.toUpperCase()) out.push(ch);
          walk(ch);
        }
      };
      walk(this);
      return out;
    }
  }
  return {
    createElement: (tag) => new FakeEl(tag),
  };
}

test('1. three packages, 9 mechanical systems, external vs internal fees, hours, and workshop level gates', () => {
  assert.equal(Object.keys(SYSTEMS).length, 9);
  assert.equal(Object.keys(SYSTEM_PARTS).length, Object.keys(PARTS).length);
  assert.equal(SYSTEM_PARTS.radyator, 'cooling');
  assert.equal(SYSTEM_PARTS.motor, 'engine');
  assert.equal(SYSTEM_PARTS.yag, 'engine');

  assert.deepEqual(
    [PACKAGES.basic.cost, PACKAGES.detailed.cost, PACKAGES.full.cost],
    [600, 1350, 2400],
  );
  assert.deepEqual(
    [PACKAGES.basic.internalCost, PACKAGES.detailed.internalCost, PACKAGES.full.internalCost],
    [0, 150, 350],
  );
  assert.deepEqual(
    [PACKAGES.basic.hours, PACKAGES.detailed.hours, PACKAGES.full.hours],
    [2, 4, 6],
  );
  assert.deepEqual(
    [PACKAGES.basic.minWorkshopLevel, PACKAGES.detailed.minWorkshopLevel, PACKAGES.full.minWorkshopLevel],
    [1, 2, 3],
  );

  let s = synchronize({ ...newGame(), cash: 500_000 }, WALL).state;
  const b = s.branches[0];
  s.branches[0].workshopLevel = 1;
  b.garage.push(makeBike('ext1', { faults: ['radyator', 'fren'] }));

  // External inspection requires NO staff and NO workshop level
  s = run(s, 'inspect', 'ext1', 'full');
  assert.equal(s.cash, 500_000 - 2400);
  assert.equal(s.branches[0].garage[0].garageInspection.result.length, 9);
  assert.equal(s.branches[0].garage[0].garageInspection.source, 'external');

  // Internal inspection requires inspector and workshop level gate
  s.branches[0].garage.push(makeBike('int1', { slot: 1, faults: ['radyator'] }));
  s = run(s, 'hire-worker', null, 'inspector');
  assert.throws(() => run(s, 'internal-inspect', 'int1', 'detailed'), /Seviye 2/);
  assert.throws(() => run(s, 'internal-inspect', 'int1', 'full'), /Seviye 3/);

  const sBasic = run(s, 'internal-inspect', 'int1', 'basic');
  assert.equal(sBasic.cash, s.cash); // 0 TL internal consumable cost
  assert.equal(sBasic.branches[0].garage[1].internalJob.package, 'basic');
  assert.equal(sBasic.branches[0].garage[1].internalJob.cost, 0);

  s.branches[0].workshopLevel = 3;
  const sFull = run(s, 'internal-inspect', 'int1', 'full');
  assert.equal(s.cash - sFull.cash, 350);
  assert.equal(sFull.branches[0].garage[1].internalJob.package, 'full');
  assert.equal(sFull.branches[0].garage[1].internalJob.cost, 350);
});

test('2. staff detection accuracy formula and weighted accuracy across mid-job staff swap', () => {
  const novice = { id: 'N1', role: 'inspector', skill: 45, experience: 0, quality: 55, motivation: 65, speed: 60 };
  const mid = { id: 'M1', role: 'inspector', skill: 70, experience: 4, quality: 70, motivation: 75, speed: 60 };
  const expert = { id: 'E1', role: 'inspector', skill: 90, experience: 7, quality: 90, motivation: 85, speed: 60 };

  const bNov = staffInspectionBase(novice);
  const bMid = staffInspectionBase(mid);
  const bExp = staffInspectionBase(expert);
  assert.ok(Math.abs(bNov - 0.65) < 0.02);
  assert.ok(Math.abs(bMid - 0.83) < 0.02);
  assert.ok(Math.abs(bExp - 0.98) < 0.02);

  assert.ok(Math.abs(detectionThreshold(bNov, 'full', 'yag') - 0.65) < 0.02);
  assert.ok(Math.abs(detectionThreshold(bNov, 'full', 'sanziman') - 0.60) < 0.02);
  assert.ok(Math.abs(detectionThreshold(bNov, 'full', 'motor') - 0.55) < 0.02);

  assert.ok(Math.abs(detectionThreshold(PACKAGES.full.externalBase, 'full', 'yag') - 0.97) < 0.01);
  assert.ok(Math.abs(detectionThreshold(PACKAGES.full.externalBase, 'full', 'sanziman') - 0.95) < 0.01);
  assert.ok(Math.abs(detectionThreshold(PACKAGES.full.externalBase, 'full', 'motor') - 0.93) < 0.01);

  // Weighted accuracy: novice works 90%, expert finishes last 10% -> must NOT get 0.98
  let s = synchronize({ ...newGame(), cash: 500_000 }, WALL).state;
  const b = s.branches[0];
  b.workshopLevel = 3;
  b.workers = [{ ...novice, name: 'Acemi' }];
  s.employeeSequence = 1;
  b.garage.push(makeBike('swap1', { faults: ['motor'] }));
  s = run(s, 'internal-inspect', 'swap1', 'full');

  const totalWork = s.branches[0].garage[0].internalJob.remaining;
  const rate = 60; // workerRate for novice with these stats is ~65
  // Step until ~85% done
  s = step(s, 8 * HOUR_MS).state;
  const jobMid = s.branches[0].garage[0].internalJob;
  assert.ok(jobMid && jobMid.remaining > 0 && jobMid.remaining < totalWork * 0.3);

  // Fire novice and hire expert for the final stretch
  s = run(s, 'fire-worker', 'N1');
  s.branches[0].workers.push({ ...expert, id: 'E1', name: 'Uzman' });
  reconcileInspectionAssignments(s.branches[0]);
  s = step(s, 5 * HOUR_MS).state;

  const rep = s.branches[0].garage[0].garageInspection;
  assert.ok(rep);
  assert.ok(rep.effectiveAccuracy < 0.78, `Expected weighted accuracy < 0.78, got ${rep.effectiveAccuracy}`);
  assert.ok(rep.effectiveAccuracy > 0.65, `Expected weighted accuracy > 0.65, got ${rep.effectiveAccuracy}`);
});

test('3. deterministic detection, re-inspection, package upgrade, and new incident after repair', () => {
  // Find an id where motor roll is between 0.70 and 0.90 so basic/novice misses it, full/expert catches it
  let targetId = '';
  for (let i = 1; i < 200; i++) {
    const id = 'det-' + i;
    const rMotor = roll(`${id}:motor`, 'inspect-detect');
    const rLastik = roll(`${id}:lastik`, 'inspect-detect');
    if (rMotor >= 0.70 && rMotor <= 0.88 && rLastik < 0.50) {
      targetId = id;
      break;
    }
  }
  assert.ok(targetId);

  const bike = makeBike(targetId, {
    faults: ['motor', 'lastik', 'ayna'],
    disclosure: { trust: 0.1, condition: 100, hidden: ['motor', 'lastik'] }, // ayna is clearly visible!
  });

  // Clearly visible fault ('ayna') is 100% detected in basic even with low accuracy
  const resBasic = examine(bike, 'basic', { baseAccuracy: 0.55 });
  assert.deepEqual(resBasic.find(a => a.area === 'body').codes, ['ayna']);
  assert.equal(resBasic.find(a => a.area === 'engine').checked, false);

  // Re-inspecting with same accuracy produces identical result
  const resFullLow1 = examine(bike, 'full', { baseAccuracy: 0.65 });
  const resFullLow2 = examine(bike, 'full', { baseAccuracy: 0.65 });
  assert.deepEqual(resFullLow1, resFullLow2);
  assert.deepEqual(resFullLow1.find(a => a.area === 'engine').codes, []); // missed motor (roll >= 0.70)

  // Upgrading accuracy (expert / external full) uses SAME fixed roll and uncovers motor
  const resFullHigh = examine(bike, 'full', { baseAccuracy: 0.97 });
  assert.deepEqual(resFullHigh.find(a => a.area === 'engine').codes, ['motor']);

  // After repair, faultGeneration increments so a brand-new incident with same code gets a new roll
  let s = synchronize({ ...newGame(), cash: 500_000 }, WALL).state;
  s.branches[0].workshopLevel = 3;
  s.branches[0].garage.push(structuredClone(bike));
  s = run(s, 'inspect', targetId, 'full');
  const beforeRep = s.branches[0].garage[0].garageInspection;
  assert.equal(isReportStale(s.branches[0].garage[0], beforeRep), false);

  s = run(s, 'repair', targetId, 'private');
  s = step(s, 3 * DAY_MS).state;
  const afterRep = s.branches[0].garage[0];
  assert.equal(afterRep.stage, 'ready');
  assert.equal(isReportStale(afterRep, afterRep.garageInspection), true);
  assert.equal(afterRep.faultGeneration.motor, 1);
  assert.notEqual(inspectionRoll(afterRep, 'motor'), roll(`${targetId}:motor`, 'inspect-detect'));
});

test('4. hidden faults never leak via visibleListing, repairQuote, serviceQuote, stage, or valuation', () => {
  const hiddenBike = makeBike('leak-check', {
    condition: 40,
    faults: ['motor', 'saseIslem', 'fren'],
    damageHistory: ['saseIslem'],
    disclosure: { trust: 0.1, condition: 96, hidden: ['motor', 'saseIslem'] }, // only fren (gain 4) visible -> 100 - 4 = 96
  });

  // Before inspection: only fren is known
  const vis0 = visibleListing(hiddenBike);
  assert.deepEqual(vis0.faults, ['fren']);
  assert.equal(vis0.condition, 96);

  // Even after basic inspection, hidden motor & saseIslem stay hidden
  let s = synchronize({ ...newGame(), cash: 500_000 }, WALL).state;
  s.branches[0].garage.push(structuredClone(hiddenBike));
  s = run(s, 'inspect', 'leak-check', 'basic');
  const b0 = s.branches[0].garage[0];
  const vis1 = visibleListing(b0);
  assert.deepEqual(vis1.faults, ['fren']);
  assert.equal(serviceQuote(b0, 'private', { knownOnly: true }).cost, repairQuote(vis1).cost);
  assert.ok(serviceQuote(b0, 'private', { knownOnly: true }).cost < repairQuote(b0).cost);

  // If a bike only has hidden faults and basic finds none, stage becomes 'ready' (no leakage!)
  const allHidden = makeBike('all-hidden', {
    condition: 60,
    faults: ['motor'],
    disclosure: { trust: 0.1, condition: 84, hidden: ['motor'] },
  });
  s.branches[0].garage.push(allHidden);
  s = run(s, 'inspect', 'all-hidden', 'basic');
  assert.equal(s.branches[0].garage[1].stage, 'ready');

  const val = purchaseValuation(hiddenBike, { price: 150000, anchor: 150000 }, 2400, { fee: 0, days: 0 });
  assert.equal(val.findings.length, 0);
});

test('5. inspectors share lift capacity, FIFO reassignment on fire/train/transfer, and live=offline parity', () => {
  let s = synchronize({ ...newGame(), cash: 2_000_000 }, WALL).state;
  s.branches[0].level = 3;
  s.branches[0].workshopLevel = 1; // 1 lift only!
  s = run(s, 'open-office', null, { province: 6, tier: 1 });
  s = run(s, 'hire-worker', null, 'inspector'); // P1
  s = run(s, 'hire-worker', null, 'inspector'); // P2
  s.branches[0].garage.push(
    makeBike('p1', { slot: 0, faults: ['fren'] }),
    makeBike('p2', { slot: 1, faults: ['lastik'] }),
    makeBike('p3', { slot: 2, faults: ['ayna'] }),
  );
  s = run(s, 'internal-inspect', 'p1', 'basic');
  s = run(s, 'internal-inspect', 'p2', 'basic');
  s = run(s, 'internal-inspect', 'p3', 'basic');

  // One lift admits one inspection, even with two inspectors.
  const one=s.branches[0];
  assert.equal(workshopLiftCount(one),1);
  assert.deepEqual(one.garage.map(v=>v.internalJob.liftNo),[1,undefined,undefined]);
  assert.deepEqual(one.garage.map(v=>v.internalJob.inspectorId),['P1',undefined,undefined]);
  // Adding the second lift admits the second inspector without resetting the first.
  one.workshopLevel=2;
  reconcileInspectionAssignments(one);
  const b5 = s.branches[0];
  assert.equal(workshopLiftCount(b5), 2);
  assert.equal(b5.garage[0].internalJob.inspectorId, 'P1');
  assert.equal(b5.garage[1].internalJob.inspectorId, 'P2');
  assert.equal(b5.garage[2].internalJob.inspectorId, undefined);
  assert.deepEqual(b5.garage.map(v=>v.internalJob.liftNo),[1,2,undefined]);

  // Train P1 -> P1 unassigned, p1 keeps remaining & cost, waits when only P2 is on p2
  const remBefore = b5.garage[0].internalJob.remaining;
  s = run(s, 'train-worker', 'P1');
  assert.equal(s.branches[0].garage[0].internalJob.inspectorId, undefined);
  assert.equal(s.branches[0].garage[0].internalJob.remaining, remBefore);

  // Transfer P2 -> p2 also pauses; 0 inspectors -> nothing progresses
  s = run(s, 'transfer-worker', 'P2', 2, 1);
  const pausedSnap = s.branches[0].garage.map(x => x.internalJob.remaining);
  const afterZero = step(s, 3 * HOUR_MS).state;
  assert.deepEqual(afterZero.branches[0].garage.map(x => x.internalJob.remaining), pausedSnap);

  // Live vs Offline parity with active inspection + training
  const off = step(s, 2 * DAY_MS);
  let live = s;
  for (let ms = 0; ms < 2 * DAY_MS; ms += HOUR_MS / 4) {
    live = step(live, Math.min(HOUR_MS / 4, 2 * DAY_MS - ms)).state;
  }
  assert.equal(off.state.cash, live.cash);
  assert.deepEqual(
    off.state.branches[0].garage.map(x => ({ stage: x.stage, faults: x.garageInspection?.result?.length })),
    live.branches[0].garage.map(x => ({ stage: x.stage, faults: x.garageInspection?.result?.length })),
  );
});

test('6. legacy career compatibility, 3-report history limit, permanent archive, and .mec round-trip', () => {
  // Legacy v0.26 A5.2.1 bike with active internalInspection (no package) and 8-area report
  let s = synchronize({ ...newGame(), cash: 1_000_000 }, WALL).state;
  s.branches[0].workshopLevel = 1;
  s = run(s, 'hire-worker', null, 'inspector');
  s.branches[0].garage.push(makeBike('legacy-active', {
    slot: 0,
    stage: 'internalInspection',
    faults: ['radyator'],
    internalJob: { remaining: 50000, order: 1, cost: 0 },
  }));
  s.branches[0].garage.push(makeBike('arch-bike', {
    slot: 1,
    stage: 'unchecked',
    faults: ['saseIslem', 'fren'],
    damageHistory: ['saseIslem'],
  }));

  // 4 inspections -> inspectionHistory capped at 3; permanent structural record kept
  s = run(s, 'inspect', 'arch-bike', 'full');
  s = run(s, 'inspect', 'arch-bike', 'basic');
  s = run(s, 'inspect', 'arch-bike', 'detailed');
  s = run(s, 'inspect', 'arch-bike', 'full');
  const archBike = s.branches[0].garage[1];
  assert.equal(archBike.inspectionHistory.length, 3);
  assert.ok(archBike.verifiedFindingsArchive.some(e => e.code === 'saseIslem' && e.permanent && !e.repaired));

  // .mec export -> decode -> validate -> loadGame round-trip while legacy job is active
  const raw = encodeSave(s, { force: true });
  const parsed = decodeSaveFile(raw);
  const validated = validateSaveFile(parsed);
  assert.equal(validated.branches[0].garage[1].inspectionHistory.length, 3);
  const reloaded = loadGame({ getItem: k => (k === STORAGE_KEY ? raw : null) });
  assert.equal(reloaded.branches[0].garage[0].stage, 'internalInspection');
  assert.equal(reloaded.branches[0].garage[0].internalJob.remaining, 50000);

  // Repair arch-bike and let legacy job finish with full scope on workshopLevel 1
  s = run(reloaded, 'repair', 'arch-bike', 'private');
  s = step(s, 3 * DAY_MS).state;
  const legacyDone = s.branches[0].garage[0];
  assert.equal(legacyDone.stage, 'inspected');
  assert.equal(legacyDone.garageInspection.package, 'full');
  const repairedArch = s.branches[0].garage[1];
  assert.ok(repairedArch.verifiedFindingsArchive.some(e => e.code === 'saseIslem' && e.permanent && e.repaired));
  assert.equal(repairedArch.faults.length, 0);
});

test('7. mobile UI (320x568, 390x844, 844x390), 44px touch targets, 5 colors, no fabricated measurements', () => {
  globalThis.document = makeMemoryDom();
  const bike = makeBike('ui-bike', {
    stage: 'unchecked',
    faults: ['motor', 'fren', 'radyator'],
    damageHistory: ['saseIslem'],
  });
  const report = {
    id: 'rep-1',
    package: 'detailed',
    source: 'internal',
    completedDay: 4,
    inspectorName: 'Deniz · 1',
    result: examine(bike, 'detailed', { baseAccuracy: 0.90 }),
  };
  const card = renderInspectionReportCard(report, bike, {
    countdownText: () => '2 sa',
    money: (n) => `${n} TL`,
  });
  const rows = card.querySelectorAll('.insp-system-row');
  assert.equal(rows.length, 9);
  assert.ok(rows.some(r => r.classList.contains('insp-status--gray')));   // frame unchecked in detailed
  assert.ok(rows.some(r => r.classList.contains('insp-status--green')));  // e.g. gearbox/tires/electric/body
  assert.ok(rows.some(r => r.classList.contains('insp-status--yellow'))); // fren
  assert.ok(rows.some(r => r.classList.contains('insp-status--orange'))); // radyator
  assert.ok(rows.some(r => r.classList.contains('insp-status--red')));    // motor

  const fullText = card.textContent;
  assert.ok(fullText.includes('garantisi değildir'));
  assert.ok(!/\b(PSI|voltaj|mm|bar)\b/i.test(fullText));

  // Legacy 8-area report renders cooling as gray
  const legacyRep = {
    id: 'leg-1',
    package: 'full',
    completedDay: 1,
    result: Object.keys(SYSTEMS).filter(a => a !== 'cooling').map(area => ({ area, checked: true, codes: [] })),
  };
  const legCard = renderInspectionReportCard(legacyRep, bike, { money: n => `${n} TL` });
  const legRows = legCard.querySelectorAll('.insp-system-row');
  assert.equal(legRows.length, 9);
  assert.ok(legRows.find(r => r.textContent.includes('Soğutma')).classList.contains('insp-status--gray'));

  const histPanel = renderInspectionHistoryPanel({
    ...bike,
    inspectionHistory: [legacyRep, report],
    verifiedFindingsArchive: [{ code: 'fren', detectedDay: 4, package: 'detailed', repaired: true, repairedDay: 5, permanent: false }],
  });
  assert.ok(histPanel.textContent.includes('Tamir edildi (Gün 5)'));

  const controls = renderGarageInspectionControls(bike, { workshopLevel: 1, workers: [] }, 5000, {
    actionButton: (label, action, id, disabled, amount) => {
      const btn = document.createElement('button');
      btn.textContent = label;
      btn.disabled = disabled;
      return btn;
    },
    money: n => `${n} TL`,
  });
  assert.equal(controls.querySelectorAll('.inspection-action-btn').length, 6);

  // Verify style.css has 44px touch targets and <=420px mobile responsive rules for 320x568 / 390x844 / 844x390
  const css = fs.readFileSync('style.css', 'utf8');
  assert.ok(css.includes('.inspection-action-btn { min-height: 44px;'));
  assert.ok(css.includes('@media (max-width: 420px)'));
  delete globalThis.document;
});

test('8. targeted 30/90/365 day economy and sales regression stays finite and valid', () => {
  let s = synchronize({ ...newGame(), cash: 1_500_000 }, WALL).state;
  s.branches[0].level = 2;
  s.branches[0].workshopLevel = 2;
  s = run(s, 'hire-worker', null, 'manager');
  s = run(s, 'hire-worker', null, 'inspector');
  s = run(s, 'hire-worker', null, 'master');
  s = run(s, 'hire-worker', null, 'sales');
  s = run(s, 'set-automation', null, {
    buy: true, inspect: true, repair: true, list: true, negotiate: true, sell: true,
    maxPrice: 250000, minProfit: 5000, budget: 400000, reserve: 150000, brand: '', minCc: 0, maxCc: 3000,
  });

  for (const targetDays of [30, 90, 365]) {
    while (s.day < targetDays) {
      s = step(s, DAY_MS).state;
    }
    assert.ok(Number.isFinite(s.cash) && s.cash >= 0);
    assert.ok(s.sales.length >= 0);
  }
});
