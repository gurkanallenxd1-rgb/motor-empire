import { createGarageRenderer } from './art.mjs?v=0.22-stage3-g7';
import { catalog, paintOptions } from './bikes.mjs?v=0.16.1';
import { bikeBounds, fitGarage, garageBikeAt, garageLayout, garageParking } from './garage-layout.mjs?v=0.18.4';
import { paintBay, paintStation, paintWorkshop, paintWorkshopForeground, workshopArt } from './garage-scene.mjs?v=0.16.1';
import { spriteKey, watchSprite } from './sprite-display.mjs?v=0.22-stage3-g7';
import { damageLayers, drawVisualDamage, visualDamageDescription } from './visual-damage.mjs?v=0.22-stage3-g7';
import { graphicsOptions, prototypeAllowed } from './graphics/config.mjs';
import { createRenderer } from './graphics/renderer.mjs';

const byId = id => document.getElementById(id);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const activeRepair = new Set(['repairing', 'claiming', 'internalRepair']);

const STAGE_LABELS = {
  ready: 'Sağlam · Satışa hazır',
  unchecked: 'Hasarlı · Ekspertiz bekliyor',
  inspected: 'Hasarlı · Ekspertizli',
  repairing: 'Tamirde',
  internalRepair: 'Şube atölyesinde tamirde',
  listed: 'Satışta',
};

const FAULT_SETS = [
  ['grenaj', 'ayna', 'sinyal'],
  ['grenaj', 'depo', 'manet', 'jant'],
  ['grenaj', 'depo', 'ayna', 'agir'],
  ['grenaj', 'sinyal', 'ayaklik'],
];

const capacitySelect = byId('capacity');
const renderModeSelect = byId('render-mode');
const quality3dWrap = byId('quality-3d-wrap');
const quality3dSelect = byId('quality-3d');
const occupancySelect = byId('occupancy');
const conditionSelect = byId('condition-mix');
const fleetModeSelect = byId('fleet-mode');
const singleModelWrap = byId('single-model-wrap');
const singleModelSelect = byId('single-model');
const compareSelect = byId('compare-capacity');
const rerollButton = byId('reroll-fleet');
const metricFps = byId('metric-fps');
const metricDraw = byId('metric-draw');
const metricLoad = byId('metric-load');
const metricMemory = byId('metric-memory');
const scene2dEl = byId('garage-scene');
const bar2dEl = byId('camera-bar-2d');
const host3dEl = byId('garage-3d-host');
const bar3dEl = byId('camera-bar-3d');
const status3dEl = byId('status-3d');
const reset3dBtn = byId('reset-3d-camera');
const scenarioSummary = byId('scenario-summary');
const primarySpec = byId('primary-spec');
const compareSpec = byId('compare-spec');
const inspector = byId('bike-inspector');
const inspectorTitle = byId('inspector-title');
const inspectorMeta = byId('inspector-meta');

for (const model of [...catalog].sort((a, b) => a.brand.localeCompare(b.brand, 'tr') || a.name.localeCompare(b.name, 'tr'))) {
  const year = model.lastYear;
  singleModelSelect.append(new Option(`${model.name} (${year})`, model.id));
}

let seedOffset = 0;
let currentPrimaryParking = [];
let currentCompareParking = [];
let loadRunToken = 0;
let lastDrawDurationMs = 0;
let renderer3d = null;
let renderer3dCapacity = 0;
let renderer3dLegacy = false;
let renderer3dFailed = false;

function dispose3d() {
  if (renderer3d) {
    renderer3d.dispose();
    renderer3d = null;
    renderer3dCapacity = 0;
    renderer3dLegacy = false;
  }
  host3dEl.replaceChildren();
  host3dEl.hidden = true;
  bar3dEl.hidden = true;
  scene2dEl.hidden = false;
  bar2dEl.hidden = false;
  metricMemory.textContent = '—';
}

function update3dMetrics() {
  if (!renderer3d) return;
  const m = renderer3d.metrics();
  if (m.drawMs > 0) metricDraw.textContent = `${m.drawMs.toFixed(1)} ms`;
  metricMemory.textContent = `${m.resources.geometries}G · ${m.resources.textures}T`;
}

