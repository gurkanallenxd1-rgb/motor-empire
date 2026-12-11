import { modelEngineSpec } from './model-engine-specs.mjs';
import { exhaustById } from './exhaust-catalog.mjs';
import { computeLayerMix, createSampleBankManager, resolveSampleBankSpec } from './audio-sample-bank.mjs';

export function parseFiringAngles(firingInterval) {
  const raw = String(firingInterval || '720deg')
    .replace(/deg/gi, '')
    .split('-')
    .map(n => Number(n.trim()))
    .filter(n => Number.isFinite(n) && n > 0);
  if (!raw.length) return [0];
  const angles = [0];
  let acc = 0;
  for (let i = 0; i < raw.length - 1; i++) {
    acc += raw[i];
    angles.push(((acc % 720) + 720) % 720);
  }
  return angles;
}

const LAYOUT_CHARACTER = {
  single: { pulseWidthDeg: 38, crankSubWeight: 0.42, jitter: [0], barkFreqBias: 0.92, inertia: 0.85 },
  parallel_twin_180: { pulseWidthDeg: 29, crankSubWeight: 0.28, jitter: [0, 0.05], barkFreqBias: 1.0, inertia: 0.65 },
  parallel_twin_270: { pulseWidthDeg: 33, crankSubWeight: 0.34, jitter: [0, -0.09], barkFreqBias: 1.06, inertia: 0.78 },
  parallel_twin_360: { pulseWidthDeg: 32, crankSubWeight: 0.48, jitter: [0, 0.02], barkFreqBias: 0.96, inertia: 0.80 },
  v_twin: { pulseWidthDeg: 35, crankSubWeight: 0.38, jitter: [0, -0.14], barkFreqBias: 1.08, inertia: 0.88 },
  triple: { pulseWidthDeg: 26, crankSubWeight: 0.24, jitter: [0, 0.03, -0.03], barkFreqBias: 1.12, inertia: 0.68 },
  inline_4_180: { pulseWidthDeg: 21, crankSubWeight: 0.14, jitter: [0, 0.02, -0.01, 0.02], barkFreqBias: 1.18, inertia: 0.56 },
  inline_4_cp4: { pulseWidthDeg: 25, crankSubWeight: 0.30, jitter: [0, -0.08, 0.06, -0.05], barkFreqBias: 1.10, inertia: 0.62 },
  v4: { pulseWidthDeg: 24, crankSubWeight: 0.32, jitter: [0, -0.10, 0.05, -0.12], barkFreqBias: 1.15, inertia: 0.60 },
  boxer: { pulseWidthDeg: 34, crankSubWeight: 0.50, jitter: [0, -0.03], barkFreqBias: 0.90, inertia: 0.92 },
};

function resolveLayoutKey(spec) {
  if (!spec) return 'single';
  if (spec.engineLayout === 'parallel_twin') {
    if (String(spec.firingInterval).startsWith('270')) return 'parallel_twin_270';
    if (String(spec.firingInterval).startsWith('360')) return 'parallel_twin_360';
    return 'parallel_twin_180';
  }
  if (spec.engineLayout === 'inline_4') {
    return String(spec.firingInterval).startsWith('270') ? 'inline_4_cp4' : 'inline_4_180';
  }
  return LAYOUT_CHARACTER[spec.engineLayout] ? spec.engineLayout : 'single';
}

const SYSTEM_AUDIO_PRESETS = {
  original: {
    cutoffIdleHz: 520,
    cutoffMaxHz: 1650,
    qFactor: 1.35,
    drive: 0.16,
    masterGain: 0.54,
    overrunPopProb: 0.08,
    intakeNoiseGain: 0.08,
    highHarmonicGain: 0.22,
    pulseScale: 1.15,
    inertiaScale: 1.06,
    canisterFreqHz: 420,
    canisterGainDb: -3.2,
    canisterQ: 1.0,
    barkScale: 0.55,
  },
  slip_on: {
    cutoffIdleHz: 940,
    cutoffMaxHz: 3150,
    qFactor: 2.05,
    drive: 0.38,
    masterGain: 0.58,
    overrunPopProb: 0.45,
    intakeNoiseGain: 0.14,
    highHarmonicGain: 0.36,
    pulseScale: 0.88,
    inertiaScale: 0.94,
    canisterFreqHz: 680,
    canisterGainDb: 4.0,
    canisterQ: 1.8,
    barkScale: 1.15,
  },
  full_system: {
    cutoffIdleHz: 1380,
    cutoffMaxHz: 4850,
    qFactor: 2.55,
    drive: 0.62,
    masterGain: 0.62,
    overrunPopProb: 0.85,
    intakeNoiseGain: 0.20,
    highHarmonicGain: 0.48,
    pulseScale: 0.72,
    inertiaScale: 0.85,
    canisterFreqHz: 1020,
    canisterGainDb: 5.8,
    canisterQ: 2.3,
    barkScale: 1.50,
  },
  universal: {
    cutoffIdleHz: 1050,
    cutoffMaxHz: 3350,
    qFactor: 2.1,
    drive: 0.42,
    masterGain: 0.59,
    overrunPopProb: 0.52,
    intakeNoiseGain: 0.15,
    highHarmonicGain: 0.38,
    pulseScale: 0.86,
    inertiaScale: 0.94,
    canisterFreqHz: 760,
    canisterGainDb: 4.4,
    canisterQ: 1.9,
    barkScale: 1.25,
  },
};

const MATERIAL_AUDIO_MODS = {
  stock: { cutoffScale: 0.95, warmthDb: 1.5, crispScale: 0.85, bodyFreqScale: 0.96, canisterFreqScale: 0.90, canisterDbOffset: 0.0, pulseScale: 1.0 },
  stainless: { cutoffScale: 1.0, warmthDb: 2.0, crispScale: 1.0, bodyFreqScale: 1.0, canisterFreqScale: 1.0, canisterDbOffset: 0.4, pulseScale: 0.98 },
  titanium: { cutoffScale: 1.14, warmthDb: 1.2, crispScale: 1.22, bodyFreqScale: 1.08, canisterFreqScale: 1.24, canisterDbOffset: 1.2, pulseScale: 0.92 },
  carbon: { cutoffScale: 0.90, warmthDb: 4.2, crispScale: 0.86, bodyFreqScale: 0.84, canisterFreqScale: 0.74, canisterDbOffset: 0.8, pulseScale: 1.04 },
};

const PRODUCT_AUDIO_PROFILES = {
  'gpr-e5-y-211-1-gpan-to': {
    bodyFreqScale: 1.08,
    warmthDbOffset: 1.8,
    canisterFreqHz: 910,
    canisterGainDb: 5.4,
    canisterQ: 2.25,
    pulseScale: 0.84,
    barkBoost: 0.14,
    inertiaScale: 0.92,
  },
  'mivv-y-067-lc4b': {
    bodyFreqScale: 1.06,
    warmthDbOffset: 1.2,
    canisterFreqHz: 1060,
    canisterGainDb: 6.4,
    canisterQ: 2.45,
    pulseScale: 0.68,
    barkBoost: 0.18,
    inertiaScale: 0.84,
    blowdownShape: true,
  },
  'leovince-14457eu': {
    bodyFreqScale: 0.82,
    warmthDbOffset: 3.4,
    canisterFreqHz: 540,
    canisterGainDb: 4.8,
    canisterQ: 1.60,
    pulseScale: 0.78,
    barkBoost: 0.12,
    inertiaScale: 0.88,
    blowdownShape: true,
  },
  'arrow-51004pri-51019kz': {
    bodyFreqScale: 1.12,
    warmthDbOffset: 0.8,
    canisterFreqHz: 1180,
    canisterGainDb: 6.2,
    canisterQ: 2.60,
    pulseScale: 0.66,
    barkBoost: 0.20,
    inertiaScale: 0.83,
    blowdownShape: true,
  },
  'akrapovic-s-y2r1-cubss': {
    bodyFreqScale: 0.94,
    warmthDbOffset: 2.2,
    canisterFreqHz: 1120,
    canisterGainDb: 6.0,
    canisterQ: 2.30,
    pulseScale: 0.70,
    barkBoost: 0.18,
    inertiaScale: 0.84,
    blowdownShape: true,
  },
  'gpr-h194-de-cbr250r': {
    bodyFreqScale: 0.90,
    warmthDbOffset: 2.6,
    canisterFreqHz: 620,
    canisterGainDb: 4.5,
    canisterQ: 1.85,
    pulseScale: 0.86,
    barkBoost: 0.12,
    inertiaScale: 0.93,
  },
  'mivv-z-001-lxb': {
    bodyFreqScale: 1.04,
    warmthDbOffset: 1.6,
    canisterFreqHz: 1020,
    canisterGainDb: 6.2,
    canisterQ: 2.35,
    pulseScale: 0.70,
    barkBoost: 0.18,
    inertiaScale: 0.84,
    blowdownShape: true,
  },
  'gpr-e4-z-4-cat-m3-inox': {
    bodyFreqScale: 1.10,
    warmthDbOffset: 1.1,
    canisterFreqHz: 1140,
    canisterGainDb: 5.8,
    canisterQ: 2.50,
    pulseScale: 0.68,
    barkBoost: 0.19,
    inertiaScale: 0.83,
    blowdownShape: true,
  },
  'gpr-gpe4-z-4-cat-albe4': {
    bodyFreqScale: 0.88,
    warmthDbOffset: 2.8,
    canisterFreqHz: 690,
    canisterGainDb: 4.8,
    canisterQ: 1.75,
    pulseScale: 0.78,
    barkBoost: 0.13,
    inertiaScale: 0.88,
    blowdownShape: true,
  },
  'termignoni-d20009400itc-v4': {
    bodyFreqScale: 1.04,
    warmthDbOffset: 1.5,
    canisterFreqHz: 1280,
    canisterGainDb: 6.6,
    canisterQ: 2.50,
    pulseScale: 0.68,
    barkBoost: 0.22,
    inertiaScale: 0.82,
    blowdownShape: true,
  },
};

