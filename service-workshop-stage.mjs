import {modelOf} from './bikes.mjs?v=0.27-34';
import { activeIssues } from './damage.mjs?v=0.27-34';
import { availableStaff, workshopLevel, isWorkerAuthorizedForOp, repairOperation } from './business.mjs?v=0.27-34';
import { PACKAGES } from './risk.mjs?v=0.27-34';
import { HOUR_MS } from './clock.mjs?v=0.27-34';
import { damageLayers, drawVisualDamage } from './visual-damage.mjs?v=0.27-34';
import { watchSprite } from './sprite-display.mjs?v=0.27-34';

const ASSET_BASE = './assets/service-workshop/';

const PREVIEW_MODELS = [
  { name: 'KTM 1390 Super Duke R', year: 2024, color: '#e85d1a' },
  { name: 'Yamaha MT-10', year: 2024, color: '#2b4c7e' },
  { name: 'BMW S1000RR', year: 2024, color: '#c93838' },
  { name: 'Ducati Panigale V4', year: 2024, color: '#c93838' },
  { name: 'Kawasaki Ninja H2', year: 2024, color: '#383a40' },
  { name: 'Yamaha MT-03', year: 2024, color: '#2b4c7e' },
  { name: 'KTM Duke 990', year: 2024, color: '#e85d1a' },
  { name: 'Ducati Monster', year: 2024, color: '#c93838' },
  { name: 'KTM Duke 790', year: 2020, color: '#e85d1a' },
  { name: 'KTM Duke 890', year: 2023, color: '#2b2d30' },
  { name: 'Yamaha MT-125', year: 2024, color: '#2b4c7e' },
  { name: 'Kawasaki Ninja 650', year: 2024, color: '#2e7d32' },
];

function getPreviewBike(slotIndex) {
  const m = PREVIEW_MODELS[slotIndex % PREVIEW_MODELS.length];
  const hasMotor = slotIndex % 3 === 0;
  return {
    id: `preview-${slotIndex}`,
    name: m.name,
    year: m.year,
    color: m.color,
    stage: 'internalRepair',
    internalJob: { remaining: 4, order: slotIndex + 1, cost: 1500 },
    faults: hasMotor ? ['motor'] : [],
    damage: hasMotor ? ['motor'] : [],
    garageInspection: {
      package: 'full',
      title: 'Önizleme ekspertizi',
      completedDay: 1,
      result: [
        { area: 'engine', checked: true, codes: hasMotor ? ['motor'] : [] },
        { area: 'gearbox', checked: true, codes: [] },
        { area: 'frame', checked: true, codes: [] },
        { area: 'fork', checked: true, codes: [] },
        { area: 'electric', checked: true, codes: [] },
        { area: 'cooling', checked: true, codes: [] },
        { area: 'brakes', checked: true, codes: [] },
        { area: 'tires', checked: true, codes: [] },
        { area: 'body', checked: true, codes: [] },
      ],
    },
  };
}

const OPERATION_CONFIG = Object.freeze({
  idle: { label: 'Boşta', liftState: 'lowered', staffPose: 'char_technician', equipment: [], minRole: null },
  oil: { label: 'Yağ Bakımı', liftState: 'half_raised', staffPose: 'pose_apprentice_crouch', equipment: ['equip_oil_drain'], minRole: 'apprentice' },
  tire: { label: 'Lastik & Jant', liftState: 'half_raised', staffPose: 'pose_technician_tire_machine', equipment: ['equip_tire_changer', 'equip_wheel_balancer', 'equip_front_stand', 'equip_rear_stand'], minRole: 'apprentice' },
  chain: { label: 'Zincir & Dişli', liftState: 'half_raised', staffPose: 'pose_technician_crouch', equipment: ['equip_rear_stand', 'equip_torque_wrench'], minRole: 'apprentice' },
  general: { label: 'Genel Servis', liftState: 'half_raised', staffPose: 'pose_technician_bike_work', equipment: ['equip_tool_cart', 'equip_torque_wrench'], minRole: 'apprentice' },
  engine: { label: 'Motor & Aktarma Onarımı', liftState: 'raised', staffPose: 'pose_master_engine_bench', equipment: ['equip_engine_bench', 'equip_compression_tester'], minRole: 'technician' },
  diag: { label: 'Elektrik & Teşhis', liftState: 'lowered', staffPose: 'pose_apprentice_tablet', equipment: ['equip_diagnostic_cart', 'equip_battery_charger'], minRole: 'apprentice' },
  chassis: { label: 'Ağır Şasi & Ön Takım', liftState: 'raised', staffPose: 'pose_technician_chassis_measure', equipment: ['equip_chassis_rig', 'equip_suspension_rig'], minRole: 'master' },
  delivery: { label: 'Teslimat Hazırlığı', liftState: 'lowered', staffPose: 'pose_master_delivery', equipment: [], minRole: 'apprentice' },
});

const LIFT_PROGRESS = { lowered: 0, half_raised: 0.5, raised: 1 };

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

// Codex Mimari Karar #1: Atölye seviyesi şube tier değerinden bağımsızdır.
// Gelecekte branch.workshopLevel kullanılacak; eski şubeler seviye 1 kabul edilir.
export function resolveBranchLevel(branch) {
  return workshopLevel(branch);
}

// Backend ilerleme mantığına göre gerçek aktif şirket içi iş doğrulaması
export function isActiveInternalRepair(bike) {
  if (!bike || bike.stage !== 'internalRepair') return false;
  return Boolean(bike.internalJob && Number(bike.internalJob.remaining) > 0);
}

export function isActiveInternalInspection(bike) {
  if (!bike || bike.stage !== 'internalInspection') return false;
  return Boolean(bike.internalJob && Number(bike.internalJob.remaining) > 0);
}

// Harici repairing işlemi: liftlere taşınmaz, yalnızca durum/ilerleme doğrulamasında kullanılır
export function isActiveExternalRepair(bike) {
  if (!bike || bike.stage !== 'repairing') return false;
  if (bike.readyDay) return false;
  const totalMs = (Number(bike.remainingHours) || 0) * HOUR_MS;
  const progressMs = Number(bike.repairProgress) || 0;
  return totalMs > 0 && progressMs < totalMs;
}

// Gerçek damage.mjs PARTS kodlarına göre servis işlemi eşleştirme
export function resolveOperationForBike(bike) {
  if (!bike) return 'idle';
  if (bike.stage === 'internalInspection') return 'diag';
  const issues = activeIssues(bike);
  if (!issues.length) return 'general';
  const specialized = repairOperation(issues);
  if (specialized !== 'general') return specialized;
  if (issues.includes('lastik') || issues.includes('jant')) return 'tire';
  if (issues.includes('zincir')) return 'chain';
  if (issues.includes('akü') || issues.includes('sinyal')) return 'diag';
  if (issues.length === 1 && issues[0] === 'yag') return 'oil';
  // fren, debriyaj, grenaj, manet, ayna, ayaklik, depo veya karma/bilinmeyen durumlar
  return 'general';
}

function getServiceWorkers(branch) {
  if (!branch) return [];
  // Yönetici (manager) ve satış danışmanı (sales) teknik iş açığını kapatamaz
  const list = availableStaff(branch).filter(w => ['master', 'technician', 'apprentice', 'inspector'].includes(w.role));
  return list;
}

export { isWorkerAuthorizedForOp };

