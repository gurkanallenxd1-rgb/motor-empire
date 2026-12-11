import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalog } from './bikes.mjs?v=0.16.1';
import {
  buildCombustionWaveCoeffs,
  buildRz125WaveCoeffs,
  encodeWavPcm16,
  parseFiringAngles,
  renderOfflineWaveSamples,
  resolveEngineAudioProfile,
} from './engine-audio.mjs';
import {
  ENGINE_LAYOUT_SAMPLE_TOPOLOGIES,
  REQUIRED_SAMPLE_LAYERS,
  applyLoopCrossfade,
  computeLayerMix,
  createSampleBankManager,
  resolveSampleBankSpec,
} from './audio-sample-bank.mjs';

function rms(samples) {
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  return Math.sqrt(sum / Math.max(1, samples.length));
}

function zeroCrossings(samples) {
  let zc = 0;
  for (let i = 1; i < samples.length; i++) {
    if ((samples[i - 1] < 0 && samples[i] >= 0) || (samples[i - 1] >= 0 && samples[i] < 0)) zc++;
  }
  return zc;
}

test('Stage 5 audio profiles resolve cleanly for all 102 models and 520 model-years', () => {
  let count = 0;
  for (const model of catalog) {
    for (let year = model.firstYear; year <= model.lastYear; year++) {
      const profile = resolveEngineAudioProfile({ modelId: model.id, year, name: model.name });
      assert.ok(profile.cylinders >= 1);
      assert.ok(profile.idleRpm > 500 && profile.maxRpm > profile.idleRpm);
      assert.ok(profile.firingAngles.length === profile.cylinders, `${model.id} firing angle count`);
      assert.ok(profile.cutoffMaxHz > profile.cutoffIdleHz);
      count++;
    }
  }
  assert.equal(count, 520);
});

test('Stage 5 180°, 270°, 360° parallel twins, V-twin, inline-4, CP4, and V4 have distinct firing & Fourier spectra', () => {
  const r25 = resolveEngineAudioProfile({ modelId: 'yamaha-r25', year: 2024 });
  const mt07 = resolveEngineAudioProfile({ modelId: 'yamaha-mt07', year: 2024 });
  const tmax = resolveEngineAudioProfile({ modelId: 'yamaha-tmax560', year: 2024 });
  const sd1390 = resolveEngineAudioProfile({ modelId: 'ktm-super-duke1390', year: 2024 });
  const z900 = resolveEngineAudioProfile({ modelId: 'kawasaki-z900', year: 2024 });
  const r1 = resolveEngineAudioProfile({ modelId: 'yamaha-r1', year: 2024 });
  const v4 = resolveEngineAudioProfile({ modelId: 'ducati-panigale-v4', year: 2024 });

  assert.deepEqual(r25.firingAngles, [0, 180]);
  assert.deepEqual(mt07.firingAngles, [0, 270]);
  assert.deepEqual(tmax.firingAngles, [0, 360]);
  assert.deepEqual(sd1390.firingAngles, [0, 285]);
  assert.deepEqual(z900.firingAngles, [0, 180, 360, 540]);
  assert.deepEqual(r1.firingAngles, [0, 270, 450, 540]);
  assert.deepEqual(v4.firingAngles, [0, 90, 290, 380]);

  const waves = [r25, mt07, tmax, sd1390, z900, r1, v4].map(p => buildCombustionWaveCoeffs(p, 24));
  // Every pair of Fourier spectra must differ meaningfully
  for (let i = 0; i < waves.length; i++) {
    for (let j = i + 1; j < waves.length; j++) {
      let diff = 0;
      for (let k = 1; k < waves[i].real.length; k++) {
        diff += Math.abs(waves[i].real[k] - waves[j].real[k]) + Math.abs(waves[i].imag[k] - waves[j].imag[k]);
      }
      assert.ok(diff > 0.25, `Expected distinct Fourier spectrum between layout ${i} and ${j} (diff=${diff})`);
    }
  }
});