const RZ125_FFT_EXHAUST_PROFILES = {
  'mivv-z-001-lxb': {
    bodyFreqScale: 0.70,
    warmthDbOffset: 1.2,
    midBodyFreqHz: 315,
    midBodyGainDb: 8.8,
    midBodyQ: 1.60,
    canisterFreqHz: 1380,
    canisterGainDb: 6.8,
    canisterQ: 2.35,
    cutoffIdleOverrideHz: 1120,
    cutoffMaxOverrideHz: 3200,
    dampedQOverride: 0.86,
    pulseScale: 0.70,
    barkBoost: 0.24,
    inertiaScale: 0.84,
    blowdownShape: true,
  },
  'gpr-e4-z-4-cat-m3-inox': {
    bodyFreqScale: 0.64,
    warmthDbOffset: 0.6,
    midBodyFreqHz: 292,
    midBodyGainDb: 6.2,
    midBodyQ: 1.50,
    canisterFreqHz: 1150,
    canisterGainDb: 9.2,
    canisterQ: 1.85,
    cutoffIdleOverrideHz: 1480,
    cutoffMaxOverrideHz: 4500,
    dampedQOverride: 0.95,
    pulseScale: 0.66,
    barkBoost: 0.28,
    inertiaScale: 0.82,
    blowdownShape: true,
  },
  'gpr-gpe4-z-4-cat-albe4': {
    bodyFreqScale: 0.88,
    warmthDbOffset: 3.4,
    midBodyFreqHz: 325,
    midBodyGainDb: 5.4,
    midBodyQ: 1.40,
    canisterFreqHz: 690,
    canisterGainDb: 4.2,
    canisterQ: 1.65,
    cutoffIdleOverrideHz: 820,
    cutoffMaxOverrideHz: 2250,
    dampedQOverride: 0.76,
    pulseScale: 0.78,
    barkBoost: 0.14,
    inertiaScale: 0.88,
    blowdownShape: true,
  },
  'termignoni-d20009400itc-v4': {
    bodyFreqScale: 1.04,
    warmthDbOffset: 1.5,
    canisterFreqHz: 1280,
    canisterGainDb: 6.6,
    canisterQ: 2.50,
    pulseScale: 0.68,
    barkBoost: 0.22,
    inertiaScale: 0.82,
    blowdownShape: true,
  },
};

const MODEL_AUDIO_OVERRIDES = {
  'yamaha-mt125': {
    pulseWidthDeg: 12,
    blowdownShape: true,
    crankSubWeight: 0.26,
    flywheelInertia: 0.58,
    baseResonanceHz: 215,
    warmthDbBoost: 3.5,
    idleCutoffFloorHz: 820,
    maxCutoffFloorHz: 2450,
    idleMasterFloor: 0.62,
    idlePresenceFloor: 0.34,
    driveBoost: 0.16,
    intakeNoiseScale: 1.35,
    highOscType: 'triangle',
    highHarmonicMul: 3,
    highHarmonicScale: 0.55,
    dampedLowpassQ: 0.76,
    revBarkGain: 0.26,
    microJitter: 0.008,
    vvaRpm: 7400,
  },
  'rks-rz125-s55': {
    pulseWidthDeg: 13,
    blowdownShape: true,
    crankSubWeight: 0.28,
    flywheelInertia: 0.60,
    baseResonanceHz: 205,
    warmthDbBoost: 3.2,
    idleCutoffFloorHz: 790,
    maxCutoffFloorHz: 2350,
    idleMasterFloor: 0.60,
    idlePresenceFloor: 0.32,
    driveBoost: 0.14,
    intakeNoiseScale: 1.25,
    highOscType: 'triangle',
    highHarmonicMul: 3,
    highHarmonicScale: 0.50,
    dampedLowpassQ: 0.78,
    revBarkGain: 0.25,
    microJitter: 0.009,
    vvaRpm: 0,
  },
  'rks-rz125': {
    customSynth: 'rks-rz125-v2',
    pulseWidthDeg: 18,
    blowdownShape: true,
    crankSubWeight: 0.18,
    flywheelInertia: 0.64,
    baseResonanceHz: 165,
    warmthDbBoost: 1.0,
    midBodyFreqHz: 375,
    midBodyGainDb: 7.8,
    midBodyQ: 1.35,
    highpassHz: 22,
    cutoffIdleOverrideHz: 620,
    cutoffMaxOverrideHz: 1480,
    idleMasterFloor: 0.62,
    idlePresenceFloor: 0.36,
    driveBoost: 0.10,
    intakeNoiseScale: 0.85,
    highOscType: 'triangle',
    highHarmonicMul: 3,
    highHarmonicScale: 0.16,
    dampedLowpassQ: 0.72,
    revBarkGain: 0.18,
    microJitter: 0.011,
    vvaRpm: 0,
    coldIdleRpmOverride: 2350,
  },
  'yamaha-mt25': {
    dampedLowpassQ: 0.78,
    highOscType: 'triangle',
    highHarmonicMul: 2,
    highHarmonicScale: 0.50,
    revBarkGain: 0.28,
    microJitter: 0.009,
    titaniumSlipOnResonanceHz: 255,
    titaniumSlipOnWarmthBoost: 2.0,
    titaniumSlipOnBarkBoost: 0.12,
  },
};

