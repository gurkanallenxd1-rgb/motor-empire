import { modelEngineSpec } from './model-engine-specs.mjs';
import { exhaustById } from './exhaust-catalog.mjs';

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
  single: { pulseWidthDeg: 38, crankSubWeight: 0.42, jitter: [0], barkFreqBias: 0.92 },
  parallel_twin_180: { pulseWidthDeg: 30, crankSubWeight: 0.28, jitter: [0, 0.04], barkFreqBias: 1.0 },
  parallel_twin_270: { pulseWidthDeg: 33, crankSubWeight: 0.34, jitter: [0, -0.09], barkFreqBias: 1.06 },
  parallel_twin_360: { pulseWidthDeg: 32, crankSubWeight: 0.48, jitter: [0, 0.02], barkFreqBias: 0.96 },
  v_twin: { pulseWidthDeg: 35, crankSubWeight: 0.38, jitter: [0, -0.14], barkFreqBias: 1.08 },
  triple: { pulseWidthDeg: 26, crankSubWeight: 0.24, jitter: [0, 0.03, -0.03], barkFreqBias: 1.12 },
  inline_4_180: { pulseWidthDeg: 21, crankSubWeight: 0.14, jitter: [0, 0.02, -0.01, 0.02], barkFreqBias: 1.18 },
  inline_4_cp4: { pulseWidthDeg: 25, crankSubWeight: 0.30, jitter: [0, -0.08, 0.06, -0.05], barkFreqBias: 1.10 },
  v4: { pulseWidthDeg: 24, crankSubWeight: 0.32, jitter: [0, -0.10, 0.05, -0.12], barkFreqBias: 1.15 },
  boxer: { pulseWidthDeg: 34, crankSubWeight: 0.50, jitter: [0, -0.03], barkFreqBias: 0.90 },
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
    cutoffMaxHz: 1450,
    qFactor: 1.35,
    drive: 0.18,
    masterGain: 0.42,
    overrunPopProb: 0.08,
    intakeNoiseGain: 0.07,
  },
  slip_on: {
    cutoffIdleHz: 940,
    cutoffMaxHz: 2950,
    qFactor: 2.05,
    drive: 0.38,
    masterGain: 0.58,
    overrunPopProb: 0.45,
    intakeNoiseGain: 0.13,
  },
  full_system: {
    cutoffIdleHz: 1380,
    cutoffMaxHz: 4600,
    qFactor: 2.55,
    drive: 0.62,
    masterGain: 0.72,
    overrunPopProb: 0.85,
    intakeNoiseGain: 0.19,
  },
  universal: {
    cutoffIdleHz: 1050,
    cutoffMaxHz: 3200,
    qFactor: 2.1,
    drive: 0.42,
    masterGain: 0.60,
    overrunPopProb: 0.52,
    intakeNoiseGain: 0.14,
  },
};

const MATERIAL_AUDIO_MODS = {
  stock: { cutoffScale: 0.95, warmthDb: 1.5, crispScale: 0.85 },
  stainless: { cutoffScale: 1.0, warmthDb: 2.0, crispScale: 1.0 },
  titanium: { cutoffScale: 1.14, warmthDb: 1.0, crispScale: 1.22 },
  carbon: { cutoffScale: 0.90, warmthDb: 4.0, crispScale: 0.88 },
};