test('Stage 5 original vs slip_on vs full_system, RPM sweep, and exhaust damage affect acoustic output', () => {
  const bike = { modelId: 'honda-cbr250r', year: 2011 };
  const oem = resolveEngineAudioProfile(bike, { systemType: 'original', material: 'stock', damage: 0 });
  const slip = resolveEngineAudioProfile(bike, { systemType: 'slip_on', material: 'stainless', damage: 0 });
  const full = resolveEngineAudioProfile(bike, { systemType: 'full_system', material: 'titanium', damage: 0 });
  const damaged = resolveEngineAudioProfile(bike, { systemType: 'slip_on', material: 'stainless', damage: 75 });

  assert.ok(oem.cutoffMaxHz < slip.cutoffMaxHz && slip.cutoffMaxHz < full.cutoffMaxHz);
  assert.ok(oem.overrunPopProb < slip.overrunPopProb && slip.overrunPopProb < full.overrunPopProb);
  assert.ok(damaged.leakHissGain > 0.15 && damaged.rattleGain > 0.15 && damaged.roughness > 0.3);

  const sOem = renderOfflineWaveSamples(oem, { durationSec: 1.0, sampleRate: 22050 });
  const sFull = renderOfflineWaveSamples(full, { durationSec: 1.0, sampleRate: 22050 });
  const sHighRpm = renderOfflineWaveSamples(full, {
    durationSec: 1.0,
    sampleRate: 22050,
    rpmAt: () => full.maxRpm * 0.85,
  });
  const sDmg = renderOfflineWaveSamples(damaged, { durationSec: 1.0, sampleRate: 22050 });

  assert.ok(rms(sFull) > rms(sOem), 'Full system should have higher acoustic energy than OEM');
  assert.ok(zeroCrossings(sHighRpm) > zeroCrossings(sFull) * 2, 'High RPM should shift frequency upward');
  assert.ok(zeroCrossings(sDmg) > zeroCrossings(sOem), 'Damaged exhaust should add high-frequency leak/rattle');

  const wav = encodeWavPcm16(sFull, 22050);
  assert.equal(String.fromCharCode(...wav.slice(0, 4)), 'RIFF');
  assert.equal(String.fromCharCode(...wav.slice(8, 12)), 'WAVE');
  assert.equal(wav.length, 44 + sFull.length * 2);
});

test('Stage 5.1 Yamaha MT-25 reference: cold-start high idle and light/half/full throttle differentiation', () => {
  const mt25 = resolveEngineAudioProfile({ modelId: 'yamaha-mt25', year: 2024 }, { systemType: 'slip_on', material: 'stainless', damage: 0 });
  assert.equal(mt25.engineLayout, 'parallel_twin');
  assert.equal(mt25.firingInterval, '180-540deg');
  assert.equal(mt25.idleRpm, 1350);
  assert.equal(mt25.maxRpm, 14000);
  assert.ok(mt25.coldIdleRpm > mt25.idleRpm * 1.4, 'Cold start idle must be higher than warm idle');

  const sLight = renderOfflineWaveSamples(mt25, {
    durationSec: 0.8,
    sampleRate: 22050,
    rpmAt: () => mt25.idleRpm + (mt25.maxRpm - mt25.idleRpm) * 0.28,
  });
  const sHalf = renderOfflineWaveSamples(mt25, {
    durationSec: 0.8,
    sampleRate: 22050,
    rpmAt: () => mt25.idleRpm + (mt25.maxRpm - mt25.idleRpm) * 0.58,
  });
  const sFull = renderOfflineWaveSamples(mt25, {
    durationSec: 0.8,
    sampleRate: 22050,
    rpmAt: () => mt25.idleRpm + (mt25.maxRpm - mt25.idleRpm) * 0.96,
  });

  assert.ok(zeroCrossings(sLight) < zeroCrossings(sHalf), 'Half throttle must shift pitch/harmonics above light throttle');
  assert.ok(zeroCrossings(sHalf) < zeroCrossings(sFull), 'Full throttle must shift pitch/harmonics above half throttle');
});