export function resolveEngineAudioProfile(bike, exhaustOverride = null, options = {}) {
  const spec = modelEngineSpec(bike?.modelId || bike?.name || 'honda-cbr250r', bike?.year);
  const resolvedSpec = spec || {
    modelId: 'generic-single',
    modelName: bike?.name || 'Motosiklet',
    cc: 250,
    cylinders: 1,
    engineLayout: 'single',
    firingInterval: '720deg',
    idleRpm: 1400,
    maxRpm: 10500,
    exhaustExitCount: 1,
  };

  const ex = exhaustOverride || bike?.mods?.exhaust || null;
  const partId = ex?.partId || null;
  const catalogPart = partId ? exhaustById(partId) : null;
  const systemType = ex?.systemType || catalogPart?.systemType || 'original';
  const material = ex?.material || catalogPart?.material || (systemType === 'original' ? 'stock' : 'stainless');
  const damage = Math.max(0, Math.min(100, Number(ex?.damage ?? 0)));
  const equalLoudness = Boolean(options?.equalLoudness);

  const layoutKey = resolveLayoutKey(resolvedSpec);
  const layoutChar = LAYOUT_CHARACTER[layoutKey] || LAYOUT_CHARACTER.single;
  const sysPreset = SYSTEM_AUDIO_PRESETS[systemType] || SYSTEM_AUDIO_PRESETS.original;
  const matMod = MATERIAL_AUDIO_MODS[material] || MATERIAL_AUDIO_MODS.stainless;
  const isRz125 = resolvedSpec.modelId === 'rks-rz125';
  const prodAudio = (isRz125 && !options?.legacyStage55 ? RZ125_FFT_EXHAUST_PROFILES[partId] : null)
    ?? PRODUCT_AUDIO_PROFILES[partId]
    ?? null;
  const catSound = ex?.soundProfile || catalogPart?.soundProfile || null;
  const firingAngles = parseFiringAngles(resolvedSpec.firingInterval);

  const overrideKey = (isRz125 && options?.legacyStage55)
    ? 'rks-rz125-s55'
    : resolvedSpec.modelId;
  const modelOverride = MODEL_AUDIO_OVERRIDES[overrideKey] || null;
  const isTitaniumSlipOn = systemType === 'slip_on' && material === 'titanium';
  const ccNorm = Math.max(0.125, Math.min(1.5, (resolvedSpec.cc || 250) / 1000));
  const rawBaseRes = (isTitaniumSlipOn && modelOverride?.titaniumSlipOnResonanceHz)
    || modelOverride?.baseResonanceHz
    || Math.round((275 - 120 * Math.pow(ccNorm, 0.45)) * layoutChar.barkFreqBias);
  const bassShift = catSound?.bassBoost ? (1 - (catSound.bassBoost - 0.45) * 0.14) : 1;
  const baseResonanceHz = Math.round(rawBaseRes * (prodAudio?.bodyFreqScale ?? matMod.bodyFreqScale ?? 1) * bassShift);

  const dmgRatio = damage / 100;
  const coldIdleRpm = modelOverride?.coldIdleRpmOverride
    ?? Math.min(Math.round(resolvedSpec.idleRpm * 1.68), Math.round(resolvedSpec.maxRpm * 0.35));

  const highScreamScale = catSound?.highScream != null ? (0.88 + catSound.highScream * 0.24) : 1;
  const rawCutoffIdle = Math.round(sysPreset.cutoffIdleHz * matMod.cutoffScale * (1 + dmgRatio * 0.25));
  const rawCutoffMax = Math.round(sysPreset.cutoffMaxHz * matMod.cutoffScale * highScreamScale * (1 + dmgRatio * 0.18));
  const sysCutoffScale = sysPreset.cutoffIdleHz / SYSTEM_AUDIO_PRESETS.original.cutoffIdleHz;
  const cutoffIdleHz = prodAudio?.cutoffIdleOverrideHz
    ?? (modelOverride?.cutoffIdleOverrideHz && systemType === 'original'
      ? Math.round(modelOverride.cutoffIdleOverrideHz * (1 + dmgRatio * 0.22))
      : (modelOverride?.idleCutoffFloorHz
        ? Math.max(rawCutoffIdle, Math.round(modelOverride.idleCutoffFloorHz * Math.pow(sysCutoffScale, 0.55) * matMod.cutoffScale))
        : rawCutoffIdle));
  const cutoffMaxHz = prodAudio?.cutoffMaxOverrideHz
    ?? (modelOverride?.cutoffMaxOverrideHz && systemType === 'original'
      ? Math.round(modelOverride.cutoffMaxOverrideHz * (1 + dmgRatio * 0.18))
      : (modelOverride?.maxCutoffFloorHz
        ? Math.max(rawCutoffMax, Math.round(modelOverride.maxCutoffFloorHz * Math.pow(sysCutoffScale, 0.65) * matMod.cutoffScale * highScreamScale))
        : rawCutoffMax));

  const basePulse = modelOverride?.pulseWidthDeg ?? layoutChar.pulseWidthDeg;
  const pulseScale = (prodAudio?.pulseScale ?? sysPreset.pulseScale) * (matMod.pulseScale ?? 1);
  const pulseWidthDeg = Math.max(8, +(basePulse * pulseScale).toFixed(2));
  const blowdownShape = Boolean(modelOverride?.blowdownShape || prodAudio?.blowdownShape || systemType === 'full_system');

  const canisterFreqHz = Math.round(
    (prodAudio?.canisterFreqHz ?? (sysPreset.canisterFreqHz * (matMod.canisterFreqScale ?? 1)))
    * (catSound?.midCrispness != null ? (0.86 + catSound.midCrispness * 0.32) : 1)
  );
  const canisterGainDb = +(
    (prodAudio?.canisterGainDb ?? (sysPreset.canisterGainDb + (matMod.canisterDbOffset ?? 0)))
    + (catSound?.midCrispness != null ? (catSound.midCrispness - 0.40) * 2.2 : 0)
  ).toFixed(2);
  const canisterQ = +(prodAudio?.canisterQ ?? sysPreset.canisterQ).toFixed(2);

  const warmthDb = +(
    matMod.warmthDb
    + (modelOverride?.warmthDbBoost ?? 0)
    + (isTitaniumSlipOn ? (modelOverride?.titaniumSlipOnWarmthBoost ?? 0) : 0)
    + (prodAudio?.warmthDbOffset ?? 0)
    + (catSound?.bassBoost ? catSound.bassBoost * 2.4 : 0)
  ).toFixed(2);

  const drive = Math.min(0.95, +(sysPreset.drive + (modelOverride?.driveBoost ?? 0) + dmgRatio * 0.28).toFixed(3));
  const rawMaster = Math.min(0.88, Math.max(sysPreset.masterGain, modelOverride?.idleMasterFloor ?? 0) + dmgRatio * 0.08);
  const eqEnergyBoost = 1 + Math.max(0, warmthDb) * 0.042 + Math.max(0, canisterGainDb) * 0.038 + drive * 0.42;
  const masterGain = equalLoudness
    ? +Math.max(0.34, Math.min(0.72, 0.68 / Math.sqrt(eqEnergyBoost))).toFixed(4)
    : +rawMaster.toFixed(4);

  const flywheelInertia = +((modelOverride?.flywheelInertia ?? layoutChar.inertia) * (prodAudio?.inertiaScale ?? sysPreset.inertiaScale)).toFixed(3);
  const revBarkGain = +(
    ((modelOverride?.revBarkGain ?? 0.08) * (sysPreset.barkScale ?? 1))
    + (isTitaniumSlipOn ? (modelOverride?.titaniumSlipOnBarkBoost ?? 0) : 0)
    + (prodAudio?.barkBoost ?? 0)
  ).toFixed(4);

  const sampleBankSpec = (!options?.legacyStage55 && options?.synthesisMode !== 'synthetic')
    ? resolveSampleBankSpec(resolvedSpec.modelId, partId)
    : null;

  return {
    audioMode: sampleBankSpec ? 'sample_hybrid' : 'synthetic',
    sampleBankId: sampleBankSpec?.bankId || null,
    sampleBankLabel: sampleBankSpec?.label || null,
    sampleSourceMode: sampleBankSpec ? (sampleBankSpec.licensedAssetsBundled ? 'loading_samples' : 'hybrid_scaffold') : 'synthetic',
    modelId: resolvedSpec.modelId,
    modelName: resolvedSpec.modelName,
    cc: resolvedSpec.cc,
    cylinders: resolvedSpec.cylinders,
    engineLayout: resolvedSpec.engineLayout,
    layoutKey,
    firingInterval: resolvedSpec.firingInterval,
    firingAngles,
    idleRpm: resolvedSpec.idleRpm,
    coldIdleRpm,
    maxRpm: resolvedSpec.maxRpm,
    exhaustExitCount: resolvedSpec.exhaustExitCount || 1,
    partId,
    systemType,
    material,
    soundCharacter: catSound?.character || prodAudio?.character || `${systemType}_${material}`,
    equalLoudness,
    damage,
    partName: ex?.productName || ex?.name || catalogPart?.productName || 'Orijinal Fabrika Egzozu',
    pulseWidthDeg,
    blowdownShape,
    crankSubWeight: modelOverride?.crankSubWeight ?? layoutChar.crankSubWeight,
    cylinderJitter: layoutChar.jitter,
    flywheelInertia,
    customSynth: modelOverride?.customSynth ?? null,
    legacyStage55: Boolean(options?.legacyStage55),
    highpassHz: modelOverride?.highpassHz ?? 0,
    baseResonanceHz,
    midBodyFreqHz: prodAudio?.midBodyFreqHz ?? modelOverride?.midBodyFreqHz ?? 0,
    midBodyGainDb: prodAudio?.midBodyGainDb ?? modelOverride?.midBodyGainDb ?? 0,
    midBodyQ: prodAudio?.midBodyQ ?? modelOverride?.midBodyQ ?? 1.4,
    canisterFreqHz,
    canisterGainDb,
    canisterQ,
    cutoffIdleHz,
    cutoffMaxHz,
    qFactor: prodAudio?.dampedQOverride ?? modelOverride?.dampedLowpassQ ?? (sysPreset.qFactor * matMod.crispScale),
    dampedLowpassQ: prodAudio?.dampedQOverride ?? modelOverride?.dampedLowpassQ ?? null,
    warmthDb,
    drive,
    masterGain,
    idlePresenceFloor: modelOverride?.idlePresenceFloor ?? 0,
    vvaRpm: modelOverride?.vvaRpm ?? 0,
    highOscType: modelOverride?.highOscType ?? 'sawtooth',
    highHarmonicMul: modelOverride?.highHarmonicMul ?? 2,
    revBarkGain,
    microJitter: modelOverride?.microJitter ?? 0,
    overrunPopProb: Math.min(1, +( (catSound?.decelPop != null ? (0.55 * sysPreset.overrunPopProb + 0.45 * catSound.decelPop) : sysPreset.overrunPopProb) + dmgRatio * 0.30 ).toFixed(3)),
    intakeNoiseGain: +(sysPreset.intakeNoiseGain * (modelOverride?.intakeNoiseScale ?? 1)).toFixed(4),
    highHarmonicGain: +(sysPreset.highHarmonicGain * (modelOverride?.highHarmonicScale ?? 1) * highScreamScale).toFixed(4),
    leakHissGain: +(dmgRatio * 0.24).toFixed(4),
    rattleGain: +(dmgRatio * 0.22).toFixed(4),
    roughness: +(dmgRatio * 0.45).toFixed(4),
  };
}

