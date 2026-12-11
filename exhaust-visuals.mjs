import { modelOf } from './bikes.mjs?v=0.16.1';
import { damageLayouts, damageYearAliases } from './damage-layouts.mjs';

const PILOT_MOD_LAYOUTS = new Set([
  'yamaha-mt25:2024',
  'yamaha-r25:2024',
  'ktm-super-duke1390:2024',
  'kawasaki-z900:2020',
  'honda-cbr250r:2011',
  'honda-cbr250r:2014',
]);

// Model-specific full-system header & mid-pipe paths in 640x480 space
const FULL_SYSTEM_HEADERS = {
  'yamaha-r25:2024': 'M278 364 Q236 368 208 352 Q188 338 176 322',
  'kawasaki-z900:2020': 'M336 358 Q284 370 242 354 Q214 340 194 322',
  'honda-cbr250r:2011': 'M294 352 Q242 362 204 342 Q186 330 176 318',
  'honda-cbr250r:2014': 'M246 355 Q196 364 162 346 Q142 332 132 318',
  'yamaha-mt25:2024': 'M292 358 Q248 368 218 354 Q200 344 192 338',
  'ktm-super-duke1390:2024': 'M318 360 Q268 372 232 358 Q206 348 194 344',
};

let carbonPatternCanvas = null;
function getCarbonPattern(ctx) {
  if (typeof document === 'undefined') return null;
  if (!carbonPatternCanvas) {
    carbonPatternCanvas = document.createElement('canvas');
    carbonPatternCanvas.width = 8;
    carbonPatternCanvas.height = 8;
    const pctx = carbonPatternCanvas.getContext('2d');
    pctx.fillStyle = '#1b1d21';
    pctx.fillRect(0, 0, 8, 8);
    pctx.fillStyle = '#2d3138';
    pctx.fillRect(0, 0, 4, 2);
    pctx.fillRect(2, 2, 4, 2);
    pctx.fillRect(4, 4, 4, 2);
    pctx.fillRect(6, 6, 2, 2);
    pctx.fillRect(0, 6, 2, 2);
    pctx.fillStyle = '#121316';
    pctx.fillRect(4, 0, 2, 2);
    pctx.fillRect(0, 4, 2, 2);
  }
  return ctx.createPattern(carbonPatternCanvas, 'repeat');
}

export function resolveExhaustLayoutKey(bike) {
  const modelId = modelOf(bike)?.id;
  if (!modelId || !Number.isInteger(bike?.year)) return null;
  const rawKey = `${modelId}:${bike.year}`;
  return damageYearAliases[rawKey] ?? rawKey;
}

export function supportsDynamicExhaustVisual(bike) {
  const key = resolveExhaustLayoutKey(bike);
  return Boolean(key && PILOT_MOD_LAYOUTS.has(key) && damageLayouts[key]?.exhaust);
}

const STOCK_EXHAUST_SUPPRESS_OVERRIDE = {
  'kawasaki-z900:2020': 'M118 286 L138 264 L206 300 L238 326 L226 350 L164 340 L116 312 Z',
};

function suppressStockExhaust(ctx, exhaustTuple, layoutKey) {
  const [cx, cy, hw, hh, angleDeg, clipPath] = exhaustTuple;
  const effectiveClip = STOCK_EXHAUST_SUPPRESS_OVERRIDE[layoutKey] || clipPath;
  ctx.save();
  if (effectiveClip && typeof Path2D !== 'undefined') {
    const path = new Path2D(effectiveClip);
    ctx.clip(path);
    ctx.clearRect(cx - hw - 36, cy - hh - 36, (hw + 36) * 2, (hh + 36) * 2);
  } else {
    ctx.translate(cx, cy);
    ctx.rotate((angleDeg * Math.PI) / 180);
    ctx.clearRect(-hw - 4, -hh - 4, (hw + 4) * 2, (hh + 4) * 2);
  }
  ctx.restore();
}

function drawFullSystemHeader(ctx, layoutKey, material) {
  const d = FULL_SYSTEM_HEADERS[layoutKey];
  if (!d || typeof Path2D === 'undefined') return;
  const path = new Path2D(d);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer shadow/outline
  ctx.strokeStyle = 'rgba(12, 14, 18, 0.88)';
  ctx.lineWidth = 12.5;
  ctx.stroke(path);

  // Header pipe metallic gradient (stainless vs titanium gold-blue tint)
  const grad = ctx.createLinearGradient(130, 320, 320, 365);
  if (material === 'titanium') {
    grad.addColorStop(0, '#a997b8');
    grad.addColorStop(0.35, '#8ca8d4');
    grad.addColorStop(0.7, '#d4b887');
    grad.addColorStop(1, '#8c929c');
  } else {
    grad.addColorStop(0, '#c6cbd2');
    grad.addColorStop(0.45, '#d7c49e');
    grad.addColorStop(1, '#767c85');
  }
  ctx.strokeStyle = grad;
  ctx.lineWidth = 7.5;
  ctx.stroke(path);

  // Specular highlight along top edge of header
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.lineWidth = 2;
  ctx.stroke(path);

  // TIG weld seams
  ctx.strokeStyle = 'rgba(40, 46, 58, 0.72)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([2, 14]);
  ctx.stroke(path);
  ctx.restore();
}

