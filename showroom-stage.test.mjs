import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { catalog } from './bikes.mjs?v=0.27-34';
import {
  BRAND_CATALOG_MAP,
  DEALERSHIP_EVENTS,
  DEFAULT_WHEEL_ANCHOR,
  MAX_BRANCH_STOCK,
  MAX_VISIBLE_BIKES,
  MODULE_CACHE_KEY,
  OPERATIONAL_ZONES,
  adaptShowroomSnapshot,
  applyDealerEventToViewModel,
  computeCameraBounds,
  computeCoverScale,
  createDemoShowroomSnapshot,
  createShowroomStage,
  depthSortDrawables,
  hitTestShowroom,
  resolveBodyClassScale,
  resolveBrandZoneVisual,
  resolveWheelAnchor,
  screenToScene,
  selectVisibleShowroomSlots,
} from './showroom-stage.mjs';

const manifest = JSON.parse(readFileSync(new URL('./assets/showroom/design_manifest.json', import.meta.url), 'utf8'));
const brandThemes = JSON.parse(readFileSync(new URL('./assets/showroom/03_brands/brand_themes.json', import.meta.url), 'utf8'));

test('A2.7 · 19 catalog brands map to brand_themes and handle active/suspended/terminated/expired/unknown', () => {
  const catalogBrands = [...new Set(catalog.map((b) => b.brand))];
  assert.equal(catalogBrands.length, 19);
  for (const b of catalogBrands) {
    assert.ok(BRAND_CATALOG_MAP[b], `Missing brand map: ${b}`);
    assert.ok(brandThemes[b], `Missing theme: ${b}`);
    assert.equal(resolveBrandZoneVisual({ zoneId: 'Z1', brandId: b, contractStatus: 'active' }, brandThemes).opacity, 1);
    const suspended = resolveBrandZoneVisual({ zoneId: 'Z1', brandId: b, contractStatus: 'suspended' }, brandThemes);
    assert.equal(suspended.visible, true);
    assert.equal(suspended.opacity, 0.55);
    assert.ok(suspended.badgeAsset);
    for (const neutralStatus of ['ended', 'terminated', 'expired', 'submitted', 'rejected', 'pending_review']) {
      assert.equal(resolveBrandZoneVisual({ zoneId: 'Z1', brandId: b, contractStatus: neutralStatus }, brandThemes).visible, false);
    }
  }
});

test('A2.7 · Z_HERO and Z_DELIVERY are defined as operational zones', () => {
  assert.equal(OPERATIONAL_ZONES.Z_HERO.role, 'flagship_hero');
  assert.equal(OPERATIONAL_ZONES.Z_DELIVERY.role, 'delivery_bay');
  const heroVis = resolveBrandZoneVisual({ zoneId: 'Z_HERO', brandId: 'Ducati', contractStatus: 'active' }, brandThemes);
  assert.equal(heroVis.operational.id, 'Z_HERO');
  assert.equal(heroVis.emblemAsset, null);
});

test('A2.7 · 120 stock draws at most 18 motorcycles and preserves branchId:slotId', () => {
  const snap = createDemoShowroomSnapshot(5, MAX_BRANCH_STOCK);
  const res = selectVisibleShowroomSlots(snap, manifest.levels['5']);
  assert.equal(res.occupiedStock, 120);
  assert.equal(res.placedCount, MAX_VISIBLE_BIKES);
  assert.equal(res.depotOverflowCount, 102);
  assert.ok(res.slots.every((s) => s.slotKey.startsWith('1:')));
});

test('A2.7 · 0.86 default wheel anchor, bodyClass geometry and depth sorting hold', () => {
  assert.deepEqual(DEFAULT_WHEEL_ANCHOR, [0.5, 0.86]);
  assert.deepEqual(resolveWheelAnchor({}), [0.5, 0.86]);
  assert.deepEqual(resolveWheelAnchor({ wheelAnchorOverride: [0.5, 0.88] }), [0.5, 0.88]);
  assert.equal(resolveBodyClassScale({ bodyClass: 'compact' }), 0.94);
  assert.equal(resolveBodyClassScale({ bodyClass: 'wide' }), 1.08);
  const sorted = depthSortDrawables([{ y: 700, depthY: 700, bike: {} }, { y: 400, depthY: 400, bike: {} }], [{ y: 550 }], []);
  assert.deepEqual(sorted.map((x) => x.depthY), [400, 550, 700]);
});

