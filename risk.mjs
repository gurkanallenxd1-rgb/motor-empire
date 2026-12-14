import { DAY_MS, HOUR_MS } from './clock.mjs?v=0.26-561';
import { PARTS, roadValue, repairQuote, repairPartCost } from './damage.mjs?v=0.26-561';
import { stableNumber } from './trade.mjs?v=0.26-561';

export const SYSTEMS = Object.freeze({
  engine: 'Motor',
  gearbox: 'Şanzıman',
  frame: 'Şasi',
  fork: 'Ön takım',
  brakes: 'Fren',
  tires: 'Lastik ve jant',
  electric: 'Elektrik',
  cooling: 'Soğutma',
  body: 'Kaporta',
});

export const SYSTEM_PARTS = Object.freeze({
  yag: 'engine',
  motor: 'engine',
  sanziman: 'gearbox',
  debriyaj: 'gearbox',
  zincir: 'gearbox',
  saseIslem: 'frame',
  saseDegisim: 'frame',
  agir: 'frame',
  pert: 'frame',
  masa: 'fork',
  fren: 'brakes',
  lastik: 'tires',
  jant: 'tires',
  akü: 'electric',
  sinyal: 'electric',
  radyator: 'cooling',
  grenaj: 'body',
  manet: 'body',
  ayna: 'body',
  ayaklik: 'body',
  depo: 'body',
});

export const PACKAGES = Object.freeze({
  basic: Object.freeze({
    id: 'basic',
    label: 'Temel',
    cost: 600,
    internalCost: 0,
    hours: 2,
    minWorkshopLevel: 1,
    packageMultiplier: 0.72,
    externalBase: 0.93,
    areas: Object.freeze(['electric', 'brakes', 'tires', 'body']),
    requiredEquipment: Object.freeze(['equip_diagnostic_cart']),
  }),
  detailed: Object.freeze({
    id: 'detailed',
    label: 'Detaylı',
    cost: 1350,
    internalCost: 150,
    hours: 4,
    minWorkshopLevel: 2,
    packageMultiplier: 0.88,
    externalBase: 0.95,
    areas: Object.freeze(['engine', 'gearbox', 'fork', 'cooling', 'electric', 'brakes', 'tires', 'body']),
    requiredEquipment: Object.freeze(['equip_diagnostic_cart', 'equip_tool_cart']),
  }),
  full: Object.freeze({
    id: 'full',
    label: 'Full',
    cost: 2400,
    internalCost: 350,
    hours: 6,
    minWorkshopLevel: 3,
    packageMultiplier: 1.00,
    externalBase: 0.97,
    areas: Object.freeze(Object.keys(SYSTEMS)),
    requiredEquipment: Object.freeze(['equip_diagnostic_cart', 'equip_compression_tester', 'equip_chassis_rig']),
  }),
});

export const MAX_INSPECTION_HISTORY = 3;
export const MAX_VERIFIED_ARCHIVE = 30;

export const INSPECTION_STATUS_META = Object.freeze({
  gray: Object.freeze({ color: 'gray', label: 'Kontrol edilmedi' }),
  green: Object.freeze({ color: 'green', label: 'Sorun tespit edilmedi (garanti değildir)' }),
  yellow: Object.freeze({ color: 'yellow', label: 'Aşınma veya geçmiş işlem' }),
  orange: Object.freeze({ color: 'orange', label: 'Orta seviyeli sorun' }),
  red: Object.freeze({ color: 'red', label: 'Kritik sorun veya ağır yapısal hasar geçmişi' }),
});

export const POLICY_TYPES = Object.freeze({
  traffic: { label: 'Trafik sigortası', coverage: 'Üçüncü kişiye verilen trafik zararı', days: 30 },
  casco: { label: 'Kasko', coverage: 'Poliçe dönemindeki kendi araç çarpışma hasarı', days: 30 },
});
export const METHODS = Object.freeze({
  private: { label: 'Özel servis', price: 1, time: 1, loss: 1 },
  authorized: { label: 'Yetkili servis', price: 1.32, time: .80, loss: .80 },
  insured: { label: 'Kasko kapsamında yetkili servis', price: 1.32, time: .80, loss: .80 },
});

