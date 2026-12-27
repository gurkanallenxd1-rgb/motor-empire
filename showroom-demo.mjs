import {
  BRAND_CATALOG_MAP,
  createDemoShowroomSnapshot,
  createShowroomStage,
} from './showroom-stage.mjs';

const canvas = document.getElementById('showroom-canvas');
const lvlSel = document.getElementById('lvl');
const brandSel = document.getElementById('brand');
const contractSel = document.getElementById('contract');
const stockInfo = document.getElementById('stock-info');
const selTitle = document.getElementById('selection-title');
const altBox = document.getElementById('alt-container');
const perfInfo = document.getElementById('perf-info');

for (const brand of Object.keys(BRAND_CATALOG_MAP)) {
  const opt = document.createElement('option');
  opt.value = brand;
  opt.textContent = brand;
  brandSel.appendChild(opt);
}

function showSelection(payload) {
  altBox.replaceChildren();
  const b = payload.bike;
  selTitle.textContent = b
    ? `Seçili: ${payload.slotKey} (${payload.vehicleId}) — ${b.name} (${b.brand}, ${b.year})`
    : `Boş Slot: ${payload.slotKey}`;

  if (payload.alternatives?.length) {
    const label = document.createElement('span');
    label.className = 'muted';
    label.textContent = 'Yakındaki alternatifler:';
    altBox.appendChild(label);
    for (const alt of payload.alternatives) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = `${alt.slotId}: ${alt.bike?.name ?? 'Boş'}`;
      btn.addEventListener('click', () => showSelection({
        slotId: alt.slotId,
        slotKey: alt.slotKey,
        vehicleId: alt.vehicleId,
        bike: alt.bike,
        alternatives: [],
      }));
      altBox.appendChild(btn);
    }
  }
}

const stage = createShowroomStage({
  canvas,
  onSelectSlot: showSelection,
  onSelectZone: ({ zoneId }) => {
    altBox.replaceChildren();
    selTitle.textContent = `Seçili Bölge: ${zoneId}`;
  },
});

async function reload() {
  const level = Number(lvlSel.value) || 5;
  const brand = brandSel.value || 'Ducati';
  const status = contractSel.value || 'active';
  const snapshot = createDemoShowroomSnapshot(level, 120, [
    { brandId: brand, contractId: 'dealer:1:1', status, allowedActions: [] },
    { brandId: 'Kawasaki', contractId: 'dealer:1:2', status: 'active', allowedActions: [] },
    { brandId: 'KTM', contractId: 'dealer:1:3', status: 'suspended', allowedActions: [] },
    { brandId: 'BMW', contractId: 'dealer:1:4', status: 'active', allowedActions: [] },
  ]);
  stockInfo.textContent = `Stok: ${snapshot.occupiedStock}/${snapshot.totalStockCapacity} · Teşhir: ${snapshot.displayCapacity}+${snapshot.deliveryCapacity} · Depo: ${snapshot.occupiedStock - snapshot.displaySlots.filter(Boolean).length}`;
  await stage.loadLevel(snapshot);
}

document.getElementById('zoom-reset').addEventListener('click', () => stage.resetCamera());
document.getElementById('zoom-in').addEventListener('click', () => stage.zoomBy(0.3));
document.getElementById('zoom-out').addEventListener('click', () => stage.zoomBy(-0.3));
lvlSel.addEventListener('change', reload);
brandSel.addEventListener('change', reload);
contractSel.addEventListener('change', reload);

await reload();
function tick(ts) {
  stage.renderFrame(ts);
  const m = stage.getPerformanceMetrics();
  perfInfo.textContent = m.measured
    ? `FPS: ${m.avgFps} · p95: ${m.p95FrameMs} ms · Açılış: ${m.warmOpenMs?.toFixed(1) ?? '-'} ms · Varlık: ${m.loadedAssetCount}`
    : `Açılış: ${m.warmOpenMs?.toFixed(1) ?? '-'} ms · Varlık: ${m.loadedAssetCount} (kare ölçümü bekleniyor)`;
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