function inspectBike(bike) {
  if (!bike) return;
  const layers = visualDamageDescription(bike);
  inspector.hidden = false;
  inspectorTitle.textContent = `${bike.name} (${bike.year}) · ${bike.colorName}`;
  inspectorMeta.textContent =
    `Durum: ${STAGE_LABELS[bike.stage] ?? bike.stage} · Bölme #${String((bike.slot ?? 0) + 1).padStart(2, '0')} · ` +
    (layers ? `Görünür hasarlar: ${layers}` : 'Görünür hasar yok');
}

byId('inspector-close').addEventListener('click', () => {
  inspector.hidden = true;
});

let calibrationEnabled = false;
let calBayIndex = 0;
let calRevision = 0;
const calSnapshots = new Map();

function snapshotPlan(plan) {
  if (!calSnapshots.has(plan.bays.length)) {
    calSnapshots.set(plan.bays.length, plan.bays.map(b => ({
      x: b.x, y: b.y, deckY: b.deckY, angle: b.angle, bikeWidth: b.bikeWidth, padW: b.padW, padH: b.padH,
    })));
  }
}

function drawCalibrationOverlay(ctx, layout) {
  if (!calibrationEnabled || !layout) return;
  ctx.save();
  if (layout.floorPolygons) {
    ctx.strokeStyle = 'rgba(68, 229, 255, 0.85)';
    ctx.fillStyle = 'rgba(68, 229, 255, 0.06)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 5]);
    for (const poly of layout.floorPolygons) {
      if (!poly.length) continue;
      ctx.beginPath();
      ctx.moveTo(poly[0][0], poly[0][1]);
      for (const [px, py] of poly.slice(1)) ctx.lineTo(px, py);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  for (const bay of layout.bays) {
    const selected = bay.index === calBayIndex;
    const box = bikeBounds(layout, bay);
    ctx.strokeStyle = selected ? '#ffb569' : 'rgba(158, 228, 184, 0.65)';
    ctx.lineWidth = selected ? 2 : 1.2;
    ctx.strokeRect(box.left, box.top, box.right - box.left, box.bottom - box.top);
    ctx.beginPath();
    ctx.moveTo(bay.x - 10, bay.y);
    ctx.lineTo(bay.x + 10, bay.y);
    ctx.moveTo(bay.x, bay.y - 10);
    ctx.lineTo(bay.x, bay.y + 10);
    ctx.stroke();
    ctx.fillStyle = selected ? '#ffb569' : '#9ee4b8';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`#${String(bay.index + 1).padStart(2, '0')} (${Math.round(bay.x)},${Math.round(bay.y)})`, bay.x + 8, bay.y - 8);
  }
  ctx.restore();
}

function onPrimarySelect(bike) {
  if (calibrationEnabled && bike) {
    const bay = currentPrimaryParking.find(p => p.bike.id === bike.id)?.bay;
    if (bay) {
      calBayIndex = bay.index;
      syncCalibrationUI();
    }
  }
  inspectBike(bike);
}

const drawPrimaryGarage = createGarageRenderer(byId('garage-scene'), onPrimarySelect, drawCalibrationOverlay);

function createComparisonRenderer(scene, onSelect, onRendered) {
  const canvas = scene.querySelector('canvas');
  const context = canvas.getContext('2d', { alpha: false });
  const zoomIn = byId('compare-zoom-in');
  const zoomOut = byId('compare-zoom-out');
  const zoomReset = byId('compare-zoom-reset');
  const output = byId('compare-zoom-value');
  const pointers = new Map();
  const sprites = new Map();
  const queued = new Map();
  const spriteLoads = new Map();
  const retryableSprites = new Set();
  let loads = 0;
  let layout;
  let background;
  let art;
  let raster = 1;
  let zones = new Map();
  let zoneKey = '';
  let parking = [];
  let signature = '';
  let visible = true;
  let frame = 0;
  let width = 0;
  let height = 0;
  let zoom = 1;
  let fit = 0;
  let maxZoom = 3;
  let centerX = 0;
  let centerY = 0;
  let gesture = false;

  const scale = () => fit * zoom;

  function invalidate() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(render);
  }

  function updateControls() {
    zoomIn.disabled = zoom >= maxZoom;
    zoomOut.disabled = zoom <= 1;
    scene.dataset.zoomed = String(zoom > 1);
    output.textContent = `%${Math.round(zoom * 100)}`;
  }

  function constrain() {
    const s = scale();
    if (!s) return;
    const halfX = Math.min(layout.width / 2, width / (2 * s));
    const halfY = Math.min(layout.height / 2, height / (2 * s));
    centerX = clamp(centerX, halfX, layout.width - halfX);
    centerY = clamp(centerY, halfY, layout.height - halfY);
  }

  function zoomAt(value, x = width / 2, y = height / 2) {
    const before = scale();
    if (!before) return;
    zoom = clamp(value, 1, maxZoom);
    const anchor = 1 / before - 1 / scale();
    centerX += (x - width / 2) * anchor;
    centerY += (y - height / 2) * anchor;
    constrain();
    updateControls();
    invalidate();
  }

  function shift(x, y) {
    if (zoom <= 1) return;
    const s = scale();
    centerX -= x / s;
    centerY -= y / s;
    constrain();
    invalidate();
  }

  function reset() {
    if (!layout) return;
    centerX = layout.width / 2;
    centerY = layout.height / 2;
    zoomAt(1);
  }

  function resize() {
    if (!layout) return;
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height || (width === bounds.width && height === bounds.height)) return;
    width = bounds.width;
    height = bounds.height;
    fit = fitGarage(layout, width, height);
    maxZoom = clamp(156 / (layout.bikeWidth * fit), 5, 16);
    zoom = clamp(zoom, 1, maxZoom);
    const dpr = Math.min(devicePixelRatio || 1, 3, Math.sqrt(2_000_000 / (width * height)));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    constrain();
    updateControls();
    invalidate();
  }

  function cacheBackground(next) {
    if (!background) background = document.createElement('canvas');
    art = undefined;
    raster = next.original ? 1 : Math.min(2, Math.sqrt(5_000_000 / (next.width * next.height)));
    background.width = Math.ceil(next.width * raster);
    background.height = Math.ceil(next.height * raster);
    workshopArt(next).then(asset => {
      if (layout !== next || !asset) return;
      art = asset;
      paintBackground();
      invalidate();
    });
  }

  function paintBackground() {
    const ctx = background.getContext('2d', { alpha: false });
    ctx.setTransform(raster, 0, 0, raster, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    paintWorkshop(ctx, layout, art);
    if (!layout.original) {
      for (const bay of layout.bays) {
        const zone = zones.get(bay.index) ?? bay.zone;
        if (zone !== bay.zone) paintBay(ctx, layout, bay, zone, art);
        paintStation(ctx, layout, bay, zone, art?.architecture);
      }
    }
  }

  function sceneSprite({ image, source }, bike) {
    const w = image.naturalWidth ?? image.width;
    const h = image.naturalHeight ?? image.height;
    const limit = layout?.bays.length <= 5 ? 640 : 480;
    const damage = damageLayers(bike);
    if (w <= limit && !damage.length) return image;
    const imageCanvas = document.createElement('canvas');
    imageCanvas.width = Math.min(w, limit);
    imageCanvas.height = Math.round(h * imageCanvas.width / w);
    const ctx = imageCanvas.getContext('2d');
    ctx.drawImage(image, 0, 0, imageCanvas.width, imageCanvas.height);
    if (damage.length && w === 640 && h === 480) {
      ctx.scale(imageCanvas.width / w, imageCanvas.height / h);
      drawVisualDamage(ctx, source, bike, damage);
    }
    return imageCanvas;
  }

  function loadQueued() {
    while (loads < 4 && queued.size) {
      const [key, bike] = queued.entries().next().value;
      queued.delete(key);
      if (!sprites.has(key)) continue;
      loads++;
      const token = {};
      spriteLoads.set(key, token);
      let started = false;
      let failed = true;
      const release = () => {
        if (started) return;
        started = true;
        loads--;
        queueMicrotask(loadQueued);
      };
      watchSprite(bike, sprite => {
        failed = !sprite || sprite.retry;
        if (sprite) sprites.set(key, sceneSprite(sprite, bike));
        invalidate();
        release();
      }, () => spriteLoads.get(key) === token).finally(() => {
        if (spriteLoads.get(key) === token) {
          spriteLoads.delete(key);
          if (failed) retryableSprites.add(key);
        }
        release();
      });
    }
  }

  function syncSprites() {
    const keys = new Set(parking.map(entry => entry.key));
    for (const key of sprites.keys()) if (!keys.has(key)) {
      sprites.delete(key);
      spriteLoads.delete(key);
      retryableSprites.delete(key);
    }
    for (const key of queued.keys()) if (!keys.has(key)) queued.delete(key);
    for (const { key, bike } of parking) if (key && (!sprites.has(key) || retryableSprites.delete(key))) {
      if (!sprites.has(key)) sprites.set(key, null);
      queued.set(key, bike);
    }
    loadQueued();
  }

  function drawBike(ctx, image, x, y, bikeWidth, stage, original, angle, bay) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle ?? (original ? -.36 : -.13));
    ctx.save();
    if (!original && angle === undefined) ctx.rotate(.01);
    const shadow = (sx, sy, w, h, opacity) => {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(w, h);
      const gradient = ctx.createRadialGradient(0, 0, .12, 0, 0, 1);
      gradient.addColorStop(0, `rgba(5,8,10,${opacity})`);
      gradient.addColorStop(.52, `rgba(5,8,10,${opacity * .46})`);
      gradient.addColorStop(1, '#05080a00');
      ctx.fillStyle = gradient;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    };
    const wr = bay?.wheelRear ?? [-0.25, 0.015];
    const wf = bay?.wheelFront ?? [0.26, 0.022];
    shadow(bikeWidth * .02, bikeWidth * .020, bikeWidth * .44, bikeWidth * .105, .65);
    shadow(bikeWidth * wr[0], bikeWidth * wr[1], bikeWidth * .14, bikeWidth * .054, .92);
    shadow(bikeWidth * wf[0], bikeWidth * wf[1], bikeWidth * .14, bikeWidth * .052, .94);
    ctx.restore();
    if (image) {
      const h = Math.min(bikeWidth * .85, bikeWidth * (image.naturalHeight ?? image.height) / (image.naturalWidth ?? image.width));
      ctx.drawImage(image, -bikeWidth / 2, -h * .90, bikeWidth, h);
    } else {
      ctx.fillStyle = '#e2b88e';
      ctx.textAlign = 'center';
      ctx.font = `700 ${bikeWidth * .115}px system-ui`;
      ctx.fillText(image === false ? 'Görsel yok' : '⋯', 0, -bikeWidth * .19);
    }
    if (activeRepair.has(stage) || stage === 'listed') {
      ctx.beginPath();
      ctx.arc(-bikeWidth * .38, -bikeWidth * .13, bikeWidth * .036, 0, 2 * Math.PI);
      ctx.fillStyle = activeRepair.has(stage) ? '#ffb569' : '#9ee4b8';
      ctx.fill();
    }
    ctx.restore();
  }

  function render() {
    frame = 0;
    if (!width || !height || !layout) return;
    const t0 = performance.now();
    const s = scale();
    const ox = width / 2 - centerX * s;
    const oy = height / 2 - centerY * s;
    const rx = canvas.width / width;
    const ry = canvas.height / height;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#171a1c';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(s * rx, 0, 0, s * ry, ox * rx, oy * ry);
    const left = Math.max(0, -ox / s);
    const top = Math.max(0, -oy / s);
    const right = Math.min(layout.width, (width - ox) / s);
    const bottom = Math.min(layout.height, (height - oy) / s);
    context.imageSmoothingQuality = 'high';
    context.drawImage(background, left * raster, top * raster, (right - left) * raster, (bottom - top) * raster, left, top, right - left, bottom - top);
    const drawEntries = list => {
      for (const entry of list) {
        const { bay, bike, key } = entry;
        const bounds = bikeBounds(layout, bay);
        if (!layout.original && (bounds.right < left || bounds.left > right || bounds.bottom < top || bounds.top > bottom)) continue;
        const isCustom = !layout.original && !layout.legacy;
        const deckY = isCustom ? (bay.deckY ?? (bay.zone === 'service' ? -20 : -6)) + (bay.bikeDy ?? 0) : 0;
        const bikeDx = isCustom ? (bay.bikeDx ?? 0) : 0;
        drawBike(context, sprites.get(key), bay.x + bikeDx, bay.y + deckY, bay.bikeWidth ?? layout.bikeWidth, bike.stage, layout.original, bay.angle, bay);
      }
    };
    if (layout.bays.length === 40 && !layout.legacy && !layout.original) {
      drawEntries(parking.filter(e => e.bay.zone === 'service'));
      paintWorkshopForeground(context, layout);
      drawEntries(parking.filter(e => e.bay.zone !== 'service'));
    } else {
      drawEntries(parking);
    }
    onRendered?.(performance.now() - t0);
  }

  function point(event) {
    const box = canvas.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  }

  function pair() {
    const [a, b] = pointers.values();
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) };
  }

  function select(pt) {
    if (!layout) return;
    const s = scale();
    const x = centerX + (pt.x - width / 2) / s;
    const y = centerY + (pt.y - height / 2) / s;
    const bike = garageBikeAt(layout, parking, x, y);
    if (bike) onSelect(bike);
  }

  canvas.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    pointers.set(event.pointerId, point(event));
    if (pointers.size > 1) gesture = true;
    if (event.isTrusted) canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    const last = pointers.get(event.pointerId);
    if (!last) return;
    const next = point(event);
    if (!gesture && Math.hypot(next.x - last.x, next.y - last.y) < 5) return;
    const pinch = pointers.size >= 2;
    const before = pinch ? pair() : null;
    gesture = true;
    pointers.set(event.pointerId, next);
    if (pinch) {
      const after = pair();
      if (before.distance > 3) zoomAt(zoom * after.distance / before.distance, before.x, before.y);
      shift(after.x - before.x, after.y - before.y);
    } else shift(next.x - last.x, next.y - last.y);
  });
  function release(event) {
    if (!pointers.delete(event.pointerId)) return;
    if (event.type === 'pointerup' && !gesture) select(point(event));
    if (!pointers.size) gesture = false;
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(name, release);
  canvas.addEventListener('keydown', event => {
    const shifts = { ArrowLeft: [64, 0], ArrowRight: [-64, 0], ArrowUp: [0, 64], ArrowDown: [0, -64] };
    if (shifts[event.key]) shift(...shifts[event.key]);
    else if (event.key === '+' || event.key === '=') zoomAt(zoom * 1.33);
    else if (event.key === '-') zoomAt(zoom / 1.33);
    else if (event.key === 'Home') reset();
    else return;
    event.preventDefault();
  });

  zoomIn.addEventListener('click', () => zoomAt(zoom * 1.33));
  zoomOut.addEventListener('click', () => zoomAt(zoom / 1.33));
  zoomReset.addEventListener('click', reset);
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  window.addEventListener('resize', resize);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible || document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      if (visible) resize();
      invalidate();
    }).observe(scene);
  }

  return (garage, next) => {
    const floorChanged = layout !== next;
    if (floorChanged) {
      cacheBackground(next);
      layout = next;
      zoom = 1;
      centerX = next.width / 2;
      centerY = next.height / 2;
      if (width) {
        fit = fitGarage(next, width, height);
        maxZoom = clamp(156 / (next.bikeWidth * fit), 5, 16);
      }
      updateControls();
    }
    parking = garage.map(entry => {
      const key = spriteKey(entry.bike);
      const damage = damageLayers(entry.bike);
      return { ...entry, key: damage.length ? JSON.stringify([key, damage]) : key };
    });
    zones = new Map(parking.filter(({ bay, zone }) => bay.zone !== zone).map(({ bay, zone }) => [bay.index, zone]));
    const nextZoneKey = JSON.stringify([...zones]);
    if (floorChanged || nextZoneKey !== zoneKey) {
      zoneKey = nextZoneKey;
      paintBackground();
    }
    const fingerprint = JSON.stringify(parking.map(({ bike, bay, key }) => [bike.id, bike.stage, bay.index, key]));
    if (floorChanged || fingerprint !== signature || retryableSprites.size) {
      signature = fingerprint;
      syncSprites();
      invalidate();
    }
    resize();
  };
}

