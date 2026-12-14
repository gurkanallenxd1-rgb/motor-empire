// Restoration costs are gameplay data in TL. The loss remains after a working repair.
const issue = (name,kind,cost,hours,gain,grade,loss=0,group) =>
  Object.freeze({name,kind,cost,hours,gain,grade,loss,group});

export const PARTS = Object.freeze({
  yag: issue('Yağ ve filtre','maintenance',980,1,2,'neglected'),
  fren: issue('Fren balataları','maintenance',2100,3,4,'neglected'),
  zincir: issue('Zincir ve dişli seti','maintenance',1650,2,5,'neglected'),
  lastik: issue('Lastik takımı','maintenance',5800,3,6,'neglected'),
  akü: issue('Akü','maintenance',1850,1,3,'neglected'),
  debriyaj: issue('Debriyaj seti','maintenance',4350,5,7,'neglected'),
  grenaj: issue('Çizik veya kırık grenaj','accident',2400,3,5,'light',.025),
  manet: issue('Kırık manet','accident',780,1,2,'light',.006),
  ayna: issue('Kırık ayna','accident',1050,1,2,'light',.007),
  sinyal: issue('Kırık sinyal','accident',900,1,2,'light',.008),
  ayaklik: issue('Kırık ayaklık','accident',1250,2,3,'light',.011),
  depo: issue('Depo göçüğü','accident',5200,4,8,'moderate',.065),
  jant: issue('Eğilmiş jant','accident',6200,5,10,'moderate',.055),
  masa: issue('Eğilmiş ön maşa','accident',9800,8,15,'moderate',.095),
  radyator: issue('Radyatör hasarı','accident',6900,6,11,'moderate',.05),
  saseIslem: issue('Şase işlemli','accident',13400,11,22,'heavy',.19,'structure'),
  saseDegisim: issue('Şase değişmiş','accident',21600,18,32,'heavy',.28,'structure'),
  motor: issue('Motor bloğu hasarı','mechanical',15400,12,24,'heavy',.18),
  sanziman: issue('Şanzıman arızası','mechanical',11200,10,18,'moderate',.12),
  agir: issue('Ağır hasar onarımı','accident',19800,16,34,'heavy',.32,'structure'),
  pert: issue('Pert geçmişli araç restorasyonu','accident',27500,24,45,'totaled',.50,'structure'),
});

export const ISSUE_KIND_LABELS = Object.freeze({
  maintenance:'Bakım eksikleri', mechanical:'Mekanik arızalar', accident:'Kaza ve yapısal hasar',
});

export const DAMAGE_DISCOUNTS = Object.freeze({
  clean:Object.freeze([0,0]), neglected:Object.freeze([.05,.20]), light:Object.freeze([.10,.25]),
  moderate:Object.freeze([.20,.40]), heavy:Object.freeze([.40,.60]), totaled:Object.freeze([.50,.75]),
});

export const GRADE_LABELS = Object.freeze({
  clean:'Temiz', neglected:'Bakımsız', light:'Hafif hasarlı', moderate:'Orta hasarlı',
  heavy:'Ağır hasarlı', totaled:'Pert geçmişli',
});

export const SELLER_URGENCY = Object.freeze({
  urgent:Object.freeze({label:'Acil',range:[.69,.84]}),
  normal:Object.freeze({label:'Normal',range:[.87,1.03]}),
  patient:Object.freeze({label:'Acele etmiyor',range:[1.01,1.12]}),
});

const ranks = Object.keys(DAMAGE_DISCOUNTS);
const GRADE_RANK = Object.fromEntries(ranks.map((r,i)=>[r,i]));
const EMPTY_ISSUES = Object.freeze([]);
const clamp = (n,min,max) => Math.min(max,Math.max(min,n));
const roundMoney = n => Math.round(n * 100) / 100;
export const knownPart = code => Object.prototype.hasOwnProperty.call(PARTS,code);
export function activeIssues(bike) {
  const f = bike.faults;
  if (!f || !f.length) return EMPTY_ISSUES;
  if (f.length === 1) return knownPart(f[0]) ? [f[0]] : EMPTY_ISSUES;
  const out = [];
  const seen = new Set();
  for (let i = 0; i < f.length; i++) {
    const c = f[i];
    if (!seen.has(c) && knownPart(c)) { seen.add(c); out.push(c); }
  }
  return out;
}
export function historicalIssues(bike) {
  const dh = bike.damageHistory;
  const f = bike.faults;
  if ((!dh || !dh.length) && (!f || !f.length)) return EMPTY_ISSUES;
  const out = [];
  const seen = new Set();
  if (dh) for (let i = 0; i < dh.length; i++) {
    const c = dh[i];
    if (!seen.has(c) && knownPart(c) && PARTS[c].kind !== 'maintenance') { seen.add(c); out.push(c); }
  }
  if (f) for (let i = 0; i < f.length; i++) {
    const c = f[i];
    if (!seen.has(c) && knownPart(c) && PARTS[c].kind !== 'maintenance') { seen.add(c); out.push(c); }
  }
  return out;
}

