// Product silhouettes are original vectors traced from manufacturer views.
// Positions are in the existing 640 × 480 motorcycle coordinates.
export const pilotExhaustProducts = {
  'gpr-h194-de-cbr250r': {
    code: 'H.194.DE', label: 'GPR Deeptone Inox', badge: 'GPR',
    url: 'https://www.gprexhaustsystems.com/exhaust-system-compatible-with-honda-cbr-250-r-2010-2014-deeptone-inox-homologated-legal-slip-on-exhaust-including-removable-db-killer-and-link-pipe',
    mounts: { 'honda-cbr250r:2011':[142,299,29], 'honda-cbr250r:2014':[126,304,38] },
    shell: 'M-34-10Q-26-11 23-10Q34-9 42-5L43 4Q33 9 23 10L-34 10Z',
    cap: 'M-47-6L-39-9-34-10Q-30 0-34 10L-47 6Z',
    lip: 'M-47-6C-42-6-42 6-47 6S-52-6-47-6Z',
    bore: 'M-48-4C-44-4-44 4-48 4S-51-4-48-4Z',
    inlet:42, band:'M9-10Q13 0 9 10L14 10Q18 0 14-10Z',
    seams:['M-36-9Q-32 0-36 9','M26-10Q30 0 26 10','M40-6Q44 0 40 6'],
    finish:'inox', end:'steel', badgeX:-22,
  },
  'akrapovic-s-y3r3-apc': {
    code: 'S-Y3R3-APC', label: 'Akrapovič Racing Line Carbon', badge: 'AKR',
    url: 'https://www.akrapovic.com/en/moto/product/22346/Yamaha/YZF-R25/2024?brandId=41&modelId=697&yearId=7397',
    mounts: { 'yamaha-r25:2024':[159,310,30] },
    shell:'M-29-13L24-11 33-7 35 6 26 11-30 12Q-27 0-29-13Z',
    cap:'M-46-6L-39-12-29-13Q-25-2-30 12L-40 11-47 5Z',
    lip:'M-46-7L-40-6-37 1-40 8-46 7-49 1Z',
    bore:'M-46-4L-42-4-40 1-42 5-46 4-47 0Z',
    inlet:34, band:'M14-11L19-11Q23-2 20 11L15 11Q19-2 14-11Z',
    seams:['M-29-12Q-25 0-30 11','M26-10Q30 0 26 10'],
    finish:'carbon', end:'weave', badgeX:-22,
  },
  'scproject-ktm21a-41t': {
    code: 'KTM21A-41T', label: 'SC-Project S1 Titanium', badge: 'SC',
    url: 'https://shop.sc-project.com/en/brands/ktm/1390-super-duke-r-2024-2025-2026/ktm21a-41t-s1-titanium-exhaust',
    mounts: { 'ktm-super-duke1390:2024':[178,338,38] },
    shell:'M-21-11Q-4-9 15-8L24-5 24 5 15 8Q-3 9-21 11Z',
    cap:'M-31-9Q-28-12-21-11Q-17 0-21 11L-31 9Q-36 0-31-9Z',
    lip:'M-31-9C-24-9-24 9-31 9S-38-9-31-9Z',
    bore:'M-32-6C-27-6-27 6-32 6S-37-6-32-6Z',
    inlet:24, band:null,
    seams:['M-20-10Q-16 0-20 10','M15-8Q19 0 15 8','M22-6Q26 0 22 6'],
    finish:'titanium', end:'weave', badgeX:-15,
  },
  'akrapovic-s-k9so7-aszt': {
    code: 'S-K9SO7-ASZT', label: 'Akrapovič Slip-On Line Titanium', badge: 'AKR',
    url: 'https://www.akrapovic.com/en/moto/product/20881/Kawasaki/Z900/2024?brandId=31&modelId=850&yearId=7452',
    mounts: { 'kawasaki-z900:2020':[169,307,42] },
    shell:'M-29-13L18-10Q28-9 32-5L32 5Q26 10 16 11L-27 13Z',
    cap:'M-43-8L-36-13-29-13Q-24-4-27 13L-38 11-45 5Z',
    lip:'M-43-8Q-37-8-36 0Q-35 7-42 8Q-48 4-47-2Z',
    bore:'M-43-5Q-39-5-39 0Q-38 5-43 5Q-47 2-45-2Z',
    inlet:32, band:null,
    seams:['M-29-12Q-25-2-27 12','M26-8Q30 0 26 8'],
    finish:'titanium', end:'weave', badgeX:-18,
  },
};

const paths = new Map();
function path(data) {
  if (!paths.has(data)) paths.set(data,new Path2D(data));
  return paths.get(data);
}
function fill(ctx,data,color) {
  ctx.fillStyle=color;
  ctx.fill(path(data));
}
function stroke(ctx,data,color,width) {
  ctx.lineWidth=width;
  ctx.strokeStyle=color;
  ctx.stroke(path(data));
}
function finish(ctx,colors) {
  const gradient=ctx.createLinearGradient(0,-13,0,13);
  [.0,.14,.30,.50,.67,.86,1].forEach((stop,i)=>gradient.addColorStop(stop,colors[i]));
  return gradient;
}