export function resolveEngineAudioProfile(bike, exhaustOverride = null) {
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
  const catalogPart = ex?.partId ? exhaustById(ex.partId) : null;
  const systemType = ex?.systemType || catalogPart?.systemType || 'original';
  const material = ex?.material || catalogPart?.material || (systemType === 'original' ? 'stock' : 'stainless');
  const damage = Math.max(0, Math.min(100, Number(ex?.damage ?? 0)));

  const layoutKey = resolveLayoutKey(resolvedSpec);
  const layoutChar = LAYOUT_CHARACTER[layoutKey] || LAYOUT_CHARACTER.single;
  const sysPreset = SYSTEM_AUDIO_PRESETS[systemType] || SYSTEM_AUDIO_PRESETS.original;
  const matMod = MATERIAL_AUDIO_MODS[material] || MATERIAL_AUDIO_MODS.stainless;
  const firingAngles = parseFiringAngles(resolvedSpec.firingInterval);

  const ccNorm = Math.max(0.125, Math.min(1.5, (resolvedSpec.cc || 250) / 1000));
  const baseResonanceHz = Math.round((275 - 120 * Math.pow(ccNorm, 0.45)) * layoutChar.barkFreqBias);
  const dmgRatio = damage / 100;

  return {
    modelId: resolvedSpec.modelId,
    modelName: resolvedSpec.modelName,
    cc: resolvedSpec.cc,
    cylinders: resolvedSpec.cylinders,
    engineLayout: resolvedSpec.engineLayout,
    layoutKey,
    firingInterval: resolvedSpec.firingInterval,
    firingAngles,
    idleRpm: resolvedSpec.idleRpm,
    maxRpm: resolvedSpec.maxRpm,
    exhaustExitCount: resolvedSpec.exhaustExitCount || 1,
    systemType,
    material,
    damage,
    partName: ex?.productName || ex?.name || catalogPart?.productName || 'Orijinal Fabrika Egzozu',
    pulseWidthDeg: layoutChar.pulseWidthDeg,
    crankSubWeight: layoutChar.crankSubWeight,
    cylinderJitter: layoutChar.jitter,
    baseResonanceHz,
    cutoffIdleHz: Math.round(sysPreset.cutoffIdleHz * matMod.cutoffScale * (1 + dmgRatio * 0.25)),
    cutoffMaxHz: Math.round(sysPreset.cutoffMaxHz * matMod.cutoffScale * (1 + dmgRatio * 0.18)),
    qFactor: sysPreset.qFactor * matMod.crispScale,
    warmthDb: matMod.warmthDb,
    drive: Math.min(0.95, sysPreset.drive + dmgRatio * 0.28),
    masterGain: Math.min(0.88, sysPreset.masterGain + dmgRatio * 0.08),
    overrunPopProb: Math.min(1, sysPreset.overrunPopProb + dmgRatio * 0.30),
    intakeNoiseGain: sysPreset.intakeNoiseGain,
    leakHissGain: +(dmgRatio * 0.24).toFixed(4),
    rattleGain: +(dmgRatio * 0.22).toFixed(4),
    roughness: +(dmgRatio * 0.45).toFixed(4),
  };
}

/**
 * Computes exact Fourier series coefficients (real, imag) over the 720-degree 4-stroke cycle
 * for Web Audio API `createPeriodicWave(real, imag)` so any firing interval has zero loop seams.
 */
export function buildCombustionWaveCoeffs(profile, harmonics = 36) {
  const real = new Float32Array(harmonics + 1);
  const imag = new Float32Array(harmonics + 1);
  const angles = profile.firingAngles || [0];
  const jitter = profile.cylinderJitter || [0];
  const sigmaRad = ((profile.pulseWidthDeg || 28) * Math.PI) / 180;
  const invCount = 1 / Math.max(1, angles.length);

  for (let n = 1; n <= harmonics; n++) {
    // Gaussian-shaped combustion pulse envelope in harmonic space
    const env = Math.exp(-0.5 * (n * sigmaRad) * (n * sigmaRad));
    let a = 0;
    let b = 0;
    for (let k = 0; k < angles.length; k++) {
      const phi = (angles[k] * Math.PI) / 180;
      const amp = 1 + (jitter[k % jitter.length] || 0) + (profile.roughness || 0) * (k % 2 === 0 ? 0.12 : -0.15);
      // Periodic cosine-like impulse centered at phi
      a += amp * Math.cos(n * phi);
      b += amp * Math.sin(n * phi);
    }
    const scale = env * invCount;
    real[n] = a * scale;
    imag[n] = -b * scale;
  }

  // Add crank 1st-order & 2nd-order sub-harmonics (n=2 is 360deg crank rev, n=1 is 720deg cycle)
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
    // Slight asymmetric soft clipping for realistic exhaust pulse compression
    curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x)) + 0.06 * drive * x * x;
  }
  return curve;
}

function createNoiseBuffer(ctx, seconds = 2) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Deterministic-seed pink-ish noise with seamless loop crossfade at edges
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

/**
 * Pure-JS offline sample renderer using the exact same Fourier coefficients and acoustic parameters
 * for unit tests and WAV sample export.
 */
