import {
  createEngineAudioPlayer,
  encodeWavPcm16,
  renderOfflineWaveSamples,
  resolveEngineAudioProfile,
} from '../engine-audio.mjs';

const TEST_MODELS = [
  { modelId: 'yamaha-mt125', year: 2024, label: 'Yamaha MT-125 (2024) · Aşama 5.2 Referans · Tek Silindir VVA' },
  { modelId: 'rks-rz125', year: 2024, label: 'RKS RZ 125 (2024) · Aşama 5.5.1 · Zontes Tek Silindir' },
  { modelId: 'yamaha-mt25', year: 2024, label: 'Yamaha MT-25 (2024) · Paralel Çift 180°' },
  { modelId: 'honda-cbr250r', year: 2011, label: 'Honda CBR250R (2011) · Tek Silindir 720°' },
  { modelId: 'yamaha-r25', year: 2024, label: 'Yamaha YZF-R25 (2024) · Paralel Çift 180°' },
  { modelId: 'yamaha-mt07', year: 2024, label: 'Yamaha MT-07 (2024) · Paralel Çift 270°' },
  { modelId: 'yamaha-tmax560', year: 2024, label: 'Yamaha TMAX 560 (2024) · Paralel Çift 360°' },
  { modelId: 'ktm-super-duke1390', year: 2024, label: 'KTM 1390 Super Duke R (2024) · V-Twin 75°' },
  { modelId: 'harley-iron883', year: 2020, label: 'Harley-Davidson Iron 883 · V-Twin 45°' },
  { modelId: 'yamaha-mt09', year: 2024, label: 'Yamaha MT-09 (2024) · 3 Silindir 240°' },
  { modelId: 'kawasaki-z900', year: 2024, label: 'Kawasaki Z900 (2024) · Sıralı 4 (180°)' },
  { modelId: 'yamaha-r1', year: 2024, label: 'Yamaha YZF-R1 (2024) · Sıralı 4 Crossplane CP4' },
  { modelId: 'ducati-panigale-v4', year: 2024, label: 'Ducati Panigale V4 (2024) · V4 Twin-Pulse' },
  { modelId: 'bmw-r1300gs', year: 2024, label: 'BMW R 1300 GS (2024) · Boxer 360°' },
];

const modelSelect = document.getElementById('audio-model');
const exhaustSelect = document.getElementById('audio-exhaust');
const damageInput = document.getElementById('audio-damage');
const damageOut = document.getElementById('audio-damage-val');
const throttleInput = document.getElementById('audio-throttle');
const throttleOut = document.getElementById('audio-throttle-val');
const eqCheckbox = document.getElementById('audio-equal-loudness');
const startBtn = document.getElementById('audio-start');
const blipLightBtn = document.getElementById('audio-blip-light');
const blipHalfBtn = document.getElementById('audio-blip-half');
const blipBtn = document.getElementById('audio-blip');
const abABtn = document.getElementById('audio-ab-a');
const abBBtn = document.getElementById('audio-ab-b');
const rzOldBtn = document.getElementById('audio-rz-old');
const rzNewBtn = document.getElementById('audio-rz-new');
let legacyStage55 = false;
const stopBtn = document.getElementById('audio-stop');
const downloadBtn = document.getElementById('audio-download');
const statusEl = document.getElementById('audio-status');
const specsEl = document.getElementById('audio-specs');

for (const m of TEST_MODELS) {
  modelSelect.append(new Option(m.label, `${m.modelId}:${m.year}`));
}

function currentSetup() {
  const [modelId, y] = modelSelect.value.split(':');
  const [kind, val] = exhaustSelect.value.split(':');
  const damage = Number(damageInput.value) || 0;
  const bike = { modelId, year: Number(y), name: modelId };
  const exhaust = kind === 'part'
    ? { partId: val, damage }
    : { systemType: kind, material: val, damage };
  const options = { equalLoudness: Boolean(eqCheckbox?.checked), legacyStage55: modelId === 'rks-rz125' && legacyStage55 };
  return { bike, exhaust, options };
}

function renderSpecs() {
  const { bike, exhaust, options } = currentSetup();
  const p = resolveEngineAudioProfile(bike, exhaust, options);
  const items = [
    ['Silindir / Düzen', `${p.cylinders} Silindir · ${p.engineLayout}`],
    ['Ateşleme Aralığı', p.firingInterval],
    ['Rölanti / Maks Devir', `${p.idleRpm} – ${p.maxRpm} d/d`],
    ['Egzoz & Karakter', `${p.partName} (${p.soundCharacter})`],
    ['Gövde / Susturucu Formantı', `${p.baseResonanceHz} Hz / ${p.canisterFreqHz} Hz (${p.canisterGainDb >= 0 ? '+' : ''}${p.canisterGainDb} dB)`],
    ['Darbe / Overrun / A-B', `${p.pulseWidthDeg}° · Pop %${Math.round(p.overrunPopProb * 100)} · ${p.equalLoudness ? 'Eşit Ses' : 'Doğal dB'}${p.legacyStage55 ? ' · Eski 5.5' : p.customSynth ? ' · Yeni 5.5.1' : ''}`],
  ];
  specsEl.replaceChildren(...items.map(([k, v]) => {
    const box = document.createElement('div');
    box.className = 'audio-spec-item';
    const label = document.createElement('span');
    label.textContent = k;
    const val = document.createElement('strong');
    val.textContent = v;
    box.append(label, val);
    return box;
  }));
}