function highestGrade(codes) {
  let best = 0;
  for (let i = 0; i < codes.length; i++) {
    const r = GRADE_RANK[PARTS[codes[i]].grade];
    if (r > best) best = r;
  }
  return ranks[best];
}

export function damageGrade(bike) {
  const faults = activeIssues(bike);
  const history = historicalIssues(bike);
  const grade = highestGrade([...faults,...history]);
  return grade === 'clean' && (bike.condition ?? 100) < 86 ? 'neglected' : grade;
}


export const INTERNAL_LABOR_HOURLY_RATE = 350;

export const PART_TIERS = Object.freeze({
  oem: Object.freeze({
    id: 'oem', label: 'Orijinal (OEM)', priceMult: 1.00, hoursMult: 1.00,
    gainMult: 1.00, lossMult: 1.00, failureRisk: 0.015, warrantyDays: 180, durabilityDays: 365,
  }),
  aftermarket: Object.freeze({
    id: 'aftermarket', label: 'Yan Sanayi', priceMult: 0.68, hoursMult: 1.05,
    gainMult: 0.90, lossMult: 1.00, failureRisk: 0.065, warrantyDays: 90, durabilityDays: 210,
  }),
  used: Object.freeze({
    id: 'used', label: 'Çıkma', priceMult: 0.42, hoursMult: 1.20,
    gainMult: 0.78, lossMult: 1.08, failureRisk: 0.140, warrantyDays: 30, durabilityDays: 90,
  }),
});

const OEM_ONLY_PARTS = new Set(['saseIslem', 'saseDegisim', 'agir', 'pert']);
const NO_USED_PARTS = new Set(['yag', 'fren', 'zincir', 'lastik', 'akü', 'debriyaj', 'jant', 'masa']);

export function allowedPartTiers(code) {
  if (OEM_ONLY_PARTS.has(code)) return ['oem'];
  if (NO_USED_PARTS.has(code)) return ['oem', 'aftermarket'];
  return ['oem', 'aftermarket', 'used'];
}

export function normalizePartTier(code, requestedTier = 'oem') {
  const allowed = allowedPartTiers(code);
  if (allowed.includes(requestedTier)) return requestedTier;
  if (requestedTier === 'used' && allowed.includes('aftermarket')) return 'aftermarket';
  return 'oem';
}

export function normalizePartSelections(bike, selection = 'oem') {
  const issues = activeIssues(bike);
  const out = {};
  const isString = typeof selection === 'string';
  const map = !isString && selection && typeof selection === 'object'
    ? (selection.parts && typeof selection.parts === 'object' ? selection.parts : selection)
    : null;
  const fallback = isString ? selection : (selection?.defaultTier ?? 'oem');
  for (const code of issues) {
    const req = map && typeof map[code] === 'string' ? map[code] : fallback;
    out[code] = normalizePartTier(code, req);
  }
  return out;
}

export function appendServiceHistory(bike, entry) {
  if (!bike || !entry) return;
  const list = Array.isArray(bike.serviceHistory) ? [...bike.serviceHistory] : [];
  list.push(entry);
  if (list.length > 20) list.splice(0, list.length - 20);
  bike.serviceHistory = list;
}

export function repairPartCost(bike,code,tier = 'oem') {
  const resolved = normalizePartTier(code, tier);
  const mult = PART_TIERS[resolved].priceMult;
  return Math.round(PARTS[code].cost * mult * (bike.serviceFactor ?? 1) * (bike.marketTerms?.parts ?? 1));
}

export function repairQuote(bike, selection = 'oem') {
  const partSelections = normalizePartSelections(bike, selection);
  let partsCost = 0;
  let hours = 0;
  let keepOk = 1;
  let warrantyDays = Infinity;
  let durabilityDays = Infinity;
  for (const code of activeIssues(bike)) {
    const tier = partSelections[code] ?? 'oem';
    const cfg = PART_TIERS[tier];
    partsCost += repairPartCost(bike, code, tier);
    hours += PARTS[code].hours * cfg.hoursMult;
    keepOk *= (1 - cfg.failureRisk);
    warrantyDays = Math.min(warrantyDays, cfg.warrantyDays);
    durabilityDays = Math.min(durabilityDays, cfg.durabilityDays);
  }
  hours = Math.round(hours * 100) / 100;
  const laborValue = Math.round(hours * INTERNAL_LABOR_HOURLY_RATE);
  return {
    cost: partsCost,
    partsCost,
    laborCost: 0,
    laborValue,
    hours,
    partSelections,
    failureRisk: Number((1 - keepOk).toFixed(4)),
    warrantyDays: Number.isFinite(warrantyDays) ? warrantyDays : 0,
    durabilityDays: Number.isFinite(durabilityDays) ? durabilityDays : 0,
  };
}

// Legacy value already includes model year and odometer. New cleanBase is year-adjusted only.
export function cleanValue(bike) {
  if (bike.cleanBase === undefined) return Math.round(bike.value);
  return Math.round(bike.cleanBase * (bike.marketTerms?.value ?? 1) * (1 - clamp(bike.km / 500000,0,.42)));
}