export const roll = (id, salt) => (stableNumber(`${salt}|${id}`) % 10000) / 10000;
const history = bike => bike.damageHistory ?? [];
const severe = ['saseIslem', 'saseDegisim', 'agir', 'pert', 'motor'];
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

export function staffInspectionBase(worker) {
  if (!worker) return 0.55;
  const skill = Number(worker.skill) || 0;
  const experience = Number(worker.experience) || 0;
  const quality = Number(worker.quality) || 0;
  const motivation = Number(worker.motivation) || 0;
  const raw = 0.45 * skill / 100
    + 0.30 * Math.min(100, 40 + experience * 8) / 100
    + 0.15 * quality / 100
    + 0.10 * motivation / 100;
  return clamp(0.30 + 0.75 * raw, 0.55, 0.99);
}

export function faultSeverityLevel(code) {
  const grade = PARTS[code]?.grade;
  if (grade === 'heavy' || grade === 'totaled') return 2;
  if (grade === 'moderate') return 1;
  return 0;
}

export function detectionThreshold(base, packageId, code) {
  const pkg = PACKAGES[packageId] ?? PACKAGES.full;
  const level = faultSeverityLevel(code);
  const severityStep = Math.max(0.01, 0.115 - 0.10 * base);
  return clamp(Math.round((base - level * severityStep) * pkg.packageMultiplier * 1000) / 1000, 0.25, 0.99);
}

export function inspectionRoll(bike, code) {
  const gen = bike?.faultGeneration?.[code] ?? 0;
  const key = gen > 0 ? `${bike.id}:${code}:v${gen}` : `${bike.id}:${code}`;
  return roll(key, 'inspect-detect');
}

export function systemSeverityStatus(checked, activeCodes = [], historyCodes = []) {
  if (!checked) return 'gray';
  const all = [...activeCodes, ...historyCodes];
  if (all.some(c => PARTS[c]?.grade === 'heavy' || PARTS[c]?.grade === 'totaled' || PARTS[c]?.group === 'structure')) {
    return 'red';
  }
  if (activeCodes.some(c => PARTS[c]?.grade === 'moderate')) {
    return 'orange';
  }
  if (activeCodes.length > 0 || historyCodes.length > 0) {
    return 'yellow';
  }
  return 'green';
}

export function isReportStale(bike, report) {
  if (!bike || !report?.result) return false;
  return (report.faultRevision ?? 0) !== (bike.faultRevision ?? 0);
}

export function seedRisk(bike) {
  // The seller's price and urgency are already set. Reliability has its own seed.
  bike.characterSeed ??= bike.id;
  const trust = roll(bike.id, 'seller-reliability');
  const hidden = trust < .23 ? bike.faults.filter((code, index) =>
    roll(bike.id, `withhold:${index}`) < (severe.includes(code) ? .82 : .55)) : [];
  const hiddenGain = hidden.reduce((total, code) => total + PARTS[code].gain, 0);
  bike.disclosure = { trust, hidden, condition: Math.min(100, bike.condition + hiddenGain) };
  if (roll(bike.id, 'past-repair') < .085) {
    const options = ['grenaj', 'depo', 'masa', 'saseIslem', 'motor'].filter(code => !bike.faults.includes(code));
    const repaired = options[Math.floor(roll(bike.id, 'past-repair-type') * options.length)];
    bike.damageHistory = [...history(bike), repaired];
    if (trust < .23 && roll(bike.id, 'withhold-repaired') < .6) hidden.push(repaired);
  }
  const codes = history(bike);
  if (codes.length) {
    const month = String(1 + Math.floor(roll(bike.id, 'accident-month') * 12)).padStart(2, '0');
    bike.damageRecords = codes.map((code, index) => {
      const repaired = !bike.faults.includes(code);
      const source = roll(bike.id, `damage-record:${index}`) < .35 ? 'insured' : 'private';
      return {
        id: `${bike.id}:prior:${index}`, date: `${bike.year}-${month}-01`, codes: [code],
        amount: repairPartCost(bike, code), estimated: true, source,
        ...(repaired ? { method: source === 'insured' ? 'insured' : 'private' } : {})
      };
    });
  }
  return bike;
}

