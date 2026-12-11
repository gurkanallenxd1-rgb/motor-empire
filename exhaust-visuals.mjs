import { modelOf } from './bikes.mjs?v=0.16.1';
import { damageLayouts, damageYearAliases } from './damage-layouts.mjs';
import { drawStockRemoval, exhaustFitments } from './exhaust-fitments.mjs?v=0.24-stage4.4.4';
import { drawGrandPrixTitanium, drawMountedGrandPrix, grandPrixPartId, grandPrixStockOutline } from './exhaust-gpr-gpan.mjs';
import { drawPilotProduct, drawPilotProductThumbnail } from './exhaust-pilot-products.mjs';

const grandPrixFit = { ...exhaustFitments['yamaha-mt25:2024'], stock: grandPrixStockOutline };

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
  return Boolean(key && exhaustFitments[key] && damageLayouts[key]?.exhaust);
}

const inox = ['#656971', '#e8eaec', '#a9afb5', '#777d86', '#454951', '#898c91'];
const titanium = ['#565e75', '#a5a5ad', '#938995', '#6c7893', '#454651', '#6e768d'];
const black = ['#24262a', '#5b6068', '#34383e', '#24262a', '#131418', '#41434a'];

function gradient(ctx, y1, y2, colors) {
  const fill = ctx.createLinearGradient(0, y1, 0, y2);
  [0, .16, .36, .58, .88, 1].forEach((offset, index) => fill.addColorStop(offset, colors[index]));
  return fill;
}

function surface(ctx, path, fill, outline = '#25272c', width = .9) {
  ctx.fillStyle = fill;
  ctx.fill(path);
  ctx.strokeStyle = outline;
  ctx.lineWidth = width;
  ctx.stroke(path);
}

function ellipse(x, y, rx, ry) {
  const path = new Path2D();
  path.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
  return path;
}

function ring(ctx, x, radius, depth, color, width) {
  const path = new Path2D();
  path.moveTo(x, -radius);
  path.bezierCurveTo(x + depth, -radius * .68, x + depth, radius * .68, x, radius);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(path);
}

function drawLink(ctx, start, angle, radius, [bendX, bendY, neckX, neckY, endX, endY], ex) {
  const [x, y] = start;
  const pipe = new Path2D();
  pipe.moveTo(x, y);
  pipe.bezierCurveTo(bendX, bendY, neckX, neckY, endX, endY);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#292729';
  ctx.lineWidth = radius * 2 + 1.5;
  ctx.stroke(pipe);
  const steel = ctx.createLinearGradient(x, y - 5, endX, endY + 5);
  const ti = ex.material === 'titanium';
  steel.addColorStop(0, ti ? '#9e91ab' : '#9d9b94');
  steel.addColorStop(.38, ti ? '#8a9dc5' : '#a59d8c');
  steel.addColorStop(.74, ti ? '#ba9e79' : '#8d8375');
  steel.addColorStop(1, '#56565c');
  ctx.lineWidth = radius * 2;
  ctx.strokeStyle = steel;
  ctx.stroke(pipe);
  ctx.translate(0, -radius * .52);
  ctx.strokeStyle = '#fff3dd4f';
  ctx.lineWidth = radius * .55;
  ctx.stroke(pipe);
  ctx.restore();

  ctx.save();
  ctx.translate(x + 7 * Math.cos(angle), y + 7 * Math.sin(angle));
  ctx.rotate(angle);
  ring(ctx, 0, radius + .2, 1.4, '#594f46', 2);
  ring(ctx, 1, radius, 1.4, '#c9b396', .7);
  ctx.restore();
}

function drawR25Header(ctx,fit) {
  ctx.save();
  ctx.clip(new Path2D(fit.pipeMask));
  ctx.lineCap = 'round';
  for (const [index,data] of fit.pipes.entries()) {
    const pipe = new Path2D(data);
    const width = [10,7.5,7.2][index];
    const heat = ctx.createLinearGradient(0,index===0?359:275,0,index===0?373:343);
    heat.addColorStop(0,'#423b38');
    heat.addColorStop(.24,index===2?'#63524b':'#726052');
    heat.addColorStop(.52,index===2?'#a28d76':'#b49e82');
    heat.addColorStop(.83,'#625248');
    heat.addColorStop(1,'#332e30');
    ctx.strokeStyle='#282529';
    ctx.lineWidth=width+1;
    ctx.stroke(pipe);
    ctx.strokeStyle=heat;
    ctx.lineWidth=width;
    ctx.stroke(pipe);
    ctx.save();
    ctx.translate(index===0?0:.65,-.8);
    ctx.lineWidth=width*.26;
    ctx.strokeStyle='#e0c9a880';
    ctx.stroke(pipe);
    ctx.restore();
  }
  ctx.restore();
}

