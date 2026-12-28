import { catalog, modelOf } from './bikes.mjs?v=0.27-34';
import { watchSprite } from './sprite-display.mjs?v=0.27-34';

export const MODULE_CACHE_KEY = '0.27-34';
export const SHOWROOM_SCHEMA_VERSION = 1;
export const SHOWROOM_ASSET_BASE = './assets/showroom/';
export const MAX_VISIBLE_BIKES = 18;
export const MAX_BRANCH_STOCK = 120;
export const DEFAULT_WHEEL_ANCHOR = Object.freeze([0.5, 0.86]);
export const MIN_TOUCH_TARGET_CSS_PX = 44;
export const DRAG_THRESHOLD_CSS_PX = 8;
export const TARGET_FPS = 60;
export const MIN_ACCEPTABLE_FPS = 30;
export const MAX_WARM_OPEN_MS = 350;
export const MAX_EXTRA_MEMORY_BYTES = 65 * 1024 * 1024;

export const DEALERSHIP_EVENTS = Object.freeze({
  STATUS_CHANGED: 'DEALERSHIP_STATUS_CHANGED',
  ENDED: 'DEALERSHIP_ENDED',
});

export const BODY_CLASS_SCALE = Object.freeze({
  compact: 0.94,
  standard: 1.0,
  wide: 1.08,
});

export const OPERATIONAL_ZONES = Object.freeze({
  Z_HERO: Object.freeze({
    id: 'Z_HERO',
    role: 'flagship_hero',
    label: 'Merkez Ada',
    interactive: true,
    allowBrandOverride: false,
  }),
  Z_DELIVERY: Object.freeze({
    id: 'Z_DELIVERY',
    role: 'delivery_bay',
    label: 'Teslimat Alanı',
    interactive: true,
    allowBrandOverride: false,
  }),
});

export const BRAND_CATALOG_MAP = Object.freeze(
  Object.fromEntries(
    [...new Set(catalog.map((b) => b.brand))].map((brand) => {
      const slug = brand.toLowerCase().replace(/\s+/g, '-');
      return [
        brand,
        Object.freeze({
          brand,
          slug,
          emblemAsset: `03_brands/brand_${slug}.webp`,
        }),
      ];
    }),
  ),
);

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function resolveWheelAnchor(bike) {
  const anchor = bike?.wheelAnchorOverride;
  if (Array.isArray(anchor) && anchor.length === 2 && Number.isFinite(anchor[0]) && Number.isFinite(anchor[1])) {
    return [clamp(anchor[0], 0.1, 0.9), clamp(anchor[1], 0.5, 0.98)];
  }
  return DEFAULT_WHEEL_ANCHOR;
}

export function resolveBodyClassScale(bike) {
  return BODY_CLASS_SCALE[bike?.bodyClass] ?? BODY_CLASS_SCALE.standard;
}

function inferBodyClass(vehicle) {
  if (vehicle?.bodyClass) return vehicle.bodyClass;
  const m = modelOf({ name: vehicle?.name }) ?? catalog.find((item) => item.id === vehicle?.modelId);
  if (!m) return 'standard';
  if (m.category === 'cruiser') return 'wide';
  if (m.category === 'scooter') return 'compact';
  return 'standard';
}

export function resolveBrandZoneVisual(brandZone, brandThemes = {}) {
  if (!brandZone) return null;
  if (OPERATIONAL_ZONES[brandZone.zoneId]) {
    return {
      zoneId: brandZone.zoneId,
      operational: OPERATIONAL_ZONES[brandZone.zoneId],
      visible: true,
      opacity: 1,
      emblemAsset: null,
      badgeAsset: null,
    };
  }
  const status = brandZone.contractStatus ?? 'none';
  // 'terminated', 'expired', 'eligible', 'submitted', 'rejected', 'approved', 'none', or unknown neutralize brand decor
  if (!brandZone.brandId || (status !== 'active' && status !== 'suspended')) {
    return { zoneId: brandZone.zoneId, operational: null, visible: false, opacity: 0, emblemAsset: null, badgeAsset: null };
  }
  const catalogEntry = BRAND_CATALOG_MAP[brandZone.brandId];
  const theme = brandThemes[brandZone.brandId];
  const emblemAsset = theme?.emblemAsset ?? catalogEntry?.emblemAsset ?? null;
  if (status === 'suspended') {
    return {
      zoneId: brandZone.zoneId,
      brandId: brandZone.brandId,
      accentColor: theme?.accentColor ?? '#f59e0b',
      operational: null,
      visible: Boolean(emblemAsset),
      opacity: 0.55,
      emblemAsset,
      badgeAsset: '04_markers/suspended_badge.webp',
    };
  }
  return {
    zoneId: brandZone.zoneId,
    brandId: brandZone.brandId,
    accentColor: theme?.accentColor ?? '#ff7a1a',
    operational: null,
    visible: Boolean(emblemAsset),
    opacity: 1.0,
    emblemAsset,
    badgeAsset: null,
  };
}