const drawCompareGarage = createComparisonRenderer(byId('compare-scene'), inspectBike, ms => {
  lastDrawDurationMs = ms;
  metricDraw.textContent = `${ms.toFixed(1)} ms`;
});

function buildFleet(capacity, ratio, conditionMix, fleetMode, singleModelId, offset) {
  const count = ratio === 0 ? 0 : Math.min(capacity, Math.max(1, Math.round(capacity * ratio)));
  const singleModel = catalog.find(m => m.id === singleModelId) ?? catalog[0];
  const mixedStages = ['ready', 'unchecked', 'repairing', 'listed'];
  const bikes = [];
  for (let i = 0; i < count; i++) {
    const model = fleetMode === 'single'
      ? singleModel
      : catalog[(i * 7 + offset * 11) % catalog.length];
    const span = model.lastYear - model.firstYear + 1;
    const year = model.firstYear + ((i + offset) % span);
    const paints = paintOptions(model, year);
    const paint = paints[(i + offset) % paints.length];
    let stage;
    let faults = [];
    if (conditionMix === 'healthy') {
      stage = 'ready';
    } else if (conditionMix === 'damaged') {
      stage = i % 2 === 0 ? 'unchecked' : 'inspected';
      faults = FAULT_SETS[(i + offset) % FAULT_SETS.length];
    } else if (conditionMix === 'repairing') {
      stage = i % 2 === 0 ? 'repairing' : 'internalRepair';
      faults = ['grenaj', 'depo'];
    } else if (conditionMix === 'listed') {
      stage = 'listed';
    } else {
      stage = mixedStages[i % mixedStages.length];
      if (stage === 'unchecked') faults = FAULT_SETS[(i + offset) % FAULT_SETS.length];
      if (stage === 'repairing') faults = ['grenaj', 'depo'];
    }
    bikes.push({
      id: `test-bike-${capacity}-${i}`,
      modelId: model.id,
      name: model.name,
      year,
      color: paint.hex,
      colorName: paint.name,
      paintAccent: paint.accent,
      stage,
      slot: i,
      faults,
      damageRecords: [],
    });
  }
  return bikes;
}