function drawHeader(ctx, fit, material) {
  const mask = new Path2D(fit.pipeMask);
  const [, , , , x, y] = fit.link;
  const finish = ctx.createLinearGradient(x, y + 8, x + 150, y - 56);
  finish.addColorStop(0, '#8d8175');
  finish.addColorStop(.35, material === 'titanium' ? '#8285a3' : '#948575');
  finish.addColorStop(.72, material === 'titanium' ? '#9a7e85' : '#8e7765');
  finish.addColorStop(1, '#575157');
  ctx.save();
  ctx.clip(mask);
  // Restrict replacement strokes to the exposed OEM route, including where
  // the visible sections are split by the fairing.
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [index, data] of fit.pipes.entries()) {
    const pipe = new Path2D(data);
    const width = index === 0 ? 12 : 7;
    ctx.strokeStyle = '#262325';
    ctx.lineWidth = width + 1.5;
    ctx.stroke(pipe);
    ctx.strokeStyle = finish;
    ctx.lineWidth = width;
    ctx.stroke(pipe);
    ctx.save();
    ctx.translate(-1.3,-1.5);
    ctx.strokeStyle = '#e8d4b477';
    ctx.lineWidth = width * .67;
    ctx.stroke(pipe);
    ctx.translate(-.6,-.5);
    ctx.strokeStyle = '#f9e7ca80';
    ctx.lineWidth = width * .18;
    ctx.stroke(pipe);
    ctx.restore();
  }
  ctx.restore();
}

function drawSilencer(ctx, [cx, cy, halfLength, radius, degrees], ex, link, hanger) {
  const id = String(ex.partId || ex.id || '');
  const deeptone = id === 'gpr-h194-de-cbr250r';
  const compact = /ktm21a|k34b-t36cr|k056-lm3c|austin/.test(id);
  const tapered = /s-k9so7|71916xkr|gpan|akrapovic/.test(id);
  const dark = /fne4|h047-lxb|tbr/.test(id);
  const carbon = ex.material === 'carbon';
  const angle = degrees * Math.PI / 180;
  // Short cans share their inlet with the longer options on the same bike.
  const inlet = halfLength;
  const outlet = -halfLength * (compact ? .65 : .94);
  const r = radius * (compact ? .94 : 1);
  const cone = inlet - r * (deeptone ? 1.65 : 1.05);
  const shoulder = outlet + r * (deeptone ? 1.55 : .95);
  const neck = r * .41;
  const rear = r * (deeptone ? .65 : .72);
  const front = r * (tapered ? .78 : 1);
  const colors = ex.material === 'titanium' ? titanium : inox;

  if (link) {
    drawLink(ctx, [cx + inlet * Math.cos(angle), cy + inlet * Math.sin(angle)], angle, neck, link, ex);
  }

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  const steel = gradient(ctx, -r, r, colors);

  // Hanger and rubber-lined band follow the curvature of the sleeve.
  const band = cone - r * 1.15;
  const dx = hanger ? hanger[0] - cx : 0;
  const dy = hanger ? hanger[1] - cy : 0;
  const boltX = hanger ? dx * Math.cos(angle) + dy * Math.sin(angle) : band - 3;
  const boltY = hanger ? -dx * Math.sin(angle) + dy * Math.cos(angle) : -front - 8;
  surface(ctx, new Path2D(`M${band - 3} ${-front} L${boltX - 2.5} ${boltY}
    Q${boltX - 2.5} ${boltY - 3} ${boltX + 1.5} ${boltY - 2}
    L${band + 3} ${-front}Z`), '#505256');
  surface(ctx, ellipse(boltX, boltY, 1.6, 1.6), '#a2a4a8');
  surface(ctx, new Path2D(`M${cone} ${-front} Q${inlet-4} ${-front} ${inlet} ${-neck}
    Q${inlet+3} 0 ${inlet} ${neck} Q${inlet-4} ${front} ${cone} ${front}Z`),
  gradient(ctx, -front, front, colors));
  surface(ctx, new Path2D(`M${outlet} ${-rear} Q${outlet+5} ${-rear-1} ${shoulder} ${-r}
    L${shoulder} ${r} Q${outlet+5} ${rear+1} ${outlet} ${rear}Z`), carbon ? '#35383e' : steel);

  const sleeve = new Path2D(`M${shoulder} ${-r} L${cone} ${-front}
    Q${cone+5} 0 ${cone} ${front} L${shoulder} ${r} Q${shoulder+5} 0 ${shoulder} ${-r}Z`);
  const body = carbon ? getCarbonPattern(ctx) || '#26282d' : dark ? gradient(ctx, -r, r, black) : steel;
  surface(ctx, sleeve, body);
  ctx.save();
  ctx.clip(sleeve);
  if (carbon) {
    ctx.fillStyle = gradient(ctx, -r, r, ['#b6c5dd0b','#b6c5dd45','#b6c5dd21','#0001','#0008','#0005']);
    ctx.fillRect(outlet, -r, inlet - outlet, 2 * r);
  } else if (!dark && ex.material !== 'titanium') {
    // Brushing follows the length of the tube, with broken fine highlights.
    for (let line = 0; line < 15; line++) {
      ctx.fillStyle = line % 2 ? '#ffffff1d' : '#25283023';
      const inset = (line * 17) % 13;
      ctx.fillRect(shoulder + inset, -r + (line + 1) * 2 * r / 16, cone - shoulder - inset, .43);
    }
  }
  ring(ctx, band, r, 4, '#1f2227', 4.6);
  ring(ctx, band + 1, r, 4, '#a9acb577', .9);
  ctx.restore();

  const seam = deeptone ? '#8b6e55' : '#3d3e43';
  ring(ctx, cone, front, 4.5, seam, 1.5);
  ring(ctx, cone + 1, front * .96, 4.5, '#d6c0a47f', .65);
  ring(ctx, shoulder, r, 4.1, seam, 1.4);
  if (deeptone) ring(ctx, outlet + 5, rear * 1.13, 3.4, seam, 1.1);

  // Rolled lip, dark inner wall and recessed outlet are separate surfaces.
  surface(ctx, ellipse(outlet, 0, r * .35, rear), steel, '#3d3b39', .75);
  surface(ctx, ellipse(outlet - .6, 0, r * .246, rear * .74), '#18191c', '#777574', .7);
  ctx.fillStyle = '#090a0c';
  ctx.fill(ellipse(outlet - 1.05, .55, r * .168, rear * .57));

  if (deeptone) {
    const badgeX = shoulder + 10;
    ctx.fillStyle = '#38393b';
    ctx.fillRect(badgeX, -r * .44, 14, 6);
    ctx.fillStyle = '#e2e3e4';
    ctx.font = 'bold italic 5.8px sans-serif';
    ctx.fillText('GPR', badgeX + 1, -r * .44 + 4.7);
    ctx.fillStyle = '#557a64';
    ctx.fillRect(badgeX, -r * .44 + 6, 4.7, 1);
    ctx.fillStyle = '#e4e1dc';
    ctx.fillRect(badgeX + 4.7, -r * .44 + 6, 4.7, 1);
    ctx.fillStyle = '#a24a42';
    ctx.fillRect(badgeX + 9.4, -r * .44 + 6, 4.6, 1);

    if (link) {
      // One visible spring runs just below the inlet weld.
      ctx.strokeStyle = '#363536';
      ctx.lineWidth = 2.6;
      const spring = new Path2D(`M${inlet-5} ${neck+2} q6 3 13 0`);
      ctx.stroke(spring);
      ctx.setLineDash([.7, 1]);
      ctx.strokeStyle = '#c5b7a2';
      ctx.lineWidth = 1.5;
      ctx.stroke(spring);
      ctx.setLineDash([]);
    }
  }

  const damage = Number(ex.damage ?? 0);
  if (damage > 0) {
    ctx.clip(sleeve);
    ctx.strokeStyle = `rgba(223, 225, 229, ${Math.min(.85, .22 + damage / 110)})`;
    ctx.lineWidth = 1.15;
    const scratches = new Path2D(`M${outlet*.49} ${r*.27} l${halfLength*.62} ${r*.27}`);
    if (damage >= 20) {
      scratches.moveTo(outlet * .32, r * .06);
      scratches.lineTo(inlet * .44, r * .38);
    }
    ctx.stroke(scratches);
    if (damage >= 35) {
      ctx.fillStyle = '#18141284';
      ctx.fill(ellipse(0, r * .5, halfLength * .32, r * .23));
    }
  }
  ctx.restore();
}