// Read-only adapter for Business A3.4 getShowroomSnapshot(branch)
export function adaptShowroomSnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return null;
  const branchId = snapshot.branchId ?? 1;
  const revision = snapshot.revision ?? 0;
  const vehiclesById = new Map((snapshot.vehicles ?? []).map((v) => [v.vehicleId, v]));
  const contractsByBrand = new Map((snapshot.contracts ?? []).map((c) => [c.brandId, c]));

  const slots = [];
  const displaySlots = Array.isArray(snapshot.displaySlots) ? snapshot.displaySlots : [];
  for (let i = 0; i < displaySlots.length; i++) {
    const vehicleId = displaySlots[i];
    const v = vehicleId ? vehiclesById.get(vehicleId) ?? null : null;
    const slotId = `S${i + 1}`;
    slots.push({
      slotId,
      slotKey: `${branchId}:${slotId}`,
      kind: 'display',
      vehicleId: vehicleId ?? null,
      bike: v ? {
        bikeId: v.vehicleId,
        vehicleId: v.vehicleId,
        modelId: v.modelId,
        brand: v.brandId,
        brandId: v.brandId,
        year: v.modelYear,
        color:v.color,
        modelYear: v.modelYear,
        name: v.name,
        ownerType: v.ownerType,
        branchId: v.branchId,
        economySlotId: v.slotId,
        stage: v.stage,pdiStatus:v.pdiStatus,
        location: v.location,
        bodyClass: inferBodyClass(v),
        wheelAnchorOverride: null,
        reservation: 'none',
      } : null,
    });
  }

  const deliverySlots = Array.isArray(snapshot.deliverySlots) ? snapshot.deliverySlots : [];
  for (let d = 0; d < deliverySlots.length; d++) {
    const vehicleId = deliverySlots[d];
    const v = vehicleId ? vehiclesById.get(vehicleId) ?? null : null;
    const slotId = `D${d + 1}`;
    slots.push({
      slotId,
      slotKey: `${branchId}:${slotId}`,
      kind: 'delivery',
      vehicleId: vehicleId ?? null,
      bike: v ? {
        bikeId: v.vehicleId,
        vehicleId: v.vehicleId,
        modelId: v.modelId,
        brand: v.brandId,
        brandId: v.brandId,
        year: v.modelYear,
        color:v.color,
        modelYear: v.modelYear,
        name: v.name,
        ownerType: v.ownerType,
        branchId: v.branchId,
        economySlotId: v.slotId,
        stage: v.stage,pdiStatus:v.pdiStatus,
        location: v.location,
        bodyClass: inferBodyClass(v),
        wheelAnchorOverride: null,
        reservation: 'delivery',
      } : null,
    });
  }

  const brandZones = (snapshot.brandZones ?? []).map((bz, idx) => {
    const manifestZoneId = bz.zoneId?.startsWith('Z') ? bz.zoneId : `Z${idx + 1}`;
    const contract = bz.brandId ? contractsByBrand.get(bz.brandId) ?? null : null;
    return {
      zoneId: manifestZoneId,
      economyZoneId: bz.zoneId,
      brandId: bz.brandId ?? null,
      contractId: contract?.contractId ?? null,
      contractStatus: contract?.status ?? 'none',
    };
  });

  const occupiedStock = Math.max(0, Number(snapshot.occupiedStock ?? 0));
  const placedCount = slots.filter((s) => s.bike !== null).length;

  return Object.freeze({
    schemaVersion: snapshot.schemaVersion ?? SHOWROOM_SCHEMA_VERSION,
    branchId,
    revision,
    branchTier: snapshot.branchTier ?? 1,
    showroomLevel: clamp(Number(snapshot.showroomLevel) || 1, 1, 5),
    warehouseLevel: clamp(Number(snapshot.warehouseLevel) || 0, 0, 5),
    workshopLevel: clamp(Number(snapshot.workshopLevel) || 1, 1, 5),
    capacities: {
      display: snapshot.displayCapacity ?? displaySlots.length,
      delivery: snapshot.deliveryCapacity ?? deliverySlots.length,
      baseStockCapacity: snapshot.baseStockCapacity ?? 0,
      extraStockCapacity: snapshot.extraStockCapacity ?? 0,
      totalStockCapacity: snapshot.totalStockCapacity ?? 0,
      occupiedStock,
      incomingReservations: snapshot.incomingReservations ?? 0,
      availableStockSlots: snapshot.availableStockSlots ?? 0,
      depotOverflowCount: Math.max(0, occupiedStock - placedCount),
    },
    brandZoneRange: snapshot.brandZoneRange ?? [1, 1],
    slots,
    brandZones,
    staff: snapshot.staff,
    contracts: snapshot.contracts ?? [],
    reservations: snapshot.reservations ?? [],
  });
}

function normalizeViewModel(input) {
  if (!input) return null;
  if (Array.isArray(input.displaySlots) || Array.isArray(input.vehicles) || input.occupiedStock !== undefined) {
    return adaptShowroomSnapshot(input);
  }
  return input;
}

export function selectVisibleShowroomSlots(viewModelOrSnapshot, levelManifest) {
  const vm = normalizeViewModel(viewModelOrSnapshot);
  const manifestSlots = Array.isArray(levelManifest?.slots) ? levelManifest.slots : [];
  const branchId = vm?.branchId ?? 1;
  const inputSlots = Array.isArray(vm?.slots) ? vm.slots : [];
  const bySlotId = new Map();
  for (const s of inputSlots) {
    if (s?.slotId) bySlotId.set(s.slotId, s);
  }

  const displayCap = Math.min(MAX_VISIBLE_BIKES, vm?.capacities?.display ?? manifestSlots.filter((s) => s.kind === 'display').length);
  const deliveryCap = Math.min(2, vm?.capacities?.delivery ?? manifestSlots.filter((s) => s.kind === 'delivery').length);

  const visible = [];
  let dispUsed = 0;
  let delivUsed = 0;
  for (const mSlot of manifestSlots) {
    if (visible.length >= MAX_VISIBLE_BIKES) break;
    if (mSlot.kind === 'display' && dispUsed >= displayCap) continue;
    if (mSlot.kind === 'delivery' && delivUsed >= deliveryCap) continue;
    if (mSlot.kind === 'display') dispUsed++;
    else if (mSlot.kind === 'delivery') delivUsed++;

    const stateSlot = bySlotId.get(mSlot.slotId) ?? null;
    const bike = stateSlot?.bike ?? null;
    visible.push({
      ...mSlot,
      slotKey: stateSlot?.slotKey ?? `${branchId}:${mSlot.slotId}`,
      vehicleId: stateSlot?.vehicleId ?? bike?.vehicleId ?? bike?.bikeId ?? null,
      reservation: bike?.reservation ?? 'none',
      bike,
      operationalZone: OPERATIONAL_ZONES[mSlot.zoneId] ?? null,
    });
  }

  const occupiedStock = Math.max(0, Number(vm?.capacities?.occupiedStock ?? 0));
  const placedCount = visible.filter((s) => s.bike !== null).length;
  return {
    branchId,
    revision: vm?.revision ?? 0,
    slots: visible,
    placedCount,
    occupiedStock,
    totalStockCapacity: vm?.capacities?.totalStockCapacity ?? MAX_BRANCH_STOCK,
    depotOverflowCount: Math.max(0, occupiedStock - placedCount),
  };
}

