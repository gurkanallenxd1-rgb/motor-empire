import { modelEngineSpec } from './model-engine-specs.mjs';
import { EXHAUST_CATALOG, exhaustById, oemExhaustTemplate } from './exhaust-catalog.mjs';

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
    if (part.id !== expectedOemId) {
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

export function installExhaustPart({ state, branch, bike, partUid, day = state?.day ?? 1, retainStock = true }) {
  ensurePartsState(state);
  if (!branch || !bike) throw new Error('Şube veya motosiklet eksik.');
  const inventory = ensureBranchPartsInventory(branch);
  const idx = inventory.findIndex(item => item.uid === partUid);
  if (idx === -1) throw new Error(`Parça şube stoğunda bulunamadı: ${partUid}`);

  const instance = inventory[idx];
  if (instance.installedOnBikeId && instance.installedOnBikeId !== bike.id) {
    throw new Error(`Parça (${partUid}) zaten başka bir motosiklete takılı.`);
  }

  const template = instance.systemType === 'original'
    ? oemExhaustTemplate(modelEngineSpec(bike.name, bike.year))
    : exhaustById(instance.partId);
  const fit = checkExhaustCompatibility(bike, template);
  if (!fit.compatible) throw new Error(fit.reason);

  // Detach existing mounted exhaust (or create real OEM inventory record for stock exhaust)
  const previous = bike.mods?.exhaust ?? null;
  if (previous) {
    if (previous.installedOnBikeId !== bike.id) throw new Error('Takılı egzoz kaydı tutarsız.');
    if (retainStock || previous.systemType !== 'original') {
      inventory.push({
        ...previous,
        installedOnBikeId: null,
      });
    }
  } else if (retainStock) {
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
  }

  // Consume from inventory and mount onto bike with its own independent condition/damage
  inventory.splice(idx, 1);
  const mounted = {
    ...instance,
    installedOnBikeId: bike.id,
    installedDay: day,
    requiresAdapter: fit.requiresAdapter,
    adapterType: fit.adapterType,
    legalityStatus: fit.legality.status,
  };

  bike.mods = {
    ...(bike.mods ?? {}),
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

  const inventory = ensureBranchPartsInventory(branch);
  const detached = { ...mounted, installedOnBikeId: null };
  inventory.push(detached);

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
    }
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