function poseForWorkerAndOp(worker, opId) {
  if (!worker) return null;
  if (worker.role === 'inspector') {
    return 'pose_apprentice_tablet';
  }
  if (worker.role === 'master') {
    if (opId === 'engine') return 'pose_master_engine_bench';
    if (opId === 'chassis') return 'pose_technician_chassis_measure';
    if (opId === 'delivery') return 'pose_master_delivery';
    return 'char_master';
  }
  if (worker.role === 'apprentice') {
    if (opId === 'diag') return 'pose_apprentice_tablet';
    if (opId === 'oil' || opId === 'chain') return 'pose_apprentice_crouch';
    return 'char_apprentice';
  }
  // technician
  if (opId === 'tire') return 'pose_technician_tire_machine';
  if (opId === 'chassis') return 'pose_technician_chassis_measure';
  if (opId === 'oil' || opId === 'chain') return 'pose_technician_crouch';
  if (opId === 'general' || opId === 'engine') return 'pose_technician_bike_work';
  return 'char_technician';
}

// Ekspertiz bölgeleri: yalnızca garageInspection veya inspections içinde checked=true olan sistemler
export function getCheckedAreasForBike(bike) {
  const checked = new Set();
  if (!bike) return checked;
  const reports = [];
  if (bike.garageInspection) reports.push(bike.garageInspection);
  if (Array.isArray(bike.inspections)) reports.push(...bike.inspections);

  for (const rep of reports) {
    if (!rep) continue;
    if (Array.isArray(rep.result)) {
      for (const entry of rep.result) {
        if (entry?.checked && entry?.area) checked.add(entry.area);
      }
    } else if (rep.package && PACKAGES[rep.package]) {
      for (const area of PACKAGES[rep.package].areas) checked.add(area);
    }
  }
  return checked;
}

const ZONE_SYSTEM_MAP = Object.freeze({
  engine_compression: { areas: ['engine', 'cooling'], label: 'Motor & Soğutma Kontrolü' },
  chassis_geometry: { areas: ['frame'], label: 'Şasi Geometrisi' },
  suspension: { areas: ['fork'], label: 'Ön Maşa & Süspansiyon' },
  brake_system: { areas: ['brakes', 'tires'], label: 'Fren & Lastik Sistemi' },
  electrical: { areas: ['electric'], label: 'Elektrik & Akü' },
  drivetrain: { areas: ['gearbox'], label: 'Şanzıman & Aktarma' },
});