test('Stage 5.2 Yamaha MT-125 reference: audible idle, low/mid/high VVA zones, and distinct from MT-25', () => {
  const mt125 = resolveEngineAudioProfile({ modelId: 'yamaha-mt125', year: 2024 }, { systemType: 'original', material: 'stock', damage: 0 });
  const mt25 = resolveEngineAudioProfile({ modelId: 'yamaha-mt25', year: 2024 }, { systemType: 'original', material: 'stock', damage: 0 });

  assert.equal(mt125.engineLayout, 'single');
  assert.equal(mt125.firingInterval, '720deg');
  assert.equal(mt125.vvaRpm, 7400);
  assert.equal(mt125.blowdownShape, true);
  assert.ok(mt125.cutoffIdleHz >= 750, 'MT-125 idle cutoff must let 100-500 Hz single-cylinder pulses through');
  assert.ok(mt125.masterGain >= 0.60, 'MT-125 idle master gain must remain clearly audible');

  // Distinct from MT-25
  assert.notEqual(mt125.layoutKey, mt25.layoutKey);
  assert.notDeepEqual(mt125.firingAngles, mt25.firingAngles);
  const w125 = buildCombustionWaveCoeffs(mt125, 24);
  const w25 = buildCombustionWaveCoeffs(mt25, 24);
  let specDiff = 0;
  for (let k = 1; k < w125.real.length; k++) {
    specDiff += Math.abs(w125.real[k] - w25.real[k]) + Math.abs(w125.imag[k] - w25.imag[k]);
  }
  assert.ok(specDiff > 0.5, `MT-125 and MT-25 Fourier spectra must stay distinct (diff=${specDiff})`);

  // Idle audibility + low / mid / VVA-high progression
  const sIdle = renderOfflineWaveSamples(mt125, { durationSec: 0.8, sampleRate: 22050, rpmAt: () => mt125.idleRpm });
  const sLow = renderOfflineWaveSamples(mt125, { durationSec: 0.8, sampleRate: 22050, rpmAt: () => 2800 });
  const sMid = renderOfflineWaveSamples(mt125, { durationSec: 0.8, sampleRate: 22050, rpmAt: () => 5800 });
  const sVvaHigh = renderOfflineWaveSamples(mt125, { durationSec: 0.8, sampleRate: 22050, rpmAt: () => 9200 });

  assert.ok(rms(sIdle) >= 0.14, `MT-125 idle RMS must be clearly audible (got ${rms(sIdle).toFixed(4)})`);
  assert.ok(zeroCrossings(sIdle) < zeroCrossings(sLow));
  assert.ok(zeroCrossings(sLow) < zeroCrossings(sMid));
  assert.ok(zeroCrossings(sMid) < zeroCrossings(sVvaHigh));
});

test('Stage 5.3 MT-125 & MT-25 damped Q (no duck-quack), triangle high harmonic, and GPR Titanium character', () => {
  const mt125 = resolveEngineAudioProfile({ modelId: 'yamaha-mt125', year: 2024 }, { systemType: 'original', material: 'stock', damage: 0 });
  const mt25Oem = resolveEngineAudioProfile({ modelId: 'yamaha-mt25', year: 2024 }, { systemType: 'original', material: 'stock', damage: 0 });
  const mt25Gpr = resolveEngineAudioProfile({ modelId: 'yamaha-mt25', year: 2024 }, { partId: 'gpr-e5-y-211-1-gpan-to' });

  assert.ok(mt125.dampedLowpassQ <= 0.85 && mt125.highOscType === 'triangle');
  assert.ok(mt25Oem.dampedLowpassQ <= 0.85 && mt25Oem.highOscType === 'triangle');
  assert.ok(mt25Gpr.baseResonanceHz > mt25Oem.baseResonanceHz, 'GPR Titanium conical silencer shifts body resonance higher');
  assert.ok(mt25Gpr.revBarkGain > mt25Oem.revBarkGain, 'GPR Titanium adds exhaust bark under throttle');
  assert.ok(mt25Gpr.cutoffMaxHz > mt25Oem.cutoffMaxHz);
});