export function applyDealerEventToViewModel(viewModelOrSnapshot, event) {
  const vm = normalizeViewModel(viewModelOrSnapshot);
  if (!vm || !event || event.branchId !== vm.branchId) return { viewModel: vm, refreshRequired: false };
  const isDealershipEvent = event.type === DEALERSHIP_EVENTS.STATUS_CHANGED || event.type === DEALERSHIP_EVENTS.ENDED;
  if (!isDealershipEvent) {
    return { viewModel: vm, refreshRequired: (event.revision ?? 0) > (vm.revision ?? 0) };
  }

  const nextStatus = event.type === DEALERSHIP_EVENTS.ENDED ? (event.status ?? 'terminated') : event.status;
  const brandZones = (vm.brandZones ?? []).map((bz) =>
    bz.brandId === event.brandId
      ? { ...bz, contractId: event.contractId ?? bz.contractId, contractStatus: nextStatus }
      : bz,
  );
  const contracts = (vm.contracts ?? []).map((c) =>
    c.brandId === event.brandId
      ? { ...c, contractId: event.contractId ?? c.contractId, status: nextStatus }
      : c,
  );
  return {
    viewModel: { ...vm, revision: Math.max(vm.revision ?? 0, event.revision ?? 0), brandZones, contracts },
    refreshRequired: (event.revision ?? 0) > (vm.revision ?? 0) + 1,
  };
}

// Uniform coverScale avoids any aspect distortion and prevents letterbox gaps on vertical screens.
export function computeCoverScale(canvasWidth, canvasHeight) {
  const cw = Math.max(1, Number(canvasWidth) || 390);
  const ch = Math.max(1, Number(canvasHeight) || 844);
  return Math.max(cw / 1920, ch / 1080);
}

export function computeCameraBounds(cam, viewport = {}) {
  const vw = Math.max(1, Number(viewport.canvasWidth ?? viewport.width) || 390);
  const vh = Math.max(1, Number(viewport.canvasHeight ?? viewport.height) || 844);
  const coverScale = cam.overview ? Math.min(vw / 1840, vh / 1020)*(cam.immersive?(vw<vh?1.75:1.13):1) : computeCoverScale(vw, vh);

  const targetZoom = clamp(Number(cam.targetZoom ?? cam.zoom) || 1, 1.0, 2.4);
  const targetEff = coverScale * targetZoom;
  const targetHalfW = Math.min(960, (vw * 0.5) / targetEff);
  const targetHalfH = Math.min(540, (vh * 0.5) / targetEff);
  const targetX = clamp(Number(cam.targetX ?? cam.x) || 960, targetHalfW, 1920 - targetHalfW);
  const targetY = clamp(Number(cam.targetY ?? cam.y) || 540, targetHalfH, 1080 - targetHalfH);

  const zoom = clamp(Number(cam.zoom) || targetZoom, 1.0, 2.4);
  const eff = coverScale * zoom;
  const halfW = Math.min(960, (vw * 0.5) / eff);
  const halfH = Math.min(540, (vh * 0.5) / eff);
  const x = clamp(Number(cam.x) || targetX, halfW, 1920 - halfW);
  const y = clamp(Number(cam.y) || targetY, halfH, 1080 - halfH);

  return {
    coverScale,
    effectiveScale: eff,
    zoom,
    targetZoom,
    halfW,
    halfH,
    targetX,
    targetY,
    x,
    y,
  };
}

export function screenToScene(clientX, clientY, rect, canvasWidth, canvasHeight, cam) {
  const cssW = Math.max(1, Number(rect?.width) || canvasWidth || 390);
  const cssH = Math.max(1, Number(rect?.height) || canvasHeight || 844);
  const dprX = canvasWidth / cssW;
  const dprY = canvasHeight / cssH;
  const bounds = computeCameraBounds(cam, { canvasWidth, canvasHeight });
  const canvasX = (clientX - (rect?.left ?? 0)) * dprX;
  const canvasY = (clientY - (rect?.top ?? 0)) * dprY;
  return {
    sceneX: (canvasX - canvasWidth * 0.5) / bounds.effectiveScale + bounds.x,
    sceneY: (canvasY - canvasHeight * 0.5) / bounds.effectiveScale + bounds.y,
    effectiveScale: bounds.effectiveScale,
    dprX,
  };
}

export function depthSortDrawables(slots = [], staff = [], customers = []) {
  const list = [];
  for (const s of slots) {
    if (!s.bike) continue;
    list.push({ type: 'bike', depthY: s.depthY ?? s.y, data: s });
  }
  for (const st of staff) {
    list.push({ type: 'staff', depthY: st.y, data: st });
  }
  for (const cu of customers) {
    list.push({ type: 'customer', depthY: cu.y, data: cu });
  }
  return list.sort((a, b) => a.depthY - b.depthY);
}

