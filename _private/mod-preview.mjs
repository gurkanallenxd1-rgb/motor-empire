import { modelOf, paintOptions } from '../bikes.mjs?v=0.16.1';
import { EXHAUST_CATALOG, exhaustById } from '../exhaust-catalog.mjs';
import { checkExhaustCompatibility, evaluateStreetLegality } from '../modifications.mjs';
import { renderSprite } from '../sprite-display.mjs?v=0.24-stage4.4.4';
import { resolveExhaustLayoutKey, supportsDynamicExhaustVisual } from '../exhaust-visuals.mjs?v=0.24-stage4.4.4';

import { exhaustFitments, exhaustInspectionRect } from '../exhaust-fitments.mjs?v=0.24-stage4.4.4';

import { pilotExhaustProducts } from '../exhaust-pilot-products.mjs';

const referenceLink = document.getElementById('product-reference-link');
const referenceLabel = document.getElementById('product-reference-label');
const grandPrixReference = { code: 'E5.Y.211.1.GPAN.TO', label: 'GPR New Grand Prix Evo Titanium',
  url: referenceLink.href };

const PILOT_BIKES = [
  { id: 'yamaha-mt25', year: 2024, name: 'Yamaha MT-25', label: 'Yamaha MT-25 (2024)' },
  { id: 'honda-cbr250r', year: 2011, name: 'Honda CBR250R', label: 'Honda CBR250R (2011)' },
  { id: 'yamaha-r25', year: 2024, name: 'Yamaha R25', label: 'Yamaha YZF-R25 (2024)' },
  { id: 'ktm-super-duke1390', year: 2024, name: 'KTM 1390 Super Duke R', label: 'KTM 1390 Super Duke R (2024)' },
  { id: 'kawasaki-z900', year: 2024, name: 'Kawasaki Z900', label: 'Kawasaki Z900 (2024)' },
  { id: 'honda-cbr250r', year: 2014, name: 'Honda CBR250R', label: 'Honda CBR250R (2014)' },
];

const EXTRA_PAINTS = [
  { name: 'Özel Kırmızı (#d93829)', color: '#d93829' },
  { name: 'Özel Mavi (#1d6fd6)', color: '#1d6fd6' },
  { name: 'Özel Turuncu (#e86a17)', color: '#e86a17' },
  { name: 'Özel Beyaz (#f2f2f2)', color: '#f2f2f2' },
];

const bikeSelect = document.getElementById('pilot-bike');
const exhaustSelect = document.getElementById('exhaust-part');
const paintSelect = document.getElementById('paint-color');
const damageRange = document.getElementById('exhaust-damage');
const damageOut = document.getElementById('exhaust-damage-val');
const bodyDamageCheck = document.getElementById('body-damage');
const removeBtn = document.getElementById('remove-exhaust');

const origCanvas = document.getElementById('canvas-original');
const origFallback = document.getElementById('fallback-original');
const modCanvas = document.getElementById('canvas-modified');
const modFallback = document.getElementById('fallback-modified');
const origLabel = document.getElementById('orig-label');
const modLabel = document.getElementById('mod-label');
const statusBadge = document.getElementById('status-badge');
const modMeta = document.getElementById('mod-meta');
const regionSelect = document.getElementById('exhaust-area');
const closeupGrid = document.getElementById('closeup-grid');
const closeupPairs = [
  [origCanvas, document.getElementById('closeup-original')],
  [modCanvas, document.getElementById('closeup-modified')],
];
let renderVersion = 0;
let closeupFit = null;

function renderCloseups() {
  if (!closeupFit) return;
  const [left, top, width, height] = exhaustInspectionRect(closeupFit, regionSelect.value);
  for (const [source, canvas] of closeupPairs) {
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const pixels = source.getContext('2d').getImageData(left, top, canvas.width, canvas.height);
    ctx.putImageData(pixels, 0, 0);
  }
  closeupGrid.hidden = false;
}

regionSelect.addEventListener('change', renderCloseups);

let activePartId = null;

function buildBaseBike(pilot) {
  const model = modelOf({ modelId: pilot.id, year: pilot.year, name: pilot.name });
  const paints = paintOptions(model) || [];
  const firstPaint = paints[0]?.color || paints[0]?.hex || '#292b2e';
  const selectedColor = paintSelect.value || firstPaint;
  const faults = bodyDamageCheck.checked ? ['grenaj', 'depo'] : [];
  return {
    id: `preview_${pilot.id}_${pilot.year}`,
    modelId: model?.id || pilot.id,
    name: model?.name || pilot.name,
    year: pilot.year,
    color: selectedColor,
    faults,
    damageRecords: bodyDamageCheck.checked ? [{ codes: ['grenaj', 'depo'] }] : [],
    stage: 'garage',
  };
}

function populatePaints(pilot) {
  const model = modelOf({ modelId: pilot.id, year: pilot.year, name: pilot.name });
  const factoryPaints = (paintOptions(model) || [])
    .map(p => ({ name: `Fabrika: ${p.label || p.name || p.color}`, color: p.color || p.hex }))
    .filter(p => p.color);
  const all = [...factoryPaints, ...EXTRA_PAINTS];
  const prev = paintSelect.value;
  paintSelect.innerHTML = '';
  for (const p of all) {
    const opt = document.createElement('option');
    opt.value = p.color;
    opt.textContent = p.name;
    paintSelect.appendChild(opt);
  }
  if (all.some(p => p.color === prev)) {
    paintSelect.value = prev;
  }
}

