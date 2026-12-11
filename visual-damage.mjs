import { modelOf } from './bikes.mjs?v=0.16.1';
import { activeIssues, PARTS } from './damage.mjs?v=0.16.1';
import { visibleListing } from './risk.mjs?v=0.20';
import { damageLayouts, damageYearAliases } from './damage-layouts.mjs?v=0.22-stage3-g7';

export const visualDamageTypes = {
  tankScratch: {label:'Depo çizikleri', fault:'grenaj', render:'paint'},
  tankDent: {label:'Depo eziği', fault:'depo', render:'dent'},
  mirror: {label:'Kırık ayna', fault:'ayna', render:'mirror'},
  signal: {label:'Kırık sinyal', fault:'sinyal', render:'signal'},
  lever: {label:'Kırık manet', fault:'manet', render:'lever'},
  footpeg: {label:'Hasarlı ayaklık', fault:'ayaklik', render:'footpeg'},
  fairingScratch: {label:'Çizilmiş grenaj', fault:'grenaj', render:'paint'},
  fairingCrack: {label:'Çatlamış grenaj', fault:'grenaj', render:'crack'},
  headlight: {label:'Çatlamış far camı', render:'glass'},
  exhaust: {label:'Çizilmiş egzoz', render:'metal'},
  wheel: {label:'Hasarlı jant', fault:'jant', render:'wheel'},
};

const severityByGrade = {light:1,moderate:2,heavy:3,totaled:3};

// Deterministic structural-to-visual mapping for heavy, totaled, and front/chassis faults.
const structuralVisuals = {
  pert: {tankScratch:3,tankDent:3,mirror:3,fairingScratch:3,fairingCrack:3,headlight:3,exhaust:3,wheel:3},
  agir: {tankScratch:3,tankDent:2,fairingScratch:3,fairingCrack:3,headlight:3,exhaust:2},
  saseDegisim: {tankDent:2,fairingScratch:3,fairingCrack:3,headlight:2,exhaust:3},
  saseIslem: {tankScratch:2,fairingScratch:3,fairingCrack:3,headlight:2},
  masa: {headlight:2,wheel:2},
  radyator: {fairingScratch:2},
};

export function damageLayout(bike) {
  const key = `${modelOf(bike)?.id}:${bike.year}`;
  return damageLayouts[damageYearAliases[key] ?? key];
}

export function visibleDamageBike(bike) {
  if (!bike.disclosure) return bike;
  const report = bike.garageInspection;
  return visibleListing(report?.result
    ? {...bike,inspections:[...(bike.inspections ?? []),report]}
    : bike);
}

export function damageLayers(bike) {
  const layout = damageLayout(bike);
  if (!layout) return [];
  const visible = visibleDamageBike(bike);
  const faults = activeIssues(visible);
  const structuralFloor = faults.some(code=>code==='agir' || code==='pert' || code==='saseDegisim')
    ? 3 : faults.some(code=>code==='saseIslem' || code==='masa' || code==='jant' || code==='radyator') ? 2 : 0;
  const fallbackMap = {};
  if (faults.includes('depo') && !layout.tankDent && layout.tankScratch) {
    fallbackMap.tankScratch = Math.max(fallbackMap.tankScratch ?? 0, 2);
  }
  return Object.entries(visualDamageTypes).flatMap(([type,{fault}])=>{
    if (!layout[type]) return [];
    let severity = 0;
    if (fault && faults.includes(fault)) {
      // Existing incident codes can describe a harder impact than the individual part.
      const incidents = (visible.damageRecords ?? []).filter(record=>record.codes.includes(fault) && !record.method);
      const isBodywork = fault==='grenaj' || fault==='depo';
      severity = Math.max(
        severityByGrade[PARTS[fault].grade],
        isBodywork ? structuralFloor : 0,
        ...incidents.flatMap(record=>record.codes.map(code=>severityByGrade[PARTS[code]?.grade] ?? 0)),
      );
    }
    for (const code of faults) {
      const mapped = structuralVisuals[code]?.[type] ?? 0;
      if (mapped > severity) severity = mapped;
    }
    if ((fallbackMap[type] ?? 0) > severity) severity = fallbackMap[type];
    if (!severity || (type==='fairingCrack' && severity===1)) return [];
    return [{type,severity}];
  });
}