export function hitTestShowroom(sceneX, sceneY, slots = [], zones = [], viewport = { width: 390, height: 844, canvasWidth: 390, canvasHeight: 844 }, cam = { zoom: 1 }) {
  const cssW = Math.max(1, Number(viewport.width) || 390);
  const canvasW = Math.max(1, Number(viewport.canvasWidth) || cssW);
  const canvasH = Math.max(1, Number(viewport.canvasHeight) || Number(viewport.height) || 844);
  const dpr = canvasW / cssW;
  const bounds = computeCameraBounds(cam, { canvasWidth: canvasW, canvasHeight: canvasH });
  const hitRadiusScene = ((MIN_TOUCH_TARGET_CSS_PX * 0.5) * dpr) / bounds.effectiveScale;

  const near = zones.map(zone=>({zone,dist:Math.hypot(sceneX-zone.x,sceneY-zone.y)}))
    .filter(({zone,dist})=>dist<=hitRadiusScene || (Math.abs(sceneX-zone.x)<=zone.w/2 && Math.abs(sceneY-zone.y)<=zone.h/2))
    .sort((a,b)=>a.dist-b.dist)[0];
  const slotHits = [];
  for (const s of slots) {
    if (!s.bike) continue;
    const anchor = resolveWheelAnchor(s.bike);
    const bodyScale = resolveBodyClassScale(s.bike);
    const bikeH = 480 * (s.scale ?? 0.18) * bodyScale;
    const centerY = s.y - bikeH * (anchor[1] - 0.5);
    const dist = Math.hypot(sceneX - s.x, sceneY - centerY);
    if (dist <= hitRadiusScene || (Math.abs(sceneX-s.x)<bikeH*.59 && Math.abs(sceneY-centerY)<bikeH*.42)) {
      slotHits.push({ slot: s, dist, depthY: s.depthY ?? s.y });
    }
  }
  slotHits.sort((a, b) => a.dist - b.dist || b.depthY - a.depthY);

  if(near && (!slotHits.length || near.dist<slotHits[0].dist))
    return {kind:'zone',primary:near.zone,alternatives:[],hitRadiusScene};
  if (slotHits.length > 0) {
    return {
      kind: 'slot',
      primary: slotHits[0].slot,
      alternatives: slotHits.slice(1).map((h) => h.slot),
      hitRadiusScene,
    };
  }

  const zoneHits = [];
  for (const z of zones) {
    const dist = Math.hypot(sceneX - z.x, sceneY - z.y);
    if (dist <= hitRadiusScene * 1.15) {
      zoneHits.push({ zone: z, dist });
    }
  }
  zoneHits.sort((a, b) => a.dist - b.dist);
  if (zoneHits.length > 0) {
    return { kind: 'zone', primary: zoneHits[0].zone, alternatives: [], hitRadiusScene };
  }

  return { kind: null, primary: null, alternatives: [], hitRadiusScene };
}

// Strictly isolated demo-only snapshot generator matching A3.4 getShowroomSnapshot shape
export function createDemoShowroomSnapshot(level = 5, occupiedStock = 120, brandContracts = null) {
  const counts = { 1: [2, 0], 2: [4, 1], 3: [6, 1], 4: [10, 2], 5: [16, 2] };
  const [disp, deliv] = counts[level] ?? [16, 2];
  const sampleModels = catalog.slice(0, MAX_VISIBLE_BIKES);
  const vehicles = [];
  const total = Math.min(MAX_BRANCH_STOCK, Math.max(0, occupiedStock));

  for (let i = 0; i < total; i++) {
    const m = sampleModels[i % sampleModels.length];
    vehicles.push({
      vehicleId: `demo-v-${i + 1}`,
      modelId: m.id,
      brandId: m.brand,
      modelYear: m.lastYear,
      name: m.name,
      ownerType: 'company',
      branchId: 1,
      slotId: i,
      stage: 'ready',
      location: i < 40 ? 'garage' : 'warehouse',
    });
  }

  const garageVehicles = vehicles.filter((v) => v.location === 'garage');
  const displaySlots = Array.from({ length: disp }, (_, i) => garageVehicles[i]?.vehicleId ?? null);
  const deliverySlots = Array.from({ length: deliv }, (_, i) => garageVehicles[disp + i]?.vehicleId ?? null);
  const contracts = brandContracts ?? [
    { brandId: 'Ducati', contractId: 'dealer:1:1', status: 'active', allowedActions: ['suspend', 'terminate', 'expire'] },
    { brandId: 'Kawasaki', contractId: 'dealer:1:2', status: 'active', allowedActions: ['suspend', 'terminate', 'expire'] },
    { brandId: 'KTM', contractId: 'dealer:1:3', status: 'suspended', allowedActions: ['resume', 'terminate', 'expire'] },
    { brandId: 'BMW', contractId: 'dealer:1:4', status: 'active', allowedActions: ['suspend', 'terminate', 'expire'] },
  ];
  const brandZones = [
    { zoneId: '1:zone:0', brandId: contracts[0]?.brandId ?? null },
    { zoneId: '1:zone:1', brandId: contracts[1]?.brandId ?? null },
    { zoneId: '1:zone:2', brandId: contracts[2]?.brandId ?? null },
    { zoneId: '1:zone:3', brandId: contracts[3]?.brandId ?? null },
  ];

  return Object.freeze({
    schemaVersion: SHOWROOM_SCHEMA_VERSION,
    branchId: 1,
    revision: 1,
    branchTier: 5,
    showroomLevel: level,
    warehouseLevel: 5,
    workshopLevel: 1,
    baseStockCapacity: 40,
    extraStockCapacity: 80,
    totalStockCapacity: 120,
    occupiedStock: total,
    incomingReservations: 0,
    availableStockSlots: 120 - total,
    displayCapacity: disp,
    deliveryCapacity: deliv,
    displaySlots,
    deliverySlots,
    brandZoneRange: [1, Math.max(1, brandZones.length)],
    brandZones,
    vehicles,
    contracts,
    reservations: [],
  });
}

