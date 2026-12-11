/**
 * MOTOR EMPIRE — Stage 5.7 Sample-Based & Hybrid Engine Audio Architecture
 *
 * Extensible multi-layout, multi-exhaust sample bank manager:
 * - Separate mechanical engine layer (valvetrain, primary gear, starter) and exhaust layer
 * - 8 discrete operating layers per bank: crank, idle, low, mid, high, full, decel, limiter
 * - Equal-power RPM + load crossfading, pitch matching (playbackRate), and loop boundary smoothing
 * - LRU RAM budget (max 2 decoded banks) + Cache API offline persistence
 * - Zero unauthorized YouTube clips: loads licensed assets from assets/audio/... when present,
 *   or falls back to an offline multi-layer PCM scaffold while reporting missing licensed recordings.
 */

export const AUDIO_CACHE_NAME = 'motor-empire-audio-v1';

export const ENGINE_LAYOUT_SAMPLE_TOPOLOGIES = {
  single: {
    layoutKey: 'single',
    label: 'Tek Silindir (4 Zamanlı)',
    mechanicalMix: 0.24,
    exhaustMix: 0.76,
    pitchClamp: [0.72, 1.38],
    anchors: {
      crank: { rpm: 340, loop: false },
      idle: { rpm: 1450, loop: true },
      low: { rpm: 3200, loop: true },
      mid: { rpm: 5400, loop: true },
      high: { rpm: 7600, loop: true },
      full: { rpm: 9400, loop: true },
      decel: { rpm: 4200, loop: false },
      limiter: { rpm: 10300, loop: true },
      mechanical: { rpm: 2800, loop: true },
    },
  },
  parallel_twin: {
    layoutKey: 'parallel_twin',
    label: 'Paralel Çift Silindir',
    mechanicalMix: 0.20,
    exhaustMix: 0.80,
    pitchClamp: [0.74, 1.36],
  },
  v_twin: {
    layoutKey: 'v_twin',
    label: 'V-Twin',
    mechanicalMix: 0.22,
    exhaustMix: 0.78,
    pitchClamp: [0.74, 1.36],
  },
  triple: {
    layoutKey: 'triple',
    label: '3 Silindir',
    mechanicalMix: 0.18,
    exhaustMix: 0.82,
    pitchClamp: [0.75, 1.35],
  },
  inline_4: {
    layoutKey: 'inline_4',
    label: 'Sıralı 4 Silindir',
    mechanicalMix: 0.16,
    exhaustMix: 0.84,
    pitchClamp: [0.75, 1.38],
  },
  v4: {
    layoutKey: 'v4',
    label: 'V4',
    mechanicalMix: 0.18,
    exhaustMix: 0.82,
    pitchClamp: [0.75, 1.36],
  },
  boxer: {
    layoutKey: 'boxer',
    label: 'Boxer Çift Silindir',
    mechanicalMix: 0.22,
    exhaustMix: 0.78,
    pitchClamp: [0.74, 1.35],
  },
};

export const REQUIRED_SAMPLE_LAYERS = [
  'crank',
  'idle',
  'low',
  'mid',
  'high',
  'full',
  'decel',
  'limiter',
  'mechanical',
];

export const SAMPLE_BANK_REGISTRY = {
  'rks-rz125': {
    pilotActive: true,
    layout: 'single',
    idleRpm: 1450,
    coldIdleRpm: 2350,
    maxRpm: 10500,
    exhaustBanks: {
      original: {
        bankId: 'rks-rz125/original',
        label: 'Orijinal Fabrika Euro 5 Egzozu',
        basePath: './assets/audio/rks-rz125/original',
        licensedAssetsBundled: false,
        mechanicalMix: 0.26,
        exhaustMix: 0.74,
        decelGain: 0.28,
        limiterStyle: 'ecu_soft_cut',
      },
      'mivv-z-001-lxb': {
        bankId: 'rks-rz125/mivv-z-001-lxb',
        label: 'MIVV GP Black Steel Full Sistem',
        basePath: './assets/audio/rks-rz125/mivv-z-001-lxb',
        licensedAssetsBundled: false,
        mechanicalMix: 0.18,
        exhaustMix: 0.82,
        decelGain: 0.62,
        limiterStyle: 'ecu_crackle_cut',
      },
      'gpr-e4-z-4-cat-m3-inox': {
        bankId: 'rks-rz125/gpr-e4-z-4-cat-m3-inox',
        label: 'GPR M3 Inox Full Sistem',
        basePath: './assets/audio/rks-rz125/gpr-e4-z-4-cat-m3-inox',
        licensedAssetsBundled: false,
        mechanicalMix: 0.16,
        exhaustMix: 0.84,
        decelGain: 0.72,
        limiterStyle: 'moto3_hard_cut',
      },
      'gpr-gpe4-z-4-cat-albe4': {
        bankId: 'rks-rz125/gpr-gpe4-z-4-cat-albe4',
        label: 'GPR Albus Evo4 Ceramic Full Sistem',
        basePath: './assets/audio/rks-rz125/gpr-gpe4-z-4-cat-albe4',
        licensedAssetsBundled: false,
        mechanicalMix: 0.20,
        exhaustMix: 0.80,
        decelGain: 0.48,
        limiterStyle: 'ecu_warm_cut',
      },
    },
  },
};

