// GPR E5.Y.211.1.GPAN.TO. Original vector artwork in MT-25 sprite coordinates.
export const grandPrixPartId = 'gpr-e5-y-211-1-gpan-to';

// This slip-on replaces the OEM silencer and its visible black extension up
// to the polished collector. Trace the extra lip on the 2024 sprite only.
export const grandPrixStockOutline = 'M141 307Q147 299 161 299Q179 302 199 317L217 329 238 347Q246 353 257 356L279 355 280 367 264 372Q249 372 231 369L215 368 197 363 173 351 152 340Q140 334 138 325Q137 316 141 307Z';

const sleeve = 'M-27-13.1 Q-24-12.9 29-9.2 Q34-8.9 36-6.9 Q39-1 35 6.2 Q34 8.1 29 9 L-27 12.7 Q-22 .5-27-13.1Z';
const cap = 'M-42-10.2 -37-14.3 Q-31-14.3-26-12.6 Q-22-1-26 12.5 L-35 13.1 -42 8.7Z';
const mouth = 'M-40.9-7.2 -37.8-9.2 -34.8-5 -34.1 4.3 -37.5 8 -41.2 5.2Z';
const strap = 'M10-10.9 Q15-3 11 10.9 L16 10.5 Q20-1 15-10.5Z';

function shade(ctx, start, end, stops) {
  const paint = ctx.createLinearGradient(0,start,0,end);
  for (const [position,color] of stops) paint.addColorStop(position,color);
  return paint;
}

const paths = new Map();
function shape(outline) {
  if (!paths.has(outline)) paths.set(outline,new Path2D(outline));
  return paths.get(outline);
}

function fill(ctx, outline, paint) {
  ctx.fillStyle = paint;
  ctx.fill(shape(outline));
}

function stroke(ctx, outline, paint, width) {
  ctx.strokeStyle = paint;
  ctx.lineWidth = width;
  ctx.stroke(shape(outline));
}

function rivet(ctx, x, y, radius=1.05) {
  ctx.beginPath();
  ctx.arc(x,y,radius,0,2*Math.PI);
  ctx.fillStyle = '#2b2d31';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x-.2,y-.3,radius*.64,Math.PI,Math.PI*1.9);
  ctx.strokeStyle = '#e0deda';
  ctx.lineWidth = .6;
  ctx.stroke();
}

function drawLink(ctx, thumbnail) {
  // The MT-25's visible collector starts near local (97,-9). The curved
  // slip joint follows the existing connection under the right footrest.
  const path = thumbnail ? 'M34 0C45 0 50-2 57-7' : 'M34 0C44 0 49 2.9 57 3S81-3 97-9';
  ctx.lineCap = 'round';
  stroke(ctx,path,'#282624',10);
  stroke(ctx,path,'#81756a',8.1);
  ctx.save();
  ctx.translate(0,-1.2);
  stroke(ctx,path,'#bdb1a1',5.1);
  ctx.translate(0,-.9);
  stroke(ctx,path,'#e3ddd1aa',1.3);
  ctx.restore();

  // Discolored TIG collar and spring eyes at the canister joint.
  stroke(ctx,'M45-4.1 Q47 0 45 4.4','#746365',1.45);
  stroke(ctx,'M46-4.2 Q48 0 46 4.2','#c6af91',.65);
  stroke(ctx,'M33 5.7 Q39 8 45 5.4','#d2c2ac',1.15);
  stroke(ctx,'M36 6.8 Q39 7.8 42 6.6','#282826',2);
  for (const x of [36,37.5,39,40.5,42]) {
    stroke(ctx,`M${x} 6.1 l.55 1.65`,'#c7bfb1',.52);
  }
}

