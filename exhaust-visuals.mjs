import { modelOf } from './bikes.mjs?v=0.16.1';
import { damageLayouts, damageYearAliases } from './damage-layouts.mjs';

const PILOT_MOD_LAYOUTS = new Set([
  'yamaha-mt25:2024',
  'yamaha-r25:2024',
  'ktm-super-duke1390:2024',
  'kawasaki-z900:2020',
  'honda-cbr250r:2011',
  'honda-cbr250r:2014',
  'rks-rz125:2024',
]);

// Model-specific full-system header & mid-pipe paths in 640x480 space
const FULL_SYSTEM_HEADERS = {
  'yamaha-r25:2024': 'M278 364 Q236 368 208 352 Q188 338 176 322',
  'kawasaki-z900:2020': 'M336 358 Q284 370 242 354 Q214 340 194 322',
  'honda-cbr250r:2011': 'M294 352 Q242 362 204 342 Q186 330 176 318',
  'honda-cbr250r:2014': 'M246 355 Q196 364 162 346 Q142 332 132 318',
  'yamaha-mt25:2024': 'M292 358 Q248 368 218 354 Q200 344 192 338',
  'ktm-super-duke1390:2024': 'M318 360 Q268 372 232 358 Q206 348 194 344',
  'rks-rz125:2024': 'M328 360 Q282 368 242 356 Q220 348 206 338',
};