function drawSilencer(ctx, exhaustTuple, ex) {
  const [cx, cy, hw, hh, angleDeg] = exhaustTuple;
  const partId = String(ex.partId || '');
  const isShortMotoGP = partId.includes('ktm21a') || partId.includes('k34b-t36cr') || partId.includes('k056-lm3c') || partId.includes('austin');
  const isConical = partId.includes('s-k9so7') || partId.includes('71916xkr') || partId.includes('gpan');
  const isHexAkra = partId.includes('akrapovic');
  const isBlackFinish = partId.includes('fne4') || partId.includes('h047-lxb') || partId.includes('tbr');

  const len = isShortMotoGP ? hw * 0.88 : hw * 1.06;
  const rad = isShortMotoGP ? hh * 0.92 : hh * 0.96;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((angleDeg * Math.PI) / 180);

  // Link pipe connecting from front/right (+len) into engine mid-pipe
  const linkGrad = ctx.createLinearGradient(len - 4, -rad * 0.44, len + 14, rad * 0.44);
  linkGrad.addColorStop(0, ex.material === 'titanium' ? '#b5a894' : '#9ca2ac');
  linkGrad.addColorStop(0.5, '#c8ced6');
  linkGrad.addColorStop(1, '#686e78');
  ctx.fillStyle = linkGrad;
  ctx.strokeStyle = '#181b20';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(len - 4, -rad * 0.44, 18, rad * 0.88, 3);
  ctx.fill();
  ctx.stroke();

  // Exhaust tension spring hook at link-pipe joint
  ctx.strokeStyle = '#cfd5de';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(len - 2, -rad * 0.56);
  ctx.lineTo(len + 6, -rad * 0.52);
  ctx.stroke();

  // Canister silhouette (pointing rear-left at -len, inlet at +len)
  ctx.beginPath();
  if (isConical) {
    ctx.moveTo(-len, -rad * 0.95);
    ctx.lineTo(len, -rad * 0.62);
    ctx.lineTo(len, rad * 0.62);
    ctx.lineTo(-len, rad * 0.95);
    ctx.closePath();
  } else if (isHexAkra) {
    ctx.moveTo(-len + 2, -rad);
    ctx.lineTo(len - 2, -rad * 0.92);
    ctx.lineTo(len, -rad * 0.5);
    ctx.lineTo(len, rad * 0.5);
    ctx.lineTo(len - 2, rad * 0.92);
    ctx.lineTo(-len + 2, rad);
    ctx.closePath();
  } else {
    ctx.roundRect(-len, -rad, len * 2, rad * 2, 4);
  }

  // Material fill (isolated from bike paint!)
  if (ex.material === 'carbon') {
    const pattern = getCarbonPattern(ctx);
    ctx.fillStyle = pattern || '#202226';
    ctx.fill();
    const gloss = ctx.createLinearGradient(0, -rad, 0, rad);
    gloss.addColorStop(0, 'rgba(255,255,255,0.24)');
    gloss.addColorStop(0.28, 'rgba(255,255,255,0.05)');
    gloss.addColorStop(0.75, 'rgba(0,0,0,0.35)');
    gloss.addColorStop(1, 'rgba(0,0,0,0.58)');
    ctx.fillStyle = gloss;
    ctx.fill();
  } else if (ex.material === 'titanium') {
    const ti = ctx.createLinearGradient(-len, -rad, len, rad);
    ti.addColorStop(0, '#7289b8');
    ti.addColorStop(0.18, '#c5b496');
    ti.addColorStop(0.45, '#d2d5da');
    ti.addColorStop(0.82, '#9ea4ae');
    ti.addColorStop(1, '#707680');
    ctx.fillStyle = ti;
    ctx.fill();
    const cyl = ctx.createLinearGradient(0, -rad, 0, rad);
    cyl.addColorStop(0, 'rgba(255,255,255,0.28)');
    cyl.addColorStop(0.32, 'rgba(255,255,255,0)');
    cyl.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = cyl;
    ctx.fill();
  } else if (isBlackFinish) {
    const blk = ctx.createLinearGradient(0, -rad, 0, rad);
    blk.addColorStop(0, '#44484f');
    blk.addColorStop(0.3, '#25272b');
    blk.addColorStop(1, '#121316');
    ctx.fillStyle = blk;
    ctx.fill();
  } else {
    const ss = ctx.createLinearGradient(0, -rad, 0, rad);
    ss.addColorStop(0, '#eef1f5');
    ss.addColorStop(0.28, '#bfc5ce');
    ss.addColorStop(0.72, '#7c828c');
    ss.addColorStop(1, '#4c5159');
    ctx.fillStyle = ss;
    ctx.fill();
  }

  ctx.strokeStyle = '#14171c';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Carbon or titanium end-cap / outlet cone at rear-left (-len)
  ctx.beginPath();
  ctx.moveTo(-len, -rad * 0.96);
  ctx.lineTo(-len - (isHexAkra ? 9 : 8), -rad * (isHexAkra ? 0.56 : 0.65));
  ctx.lineTo(-len - (isHexAkra ? 9 : 8), rad * (isHexAkra ? 0.72 : 0.65));
  ctx.lineTo(-len, rad * 0.96);
  ctx.closePath();
  ctx.fillStyle = ex.material === 'stainless' && !isBlackFinish ? '#8d949e' : '#1b1d22';
  ctx.fill();
  ctx.stroke();

  // Outlet bore & MotoGP mesh / dB-killer detail
  ctx.beginPath();
  ctx.ellipse(-len - 7, 0, 3.2, rad * 0.45, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#0c0d10';
  ctx.fill();
  if (isShortMotoGP) {
    ctx.strokeStyle = 'rgba(200, 206, 214, 0.58)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  // Riveted mounting strap & clamp band
  ctx.fillStyle = '#242830';
  ctx.fillRect(-len + 3, -rad, 4, rad * 2);
  ctx.fillRect(len - 7, -rad * 0.72, 4, rad * 1.44);
  ctx.fillStyle = '#cfd5de';
  ctx.fillRect(-len + 4.3, -rad * 0.6, 1.4, 1.4);
  ctx.fillRect(-len + 4.3, rad * 0.5, 1.4, 1.4);

  // Subtle brand accent badge (geometric, no copyrighted logo bitmap)
  const badgeColor = partId.includes('akrapovic') ? '#d93829'
    : partId.includes('scproject') ? '#e04f26'
    : partId.includes('gpr') ? '#d6a438'
    : partId.includes('mivv') ? '#c93838'
    : partId.includes('arrow') ? '#d89b2b'
    : '#9aa2ad';
  ctx.fillStyle = badgeColor;
  ctx.fillRect(-6, -2.2, 12, 4.4);

  // Independent exhaust damage (scuffs/dents from bike.mods.exhaust.damage, NOT bike.faults)
  const dmg = Number(ex.damage ?? 0);
  if (dmg > 0) {
    const alpha = Math.min(0.85, 0.25 + dmg / 110);
    ctx.strokeStyle = `rgba(215, 220, 228, ${alpha})`;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-len * 0.5, rad * 0.35);
    ctx.lineTo(len * 0.25, rad * 0.58);
    if (dmg >= 20) {
      ctx.moveTo(-len * 0.35, rad * 0.15);
      ctx.lineTo(len * 0.4, rad * 0.42);
    }
    ctx.stroke();
    if (dmg >= 35) {
      ctx.fillStyle = `rgba(24, 20, 18, ${alpha * 0.65})`;
      ctx.beginPath();
      ctx.ellipse(0, rad * 0.45, len * 0.32, 3.2, 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export function drawBikeExhaustMod(context, source, bike) {
  const ex = bike?.mods?.exhaust;
  if (!ex || ex.systemType === 'original') return false;
  const layoutKey = resolveExhaustLayoutKey(bike);
  if (!layoutKey || !PILOT_MOD_LAYOUTS.has(layoutKey)) return false;
  const layout = damageLayouts[layoutKey];
  if (!layout?.exhaust) return false;

  suppressStockExhaust(context, layout.exhaust, layoutKey);
  if (ex.systemType === 'full_system') {
    drawFullSystemHeader(context, layoutKey, ex.material);
  }
  drawSilencer(context, layout.exhaust, ex);
  return true;
}

export function drawExhaustThumbnail(canvas, part) {
  if (!canvas || !part) return;
  const w = canvas.width || 140;
  const h = canvas.height || 84;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // Subtle dark workshop backdrop
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 4, w * 0.5, h * 0.5, w * 0.65);
  bg.addColorStop(0, '#272d38');
  bg.addColorStop(1, '#141820');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const partId = String(part.id || part.partId || '');
  const material = part.material || 'stainless';
  const sys = part.systemType || 'slip_on';

  ctx.save();
  // Full system header curve on the right side
  if (sys === 'full_system') {
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(12, 14, 18, 0.85)';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(w * 0.62, h * 0.58);
    ctx.quadraticCurveTo(w * 0.84, h * 0.68, w * 0.90, h * 0.28);
    ctx.stroke();

    const hg = ctx.createLinearGradient(w * 0.62, h * 0.58, w * 0.90, h * 0.28);
    if (material === 'titanium') {
      hg.addColorStop(0, '#9ea4ae');
      hg.addColorStop(0.5, '#d4b887');
      hg.addColorStop(1, '#8ca8d4');
    } else {
      hg.addColorStop(0, '#c6cbd2');
      hg.addColorStop(0.5, '#d7c49e');
      hg.addColorStop(1, '#767c85');
    }
    ctx.strokeStyle = hg;
    ctx.lineWidth = 5.5;
    ctx.stroke();
  }

  // Draw scaled canister centered in thumbnail
  const cx = sys === 'full_system' ? w * 0.42 : w * 0.52;
  const cy = h * 0.54;
  drawSilencer(ctx, [cx, cy, 34, 13, 18], {
    partId,
    material,
    systemType: sys,
    damage: Number(part.damage ?? 0),
  });
  ctx.restore();
}