export function verifiedFindings(bike) {
  if (!bike) return [];
  const out = new Set();
  const collectReport = (report) => {
    if (!report?.result) return;
    for (const area of report.result) {
      if (!area?.checked || !Array.isArray(area.codes)) continue;
      for (const code of area.codes) {
        const repGen = report.faultGeneration?.[code] ?? 0;
        const curGen = bike.faultGeneration?.[code] ?? 0;
        if (repGen === curGen || !(bike.faults ?? []).includes(code)) {
          out.add(code);
        }
      }
    }
  };
  for (const report of bike.inspections ?? []) collectReport(report);
  if (bike.garageInspection) collectReport(bike.garageInspection);
  for (const report of bike.inspectionHistory ?? []) collectReport(report);
  for (const entry of bike.verifiedFindingsArchive ?? []) {
    if (!entry?.code) continue;
    const curGen = bike.faultGeneration?.[entry.code] ?? 0;
    if ((entry.occurrence ?? 0) === curGen || !entry.repaired || entry.permanent) {
      out.add(entry.code);
    }
  }
  return [...out];
}

export function visibleListing(bike, { beforeInspection = false } = {}) {
  if (!bike.disclosure) return bike;
  const hiddenSet = new Set(bike.disclosure.hidden);
  const detected = beforeInspection ? [] : verifiedFindings(bike);
  const detectedSet = new Set(detected);
  const known = code => !hiddenSet.has(code) || detectedSet.has(code);
  const allHiddenKnown = bike.disclosure.hidden.every(code => detectedSet.has(code));
  let detectedHiddenGain = 0;
  if (!allHiddenKnown && detected.length) {
    for (let i = 0; i < detected.length; i++) {
      const code = detected[i];
      if (hiddenSet.has(code) && (bike.faults ?? []).includes(code)) {
        detectedHiddenGain += PARTS[code]?.gain ?? 0;
      }
    }
  }
  const condition = allHiddenKnown ? (bike.condition ?? 100) : Math.max(25, (bike.disclosure.condition ?? 100) - detectedHiddenGain);
  return {
    ...bike,
    disclosure: undefined,
    condition,
    faults: (bike.faults ?? []).filter(known),
    damageHistory: history(bike).filter(known),
    damageRecords: bike.damageRecords?.map(row => ({ ...row, codes: row.codes.filter(known) })).filter(row => row.codes.length),
  };
}

export function examine(bike, packageId, options = {}) {
  const pkg = PACKAGES[packageId] ?? PACKAGES.full;
  const base = Number.isFinite(options.baseAccuracy) ? clamp(options.baseAccuracy, 0.55, 0.99) : pkg.externalBase;
  const hiddenSet = new Set(bike.disclosure?.hidden ?? []);
  const activeSet = new Set(bike.faults ?? []);
  const histSet = new Set(history(bike));
  const priorSet = new Set(options.priorVerified ?? []);
  const allCodes = [...new Set([...activeSet, ...histSet])];

  return Object.keys(SYSTEMS).map(area => {
    const checked = pkg.areas.includes(area);
    if (!checked) {
      return { area, checked: false, codes: [], activeCodes: [], historyCodes: [], status: 'gray' };
    }
    const codes = allCodes.filter(code => {
      if (SYSTEM_PARTS[code] !== area) return false;
      if (!hiddenSet.has(code) || priorSet.has(code)) return true;
      return inspectionRoll(bike, code) < detectionThreshold(base, pkg.id, code);
    });
    const activeCodes = codes.filter(c => activeSet.has(c));
    const historyCodes = codes.filter(c => histSet.has(c) && !activeSet.has(c));
    const status = systemSeverityStatus(true, activeCodes, historyCodes);
    return { area, checked: true, codes, activeCodes, historyCodes, status };
  });
}