export function resolveSampleBankSpec(modelId, partId = null) {
  const modelEntry = SAMPLE_BANK_REGISTRY[modelId];
  if (!modelEntry || !modelEntry.pilotActive) return null;
  const exhaustKey = (partId && modelEntry.exhaustBanks[partId]) ? partId : 'original';
  const bank = modelEntry.exhaustBanks[exhaustKey];
  const topology = ENGINE_LAYOUT_SAMPLE_TOPOLOGIES[modelEntry.layout] || ENGINE_LAYOUT_SAMPLE_TOPOLOGIES.single;
  return {
    modelId,
    exhaustKey,
    bankId: bank.bankId,
    label: bank.label,
    basePath: bank.basePath,
    licensedAssetsBundled: bank.licensedAssetsBundled,
    topology,
    idleRpm: modelEntry.idleRpm,
    coldIdleRpm: modelEntry.coldIdleRpm,
    maxRpm: modelEntry.maxRpm,
    mechanicalMix: bank.mechanicalMix ?? topology.mechanicalMix,
    exhaustMix: bank.exhaustMix ?? topology.exhaustMix,
    decelGain: bank.decelGain ?? 0.35,
    limiterStyle: bank.limiterStyle || 'ecu_soft_cut',
    anchors: topology.anchors,
  };
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Equal-power crossfade + bounded pitch matching across 5 RPM/load exhaust zones
 * plus independent mechanical layer and rev-limiter layer.
 */
export function computeLayerMix(bankSpec, rpm, throttle = 0, options = {}) {
  const anchors = bankSpec?.anchors || ENGINE_LAYOUT_SAMPLE_TOPOLOGIES.single.anchors;
  const [minRate, maxRate] = bankSpec?.topology?.pitchClamp || [0.72, 1.38];
  const zones = ['idle', 'low', 'mid', 'high', 'full'];
  const effectiveRpm = Math.max(anchors.idle.rpm * 0.65, rpm + throttle * 260);

  const mix = {
    idle: { gain: 0, playbackRate: 1 },
    low: { gain: 0, playbackRate: 1 },
    mid: { gain: 0, playbackRate: 1 },
    high: { gain: 0, playbackRate: 1 },
    full: { gain: 0, playbackRate: 1 },
    limiter: { gain: 0, playbackRate: 1 },
    mechanical: {
      gain: (bankSpec?.mechanicalMix ?? 0.22) * (0.82 + 0.35 * throttle),
      playbackRate: clamp(rpm / (anchors.mechanical?.rpm || 2800), 0.55, 2.25),
    },
  };

  // Find adjacent RPM anchors
  let loIdx = 0;
  let hiIdx = 0;
  for (let i = 0; i < zones.length - 1; i++) {
    const r0 = anchors[zones[i]].rpm;
    const r1 = anchors[zones[i + 1]].rpm;
    if (effectiveRpm >= r0 && effectiveRpm <= r1) {
      loIdx = i;
      hiIdx = i + 1;
      break;
    }
    if (effectiveRpm > r1) {
      loIdx = i + 1;
      hiIdx = i + 1;
    }
  }

  const exhaustScale = bankSpec?.exhaustMix ?? 0.78;
  const loadGain = 0.76 + 0.24 * throttle;

  if (loIdx === hiIdx) {
    const z = zones[loIdx];
    const anchorRpm = anchors[z].rpm;
    mix[z].gain = exhaustScale * loadGain;
    mix[z].playbackRate = clamp(rpm / anchorRpm, minRate, maxRate);
  } else {
    const zLo = zones[loIdx];
    const zHi = zones[hiIdx];
    const rLo = anchors[zLo].rpm;
    const rHi = anchors[zHi].rpm;
    const u = clamp((effectiveRpm - rLo) / Math.max(1, rHi - rLo), 0, 1);
    const gLo = Math.cos(u * Math.PI * 0.5);
    const gHi = Math.sin(u * Math.PI * 0.5);
    mix[zLo].gain = exhaustScale * loadGain * gLo;
    mix[zLo].playbackRate = clamp(rpm / rLo, minRate, maxRate);
    mix[zHi].gain = exhaustScale * loadGain * gHi;
    mix[zHi].playbackRate = clamp(rpm / rHi, minRate, maxRate);
  }

  const inLimiter = Boolean(options?.inLimiter) || (throttle >= 0.88 && rpm >= (bankSpec?.maxRpm || 10500) * 0.968);
  if (inLimiter) {
    mix.limiter.gain = exhaustScale * 0.85;
    mix.limiter.playbackRate = clamp(rpm / (anchors.limiter?.rpm || 10300), 0.92, 1.08);
    mix.full.gain *= 0.35;
    mix.high.gain *= 0.35;
  }

  return mix;
}

/**
 * Overlap-add equal-power loop smoothing so AudioBufferSourceNode loops never click.
 */
export function applyLoopCrossfade(samples, sampleRate = 22050, crossfadeMs = 36) {
  const fadeLen = Math.min(Math.floor(samples.length * 0.12), Math.floor((sampleRate * crossfadeMs) / 1000));
  if (fadeLen < 16) {
    const copy = new Float32Array(samples.length);
    copy.set(samples);
    return copy;
  }
  const loopLen = samples.length - fadeLen;
  const out = new Float32Array(loopLen);
  out.set(samples.subarray(0, loopLen));
  for (let i = 0; i < fadeLen; i++) {
    const u = i / fadeLen;
    const wIn = Math.sin(u * Math.PI * 0.5);
    const wOut = Math.cos(u * Math.PI * 0.5);
    out[i] = samples[i] * wIn + samples[loopLen + i] * wOut;
  }
  return out;
}

/**
 * Synthesizes a clean local PCM scaffold for a single layer when licensed audio files
 * are not yet bundled in assets/audio/rks-rz125/...
 * Keeps mechanical layer completely separate from exhaust layers.
 */
function buildScaffoldLayerSamples(bankSpec, layerName, {
  sampleRate = 22050,
  renderExhaustFn = null,
  profile = null,
} = {}) {
  const anchor = bankSpec.anchors[layerName] || { rpm: 1450, loop: true };
  if (layerName === 'mechanical') {
    const dur = 1.2;
    const len = Math.floor(dur * sampleRate);
    const buf = new Float32Array(len);
    const fCycle = anchor.rpm / 120;
    let seed = 9001;
    for (let i = 0; i < len; i++) {
      const t = i / sampleRate;
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const noise = (seed / 0xffffffff) * 2 - 1;
      // Valvetrain cam-lobe tick (twice per 720deg cycle) + compact primary gear whine
      const camPulse = Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * fCycle * 2 * t), 14);
      const gearWhine = Math.sin(2 * Math.PI * (fCycle * 11.5) * t) * 0.16;
      const tappet = camPulse * (0.28 + 0.22 * noise);
      buf[i] = Math.tanh((tappet + gearWhine + noise * 0.04) * 1.1) * 0.42;
    }
    return applyLoopCrossfade(buf, sampleRate, 40);
  }

  if (layerName === 'crank') {
    const dur = 0.55;
    const len = Math.floor(dur * sampleRate);
    const buf = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const t = i / sampleRate;
      const env = t < 0.03 ? t / 0.03 : Math.max(0, 1 - (t - 0.38) / 0.17);
      const starterWhine = Math.sin(2 * Math.PI * (760 + 130 * Math.sin(t * 9)) * t) * 0.18;
      const compPulse = Math.pow(Math.max(0, Math.sin(2 * Math.PI * 5.6 * t)), 3)
        * Math.sin(2 * Math.PI * (125 - 45 * ((t * 5.6) % 1)) * t) * 0.45;
      buf[i] = (starterWhine + compPulse) * env;
    }
    return buf;
  }

  if (layerName === 'decel') {
    const dur = 0.85;
    const len = Math.floor(dur * sampleRate);
    const base = renderExhaustFn && profile
      ? renderExhaustFn(profile, { durationSec: dur, sampleRate, rpmAt: (t) => 5600 - 3200 * (t / dur) })
      : new Float32Array(len);
    let seed = 7717;
    for (let i = 0; i < len; i++) {
      const t = i / sampleRate;
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const noise = (seed / 0xffffffff) * 2 - 1;
      const popGate = (Math.abs(t - 0.16) < 0.025 || Math.abs(t - 0.34) < 0.022 || Math.abs(t - 0.56) < 0.020)
        ? bankSpec.decelGain * 0.55
        : 0;
      const fade = Math.max(0, 1 - t / dur);
      base[i] = Math.tanh(base[i] * fade + noise * popGate);
    }
    return base;
  }

  const dur = anchor.loop ? 1.4 : 0.8;
  if (renderExhaustFn && profile) {
    const raw = renderExhaustFn(profile, {
      durationSec: dur,
      sampleRate,
      rpmAt: () => anchor.rpm,
    });
    return anchor.loop ? applyLoopCrossfade(raw, sampleRate, 45) : raw;
  }
  return new Float32Array(Math.floor(dur * sampleRate));
}