export function drawBikeExhaustMod(context, source, bike, image) {
  const ex = bike?.mods?.exhaust;
  if (!ex || ex.systemType === 'original') return false;
  const key = resolveExhaustLayoutKey(bike);
  const isGrandPrix = key === 'yamaha-mt25:2024' && ex.partId === grandPrixPartId && ex.systemType === 'slip_on';
  const fit = isGrandPrix ? grandPrixFit : exhaustFitments[key];
  // Coordinates are only valid on the measured sprite, never on its fallback.
  if (!fit || source?.base !== damageLayouts[key]?.base || !image) return false;
  context.save();
  if (fit.foreground) {
    const visible = new Path2D();
    visible.rect(0, 0, 640, 480);
    visible.addPath(new Path2D(fit.foreground));
    context.clip(visible, 'evenodd');
  }
  drawStockRemoval(context, image, fit);
  if (ex.systemType === 'full_system') {
    if (key === 'yamaha-r25:2024') drawR25Header(context,fit);
    else drawHeader(context, fit, ex.material);
  }
  if (isGrandPrix) {
    drawMountedGrandPrix(context,Number(ex.damage ?? 0));
  } else if (!drawPilotProduct(context,key,ex,fit)) {
    drawSilencer(context, fit.mount, ex, fit.link, fit.hanger);
  }
  context.restore();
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
  if (drawPilotProductThumbnail(ctx,partId,Number(part.damage ?? 0))) {
    ctx.restore();
    return;
  }
  if (partId === grandPrixPartId && sys === 'slip_on') {
    ctx.translate(w * .46,h * .50);
    ctx.rotate(.30);
    const scale = Math.min(w / 133,h / 69);
    ctx.scale(scale,scale);
    drawGrandPrixTitanium(ctx,Number(part.damage ?? 0),true);
    ctx.restore();
    return;
  }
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