const player = createEngineAudioPlayer({
  onStateChange: ({ state, rpm }) => {
    const active = state === 'starting' || state === 'running';
    startBtn.disabled = active;
    blipLightBtn.disabled = !active;
    blipHalfBtn.disabled = !active;
    blipBtn.disabled = !active;
    stopBtn.disabled = !active;
    statusEl.textContent = active ? `Çalışıyor · ${rpm.toLocaleString('tr-TR')} d/d` : state === 'stopping' ? 'Duruyor...' : 'Motor Kapalı';
  },
});

const restartIfRunning = () => {
  renderSpecs();
  const st = player.getStatus().state;
  if (st === 'starting' || st === 'running') {
    const { bike, exhaust, options } = currentSetup();
    player.start(bike, exhaust, options);
    const ratio = Number(throttleInput.value) / 100;
    if (ratio > 0) setTimeout(() => player.setThrottle(ratio, bike, exhaust), 340);
  }
};

modelSelect.addEventListener('change', restartIfRunning);
exhaustSelect.addEventListener('change', restartIfRunning);
eqCheckbox?.addEventListener('change', restartIfRunning);
damageInput.addEventListener('input', () => {
  damageOut.textContent = `%${damageInput.value}`;
  restartIfRunning();
});

throttleInput.addEventListener('input', () => {
  const pct = Number(throttleInput.value);
  throttleOut.textContent = pct === 0 ? 'Rölanti' : `%${pct}`;
  const { bike, exhaust } = currentSetup();
  player.setThrottle(pct / 100, bike, exhaust);
});

startBtn.addEventListener('click', () => {
  const { bike, exhaust, options } = currentSetup();
  player.start(bike, exhaust, options);
});

blipLightBtn.addEventListener('click', () => {
  const { bike, exhaust } = currentSetup();
  player.blipLight(bike, exhaust);
});
blipHalfBtn.addEventListener('click', () => {
  const { bike, exhaust } = currentSetup();
  player.blipHalf(bike, exhaust);
});
blipBtn.addEventListener('click', () => {
  const { bike, exhaust } = currentSetup();
  player.blipFull(bike, exhaust);
});

stopBtn.addEventListener('click', () => player.stop());

downloadBtn.addEventListener('click', () => {
  const { bike, exhaust, options } = currentSetup();
  const profile = resolveEngineAudioProfile(bike, exhaust, options);
  const samples = renderOfflineWaveSamples(profile, {
    durationSec: 2.5,
    sampleRate: 22050,
    rpmAt: (t, dur) => {
      if (t < 0.6) return profile.idleRpm;
      if (t < 1.3) return profile.idleRpm + (profile.maxRpm * 0.72 - profile.idleRpm) * ((t - 0.6) / 0.7);
      return profile.maxRpm * 0.72 - (profile.maxRpm * 0.72 - profile.idleRpm) * Math.min(1, (t - 1.3) / (dur - 1.3));
    },
  });
  const wav = encodeWavPcm16(samples, 22050);
  const blob = new Blob([wav], { type: 'audio/wav' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${profile.modelId}-${profile.systemType}-dmg${profile.damage}.wav`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
});

function syncABLabels() {
  const [modelId] = modelSelect.value.split(':');
  abBBtn.textContent = modelId === 'yamaha-mt125' ? 'B: MIVV X-M1 Full Sistem' : modelId === 'rks-rz125' ? 'B: MIVV GP Black (RZ 125)' : 'B: GPR Titanium Slip-On';
  const isOem = exhaustSelect.value === 'original:stock';
  abABtn.classList.toggle('primary', isOem);
  abBBtn.classList.toggle('primary', !isOem);
  const isRz = modelId === 'rks-rz125';
  if (rzOldBtn && rzNewBtn) {
    rzOldBtn.hidden = !isRz;
    rzNewBtn.hidden = !isRz;
    rzOldBtn.classList.toggle('primary', isRz && legacyStage55);
    rzNewBtn.classList.toggle('primary', isRz && !legacyStage55);
  }
}

rzOldBtn?.addEventListener('click', () => {
  modelSelect.value = 'rks-rz125:2024';
  legacyStage55 = true;
  if (eqCheckbox) eqCheckbox.checked = true;
  syncABLabels();
  restartIfRunning();
});

rzNewBtn?.addEventListener('click', () => {
  modelSelect.value = 'rks-rz125:2024';
  legacyStage55 = false;
  if (eqCheckbox) eqCheckbox.checked = true;
  syncABLabels();
  restartIfRunning();
});

abABtn.addEventListener('click', () => {
  exhaustSelect.value = 'original:stock';
  syncABLabels();
  restartIfRunning();
});

abBBtn.addEventListener('click', () => {
  const [modelId] = modelSelect.value.split(':');
  exhaustSelect.value = modelId === 'yamaha-mt125' ? 'part:mivv-y-067-lc4b' : modelId === 'rks-rz125' ? 'part:mivv-z-001-lxb' : 'part:gpr-e5-y-211-1-gpan-to';
  syncABLabels();
  restartIfRunning();
});

modelSelect.addEventListener('change', syncABLabels);
exhaustSelect.addEventListener('change', syncABLabels);
if ([...modelSelect.options].some(o => o.value === 'rks-rz125:2024')) modelSelect.value = 'rks-rz125:2024';
syncABLabels();
renderSpecs();