async function measureLoadTime(primaryLayout, compareLayout, primaryFleet, compareFleet, token) {
  const start = performance.now();
  const allBikes = [...primaryFleet, ...compareFleet];
  const uniqueKeys = new Map();
  for (const bike of allBikes) {
    const key = spriteKey(bike);
    if (key && !uniqueKeys.has(key)) uniqueKeys.set(key, bike);
  }
  await Promise.all([
    workshopArt(primaryLayout),
    workshopArt(compareLayout),
    ...[...uniqueKeys.values()].map(bike => new Promise(resolve => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolve();
      };
      watchSprite(bike, () => done(), () => token === loadRunToken).then(done, done);
    })),
  ]);
  if (token === loadRunToken) {
    const elapsed = performance.now() - start;
    metricLoad.textContent = `${Math.round(elapsed)} ms`;
  }
}

function updateScenario() {
  const capacity = Number(capacitySelect.value);
  const occupancy = Number(occupancySelect.value);
  const conditionMix = conditionSelect.value;
  const fleetMode = fleetModeSelect.value;
  singleModelWrap.hidden = fleetMode !== 'single';
  const compareRaw = compareSelect.value;
  const compareLegacy = compareRaw.endsWith('-legacy');
  const compareV25 = compareRaw.endsWith('-v25');
  const compareCapacity = (compareLegacy || compareV25) ? Number(compareRaw.split('-')[0]) : Number(compareRaw);

  const primaryLayout = garageLayout(capacity);
  const baseCompare = garageLayout(compareCapacity);
  const compareLayout = compareLegacy
    ? { ...baseCompare, legacy: true, width: baseCompare.legacyWidth ?? baseCompare.width, height: baseCompare.legacyHeight ?? baseCompare.height, bays: baseCompare.legacyBays ?? baseCompare.bays, bikeWidth: baseCompare.legacyBikeWidth ?? baseCompare.bikeWidth }
    : compareV25
    ? { ...baseCompare, proceduralOnly: true, bays: baseCompare.bays.map(b => ({ ...b, deckY: b.zone === 'service' ? -4 : -1, bikeDx: 0, bikeDy: 0, angle: -0.17 })) }
    : baseCompare;
  const primaryFleet = buildFleet(capacity, occupancy, conditionMix, fleetMode, singleModelSelect.value, seedOffset);
  const compareFleet = compareCapacity === capacity
    ? primaryFleet
    : buildFleet(compareCapacity, occupancy, conditionMix, fleetMode, singleModelSelect.value, seedOffset);

  currentPrimaryParking = garageParking(primaryLayout, primaryFleet);
  currentCompareParking = garageParking(compareLayout, compareFleet);

  primarySpec.textContent = `${primaryLayout.name} · ${primaryLayout.area.toLocaleString('tr-TR')} m² · ${currentPrimaryParking.length}/${capacity}`;
  compareSpec.textContent = `${compareLegacy ? 'Eski · ' : compareV25 ? 'Aşama 2.5 · ' : compareCapacity === 2 ? 'Referans · ' : ''}${compareLayout.name} · ${compareLayout.area.toLocaleString('tr-TR')} m² · ${currentCompareParking.length}/${compareCapacity}`;
  scenarioSummary.textContent =
    `${capacity} bölmeli garajda ${primaryFleet.length} motosiklet gösteriliyor · Sağ panelde ${compareLegacy ? `eski ${compareCapacity} bölmeli ` : compareCapacity === 2 ? '2 bölmeli referans ' : compareCapacity + ' bölmeli '}garaj açık.`;

  const token = ++loadRunToken;
  const t0 = performance.now();
  snapshotPlan(primaryLayout);
  if (calibrationEnabled) syncCalibrationUI(primaryLayout);
  const want3d = renderModeSelect.value === '3d' || renderModeSelect.value === '3d-v41';
  const isLegacy3d = renderModeSelect.value === '3d-v41';
  quality3dWrap.hidden = !want3d;
  const settings3d = graphicsOptions({ mode: want3d ? '3d' : '2d', quality: quality3dSelect.value, meter: true });
  const can3d = want3d && (capacity === 10 || capacity === 20) && !renderer3dFailed;

  if (can3d) {
    scene2dEl.hidden = true;
    bar2dEl.hidden = true;
    host3dEl.hidden = false;
    bar3dEl.hidden = false;
    if (!renderer3d || renderer3dCapacity !== capacity || renderer3dLegacy !== isLegacy3d) {
      if (renderer3d) renderer3d.dispose();
      const canvas = document.createElement('canvas');
      canvas.id = 'preview-3d-canvas';
      canvas.setAttribute('aria-label', `${capacity} bölmeli 3D garaj sahnesi`);
      host3dEl.replaceChildren(canvas);
      try {
        renderer3d = createRenderer(canvas, settings3d, {
          select: bike => inspectBike(bike),
          status: value => {
            if (value === 'lost' || value === 'failed') {
              renderer3dFailed = true;
              status3dEl.textContent = 'WebGL bağlamı kayboldu, 2D garaja geçildi.';
              dispose3d();
              drawPrimaryGarage(currentPrimaryParking, undefined, undefined, primaryLayout, `preview-${capacity}-${calRevision}`);
            } else if (value === 'restart') {
              renderer3dFailed = false;
              updateScenario();
            }
          },
          fallbacks: count => {
            status3dEl.textContent = count
              ? `${count} motosiklet 2D sprite fallback ile gösteriliyor`
              : '3D sahne hazır';
          },
          measure: m => {
            if (m?.fps) metricFps.textContent = `${m.fps} FPS`;
            update3dMetrics();
          },
        }, { capacity, legacy3d: isLegacy3d });
        renderer3dCapacity = capacity;
        renderer3dLegacy = isLegacy3d;
      } catch {
        renderer3dFailed = true;
        status3dEl.textContent = 'WebGL 2 başlatılamadı, 2D garaj açık.';
        dispose3d();
      }
    }
    if (renderer3d) {
      renderer3d.updateOptions(settings3d);
      renderer3d.update(currentPrimaryParking);
      update3dMetrics();
      const elapsed3d = performance.now() - t0;
      metricLoad.textContent = `${Math.round(elapsed3d)} ms`;
    }
  } else {
    dispose3d();
    if (want3d && !(capacity === 10 || capacity === 20)) {
      scenarioSummary.textContent += ' (3D görünüm yalnızca 10 ve 20 kapasiteli garajlarda aktiftir; 2D gösteriliyor.)';
    }
    drawPrimaryGarage(currentPrimaryParking, undefined, undefined, primaryLayout, `preview-${capacity}-${calRevision}`);
    const primaryCallMs = performance.now() - t0;
    if (!lastDrawDurationMs) metricDraw.textContent = `${primaryCallMs.toFixed(1)} ms`;
    void measureLoadTime(primaryLayout, compareLayout, primaryFleet, compareFleet, token);
  }
  drawCompareGarage(currentCompareParking, compareLayout);
}