export function drawGrandPrixTitanium(ctx, damage=0, thumbnail=false) {
  ctx.save();
  drawLink(ctx,thumbnail);

  // Rubber-lined band meets the OEM footrest mounting point.
  fill(ctx,'M8-8 21-17 25-19 27-15 16-8Z',
    shade(ctx,-20,-8,[[0,'#45474a'],[.45,'#1b1c1d'],[1,'#3b3a3b']]));
  rivet(ctx,24.5,-16.4,1.5);

  fill(ctx,sleeve,shade(ctx,-13,13,[
    [0,'#3d4045'],[.085,'#bec1c4'],[.19,'#747981'],[.30,'#424852'],
    [.46,'#666d77'],[.55,'#a5a7a9'],[.65,'#dcdbd6'],[.77,'#a3a1a0'],
    [.92,'#5d6169'],[1,'#383d43'],
  ]));
  ctx.save();
  ctx.clip(shape(sleeve));
  for (let i=0;i<18;i++) {
    const y = -12.1+i*1.38;
    const x = -27+(i*17)%17.3;
    stroke(ctx,`M${x} ${y} L34 ${y*.74}`,i%3 ? '#d6d3cb23' : '#282b3529',.37);
  }
  if (damage > 0) {
    const damageColor = `rgba(235,228,217,${Math.min(.82,.2+damage/155)})`;
    stroke(ctx,'M-17 5 q8 .2 19 2',damageColor,1);
    if (damage>=20) stroke(ctx,'M-15 2 l27 3',damageColor,.8);
    if (damage>=35) fill(ctx,'M-2 5Q5 4 12 7Q5 10-2 5Z','#30323975');
  }
  ctx.restore();

  // CNC end cap, recessed bore and visible dB-killer lip.
  fill(ctx,cap,shade(ctx,-14,13,[[0,'#4a4f57'],[.19,'#313741'],[.55,'#22262d'],[.84,'#181b20'],[1,'#0f1216']]));
  fill(ctx,'M-42-10.2 -37-14.3 -34.8-11 -40.4-7.7 -41.6 7.8 -42 8.7Z','#46505a');
  fill(ctx,mouth,'#899099');
  fill(ctx,'M-39.8-6.9 -37.8-8.1 -35.4-4.7 -34.9 3.8 -37.5 6.9 -40.4 4.6Z','#111417');
  fill(ctx,'M-38.2-7.4 -36.8-5.6 -36.3 3.7 -37.5 5.3 -38.5 3.6Z',
    shade(ctx,-7,5,[[0,'#8e9497'],[.42,'#52585d'],[.61,'#24282c'],[1,'#7d8286']]));
  fill(ctx,strap,shade(ctx,-11,11,[[0,'#49494b'],[.18,'#16191d'],[.65,'#171819'],[.89,'#51535a'],[1,'#282b31']]));
  stroke(ctx,'M12-9.9 Q17-3 13 10.25','#a1a19c82',.48);
  fill(ctx,'M-24-2.8 -4-3 -3.1 4.3 -23.7 4.6Z','#171d23');
  ctx.fillStyle = '#d1d4d6';
  ctx.font = 'italic bold 7px sans-serif';
  ctx.fillText('GPR',-22.7,3);
  for (const [x,y] of [[-24,-10],[-24,9.7],[31,-7.2],[31,7.2]]) rivet(ctx,x,y);
  ctx.restore();
}

// The same small artwork is reused on repaint, body damage and screen changes.
// Its cache is independent of the motorcycle color and bounded to one render.
let mountedStamp;
let mountedDamage;

export function drawMountedGrandPrix(ctx, damage) {
  if (!mountedStamp || mountedDamage !== damage) {
    const stamp = ctx.canvas.ownerDocument.createElement('canvas');
    stamp.width = 160;
    stamp.height = 90;
    const paint = stamp.getContext('2d',{willReadFrequently:true});
    paint.translate(54,40);
    paint.rotate(24 * Math.PI / 180);
    drawGrandPrixTitanium(paint,damage);
    mountedStamp = stamp;
    mountedDamage = damage;
  }
  ctx.drawImage(mountedStamp,130,290);
}