test('Stage 5.4 product-specific exhaust character (non-volume) and equal-loudness A/B parity', () => {
  const mt125 = { modelId: 'yamaha-mt125', year: 2024 };
  const oem = resolveEngineAudioProfile(mt125, { systemType: 'original', material: 'stock' }, { equalLoudness: true });
  const mivv = resolveEngineAudioProfile(mt125, { partId: 'mivv-y-067-lc4b' }, { equalLoudness: true });
  const leo = resolveEngineAudioProfile(mt125, { partId: 'leovince-14457eu' }, { equalLoudness: true });
  const arrow = resolveEngineAudioProfile(mt125, { partId: 'arrow-51004pri-51019kz' }, { equalLoudness: true });

  // Distinct formant, pulse, inertia, and overrun character across products
  assert.ok(oem.canisterGainDb < 0 && mivv.canisterGainDb > 4 && leo.canisterGainDb > 3 && arrow.canisterGainDb > 4);
  assert.ok(leo.canisterFreqHz < mivv.canisterFreqHz && mivv.canisterFreqHz < arrow.canisterFreqHz);
  assert.ok(leo.baseResonanceHz < mivv.baseResonanceHz, 'Carbon LeoVince must sit deeper in body resonance than steel MIVV');
  assert.ok(arrow.pulseWidthDeg < oem.pulseWidthDeg, 'Full system header pulse must be sharper than baffled OEM');
  assert.ok(arrow.flywheelInertia < oem.flywheelInertia, 'Full system must rev snappier than OEM');
  assert.ok(oem.overrunPopProb < leo.overrunPopProb && leo.overrunPopProb < arrow.overrunPopProb);

  // Equal-loudness A/B RMS parity at revving RPM despite dramatic tonal differences
  const revAt = p => () => p.idleRpm + (p.maxRpm - p.idleRpm) * 0.65;
  const sOem = renderOfflineWaveSamples(oem, { durationSec: 0.7, sampleRate: 22050, rpmAt: revAt(oem) });
  const sMivv = renderOfflineWaveSamples(mivv, { durationSec: 0.7, sampleRate: 22050, rpmAt: revAt(mivv) });
  const sLeo = renderOfflineWaveSamples(leo, { durationSec: 0.7, sampleRate: 22050, rpmAt: revAt(leo) });
  const sArrow = renderOfflineWaveSamples(arrow, { durationSec: 0.7, sampleRate: 22050, rpmAt: revAt(arrow) });

  const rmsValues = [rms(sOem), rms(sMivv), rms(sLeo), rms(sArrow)];
  const maxRms = Math.max(...rmsValues);
  const minRms = Math.min(...rmsValues);
  assert.ok((maxRms - minRms) / maxRms < 0.12, `Equal-loudness RMS spread too wide: ${rmsValues.map(v => v.toFixed(4)).join(', ')}`);

  // Spectral character must differ clearly even at matched loudness
  assert.ok(zeroCrossings(sMivv) > zeroCrossings(sOem) * 1.4, 'MIVV must have richer upper harmonics than OEM');
  assert.ok(zeroCrossings(sLeo) > zeroCrossings(sOem) * 1.4, 'LeoVince must have richer harmonics than OEM');
  assert.notEqual(zeroCrossings(sMivv), zeroCrossings(sLeo));
});

test('Stage 5.5 RKS RZ 125 2024 custom single-cylinder sound, rev limiter, and product-specific exhausts', () => {
  const rzOem = resolveEngineAudioProfile({ modelId: 'rks-rz125', year: 2024 }, { systemType: 'original', material: 'stock' }, { equalLoudness: true });
  const rzMivv = resolveEngineAudioProfile({ modelId: 'rks-rz125', year: 2024 }, { partId: 'mivv-z-001-lxb' }, { equalLoudness: true });
  const rzGprM3 = resolveEngineAudioProfile({ modelId: 'rks-rz125', year: 2024 }, { partId: 'gpr-e4-z-4-cat-m3-inox' }, { equalLoudness: true });
  const rzAlbus = resolveEngineAudioProfile({ modelId: 'rks-rz125', year: 2024 }, { partId: 'gpr-gpe4-z-4-cat-albe4' }, { equalLoudness: true });

  assert.equal(rzOem.engineLayout, 'single');
  assert.equal(rzOem.idleRpm, 1450);
  assert.equal(rzOem.maxRpm, 10500);
  assert.equal(rzOem.vvaRpm, 0);
  assert.ok(rzAlbus.canisterFreqHz < rzGprM3.canisterFreqHz && rzGprM3.canisterFreqHz < rzMivv.canisterFreqHz);

  const sIdle = renderOfflineWaveSamples(rzOem, { durationSec: 0.6, sampleRate: 22050, rpmAt: () => rzOem.idleRpm });
  const sFull = renderOfflineWaveSamples(rzMivv, { durationSec: 0.6, sampleRate: 22050, rpmAt: () => rzMivv.maxRpm * 0.85 });
  const sLimiter = renderOfflineWaveSamples(rzMivv, { durationSec: 0.6, sampleRate: 22050, rpmAt: () => rzMivv.maxRpm });
  assert.ok(rms(sIdle) >= 0.14);
  assert.ok(zeroCrossings(sFull) > zeroCrossings(sIdle));
  assert.ok(rms(sLimiter) < rms(sFull), 'Rev limiter fuel/ignition cut should modulate energy below steady full load');
});