let fpsFrames = 0;
let fpsWindowStart = performance.now();
function tickFps(now) {
  fpsFrames++;
  const elapsed = now - fpsWindowStart;
  if (elapsed >= 200 || (fpsFrames >= 3 && elapsed >= 50)) {
    const fps = Math.round((fpsFrames * 1000) / elapsed);
    metricFps.textContent = `${fps} FPS`;
    fpsFrames = 0;
    fpsWindowStart = now;
  }
  requestAnimationFrame(tickFps);
}
requestAnimationFrame(tickFps);

reset3dBtn.addEventListener('click', () => renderer3d?.reset());
renderModeSelect.addEventListener('change', () => { renderer3dFailed = false; });
for (const el of [capacitySelect, renderModeSelect, quality3dSelect, occupancySelect, conditionSelect, fleetModeSelect, singleModelSelect, compareSelect]) {
  el.addEventListener('change', () => {
    if (el === capacitySelect && compareSelect.value.endsWith('-legacy')) {
      const candidate = `${capacitySelect.value}-legacy`;
      if ([...compareSelect.options].some(o => o.value === candidate)) compareSelect.value = candidate;
    }
    updateScenario();
  });
}
rerollButton.addEventListener('click', () => {
  seedOffset++;
  updateScenario();
});

updateScenario();