export function permanentDiscount(bike) {
  const history = historicalIssues(bike);
  if (!history.length) return 0;
  const groups = new Map();
  const recs = bike.damageRecords;
  for (let i = 0; i < history.length; i++) {
    const code = history[i];
    const {loss,group=code} = PARTS[code];
    let factor = 1;
    if (recs && recs.length) {
      let maxFactor = 0;
      let found = false;
      for (let j = 0; j < recs.length; j++) {
        const rec = recs[j];
        if (rec.codes.includes(code)) {
          const lf = rec.lossFactor ?? 1;
          if (!found || lf > maxFactor) { maxFactor = lf; found = true; }
        }
      }
      if (found) factor = maxFactor;
    }
    const prev = groups.get(group) ?? 0;
    const nextLoss = loss * factor;
    if (nextLoss > prev) groups.set(group, nextLoss);
  }
  let keep = 1;
  for (const loss of groups.values()) keep *= (1 - loss);
  return 1 - keep;
}

export function conditionBreakdown(bike) {
  const groups = {visual:0,mechanical:0,structural:0};
  const structural = new Set(['masa','jant','saseIslem','saseDegisim','agir','pert']);
  const visual = new Set(['grenaj','manet','ayna','sinyal','ayaklik','depo']);
  for (const code of activeIssues(bike)) {
    const group = structural.has(code) ? 'structural' : visual.has(code) ? 'visual' : 'mechanical';
    groups[group] += PARTS[code].gain;
  }
  const base = Math.min(100,(bike.condition ?? 100)+groups.visual+groups.mechanical+groups.structural);
  const residual = historicalIssues(bike).filter(code=>structural.has(code) && !bike.faults.includes(code))
    .reduce((max,code)=>Math.max(max,PARTS[code].loss*100),0);
  return {visual:clamp(base-groups.visual+(bike.cosmeticPresentation ? 12 : 0),0,100),
    mechanical:clamp(base-groups.mechanical,0,100),structural:clamp(Math.round(base-groups.structural-residual),0,100)};
}

export function roadValue(bike, preFaults, prePermanent) {
  const faults = preFaults ?? activeIssues(bike);
  let activeDiscount = 0;
  if (faults.length) {
    const grade = highestGrade(faults);
    const [low,high] = DAMAGE_DISCOUNTS[grade];
    let gain = 0;
    for (let i = 0; i < faults.length; i++) gain += PARTS[faults[i]].gain;
    activeDiscount = low + (high-low)*clamp(gain/50,0,1);
  }
  const wear = 1 - (bike.condition ?? 100) / 100;
  // A damaged bike's condition and active grade can describe the same loss.
  const permanent = prePermanent !== undefined ? prePermanent : permanentDiscount(bike);
  const discount = clamp(Math.max(wear,activeDiscount,permanent),0,.75);
  const proof = bike.documented ? Math.min(.02,Math.max(0,discount-permanent)) : 0;
  return Math.max(1,Math.round(cleanValue(bike) * (1-discount+proof)));
}

export function repairForecast(bike, selection = 'oem') {
  const fixed = activeIssues(bike);
  const partSelections = normalizePartSelections(bike, selection);
  const beforeCondition = bike.condition ?? 100;
  let cost = 0, hours = 0, gain = 0;
  for (let i = 0; i < fixed.length; i++) {
    const code = fixed[i];
    const tier = partSelections[code] ?? 'oem';
    const cfg = PART_TIERS[tier];
    cost += repairPartCost(bike, code, tier);
    hours += PARTS[code].hours * cfg.hoursMult;
    gain += PARTS[code].gain * cfg.gainMult;
  }
  hours = Math.round(hours * 100) / 100;
  const afterCondition = Math.min(100, Math.round(beforeCondition + gain));
  const perm = permanentDiscount(bike);
  const beforeValue = roadValue(bike, fixed, perm);
  const afterValue = fixed.length
    ? roadValue({...bike,condition:afterCondition,faults:EMPTY_ISSUES,damageHistory:historicalIssues(bike)}, EMPTY_ISSUES, perm)
    : beforeValue;
  return {cost,hours,fixed,beforeCondition,afterCondition,beforeValue,afterValue,partSelections};
}

export function completeRepair(bike,day,options = {}) {
  const selection = options?.partSelections ?? 'oem';
  const report = repairForecast(bike, selection);
  bike.damageHistory = historicalIssues(bike);
  bike.condition = report.afterCondition;
  bike.faults = [];
  bike.lastRepair = {...report,day};
}

export function listingForecast(bike,inspectionFee,shippingFee = 0) {
  const repair = repairForecast(bike);
  const total = roundMoney(bike.price + inspectionFee + repair.cost + shippingFee);
  return {...repair,total,profit:roundMoney(repair.afterValue-total)};
}

export function askingPrice(bike,random = Math.random) {
  const [low,high] = SELLER_URGENCY[bike.urgency].range;
  // Seller urgency is independent of damage. Current value already includes damage.
  return Math.max(3000,Math.round(roadValue(bike)*(low+(high-low)*random())/50)*50);
}