export function createShowroomStage({
  canvas,
  onSelectSlot,
  onSelectZone,
  overview = false,
  assetBase = SHOWROOM_ASSET_BASE,
  spriteResolver = watchSprite,
  createImage = () => (typeof Image !== 'undefined' ? new Image() : null),
} = {}) {
  const ctx = canvas?.getContext?.('2d') ?? null;
  let manifest = null;
  let brandThemes = {};
  let activeLevel = 1;
  let activeBranchId = 1;
  let activeRevision = 0;
  let viewModel = null;
  let loadGeneration = 0;
  let warmOpenMs = null;

  // One composited layer while panning avoids resampling every source on each frame.
  const layer=overview ? document.createElement('canvas') : null;
  if(layer){layer.width=1920;layer.height=1080;}
  let dirty=true;
  const levelAssets = new Map();
  const pendingLoads = new Map();
  const pendingImages = new Set();
  const pendingResolvers = new Set();
  const bikeSpriteCache = new Map();
  const recentFrameDeltas = [];
  let lastFrameTs = 0;
  let rafId = 0;
  let disposed = false;

  const cam = { overview, x: 960, y: 540, zoom: 1, targetX: 960, targetY: 540, targetZoom: 1 };
  const activePointers = new Map();
  let dragMoved = false;
  let dragStart = null;
  let pinchStartDist = 0;
  let pinchStartZoom = 1;

  function syncCanvasResolution() {
    if (!canvas) return { canvasWidth: 390, canvasHeight: 844 };
    const cssW = canvas.clientWidth || canvas.getBoundingClientRect?.().width || 390;
    const cssH = canvas.clientHeight || canvas.getBoundingClientRect?.().height || 844;
    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, overview && cssH>cssW ? 1.6 : 2) : 1;
    const ratio = Math.min(dpr,1920/cssW,1920/cssH);
    const targetW = Math.ceil(cssW * ratio);
    const targetH = Math.ceil(cssH * ratio);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    return { canvasWidth: targetW, canvasHeight: targetH };
  }

  function syncBounds() {
    const cw = canvas?.width || 390;
    const ch = canvas?.height || 844;
    const b = computeCameraBounds(cam, { canvasWidth: cw, canvasHeight: ch });
    cam.x = b.x;
    cam.y = b.y;
    cam.zoom = b.zoom;
    cam.targetX = b.targetX;
    cam.targetY = b.targetY;
    cam.targetZoom = b.targetZoom;
    return b;
  }

  function cancelPendingImages() {
    for (const img of pendingImages) {
      img.onload = null;
      img.onerror = null;
      try {
        img.src = '';
      } catch {}
    }
    for (const res of pendingResolvers) res(null);
    pendingResolvers.clear();
    pendingImages.clear();
    pendingLoads.clear();
  }

  const requested = new Set();
  function clearBranchCaches() {
    requested.clear();
    cancelPendingImages();
    levelAssets.clear();
    bikeSpriteCache.clear();
  }

  async function loadAsset(relPath, gen) {
    if (!relPath || disposed || gen !== loadGeneration) return null;
    if (levelAssets.has(relPath)) return levelAssets.get(relPath);
    if (pendingLoads.has(relPath)) return pendingLoads.get(relPath);
    const img = createImage();
    if (!img) return null;

    pendingImages.add(img);
    const p = new Promise((resolve) => {
      pendingResolvers.add(resolve);
      img.onload = () => {
        pendingResolvers.delete(resolve);
        pendingImages.delete(img);
        pendingLoads.delete(relPath);
        if (disposed || gen !== loadGeneration) {
          resolve(null);
          return;
        }
        levelAssets.set(relPath, img);
        dirty=true;
        resolve(img);
      };
      img.onerror = () => {
        pendingResolvers.delete(resolve);
        pendingImages.delete(img);
        pendingLoads.delete(relPath);
        resolve(null);
      };
      img.src = assetBase + relPath;
    });
    pendingLoads.set(relPath, p);
    return p;
  }

  function requestBikeSprite(bike, gen) {
    if (!bike || disposed || gen !== loadGeneration) return null;
    const key = `${bike.modelId ?? bike.name}:${bike.year}:${bike.color ?? bike.paint ?? 'default'}`;
    const cached = bikeSpriteCache.get(key);
    if (cached) return cached;

    if (typeof spriteResolver === 'function' && typeof document !== 'undefined') {
      if (requested.has(key)) return null;
      requested.add(key);
      spriteResolver(bike, (resolved) => {
        if (disposed || gen !== loadGeneration) return;
        const img = resolved?.image ?? resolved;
        if (img) {
          if (!bikeSpriteCache.has(key) && bikeSpriteCache.size >= MAX_VISIBLE_BIKES) {
            const oldest = bikeSpriteCache.keys().next().value;
            bikeSpriteCache.delete(oldest);
            requested.delete(oldest);
          }
          bikeSpriteCache.set(key, img);
          dirty=true;
        }
      }, () => !disposed && gen === loadGeneration);
    }
    return null;
  }

  async function loadLevel(nextInput, { manifestOverride, brandThemesOverride } = {}) {
    if (disposed) return;
    const t0 = performance.now();
    const nextViewModel = normalizeViewModel(nextInput);
    const branchChanged = (nextViewModel?.branchId ?? 1) !== activeBranchId;
    const levelChanged = (nextViewModel?.showroomLevel ?? 1) !== activeLevel;
    viewModel = nextViewModel;
    dirty=true;
    activeBranchId = nextViewModel?.branchId ?? 1;
    activeRevision = nextViewModel?.revision ?? 0;
    activeLevel = clamp(Number(nextViewModel?.showroomLevel) || 1, 1, 5);

    if (branchChanged || levelChanged) {
      loadGeneration++;
      clearBranchCaches();
    }
    const gen = loadGeneration;

    if (manifestOverride) manifest = manifestOverride;
    if (brandThemesOverride) brandThemes = brandThemesOverride;

    if ((!manifest || !Object.keys(brandThemes).length) && typeof fetch === 'function') {
      const [mRes, bRes] = await Promise.all([
        manifest ? Promise.resolve(null) : fetch(`${assetBase}design_manifest.json`),
        Object.keys(brandThemes).length ? Promise.resolve(null) : fetch(`${assetBase}03_brands/brand_themes.json`),
      ]);
      if (disposed || gen !== loadGeneration) return;
      if (mRes?.ok) manifest = await mRes.json();
      if (bRes?.ok) brandThemes = await bRes.json();
    }

    const lvl = manifest?.levels?.[String(activeLevel)];
    if (lvl) {
      const assetPromises = [
        loadAsset('../../showroom-people.webp', gen),
        loadAsset(lvl.background, gen),
        loadAsset(lvl.overlay, gen),
        loadAsset('02_overlays/bike_contact_shadow_512x256.webp', gen),
        loadAsset('04_markers/depot_portal_marker.webp', gen),
        loadAsset('04_markers/service_portal_marker.webp', gen),
        loadAsset('04_markers/delivery_zone_marker.webp', gen),
        loadAsset('04_markers/suspended_badge.webp', gen),
      ];
      for (const bz of viewModel?.brandZones ?? []) {
        const vis = resolveBrandZoneVisual(bz, brandThemes);
        if (vis?.visible && vis.emblemAsset) assetPromises.push(loadAsset(vis.emblemAsset, gen));
      }
      for (const st of lvl.staffAnchors ?? []) {
        const cf = manifest.characters?.[st.role]?.file;
        if (cf) assetPromises.push(loadAsset(cf, gen));
      }
      if (lvl.customerAnchors?.length && manifest.characters?.customer_browsing?.file) {
        assetPromises.push(loadAsset(manifest.characters.customer_browsing.file, gen));
      }
      const selected = selectVisibleShowroomSlots(viewModel, lvl);
      for (const s of selected.slots) {
        if (s.bike) requestBikeSprite(s.bike, gen);
      }
      await Promise.all(assetPromises);
    }
    if (!disposed && gen === loadGeneration) {
      warmOpenMs = performance.now() - t0;
      syncCanvasResolution();
      syncBounds();
    }
  }

  function handleDealerEvent(event) {
    if (!viewModel || !event) return { refreshRequired: false };
    const { viewModel: updated, refreshRequired } = applyDealerEventToViewModel(viewModel, event);
    viewModel = updated;
    dirty=true;
    activeRevision = viewModel.revision ?? activeRevision;
    return { refreshRequired };
  }

  // Floor positions and wall planes are in the same coordinates as the backgrounds.
  function layout(lvl){
    const [height,people,walls] = [
      null,
      [164,[[878,655],[772,741]],[[820,341,-.37]]],
      [133,[[1120,505],[791,678]],[[665,296,-.40],[1245,268,.41]]],
      [110,[[851,769],[744,670]],[[595,369,-.41],[791,285,-.41],[992,203,-.41]]],
      [99,[[806,824],[844,663],[980,712]],[[330,479,-.38],[634,365,-.38],[939,245,-.38],[1215,211,-.38]]],
      [90,[[889,855],[1190,701],[1270,652],[1338,610]],[[464,479,-.36],[713,390,-.36],[995,305,-.36],[1620,340,.36]]]
    ][activeLevel];
    const roster=viewModel.staff;
    const staff=lvl.staffAnchors.flatMap((anchor,i)=>{
      const worker=roster?.find(w=>w.role===anchor.role);
      if(roster&&!worker)return [];
      return [{...anchor,worker,x:people[i][0],y:people[i][1]}];
    });
    const customers=lvl.customerAnchors.map((a,i)=>{
      const [x,y]=people[lvl.staffAnchors.length+i];
      return {...a,x,y,index:i};
    });
    const zones=staff.map(a=>({zoneId:'staff',workerId:a.worker?.id,x:a.x,y:a.y-height*.5,w:height*.5,h:height}));
    const signs=[];
    lvl.brandZones.forEach((z,i)=>{
      const vis=resolveBrandZoneVisual(viewModel.brandZones.find(b=>b.zoneId===z.zoneId),brandThemes);
      if(!vis?.visible)return;
      const [x,y,slope]=walls[i];
      const sign={zoneId:z.zoneId,x,y,slope,w:Math.max(144,310*z.scale),h:68,brandId:vis.brandId,vis};
      signs.push(sign);
      zones.push(sign);
    });
    const portals=Object.entries(lvl.portals??{}).map(([zoneId,pt])=>({...pt,zoneId,w:115,h:46}));
    zones.push(...portals);
    return {height,staff,customers,signs,portals,zones};
  }

  // Align contact points with the actual floor, keeping economic slot IDs intact.
  function floorSlots(lvl){
    const positions=[
      null,[[995,804],[1275,701]],
      [[588,663],[805,574],[945,825],[1145,741],[1458,653]],
      [[620,610],[704,569],[808,535],[898,495],[1003,452],[1090,414],[1340,672]],
      [[348,683],[447,638],[616,608],[700,567],[792,538],[919,489],[1002,462],[1082,432],[1194,647],[1270,687],[1425,601],[1575,550]],
      [[955,595],[865,635],[1045,635],[955,675],[420,682],[529,644],[655,590],[739,556],[815,527],[921,499],[1015,534],[1104,566],[1187,596],[777,797],[860,766],[751,706],[1425,665],[1575,610]]
    ][activeLevel];
    return selectVisibleShowroomSlots(viewModel,lvl).slots.map((slot,i)=>{
      const [x,y]=positions[i]??[slot.x,slot.y];
      return {...slot,x,y,depthY:y};
    });
  }

  let previousFrame;
  function renderFrame(ts = performance.now()) {
    if (disposed) return;
    if (lastFrameTs > 0 && ts > lastFrameTs) {
      recentFrameDeltas.push(ts - lastFrameTs);
      if (recentFrameDeltas.length > 60) recentFrameDeltas.shift();
    }
    lastFrameTs = ts;

    cam.x += (cam.targetX - cam.x) * 0.22;
    cam.y += (cam.targetY - cam.y) * 0.22;
    cam.zoom += (cam.targetZoom - cam.zoom) * 0.22;
    const { canvasWidth, canvasHeight } = syncCanvasResolution();
    const bounds = syncBounds();

    if (!ctx || !manifest) return;
    const lvl = manifest.levels?.[String(activeLevel)];
    if (!lvl) return;

    if(layer){
      const key=[canvasWidth,canvasHeight,bounds.x.toFixed(2),bounds.y.toFixed(2),bounds.effectiveScale.toFixed(5)].join('/');
      if(!dirty && key===previousFrame)return;
      previousFrame=key;
    }
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    ctx.save();
    ctx.translate(canvasWidth * 0.5, canvasHeight * 0.5);
    ctx.scale(bounds.effectiveScale, bounds.effectiveScale);
    ctx.translate(-bounds.x, -bounds.y);

    if(layer){
      if(dirty){
        dirty=false;
        const surface=layer.getContext('2d');
        surface.clearRect(0,0,1920,1080);
        paint(surface,lvl);
      }
      ctx.drawImage(layer,0,0);
    }else paint(ctx,lvl);
    ctx.restore();
  }

  function paint(ctx,lvl){
    const bg = levelAssets.get(lvl.background);
    if (bg) ctx.drawImage(bg, 0, 0, 1920, 1080);

    const plan=layout(lvl);
    for(const {x,y,w,slope,vis} of plan.signs){
      const em=levelAssets.get(vis.emblemAsset);
      if(!em)continue;
      ctx.save();
      ctx.translate(x,y);
      ctx.transform?.(1,slope,0,1,0,0);
      ctx.globalAlpha=vis.opacity;
      ctx.shadowColor=vis.accentColor;
      ctx.shadowBlur=10;
      ctx.fillStyle='#242728';
      ctx.fillRect?.(-w/2,-29,w,58);
      ctx.shadowBlur=0;
      ctx.fillStyle=vis.accentColor;
      ctx.fillRect?.(-w/2,26,w,4);
      ctx.drawImage(em,-w/2+2,-17,58,32);
      ctx.fillStyle='#fff8ec';
      ctx.font='bold 23px system-ui';
      ctx.fillText?.(vis.brandId,-w/2+63,8,w-69);
      ctx.restore();
      if(vis.badgeAsset){
        const badge=levelAssets.get(vis.badgeAsset);
        if(badge)ctx.drawImage(badge,x-44,y+29,88,30);
        ctx.fillStyle='#ffe0a3';
        ctx.font='bold 15px system-ui';
        ctx.fillText?.('ASKIDA',x-18,y+49);
      }
    }

    const shadow = levelAssets.get('02_overlays/bike_contact_shadow_512x256.webp');
    const drawables = depthSortDrawables(floorSlots(lvl), plan.staff, plan.customers);

    for (const item of drawables) {
      if (item.type === 'bike') {
        const s = item.data;
        const bikeImg = requestBikeSprite(s.bike, loadGeneration);
        const bodyScale = resolveBodyClassScale(s.bike);
        const anchor = resolveWheelAnchor(s.bike);
        const sw = 640 * (s.scale ?? 0.18) * bodyScale;
        const sh = 480 * (s.scale ?? 0.18) * bodyScale;
        if (shadow) {
          const shW = sw * 0.94;
          const shH = Math.max(10, sh * 0.26);
          ctx.drawImage(shadow, s.x - shW * 0.5, s.y - shH * 0.55, shW, shH);
        }
        if (bikeImg) {
          ctx.save();
          ctx.translate(s.x, s.y);
          if (s.flipX) ctx.scale(-1, 1);
          ctx.drawImage(bikeImg, -sw * anchor[0], -sh * anchor[1], sw, sh);
          ctx.restore();
        }
        if(s.bike.stage==='pdi'){
          ctx.save();ctx.fillStyle='#f9b775';ctx.fillRect(s.x-50,s.y-7,100,22);
          ctx.fillStyle='#211910';ctx.font='bold 14px system-ui';ctx.fillText(s.bike.pdiStatus==='Demo'?'DEMO':s.bike.pdiStatus?.startsWith('İkinci el')?'ESKİ DEMO':s.bike.pdiStatus==='Satışa hazır'?'SIFIR · HAZIR':'SIFIR · PDI',s.x-41,s.y+9);ctx.restore();
        }
      } else {
        const {x,y,role,index}=item.data;
        const h=plan.height*(1+(y-620)*.00022);
        const sprite=levelAssets.get('../../showroom-people.webp');
        const cell=item.type==='customer'?2+index:role==='sales'?0:1;
        if(shadow)ctx.drawImage(shadow,x-h*.28,y-h*.09,h*.62,h*.18);
        if(sprite){
          ctx.drawImage(sprite,cell%2*512,cell>=2?512:0,512,512,x-h*.5,y-h*.985,h,h);
        }else{
          const fallback=levelAssets.get(manifest.characters[role??'customer_browsing'].file);
          if(fallback)ctx.drawImage(fallback,x-h*.25,y-h*.94,h*.5,h);
        }
      }
    }

    const ov = levelAssets.get(lvl.overlay);
    if (ov) ctx.drawImage(ov, 0, 0, 1920, 1080);

    for(const {zoneId,x,y} of plan.portals){
      const marker=levelAssets.get('04_markers/'+zoneId+'_portal_marker.webp');
      if(!marker)continue;
      ctx.drawImage(marker,x-59,y-21,118,42);
      ctx.font='bold 21px system-ui';
      ctx.fillStyle='#fff';
      ctx.fillText?.(zoneId==='depot'?'Depo':'Servis',x-25,y+7);
    }

  }

  function handleTap(clientX, clientY) {
    if (!canvas || !manifest || disposed) return null;
    const rect = canvas.getBoundingClientRect();
    const { sceneX, sceneY } = screenToScene(clientX, clientY, rect, canvas.width, canvas.height, cam);
    const lvl = manifest.levels?.[String(activeLevel)];
    if(!lvl)return null;
    const {zones}=layout(lvl);
    const hit = hitTestShowroom(sceneX, sceneY, floorSlots(lvl), zones, { width: rect.width, height: rect.height, canvasWidth: canvas.width, canvasHeight: canvas.height }, cam);
    if (hit.kind === 'slot' && onSelectSlot) {
      onSelectSlot({
        branchId: activeBranchId,
        revision: activeRevision,
        slotId: hit.primary.slotId,
        slotKey: hit.primary.slotKey,
        vehicleId: hit.primary.vehicleId,
        bike: hit.primary.bike,
        alternatives: hit.alternatives,
      });
    } else if (hit.kind === 'zone' && onSelectZone) {
      onSelectZone({ branchId: activeBranchId, revision: activeRevision, zoneId: hit.primary.zoneId, workerId:hit.primary.workerId, brandId: hit.primary.brandId });
    }
    return hit;
  }

  function onPointerDown(e) {
    if (disposed) return;
    if (canvas?.hasPointerCapture && e.isTrusted) canvas.setPointerCapture(e.pointerId);
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.size === 1) {
      dragMoved = false;
      dragStart = { x: e.clientX, y: e.clientY, camX: cam.targetX, camY: cam.targetY };
    } else if (activePointers.size === 2) {
      const pts = [...activePointers.values()];
      pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStartZoom = cam.targetZoom;
      dragMoved = true;
    }
  }

  function onPointerMove(e) {
    if (disposed || !activePointers.has(e.pointerId)) return;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const rect = canvas.getBoundingClientRect();
    const bounds = syncBounds();
    const dpr = canvas.width / Math.max(1, rect.width);

    if (activePointers.size === 1 && dragStart) {
      const dxCss = e.clientX - dragStart.x;
      const dyCss = e.clientY - dragStart.y;
      if (!dragMoved && Math.hypot(dxCss,dyCss)<=DRAG_THRESHOLD_CSS_PX)return;
      dragMoved=true;
      cam.targetX = dragStart.camX - (dxCss * dpr) / bounds.effectiveScale;
      cam.targetY = dragStart.camY - (dyCss * dpr) / bounds.effectiveScale;
      syncBounds();
    } else if (activePointers.size === 2 && pinchStartDist > 0) {
      const pts = [...activePointers.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      cam.targetZoom = clamp(pinchStartZoom * (dist / pinchStartDist), 1.0, 2.4);
      syncBounds();
    }
  }

  function onPointerUp(e) {
    if(!activePointers.has(e.pointerId))return;
    if(dragStart && Math.hypot(e.clientX-dragStart.x,e.clientY-dragStart.y)>DRAG_THRESHOLD_CSS_PX)dragMoved=true;
    const wasSingle = activePointers.size === 1;
    activePointers.delete(e.pointerId);
    if (activePointers.size === 1) {
      const pt = [...activePointers.values()][0];
      dragStart = { ...pt, camX: cam.targetX, camY: cam.targetY };
    }
    if (wasSingle && !dragMoved && e.type !== 'pointercancel') {
      handleTap(e.clientX, e.clientY);
    }
    if (activePointers.size < 2) pinchStartDist = 0;
    if (activePointers.size === 0) dragStart = null;
  }

  function onWheel(e) {
    if (disposed) return;
    e.preventDefault?.();
    cam.targetZoom = clamp(cam.targetZoom + (e.deltaY < 0 ? 0.18 : -0.18), 1.0, 2.4);
    syncBounds();
  }

  if (canvas?.addEventListener) {
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
  }

  function getPerformanceMetrics() {
    const measuredCanvasFrames = recentFrameDeltas.length;
    if (measuredCanvasFrames < 2) {
      return {
        measured: false,
        measuredCanvasFrames,
        warmOpenMs,
        avgFps: null,
        p95FrameMs: null,
        loadedAssetCount: levelAssets.size + bikeSpriteCache.size,
        pendingLoadCount: pendingLoads.size,
        maxVisibleBikes: MAX_VISIBLE_BIKES,
      };
    }
    const sorted = [...recentFrameDeltas].sort((a, b) => a - b);
    const avgMs = sorted.reduce((s, v) => s + v, 0) / sorted.length;
    const p95Ms = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
    return {
      measured: true,
      measuredCanvasFrames,
      warmOpenMs,
      avgFps: Number((1000 / Math.max(1, avgMs)).toFixed(1)),
      p95FrameMs: Number(p95Ms.toFixed(2)),
      loadedAssetCount: levelAssets.size + bikeSpriteCache.size,
      pendingLoadCount: pendingLoads.size,
      maxVisibleBikes: MAX_VISIBLE_BIKES,
    };
  }

  return {
    loadLevel,
    handleDealerEvent,
    renderFrame,
    handleTap,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onWheel,
    getCamera: () => ({ ...cam }),
    getStateSummary: () => ({ branchId: activeBranchId, revision: activeRevision, showroomLevel: activeLevel }),
    setImmersive(value){cam.immersive=value;syncBounds();},
    centerCamera(){cam.targetX=960;cam.targetY=540;syncBounds();},
    resetCamera() {
      cam.targetX = 960;
      cam.targetY = 540;
      cam.targetZoom = 1.0;
      syncBounds();
    },
    zoomBy(delta) {
      cam.targetZoom = clamp(cam.targetZoom + delta, 1.0, 2.4);
      syncBounds();
    },
    getPerformanceMetrics,
    dispose() {
      disposed = true;
      if(layer)layer.width=layer.height=0;
      loadGeneration++;
      if (rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
      if (canvas?.removeEventListener) {
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerup', onPointerUp);
        canvas.removeEventListener('pointercancel', onPointerUp);
        canvas.removeEventListener('wheel', onWheel);
      }
      clearBranchCaches();
    },
  };
}