const calPanel = byId('calibration-panel');
const calToggle = byId('toggle-calibration');
const calBaySelect = byId('cal-bay');
const calX = byId('cal-x');
const calY = byId('cal-y');
const calDeckY = byId('cal-deck-y');
const calAngle = byId('cal-angle');
const calBikeWidth = byId('cal-bike-width');
const calPadW = byId('cal-pad-w');
const calPadH = byId('cal-pad-h');
const calJson = byId('cal-json');
const calCopyBtn = byId('cal-copy-json');
const calResetBtn = byId('cal-reset-bay');

function syncCalibrationUI(plan = garageLayout(Number(capacitySelect.value))) {
  snapshotPlan(plan);
  if (calBayIndex >= plan.bays.length) calBayIndex = 0;
  if (calBaySelect.options.length !== plan.bays.length) {
    calBaySelect.replaceChildren(...plan.bays.map(b => new Option(`#${String(b.index + 1).padStart(2, '0')} · ${b.zone}`, String(b.index))));
  }
  calBaySelect.value = String(calBayIndex);
  const bay = plan.bays[calBayIndex];
  calX.value = Math.round(bay.x);
  calY.value = Math.round(bay.y);
  calDeckY.value = Math.round(bay.deckY ?? 0);
  calAngle.value = (bay.angle ?? (plan.original ? -0.36 : -0.13)).toFixed(2);
  calBikeWidth.value = Math.round(bay.bikeWidth ?? plan.bikeWidth);
  calPadW.value = Math.round(bay.padW ?? 136);
  calPadH.value = Math.round(bay.padH ?? 54);
  calJson.value = JSON.stringify({
    capacity: plan.bays.length,
    visualBays: plan.bays.map(b => ({
      x: Math.round(b.x),
      y: Math.round(b.y),
      ...(b.deckY !== undefined ? { deckY: Math.round(b.deckY) } : {}),
      angle: Number((b.angle ?? (plan.original ? -0.36 : -0.13)).toFixed(2)),
      bikeWidth: Math.round(b.bikeWidth ?? plan.bikeWidth),
      ...(b.padW ? { padW: Math.round(b.padW), padH: Math.round(b.padH) } : {}),
    })),
  }, null, 2);
}