export function renderOfflineWaveSamples(profile, {
  durationSec = 2.0,
  sampleRate = 22050,
  rpmAt = null,
} = {}) {
  const total = Math.floor(durationSec * sampleRate);
  const out = new Float32Array(total);
  const { real, imag } = buildCombustionWaveCoeffs(profile, 28);
  const baseCutoff = profile.cutoffIdleHz;
  const maxCutoff = profile.cutoffMaxHz;
  const idle = profile.idleRpm || 1300;
  const maxRpm = profile.maxRpm || 11000;

  let phase = 0;
  let lp = 0;
  let seed = 4242;

  for (let i = 0; i < total; i++) {
    const t = i / sampleRate;
    const rpm = rpmAt ? rpmAt(t, durationSec) : idle;
    const rpmNorm = Math.max(0, Math.min(1, (rpm - idle) / Math.max(1000, maxRpm - idle)));
    const fCycle = Math.max(2, rpm / 120);
    phase = (phase + (2 * Math.PI * fCycle) / sampleRate) % (2 * Math.PI);

    let sample = 0;
    for (let n = 1; n < real.length; n++) {
      if (fCycle * n > sampleRate * 0.45) break;
      sample += real[n] * Math.cos(n * phase) + imag[n] * Math.sin(n * phase);
    }

    // Add noise + damage leak/rattle
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const noise = (seed / 0xffffffff) * 2 - 1;
    sample += noise * (profile.intakeNoiseGain * 0.35 + profile.leakHissGain * 0.65);

    if (profile.rattleGain > 0) {
      sample += Math.sin(2 * Math.PI * 245 * t) * profile.rattleGain * (0.5 + 0.5 * noise);
    }

    // Dynamic 1-pole lowpass tracking RPM
    const cutoff = baseCutoff + (maxCutoff - baseCutoff) * Math.pow(rpmNorm, 0.85);
    const alpha = Math.min(0.95, (2 * Math.PI * cutoff) / (2 * Math.PI * cutoff + sampleRate));
    lp = lp + alpha * (sample - lp);

    // Soft saturation
    const driven = lp * (1 + profile.drive * 2.4);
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
 * Live Web Audio API synthesis engine with iOS Safari user-gesture unlock,
 * zero-seam PeriodicWave oscillators, starter/stop sequences, throttle/overrun pops,
 * and automatic node teardown to prevent CPU/RAM waste.
 */
export function createEngineAudioPlayer({ onStateChange } = {}) {
  let ctx = null;
  let noiseBuffer = null;
  let state = 'stopped'; // 'stopped' | 'starting' | 'running' | 'stopping'
  let muted = false;
  let activeProfile = null;
  let currentRpm = 0;
  let targetRpm = 0;
  let nodes = null;
  let stopTimer = null;
  let decelTimer = null;
  let blipTimer = null;
  let listenersBound = false;

  const notify = () => {
    if (typeof onStateChange === 'function') {
      onStateChange({ state, muted, rpm: Math.round(currentRpm), profile: activeProfile });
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
      // Silent 1-sample buffer unlock for iOS WebKit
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

  function teardownNodes() {
    clearTimeout(stopTimer);
    clearTimeout(decelTimer);
    clearTimeout(blipTimer);
    stopTimer = null;
    decelTimer = null;
    blipTimer = null;
    if (!nodes) return;
    for (const src of [nodes.combOsc, nodes.subOsc, nodes.noiseSrc, nodes.rattleOsc]) {
      try { src?.stop(); } catch {}
      try { src?.disconnect(); } catch {}
    }
    for (const node of [nodes.shaper, nodes.bodyPeak, nodes.lowpass, nodes.noiseFilter, nodes.leakFilter, nodes.rattleGain, nodes.master]) {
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

  function updateRpmNodes(rpm, timeConstant = 0.05) {
    if (!nodes || !ctx) return;
    const p = activeProfile;
    currentRpm = Math.max(0, Math.min(p.maxRpm * 1.04, rpm));
    const t = ctx.currentTime;
    const fCycle = Math.max(4, currentRpm / 120);
    const rpmNorm = Math.max(0, Math.min(1, (currentRpm - p.idleRpm) / Math.max(1000, p.maxRpm - p.idleRpm)));

    nodes.combOsc.frequency.setTargetAtTime(fCycle, t, timeConstant);
    nodes.subOsc.frequency.setTargetAtTime(fCycle * 2, t, timeConstant);

    const cutoff = p.cutoffIdleHz + (p.cutoffMaxHz - p.cutoffIdleHz) * Math.pow(rpmNorm, 0.85);
    nodes.lowpass.frequency.setTargetAtTime(cutoff, t, timeConstant);
    nodes.noiseFilter.frequency.setTargetAtTime(260 + rpmNorm * 1650, t, timeConstant);
    nodes.noiseGain.gain.setTargetAtTime(p.intakeNoiseGain * (0.4 + 0.9 * rpmNorm), t, timeConstant);
    notify();
  }

  function triggerOverrunPops(fromRpm) {
    if (!nodes || !ctx || muted || !activeProfile) return;
    const p = activeProfile;
    const intensity = Math.max(0, Math.min(1, (fromRpm - p.idleRpm) / Math.max(1500, p.maxRpm - p.idleRpm)));
    const popCount = Math.round((1 + intensity * 4) * p.overrunPopProb);
    if (popCount <= 0) return;

    for (let i = 0; i < popCount; i++) {
      const delay = 0.07 + i * (0.085 + (i % 2) * 0.045);
      const t0 = ctx.currentTime + delay;
      const popSrc = ctx.createBufferSource();
      popSrc.buffer = noiseBuffer;
      const popFilter = ctx.createBiquadFilter();
      popFilter.type = 'bandpass';
      popFilter.frequency.setValueAtTime(160 + (i % 3) * 85 + (p.systemType === 'full_system' ? 120 : 0), t0);
      popFilter.Q.setValueAtTime(2.4, t0);
      const popGain = ctx.createGain();
      const peak = Math.min(0.55, (0.14 + 0.25 * p.overrunPopProb) * (0.6 + 0.4 * intensity));
      popGain.gain.setValueAtTime(0.0001, t0);
      popGain.gain.exponentialRampToValueAtTime(peak, t0 + 0.008);
      popGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.065);
      popSrc.connect(popFilter);
      popFilter.connect(popGain);
      popGain.connect(nodes.master);
      popSrc.start(t0, (i * 0.23) % 1.2, 0.08);
      popSrc.stop(t0 + 0.085);
    }
  }

  function triggerStarterSequence(profile) {
    if (!nodes || !ctx) return;
    const t0 = ctx.currentTime;
    // 3 rhythmic starter motor cranking compressions (~220 ms total) before catching
    for (let i = 0; i < 3; i++) {
      const st = t0 + i * 0.075;
      const starterOsc = ctx.createOscillator();
      starterOsc.type = 'triangle';
      starterOsc.frequency.setValueAtTime(185, st);
      starterOsc.frequency.exponentialRampToValueAtTime(125, st + 0.055);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.0001, st);
      sg.gain.exponentialRampToValueAtTime(0.14, st + 0.012);
      sg.gain.exponentialRampToValueAtTime(0.0001, st + 0.062);
      starterOsc.connect(sg);
      sg.connect(nodes.master);
      starterOsc.start(st);
      starterOsc.stop(st + 0.068);
    }

    // Combustion catch flare -> settle to idle
    const flareRpm = Math.min(profile.maxRpm * 0.65, profile.idleRpm * 1.52);
    nodes.master.gain.setValueAtTime(0.0001, t0);
    nodes.master.gain.linearRampToValueAtTime(muted ? 0 : profile.masterGain, t0 + 0.24);
    updateRpmNodes(flareRpm, 0.04);
    setTimeout(() => {
      if (state === 'starting' || state === 'running') {
        state = 'running';
        targetRpm = profile.idleRpm;
        updateRpmNodes(profile.idleRpm, 0.16);
      }
    }, 320);
  }

  function start(bike, exhaustOverride = null) {
    if (!unlock() || !ctx) return false;
    teardownNodes();

    const profile = resolveEngineAudioProfile(bike, exhaustOverride);
    activeProfile = profile;
    state = 'starting';
    currentRpm = profile.idleRpm * 0.65;
    targetRpm = profile.idleRpm;

    const { real, imag } = buildCombustionWaveCoeffs(profile, 36);
    const wave = ctx.createPeriodicWave(real, imag, { disableNormalization: false });

    const combOsc = ctx.createOscillator();
    combOsc.setPeriodicWave(wave);

    const subOsc = ctx.createOscillator();
    subOsc.type = 'triangle';
    const subGain = ctx.createGain();
    subGain.gain.value = profile.crankSubWeight * 0.45;

    const shaper = ctx.createWaveShaper();
    shaper.curve = makeDistortionCurve(profile.drive);
    shaper.oversample = '2x';

    const bodyPeak = ctx.createBiquadFilter();
    bodyPeak.type = 'peaking';
    bodyPeak.frequency.value = profile.baseResonanceHz;
    bodyPeak.Q.value = 1.4;
    bodyPeak.gain.value = profile.warmthDb;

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
    noiseGain.gain.value = profile.intakeNoiseGain * 0.45;

    // Damage exhaust-leak hiss & metallic rattle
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
    master.gain.value = 0.0001;

    combOsc.connect(shaper);
    subOsc.connect(subGain);
    subGain.connect(shaper);
    shaper.connect(bodyPeak);
    bodyPeak.connect(lowpass);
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
    subOsc.start();
    noiseSrc.start();

    nodes = {
      combOsc, subOsc, subGain, shaper, bodyPeak, lowpass,
      noiseSrc, noiseFilter, noiseGain, leakFilter, leakGain,
      rattleOsc, rattleGain, master,
    };

    triggerStarterSequence(profile);
    return true;
  }

  function setThrottle(ratio = 0, bike = null, exhaustOverride = null) {
    const clamped = Math.max(0, Math.min(1, Number(ratio) || 0));
    if (state === 'stopped' || state === 'stopping') {
      if (bike && clamped > 0) start(bike, exhaustOverride);
      else return false;
    }
    if (!activeProfile || !nodes) return false;
    const prevRpm = currentRpm;
    const nextRpm = activeProfile.idleRpm + (activeProfile.maxRpm - activeProfile.idleRpm) * clamped;
    targetRpm = nextRpm;
    updateRpmNodes(nextRpm, clamped > 0.05 ? 0.07 : 0.14);

    if (prevRpm - nextRpm > activeProfile.idleRpm * 0.9) {
      triggerOverrunPops(prevRpm);
    }
    return true;
  }

  function blip(bike = null, exhaustOverride = null, intensity = 0.78) {
    if (state === 'stopped' || state === 'stopping') {
      if (!bike) return false;
      start(bike, exhaustOverride);
    }
    clearTimeout(blipTimer);
    clearTimeout(decelTimer);
    const delayMs = state === 'starting' ? 280 : 0;
    blipTimer = setTimeout(() => {
      if (!activeProfile || state === 'stopped' || state === 'stopping') return;
      const peakRpm = activeProfile.idleRpm + (activeProfile.maxRpm - activeProfile.idleRpm) * Math.max(0.25, Math.min(0.95, intensity));
      updateRpmNodes(peakRpm, 0.065);
      decelTimer = setTimeout(() => {
        if (!activeProfile || state === 'stopped' || state === 'stopping') return;
        const fromRpm = currentRpm;
        updateRpmNodes(activeProfile.idleRpm, 0.18);
        triggerOverrunPops(fromRpm);
      }, 380);
    }, delayMs);
    return true;
  }

  function stop({ immediate = false } = {}) {
    if (state === 'stopped') return;
    clearTimeout(stopTimer);
    clearTimeout(decelTimer);
    clearTimeout(blipTimer);
    if (!nodes || !ctx || immediate) {
      teardownNodes();
      state = 'stopped';
      currentRpm = 0;
      targetRpm = 0;
      if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
      notify();
      return;
    }
    state = 'stopping';
    const t = ctx.currentTime;
    // Ignition cut & mechanical spin-down
    nodes.combOsc.frequency.setTargetAtTime(4, t, 0.11);
    nodes.subOsc.frequency.setTargetAtTime(8, t, 0.11);
    nodes.lowpass.frequency.setTargetAtTime(160, t, 0.09);
    nodes.master.gain.setValueAtTime(nodes.master.gain.value, t);
    nodes.master.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
    currentRpm = 0;
    targetRpm = 0;
    notify();

    stopTimer = setTimeout(() => {
      teardownNodes();
      state = 'stopped';
      if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
      notify();
    }, 410);
  }

  function setMuted(nextMuted) {
    muted = Boolean(nextMuted);
    if (nodes && ctx) {
      const target = muted ? 0 : (activeProfile?.masterGain ?? 0.5);
      nodes.master.gain.setTargetAtTime(target, ctx.currentTime, 0.03);
    }
    notify();
    return muted;
  }

  function getStatus() {
    return {
      state,
      muted,
      rpm: Math.round(currentRpm),
      profile: activeProfile,
    };
  }

  return {
    unlock,
    start,
    stop,
    blip,
    setThrottle,
    setMuted,
    getStatus,
  };
}
