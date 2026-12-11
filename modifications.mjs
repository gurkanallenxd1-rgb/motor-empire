import { modelEngineSpec } from './model-engine-specs.mjs';
import { EXHAUST_CATALOG, exhaustById, exhaustResaleBonus, oemExhaustTemplate, usedPartValue } from './exhaust-catalog.mjs';
export { exhaustResaleBonus, usedPartValue };
import { availableStaff, workshopRate } from './business.mjs?v=0.16.1';
import { shippingQuote, ISTANBUL } from './provinces.mjs?v=0.16.1';

const LOCKED_STAGES = new Set([
  'shipping',
  'rented',
  'listed',
  'claiming',
  'riding',
  'repairing',
  'internalRepair',
  'internalInspection',
  'modifying',
]);

let uidSeq = 0;

export function nextPartUid(prefix = 'part') {
  uidSeq += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidSeq.toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function evaluateStreetLegality(part, { country = 'TR', dbKillerInstalled = true, catalystInstalled = true } = {}) {
  if (!part?.streetLegal) return { status: 'unknown', reason: 'Homologasyon bilgisi yok.' };
  const baseStatus = part.streetLegal.countryRules?.[country] ?? part.streetLegal.status ?? 'unknown';
  if (baseStatus === 'race_only') {
    return { status: 'race_only', reason: part.streetLegal.note || 'Yalnızca pist/yarış kullanımı.' };
  }
  if (baseStatus === 'unknown') {
    return { status: 'unknown', reason: part.streetLegal.note || 'Yol onayı doğrulanmadı.' };
  }
  if (part.streetLegal.requiresDbKiller && !dbKillerInstalled) {
    return { status: 'race_only', reason: 'dB-killer söküldüğü için yol kullanımına uygun değil.' };
  }
  if (part.streetLegal.requiresCatalyst && !catalystInstalled) {
    return { status: 'race_only', reason: 'Katalizör iptal edildiği için yol kullanımına uygun değil.' };
  }
  return {
    status: baseStatus,
    reason: part.streetLegal.note || 'Yol kullanımına uygun.',
  };
}

export function checkExhaustCompatibility(bike, partOrId, options = {}) {
  const part = typeof partOrId === 'string' ? exhaustById(partOrId) : partOrId;
  if (!bike) return { compatible: false, reason: 'Motosiklet bulunamadı.' };
  if (!part) return { compatible: false, reason: 'Egzoz parçası bulunamadı.' };

  if (!options.ignoreStage && LOCKED_STAGES.has(bike.stage)) {
    return { compatible: false, reason: `Motosiklet '${bike.stage}' aşamasında olduğu için işlem yapılamaz.` };
  }

  const spec = modelEngineSpec(bike.name, bike.year);
  if (!spec) return { compatible: false, reason: 'Motosiklet teknik verisi bulunamadı.' };

  if (part.systemType === 'original') {
    const expectedOemId = `oem:${spec.modelId}:${spec.exhaustMount.code}`;
    const actualId = part.id ?? part.partId;
    if (actualId !== expectedOemId) {
      return { compatible: false, reason: 'Bu orijinal egzoz başka bir modele veya nesle ait.' };
    }
    return {
      compatible: true,
      requiresAdapter: false,
      adapterType: null,
      legality: evaluateStreetLegality(part, options),
      spec,
    };
  }

  if (part.systemType === 'universal') {
    const u = part.universalSpec;
    if (!u) return { compatible: false, reason: 'Üniversal montaj verisi eksik.' };
    if (u.excludedCategories?.includes(spec.category)) {
      return { compatible: false, reason: `${spec.category} sınıfı bu üniversal susturucuyla uyumsuz.` };
    }
    if (u.excludedSides?.includes(spec.visibleExhaustSide)) {
      return { compatible: false, reason: `Alt/gömülü (${spec.visibleExhaustSide}) egzoz çıkışına üniversal susturucu takılamaz.` };
    }
    if (!u.allowedJointTypes?.includes(spec.exhaustMount.jointType)) {
      return { compatible: false, reason: `Bağlantı tipi (${spec.exhaustMount.jointType}) uyumsuz.` };
    }
    if (spec.exhaustMount.diameterMm < u.minPipeDiameterMm || spec.exhaustMount.diameterMm > u.maxPipeDiameterMm) {
      return {
        compatible: false,
        reason: `Boru çapı (${spec.exhaustMount.diameterMm}mm) desteklenen ${u.minPipeDiameterMm}-${u.maxPipeDiameterMm}mm aralığı dışında.`,
      };
    }
    const requiresAdapter = spec.exhaustMount.diameterMm < u.requiresAdapterBelowMm;
    return {
      compatible: true,
      requiresAdapter,
      adapterType: requiresAdapter ? `${spec.exhaustMount.diameterMm}mm->${u.nativeInletMm}mm redüksiyon adaptörü` : null,
      legality: evaluateStreetLegality(part, options),
      spec,
    };
  }

  const match = (part.compatibleFitments ?? []).find(fit => {
    if (fit.modelId !== spec.modelId) return false;
    if (spec.year < fit.firstYear || spec.year > fit.lastYear) return false;
    if (fit.generation && fit.generation !== spec.generation) return false;
    return true;
  });

  if (!match) {
    return {
      compatible: false,
      reason: `${part.brand} ${part.productCode}, ${spec.modelName} ${spec.year} (${spec.generation}) ile uyumlu değil.`,
    };
  }

  return {
    compatible: true,
    requiresAdapter: false,
    adapterType: null,
    legality: evaluateStreetLegality(part, options),
    spec,
  };
}

export function compatibleExhaustsForBike(bike, { includeUniversal = true, verifiedOnly = false } = {}) {
  return EXHAUST_CATALOG.filter(part => {
    if (verifiedOnly && part.verificationStatus !== 'verified') return false;
    if (!includeUniversal && part.systemType === 'universal') return false;
    return checkExhaustCompatibility(bike, part, { ignoreStage: true }).compatible;
  });
}

// =========================================================================
// Stage 3: Pricing, Used Market, Shipping, Labor & Resale Valuation
// =========================================================================

export function usedPartsMarketForDay(day = 1) {
  const offers = [];
  const count = Math.min(6, EXHAUST_CATALOG.length);
  for (let i = 0; i < count; i++) {
    const idx = (day * 5 + i * 7) % EXHAUST_CATALOG.length;
    const part = EXHAUST_CATALOG[idx];
    const hash = Math.abs((day * 131 + i * 97) % 100);
    const condition = 62 + (hash % 31); // 62-92
    const damage = hash % 24; // 0-23
    const askPrice = Math.min(
      Math.round((part.buyPrice * 0.82) / 50) * 50,
      Math.max(usedPartValue(part, condition, damage), Math.round((usedPartValue(part, condition, damage) * 1.12) / 50) * 50)
    );
    offers.push({
      offerId: `used:${day}:${i}:${part.id}`,
      partId: part.id,
      part,
      isUsed: true,
      condition,
      damage,
      price: askPrice,
      sellerNote: damage > 12 ? 'Hafif sürtme/kullanım izi mevcut' : 'Temiz ikinci el parça',
    });
  }
  return offers;
}

export function filterStoreParts({
  brand = '',
  modelId = '',
  year = null,
  maxPrice = null,
  systemType = '',
  material = '',
  onlyCompatibleBike = null,
  includeUsed = true,
  day = 1,
} = {}) {
  const newItems = EXHAUST_CATALOG.map(part => ({
    offerId: `new:${part.id}`,
    partId: part.id,
    part,
    isUsed: false,
    condition: 100,
    damage: 0,
    price: part.buyPrice,
  }));
  const usedItems = includeUsed ? usedPartsMarketForDay(day) : [];
  const all = [...newItems, ...usedItems];

  return all.filter(item => {
    const p = item.part;
    if (brand && p.brand !== brand) return false;
    if (systemType && p.systemType !== systemType) return false;
    if (material && p.material !== material) return false;
    if (maxPrice !== null && maxPrice > 0 && item.price > maxPrice) return false;
    if (onlyCompatibleBike) {
      if (!checkExhaustCompatibility(onlyCompatibleBike, p, { ignoreStage: true }).compatible) return false;
    } else if (modelId) {
      const targetYear = Number.isInteger(year) ? year : undefined;
      if (p.systemType === 'universal') {
        const spec = modelEngineSpec(modelId, targetYear);
        if (!spec) return false;
        if (!checkExhaustCompatibility({ name: spec.modelName, year: spec.year, stage: 'ready' }, p, { ignoreStage: true }).compatible) return false;
      } else {
        const fits = (p.compatibleFitments ?? []).some(f =>
          f.modelId === modelId && (targetYear === undefined || (targetYear >= f.firstYear && targetYear <= f.lastYear))
        );
        if (!fits) return false;
      }
    }
    return true;
  });
}

export function partShippingQuote(part, branch, { isUsed = false } = {}) {
  const province = branch?.province ?? ISTANBUL;
  const quote = shippingQuote(ISTANBUL, province);
  const weight = part?.weightKg ?? 2.2;
  const baseFee = isUsed ? 180 : 280;
  const distanceFee = Math.round((quote.km ?? 0) * 0.35);
  const weightFee = Math.round(weight * 45);
  const shippingFee = Math.round((baseFee + distanceFee + weightFee) / 10) * 10;
  const deliveryDays = isUsed ? (quote.km > 400 ? 2 : 1) : (quote.km > 500 ? 3 : 2);
  return { shippingFee, deliveryDays };
}

export function exhaustInstallQuote(bike, part, branch) {
  const baseMin = part?.installMinutes ?? 45;
  const staff = branch ? availableStaff(branch) : [];
  const hasMaster = staff.some(w => w.role === 'master');
  const rate = branch ? workshopRate(branch, 'internalRepair') : 0;
  const speedFactor = hasMaster && rate > 0 ? Math.max(0.85, Math.min(1.6, rate / 95)) : 0.9;
  const durationMin = Math.max(15, Math.round(baseMin / speedFactor));
  const baseHourly = hasMaster ? 550 : 850; // Internal master is cheaper than external shop
  const complexity = part?.systemType === 'full_system' ? 1.35 : part?.systemType === 'universal' ? 1.2 : 1.0;
  const laborCost = Math.max(250, Math.round(((durationMin / 60) * baseHourly * complexity) / 50) * 50);
  const workerName = staff.find(w => w.role === 'master')?.name ?? 'Dış Atölye Ustası';
  return { durationMin, laborCost, hasMaster, workerName };
}


// =========================================================================
// Physical Part Inventory, Orders & Atomic State Transitions
// =========================================================================

export function createPartInstance(partOrId, {
  uid = nextPartUid(),
  condition = 100,
  damage = 0,
  source = 'new',
  originBikeId = null,
  boughtPrice = 0,
} = {}) {
  const part = typeof partOrId === 'string' ? exhaustById(partOrId) : partOrId;
  if (!part) throw new Error(`Bilinmeyen parça: ${partOrId}`);
  return {
    uid,
    partId: part.id,
    brand: part.brand,
    productName: part.productName,
    productCode: part.productCode,
    systemType: part.systemType,
    material: part.material,
    condition: Math.max(0, Math.min(100, Math.round(condition))),
    damage: Math.max(0, Math.min(100, Math.round(damage))),
    source,
    originBikeId,
    boughtPrice,
    installedOnBikeId: null,
  };
}

export function ensureBranchPartsInventory(branch) {
  if (!branch) return [];
  if (!Array.isArray(branch.partsInventory)) branch.partsInventory = [];
  return branch.partsInventory;
}

export function ensurePartsState(state) {
  if (!state) return state;
  if (!Array.isArray(state.partOrders)) state.partOrders = [];
  for (const branch of state.branches ?? []) ensureBranchPartsInventory(branch);
  return state;
}

export function createPartOrder({ state, branch, part, isUsed = false, condition = 100, damage = 0, boughtPrice, shippingFee, deliveryDays, orderedDay }) {
  ensurePartsState(state);
  const instance = createPartInstance(part, {
    condition,
    damage,
    source: isUsed ? 'used_market' : 'new',
    boughtPrice,
  });
  const etaDay = (orderedDay ?? state.day ?? 1) + Math.max(1, deliveryDays);
  const order = {
    id: nextPartUid('ord'),
    branchId: branch.id,
    orderedDay: orderedDay ?? state.day ?? 1,
    etaDay,
    shippingFee,
    partInstance: instance,
  };
  state.partOrders.push(order);
  return order;
}

export function deliverDuePartOrders(state, currentDay) {
  ensurePartsState(state);
  if (!state.partOrders.length) return 0;
  const remaining = [];
  let delivered = 0;
  for (const order of state.partOrders) {
    if (currentDay >= order.etaDay) {
      const branch = (state.branches ?? []).find(b => b.id === order.branchId) ?? state.branches?.[0];
      if (branch) {
        ensureBranchPartsInventory(branch).push(order.partInstance);
        delivered += 1;
      } else {
        remaining.push(order);
      }
    } else {
      remaining.push(order);
    }
  }
  state.partOrders = remaining;
  return delivered;
}

function hasExistingOemForBike(state, bikeId) {
  if (!bikeId) return false;
  const isBikeOem = item => item && item.systemType === 'original' && item.originBikeId === bikeId;
  for (const b of state?.branches ?? []) {
    if ((b.partsInventory ?? []).some(isBikeOem)) return true;
    for (const g of b.garage ?? []) {
      if (isBikeOem(g.mods?.exhaust)) return true;
      if (g.stage === 'modifying' && isBikeOem(g.modJob?.pendingPart)) return true;
    }
  }
  if ((state?.partOrders ?? []).some(o => isBikeOem(o.partInstance))) return true;
  return false;
}

function isPartMountedAnywhere(state, uid, ignoreBikeId = null) {
  if (!uid) return false;
  for (const b of state?.branches ?? []) {
    for (const g of b.garage ?? []) {
      if (g.id === ignoreBikeId) continue;
      if (g.mods?.exhaust?.uid === uid) return true;
      if (g.stage === 'modifying' && g.modJob?.pendingPart?.uid === uid) return true;
    }
  }
  return false;
}

export function installExhaustPart({ state, branch, bike, partUid, day = state?.day ?? 1, retainStock = true }) {
  ensurePartsState(state);
  if (!branch || !bike) throw new Error('Şube veya motosiklet eksik.');
  const inventory = ensureBranchPartsInventory(branch);
  const idx = inventory.findIndex(item => item.uid === partUid);
  if (idx === -1) throw new Error(`Parça şube stoğunda bulunamadı: ${partUid}`);

  const instance = inventory[idx];
  if (
    (instance.installedOnBikeId && instance.installedOnBikeId !== bike.id)
    || isPartMountedAnywhere(state, partUid, bike.id)
  ) {
    throw new Error(`Parça (${partUid}) zaten başka bir motosiklete takılı.`);
  }

  const template = instance.systemType === 'original'
    ? oemExhaustTemplate(modelEngineSpec(bike.name, bike.year))
    : exhaustById(instance.partId);
  const fit = checkExhaustCompatibility(bike, template, { ignoreStage: bike.stage === 'modifying' });
  if (!fit.compatible) throw new Error(fit.reason);

  const previous = bike.mods?.exhaust ?? null;
  let oemSpawned = Boolean(bike.mods?.oemSpawned);
  if (previous) {
    if (previous.installedOnBikeId !== bike.id) throw new Error('Takılı egzoz kaydı tutarsız.');
    if (typeof previous.costAddedToBike === 'number' && previous.costAddedToBike > 0) {
      bike.spent = Math.max(0, (bike.spent ?? 0) - previous.costAddedToBike);
    }
    if (retainStock || previous.systemType !== 'original') {
      const { costAddedToBike, installedDay, requiresAdapter, adapterType, legalityStatus, ...cleanPrev } = previous;
      if (!inventory.some(item => item.uid === cleanPrev.uid)) {
        inventory.push({
          ...cleanPrev,
          installedOnBikeId: null,
        });
      }
    }
  } else if (retainStock && !oemSpawned && !hasExistingOemForBike(state, bike.id)) {
    const oem = oemExhaustTemplate(fit.spec);
    const bikeHadExhaustFault = Array.isArray(bike.faults) && bike.faults.includes('exhaust');
    const stockRecord = createPartInstance(oem, {
      condition: bikeHadExhaustFault ? Math.min(60, bike.condition ?? 80) : (bike.condition ?? 90),
      damage: bikeHadExhaustFault ? 40 : 0,
      source: 'stock_removed',
      originBikeId: bike.id,
      boughtPrice: 0,
    });
    inventory.push(stockRecord);
    oemSpawned = true;
  }

  inventory.splice(idx, 1);
  const costAddedToBike = instance.boughtPrice ?? 0;
  if (costAddedToBike > 0) bike.spent = (bike.spent ?? 0) + costAddedToBike;

  const mounted = {
    ...instance,
    installedOnBikeId: bike.id,
    installedDay: day,
    costAddedToBike,
    requiresAdapter: fit.requiresAdapter,
    adapterType: fit.adapterType,
    legalityStatus: fit.legality.status,
  };

  bike.mods = {
    ...(bike.mods ?? {}),
    oemSpawned: oemSpawned || mounted.systemType === 'original',
    exhaust: mounted,
    history: [
      ...(bike.mods?.history ?? []),
      { day, action: 'install', partId: mounted.partId, uid: mounted.uid, systemType: mounted.systemType },
    ],
  };
  return mounted;
}

export function removeExhaustPart({ state, branch, bike, day = state?.day ?? 1 }) {
  ensurePartsState(state);
  if (!branch || !bike) throw new Error('Şube veya motosiklet eksik.');
  const mounted = bike.mods?.exhaust;
  if (!mounted) throw new Error('Motosiklette sökülecek modifiye egzoz yok.');

  if (typeof mounted.costAddedToBike === 'number' && mounted.costAddedToBike > 0) {
    bike.spent = Math.max(0, (bike.spent ?? 0) - mounted.costAddedToBike);
  }

  const inventory = ensureBranchPartsInventory(branch);
  const { costAddedToBike, installedDay, requiresAdapter, adapterType, legalityStatus, ...clean } = mounted;
  const detached = { ...clean, installedOnBikeId: null };
  if (!inventory.some(item => item.uid === detached.uid)) {
    inventory.push(detached);
  }

  bike.mods = {
    ...bike.mods,
    exhaust: null,
    history: [
      ...(bike.mods?.history ?? []),
      { day, action: 'remove', partId: detached.partId, uid: detached.uid, systemType: detached.systemType },
    ],
  };
  return detached;
}

export function transferBranchPart({ state, fromBranch, toBranch, partUid }) {
  ensurePartsState(state);
  if (!fromBranch || !toBranch) throw new Error('Kaynak veya hedef şube eksik.');
  if (fromBranch.id === toBranch.id) throw new Error('Aynı şubeye transfer yapılamaz.');
  const src = ensureBranchPartsInventory(fromBranch);
  const dst = ensureBranchPartsInventory(toBranch);
  const idx = src.findIndex(item => item.uid === partUid);
  if (idx === -1) throw new Error(`Transfer edilecek parça kaynak şubede yok: ${partUid}`);
  const item = src[idx];
  if (item.installedOnBikeId) throw new Error('Motosiklete takılı parça doğrudan transfer edilemez.');
  src.splice(idx, 1);
  dst.push(item);
  return item;
}

export function advanceModJobs(state, elapsedMinutes, onComplete = null) {
  if (!elapsedMinutes || elapsedMinutes <= 0) return 0;
  let completed = 0;
  for (const branch of state?.branches ?? []) {
    for (const bike of branch.garage ?? []) {
      if (bike.stage !== 'modifying' || !bike.modJob) continue;
      bike.modJob.remainingMin = Math.max(0, bike.modJob.remainingMin - elapsedMinutes);
      if (bike.modJob.remainingMin <= 0) {
        const job = bike.modJob;
        if (job.action === 'install' && job.pendingPart) {
          const inv = ensureBranchPartsInventory(branch);
          if (!inv.some(item => item.uid === job.pendingPart.uid)) inv.push(job.pendingPart);
          installExhaustPart({
            state,
            branch,
            bike,
            partUid: job.pendingPart.uid,
            day: state.day,
            retainStock: job.retainStock ?? true,
          });
        } else if (job.action === 'remove') {
          removeExhaustPart({ state, branch, bike, day: state.day });
        }
        bike.stage = job.returnStage ?? 'ready';
        delete bike.modJob;
        completed += 1;
        if (typeof onComplete === 'function') onComplete(branch, bike, job);
      }
    }
  }
  return completed;
}

export function validatePartsIntegrity(state) {
  const seen = new Map();
  const duplicateUids = [];
  const invalidMounts = [];

  const register = (item, location) => {
    if (!item?.uid) return;
    if (seen.has(item.uid)) duplicateUids.push({ uid: item.uid, first: seen.get(item.uid), second: location });
    else seen.set(item.uid, location);
  };

  for (const branch of state?.branches ?? []) {
    for (const item of branch.partsInventory ?? []) {
      if (item.installedOnBikeId !== null && item.installedOnBikeId !== undefined) {
        invalidMounts.push({ uid: item.uid, reason: 'inventory_item_marked_installed' });
      }
      register(item, `branch:${branch.id}`);
    }
    for (const bike of branch.garage ?? []) {
      const ex = bike.mods?.exhaust;
      if (ex) {
        if (ex.installedOnBikeId !== bike.id) {
          invalidMounts.push({ uid: ex.uid, reason: 'mounted_bike_id_mismatch' });
        }
        register(ex, `bike:${bike.id}`);
      }
      if (bike.stage === 'modifying' && bike.modJob?.pendingPart) {
        register(bike.modJob.pendingPart, `modJob:${bike.id}`);
      }
    }
  }

  for (const order of state?.partOrders ?? []) {
    if (order.partInstance) register(order.partInstance, `order:${order.id}`);
  }

  for (const sale of state?.sales ?? []) {
    const ex = sale.mods?.exhaust;
    if (ex) register(ex, `sale:${sale.id ?? sale.day}`);
  }

  return {
    valid: duplicateUids.length === 0 && invalidMounts.length === 0,
    duplicateUids,
    invalidMounts,
    totalTrackedParts: seen.size,
  };
}

export function validPartInstance(item) {
  return Boolean(
    item
    && typeof item.uid === 'string' && item.uid.length > 0
    && typeof item.partId === 'string' && item.partId.length > 0
    && Number.isFinite(item.condition) && item.condition >= 0 && item.condition <= 100
    && Number.isFinite(item.damage) && item.damage >= 0 && item.damage <= 100
  );
}

export function validBikeMods(mods) {
  if (mods === undefined || mods === null) return true;
  if (typeof mods !== 'object') return false;
  if (mods.exhaust !== undefined && mods.exhaust !== null && !validPartInstance(mods.exhaust)) return false;
  if (mods.history !== undefined && !Array.isArray(mods.history)) return false;
  return true;
}
