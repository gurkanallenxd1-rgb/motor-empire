import {
  createEngineAudioPlayer,
  encodeWavPcm16,
  renderOfflineWaveSamples,
  resolveEngineAudioProfile,
  sampleAudioSourceLabel,
} from '../engine-audio.mjs';

const TEST_MODELS = [
  { modelId: 'yamaha-mt125', year: 2024, label: 'Yamaha MT-125 (2024) · Aşama 5.2 Referans · Tek Silindir VVA' },
  { modelId: 'rks-rz125', year: 2024, label: 'RKS RZ 125 (2024) · Aşama 5.7 Pilot · Sample-Based / Hybrid' },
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
const rzSynthBtn = document.getElementById('audio-rz-synth');
const rzNewBtn = document.getElementById('audio-rz-new');
const refFileInput = document.getElementById('audio-ref-file');
const refAudioEl = document.getElementById('audio-ref-player');
let rzMode = 'sample_hybrid'; // 'legacy55' | 'synthetic551' | 'sample_hybrid'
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
  const options = {
    equalLoudness: Boolean(eqCheckbox?.checked),
    legacyStage55: modelId === 'rks-rz125' && rzMode === 'legacy55',
    synthesisMode: modelId === 'rks-rz125' && rzMode === 'synthetic551' ? 'synthetic' : undefined,
  };
  return { bike, exhaust, options };
}

const sourceStatus = document.getElementById('audio-source-status');
const refStatus = document.getElementById('audio-ref-status');

function showAudioSource(profile) {
  const label = sampleAudioSourceLabel(profile);
  if (sourceStatus.textContent !== label) sourceStatus.textContent = label;
}

function renderSpecs() {
  const { bike, exhaust, options } = currentSetup();
  const p = resolveEngineAudioProfile(bike, exhaust, options);
  showAudioSource(p);
  const items = [
    ['Silindir / Düzen', `${p.cylinders} Silindir · ${p.engineLayout}`],
    ['Ateşleme Aralığı', p.firingInterval],
    ['Rölanti / Maks Devir', `${p.idleRpm} – ${p.maxRpm} d/d`],
    ['Egzoz & Karakter', `${p.partName} (${p.soundCharacter})`],
    ['Gövde / Susturucu Formantı', `${p.baseResonanceHz} Hz / ${p.canisterFreqHz} Hz (${p.canisterGainDb >= 0 ? '+' : ''}${p.canisterGainDb} dB)`],
    ['Mimari / Banka / A-B', `${p.audioMode === 'sample_hybrid' ? `Sample-Based (${p.sampleBankId})` : p.legacyStage55 ? 'Eski Sentetik 5.5' : p.customSynth ? 'Sentetik 5.5.1' : 'Sentetik'} · ${p.equalLoudness ? 'Eşit Ses' : 'Doğal dB'}`],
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
  onStateChange: ({ state, rpm, profile }) => {
    const active = state === 'starting' || state === 'running';
    if (active) showAudioSource(profile);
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
    if (player.start(bike, exhaust, options)) player.setThrottle(Number(throttleInput.value) / 100);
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
  const { bike, exhaust, options } = currentSetup();
  const { state } = player.getStatus();
  if ((state === 'stopped' || state === 'stopping') && pct > 0) {
    player.start(bike, exhaust, options);
  }
  player.setThrottle(pct / 100);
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
  if (rzOldBtn && rzSynthBtn && rzNewBtn) {
    rzOldBtn.hidden = !isRz;
    rzSynthBtn.hidden = !isRz;
    rzNewBtn.hidden = !isRz;
    rzOldBtn.classList.toggle('primary', isRz && rzMode === 'legacy55');
    rzSynthBtn.classList.toggle('primary', isRz && rzMode === 'synthetic551');
    rzNewBtn.classList.toggle('primary', isRz && rzMode === 'sample_hybrid');
  }
}

rzOldBtn?.addEventListener('click', () => {
  modelSelect.value = 'rks-rz125:2024';
  rzMode = 'legacy55';
  if (eqCheckbox) eqCheckbox.checked = true;
  syncABLabels();
  restartIfRunning();
});

rzSynthBtn?.addEventListener('click', () => {
  modelSelect.value = 'rks-rz125:2024';
  rzMode = 'synthetic551';
  if (eqCheckbox) eqCheckbox.checked = true;
  syncABLabels();
  restartIfRunning();
});

rzNewBtn?.addEventListener('click', () => {
  modelSelect.value = 'rks-rz125:2024';
  rzMode = 'sample_hybrid';
  if (eqCheckbox) eqCheckbox.checked = true;
  syncABLabels();
  restartIfRunning();
});

refFileInput?.addEventListener('change', () => {
  const file = refFileInput.files?.[0];
  if (!file) return;
  refAudioEl.pause();
  if (refAudioEl.dataset.objUrl) URL.revokeObjectURL(refAudioEl.dataset.objUrl);
  const url = URL.createObjectURL(file);
  refStatus.textContent = 'Referans dosyası yükleniyor…';
  refAudioEl.dataset.objUrl = url;
  refAudioEl.src = url;
  refAudioEl.hidden = false;
});

refAudioEl.addEventListener('loadedmetadata', () => {
  refStatus.textContent = 'Yerel referans oynatmaya hazır.';
});
refAudioEl.addEventListener('error', () => {
  refStatus.textContent = 'Referans açılamadı. Geçerli bir WAV, MP3 veya M4A dosyası seçin.';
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