function populateExhausts(pilot) {
  const probeBike = buildBaseBike(pilot);
  const compatible = EXHAUST_CATALOG.filter(part => {
    if (part.systemType === 'original') return false;
    return checkExhaustCompatibility(probeBike, part, { ignoreStage: true }).compatible;
  });

  exhaustSelect.innerHTML = '';
  exhaustSelect.add(new Option('Fabrika egzozu', ''));
  for (const part of compatible) {
    const opt = document.createElement('option');
    opt.value = part.id;
    const typeLabel = part.systemType === 'full_system' ? 'Full System' : 'Slip-On';
    const verif = part.verificationStatus === 'verified' ? 'Doğrulanmış' : 'Doğrulanmamış';
    opt.textContent = `${part.brand} ${part.productName} (${typeLabel} · ${part.material} · ${verif})`;
    exhaustSelect.appendChild(opt);
  }
  if (compatible.length > 0) {
    activePartId = compatible[0].id;
    exhaustSelect.value = activePartId;
  } else {
    activePartId = null;
  }
}

function renderComparison() {
  const pilot = PILOT_BIKES[bikeSelect.selectedIndex] || PILOT_BIKES[0];
  const origBike = buildBaseBike(pilot);
  const modBike = buildBaseBike(pilot);
  const part = activePartId ? exhaustById(activePartId) : null;
  const reference = part?.id==='gpr-e5-y-211-1-gpan-to' ? grandPrixReference : pilotExhaustProducts[part?.id];
  referenceLink.hidden = !reference;
  referenceLabel.textContent = reference ? `${reference.label} · ${reference.code}` : 'Bu görünüm için ürün referansı seçilmedi.';
  if (reference) referenceLink.href = reference.url;
  const exDamage = Number(damageRange.value || 0);
  damageOut.textContent = `${exDamage}%`;

  if (part) {
    modBike.mods = {
      exhaust: {
        uid: `preview_uid_${part.id}`,
        partId: part.id,
        brand: part.brand,
        name: part.productName,
        systemType: part.systemType,
        material: part.material,
        condition: Math.max(0, 100 - exDamage),
        damage: exDamage,
      },
    };
  }

  const showDmg = bodyDamageCheck.checked;
  const version = ++renderVersion;
  closeupFit = null;
  closeupGrid.hidden = true;
  Promise.all([
    renderSprite(origCanvas, origFallback, origBike, null, { damage: showDmg }),
    renderSprite(modCanvas, modFallback, modBike, null, { damage: showDmg }),
  ]).then(() => {
    if (version !== renderVersion || origCanvas.hidden || modCanvas.hidden ||
        origCanvas.width !== 640 || origCanvas.height !== 480 ||
        modCanvas.width !== 640 || modCanvas.height !== 480) return;
    closeupFit = exhaustFitments[resolveExhaustLayoutKey(origBike)];
    renderCloseups();
  });

  origLabel.textContent = showDmg ? 'Stok + Gövde Hasarı' : 'Stok';
  if (part) {
    modLabel.textContent = part.systemType === 'full_system' ? 'Full System' : 'Slip-On';
    modLabel.className = 'mod-badge ok';
  } else {
    modLabel.textContent = 'Fabrika egzozu';
    modLabel.className = 'mod-badge warn';
  }

  const supported = supportsDynamicExhaustVisual(modBike);
  statusBadge.textContent = supported ? 'Dinamik 2D Aktif' : 'Desteklenmiyor';
  statusBadge.className = supported ? 'mod-badge ok' : 'mod-badge warn';

  const legality = part ? evaluateStreetLegality(part, { country: 'TR' }) : { status: 'street_legal', reason: 'Orijinal fabrika egzozu.' };
  const legText = legality.status === 'street_legal' ? 'TR Yol: Uygun'
    : legality.status === 'conditional' ? 'TR Yol: Koşullu (E-onay/dB/Katalizör)'
    : legality.status === 'race_only' ? 'Yalnızca Pist'
    : 'TR Yol: Bilinmiyor';

  const materials = { stainless: 'Paslanmaz çelik', carbon: 'Karbon', titanium: 'Titanyum' };
  const system = part?.systemType === 'full_system' ? 'Komple sistem' : 'Slip-on';
  modMeta.innerHTML = `
    <div><strong>Motosiklet:</strong> ${pilot.label}</div>
    <div><strong>Boya Kodu:</strong> ${modBike.color} (Egzoz boyadan izole)</div>
    <div><strong>Takılı Egzoz:</strong> ${part ? `${part.brand} ${part.productName} (${part.productCode})` : 'Fabrika egzozu'}</div>
    <div><strong>Tür / Malzeme:</strong> ${part ? `${system} / ${materials[part.material] ?? part.material}` : 'Fabrika egzozu'}</div>
    <div><strong>TR Yol Uygunluğu:</strong> ${legText}</div>
    <div><strong>Egzoz Hasarı:</strong> %${exDamage} (Gövde hasarından bağımsız)</div>
  `;
}

for (const p of PILOT_BIKES) {
  const opt = document.createElement('option');
  opt.value = `${p.id}:${p.year}`;
  opt.textContent = p.label;
  bikeSelect.appendChild(opt);
}

bikeSelect.addEventListener('change', () => {
  const pilot = PILOT_BIKES[bikeSelect.selectedIndex] || PILOT_BIKES[0];
  populatePaints(pilot);
  populateExhausts(pilot);
  renderComparison();
});

exhaustSelect.addEventListener('change', () => {
  activePartId = exhaustSelect.value;
  renderComparison();
});

paintSelect.addEventListener('change', renderComparison);
damageRange.addEventListener('input', renderComparison);
bodyDamageCheck.addEventListener('change', renderComparison);
removeBtn.addEventListener('click', () => {
  activePartId = null;
  exhaustSelect.value = '';
  renderComparison();
});

populatePaints(PILOT_BIKES[0]);
populateExhausts(PILOT_BIKES[0]);
renderComparison();