const tones = {
  inox:['#454a50','#d4d8da','#959ca5','#737a82','#bbc0c3','#686970','#34383e'],
  titanium:['#42454d','#b4b6b8','#9da1a5','#646971','#c1bdaf','#77746d','#45474a'],
  carbon:['#24272d','#52565c','#22242a','#14161a','#393b40','#272a30','#15161a'],
};
const weaveByDocument = new WeakMap();
function weave(ctx) {
  const document=ctx.canvas.ownerDocument;
  if (!weaveByDocument.has(document)) {
    const tile=document.createElement('canvas');
    tile.width=6;
    tile.height=6;
    const pen=tile.getContext('2d');
    pen.fillStyle='#080a0c45';
    pen.fillRect(0,0,3,2);
    pen.fillRect(3,3,3,2);
    pen.fillStyle='#c3c7cb24';
    pen.fillRect(1,2,3,1);
    pen.fillRect(3,5,3,1);
    weaveByDocument.set(document,tile);
  }
  return ctx.createPattern(weaveByDocument.get(document),'repeat');
}
function coat(ctx,shape,colors,textured) {
  fill(ctx,shape,finish(ctx,colors));
  ctx.save();
  ctx.clip(path(shape));
  if (textured) fill(ctx,shape,weave(ctx));
  else for (const y of [-9,-7,-3,2,5,8]) stroke(ctx,`M-34 ${y}L34 ${y*.76}`,'#e7e7e020',.5);
  ctx.restore();
  stroke(ctx,shape,'#22252aba',.7);
}

function paintSilencer(ctx,product,damage) {
  const {shell,cap,lip,bore,band,seams,badge,badgeX}=product;
  coat(ctx,shell,tones[product.finish],product.finish==='carbon');
  coat(ctx,cap,tones[product.end==='steel'?'inox':'carbon'],product.end==='weave');
  fill(ctx,lip,finish(ctx,['#888a8d','#5a5b61','#44464b','#1a1c20','#575a5c','#303235','#232627']));
  fill(ctx,bore,'#090b0e');
  stroke(ctx,bore,'#a4a6a969',.7);
  if (band) fill(ctx,band,finish(ctx,['#28292d','#5d6266','#34383b','#16181a','#313438','#292b30','#17181b']));
  for(const seam of seams) {
    stroke(ctx,seam,'#353239',1.35);
    ctx.save();
    ctx.translate(.7,-.25);
    stroke(ctx,seam,'#c2ae8d9c',.7);
    ctx.restore();
  }
  if(badge==='AKR') {
    ctx.fillStyle='#292628';
    ctx.fillRect(badgeX-1,-4,15,7);
    ctx.fillStyle='#c42e28';
    ctx.fillRect(badgeX-1,-4,3,7);
  }
  ctx.font='italic bold 6px sans-serif';
  ctx.fillStyle=badge==='SC'?'#2c3036':badge==='AKR'?'#e9d46a':'#262a31';
  ctx.fillText(badge,badgeX+1,2);
  if (damage>0) {
    ctx.save();
    ctx.clip(path(shell));
    const wear=`rgba(225,223,218,${Math.min(.86,.20+damage/150)})`;
    stroke(ctx,'M-18 4L-4 5 11 7',wear,1.1);
    if (damage>=20) stroke(ctx,'M-21 1Q-8 2 6 3',wear,.9);
    if (damage>=35) fill(ctx,'M-8 5Q1 2 9 7Q0 10-8 5Z','#22242771');
    ctx.restore();
  }
}

function paintMounted(ctx,product,mount,fit,damage) {
  const [x,y,angle]=mount;
  const radians=angle*Math.PI/180;
  const inletX=x+product.inlet*Math.cos(radians);
  const inletY=y+product.inlet*Math.sin(radians);
  const [x1,y1,x2,y2,endX,endY]=fit.link;
  const tube=`M${inletX-2} ${inletY}C${x1} ${y1} ${x2} ${y2} ${endX} ${endY}`;
  ctx.lineCap='round';
  stroke(ctx,tube,'#262427',10.4);
  stroke(ctx,tube,'#81766c',8.2);
  ctx.save();
  ctx.translate(0,-1.2);
  stroke(ctx,tube,'#b9ada0',4.4);
  ctx.translate(0,-.9);
  stroke(ctx,tube,'#d7d0c2a6',1.5);
  ctx.restore();
  if (fit.hanger) {
    const [boltX,boltY]=fit.hanger;
    const strap=`M${boltX} ${boltY}L${x+8} ${y-6}`;
    stroke(ctx,strap,'#24262a',4.2);
    stroke(ctx,strap,'#6c6c70',1.7);
  }
  ctx.translate(x,y);
  ctx.rotate(radians);
  paintSilencer(ctx,product,damage);
}

const stamps=new Map();
export function drawPilotProduct(ctx,key,exhaust,fit) {
  const product=pilotExhaustProducts[exhaust.partId];
  const mount=product?.mounts[key];
  if(!mount) return false;
  const damage=Number(exhaust.damage ?? 0);
  let entry=stamps.get(key);
  if(!entry || entry.product!==product || entry.damage!==damage) {
    const canvas=ctx.canvas.ownerDocument.createElement('canvas');
    canvas.width=230;
    canvas.height=142;
    const left=Math.max(0,mount[0]-72),top=mount[1]-72;
    const pen=canvas.getContext('2d',{willReadFrequently:true});
    pen.translate(-left,-top);
    paintMounted(pen,product,mount,fit,damage);
    entry={product,damage,canvas,left,top};
    stamps.set(key,entry);
  }
  ctx.drawImage(entry.canvas,entry.left,entry.top);
  return true;
}

export function drawPilotProductThumbnail(ctx,partId,damage) {
  const product=pilotExhaustProducts[partId];
  if(!product) return false;
  ctx.save();
  ctx.translate(ctx.canvas.width*.46,ctx.canvas.height*.53);
  ctx.rotate(.32);
  ctx.scale(ctx.canvas.width/150,ctx.canvas.width/150);
  stroke(ctx,`M${product.inlet-4} 0Q${product.inlet+8} 1 ${product.inlet+17} -6`,'#94877b',8);
  paintSilencer(ctx,product,damage);
  ctx.restore();
  return true;
}
