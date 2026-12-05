import { modelOf } from './bikes.mjs?v=0.16.1';
import { activeIssues, PARTS } from './damage.mjs?v=0.16.1';
import { damageLayouts } from './damage-layouts.mjs?v=0.22-stage2';

export const visualDamageTypes = {
  tankScratch: {label:'Depo çizikleri', fault:'grenaj', render:'paint'},
  tankDent: {label:'Depo eziği', fault:'depo', render:'dent'},
  mirror: {label:'Kırık ayna', fault:'ayna', render:'glass'},
  signal: {label:'Kırık sinyal', fault:'sinyal', render:'break'},
  lever: {label:'Kırık manet', fault:'manet', render:'break'},
  fairingScratch: {label:'Çizilmiş grenaj', fault:'grenaj', render:'paint'},
  fairingCrack: {label:'Çatlamış grenaj', fault:'grenaj', render:'crack'},
  headlight: {label:'Çatlamış far camı', render:'glass'},
  exhaust: {label:'Çizilmiş egzoz', render:'metal'},
};

const severityByGrade = {light:1,moderate:2,heavy:3,totaled:3};

export function damageLayout(bike) {
  return damageLayouts[`${modelOf(bike)?.id}:${bike.year}`];
}

export function damageLayers(bike) {
  const layout = damageLayout(bike);
  if (!layout) return [];
  const faults = activeIssues(bike);
  return Object.entries(visualDamageTypes).flatMap(([type,{fault}])=>{
    if (!layout[type] || !faults.includes(fault)) return [];
    // Existing incident codes can describe a harder impact than the individual part.
    const incidents = (bike.damageRecords ?? []).filter(record=>record.codes.includes(fault) && !record.method);
    const severity = Math.max(severityByGrade[PARTS[fault].grade],
      ...incidents.flatMap(record=>record.codes.map(code=>severityByGrade[PARTS[code]?.grade] ?? 0)));
    return type==='fairingCrack' && severity===1 ? [] : [{type,severity}];
  });
}

export function visualDamageDescription(bike) {
  return damageLayers(bike).map(({type})=>visualDamageTypes[type].label).join(', ');
}

function stroke(ctx,d,color,width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(new Path2D(d));
}

// A soft mask and directional glint preserve the original pigment and panel gradients.
function wear(ctx,severity,metal) {
  const haze = ctx.createRadialGradient(-6,1,1,-5,0,25);
  haze.addColorStop(0,metal ? '#e0d9ce78' : '#b2a3a376');
  haze.addColorStop(1,'#b2a3a300');
  ctx.fillStyle = haze;
  ctx.fillRect(-32,-20,64,40);
  const swipes = [
    'M-28 3l8 -3 7 1 10 -2 12 1 13 -2',
    'M-17 8l10 -4 7 1 14 -3 11 1',
    'M-24 -4l13 -2 12 1 8 -2 13 1',
    'M-19 12l12 -3 11 1 10 -2',
    'M-10 -10l8 1 10 -3 16 1',
    'M-23 15l5 -2 15 1 13 -3 10 1',
  ];
  for (const [index,line] of swipes.slice(0,severity*2).entries()) {
    ctx.globalCompositeOperation = 'multiply';
    stroke(ctx,line,metal ? '#5c514d9c' : '#494048bb',index===0 ? 2.3 : 1.5);
    ctx.translate(0,1);
    ctx.globalCompositeOperation = 'screen';
    stroke(ctx,line,metal ? '#bdb3a793' : '#c7bbad9c',index===0 ? 1.45 : .9);
    ctx.translate(0,-1);
  }
  ctx.globalCompositeOperation = 'source-over';
}

function dent(ctx,severity) {
  const scale = [.64,.83,1][severity-1];
  ctx.scale(scale,scale);
  const recess = ctx.createRadialGradient(-9,-6,2,-2,0,28);
  recess.addColorStop(0,'#392c35d9');
  recess.addColorStop(.54,'#4b394b84');
  recess.addColorStop(1,'#4b394b00');
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = recess;
  ctx.fillRect(-33,-24,66,48);
  const lip = ctx.createLinearGradient(0,-12,0,12);
  lip.addColorStop(0,'#dfcfbe00');
  lip.addColorStop(.7,'#dfcfbe1c');
  lip.addColorStop(1,'#efe0d3ae');
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = lip;
  ctx.fill(new Path2D('M-27 -5Q-8 18 24 2Q5 21 -17 12Z'));
}

function fracture(ctx,severity,glass) {
  const span = [.62,.81,1][severity-1];
  ctx.scale(span,span);
  if (glass) {
    ctx.fillStyle = '#9bb9c640';
    ctx.fill(new Path2D('M-29 -9L-3 -4 22 -13 10 3 23 14 -2 7 -19 15 -13 3Z'));
  }
  const branches = [
    'M-29 -8l9 3 7 -1 9 6 9 1 7 6 16 4 M-4 0l1 7 -7 11',
    'M5 1l3 -7 7 -4 5 -9 M-13 -6l2 -6 -4 -5 M12 7l5 -2 11 -1',
    'M8 -6l11 3 8 -4 M-3 7l9 3 3 7 M-20 -5l-4 7 5 9',
  ];
  for (const branch of branches.slice(0,severity)) {
    stroke(ctx,branch,glass ? '#101a22e6' : '#231c21e6',glass ? 1.7 : 2.4);
    ctx.translate(0,-.8);
    stroke(ctx,branch,glass ? '#e4f4fce6' : '#e5d3c49a',glass ? .85 : 1.05);
    ctx.translate(0,.8);
  }
}

function brokenEdge(ctx,severity) {
  const chip = new Path2D(severity===3 ? 'M-32 -20H-6L2 -3 -4 5 5 20H-32Z' :
    'M-32 -20H-15L-7 -4 -13 3 -5 20H-32Z');
  ctx.fillStyle = '#1a1a20e6';
  ctx.fill(chip);
  stroke(ctx,'M-15 -13l8 9 -6 7 8 11','#cad1d2b0',1.6);
  if (severity>1) stroke(ctx,'M-7 -4l12 2 8 9 13 2','#c3ccd6b8',1.4);
}

export function drawVisualDamage(ctx,source,bike,layers=damageLayers(bike)) {
  const layout = damageLayout(bike);
  if (!layout || source.base!==layout.base || !layers.length) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const {type,severity} of layers) {
    const region = layout[type];
    if (!region) continue;
    const [x,y,width,height,angle] = region;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle*Math.PI/180);
    ctx.scale(width/32,height/20);
    ctx.beginPath();
    ctx.ellipse(0,0,32,20,0,0,Math.PI*2);
    ctx.clip();
    const {render} = visualDamageTypes[type];
    if (render==='paint' || render==='metal') wear(ctx,severity,render==='metal');
    else if (render==='dent') dent(ctx,severity);
    else if (render==='break') brokenEdge(ctx,severity);
    else fracture(ctx,severity,render==='glass');
    ctx.restore();
  }
  ctx.restore();
}
