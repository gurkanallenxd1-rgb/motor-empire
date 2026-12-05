import { modelOf } from './bikes.mjs?v=0.16.1';
import { activeIssues } from './damage.mjs?v=0.16.1';

const base = 'generations/ktm-super-duke1390-2024.webp';
const labels = {
  grenaj: 'Depo çizikleri',
  depo: 'Depo eziği',
  ayna: 'Kırık ayna',
};

export function ktmDamageLayers(bike) {
  if (modelOf(bike)?.id !== 'ktm-super-duke1390' || bike.year !== 2024) return [];
  const faults = activeIssues(bike);
  return Object.keys(labels).filter(code => faults.includes(code));
}

export function ktmDamageDescription(bike) {
  return ktmDamageLayers(bike).map(code => labels[code]).join(', ');
}

export function drawKtmDamage(ctx, source, bike) {
  if (source.base !== base || ctx.canvas.width !== 640 || ctx.canvas.height !== 480) return;
  const layers = ktmDamageLayers(bike);
  if (!layers.length) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (layers.includes('depo')) {
    // The lower lip catches light while the recessed upper edge remains dark.
    ctx.save();
    ctx.translate(283,150);
    ctx.rotate(.38);
    ctx.scale(1,.56);
    const recess = ctx.createRadialGradient(-4,-7,2,0,0,24);
    recess.addColorStop(0,'#171414c9');
    recess.addColorStop(.62,'#241a197d');
    recess.addColorStop(.83,'#eee0c95c');
    recess.addColorStop(1,'#eee0c900');
    ctx.fillStyle = recess;
    ctx.fillRect(-24,-24,48,48);
    ctx.restore();
  }

  if (layers.includes('grenaj')) {
    const scratches = new Path2D('M260 164l13 -2 10 2 15 -3 M265 171l12 -3 9 1 8 -2 M277 176l13 -3');
    ctx.strokeStyle = '#251b18bc';
    ctx.lineWidth = 2.8;
    ctx.stroke(scratches);
    ctx.translate(0,1);
    ctx.strokeStyle = '#f4e3d9dc';
    ctx.lineWidth = 1.2;
    ctx.stroke(scratches);
    ctx.translate(0,-1);
  }

  if (layers.includes('ayna')) {
    const glass = new Path2D('M279 46l10 -8 17 -3 14 4 12 9 -7 8 -13 6 -15 -3 -11 -7z');
    const shading = ctx.createLinearGradient(286,37,321,61);
    shading.addColorStop(0,'#a5b4bd');
    shading.addColorStop(.55,'#56646d');
    shading.addColorStop(1,'#252e36');
    ctx.fillStyle = shading;
    ctx.fill(glass);
    ctx.fillStyle = '#191b1e';
    ctx.fill(new Path2D('M279 46l10 -8 8 -2 -2 8 6 3 -10 6z'));
    const cracks = new Path2D('M295 39l6 8 11 3 13 6 M301 47l-2 11 M312 50l5 -11 M312 50l-2 11 M312 50l17 -3');
    ctx.strokeStyle = '#202830';
    ctx.lineWidth = 2.4;
    ctx.stroke(cracks);
    ctx.strokeStyle = '#dce9f0';
    ctx.lineWidth = .9;
    ctx.stroke(cracks);
  }
  ctx.restore();
}