export function recordInspectionArchive(bike, report, day) {
  if (!bike || !report?.result) return;
  const snapshot = {
    ...report,
    faultRevision: report.faultRevision ?? (bike.faultRevision ?? 0),
    ...(report.faultGeneration ? { faultGeneration: { ...report.faultGeneration } } : (bike.faultGeneration ? { faultGeneration: { ...bike.faultGeneration } } : {})),
  };
  bike.garageInspection = snapshot;
  const hist = Array.isArray(bike.inspectionHistory) ? [...bike.inspectionHistory] : [];
  hist.push(snapshot);
  if (hist.length > MAX_INSPECTION_HISTORY) {
    hist.splice(0, hist.length - MAX_INSPECTION_HISTORY);
  }
  bike.inspectionHistory = hist;

  const archive = Array.isArray(bike.verifiedFindingsArchive) ? [...bike.verifiedFindingsArchive] : [];
  const activeSet = new Set(bike.faults ?? []);
  const pkgRank = { basic: 1, detailed: 2, full: 3 };
  for (const area of report.result) {
    if (!area?.checked || !Array.isArray(area.codes)) continue;
    for (const code of area.codes) {
      const occ = bike.faultGeneration?.[code] ?? 0;
      const permanent = Boolean(PARTS[code]?.kind !== 'maintenance');
      const repaired = !activeSet.has(code);
      const existing = archive.find(e => e.code === code && (e.occurrence ?? 0) === occ);
      if (existing) {
        if ((pkgRank[report.package] ?? 0) > (pkgRank[existing.package] ?? 0)) {
          existing.package = report.package;
        }
        existing.permanent = existing.permanent || permanent;
        existing.repaired = repaired;
        if (repaired && existing.repairedDay == null) existing.repairedDay = day;
      } else {
        archive.push({
          code,
          detectedDay: day,
          package: report.package,
          source: report.source ?? 'external',
          repaired,
          repairedDay: repaired ? day : null,
          permanent,
          occurrence: occ,
        });
      }
    }
  }
  while (archive.length > MAX_VERIFIED_ARCHIVE) {
    const idx = archive.findIndex(e => e.repaired && !e.permanent);
    if (idx !== -1) { archive.splice(idx, 1); continue; }
    const idx2 = archive.findIndex(e => !e.permanent);
    if (idx2 !== -1) { archive.splice(idx2, 1); continue; }
    archive.shift();
  }
  bike.verifiedFindingsArchive = archive;
}

export function markRepairedInArchive(bike, repairedCodes, day) {
  if (!bike) return;
  bike.faultRevision = (bike.faultRevision ?? 0) + 1;
  const gen = { ...(bike.faultGeneration ?? {}) };
  const archive = Array.isArray(bike.verifiedFindingsArchive) ? bike.verifiedFindingsArchive : [];
  for (const code of repairedCodes ?? []) {
    const curOcc = gen[code] ?? 0;
    for (const entry of archive) {
      if (entry.code === code && (entry.occurrence ?? 0) === curOcc && !entry.repaired) {
        entry.repaired = true;
        entry.repairedDay = day;
      }
    }
    gen[code] = curOcc + 1;
  }
  if (Object.keys(gen).length) bike.faultGeneration = gen;
}

export function markNewDamageOnBike(bike) {
  if (!bike) return;
  bike.faultRevision = (bike.faultRevision ?? 0) + 1;
}

export function legacyDamageRecords(bike) {
  if (bike.damageRecords) return bike.damageRecords;
  const codes = new Set([...history(bike), ...bike.faults.filter(code => PARTS[code].kind !== 'maintenance')]);
  return [...codes].map(code => ({
    id: `${bike.id}:old:${code}`, codes: [code], amount: null, source: 'unknown',
    ...(!bike.faults.includes(code) ? { method: 'unknown' } : {})
  }));
}