export function visualDamageDescription(bike) {
  return damageLayers(bike).map(({type})=>visualDamageTypes[type].label).join(', ');
}

function stroke(ctx,shape,color,width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(new Path2D(shape));
}

function fill(ctx,shape,color) {
  ctx.fillStyle = color;
  ctx.fill(new Path2D(shape));
}

function grain(seed) {
  return () => {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
}

function wear(ctx,severity,material,random) {
  const scale = [.67,.82,1][severity-1];
  ctx.scale(scale,scale);
  const metal = material==='metal';
  const plastic = material==='plastic';
  const bend = -9+15*random();
  const taper = 5+6*random();
  const scar = `M-32 7L-24 0 -20 2 -12 ${bend} -6 ${bend+3} 2 -8 8 -4 19 -5 31 -${taper}
    L23 1 16 3 9 1 3 8 -4 5 -12 10 -18 5 -25 9Z`;
  const transfer = ctx.createLinearGradient(-28,8,29,-7);
  transfer.addColorStop(0,'#a2928000');
  transfer.addColorStop(.31,plastic ? '#b2afa898' : '#c2b8aeb5');
  transfer.addColorStop(.63,metal ? '#e5ddcbcc' : '#9c9385c5');
  transfer.addColorStop(1,'#c2b8ae18');
  fill(ctx,scar,transfer);

  // Interrupted pigment transfer and small chips collect along the direction of travel.
  for (let i=0;i<[22,42,72][severity-1];i++) {
    const x = -29+random()*57;
    const y = (random()-.5)*(18-.30*Math.abs(x))-x*.17;
    const w = 1+random()*(severity+1.3);
    const h = .6+random()*1.9;
    fill(ctx,`M${x} ${y}l${w} ${-h} ${w*.42} ${h*.65} ${-w*.66} ${h}Z`,
      i%3 ? '#eee3cfac' : '#342c27aa');
  }
  const gouge = `M-28 6Q-20 0 -14 1L-8 ${bend+1} -3 ${bend+3} 5 -5Q13 -1 25 -6`;
  stroke(ctx,gouge,'#f3ead8c4',severity===1 ? 3.1 : severity===2 ? 4.4 : 5.8);
  stroke(ctx,gouge,severity>=3 ? '#1a1314e8' : '#261d1ed6',severity===1 ? 2.1 : severity===2 ? 3.4 : 4.8);
  ctx.translate(0,1.35);
  stroke(ctx,gouge,metal ? '#fcf5daeb' : plastic ? '#e6dfd4e6' : '#f2dbbde8',severity*.57+.7);
  if (severity>1) {
    fill(ctx,'M-13 8l5 -3 3 1 5 -4 4 2 -3 3 -6 4 -4 -1 -3 2Z',
      plastic ? '#514d47e6' : '#797674e6');
    if (severity===3) fill(ctx,'M4 -6l7 -4 4 1 9 -5 -3 6 -7 4 -5 -1 -4 3Z','#d4cbb9df');
  }
}

function dent(ctx,severity,fold,dark) {
  const scale = [.65,.79,1][severity-1];
  ctx.scale(scale,scale);
  const cusp = 1+fold*17;
  // An off-centre crease redirects the panel highlight, with two lips at different angles.
  const basin = `M-33 -6Q-20 -17 -12 -11Q${cusp-5} -8 ${cusp} -10Q21 -13 34 -3
    Q27 -1 21 3Q16 9 ${cusp} 13Q-1 16 -12 10Q-24 9 -33 -6Z`;
  const shade = ctx.createLinearGradient(-7,-15,4,14);
  shade.addColorStop(0,'#23191900');
  shade.addColorStop(.29,dark ? '#100d10a0' : '#2c2328b6');
  shade.addColorStop(.55,dark ? '#171217c8' : '#30252bb0');
  shade.addColorStop(.84,'#43354031');
  shade.addColorStop(1,'#382c3100');
  fill(ctx,basin,shade);

  const reflected = ctx.createLinearGradient(-27,12,28,-8);
  reflected.addColorStop(0,'#ffeed100');
  reflected.addColorStop(.31,dark ? '#ebd5bba5' : '#f9edc781');
  reflected.addColorStop(.64,'#fff2d5ce');
  reflected.addColorStop(1,'#fbe7cd00');
  fill(ctx,`M-30 -2Q-17 5 -12 7Q${cusp-7} 10 ${cusp} 9Q19 8 26 1
    L34 -3Q27 5 22 8Q12 19 ${cusp} 14Q-16 16 -30 -2Z`,reflected);

  const reflectionEdge = `M-24 -10Q-17 -11 -11 -8Q${cusp-8} -1 ${cusp} -3Q20 -9 30 -5`;
  stroke(ctx,reflectionEdge,dark ? '#f8e0c79a' : '#fff4dc94',severity*.55+1.1);
  if (severity===3) {
    stroke(ctx,`M-18 6Q-10 10 ${cusp} 8L18 4 26 4`,'#282128ad',2.4);
    stroke(ctx,`M-14 11Q-4 15 ${cusp} 12L18 10`,'#fff7e8af',1.7);
  }
}

function fracture(ctx,severity,material,random,dark) {
  const glass = material!=='plastic';
  const span = [.65,.82,1][severity-1];
  const x = -6+12*random();
  const y = -4+7*random();
  if (material==='mirror') {
    if (severity===3) {
      // The bite reaches the rim of the housing but is clipped to the traced mirror.
      ctx.globalCompositeOperation = 'destination-out';
      fill(ctx,'M-58 -36H-9L-7 -15 -16 -10 -13 -4 -21 2 -22 12 -36 17 -58 18Z','#000');
      ctx.globalCompositeOperation = 'source-atop';
      stroke(ctx,'M-9 -16l-7 6 3 6 -8 6 -1 10','#b0ada3da',3);
      stroke(ctx,'M-8 -14l-2 7 -5 6 -4 9','#252a30d9',2);
    } else {
      fill(ctx,'M-12 -11L4 -14 14 -3 5 11 -11 8Z','#151a20e0');
      stroke(ctx,'M-10 -9L8 9M-9 7L10 -8','#eef4f8f5',severity===2 ? 3.4 : 2.8);
    }
  }
  if (material==='plastic' && severity===3) {
    const cavity = 'M10 -10l7 -3 6 3 5 -2 17 5 5 16 -18 6 -8 -5 -8 1 -3 -6 -6 -4 5 -4Z';
    fill(ctx,cavity,'#19191be8');
    stroke(ctx,'M42 8l-11 6 -8 -5 -8 1 -3 -6 -6 -4 5 -4 -1 -5','#d0c1b1e6',3);
    fill(ctx,'M-1 11l7 -3 3 4 -7 3Z','#242628e8');
    stroke(ctx,'M-1 11l7 -3 3 4','#e1d7c6b5',1.35);
  }
  ctx.scale(span,span);
  const arms = [[-29,-12],[-10,19],[22,-18],[33,8],[-23,10],[13,16],[-4,-20]];
  for (const [i,[endX,endY]] of arms.slice(0,[3,5,7][severity-1]).entries()) {
    const midX = (x+endX)*.5+random()*7-3;
    const midY = (y+endY)*.5+random()*8-4;
    const twig = severity>1 && i%2===0
      ? `M${midX} ${midY}l${5+random()*5} ${endY>0?-6:8}` : '';
    const split = `M${x} ${y}L${midX} ${midY}L${endX} ${endY}${twig}`;
    stroke(ctx,split,glass ? '#1a2029ec' : '#201a1cec',glass ? 3 : 3.6);
    ctx.translate(0,-1);
    const glint = material==='mirror' ? '#a8bcc6b8' : '#effaffee';
    stroke(ctx,split,glass ? glint : dark ? '#dfd1bddb' : '#f0e4d6cc',glass ? 1.55 : 1.65);
    ctx.translate(0,1);
    if (glass && severity>1 && i%2===0) {
      fill(ctx,`M${x} ${y}L${midX} ${midY} ${endX} ${endY}L${midX+3} ${midY-4}Z`,material==='mirror' ? '#a4bcc548' : '#b2d6e35a');
    }
  }
}

function brokenPart(ctx,severity,signal) {
  const cut = severity===3 ? 4 : severity===2 ? -4 : -12;
  const snapped = `M-39 -22H${cut}l-5 8 6 5 -7 5 8 6 -6 8 5 10H-39Z`;
  fill(ctx,snapped,signal ? '#161d25ee' : '#17181ce8');
  const edge = `M${cut} -20l-5 6 6 5 -7 5 8 6 -6 8 5 10`;
  stroke(ctx,edge,signal ? '#f7d09be8' : '#dfe4e7f0',severity===1 ? 4 : 5);
  if (signal) {
    if (severity===3) {
      fill(ctx,'M-45 -25H45V24H-45Z','#151e2bea');
      stroke(ctx,'M-34 -10l13 -8 13 4 11 -6 12 5 17 1','#dbad74ea',4.2);
      fill(ctx,'M7 -6l7 -6 9 3 -2 8 -10 5 -4 -4Z','#db9147db');
      stroke(ctx,'M-6 8l6 -5 8 5 6 -3 9 4','#efc38be6',3);
      return;
    }
    fill(ctx,`M${cut+4} -7l8 -7 11 2 7 8 -3 5 -11 6 -10 -2Z`,'#e6a054a7');
    stroke(ctx,`M${cut+6} -5l7 7 7 -2 6 7`,'#fff0cbea',2.6);
  } else {
    fill(ctx,`M${cut+4} -8l10 1 5 5 -5 6 -8 1 -6 -5Z`,'#bbc2c5c9');
    stroke(ctx,`M${cut+2} 0l8 3 12 -2`,'#303a40df',3.2);
  }
}

function wheelDamage(ctx,severity,dark) {
  const rim = severity>=3 ? '#f3eee4eb' : '#dcd8ced9';
  const bend = severity===3 ? 13 : severity===2 ? 10 : 7;
  fill(ctx,`M-17 -14Q-2 -${bend} 17 -12L14 -4Q-1 -1 -14 -5Z`,'#14181de6');
  stroke(ctx,`M-18 -12Q0 -${bend-2} 18 -10`,rim,severity===3 ? 4.4 : 3.4);
  stroke(ctx,'M-13 7Q2 14 16 6',dark ? '#f0e7d8d6' : '#231c1ed6',severity===3 ? 3.8 : 2.8);
}

export function drawVisualDamage(ctx,source,bike,layers=damageLayers(bike),{compact=false}={}) {
  const layout = damageLayout(bike);
  if (!layout || source.base!==layout.base || !layers.length) return;
  const [seed,side,fold] = layout.character;
  const color = Number.parseInt(bike.color?.slice(1),16);
  const dark = !color || ((color>>16)*.21+((color>>8)&255)*.72+(color&255)*.07)<100;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const {type,severity} of layers) {
    if (type==='exhaust' && bike?.mods?.exhaust && bike.mods.exhaust.systemType!=='original') continue;
    const region = layout[type];
    if (!region) continue;
    const [x,y,width,height,angle,boundary] = region;
    const random = grain(seed*101+x*13+y);
    ctx.save();
    ctx.clip(new Path2D(boundary));
    ctx.translate(x,y);
    ctx.rotate(angle*Math.PI/180);
    const render = visualDamageTypes[type].render;
    const boost = compact ? (severity >= 3 ? 1.7 : severity === 2 ? 1.55 : 1.4) : 1;
    ctx.scale(width/32*boost*(render==='mirror' || render==='paint' || render==='dent' ? side : 1),height/20*boost);
    // Normal effect pixels preserve the source alpha, including its anti-aliased edge.
    ctx.globalCompositeOperation = 'source-atop';
    if (render==='paint' || render==='metal') {
      wear(ctx,severity,type==='fairingScratch' ? 'plastic' : render,random);
    } else if (render==='dent') dent(ctx,severity,fold,dark);
    else if (render==='wheel') wheelDamage(ctx,severity,dark);
    else if (render==='signal' || render==='lever' || render==='footpeg') brokenPart(ctx,severity,render==='signal');
    else fracture(ctx,severity,render==='crack' ? 'plastic' : render,random,dark);
    ctx.restore();
  }
  ctx.restore();
}