test('Stage 5.5.1 RKS RZ 125 FFT-calibrated synthesis: even-harmonic light throttle, 250-600 Hz body, and Stage 5.5 A/B parity', () => {
  const rzNew = resolveEngineAudioProfile({ modelId: 'rks-rz125', year: 2024 }, { systemType: 'original', material: 'stock' }, { equalLoudness: true });
  const rzOld = resolveEngineAudioProfile({ modelId: 'rks-rz125', year: 2024 }, { systemType: 'original', material: 'stock' }, { equalLoudness: true, legacyStage55: true });
  const rzMivv = resolveEngineAudioProfile({ modelId: 'rks-rz125', year: 2024 }, { partId: 'mivv-z-001-lxb' }, { equalLoudness: true });
  const rzGprM3 = resolveEngineAudioProfile({ modelId: 'rks-rz125', year: 2024 }, { partId: 'gpr-e4-z-4-cat-m3-inox' }, { equalLoudness: true });
  const rzAlbus = resolveEngineAudioProfile({ modelId: 'rks-rz125', year: 2024 }, { partId: 'gpr-gpe4-z-4-cat-albe4' }, { equalLoudness: true });

  assert.equal(rzNew.customSynth, 'rks-rz125-v2');
  assert.equal(rzNew.highpassHz, 22);
  assert.equal(rzNew.coldIdleRpm, 2350);
  assert.equal(rzOld.customSynth, null);
  assert.equal(rzOld.legacyStage55, true);

  // Even-harmonic light-throttle signature (H4, H6, H8, H10, H12 > odd H3, H5, H7, H9, H11)
  const coeffs = buildRz125WaveCoeffs(24);
  const mag = (arrR, arrI, n) => Math.hypot(arrR[n], arrI[n]);
  assert.ok(mag(coeffs.evenReal, coeffs.evenImag, 6) > mag(coeffs.evenReal, coeffs.evenImag, 5) * 3);
  assert.ok(mag(coeffs.evenReal, coeffs.evenImag, 10) > mag(coeffs.evenReal, coeffs.evenImag, 9) * 3);

  // Distinct cutoff & formant character across stock and 3 aftermarket exhausts
  assert.ok(rzNew.cutoffMaxHz < rzAlbus.cutoffMaxHz && rzAlbus.cutoffMaxHz < rzMivv.cutoffMaxHz && rzMivv.cutoffMaxHz < rzGprM3.cutoffMaxHz);

  // Equal-loudness A/B parity between Stage 5.5 (Old) and Stage 5.5.1 (New) at revving RPM
  const sOldLight = renderOfflineWaveSamples(rzOld, { durationSec: 0.7, sampleRate: 22050, rpmAt: () => 3850 });
  const sNewLight = renderOfflineWaveSamples(rzNew, { durationSec: 0.7, sampleRate: 22050, rpmAt: () => 3850 });
  const sNewIdle = renderOfflineWaveSamples(rzNew, { durationSec: 0.7, sampleRate: 22050, rpmAt: () => rzNew.idleRpm });
  const sNewHigh = renderOfflineWaveSamples(rzNew, { durationSec: 0.7, sampleRate: 22050, rpmAt: () => 7600 });
  assert.ok(zeroCrossings(sNewLight) > zeroCrossings(sOldLight) * 4, 'Stage 5.5.1 light throttle must have real 250-600 Hz exhaust body instead of sub-bass hum');
  assert.ok(zeroCrossings(sNewHigh) > zeroCrossings(sNewIdle) * 2);
  const spread = Math.abs(rms(sNewLight) - rms(sOldLight)) / Math.max(rms(sNewLight), rms(sOldLight));
  assert.ok(spread < 0.28, `Expected reasonable A/B loudness parity (spread=${spread.toFixed(3)})`);
});