export function sampleAudioSourceLabel(profile) {
  switch (profile?.sampleSourceMode) {
    case 'loading_samples': return 'Ses kayıtları yükleniyor';
    case 'licensed_samples': return 'Lisanslı ses kayıtları';
    case 'hybrid_partial_samples': return 'Lisanslı kayıtlar ve eksik katmanlar için sentetik ses';
    case 'hybrid_scaffold': return 'Gerçek kayıt yok. Sentetik ses kullanılıyor.';
    default: return '';
  }
}

export function buildRz125WaveCoeffs(harmonics = 28) {
  const baseReal = new Float32Array(harmonics + 1);
  const baseImag = new Float32Array(harmonics + 1);
  const evenReal = new Float32Array(harmonics + 1);
  const evenImag = new Float32Array(harmonics + 1);

  // Measured from 3jGfxicE8fI.wav (Stock RKS RZ 125 idle & high-RPM harmonics)
  const baseWeights = [0, 0.14, 0.92, 0.72, 0.88, 0.86, 0.84, 0.56, 0.48, 0.34, 0.30];
  // Measured from 3jGfxicE8fI.wav t=45.2s (~3850 RPM even-harmonic dominance)
  const evenWeights = [0, 0.08, 0.38, 0.14, 0.78, 0.16, 1.0, 0.20, 0.78, 0.18, 0.86, 0.16, 0.84];

  for (let n = 1; n <= harmonics; n++) {
    const bw = n < baseWeights.length ? baseWeights[n] : 0.22 / (1 + (n - 8) * 0.48);
    const ew = n < evenWeights.length
      ? evenWeights[n]
      : (n % 2 === 0 ? 0.36 / (1 + (n - 12) * 0.38) : 0.08 / (1 + (n - 12) * 0.45));
    const phi = n * 0.27;
    baseReal[n] = bw * Math.cos(phi);
    baseImag[n] = -bw * Math.sin(phi);
    evenReal[n] = ew * Math.cos(phi * 0.85);
    evenImag[n] = -ew * Math.sin(phi * 0.85);
  }
  return { real: baseReal, imag: baseImag, evenReal, evenImag };
}

export function buildCombustionWaveCoeffs(profile, harmonics = 44) {
  if (profile?.customSynth === 'rks-rz125-v2') {
    return buildRz125WaveCoeffs(Math.min(harmonics, 28));
  }
  const real = new Float32Array(harmonics + 1);
  const imag = new Float32Array(harmonics + 1);
  const angles = profile.firingAngles || [0];
  const jitter = profile.cylinderJitter || [0];
  const sigmaRad = ((profile.pulseWidthDeg || 28) * Math.PI) / 180;
  const invCount = 1 / Math.max(1, angles.length);

  for (let n = 1; n <= harmonics; n++) {
    const env = profile.blowdownShape
      ? 1 / (1 + Math.pow(n * sigmaRad * 1.15, 1.75))
      : Math.exp(-0.5 * (n * sigmaRad) * (n * sigmaRad));
    let a = 0;
    let b = 0;
    for (let k = 0; k < angles.length; k++) {
      const phi = (angles[k] * Math.PI) / 180;
      const amp = 1 + (jitter[k % jitter.length] || 0) + (profile.roughness || 0) * (k % 2 === 0 ? 0.12 : -0.15);
      a += amp * Math.cos(n * phi);
      b += amp * Math.sin(n * phi);
    }
    const scale = env * invCount;
    real[n] = a * scale;
    imag[n] = -b * scale;
  }

  real[2] += (profile.crankSubWeight || 0.25) * 0.55;
  real[1] += (profile.crankSubWeight || 0.25) * 0.25;

  return { real, imag };
}

function makeDistortionCurve(drive) {
  const n = 512;
  const curve = new Float32Array(n);
  const k = 1 + drive * 18;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x)) + 0.06 * drive * x * x;
  }
  return curve;
}

function createNoiseBuffer(ctx, seconds = 2) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0;
  let seed = 1337;
  for (let i = 0; i < len; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const white = (seed / 0xffffffff) * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.950 * b2 + white * 0.048;
    data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.05) * 1.4));
  }
  const fade = Math.min(1024, Math.floor(len * 0.05));
  for (let i = 0; i < fade; i++) {
    const w = i / fade;
    const tail = len - fade + i;
    const blended = data[i] * w + data[tail] * (1 - w);
    data[i] = blended;
    data[tail] = blended;
  }
  return buffer;
}