export function createSampleBankManager({
  maxCachedBanks = 2,
  renderExhaustFn = null,
} = {}) {
  const lruCache = new Map(); // bankId -> { spec, buffers, sourceMode, loadedAt, approxBytes }

  function touchLru(bankId, entry) {
    if (lruCache.has(bankId)) lruCache.delete(bankId);
    lruCache.set(bankId, entry);
    while (lruCache.size > maxCachedBanks) {
      const oldestKey = lruCache.keys().next().value;
      lruCache.delete(oldestKey);
    }
  }

  async function tryFetchAudioBuffer(ctx, url) {
    if (typeof fetch !== 'function') return null;
    try {
      let response = null;
      if (typeof caches !== 'undefined') {
        const cache = await caches.open(AUDIO_CACHE_NAME);
        response = await cache.match(url);
        if (!response) {
          const netResp = await fetch(url);
          if (netResp && netResp.ok) {
            await cache.put(url, netResp.clone());
            response = netResp;
          }
        }
      } else {
        const netResp = await fetch(url);
        if (netResp && netResp.ok) response = netResp;
      }
      if (!response) return null;
      const arr = await response.arrayBuffer();
      return await ctx.decodeAudioData(arr);
    } catch {
      return null;
    }
  }

  async function loadBank(ctx, bankSpec, profile = null) {
    if (!ctx || !bankSpec) return null;
    if (lruCache.has(bankSpec.bankId)) {
      const cached = lruCache.get(bankSpec.bankId);
      touchLru(bankSpec.bankId, cached);
      return cached;
    }

    const buffers = {};
    let licensedCount = 0;
    const sampleRate = Math.min(24000, ctx.sampleRate || 22050);

    for (const layer of REQUIRED_SAMPLE_LAYERS) {
      let decoded = null;
      if (bankSpec.licensedAssetsBundled) {
        for (const ext of ['m4a', 'mp3', 'ogg', 'wav']) {
          decoded = await tryFetchAudioBuffer(ctx, `${bankSpec.basePath}/${layer}.${ext}`);
          if (decoded) {
            licensedCount++;
            break;
          }
        }
      }
      if (!decoded) {
        const pcm = buildScaffoldLayerSamples(bankSpec, layer, {
          sampleRate,
          renderExhaustFn,
          profile,
        });
        const ab = ctx.createBuffer(1, pcm.length, sampleRate);
        ab.getChannelData(0).set(pcm);
        decoded = ab;
      }
      buffers[layer] = decoded;
    }

    let approxBytes = 0;
    for (const b of Object.values(buffers)) {
      approxBytes += (b?.length || 0) * (b?.numberOfChannels || 1) * 4;
    }

    const entry = {
      spec: bankSpec,
      buffers,
      sourceMode: licensedCount === REQUIRED_SAMPLE_LAYERS.length
        ? 'licensed_samples'
        : licensedCount > 0
          ? 'hybrid_partial_samples'
          : 'hybrid_scaffold',
      licensedLayersLoaded: licensedCount,
      approxBytes,
      loadedAt: Date.now(),
    };
    touchLru(bankSpec.bankId, entry);
    return entry;
  }

  function getStats() {
    const banks = [];
    let totalBytes = 0;
    for (const [id, entry] of lruCache.entries()) {
      totalBytes += entry.approxBytes;
      banks.push({
        bankId: id,
        sourceMode: entry.sourceMode,
        licensedLayersLoaded: entry.licensedLayersLoaded,
        approxKb: Math.round(entry.approxBytes / 1024),
      });
    }
    return {
      maxCachedBanks,
      cachedCount: lruCache.size,
      totalBytes,
      totalMb: +(totalBytes / (1024 * 1024)).toFixed(2),
      banks,
    };
  }

  return {
    loadBank,
    getStats,
    clear: () => lruCache.clear(),
  };
}