test('Stage 5.7 RKS RZ 125 pilot sample-based & hybrid audio architecture: 8+1 layers, crossfade, loop smoothing, LRU RAM cap, and non-pilot isolation', async () => {
  // Only RKS RZ 125 is converted to sample_hybrid pilot; other models stay untouched
  const rz = resolveEngineAudioProfile({ modelId: 'rks-rz125', year: 2024 });
  const mt125 = resolveEngineAudioProfile({ modelId: 'yamaha-mt125', year: 2024 });
  assert.equal(rz.audioMode, 'sample_hybrid');
  assert.equal(rz.sampleBankId, 'rks-rz125/original');
  assert.equal(mt125.audioMode, 'synthetic');
  assert.equal(resolveSampleBankSpec('yamaha-mt125'), null);

  // Extensible layout topologies exist for single, twin, triple, inline_4, v4, boxer
  for (const layout of ['single', 'parallel_twin', 'v_twin', 'triple', 'inline_4', 'v4', 'boxer']) {
    assert.ok(ENGINE_LAYOUT_SAMPLE_TOPOLOGIES[layout]);
  }

  // Separate banks for stock and 3 aftermarket exhausts (never volume-only)
  const bankOem = resolveSampleBankSpec('rks-rz125', null);
  const bankMivv = resolveSampleBankSpec('rks-rz125', 'mivv-z-001-lxb');
  const bankGprM3 = resolveSampleBankSpec('rks-rz125', 'gpr-e4-z-4-cat-m3-inox');
  const bankAlbus = resolveSampleBankSpec('rks-rz125', 'gpr-gpe4-z-4-cat-albe4');
  assert.equal(new Set([bankOem.bankId, bankMivv.bankId, bankGprM3.bankId, bankAlbus.bankId]).size, 4);
  assert.ok(bankOem.mechanicalMix > bankGprM3.mechanicalMix);
  assert.ok(bankOem.decelGain < bankMivv.decelGain && bankMivv.decelGain < bankGprM3.decelGain);

  // Equal-power crossfade & bounded pitch matching across RPM zones
  const mixIdle = computeLayerMix(bankOem, 1450, 0.0);
  const mixMid = computeLayerMix(bankOem, 4300, 0.45);
  const mixLimiter = computeLayerMix(bankOem, 10300, 0.96, { inLimiter: true });
  assert.ok(mixIdle.idle.gain > 0.4 && mixIdle.mechanical.gain > 0.15);
  assert.ok(mixMid.low.gain > 0.1 && mixMid.mid.gain > 0.1, 'Adjacent RPM zones must crossfade smoothly');
  assert.ok(mixLimiter.limiter.gain > 0.5);

  // Loop boundary smoothing
  const raw = new Float32Array(22050);
  for (let i = 0; i < raw.length; i++) raw[i] = Math.sin(i * 0.05) * 0.5 + (i > 21000 ? 0.3 : 0);
  const smoothed = applyLoopCrossfade(raw, 22050, 36);
  assert.ok(Math.abs(smoothed[0] - smoothed[smoothed.length - 1]) < 0.05, 'Loop boundary must be click-free');

  // LRU RAM budget (maxCachedBanks = 2) with mock AudioContext
  const mockCtx = {
    sampleRate: 22050,
    createBuffer: (ch, len, sr) => {
      const data = new Float32Array(len);
      return { length: len, numberOfChannels: ch, sampleRate: sr, getChannelData: () => data };
    },
  };
  const mgr = createSampleBankManager({ maxCachedBanks: 2 });
  const entry1 = await mgr.loadBank(mockCtx, bankOem);
  assert.equal(Object.keys(entry1.buffers).length, REQUIRED_SAMPLE_LAYERS.length);
  await mgr.loadBank(mockCtx, bankMivv);
  await mgr.loadBank(mockCtx, bankGprM3);
  const stats = mgr.getStats();
  assert.equal(stats.cachedCount, 2, 'LRU cache must evict oldest bank to bound RAM usage');
  assert.ok(stats.totalMb < 2.0, `Expected compact RAM usage per bank, got ${stats.totalMb} MB`);
});