// Full stock muffler suppression polygons (ensuring zero stock muffler edge remains underneath)
const STOCK_EXHAUST_SUPPRESS_OVERRIDE = {
  'kawasaki-z900:2020': 'M124 284 L142 264 L206 300 L234 326 L222 346 L164 336 L120 308 Z',
  'honda-cbr250r:2011': 'M86 258 L106 236 L142 256 L200 294 L236 328 L222 344 L156 322 L90 286 Z',
  'honda-cbr250r:2014': 'M74 274 L94 252 L156 296 L182 330 L168 344 L98 316 L72 292 Z',
  'yamaha-r25:2024': 'M124 276 L142 258 L204 302 L218 328 L202 340 L134 308 Z',
  'rks-rz125:2024': 'M160 314 L182 302 L248 338 L244 364 L184 352 L160 332 Z',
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

function suppressStockExhaust(ctx, exhaustTuple, layoutKey) {
  const [cx, cy, hw, hh, angleDeg, clipPath] = exhaustTuple;
  const effectiveClip = STOCK_EXHAUST_SUPPRESS_OVERRIDE[layoutKey] || clipPath;
  ctx.save();
  if (effectiveClip && typeof Path2D !== 'undefined') {
    const path = new Path2D(effectiveClip);
    ctx.clip(path);
    ctx.clearRect(cx - hw - 64, cy - hh - 64, (hw + 64) * 2, (hh + 64) * 2);
    // Reconstruct subtle rear-tire / inner-rim / swingarm shadow so no flat blob appears
    const fill = ctx.createRadialGradient(cx - 14, cy - 10, 6, cx, cy, hw + 40);
    fill.addColorStop(0, 'rgba(32, 35, 40, 0.90)');
    fill.addColorStop(0.55, 'rgba(23, 25, 29, 0.93)');
    fill.addColorStop(1, 'rgba(17, 19, 23, 0.88)');
    ctx.fillStyle = fill;
    ctx.fillRect(cx - hw - 64, cy - hh - 64, (hw + 64) * 2, (hh + 64) * 2);
    // Subtle curved rim/tire highlight arc behind the canister
    ctx.strokeStyle = 'rgba(72, 78, 88, 0.28)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx - 46, cy - 8, 46, -0.35, 0.95);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(105, 112, 124, 0.16)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx - 46, cy - 8, 34, -0.25, 0.85);
    ctx.stroke();
  } else {
    ctx.translate(cx, cy);
    ctx.rotate((angleDeg * Math.PI) / 180);
    ctx.clearRect(-hw - 6, -hh - 6, (hw + 6) * 2, (hh + 6) * 2);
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

  // Cast shadow onto lower engine/belly
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;

  // Outer shadow/outline
  ctx.strokeStyle = 'rgba(12, 14, 18, 0.9)';
  ctx.lineWidth = 12.5;
  ctx.stroke(path);

  ctx.shadowColor = 'transparent';

  // Header pipe metallic gradient (stainless vs titanium gold-blue tint)
  const grad = ctx.createLinearGradient(130, 320, 320, 365);
  if (material === 'titanium') {
    grad.addColorStop(0, '#a997b8');
    grad.addColorStop(0.35, '#8ca8d4');
    grad.addColorStop(0.7, '#d4b887');
    grad.addColorStop(1, '#8c929c');
  } else {
    grad.addColorStop(0, '#cfd4db');
    grad.addColorStop(0.45, '#dcc9a3');
    grad.addColorStop(1, '#767c85');
  }
  ctx.strokeStyle = grad;
  ctx.lineWidth = 6.2;
  ctx.stroke(path);

  // Specular highlight along top edge of header
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
  ctx.lineWidth = 2;
  ctx.stroke(path);

  // TIG weld seams
  ctx.strokeStyle = 'rgba(38, 44, 54, 0.72)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([2, 13]);
  ctx.stroke(path);
  ctx.restore();
}

function drawSilencer(ctx, exhaustTuple, ex) {
  const [cx, cy, hw, hh, angleDeg] = exhaustTuple;
  const partId = String(ex.partId || ex.id || '');
  const isDeeptone = partId.includes('-de');
  const isShortMotoGP = partId.includes('ktm21a') || partId.includes('k34b-t36cr') || partId.includes('k056-lm3c') || partId.includes('austin');
  const isConical = partId.includes('s-k9so7') || partId.includes('71916xkr') || partId.includes('gpan');
  const isHexAkra = partId.includes('akrapovic');
  const isBlackFinish = partId.includes('fne4') || partId.includes('h047-lxb') || partId.includes('tbr');

  const len = isDeeptone ? hw * 0.94 : isShortMotoGP ? hw * 0.86 : hw * 1.04;
  const rad = isDeeptone ? hh * 0.68 : isShortMotoGP ? hh * 0.88 : hh * 0.92;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((angleDeg * Math.PI) / 180);

  // Mounting hanger bracket reaching up toward passenger footpeg / subframe
  ctx.save();
  ctx.strokeStyle = '#181b21';
  ctx.fillStyle = '#4f5560';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-2, -rad);
  ctx.lineTo(-7, -rad - 12);
  ctx.lineTo(-1, -rad - 13);
  ctx.lineTo(4, -rad);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Curved / stepped link pipe connecting from front/right (+len) into engine mid-pipe
  const linkGrad = ctx.createLinearGradient(len - 4, -rad * 0.5, len + 20, rad * 0.5);
  linkGrad.addColorStop(0, ex.material === 'titanium' ? '#b8a890' : '#a8aeb8');
  linkGrad.addColorStop(0.4, '#d8dde4');
  linkGrad.addColorStop(1, '#686e78');
  ctx.fillStyle = linkGrad;
  ctx.strokeStyle = '#15181d';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(len - 4, -rad * 0.48);
  ctx.lineTo(len + 18, -rad * 0.36);
  ctx.lineTo(len + 18, rad * 0.38);
  ctx.lineTo(len - 4, rad * 0.48);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Link-pipe specular highlight & TIG weld ring
  ctx.strokeStyle = 'rgba(255,255,255,0.38)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(len - 2, -rad * 0.25);
  ctx.lineTo(len + 16, -rad * 0.18);
  ctx.stroke();

  // Twin exhaust tension springs with dark rubber sleeve
  ctx.strokeStyle = '#d4dae2';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(len - 3, -rad * 0.56);
  ctx.lineTo(len + 8, -rad * 0.48);
  ctx.moveTo(len - 3, rad * 0.56);
  ctx.lineTo(len + 8, rad * 0.48);
  ctx.stroke();
  ctx.fillStyle = '#181b20';
  ctx.fillRect(len + 1, -rad * 0.56, 4, 2);
  ctx.fillRect(len + 1, rad * 0.48, 4, 2);

  // Cast drop shadow behind silencer onto rear wheel/swingarm
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetX = -2;
  ctx.shadowOffsetY = 4;

  // Canister silhouette (pointing rear-left at -len, inlet at +len)
  ctx.beginPath();
  if (isDeeptone) {
    // Slim round GPR Deeptone Inox with tapered TIG-welded inlet cone
    ctx.moveTo(-len, -rad);
    ctx.lineTo(len * 0.55, -rad);
    ctx.lineTo(len, -rad * 0.64);
    ctx.lineTo(len, rad * 0.64);
    ctx.lineTo(len * 0.55, rad);
    ctx.lineTo(-len, rad);
    ctx.closePath();
  } else if (isConical) {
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
    gloss.addColorStop(0, 'rgba(255,255,255,0.26)');
    gloss.addColorStop(0.28, 'rgba(255,255,255,0.05)');
    gloss.addColorStop(0.75, 'rgba(0,0,0,0.35)');
    gloss.addColorStop(1, 'rgba(0,0,0,0.62)');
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
    cyl.addColorStop(0, 'rgba(255,255,255,0.32)');
    cyl.addColorStop(0.32, 'rgba(255,255,255,0)');
    cyl.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx.fillStyle = cyl;
    ctx.fill();
  } else if (isBlackFinish) {
    const blk = ctx.createLinearGradient(0, -rad, 0, rad);
    blk.addColorStop(0, '#4a4f57');
    blk.addColorStop(0.28, '#25272b');
    blk.addColorStop(1, '#101114');
    ctx.fillStyle = blk;
    ctx.fill();
  } else {
    // Brushed stainless steel (e.g. GPR Deeptone Inox)
    const ss = ctx.createLinearGradient(0, -rad, 0, rad);
    ss.addColorStop(0, '#f2f5f9');
    ss.addColorStop(0.22, '#d1d7e0');
    ss.addColorStop(0.55, '#9299a4');
    ss.addColorStop(0.85, '#595f68');
    ss.addColorStop(1, '#737982'); // subtle rim reflection on underside
    ctx.fillStyle = ss;
    ctx.fill();
  }
  ctx.restore();

  ctx.strokeStyle = '#14171c';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // TIG weld seam ring on GPR Deeptone cone
  if (isDeeptone) {
    ctx.strokeStyle = 'rgba(55, 60, 68, 0.78)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(len * 0.55, -rad);
    ctx.lineTo(len * 0.55, rad);
    ctx.stroke();
  }

  // End-cap / outlet cone at rear-left (-len)
  ctx.beginPath();
  if (isDeeptone) {
    ctx.moveTo(-len, -rad * 0.98);
    ctx.lineTo(-len - 6, -rad * 0.78);
    ctx.lineTo(-len - 6, rad * 0.78);
    ctx.lineTo(-len, rad * 0.98);
    ctx.closePath();
    ctx.fillStyle = '#aeb5bf';
  } else {
    ctx.moveTo(-len, -rad * 0.96);
    ctx.lineTo(-len - (isHexAkra ? 9 : 8), -rad * (isHexAkra ? 0.56 : 0.65));
    ctx.lineTo(-len - (isHexAkra ? 9 : 8), rad * (isHexAkra ? 0.72 : 0.65));
    ctx.lineTo(-len, rad * 0.96);
    ctx.closePath();
    ctx.fillStyle = ex.material === 'stainless' && !isBlackFinish ? '#8d949e' : '#1b1d22';
  }
  ctx.fill();
  ctx.stroke();

  // Recessed outlet bore & dB-killer / MotoGP mesh ring
  ctx.beginPath();
  ctx.ellipse(-len - (isDeeptone ? 5.5 : 7), 0, 2.8, rad * 0.46, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#0a0b0e';
  ctx.fill();
  if (isShortMotoGP || isDeeptone) {
    ctx.strokeStyle = 'rgba(205, 212, 220, 0.6)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  // Riveted mounting strap & clamp band (GPR Deeptone uses rear strap; others use dual straps)
  ctx.fillStyle = '#242830';
  if (isDeeptone) {
    ctx.fillRect(-5, -rad, 5, rad * 2);
    ctx.fillStyle = '#d4dae2';
    ctx.fillRect(-3.2, -rad * 0.55, 1.5, 1.5);
    ctx.fillRect(-3.2, rad * 0.42, 1.5, 1.5);
  } else {
    ctx.fillRect(-len + 3, -rad, 4, rad * 2);
    ctx.fillRect(len - 7, -rad * 0.72, 4, rad * 1.44);
    ctx.fillStyle = '#cfd5de';
    ctx.fillRect(-len + 4.3, -rad * 0.6, 1.4, 1.4);
    ctx.fillRect(-len + 4.3, rad * 0.5, 1.4, 1.4);
  }

  // Subtle brand accent badge (geometric, no copyrighted logo bitmap)
  const badgeColor = partId.includes('akrapovic') ? '#d93829'
    : partId.includes('scproject') ? '#e04f26'
    : partId.includes('gpr') ? '#d6a438'
    : partId.includes('mivv') ? '#c93838'
    : partId.includes('arrow') ? '#d89b2b'
    : '#9aa2ad';
  ctx.fillStyle = badgeColor;
  ctx.fillRect(isDeeptone ? -len * 0.55 : -6, -2.0, 10, 4.0);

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

  const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 4, w * 0.5, h * 0.5, w * 0.65);
  bg.addColorStop(0, '#272d38');
  bg.addColorStop(1, '#141820');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const partId = String(part.id || part.partId || '');
  const material = part.material || 'stainless';
  const sys = part.systemType || 'slip_on';

  ctx.save();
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