function applyCalibrationInput() {
  const plan = garageLayout(Number(capacitySelect.value));
  const bay = plan.bays[calBayIndex];
  if (!bay) return;
  bay.x = Number(calX.value) || bay.x;
  bay.y = Number(calY.value) || bay.y;
  bay.deckY = Number(calDeckY.value);
  bay.angle = Number(calAngle.value);
  bay.bikeWidth = Number(calBikeWidth.value) || plan.bikeWidth;
  if (!plan.bakedPads && !plan.original) {
    bay.padW = Number(calPadW.value) || 136;
    bay.padH = Number(calPadH.value) || 54;
  }
  calRevision++;
  updateScenario();
}

calToggle.addEventListener('click', () => {
  calibrationEnabled = !calibrationEnabled;
  calToggle.setAttribute('aria-pressed', String(calibrationEnabled));
  calPanel.hidden = !calibrationEnabled;
  calRevision++;
  updateScenario();
});

calBaySelect.addEventListener('change', () => {
  calBayIndex = Number(calBaySelect.value);
  calRevision++;
  updateScenario();
});

for (const input of [calX, calY, calDeckY, calAngle, calBikeWidth, calPadW, calPadH]) {
  input.addEventListener('input', applyCalibrationInput);
}

calResetBtn.addEventListener('click', () => {
  const cap = Number(capacitySelect.value);
  const plan = garageLayout(cap);
  const snap = calSnapshots.get(cap)?.[calBayIndex];
  if (snap && plan.bays[calBayIndex]) {
    Object.assign(plan.bays[calBayIndex], snap);
    calRevision++;
    updateScenario();
  }
});

calCopyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard?.writeText(calJson.value);
    calCopyBtn.textContent = 'Kopyalandı ✓';
    setTimeout(() => { calCopyBtn.textContent = 'JSON Kopyala'; }, 1500);
  } catch {
    calJson.select();
  }
});