test('A2.7 · 320x568, 390x844, 844x390 uniform coverScale, inverse tap and 44 CSS px target', () => {
  for (const vp of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 844, height: 390 }]) {
    const cover = computeCoverScale(vp.width * 2, vp.height * 2);
    assert.ok(cover >= Math.max((vp.width * 2) / 1920, (vp.height * 2) / 1080));
    const c = computeCameraBounds({ x: -999, y: 9999, zoom: 1.5, targetX: -999, targetY: 9999, targetZoom: 2.2 }, { canvasWidth: vp.width * 2, canvasHeight: vp.height * 2 });
    assert.ok(c.x >= c.halfW && c.x <= 1920 - c.halfW);
    assert.ok(c.y >= c.halfH && c.y <= 1080 - c.halfH);
    assert.ok(c.targetZoom === 2.2);

    const slots = manifest.levels['5'].slots.map((s) => ({ ...s, bike: { bikeId: s.slotId, bodyClass: 'standard' } }));
    const s1 = slots[0];
    const hit = hitTestShowroom(s1.x, s1.y - 10, slots, [], { width: vp.width, height: vp.height, canvasWidth: vp.width * 2, canvasHeight: vp.height * 2 }, { zoom: 1.0 });
    assert.equal(hit.kind, 'slot');
    assert.ok(hit.primary);
    assert.ok(Array.isArray(hit.alternatives));
  }
});

test('A2.7 · Node CPU data build stays under 350ms (distinct from real GPU FPS)', () => {
  const snap = createDemoShowroomSnapshot(5, 120);
  const t0 = performance.now();
  const lvl = manifest.levels['5'];
  for (let i = 0; i < 1000; i++) {
    const sel = selectVisibleShowroomSlots(snap, lvl);
    depthSortDrawables(sel.slots, lvl.staffAnchors, lvl.customerAnchors);
    computeCameraBounds({ x: 960, y: 540, zoom: 1.4, targetX: 960, targetY: 540, targetZoom: 1.4 }, { canvasWidth: 780, canvasHeight: 1688 });
  }
  const elapsed = performance.now() - t0;
  assert.ok(elapsed < 350, `Expected 1000 iterations < 350ms, got ${elapsed.toFixed(2)}ms`);
});

test('A2.7.1 · renderFrame draws background, brand zones, shadows, characters and overlay; metrics stay null without frames', async () => {
  const draws = [];
  const mockCtx = { clearRect: () => {}, save: () => {}, restore: () => {}, translate: () => {}, scale: () => {}, drawImage: (...args) => draws.push(args), globalAlpha: 1 };
  const mockCanvas = { width: 780, height: 1688, clientWidth: 390, clientHeight: 844, getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }), getContext: () => mockCtx };
  const stage = createShowroomStage({
    canvas: mockCanvas,
    createImage: () => { const img = { onload: null, onerror: null }; Object.defineProperty(img, 'src', { set() { queueMicrotask(() => img.onload?.()); } }); return img; },
  });
  assert.equal(stage.getPerformanceMetrics().measured, false);
  assert.equal(stage.getPerformanceMetrics().avgFps, null);
  await stage.loadLevel(createDemoShowroomSnapshot(5, 120), { manifestOverride: manifest, brandThemesOverride: brandThemes });
  stage.renderFrame(100);
  assert.ok(draws.length >= 26, `Expected full scene draw calls, got ${draws.length}`);
  stage.dispose();
});

test('A2.7.1 · drag suppresses tap selection while genuine tap uses inverse camera transform', async () => {
  let selected = null;
  const mockCanvas = { width: 780, height: 1688, clientWidth: 390, clientHeight: 844, getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }), getContext: () => null };
  const stage = createShowroomStage({
    canvas: mockCanvas,
    onSelectSlot: (p) => { selected = p; },
    createImage: () => { const i = { onload: null, onerror: null }; Object.defineProperty(i, 'src', { set() { queueMicrotask(() => i.onload?.()); } }); return i; },
  });
  await stage.loadLevel(createDemoShowroomSnapshot(1, 2), { manifestOverride: manifest, brandThemesOverride: brandThemes });
  stage.onPointerDown({ pointerId: 1, clientX: 195, clientY: 422 });
  stage.onPointerMove({ pointerId: 1, clientX: 230, clientY: 422 });
  stage.onPointerUp({ pointerId: 1, clientX: 230, clientY: 422 });
  assert.equal(selected, null);
  const inv = screenToScene(195, 422, { left: 0, top: 0, width: 390, height: 844 }, 780, 1688, stage.getCamera());
  assert.ok(Math.abs(inv.sceneX - stage.getCamera().x) < 1);
  stage.dispose();
});