export function renderOfflineWaveSamples(profile, {
  durationSec = 2.0,
  sampleRate = 22050,
  rpmAt = null,
} = {}) {
  const total = Math.floor(durationSec * sampleRate);
  const out = new Float32Array(total);
  const waveCoeffs = buildCombustionWaveCoeffs(profile, profile.blowdownShape ? 44 : 28);
  const { real, imag, evenReal, evenImag } = waveCoeffs;
  const baseCutoff = profile.cutoffIdleHz;
  const maxCutoff = profile.cutoffMaxHz;
  const idle = profile.idleRpm || 1300;
  const maxRpm = profile.maxRpm || 11000;

  const makePeaking = (freq, q, gainDb) => {
    const A = Math.pow(10, (gainDb || 0) / 40);
    const w0 = (2 * Math.PI * Math.min(sampleRate * 0.42, Math.max(30, freq || 200))) / sampleRate;
    const alpha = Math.sin(w0) / (2 * Math.max(0.3, q || 1));
    const cosW0 = Math.cos(w0);
    const b0 = 1 + alpha * A;
    const b1 = -2 * cosW0;
    const b2 = 1 - alpha * A;
    const a0 = 1 + alpha / A;
    const a1 = -2 * cosW0;
    const a2 = 1 - alpha / A;
    return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0, x1: 0, x2: 0, y1: 0, y2: 0 };
  };
  const stepBiquad = (f, x) => {
    const y = f.b0 * x + f.b1 * f.x1 + f.b2 * f.x2 - f.a1 * f.y1 - f.a2 * f.y2;
    f.x2 = f.x1; f.x1 = x; f.y2 = f.y1; f.y1 = y;
    return y;
  };
  const makeHighpass = (freq, q) => {
    const w0 = (2 * Math.PI * Math.max(10, freq || 22)) / sampleRate;
    const alpha = Math.sin(w0) / (2 * Math.max(0.4, q || 0.707));
    const cosW0 = Math.cos(w0);
    const b0 = (1 + cosW0) / 2;
    const b1 = -(1 + cosW0);
    const b2 = (1 + cosW0) / 2;
    const a0 = 1 + alpha;
    const a1 = -2 * cosW0;
    const a2 = 1 - alpha;
    return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0, x1: 0, x2: 0, y1: 0, y2: 0 };
  };
  const makeLowpass2 = (freq, q) => {
    const w0 = (2 * Math.PI * Math.min(sampleRate * 0.44, Math.max(60, freq || 800))) / sampleRate;
    const alpha = Math.sin(w0) / (2 * Math.max(0.4, q || 0.72));
    const cosW0 = Math.cos(w0);
    const b0 = (1 - cosW0) / 2;
    const b1 = 1 - cosW0;
    const b2 = (1 - cosW0) / 2;
    const a0 = 1 + alpha;
    const a1 = -2 * cosW0;
    const a2 = 1 - alpha;
    return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0, x1: 0, x2: 0, y1: 0, y2: 0 };
  };
  const hpBq = profile.highpassHz > 0 ? makeHighpass(profile.highpassHz, 0.707) : null;
  const bodyBq = makePeaking(profile.baseResonanceHz || 210, 1.4, profile.warmthDb || 0);
  const midBodyBq = profile.midBodyFreqHz > 0 ? makePeaking(profile.midBodyFreqHz, profile.midBodyQ || 1.4, profile.midBodyGainDb || 0) : null;
  const canisterBq = makePeaking(profile.canisterFreqHz || 680, profile.canisterQ || 1.6, profile.canisterGainDb || 0);
  const lp2Bq = profile.customSynth === 'rks-rz125-v2' ? makeLowpass2(baseCutoff, profile.qFactor || 0.72) : null;

  let phase = 0;
  let lp = 0;
  let seed = 4242;

  for (let i = 0; i < total; i++) {
    const t = i / sampleRate;
    const rpm = rpmAt ? rpmAt(t, durationSec) : idle;
    const rpmNorm = Math.max(0, Math.min(1, (rpm - idle) / Math.max(1000, maxRpm - idle)));
    const fCycle = Math.max(2, rpm / 120);
    phase = (phase + (2 * Math.PI * fCycle) / sampleRate) % (2 * Math.PI);

    const isRzV2 = profile.customSynth === 'rks-rz125-v2' && evenReal;
    const evenBlend = isRzV2 ? Math.exp(-Math.pow((rpmNorm - 0.28) / 0.20, 2)) : 0;
    let sample = 0;
    for (let n = 1; n < real.length; n++) {
      if (fCycle * n > sampleRate * 0.45) break;
      const rn = isRzV2 ? (real[n] * (1 - 0.65 * evenBlend) + evenReal[n] * (0.85 * evenBlend)) : real[n];
      const in_ = isRzV2 ? (imag[n] * (1 - 0.65 * evenBlend) + evenImag[n] * (0.85 * evenBlend)) : imag[n];
      sample += rn * Math.cos(n * phase) + in_ * Math.sin(n * phase);
    }

    // High-RPM harmonic presence boost (+ VVA cam-switch lift when configured)
    if (rpmNorm > 0.35) {
      const highWeight = (rpmNorm - 0.35) / 0.65;
      const vvaBoost = profile.vvaRpm && rpm >= profile.vvaRpm ? 1.45 : 1.0;
      const firingFreq = fCycle * (profile.cylinders || 1) * (profile.highHarmonicMul ? profile.highHarmonicMul / 2 : 1);
      sample += Math.sin(2 * Math.PI * firingFreq * t) * highWeight * vvaBoost * (profile.highHarmonicGain || 0.3) * 0.45;
    }

    seed = (seed * 1664525 + 1013904223) >>> 0;
    const noise = (seed / 0xffffffff) * 2 - 1;
    sample += noise * (profile.intakeNoiseGain * 0.35 + profile.leakHissGain * 0.65);

    if (profile.rattleGain > 0) {
      sample += Math.sin(2 * Math.PI * 245 * t) * profile.rattleGain * (0.5 + 0.5 * noise);
    }

    if (hpBq) sample = stepBiquad(hpBq, sample);
    sample = stepBiquad(bodyBq, sample);
    if (midBodyBq) sample = stepBiquad(midBodyBq, sample);
    sample = stepBiquad(canisterBq, sample);

    const cutoff = baseCutoff + (maxCutoff - baseCutoff) * Math.pow(rpmNorm, 0.85);
    if (lp2Bq) {
      if (i % 64 === 0) {
        const upd = makeLowpass2(cutoff, profile.qFactor || 0.72);
        lp2Bq.b0 = upd.b0; lp2Bq.b1 = upd.b1; lp2Bq.b2 = upd.b2;
        lp2Bq.a1 = upd.a1; lp2Bq.a2 = upd.a2;
      }
      lp = stepBiquad(lp2Bq, sample);
    } else {
      const alpha = Math.min(0.95, (2 * Math.PI * cutoff) / (2 * Math.PI * cutoff + sampleRate));
      lp = lp + alpha * (sample - lp);
    }

    const limiterGate = rpm >= maxRpm * 0.975 && ((Math.floor(t * 13) % 2) === 1) ? 0.28 : 1.0;
    const driven = lp * limiterGate * (1 + profile.drive * 2.4);
    out[i] = Math.tanh(driven) * profile.masterGain;
  }
  return out;
}

export function encodeWavPcm16(samples, sampleRate = 22050) {
  const dataBytes = samples.length * 2;
  const buf = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buf);
  const writeStr = (off, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataBytes, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Uint8Array(buf);
}

/**
 * Stage 5.1 Web Audio API synthesis engine:
 * - Separate starter motor (solenoid + electric gear whine + compression cranking)
 *   and initial combustion catch layers
 * - Cold-start high idle that gradually settles to normal idle RPM
 * - Real-time RPM + throttle load physics loop (30 Hz) coupling light/half/full throttle
 * - High-RPM harmonic evolution and natural overrun deceleration
 * - Smooth spin-down engine stop and zero-click ramp transitions
 */