export function createServiceWorkshopStage({ canvas, devMode = false, onSelectBay, onSelectZone } = {}) {
  const ctx = canvas.getContext('2d');
  let manifest = null;
  let manifestPromise = null;
  let activeLevel = 1;
  let activeBranchData = null;
  let occupancyMode = 'live'; // 'live' | 'empty' | 'half_full' | 'full' (non-live requires devMode)
  let inspectionMode = false;
  let selectedLiftIndex = 0;
  let selectedZoneId = null;

  const levelAssets = new Map(); // id -> HTMLImageElement
  const assetMipCache = new Map(); // id -> { canvas, scaleAdjust }
  const pendingLoads = new Map(); // id -> Promise
  const bikeSpriteCache = new Map(); // key -> { canvas, bike }
  const bayOverrides = new Map(); // `${lvl}:${idx}` -> { operation, liftState, progress, targetProgress }
  let staticCacheCanvas = null;
  let staticCacheLevel = 0;
  let staticCacheScale = 0;
  let renderScale = 1;
  let cachedLiveAlloc = null;
  let cachedLiveAllocKey = '';
  let lastLoadedSignature = '';
  let loadGeneration = 0;
  let activeLeaveGen = 0;
  let mounted = false;

  let rafId = 0;
  let lastFrameTime = 0;
  const recentFrameDeltas = [];

  const cam = {
    x: 960,
    y: 540,
    zoom: 1,
    targetX: 960,
    targetY: 540,
    targetZoom: 1,
  };

  function invalidateLiveAllocation() {
    cachedLiveAlloc = null;
    cachedLiveAllocKey = '';
  }

  function syncCanvasResolution() {
    const cssW = canvas.clientWidth || 0;
    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    const rawTarget = cssW > 0 ? Math.ceil(cssW * dpr) : 1280;
    const targetW = clamp(rawTarget, 960, 1920);
    const targetH = Math.round((targetW * 1080) / 1920);
    renderScale = targetW / 1920;
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
  }

  function clearStaticCache() {
    if (staticCacheCanvas) {
      staticCacheCanvas.width = 0;
      staticCacheCanvas.height = 0;
      staticCacheCanvas = null;
    }
    staticCacheLevel = 0;
    staticCacheScale = 0;
  }

  function ensureStaticCache(lvlData) {
    if (!lvlData) return null;
    if (staticCacheCanvas && staticCacheLevel === activeLevel && staticCacheScale === renderScale) return staticCacheCanvas;
    const bg = levelAssets.get(lvlData.background_id);
    if (!bg) return null;
    for (const eq of lvlData.fixed_equipment) {
      if (!levelAssets.has(eq.id)) return null;
    }
    if (!staticCacheCanvas) {
      staticCacheCanvas = document.createElement('canvas');
    }
    const cw = Math.round(1920 * renderScale);
    const ch = Math.round(1080 * renderScale);
    staticCacheCanvas.width = cw;
    staticCacheCanvas.height = ch;
    const sctx = staticCacheCanvas.getContext('2d');
    sctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
    sctx.drawImage(bg, 0, 0, 1920, 1080);
    for (const eq of lvlData.fixed_equipment) {
      const img = levelAssets.get(eq.id);
      if (img) drawScaledAssetOn(sctx, img, eq.pos[0], eq.pos[1], eq.scale, [0.5, 0.9]);
    }
    staticCacheLevel = activeLevel;
    staticCacheScale = renderScale;
    return staticCacheCanvas;
  }

  function scheduleRender() {
    if (!mounted || rafId || !manifest) return;
    lastFrameTime = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function tick(now) {
    rafId = 0;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
    recentFrameDeltas.push(Number(Math.max(0, now - lastFrameTime).toFixed(2)));
    if (recentFrameDeltas.length > 120) recentFrameDeltas.shift();
    lastFrameTime = now;
    let animating = false;

    // Keep the entire inverse viewport inside the 1920 × 1080 scene.
    cam.targetZoom = clamp(cam.targetZoom,1,2.4);
    const halfW=960/cam.targetZoom, halfH=540/cam.targetZoom;
    cam.targetX=clamp(cam.targetX,halfW,1920-halfW);
    cam.targetY=clamp(cam.targetY,halfH,1080-halfH);
    const camEase = 1 - Math.exp(-12 * dt);
    if (Math.abs(cam.targetX - cam.x) > 0.25 || Math.abs(cam.targetY - cam.y) > 0.25 || Math.abs(cam.targetZoom - cam.zoom) > 0.002) {
      cam.x += (cam.targetX - cam.x) * camEase;
      cam.y += (cam.targetY - cam.y) * camEase;
      cam.zoom += (cam.targetZoom - cam.zoom) * camEase;
      animating = true;
    } else {
      cam.x = cam.targetX;
      cam.y = cam.targetY;
      cam.zoom = cam.targetZoom;
    }

    const lvlData = manifest?.levels?.[String(activeLevel)];
    if (lvlData) {
      for (let i = 0; i < lvlData.lifts.length; i++) {
        const st = getBayRuntimeState(activeLevel, i);
        if (Math.abs(st.targetProgress - st.progress) > 0.002) {
          const step = dt * 1.4;
          if (st.targetProgress > st.progress) {
            st.progress = Math.min(st.targetProgress, st.progress + step);
          } else {
            st.progress = Math.max(st.targetProgress, st.progress - step);
          }
          animating = true;
        } else {
          st.progress = st.targetProgress;
        }
      }
    }

    draw();
    if (animating) {
      rafId = requestAnimationFrame(tick);
    }
  }

  async function init(initialBranch) {
    mounted = true;
    const session = activeLeaveGen;
    if (initialBranch !== undefined) {
      activeBranchData = initialBranch ?? null;
      invalidateLiveAllocation();
      if (occupancyMode === 'live') {
        const level=resolveBranchLevel(initialBranch);
        if (activeLevel!==level) {
          activeLevel=level;
          selectedLiftIndex=0;
          selectedZoneId=null;
          resetCamera();
        }
      }
    }
    syncCanvasResolution();
    if (!manifest) {
      if (!manifestPromise) {
        manifestPromise = fetch(`${ASSET_BASE}design_manifest.json`)
          .then(r => {
            if (!r.ok) throw new Error(`Manifest yüklenemedi: ${r.status}`);
            return r.json();
          })
          .then(data => {
            if (!data?.levels?.['1'] || !data.scale_application_rules?.assets) throw new Error('Atölye verisi eksik.');
            manifest = data;
            return data;
          }).catch(error=>{
            manifestPromise=null;
            throw error;
          });
      }
      await manifestPromise;
    }
    if (session!==activeLeaveGen) return;
    await loadActiveLevelAssets(activeLevel);
    if (session!==activeLeaveGen) return;
    scheduleRender();
    return manifest;
  }

  function getLiveAllocation(lvlData) {
    if (!lvlData) return null;
    const key = `${activeLevel}:${occupancyMode}`;
    if (cachedLiveAlloc && cachedLiveAllocKey === key) return cachedLiveAlloc;
    cachedLiveAlloc = buildLiveAllocation(lvlData);
    cachedLiveAllocKey = key;
    return cachedLiveAlloc;
  }

  // Codex Veri Sözleşmesi: Şube bazında salt okunur { level, lifts[], queue[], inspections[] } üretir
  function buildLiveAllocation(lvlData) {
    const totalLifts = lvlData.lifts.length;
    const totalWaits = lvlData.waiting_bays.length;
    const garage = Array.isArray(activeBranchData?.garage) ? activeBranchData.garage : [];

    // Yalnızca gerçek ilerlemesi olan iç onarım (internalRepair) liftlere alınır;
    // harici repairing otomatik olarak liftlere taşınmaz.
    const activeRepairs = garage
      .filter(isActiveInternalRepair)
      .sort((a, b) => (a.internalJob?.order ?? 0) - (b.internalJob?.order ?? 0));

    // İç ekspertiz ayrı uzman sırasını kullanır (lifti bloke etmez)
    const activeInspections = garage
      .filter(isActiveInternalInspection)
      .sort((a, b) => (a.internalJob?.order ?? 0) - (b.internalJob?.order ?? 0));

    const hiredWorkers = getServiceWorkers(activeBranchData);
    const usedWorkerIds = new Set();
    const takeWorkerById = id => {
      if (!id) return null;
      const w = hiredWorkers.find(item => item.id === id && !usedWorkerIds.has(item.id));
      if (w) usedWorkerIds.add(w.id);
      return w ?? null;
    };
    const takeFirstEligible = predicate => {
      const w = hiredWorkers.find(item => !usedWorkerIds.has(item.id) && predicate(item));
      if (w) usedWorkerIds.add(w.id);
      return w ?? null;
    };

    const assignedBikes = new Array(totalLifts).fill(null);
    const queuedRepairs = [];

    for (const bike of activeRepairs) {
      const requested = bike.internalJob?.liftNo;
      if (Number.isInteger(requested) && requested >= 1 && requested <= totalLifts && !assignedBikes[requested - 1]) {
        assignedBikes[requested - 1] = bike;
      } else {
        queuedRepairs.push(bike);
      }
    }

    const liftSlots = lvlData.lifts.map((_, idx) => {
      const bike = assignedBikes[idx];
      if (!bike) {
        return {
          liftNo: idx + 1,
          bike: null,
          operation: 'idle',
          worker: null,
          helpers: [],
          poseId: null,
          activeWorking: false,
          authWarning: null,
        };
      }
      const opId = resolveOperationForBike(bike);
      const lead = bike.internalJob?.leadWorkerId ? takeWorkerById(bike.internalJob.leadWorkerId) : null;
      const validLead = lead && lead.role === 'master' ? lead : null;
      const helpers = [];
      if (validLead && Array.isArray(bike.internalJob?.helperIds)) {
        for (const hid of bike.internalJob.helperIds) {
          const hw = takeWorkerById(hid);
          if (isWorkerAuthorizedForOp(hw,opId) && (hw.role === 'technician' || hw.role === 'apprentice')) helpers.push(hw);
        }
      }
      const authWarning = !validLead ? 'Yetkili Usta bekleniyor (işlem duraklatıldı)' : null;
      return {
        liftNo: idx + 1,
        bike,
        operation: opId,
        worker: validLead,
        helpers,
        poseId: validLead ? poseForWorkerAndOp(validLead, opId) : null,
        activeWorking: Boolean(validLead),
        authWarning,
      };
    });

    // Ekspertiz sırasına yalnızca inspector atanır (aynı personel birden fazla işte gösterilmez)
    const inspectionSlots = activeInspections.map((bike, i) => {
      const assigned=bike.internalJob.inspectorId;
      const inspector=assigned?takeWorkerById(assigned):
        takeFirstEligible(w=>w.role==='inspector'&&!activeInspections.some(x=>x.internalJob.inspectorId===w.id));
      return {
        bike,
        inspector,
        remaining: bike.internalJob?.remaining ?? 0,
      };
    });

    // Bekleme alanı: lift sırası bekleyen onarımlar -> aktif iç ekspertizler -> onarım/ekspertiz bekleyen garaj araçları
    // (ready, repairing, shipping, listed, reserved, rented araçlar servis bekleme alanına alınmaz)
    const waitingCandidates = [
      ...queuedRepairs,
      ...activeInspections,
      ...garage.filter(b => b.stage === 'unchecked' || (b.stage === 'inspected' && activeIssues(b).length > 0)),
    ];

    const waitSlots = lvlData.waiting_bays.slice(0, Math.min(totalWaits, waitingCandidates.length)).map((wb, i) => ({
      wb,
      bike: waitingCandidates[i],
    }));

    const viewModel = {
      level: activeLevel,
      lifts: liftSlots.map(s => ({
        liftNo: s.liftNo,
        bikeId: s.bike?.id ?? null,
        bikeName: s.bike?.name ?? null,
        operation: s.operation,
        leadWorkerId: s.worker?.id ?? null,
        leadWorkerName: s.worker?.name ?? null,
        helperIds: s.helpers.map(h => h.id),
        remaining: s.bike?.internalJob?.remaining ?? 0,
        activeWorking: s.activeWorking,
        authWarning: s.authWarning,
      })),
      queue: queuedRepairs.map(b => ({
        bikeId: b.id,
        bikeName: b.name,
        order: b.internalJob?.order ?? 0,
        remaining: b.internalJob?.remaining ?? 0,
      })),
      inspections: inspectionSlots.map(ins => ({
        bikeId: ins.bike.id,
        bikeName: ins.bike.name,
        inspectorId: ins.inspector?.id ?? null,
        inspectorName: ins.inspector?.name ?? null,
        remaining: ins.remaining,
        activeWorking: Boolean(ins.inspector),
      })),
    };

    return { liftSlots, waitSlots, inspectionSlots, viewModel };
  }

  function requiredAssetsForLevel(lvl) {
    const data = manifest?.levels?.[String(lvl)];
    if (!data) return [];
    const ids = new Set([
      data.background_id,
      'lift_layer_lowered',
      'lift_layer_half_raised',
      'lift_layer_raised',
      'lift_base_frame',
      'lift_platform_deck',
    ]);
    for (const eq of data.fixed_equipment) ids.add(eq.id);
    for (const eq of data.portable_equipment) ids.add(eq.id);

    if (occupancyMode === 'live') {
      const alloc = getLiveAllocation(data);
      for (const slot of alloc.liftSlots) {
        if (slot.poseId) ids.add(slot.poseId);
        const op = OPERATION_CONFIG[slot.operation] ?? OPERATION_CONFIG.idle;
        for (const eqId of op.equipment) ids.add(eqId);
      }
    } else {
      for (let i = 0; i < data.lifts.length; i++) {
        const st = getBayRuntimeState(lvl, i);
        const op = OPERATION_CONFIG[st.operation] ?? OPERATION_CONFIG.idle;
        ids.add(op.staffPose);
        for (const eqId of op.equipment) ids.add(eqId);
      }
    }
    return [...ids];
  }

  function getDrawableAsset(id) {
    const img = levelAssets.get(id);
    if (!img) return null;
    if (renderScale >= 0.75) return { canvas: img, scaleAdjust: 1 };
    const w = img.naturalWidth ?? img.width ?? 0;
    const h = img.naturalHeight ?? img.height ?? 0;
    if (w < 512 && h < 512) return { canvas: img, scaleAdjust: 1 };
    let cached = assetMipCache.get(id);
    if (!cached) {
      const mw = Math.max(1, Math.round(w * 0.5));
      const mh = Math.max(1, Math.round(h * 0.5));
      const off = document.createElement('canvas');
      off.width = mw;
      off.height = mh;
      off.getContext('2d').drawImage(img, 0, 0, mw, mh);
      cached = { canvas: off, scaleAdjust: w / mw };
      assetMipCache.set(id, cached);
    }
    return cached;
  }

  function releaseUnusedAssets(keepIds) {
    const keep = new Set(keepIds);
    for (const [id, img] of levelAssets.entries()) {
      if (!keep.has(id)) {
        if (typeof img?.close === 'function') img.close();
        if (img && 'src' in img) img.src = '';
        levelAssets.delete(id);
        const mip = assetMipCache.get(id);
        if (mip?.canvas) {
          mip.canvas.width = 0;
          mip.canvas.height = 0;
        }
        assetMipCache.delete(id);
      }
    }
  }

  let activeRequiredSet = new Set();

  async function loadAsset(id, gen) {
    if (levelAssets.has(id)) return levelAssets.get(id);
    if (pendingLoads.has(id)) return pendingLoads.get(id);
    const meta = manifest?.scale_application_rules?.assets?.[id];
    if (!meta) return null;
    let retries=1;
    const p = new Promise(resolve => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (pendingLoads.get(id)===p) pendingLoads.delete(id);
        if (!activeRequiredSet.has(id) || gen < activeLeaveGen) {
          img.src = '';
          resolve(null);
          return;
        }
        levelAssets.set(id, img);
        resolve(img);
      };
      img.onerror = () => {
        if (retries>0 && activeRequiredSet.has(id) && gen>=activeLeaveGen) {
          retries--;
          img.src = ASSET_BASE+meta.file+'?retry=1';
          return;
        }
        if (pendingLoads.get(id)===p) pendingLoads.delete(id);
        resolve(null);
      };
      img.src = `${ASSET_BASE}${meta.file}`;
    });
    pendingLoads.set(id, p);
    return p;
  }

  async function loadActiveLevelAssets(lvl) {
    if (!manifest || !mounted) return;
    const ids = requiredAssetsForLevel(lvl);
    const sig = `${lvl}:${ids.join(',')}`;
    if (sig === lastLoadedSignature && staticCacheLevel === lvl && ids.every(id => levelAssets.has(id))) {
      return;
    }
    const gen = ++loadGeneration;
    if (staticCacheLevel !== lvl) clearStaticCache();
    activeRequiredSet = new Set(ids);
    releaseUnusedAssets(ids);
    await Promise.all(ids.map(id => loadAsset(id, gen)));
    if (gen === loadGeneration) {
      lastLoadedSignature = ids.every(id=>levelAssets.has(id)) ? sig : '';
      draw();
    }
  }

  function getBayRuntimeState(lvl, idx) {
    const key = `${lvl}:${idx}`;
    if (!bayOverrides.has(key)) {
      if (occupancyMode === 'live') {
        const lvlData = manifest?.levels?.[String(lvl)];
        const alloc = lvlData ? getLiveAllocation(lvlData) : null;
        const slot = alloc?.liftSlots?.[idx];
        const op = slot?.operation ?? 'idle';
        const liftState = slot?.activeWorking ? (OPERATION_CONFIG[op]?.liftState ?? 'lowered') : 'lowered';
        bayOverrides.set(key, {
          operation: op,
          liftState,
          progress: LIFT_PROGRESS[liftState],
          targetProgress: LIFT_PROGRESS[liftState],
        });
      } else {
        const defaultOps = ['oil', 'tire', 'chain', 'general', 'engine', 'diag', 'chassis', 'delivery'];
        const op = defaultOps[idx % defaultOps.length];
        const liftState = OPERATION_CONFIG[op]?.liftState ?? 'lowered';
        bayOverrides.set(key, {
          operation: op,
          liftState,
          progress: LIFT_PROGRESS[liftState],
          targetProgress: LIFT_PROGRESS[liftState],
        });
      }
    }
    return bayOverrides.get(key);
  }

  function syncLiveBayStates() {
    if (occupancyMode !== 'live' || !manifest) return;
    const lvlData = manifest.levels?.[String(activeLevel)];
    if (!lvlData) return;
    const alloc = getLiveAllocation(lvlData);
    alloc.liftSlots.forEach((slot, idx) => {
      const op = slot.operation;
      const liftState = slot.activeWorking ? (OPERATION_CONFIG[op]?.liftState ?? 'lowered') : 'lowered';
      const key = `${activeLevel}:${idx}`;
      const existing = bayOverrides.get(key);
      if (existing) {
        existing.operation = op;
        existing.liftState = liftState;
        existing.targetProgress = LIFT_PROGRESS[liftState] ?? 0;
      } else {
        bayOverrides.set(key, {
          operation: op,
          liftState,
          progress: LIFT_PROGRESS[liftState] ?? 0,
          targetProgress: LIFT_PROGRESS[liftState] ?? 0,
        });
      }
    });
  }

  function setLiftState(idx, liftState) {
    if (!devMode && occupancyMode === 'live') return;
    const st = getBayRuntimeState(activeLevel, idx);
    st.liftState = liftState;
    st.targetProgress = LIFT_PROGRESS[liftState] ?? 0;
    scheduleRender();
  }

  function setLiftOperation(idx, operation) {
    if (!devMode && occupancyMode === 'live') return;
    const cfg = OPERATION_CONFIG[operation] ?? OPERATION_CONFIG.idle;
    const st = getBayRuntimeState(activeLevel, idx);
    st.operation = operation;
    st.liftState = cfg.liftState;
    st.targetProgress = LIFT_PROGRESS[cfg.liftState] ?? 0;
    loadActiveLevelAssets(activeLevel);
    scheduleRender();
  }

  function setLevel(lvl) {
    if (!devMode && occupancyMode === 'live') return;
    const clamped = clamp(Number(lvl) || 1, 1, 5);
    if (clamped !== activeLevel) {
      activeLevel = clamped;
      invalidateLiveAllocation();
      selectedLiftIndex = 0;
      selectedZoneId = null;
      resetCamera();
      loadActiveLevelAssets(activeLevel);
    }
    scheduleRender();
  }

  function setOccupancyMode(mode) {
    if (!devMode && mode !== 'live') return;
    if (['live', 'empty', 'half_full', 'full'].includes(mode)) {
      occupancyMode = mode;
      invalidateLiveAllocation();
      bayOverrides.clear();
      syncLiveBayStates();
      loadActiveLevelAssets(activeLevel);
      scheduleRender();
    }
  }

  function setInspectionMode(enabled) {
    inspectionMode = Boolean(enabled);
    if (!inspectionMode) selectedZoneId = null;
    scheduleRender();
  }

  const spriteKey=bike=>JSON.stringify([bike.id,bike.name,bike.year,bike.color,bike.stage,bike.faults,bike.condition]);
  function ensureBikeSprite(bike) {
    if (!bike?.id) return;
    const key = spriteKey(bike);
    if (bikeSpriteCache.has(key)) return;
    const leaveGenAtStart = activeLeaveGen;
    if (bikeSpriteCache.size>=40) bikeSpriteCache.delete(bikeSpriteCache.keys().next().value);
    const token={canvas:null};
    bikeSpriteCache.set(key, token);
    const current=()=>leaveGenAtStart===activeLeaveGen && bikeSpriteCache.get(key)===token;
    watchSprite(
      bike,
      sprite => {
        if (!current() || !sprite?.image) return;
        const img = sprite.image;
        const w = img.naturalWidth ?? img.width ?? 640;
        const h = img.naturalHeight ?? img.height ?? 480;
        const damage = damageLayers(bike);
        if (!damage.length && w <= 360) {
          Object.assign(token,{canvas:img,scaleAdjust:1});
        } else {
          const off = document.createElement('canvas');
          off.width = w;
          off.height = h;
          const octx = off.getContext('2d');
          octx.drawImage(img, 0, 0, w, h);
          if (damage.length && w === 640 && h === 480) drawVisualDamage(octx, sprite.source, bike, damage);
          if (renderScale < 0.75 && w > 360) {
            const mip = document.createElement('canvas');
            mip.width = 320;
            mip.height = Math.round((320 * h) / w);
            mip.getContext('2d').drawImage(off, 0, 0, mip.width, mip.height);
            off.width = 0;
            off.height = 0;
            Object.assign(token,{canvas:mip,scaleAdjust:w / mip.width});
          } else {
            Object.assign(token,{canvas:off,scaleAdjust:1});
          }
        }
        scheduleRender();
      },
      current,
      undefined,
      { maxWidth: 640 },
    ).catch(()=>{}).finally(()=>{
      if (current() && !token.canvas) bikeSpriteCache.delete(key);
    });
  }

  function getPreviewSlotBike(slotIndex) {
    const bike = getPreviewBike(slotIndex);
    ensureBikeSprite(bike);
    return bike;
  }

  function setBranch(branch) {
    activeBranchData = branch ?? null;
    invalidateLiveAllocation();
    if (occupancyMode === 'live') {
      const targetLevel = resolveBranchLevel(branch);
      if (targetLevel !== activeLevel) {
        activeLevel = targetLevel;
        invalidateLiveAllocation();
        selectedLiftIndex = 0;
        selectedZoneId = null;
        resetCamera();
      }
      const alloc=getLiveAllocation(manifest?.levels?.[String(activeLevel)]);
      const visible=alloc ? [...alloc.liftSlots,...alloc.waitSlots].map(slot=>slot.bike).filter(Boolean) : [];
      const keep=new Set(visible.map(spriteKey));
      for (const key of bikeSpriteCache.keys()) if (!keep.has(key)) bikeSpriteCache.delete(key);
      for (const bike of visible) ensureBikeSprite(bike);
      syncLiveBayStates();
      loadActiveLevelAssets(activeLevel);
    }
    scheduleRender();
  }

  function setBikes(bikes = []) {
    setBranch({ ...(activeBranchData ?? {}), garage: Array.isArray(bikes) ? bikes : [] });
  }

  // Measure once per loaded sprite. Ignore transparent margins and soft shadows.
  function deckCenter(lift,progress){
    // Deck centre measured in the three 1024px lift layers relative to their base.
    const offset=progress<=.5 ? -55-304*progress : -207-332*(progress-.5);
    return lift.base_anchor[1]+offset*lift.lift_scale;
  }

  function placement(lift,progress,bike,entry){
    const low=lift.states.lowered, high=lift.states.raised;
    const x=low.bike_anchor[0],y=low.bike_anchor[1]+progress*(high.bike_anchor[1]-low.bike_anchor[1]);
    const scale=low.bike_scale;
    if(!entry||!bike?.serviceKind)return {x,y,scale,w:640*scale,h:480*scale};
    if(!entry.bounds){
      const img=entry.canvas,w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
      const probe=document.createElement('canvas');
      probe.width=w;probe.height=h;
      const c=probe.getContext('2d');
      c.drawImage(img,0,0);
      const pixels=c.getImageData(0,0,w,h).data;
      let left=w,right=0,front=0,rear=0,top=h;
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        if(pixels[4*(j*w+i)+3]<155)continue;
        left=Math.min(left,i);right=Math.max(right,i);top=Math.min(top,j);
        if(i>w*.6)front=j;
        if(i<w*.4)rear=j;
      }
      entry.bounds={left,right,top,front,rear,w,h};
    }
    const a=entry.bounds;
    const kind=modelOf(bike)?.category;
    const width=({scooter:665,naked:700,sport:705,adventure:740})[kind]??690;
    const factor=scale*Math.min(width/Math.max(1,a.right-a.left),540/Math.max(1,Math.max(a.front,a.rear)-a.top),1100/a.w);
    const deck=deckCenter(lift,progress),center=lift.base_anchor[0]-22*scale;
    const slope=Math.min(0.30,Math.max(0,0.32-(a.front-a.rear)/(.66*(a.right-a.left))));
    // The drawing code mirrors the sprite, so horizontal trim is reversed.
    return {x:center+((a.left+a.right)-a.w)*factor/2,y:deck+(a.h-a.front-a.rear)*factor/2,
      scale:factor/entry.scaleAdjust,w:a.w*factor,h:a.h*factor,deck,center,slope,
      labelY:deck+(a.top-(a.front+a.rear)/2)*factor-22*scale};
  }

  function getBikeDrawable(bike) {
    if (!bike) return null;
    const key = spriteKey(bike);
    const entry = bikeSpriteCache.get(key);
    return entry?.canvas ? entry : null;
  }

  function focusPreset(presetKey) {
    const lvlData = manifest?.levels?.[String(activeLevel)];
    if (!lvlData?.camera?.focus_points?.[presetKey]) {
      resetCamera();
      return;
    }
    const fp = lvlData.camera.focus_points[presetKey];
    cam.targetX = fp.center[0];
    cam.targetY = fp.center[1];
    cam.targetZoom = fp.zoom;
    scheduleRender();
  }

  function zoomBy(delta) {
    cam.targetZoom = clamp(cam.targetZoom + delta, 1.0, 2.4);
    scheduleRender();
  }

  function resetCamera() {

    cam.targetX = 960;
    cam.targetY = 540;
    cam.targetZoom = 1;
    scheduleRender();
  }

  function computeBikeInspectionZones(bike) {
    const zones = manifest?.inspection_architecture?.visual_touch_zones ?? {};
    const logic = manifest?.inspection_architecture?.mechanical_fault_logic ?? {};
    const checkedAreas = getCheckedAreasForBike(bike);
    const issues = bike ? activeIssues(bike) : [];
    const results = [];

    for (const [zoneId, cfg] of Object.entries(zones)) {
      const zoneMeta = ZONE_SYSTEM_MAP[zoneId] ?? { areas: [], label: zoneId };
      const isChecked = zoneMeta.areas.some(area => checkedAreas.has(area));
      let status = 'untested';
      let findingText = 'KONTROL EDİLMEDİ';

      if (isChecked) {
        if (zoneId === 'engine_compression') {
          if (issues.includes('motor')) {
            status = 'critical';
            findingText = 'Motor bloğu mekanik arıza kaydı';
          } else if (issues.includes('radyator')) {
            status = 'repair';
            findingText = 'Radyatör hasar kaydı';
          } else {
            status = 'ok';
            findingText = 'Motor mekanik bulgusu yok';
          }
        } else if (zoneId === 'chassis_geometry') {
          if (issues.includes('saseDegisim') || issues.includes('pert') || issues.includes('agir')) {
            status = 'critical';
            findingText = 'Ağır yapısal / şasi değişim kaydı';
          } else if (issues.includes('saseIslem')) {
            status = 'repair';
            findingText = 'Şasi işlem kaydı';
          } else {
            status = 'ok';
            findingText = 'Şasi bulgusu yok';
          }
        } else if (zoneId === 'suspension') {
          status = issues.includes('masa') ? 'repair' : 'ok';
          findingText = status === 'ok' ? 'Ön maşa bulgusu yok' : 'Eğilmiş ön maşa kaydı';
        } else if (zoneId === 'brake_system') {
          status = issues.includes('fren') || issues.includes('jant') ? 'wear' : 'ok';
          findingText = status === 'ok' ? 'Fren ve jant bulgusu yok' : 'Fren / jant bakım gereksinimi';
        } else if (zoneId === 'electrical') {
          status = issues.includes('akü') || issues.includes('sinyal') ? 'repair' : 'ok';
          findingText = status === 'ok' ? 'Elektrik bulgusu yok' : 'Akü / sinyal arıza kaydı';
        } else if (zoneId === 'drivetrain') {
          status = issues.includes('sanziman') ? 'repair' : (issues.includes('zincir') || issues.includes('debriyaj')) ? 'wear' : 'ok';
          findingText = status === 'ok' ? 'Aktarma bulgusu yok' : 'Şanzıman / aktarma bakım kaydı';
        }
      }

      results.push({
        id: zoneId,
        displayLabel: zoneMeta.label,
        findingText,
        checked: isChecked,
        ui_anchor_norm: cfg.ui_anchor_norm,
        hit_radius_px: cfg.hit_radius_px,
        status,
        color: manifest.inspection_architecture.status_colors[status],
        logic: logic[zoneId] ?? {},
      });
    }
    return results;
  }

  function drawScaledAssetOn(targetCtx, img, anchorX, anchorY, scale, anchorNorm = [0.5, 0.92], flipX = false) {
    if (!img) return;
    const w = (img.naturalWidth ?? img.width) * scale;
    const h = (img.naturalHeight ?? img.height) * scale;
    if (!flipX) {
      targetCtx.drawImage(img, anchorX - w * anchorNorm[0], anchorY - h * anchorNorm[1], w, h);
      return;
    }
    targetCtx.save();
    targetCtx.translate(anchorX, anchorY);
    targetCtx.scale(-1, 1);
    targetCtx.drawImage(img, -w * anchorNorm[0], -h * anchorNorm[1], w, h);
    targetCtx.restore();
  }

  function drawScaledAsset(img, anchorX, anchorY, scale, anchorNorm = [0.5, 0.92], flipX = false) {
    drawScaledAssetOn(ctx, img, anchorX, anchorY, scale, anchorNorm, flipX);
  }

  let shadowSprite = null;
  function getShadowSprite() {
    if (shadowSprite) return shadowSprite;
    const sc = document.createElement('canvas');
    sc.width = 64;
    sc.height = 32;
    const sctx = sc.getContext('2d');
    sctx.fillStyle = 'rgba(5, 8, 10, 0.42)';
    sctx.beginPath();
    sctx.ellipse(32, 16, 31, 15, 0, 0, Math.PI * 2);
    sctx.fill();
    shadowSprite = sc;
    return sc;
  }

  function drawShadow(cx, cy, rx, ry) {
    ctx.drawImage(getShadowSprite(), cx - rx, cy - ry, rx * 2, ry * 2);
  }

  function drawScissorLinkage(bx, by, scale, currentDy) {
    const baseY = by + 25 * scale;
    const deckY = by + 154 * scale + currentDy;
    ctx.strokeStyle = '#3b4149';
    ctx.lineWidth = Math.max(2, 10 * scale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx - 65 * scale, baseY);
    ctx.lineTo(bx + 65 * scale, deckY - 30 * scale);
    ctx.moveTo(bx + 65 * scale, baseY);
    ctx.lineTo(bx - 65 * scale, deckY - 30 * scale);
    ctx.stroke();
  }

  function draw() {
    if (!manifest) return;
    const lvlData = manifest.levels[String(activeLevel)];
    if (!lvlData) return;

    syncCanvasResolution();
    ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
    const isIdentityCam = cam.zoom === 1 && cam.x === 960 && cam.y === 540;
    const cachedBg = ensureStaticCache(lvlData);
    if (!isIdentityCam || !cachedBg) {
      ctx.clearRect(0, 0, 1920, 1080);
    }
    ctx.save();
    if (!isIdentityCam) {
      ctx.translate(960, 540);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-cam.x, -cam.y);
    }

    // Layer 0: Cached static workshop background + fixed equipment
    if (cachedBg) {
      ctx.drawImage(cachedBg, 0, 0, 1920, 1080);
    } else {
      const bg = levelAssets.get(lvlData.background_id);
      if (bg) ctx.drawImage(bg, 0, 0, 1920, 1080);
      for (const eq of lvlData.fixed_equipment) {
        const img = levelAssets.get(eq.id);
        if (img) drawScaledAsset(img, eq.pos[0], eq.pos[1], eq.scale, [0.5, 0.9]);
      }
    }

    const queue = [];

    if (occupancyMode === 'live') {
      const alloc = getLiveAllocation(lvlData);
      lvlData.lifts.forEach((lift, idx) => {
        const slot = alloc.liftSlots[idx];
        const st = getBayRuntimeState(activeLevel, idx);
        queue.push({ kind: 'lift', y: lift.base_anchor[1], idx, lift, st, bike: slot.bike });
        if (slot.bike && slot.poseId) {
          const staffPos = lvlData.staff_positions[idx]?.foot_anchor;
          const staffScale = lvlData.staff_positions[idx]?.char_scale ?? 0.3;
          if (staffPos) {
            queue.push({ kind: 'staff', y: staffPos[1], pos: staffPos, scale: staffScale, poseId: slot.poseId });
          }
        }
      });
      for (const ws of alloc.waitSlots) {
        queue.push({ kind: 'wait', y: ws.wb.anchor[1], wb: ws.wb, bike: ws.bike });
      }
      if (alloc.liftSlots.some(s => s.bike)) {
        for (const eq of lvlData.portable_equipment) {
          queue.push({ kind: 'equip', y: eq.pos[1], eq });
        }
      }
    } else {
      const totalLifts = lvlData.lifts.length;
      const totalWaits = lvlData.waiting_bays.length;
      let activeLiftCount = totalLifts;
      let activeWaitCount = totalWaits;
      if (occupancyMode === 'empty') {
        activeLiftCount = 0;
        activeWaitCount = 0;
      } else if (occupancyMode === 'half_full') {
        activeLiftCount = Math.max(1, Math.ceil(totalLifts / 2));
        activeWaitCount = Math.max(1, Math.ceil(totalWaits / 2));
      }

      lvlData.lifts.forEach((lift, idx) => {
        const st = getBayRuntimeState(activeLevel, idx);
        const bike = idx < activeLiftCount ? getPreviewSlotBike(idx) : null;
        queue.push({ kind: 'lift', y: lift.base_anchor[1], idx, lift, st, bike });
        if (bike && occupancyMode !== 'empty') {
          const op = OPERATION_CONFIG[st.operation] ?? OPERATION_CONFIG.idle;
          const staffPos = lvlData.staff_positions[idx]?.foot_anchor;
          const staffScale = lvlData.staff_positions[idx]?.char_scale ?? 0.3;
          if (staffPos) {
            queue.push({ kind: 'staff', y: staffPos[1], pos: staffPos, scale: staffScale, poseId: op.staffPose });
          }
        }
      });

      for (let w = 0; w < activeWaitCount; w++) {
        const wb = lvlData.waiting_bays[w];
        const bike = getPreviewSlotBike(activeLiftCount + w);
        queue.push({ kind: 'wait', y: wb.anchor[1], wb, bike });
      }

      if (occupancyMode !== 'empty') {
        for (const eq of lvlData.portable_equipment) {
          queue.push({ kind: 'equip', y: eq.pos[1], eq });
        }
      }
    }

    queue.sort((a, b) => a.y - b.y);

    for (const item of queue) {
      if (item.kind === 'lift') {
        const { lift, st, bike, idx } = item;
        const [bx, by] = lift.base_anchor;
        const scale = lift.lift_scale;
        drawShadow(bx, by + 8, 120 * scale * 2.2, 42 * scale * 2.2);

        const isAtRest = Math.abs(st.progress - st.targetProgress) < 0.01;
        const totalDeckTravel = (lift.states.raised.deck_offset_y ?? -117) - (lift.states.lowered.deck_offset_y ?? 0);
        const currentDy = st.progress * totalDeckTravel;

        if (isAtRest) {
          const stateKey = st.progress > 0.75 ? 'raised' : st.progress > 0.25 ? 'half_raised' : 'lowered';
          const liftEntry = getDrawableAsset(`lift_layer_${stateKey}`);
          if (liftEntry) {
            ctx.drawImage(liftEntry.canvas, bx - 500 * scale, by - 720 * scale, 1024 * scale, 1024 * scale);
          }
        } else {
          const baseEntry = getDrawableAsset('lift_base_frame');
          const deckEntry = getDrawableAsset('lift_platform_deck');
          if (baseEntry) drawScaledAsset(baseEntry.canvas, bx, by + 20 * scale, scale * baseEntry.scaleAdjust, [0.5, 0.5]);
          drawScissorLinkage(bx, by, scale, currentDy);
          if (deckEntry) drawScaledAsset(deckEntry.canvas, bx, bike?.serviceKind?deckCenter(lift,st.progress)-65*scale:by - 120 * scale + currentDy, scale * deckEntry.scaleAdjust, [0.5, 0.5]);
        }

        if (idx === selectedLiftIndex) {
          ctx.save();
          ctx.strokeStyle = 'rgba(245, 145, 50, 0.85)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(bx, by + 6, 130 * scale * 2.1, 48 * scale * 2.1, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        if (bike) {
          const bikeEntry = getBikeDrawable(bike);
          const pos=placement(lift,st.progress,bike,bikeEntry);
          const {x:bikeX,y:bikeY,scale:bScale}=pos;
          const baseScale=lift.states.lowered.bike_scale;
          if (bikeEntry) {
            ctx.save();
            if(pos.deck!=null){
              ctx.transform(1,-pos.slope,0,1,0,pos.slope*pos.center);
              for(const side of [-1,1]){
                const dx=side*pos.w*.29;
                drawShadow(pos.center+dx,pos.deck-dx*(.32-pos.slope),95*baseScale,20*baseScale);
              }
            }
            else drawShadow(bikeX,bikeY+68*bScale,160*bScale,46*bScale);
            drawScaledAsset(bikeEntry.canvas, bikeX, bikeY, bScale * bikeEntry.scaleAdjust, [0.5, 0.5], true);
            ctx.restore();
          }

          if(occupancyMode==='live'){
            ctx.save();
            ctx.translate(pos.center??bikeX,pos.labelY??bikeY-134*bScale);
            // Keep the PDI badge legible on portrait phones without scaling the bike.
            const badge=bike.serviceKind==='PDI'?Math.max(baseScale,Math.min(2.5,900/(Math.max(1,canvas.clientWidth)*cam.zoom))):baseScale;
            ctx.scale(badge,badge);
            ctx.fillStyle='#151515';
            if(bike.serviceKind==='PDI')ctx.fillRect(-35,-25,70,33);
            else ctx.fillRect(-72,-25,144,33);
            ctx.fillStyle=bike.serviceKind==='Garanti'?'#8ae3cb':bike.serviceKind?'#ffad62':'#ffffff';
            ctx.font='bold 23px sans-serif';ctx.textAlign='center';
            ctx.fillText(bike.serviceKind??'Galeri',0,0);
            ctx.restore();
          }
          if (inspectionMode && idx === selectedLiftIndex) {
            const zones = computeBikeInspectionZones(bike);
            for (const z of zones) {
              const zx = bikeX + (1 - z.ui_anchor_norm[0] - 0.5) * pos.w;
              const zy = bikeY + (z.ui_anchor_norm[1] - 0.5) * pos.h-(pos.slope??0)*(zx-(pos.center??bikeX));
              const r = z.hit_radius_px * 0.45;
              ctx.save();
              ctx.strokeStyle = z.color;
              ctx.fillStyle = z.id === selectedZoneId ? `${z.color}55` : `${z.color}22`;
              ctx.lineWidth = z.id === selectedZoneId ? 3.5 : 2;
              ctx.beginPath();
              ctx.arc(zx, zy, r, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            }
          }
        }
      } else if (item.kind === 'wait') {
        const { wb, bike } = item;
        const [wx, wy] = wb.anchor;
        const bikeEntry = getBikeDrawable(bike);
        if (bikeEntry) {
          drawShadow(wx, wy + 22, 56, 16);
          drawScaledAsset(bikeEntry.canvas, wx, wy, wb.bike_scale * bikeEntry.scaleAdjust, [0.5, 0.5], true);
        }
      } else if (item.kind === 'equip') {
        const { eq } = item;
        const entry = getDrawableAsset(eq.id);
        if (entry) {
          drawShadow(eq.pos[0], eq.pos[1] + 4, 42, 14);
          drawScaledAsset(entry.canvas, eq.pos[0], eq.pos[1], eq.scale * entry.scaleAdjust, [0.5, 0.9]);
        }
      } else if (item.kind === 'staff') {
        const entry = getDrawableAsset(item.poseId);
        if (entry) {
          drawShadow(item.pos[0], item.pos[1] + 2, 26, 9);
          drawScaledAsset(entry.canvas, item.pos[0], item.pos[1], item.scale * entry.scaleAdjust, [0.5, 0.94]);
        }
      }
    }

    ctx.restore();
  }

  // Pointer pan, pinch-to-zoom, and tap hit-testing
  const pointers = new Map();
  let dragStart = null;
  let pinchStartDist = 0;
  let pinchStartZoom = 1;

  function toWorldCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 1920;
    const ny = ((clientY - rect.top) / rect.height) * 1080;
    return {
      x: (nx - 960) / cam.zoom + cam.x,
      y: (ny - 540) / cam.zoom + cam.y,
    };
  }

  function handleCanvasClick(clientX, clientY) {
    if (!manifest) return;
    const lvlData = manifest.levels[String(activeLevel)];
    if (!lvlData) return;
    const pt = toWorldCoords(clientX, clientY);

    if (inspectionMode) {
      const lift = lvlData.lifts[selectedLiftIndex];
      if (lift) {
        const st = getBayRuntimeState(activeLevel, selectedLiftIndex);
        let bike = null;
        if (occupancyMode === 'live') {
          bike = getLiveAllocation(lvlData).liftSlots[selectedLiftIndex]?.bike ?? null;
        } else {
          bike = getPreviewSlotBike(selectedLiftIndex);
        }
        const pos=placement(lift,st.progress,bike,getBikeDrawable(bike));
        const {x:bikeX,y:bikeY}=pos;
        const zones = computeBikeInspectionZones(bike);
        for (const z of zones) {
          const zx = bikeX + (1 - z.ui_anchor_norm[0] - 0.5) * pos.w;
          const zy = bikeY + (z.ui_anchor_norm[1] - 0.5) * pos.h-(pos.slope??0)*(zx-(pos.center??bikeX));
          if (Math.hypot(pt.x - zx, pt.y - zy) <= z.hit_radius_px * 0.65) {
            selectedZoneId = z.id;
            scheduleRender();
            onSelectZone?.(z);
            return;
          }
        }
      }
    }

    let bestIdx = -1;
    const radius=22*1920/Math.max(1,canvas.getBoundingClientRect().width)/cam.zoom;
    let bestDist = Infinity;
    lvlData.lifts.forEach((lift, idx) => {
      const low=lift.states.lowered;
      const height=getBayRuntimeState(activeLevel,idx).progress;
      const current=occupancyMode==='live'?getLiveAllocation(lvlData).liftSlots[idx]?.bike:null;
      const pos=placement(lift,height,current,getBikeDrawable(current));
      const dx=pt.x-pos.x, dy=pt.y-pos.y;
      const base=Math.hypot(pt.x-lift.base_anchor[0],pt.y-lift.base_anchor[1]);
      const bike=Math.hypot(dx,dy);
      if (base>Math.max(radius,140) && bike>radius &&
          (Math.abs(dx)>pos.w/2 || Math.abs(dy)>pos.h/2)) return;
      const d=Math.min(bike,base);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });
    if (bestIdx >= 0) {
      selectedLiftIndex = bestIdx;
      scheduleRender();
      onSelectBay?.(bestIdx, getBayRuntimeState(activeLevel, bestIdx));
    }
  }

  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture?.(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      dragStart = { x: e.clientX, y: e.clientY, camX: cam.targetX, camY: cam.targetY, moved: false };
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchStartDist = Math.max(1,Math.hypot(a.x - b.x, a.y - b.y));
      pinchStartZoom = cam.targetZoom;
      dragStart = null;
    }
  });

  canvas.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchStartDist > 0) {
        cam.targetZoom = clamp(pinchStartZoom * (dist / pinchStartDist), 1.0, 2.4);
        scheduleRender();
      }
    } else if (pointers.size === 1 && dragStart) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      if (Math.hypot(dx, dy) > 6) dragStart.moved = true;
      const rect = canvas.getBoundingClientRect();
      const scaleX = 1920 / Math.max(1, rect.width) / cam.zoom;
      const scaleY = 1080 / Math.max(1, rect.height) / cam.zoom;
      cam.targetX = dragStart.camX - dx * scaleX;
      cam.targetY = dragStart.camY - dy * scaleY;
      scheduleRender();
    }
  });

  canvas.addEventListener('pointerup', e => {
    const wasTap = dragStart && !dragStart.moved && pointers.size === 1;
    pointers.delete(e.pointerId);
    if (wasTap) handleCanvasClick(e.clientX, e.clientY);
    dragStart = null;
  });

  canvas.addEventListener('pointercancel', e => {
    pointers.delete(e.pointerId);
    dragStart = null;
  });

  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    zoomBy(e.deltaY < 0 ? 0.18 : -0.18);
  }, { passive: false });

  function leave() {
    mounted=false;
    activeBranchData=null;
    bayOverrides.clear();
    loadGeneration++;
    activeLeaveGen = loadGeneration;
    activeRequiredSet = new Set();
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    clearStaticCache();
    for (const img of levelAssets.values()) {
      if (typeof img?.close === 'function') img.close();
      if (img && 'src' in img) img.src = '';
    }
    for (const mip of assetMipCache.values()) {
      if (mip?.canvas) {
        mip.canvas.width = 0;
        mip.canvas.height = 0;
      }
    }
    assetMipCache.clear();
    levelAssets.clear();
    pendingLoads.clear();
    bikeSpriteCache.clear();
    lastLoadedSignature = '';
    invalidateLiveAllocation();
    if (shadowSprite) {
      shadowSprite.width = 0;
      shadowSprite.height = 0;
      shadowSprite = null;
    }
  }

  function getSnapshot() {
    const lvlData = manifest?.levels?.[String(activeLevel)];
    const alloc = lvlData ? getLiveAllocation(lvlData) : null;
    const liftGeometry = lvlData?.lifts?.map((l, idx) => {
      const st = getBayRuntimeState(activeLevel, idx);
      const low = l.states.lowered;
      const high = l.states.raised;
      const bikeY = low.bike_anchor[1] + st.progress * (high.bike_anchor[1] - low.bike_anchor[1]);
      const deckDy = st.progress * ((high.deck_offset_y ?? -117) - (low.deck_offset_y ?? 0));
      const customer=alloc?.liftSlots[idx]?.bike;
      const sprite=customer?.serviceKind?getBikeDrawable(customer):null;
      const fit=sprite?placement(l,st.progress,customer,sprite):null;
      return {
        index: idx,
        operation: st.operation,
        liftState: st.liftState,
        progress: st.progress,
        bikeX: low.bike_anchor[0],
        bikeY,
        bikeScale: low.bike_scale,
        customerWidth:fit?(sprite.bounds.right-sprite.bounds.left)*fit.w/sprite.bounds.w:0,
        deckDy,
      };
    }) ?? [];

    const deltas = recentFrameDeltas.slice();
    const sorted = [...deltas].sort((a, b) => a - b);
    const avgFrameMs = deltas.length ? Number((deltas.reduce((s, v) => s + v, 0) / deltas.length).toFixed(2)) : 0;
    const p95FrameMs = sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] : 0;
    const maxFrameMs = sorted.length ? sorted[sorted.length - 1] : 0;

    return {
      devMode,
      activeLevel,
      occupancyMode,
      inspectionMode,
      selectedLiftIndex,
      selectedZoneId,
      cam: { ...cam },
      loadedAssetCount: levelAssets.size,
      missingAssets: [...activeRequiredSet].filter(id=>!levelAssets.has(id)).length,
      bikeSpriteCacheCount: bikeSpriteCache.size,
      staticCacheActive: Boolean(staticCacheCanvas && staticCacheLevel === activeLevel),
      rafActive: rafId !== 0,
      frameStats: { count: deltas.length, avgFrameMs, p95FrameMs, maxFrameMs },
      liftGeometry,
      operations: OPERATION_CONFIG,
      viewModel: alloc?.viewModel ?? null,
      liveAllocation: alloc ? {
        workingCount: alloc.liftSlots.filter(s=>s.activeWorking).length,
        waitingMasterCount: alloc.liftSlots.filter(s=>s.bike && !s.activeWorking).length,
        waitingLiftCount: alloc.viewModel.queue.length,
        teamCount: alloc.liftSlots.reduce((sum,s)=>sum+(s.worker ? 1+s.helpers.length : 0),0),
        serviceQueueCount: alloc.liftSlots.filter(s => s.bike).length,
        waitingCount: alloc.waitSlots.length,
        inspectionQueueCount: alloc.inspectionSlots.length,
        assignedStaffCount: alloc.liftSlots.filter(s => s.worker).length,
        assignedInspectorCount: alloc.inspectionSlots.filter(s => s.inspector).length,
      } : null,
    };
  }

  return {
    init,
    setLevel,
    setOccupancyMode,
    setInspectionMode,
    setLiftState,
    setLiftOperation,
    setBranch,
    setBikes,
    focusPreset,
    zoomBy,
    resetCamera,
    leave,
    getSnapshot,
    computeBikeInspectionZones,
  };
}