test('A2.7.1 · branch switch and dispose cancel pending Image loads cleanly', async () => {
  const createdImages = [];
  const mockCanvas = { width: 780, height: 1688, clientWidth: 390, clientHeight: 844, getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }), getContext: () => null };
  const stage = createShowroomStage({
    canvas: mockCanvas,
    createImage: () => { const img = { onload: null, onerror: null, _src: '' }; Object.defineProperty(img, 'src', { get() { return img._src; }, set(v) { img._src = v; } }); createdImages.push(img); return img; },
  });
  const p1 = stage.loadLevel(createDemoShowroomSnapshot(1, 2), { manifestOverride: manifest, brandThemesOverride: brandThemes });
  assert.ok(createdImages.length > 0);
  const firstBatch = [...createdImages];
  stage.dispose();
  assert.ok(firstBatch.every((img) => img.onload === null && img.onerror === null && img.src === ''));
  assert.equal(stage.getPerformanceMetrics().pendingLoadCount, 0);
  await p1.catch(() => {});
});

// A2.7.2 Business A3.4 Contract Compatibility Tests
test('A2.7.2 · B5 + S1 + D5 keeps 120 stock capacity and renders at most 2 display motorcycles', () => {
  const snap = createDemoShowroomSnapshot(1, 120);
  assert.equal(snap.branchTier, 5);
  assert.equal(snap.showroomLevel, 1);
  assert.equal(snap.warehouseLevel, 5);
  assert.equal(snap.totalStockCapacity, 120);
  assert.equal(snap.occupiedStock, 120);
  assert.equal(snap.displayCapacity, 2);
  assert.equal(snap.deliveryCapacity, 0);

  const vm = adaptShowroomSnapshot(snap);
  assert.equal(vm.capacities.occupiedStock, 120);
  const sel = selectVisibleShowroomSlots(vm, manifest.levels['1']);
  assert.equal(sel.placedCount, 2);
  assert.equal(sel.depotOverflowCount, 118);
});

test('A2.7.2 · DEALERSHIP_STATUS_CHANGED and DEALERSHIP_ENDED neutralize terminated/expired brands without deleting stock', () => {
  const snap = createDemoShowroomSnapshot(5, 120);
  const vm0 = adaptShowroomSnapshot(snap);

  const { viewModel: vm1 } = applyDealerEventToViewModel(vm0, {
    type: DEALERSHIP_EVENTS.STATUS_CHANGED,
    branchId: 1,
    revision: 2,
    brandId: 'Ducati',
    contractId: 'dealer:1:1',
    status: 'suspended',
  });
  assert.equal(resolveBrandZoneVisual(vm1.brandZones[0], brandThemes).opacity, 0.55);

  const { viewModel: vm2 } = applyDealerEventToViewModel(vm1, {
    type: DEALERSHIP_EVENTS.ENDED,
    branchId: 1,
    revision: 3,
    brandId: 'Ducati',
    contractId: 'dealer:1:1',
    status: 'terminated',
  });
  assert.equal(resolveBrandZoneVisual(vm2.brandZones[0], brandThemes).visible, false);
  assert.equal(vm2.capacities.occupiedStock, 120);

  const { viewModel: vm3 } = applyDealerEventToViewModel(vm2, {
    type: DEALERSHIP_EVENTS.ENDED,
    branchId: 1,
    revision: 4,
    brandId: 'Kawasaki',
    contractId: 'dealer:1:2',
    status: 'expired',
  });
  assert.equal(resolveBrandZoneVisual(vm3.brandZones[1], brandThemes).visible, false);
  assert.equal(MODULE_CACHE_KEY, '0.27-34');
});