export function createEngineAudioPlayer({ onStateChange } = {}) {
  let ctx = null;
  let noiseBuffer = null;
  let state = 'stopped'; // 'stopped' | 'starting' | 'running' | 'stopping'
  let muted = false;
  let activeProfile = null;
  let currentRpm = 0;
  let throttle = 0; // 0..1
  let coldWarmupFactor = 0; // 1 -> 0 over cold start settle
  let startedAtMs = 0;
  const sampleBankManager = createSampleBankManager({
    maxCachedBanks: 2,
    renderExhaustFn: renderOfflineWaveSamples,
  });
  let nodes = null;
  let sampleNodes = null;
  let lastLayerMix = null;
  let startSeq = 0;
  let physicsTimer = null;
  let stopTimer = null;
  let blipTimer = null;
  let listenersBound = false;

  const notify = () => {
    if (typeof onStateChange === 'function') {
      onStateChange({
        state,
        muted,
        rpm: Math.round(currentRpm),
        throttle,
        profile: activeProfile,
        layerMix: lastLayerMix,
        bankStats: sampleBankManager.getStats(),
      });
    }
  };

  function ensureContext() {
    if (ctx) return ctx;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx({ latencyHint: 'interactive' });
    noiseBuffer = createNoiseBuffer(ctx, 2);
    bindLifecycleGuards();
    return ctx;
  }

  function unlock() {
    const c = ensureContext();
    if (!c) return false;
    if (c.state === 'suspended') {
      c.resume().catch(() => {});
      try {
        const b = c.createBuffer(1, 1, 22050);
        const s = c.createBufferSource();
        s.buffer = b;
        s.connect(c.destination);
        s.start(0);
      } catch {}
    }
    return true;
  }

  function clearTimers() {
    clearInterval(physicsTimer);
    clearTimeout(stopTimer);
    clearTimeout(blipTimer);
    physicsTimer = null;
    stopTimer = null;
    blipTimer = null;
  }

  function teardownNodes() {
    clearTimers();
    if (sampleNodes) {
      for (const layer of Object.values(sampleNodes.layers || {})) {
        try { layer.src?.stop(); } catch {}
        try { layer.src?.disconnect(); } catch {}
        try { layer.gain?.disconnect(); } catch {}
      }
      for (const n of [sampleNodes.exhaustBus, sampleNodes.mechanicalBus, sampleNodes.master]) {
        try { n?.disconnect(); } catch {}
      }
      sampleNodes = null;
      lastLayerMix = null;
    }
    if (!nodes) return;
    for (const src of [nodes.combOsc, nodes.evenBarkOsc, nodes.subOsc, nodes.highOsc, nodes.noiseSrc, nodes.rattleOsc]) {
      try { src?.stop(); } catch {}
      try { src?.disconnect(); } catch {}
    }
    for (const node of [
      nodes.combGain, nodes.evenBarkGain, nodes.subGain, nodes.highGain, nodes.shaper,
      nodes.combHighpass, nodes.bodyPeak, nodes.midBodyPeak, nodes.canisterPeak, nodes.lowpass,
      nodes.noiseFilter, nodes.noiseGain, nodes.leakFilter, nodes.leakGain,
      nodes.rattleGain, nodes.combBusGain, nodes.master,
    ]) {
      try { node?.disconnect(); } catch {}
    }
    nodes = null;
  }

  function bindLifecycleGuards() {
    if (listenersBound || typeof document === 'undefined') return;
    listenersBound = true;
    const suspendNow = () => {
      if (state !== 'stopped') stop({ immediate: true });
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) suspendNow();
    });
    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', suspendNow);
    }
  }

  function applyAudioParameters(rpm, thr, timeConstant = 0.04) {
    if (!ctx || !activeProfile) return;
    if (sampleNodes) {
      const t = ctx.currentTime;
      const inLimiter = thr >= 0.88 && rpm >= activeProfile.maxRpm * 0.968;
      const mix = computeLayerMix(sampleNodes.spec, rpm, thr, { inLimiter });
      lastLayerMix = mix;
      for (const [key, layer] of Object.entries(sampleNodes.layers)) {
        const target = mix[key];
        if (!target || !layer) continue;
        layer.gain.gain.setTargetAtTime(target.gain, t, timeConstant);
        layer.src.playbackRate.setTargetAtTime(target.playbackRate, t, timeConstant);
      }
      return;
    }
    if (!nodes) return;
    const p = activeProfile;
    const t = ctx.currentTime;
    const fCycle = Math.max(4, rpm / 120);
    const rpmNorm = Math.max(0, Math.min(1, (rpm - p.idleRpm) / Math.max(1000, p.maxRpm - p.idleRpm)));

    // Organic cycle-to-cycle micro-jitter during revving (keeps idle steady, prevents synth lock)
    const jitterScale = p.microJitter && rpmNorm > 0.08
      ? 1 + (Math.random() - 0.5) * p.microJitter * (0.35 + rpmNorm)
      : 1;
    nodes.combOsc.frequency.setTargetAtTime(fCycle * jitterScale, t, timeConstant);
    if (nodes.evenBarkOsc && nodes.evenBarkGain && nodes.combGain) {
      nodes.evenBarkOsc.frequency.setTargetAtTime(fCycle * jitterScale, t, timeConstant);
      const evenBlend = Math.exp(-Math.pow((rpmNorm - 0.28) / 0.20, 2));
      nodes.combGain.gain.setTargetAtTime(1 - 0.65 * evenBlend, t, timeConstant);
      nodes.evenBarkGain.gain.setTargetAtTime(0.85 * evenBlend, t, timeConstant);
    }
    // Sub-bass tapers slightly at high RPM so high-RPM stays crisp rather than muddy
    nodes.subOsc.frequency.setTargetAtTime(fCycle * 2 * jitterScale, t, timeConstant);
    const subLevel = p.customSynth === 'rks-rz125-v2'
      ? p.crankSubWeight * (0.35 - 0.18 * rpmNorm)
      : p.crankSubWeight * (0.48 - 0.18 * rpmNorm);
    const subFloor = p.customSynth === 'rks-rz125-v2' ? 0.03 : 0.05;
    nodes.subGain.gain.setTargetAtTime(Math.max(subFloor, subLevel), t, timeConstant);

    // VVA smoothstep factor (e.g. 7,000 -> 7,800 RPM cam switch on MT-125)
    const vvaFactor = p.vvaRpm
      ? Math.max(0, Math.min(1, (rpm - (p.vvaRpm - 400)) / 800))
      : 0;

    // High-RPM harmonic layer kicks in smoothly and steps up with VVA + throttle load
    const firingFreq = fCycle * (p.cylinders || 1);
    const highMul = p.highHarmonicMul || 2;
    nodes.highOsc.frequency.setTargetAtTime(firingFreq * highMul * jitterScale, t, timeConstant);
    const baseHigh = Math.max(0, (rpmNorm - 0.28) / 0.72) * p.highHarmonicGain * (0.55 + 0.45 * thr);
    const highLevel = baseHigh * (1 + vvaFactor * 0.45);
    nodes.highGain.gain.setTargetAtTime(highLevel, t, timeConstant);

    // Exhaust filter opens with BOTH RPM and throttle load; damped Q prevents nasal duck-quack
    const loadOpen = Math.max(p.idlePresenceFloor || 0, 0.65 * rpmNorm + 0.35 * thr);
    const vvaCutoffMul = 1 + vvaFactor * 0.22;
    const cutoff = (p.cutoffIdleHz + (p.cutoffMaxHz - p.cutoffIdleHz) * Math.pow(Math.min(1, loadOpen), 0.85)) * vvaCutoffMul;
    nodes.lowpass.frequency.setTargetAtTime(cutoff, t, timeConstant);
    const nextQ = p.dampedLowpassQ
      ? Math.min(0.92, p.dampedLowpassQ + thr * 0.08 + vvaFactor * 0.04)
      : (p.qFactor + thr * 0.55 + vvaFactor * 0.35);
    nodes.lowpass.Q.setTargetAtTime(nextQ, t, timeConstant);

    // Induction + exhaust-gas turbulence bark scales organically with throttle load and RPM
    const idleNoiseFloor = p.idlePresenceFloor ? 0.62 : 0.35;
    const barkLift = (p.revBarkGain || 0) * (0.45 * rpmNorm + 0.55 * thr);
    nodes.noiseFilter.frequency.setTargetAtTime(320 + rpmNorm * 1350 + thr * 520 + vvaFactor * 280, t, timeConstant);
    nodes.noiseGain.gain.setTargetAtTime(
      p.intakeNoiseGain * (idleNoiseFloor + 0.65 * rpmNorm + 0.85 * thr + vvaFactor * 0.28) + barkLift,
      t,
      timeConstant,
    );
  }

  function triggerOverrunPops(fromRpm) {
    if (!ctx || muted || !activeProfile) return;
    if (sampleNodes && sampleNodes.buffers?.decel) {
      const t0 = ctx.currentTime;
      const decelSrc = ctx.createBufferSource();
      decelSrc.buffer = sampleNodes.buffers.decel;
      const anchor = sampleNodes.spec.anchors.decel?.rpm || 4200;
      decelSrc.playbackRate.setValueAtTime(Math.max(0.75, Math.min(1.35, fromRpm / anchor)), t0);
      const decelGain = ctx.createGain();
      decelGain.gain.setValueAtTime(0.0001, t0);
      decelGain.gain.linearRampToValueAtTime(sampleNodes.spec.decelGain || 0.4, t0 + 0.02);
      decelGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.78);
      decelSrc.connect(decelGain);
      decelGain.connect(sampleNodes.exhaustBus);
      decelSrc.start(t0);
      decelSrc.stop(t0 + 0.82);
      return;
    }
    if (!nodes) return;
    const p = activeProfile;
    const intensity = Math.max(0, Math.min(1, (fromRpm - p.idleRpm) / Math.max(1500, p.maxRpm - p.idleRpm)));
    if (intensity < 0.14) return;
    const popCount = Math.round((1 + intensity * 4) * p.overrunPopProb);
    if (popCount <= 0) return;

    for (let i = 0; i < popCount; i++) {
      const delay = 0.08 + i * (0.09 + (i % 2) * 0.05);
      const t0 = ctx.currentTime + delay;
      const popSrc = ctx.createBufferSource();
      popSrc.buffer = noiseBuffer;
      const popFilter = ctx.createBiquadFilter();
      popFilter.type = 'bandpass';
      popFilter.frequency.setValueAtTime(165 + (i % 3) * 90 + (p.systemType === 'full_system' ? 120 : 0), t0);
      popFilter.Q.setValueAtTime(2.3, t0);
      const popGain = ctx.createGain();
      const peak = Math.min(0.52, (0.12 + 0.24 * p.overrunPopProb) * (0.5 + 0.5 * intensity));
      popGain.gain.setValueAtTime(0.0001, t0);
      popGain.gain.exponentialRampToValueAtTime(peak, t0 + 0.009);
      popGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.07);
      popSrc.connect(popFilter);
      popFilter.connect(popGain);
      popGain.connect(nodes.master);
      popSrc.start(t0, (i * 0.23) % 1.2, 0.085);
      popSrc.stop(t0 + 0.09);
    }
  }

  function triggerStarterAndCatch(profile) {
    if (!nodes || !ctx) return;
    const t0 = ctx.currentTime;
    const isRz125 = profile?.customSynth === 'rks-rz125-v2';

    // Layer 1A: Starter relay click + electric starter motor whine (0.00s -> 0.42s)
    const motorOsc = ctx.createOscillator();
    motorOsc.type = 'sawtooth';
    motorOsc.frequency.setValueAtTime(isRz125 ? 740 : 640, t0);
    motorOsc.frequency.linearRampToValueAtTime(isRz125 ? 890 : 790, t0 + 0.14);
    motorOsc.frequency.linearRampToValueAtTime(isRz125 ? 810 : 720, t0 + 0.36);
    const motorFilter = ctx.createBiquadFilter();
    motorFilter.type = 'bandpass';
    motorFilter.frequency.setValueAtTime(820, t0);
    motorFilter.Q.setValueAtTime(2.6, t0);
    const motorGain = ctx.createGain();
    motorGain.gain.setValueAtTime(0.0001, t0);
    motorGain.gain.linearRampToValueAtTime(muted ? 0 : 0.075, t0 + 0.03);
    motorGain.gain.setValueAtTime(muted ? 0 : 0.07, t0 + 0.34);
    motorGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.44);
    motorOsc.connect(motorFilter);
    motorFilter.connect(motorGain);
    motorGain.connect(nodes.master);
    motorOsc.start(t0);
    motorOsc.stop(t0 + 0.46);

    // Layer 1B: 4 rhythmic compression cranking pulses (~300 RPM cranking speed)
    for (let i = 0; i < 4; i++) {
      const st = t0 + 0.02 + i * 0.092;
      const compOsc = ctx.createOscillator();
      compOsc.type = 'triangle';
      compOsc.frequency.setValueAtTime(isRz125 ? 132 : 115, st);
      compOsc.frequency.exponentialRampToValueAtTime(isRz125 ? 76 : 68, st + 0.068);
      const compGain = ctx.createGain();
      compGain.gain.setValueAtTime(0.0001, st);
      compGain.gain.exponentialRampToValueAtTime(muted ? 0.0001 : 0.16, st + 0.015);
      compGain.gain.exponentialRampToValueAtTime(0.0001, st + 0.078);
      compOsc.connect(compGain);
      compGain.connect(nodes.master);
      compOsc.start(st);
      compOsc.stop(st + 0.085);
    }

    // Layer 2: Initial combustion catch at t=0.40s (smooth fade-in, zero click)
    const catchTime = t0 + 0.40;
    nodes.master.gain.setValueAtTime(muted ? 0 : profile.masterGain, t0);
    nodes.combBusGain.gain.setValueAtTime(0.0001, t0);
    nodes.combBusGain.gain.setValueAtTime(0.0001, catchTime - 0.01);
    nodes.combBusGain.gain.linearRampToValueAtTime(1.0, catchTime + 0.07);
  }

  function startPhysicsLoop() {
    clearInterval(physicsTimer);
    let lastTick = Date.now();
    physicsTimer = setInterval(() => {
      if ((!nodes && !sampleNodes) || !ctx || !activeProfile || (state !== 'starting' && state !== 'running')) return;
      const now = Date.now();
      const dt = Math.min(0.1, Math.max(0.005, (now - lastTick) / 1000));
      lastTick = now;
      const elapsedSec = (now - startedAtMs) / 1000;

      if (state === 'starting') {
        if (elapsedSec < 0.40) {
          currentRpm = 310;
          applyAudioParameters(currentRpm, 0.05, 0.03);
          notify();
          return;
        }
        state = 'running';
        currentRpm = activeProfile.coldIdleRpm;
        coldWarmupFactor = 1.0;
      }

      // Cold-start high idle decays smoothly to normal idle over ~2.8 seconds
      if (coldWarmupFactor > 0) {
        coldWarmupFactor = Math.max(0, coldWarmupFactor - dt * 0.36);
      }

      const effectiveIdle = activeProfile.idleRpm + (activeProfile.coldIdleRpm - activeProfile.idleRpm) * coldWarmupFactor;
      const target = effectiveIdle + (activeProfile.maxRpm - effectiveIdle) * Math.pow(throttle, 0.92);

      // Asymmetric rotational inertia: faster rise under throttle, smooth engine-braking decay when released
      const riseRate = (4.2 / (activeProfile.flywheelInertia || 0.7)) * (0.45 + 0.85 * throttle);
      const fallRate = 2.1 / (activeProfile.flywheelInertia || 0.7);
      const rate = target >= currentRpm ? riseRate : fallRate;

      const prevRpm = currentRpm;
      currentRpm += (target - currentRpm) * Math.min(1, rate * dt);

      // Rev limiter (devir kesici) ignition/fuel-cut bounce at redline
      const inLimiter = throttle >= 0.88 && currentRpm >= activeProfile.maxRpm * 0.972;
      if (inLimiter) {
        const cutWindow = Math.floor(now / 78) % 2 === 1;
        if (cutWindow) {
          currentRpm = activeProfile.maxRpm * 0.972;
          if (nodes?.combBusGain) nodes.combBusGain.gain.setTargetAtTime(0.22, ctx.currentTime, 0.008);
        } else {
          if (nodes?.combBusGain) nodes.combBusGain.gain.setTargetAtTime(1.0, ctx.currentTime, 0.008);
        }
      } else if (state === 'running') {
        if (nodes?.combBusGain) nodes.combBusGain.gain.setTargetAtTime(1.0, ctx.currentTime, 0.02);
      }

      if (Math.abs(currentRpm - prevRpm) > 4 || throttle > 0.01 || inLimiter) {
        applyAudioParameters(currentRpm, throttle, 0.035);
      }
      notify();
    }, 33);
  }

  function start(bike, exhaustOverride = null, options = {}) {
    if (!unlock() || !ctx) return false;
    teardownNodes();

    const profile = resolveEngineAudioProfile(bike, exhaustOverride, options);
    activeProfile = profile;
    const seq = ++startSeq;
    state = 'starting';
    throttle = 0;
    coldWarmupFactor = 1.0;
    currentRpm = 310;
    startedAtMs = Date.now();

    if (profile.audioMode === 'sample_hybrid') {
      const bankSpec = resolveSampleBankSpec(profile.modelId, profile.partId);
      if (bankSpec) {
        sampleBankManager.loadBank(ctx, bankSpec, profile).then((bankEntry) => {
          if (!bankEntry || seq !== startSeq || state === 'stopped' || state === 'stopping') return;
          const master = ctx.createGain();
          master.gain.value = muted ? 0 : profile.masterGain;
          const exhaustBus = ctx.createGain();
          exhaustBus.gain.value = 1.0;
          const mechanicalBus = ctx.createGain();
          mechanicalBus.gain.value = 1.0;
          exhaustBus.connect(master);
          mechanicalBus.connect(master);
          master.connect(ctx.destination);

          const layers = {};
          const t0 = ctx.currentTime;
          for (const key of ['idle', 'low', 'mid', 'high', 'full', 'limiter', 'mechanical']) {
            const buf = bankEntry.buffers[key];
            if (!buf) continue;
            const srcNode = ctx.createBufferSource();
            srcNode.buffer = buf;
            srcNode.loop = true;
            const gNode = ctx.createGain();
            gNode.gain.setValueAtTime(0.0001, t0);
            srcNode.connect(gNode);
            gNode.connect(key === 'mechanical' ? mechanicalBus : exhaustBus);
            srcNode.start(t0 + 0.36);
            layers[key] = { src: srcNode, gain: gNode };
          }

          if (bankEntry.buffers.crank && !muted) {
            const crankSrc = ctx.createBufferSource();
            crankSrc.buffer = bankEntry.buffers.crank;
            const crankGain = ctx.createGain();
            crankGain.gain.setValueAtTime(0.85, t0);
            crankSrc.connect(crankGain);
            crankGain.connect(mechanicalBus);
            crankSrc.start(t0);
            crankSrc.stop(t0 + 0.56);
          }

          sampleNodes = {
            spec: bankSpec,
            buffers: bankEntry.buffers,
            sourceMode: bankEntry.sourceMode,
            exhaustBus,
            mechanicalBus,
            master,
            layers,
          };
          activeProfile = { ...profile, sampleSourceMode: bankEntry.sourceMode };
          startPhysicsLoop();
          notify();
        });
        notify();
        return true;
      }
    }

    const waveCoeffs = buildCombustionWaveCoeffs(profile, profile.blowdownShape ? 44 : 36);
    const { real, imag, evenReal, evenImag } = waveCoeffs;
    const wave = ctx.createPeriodicWave(real, imag, { disableNormalization: false });

    const combOsc = ctx.createOscillator();
    combOsc.setPeriodicWave(wave);
    const combGain = ctx.createGain();
    combGain.gain.value = 1.0;

    let evenBarkOsc = null;
    let evenBarkGain = null;
    if (profile.customSynth === 'rks-rz125-v2' && evenReal) {
      const evenWave = ctx.createPeriodicWave(evenReal, evenImag, { disableNormalization: false });
      evenBarkOsc = ctx.createOscillator();
      evenBarkOsc.setPeriodicWave(evenWave);
      evenBarkGain = ctx.createGain();
      evenBarkGain.gain.value = 0.0001;
    }

    const subOsc = ctx.createOscillator();
    subOsc.type = 'triangle';
    const subGain = ctx.createGain();
    subGain.gain.value = profile.crankSubWeight * 0.45;

    const highOsc = ctx.createOscillator();
    highOsc.type = profile.highOscType || 'sawtooth';
    const highGain = ctx.createGain();
    highGain.gain.value = 0.0001;

    const combBusGain = ctx.createGain();
    combBusGain.gain.value = 0.0001;

    const shaper = ctx.createWaveShaper();
    shaper.curve = makeDistortionCurve(profile.drive);
    shaper.oversample = '2x';

    let combHighpass = null;
    if (profile.highpassHz > 0) {
      combHighpass = ctx.createBiquadFilter();
      combHighpass.type = 'highpass';
      combHighpass.frequency.value = profile.highpassHz;
      combHighpass.Q.value = 0.707;
    }

    const bodyPeak = ctx.createBiquadFilter();
    bodyPeak.type = 'peaking';
    bodyPeak.frequency.value = profile.baseResonanceHz;
    bodyPeak.Q.value = 1.4;
    bodyPeak.gain.value = profile.warmthDb;

    let midBodyPeak = null;
    if (profile.midBodyFreqHz > 0) {
      midBodyPeak = ctx.createBiquadFilter();
      midBodyPeak.type = 'peaking';
      midBodyPeak.frequency.value = profile.midBodyFreqHz;
      midBodyPeak.Q.value = profile.midBodyQ || 1.4;
      midBodyPeak.gain.value = profile.midBodyGainDb || 0;
    }

    const canisterPeak = ctx.createBiquadFilter();
    canisterPeak.type = 'peaking';
    canisterPeak.frequency.value = profile.canisterFreqHz;
    canisterPeak.Q.value = profile.canisterQ;
    canisterPeak.gain.value = profile.canisterGainDb;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = profile.cutoffIdleHz;
    lowpass.Q.value = profile.qFactor;

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuffer;
    noiseSrc.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 320;
    noiseFilter.Q.value = 0.9;

    const noiseGain = ctx.createGain();
    noiseGain.gain.value = profile.intakeNoiseGain * 0.35;

    const leakFilter = ctx.createBiquadFilter();
    leakFilter.type = 'highpass';
    leakFilter.frequency.value = 2100;
    const leakGain = ctx.createGain();
    leakGain.gain.value = profile.leakHissGain;

    let rattleOsc = null;
    let rattleGain = null;
    if (profile.rattleGain > 0) {
      rattleOsc = ctx.createOscillator();
      rattleOsc.type = 'sawtooth';
      rattleOsc.frequency.value = 245;
      rattleGain = ctx.createGain();
      rattleGain.gain.value = profile.rattleGain * 0.25;
      rattleOsc.connect(rattleGain);
      rattleGain.connect(lowpass);
      rattleOsc.start();
    }

    const master = ctx.createGain();
    master.gain.value = muted ? 0 : profile.masterGain;

    combOsc.connect(combGain);
    combGain.connect(combBusGain);
    if (evenBarkOsc && evenBarkGain) {
      evenBarkOsc.connect(evenBarkGain);
      evenBarkGain.connect(combBusGain);
    }
    subOsc.connect(subGain);
    subGain.connect(combBusGain);
    highOsc.connect(highGain);
    highGain.connect(combBusGain);

    combBusGain.connect(shaper);
    let busNode = shaper;
    if (combHighpass) {
      busNode.connect(combHighpass);
      busNode = combHighpass;
    }
    busNode.connect(bodyPeak);
    busNode = bodyPeak;
    if (midBodyPeak) {
      busNode.connect(midBodyPeak);
      busNode = midBodyPeak;
    }
    busNode.connect(canisterPeak);
    canisterPeak.connect(lowpass);
    lowpass.connect(master);

    noiseSrc.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(master);

    if (profile.leakHissGain > 0) {
      noiseSrc.connect(leakFilter);
      leakFilter.connect(leakGain);
      leakGain.connect(master);
    }

    master.connect(ctx.destination);
    combOsc.start();
    if (evenBarkOsc) evenBarkOsc.start();
    subOsc.start();
    highOsc.start();
    noiseSrc.start();

    nodes = {
      combOsc, combGain, evenBarkOsc, evenBarkGain, subOsc, subGain, highOsc, highGain, combBusGain,
      shaper, combHighpass, bodyPeak, midBodyPeak, canisterPeak, lowpass, noiseSrc, noiseFilter, noiseGain,
      leakFilter, leakGain, rattleOsc, rattleGain, master,
    };

    triggerStarterAndCatch(profile);
    startPhysicsLoop();
    notify();
    return true;
  }

  function setThrottle(ratio = 0, bike = null, exhaustOverride = null) {
    const clamped = Math.max(0, Math.min(1, Number(ratio) || 0));
    if (state === 'stopped' || state === 'stopping') {
      if (bike && clamped > 0) start(bike, exhaustOverride);
      else return false;
    }
    const prevThrottle = throttle;
    throttle = clamped;
    if (prevThrottle - clamped > 0.30 && activeProfile && currentRpm > activeProfile.idleRpm * 1.8) {
      triggerOverrunPops(currentRpm);
    }
    notify();
    return true;
  }

  function blip(bike = null, exhaustOverride = null, intensity = 0.80) {
    if (state === 'stopped' || state === 'stopping') {
      if (!bike) return false;
      start(bike, exhaustOverride);
    }
    clearTimeout(blipTimer);
    const clamped = Math.max(0.20, Math.min(1.0, Number(intensity) || 0.80));
    const startDelayMs = state === 'starting' ? 420 : 0;
    const holdMs = Math.round(240 + clamped * 220);

    blipTimer = setTimeout(() => {
      if (!activeProfile || state === 'stopped' || state === 'stopping') return;
      throttle = clamped;
      notify();
      blipTimer = setTimeout(() => {
        if (!activeProfile || state === 'stopped' || state === 'stopping') return;
        const fromRpm = currentRpm;
        throttle = 0;
        if (clamped >= 0.45) triggerOverrunPops(fromRpm);
        notify();
      }, holdMs);
    }, startDelayMs);
    return true;
  }

  function stop({ immediate = false } = {}) {
    if (state === 'stopped') return;
    clearTimers();
    throttle = 0;
    if ((!nodes && !sampleNodes) || !ctx || immediate) {
      teardownNodes();
      state = 'stopped';
      currentRpm = 0;
      if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
      notify();
      return;
    }

    state = 'stopping';
    const t = ctx.currentTime;
    if (sampleNodes) {
      sampleNodes.master.gain.cancelScheduledValues(t);
      sampleNodes.master.gain.setValueAtTime(sampleNodes.master.gain.value, t);
      sampleNodes.master.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
      currentRpm = 0;
      notify();
      stopTimer = setTimeout(() => {
        teardownNodes();
        state = 'stopped';
        if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
        notify();
      }, 360);
      return;
    }
    const spinStartRpm = Math.max(500, currentRpm);

    // 1. Cut combustion abruptly-but-cleanly (no click)
    nodes.combBusGain.gain.cancelScheduledValues(t);
    nodes.combBusGain.gain.setValueAtTime(nodes.combBusGain.gain.value, t);
    nodes.combBusGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);

    // 2. Mechanical flywheel spin-down + un-fueled compression decay
    nodes.combOsc.frequency.setTargetAtTime(2, t, 0.14);
    nodes.noiseGain.gain.setTargetAtTime(0.0001, t, 0.12);
    nodes.lowpass.frequency.setTargetAtTime(140, t, 0.12);

    // Two diminishing un-fueled compression thumps as crankshaft stops
    if (!muted) {
      for (let i = 0; i < 2; i++) {
        const st = t + 0.09 + i * 0.14;
        const stopThump = ctx.createOscillator();
        stopThump.type = 'triangle';
        stopThump.frequency.setValueAtTime(Math.max(45, (spinStartRpm / 120) * 1.4), st);
        stopThump.frequency.exponentialRampToValueAtTime(32, st + 0.09);
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0.0001, st);
        sg.gain.exponentialRampToValueAtTime(0.09 / (i + 1), st + 0.015);
        sg.gain.exponentialRampToValueAtTime(0.0001, st + 0.11);
        stopThump.connect(sg);
        sg.connect(nodes.master);
        stopThump.start(st);
        stopThump.stop(st + 0.12);
      }
    }

    nodes.master.gain.setValueAtTime(nodes.master.gain.value, t);
    nodes.master.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    currentRpm = 0;
    notify();

    stopTimer = setTimeout(() => {
      teardownNodes();
      state = 'stopped';
      if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
      notify();
    }, 490);
  }

  function setMuted(nextMuted) {
    muted = Boolean(nextMuted);
    const activeMaster = sampleNodes?.master || nodes?.master;
    if (activeMaster && ctx) {
      const t = ctx.currentTime;
      const target = muted ? 0 : (activeProfile?.masterGain ?? 0.5);
      activeMaster.gain.cancelScheduledValues(t);
      activeMaster.gain.setValueAtTime(activeMaster.gain.value, t);
      activeMaster.gain.linearRampToValueAtTime(target, t + 0.03);
    }
    notify();
    return muted;
  }

  function getStatus() {
    return {
      state,
      muted,
      rpm: Math.round(currentRpm),
      throttle,
      profile: activeProfile,
      layerMix: lastLayerMix,
      bankStats: sampleBankManager.getStats(),
    };
  }

  return {
    unlock,
    start,
    stop,
    blip,
    blipLight: (bike, ex) => blip(bike, ex, 0.28),
    blipHalf: (bike, ex) => blip(bike, ex, 0.58),
    blipFull: (bike, ex) => blip(bike, ex, 0.96),
    setThrottle,
    setMuted,
    getStatus,
  };
}