export function policyQuote(bike, type) {
  bike=visibleListing(bike);
  const policy = POLICY_TYPES[type];
  if (!policy) return null;
  const value = roadValue(bike);
  const risk = Math.min(.8, history(bike).length * .075 + bike.km / 180000 + (100 - bike.condition) * .003);
  const premium = type === 'traffic' ? Math.round((220 + value * .0025) * (1 + risk))
    : Math.round((420 + value * .008) * (1 + risk));
  return {
    premium, days: policy.days, deductible: type === 'casco' ? Math.max(500, Math.round(value * .025)) : 0,
    limit: type === 'casco' ? value : 15000
  };
}

export const activePolicy = (bike, type, at) => bike.policies?.find(policy =>
  policy.type === type && policy.start <= at && at < policy.end);

export function serviceQuote(bike, method, options = {}) {
  const plan = METHODS[method];
  if (!plan) return null;
  const targetBike = options.knownOnly ? visibleListing(bike) : bike;
  const base = repairQuote(targetBike);
  const cost = Math.round(base.cost * plan.price);
  const incident = bike.damageRecords?.find(row => row.id === bike.openIncident);
  const coveredCost = incident?.codes.filter(code => targetBike.faults.includes(code))
    .reduce((sum, code) => sum + repairPartCost(targetBike, code), 0) ?? 0;
  const eligible = incident?.casco && !incident.claimed && coveredCost > 0;
  const payout = method === 'insured' && eligible
    ? Math.max(0, Math.min(incident.casco.limit, Math.round(coveredCost * plan.price) - incident.casco.deductible)) : 0;
  const partsCost = Math.min(cost, base.partsCost ?? base.cost);
  const laborCost = Math.max(0, cost - partsCost);
  return { cost, partsCost, laborCost, hours: Math.ceil(base.hours * plan.time), payout, eligible: payout > 0, approval: method === 'insured' ? 4 * HOUR_MS : 0 };
}

export function accidentAt(bike, day, time, activity) {
  const key = `${bike.id}:${day}:${activity}`;
  const chance = activity === 'rental' ? .028 : .012;
  if (roll(key, 'road-collision') >= chance + (100 - bike.condition) * .0003) return null;
  const severity = roll(key, 'road-severity');
  const codes = severity < .035 ? ['pert', 'saseDegisim', 'motor']
    : severity < .19 ? ['masa', 'jant', 'grenaj'] : ['grenaj', roll(key, 'road-side') < .5 ? 'ayna' : 'manet'];
  const casco = activePolicy(bike, 'casco', time);
  const traffic = activePolicy(bike, 'traffic', time);
  const thirdParty = Math.round((severity < .19 ? 8000 : 1600) * (1 + roll(key, 'third-party')));
  return {
    id: `${key}:collision`, day, time, codes, amount: codes.reduce((sum, code) => sum + repairPartCost(bike, code), 0),
    source: 'unrepaired', thirdParty,
    trafficPayout: traffic ? Math.min(traffic.limit, thirdParty) : 0,
    ...(casco ? { casco: { id: casco.id, limit: casco.limit, deductible: casco.deductible } } : {})
  };
}

export function buyerComplaint(bike, saleId, disclosed = false) {
  if (!disclosed && bike.disclosureMode === 'conceal' && (history(bike).length || (bike.tradeStrategy && bike.faults.length))) {
    const serious = history(bike).some(code => severe.includes(code));
    const draw = roll(saleId, 'customer-complaint');
    if (draw < (serious ? .75 : bike.tradeStrategy === 'cosmetic' ? .49 : .30)) {
      return { returnBike: draw < (serious ? .42 : .08), delay: 1 + Math.floor(draw * 3) };
    }
  }
  const risk = bike.lastRepair?.partFailureRisk ?? 0;
  if (risk > 0) {
    const draw = roll(saleId, 'part-failure');
    if (draw < risk) {
      return { returnBike: false, delay: 1 + Math.floor(draw * 3), reason: 'part_failure' };
    }
  }
  return null;
}

export const policyEnd = (start, days) => start + days * DAY_MS;
