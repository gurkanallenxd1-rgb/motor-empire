import { fitGarage } from './garage-layout.mjs?v=0.26-561';

let original;
let equipment;
const customArt = new Map();

function loadArt(file) {
  return new Promise(resolve=>{
    const image = new Image();
    image.decoding = 'async';
    image.onload = ()=>resolve(image);
    image.onerror = ()=>resolve(null);
    image.src = new URL(`./assets/${file}?v=0.16.1`,import.meta.url);
  });
}

const platformArt = new Map();
function loadCached(cache, file) {
  const pending = cache.get(file) ?? loadArt(file).then(image => {
    if (!image && cache.get(file) === pending) cache.delete(file);
    return image;
  });
  cache.delete(file);
  cache.set(file, pending);
  const limit = cache === customArt ? 2 : 4;
  if (cache.size > limit) cache.delete(cache.keys().next().value);
  return pending;
}

export const workshopArt = plan=>plan.original
  ? (original ??= loadArt('workshop.webp'))
  : plan.artwork && !plan.legacy
  ? Promise.all([
      loadCached(customArt, plan.artwork),
      !plan.proceduralOnly && plan.platformAssets?.service ? loadCached(platformArt, plan.platformAssets.service) : null,
      !plan.proceduralOnly && plan.platformAssets?.gallery ? loadCached(platformArt, plan.platformAssets.gallery) : null,
    ]).then(([bg, servicePad, galleryPad])=>({bg, servicePad, galleryPad}))
  : (equipment ??= Promise.all([loadArt('garage-equipment.webp'),loadArt('garage-surfaces.webp'),loadArt('garage-architecture.webp')])
    .then(([props,surfaces,architecture])=>({props,surfaces,architecture})));

function polygon(ctx,points,fill,stroke,width=1) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  if (fill) { ctx.fillStyle=fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle=stroke; ctx.lineWidth=width; ctx.stroke(); }
}

function face(ctx,plan,points,fill,stroke,width) {
  polygon(ctx,points.map(point=>plan.project(...point)),fill,stroke,width);
}

function line(ctx,[x,y],[tx,ty],color,width=1) {
  ctx.beginPath();
  ctx.moveTo(x,y);
  ctx.lineTo(tx,ty);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

const surfaceTiles = new Map();

function textureTile(atlas,material) {
  if (surfaceTiles.has(material)) return surfaceTiles.get(material);
  const quadrant = ['concrete','hybrid','stone','center'].indexOf(material);
  const w = atlas.width/2;
  const tile = document.createElement('canvas');
  tile.width = tile.height = w;
  tile.getContext('2d').drawImage(atlas,(quadrant%2)*w,Math.floor(quadrant/2)*w,w,w,0,0,w,w);
  surfaceTiles.set(material,tile);
  return tile;
}

function floor(ctx,plan,texture) {
  const {uSize:u,vSize:v,material,project:p} = plan;
  const stone = material==='stone' || material==='center';
  const light = ctx.createLinearGradient(...p(0,0),...p(u,v));
  light.addColorStop(0,stone?'#787570':'#514e49');
  light.addColorStop(.67,stone?'#575b57':'#797774');
  light.addColorStop(1,stone?'#969189':'#535454');
  face(ctx,plan,[[0,v],[u,v],[u,v,-13],[0,v,-13]],'#292927','#4d4a43');
  face(ctx,plan,[[u,0],[u,v],[u,v,-13],[u,0,-13]],'#373a39','#5c5a54');
  ctx.save();
  face(ctx,plan,[[0,0],[u,0],[u,v],[0,v]],light);
  ctx.clip();
  const boundary = plan.boundary;
  face(ctx,plan,[[0,0],[u,0],[u,boundary],[0,boundary]],'#44575a');
  if (texture) {
    const [px,py] = p(0,0);
    ctx.save();
    ctx.transform(.866,.5,-.866,.5,px,py);
    ctx.globalAlpha = stone ? .44 : .60;
    ctx.fillStyle = ctx.createPattern(textureTile(texture,'center'),'repeat');
    ctx.fillRect(0,0,u,boundary);
    ctx.fillStyle = ctx.createPattern(textureTile(texture,stone?'stone':'concrete'),'repeat');
    ctx.fillRect(0,boundary,u,v-boundary);
    ctx.restore();
  }
  const grid = stone ? 74 : 110;
  for (let x=0;x<u;x+=grid) for (let y=boundary;y<v;y+=grid) {
    const shade = (Math.imul(x+113,y+197)>>>4)%12;
    face(ctx,plan,[[x,y],[x+grid,y],[x+grid,y+grid],[x,y+grid]],
      shade>5 ? `rgba(246,225,204,${shade/260})` : `rgba(16,24,28,${shade/90})`,
      stone?'#343b3b88':'#25262a63',stone?1.2:1);
  }
  for (let i=1;i<u*v/330;i++) {
    const x = (Math.imul(i,16807)>>>0)%u;
    const y = (Math.imul(i+13,100003)>>>0)%v;
    const [sx,sy] = p(x,y);
    ctx.fillStyle = i%3 ? '#dadeca18' : '#0003';
    ctx.fillRect(sx,sy,i%4+1,.7);
  }
  const [px,py] = p(0,0);
  ctx.save();
  ctx.transform(.866,.5,-.866,.5,px,py);
  // The walls cast contact shadows. Reflected fixture light follows the floor plane.
  for (const [edge,depth,length] of [['v',65,u],['u',63,v]]) {
    const darkness = edge==='v' ? ctx.createLinearGradient(0,0,0,depth) : ctx.createLinearGradient(0,0,depth,0);
    darkness.addColorStop(0,'#100f13a0');
    darkness.addColorStop(1,'#11131800');
    ctx.fillStyle = darkness;
    if (edge==='v') ctx.fillRect(0,0,length,depth);
    else ctx.fillRect(0,0,depth,length);
  }
  for (let x=120;x<u-40;x+=218) {
    const shine = ctx.createRadialGradient(x,36,4,x,36,118);
    shine.addColorStop(0,stone?'#d7efef27':'#ffd3a033');
    shine.addColorStop(1,'#ffd3a000');
    ctx.fillStyle = shine;
    ctx.fillRect(x-118,0,236,154);
  }
  ctx.restore();
  const cross = boundary-31;
  face(ctx,plan,[[41,cross],[u-47,cross],[u-47,cross+63],[41,cross+63]],'#232a2bb3');
  line(ctx,p(46,cross+7),p(u-52,cross+7),'#ceab6c99',1.9);
  line(ctx,p(46,cross+55),p(u-52,cross+55),'#ceab6c99',1.9);

  ctx.restore();
}

function wall(ctx,plan,length,axis,glass) {
  const point = (span,z)=>axis==='u'?plan.project(span,0,z):plan.project(0,span,z);
  const h = plan.wallHeight;
  const [x,y] = point(0,0);
  const grad = ctx.createLinearGradient(x,y-h,x,y);
  grad.addColorStop(0,glass?'#39494e':'#646563');
  grad.addColorStop(1,glass?'#191e22':'#2b2c2d');
  polygon(ctx,[point(0,0),point(length,0),point(length,h),point(0,h)],grad,'#151719');
  polygon(ctx,[point(0,h),point(length,h),point(length,h+7),point(0,h+7)],'#83817a');
  polygon(ctx,[point(0,4),point(length,4),point(length,18),point(0,18)],glass?'#80674e':'#8e6950');
  const span = glass ? 170 : 215;
  for (let a=20;a+57<length;a+=span) {
    const b = Math.min(a+span-14,length-10);
    const glassPanel = glass || (axis==='u' && Math.floor(a/span)%2===1);
    const low = glass ? 24 : 53;
    const high = glass ? 121 : 108;
    if (glassPanel) {
      polygon(ctx,[point(a,low),point(b,low),point(b,high),point(a,high)],'#3b5055','#151c20',4);
      polygon(ctx,[point(a+6,low+8),point(b-9,low+8),point(b-9,high-13)],'#9bbec030');
      line(ctx,point((a+b)/2,low),point((a+b)/2,high),'#151e22',3);
      continue;
    }
    for (let z=37;z<95;z+=13) line(ctx,point(a,z),point(b,z),'#1f222482',1);
    line(ctx,point(a,116),point(b,116),'#292c2c',7);
    line(ctx,point(a+7,115),point(b-6,115),'#ffe4b4',3);
    const [cx,cy] = point((a+b)/2,98);
    const glow = ctx.createRadialGradient(cx,cy,4,cx,cy,89);
    glow.addColorStop(0,'#ffd38b38');
    glow.addColorStop(1,'#ffcb8a00');
    ctx.fillStyle = glow;
    ctx.fillRect(cx-89,cy-89,178,178);
  }
}

const rooms = {
  inspection:{name:'EKSPERTİZ',color:'#36575b',props:[[0,.42,.55,134],[4,.78,.50,77]]},
  stock:{name:'DEPO',color:'#615048',objects:[[4,.42,.60,134]],props:[[4,.76,.55,78]]},
  reception:{name:'RESEPSİYON',color:'#836a52',props:[[2,.29,.57,137],[3,.75,.57,124]]},
  office:{name:'YÖNETİM',color:'#725c47',objects:[[3,.49,.65,145]],props:[[5,.80,.50,72]]},
  loading:{name:'NAKLİYE',color:'#5b5c50',objects:[[2,.47,.26,175]],props:[[4,.79,.60,75]]},
};

function partition(ctx,plan,u,v,x,y,glass,height) {
  const p = plan.project;
  const at = (t,z)=>p(u+(x-u)*t,v+(y-v)*t,z);
  const length = Math.hypot(x-u,y-v);
  const [dx,dy] = v===y ? [0,8] : [8,0];
  const finish = ctx.createLinearGradient(...at(.5,height),...at(.5,0));
  finish.addColorStop(0,glass?'#c6e9e79d':'#beb5a5');
  finish.addColorStop(.47,glass?'#769b9d57':'#858982');
  finish.addColorStop(1,glass?'#3f5964bb':'#384448');
  face(ctx,plan,[[u,v],[x,y],[x+dx+17,y+dy+12],[u+dx+17,v+dy+12]],'#0f16176b');
  polygon(ctx,[at(0,0),at(1,0),at(1,height),at(0,height)],finish,'#273539',2);
  polygon(ctx,[at(0,height),at(1,height),p(x+dx,y+dy,height),p(u+dx,v+dy,height)],'#bfb5a2');
  if (glass) for (let t=0;t<1;t+=80/length) {
    line(ctx,at(t,0),at(t,height),'#27373d',4);
    line(ctx,at(t+.013,7),at(t+.013,height-3),'#bbd6d688',1.4);
  }
  line(ctx,at(0,7),at(1,7),'#263336',4);
}

function floorLabel(ctx,plan,label,u,v) {
  const [x,y] = plan.project(u,v);
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(Math.PI/6);
  ctx.fillStyle = '#f3d8a9';
  ctx.shadowColor = '#0f191a';
  ctx.shadowBlur = 4;
  ctx.font = '800 16px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(label,0,0);
  ctx.restore();
}

function stageRooms(ctx,plan,atlas) {
  for (const [i,room] of plan.rooms.entries()) {
    const {x,y,width:w,depth:d,type} = room;
    const decor = rooms[type];
    face(ctx,plan,[[x,y],[x+w,y],[x+w,y+d],[x,y+d]],decor.color,'#bfac826e',2);
    const place = (source,[cell,u,v,size])=>{
      if (source) drawProp(ctx,source,cell,...plan.project(x+w*u,y+d*v),size);
    };
    for (const item of decor.objects ?? []) place(atlas?.architecture,item);
    for (const item of decor.props ?? []) place(atlas?.props,item);
    if (i) partition(ctx,plan,x,y,x,y+d,type!=='stock',60);
    if (type==='loading') {
      for (let u=x+12;u<x+w-29;u+=24)
        face(ctx,plan,[[u,y+d],[u+13,y+d],[u+27,y+d-20],[u+14,y+d-20]],'#e2ac64bf');
    } else {
      partition(ctx,plan,x,y+d,x+w*.38,y+d,type!=='stock',49);
      partition(ctx,plan,x+w*.67,y+d,x+w,y+d,type!=='stock',49);
      if (['office','inspection'].includes(type)) place(atlas?.architecture,[1,.53,.99,Math.min(87,w*.30)]);
    }
    floorLabel(ctx,plan,decor.name,x+w/2,y+d+21);
  }
  if (plan.material!=='concrete') for (const [a,b] of [[.05,.32],[.43,.65],[.76,.95]]) {
    partition(ctx,plan,plan.uSize*a,plan.boundary,plan.uSize*b,plan.boundary,true,66);
  }
}

function drawProp(ctx,atlas,cell,x,y,width,rise=1) {
  const tileWidth = atlas.width/3;
  const tileHeight = atlas.height/2;
  const height = width*tileHeight/tileWidth*rise;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(width*.44,width*.14);
  const contact = ctx.createRadialGradient(0,0,.11,0,0,1);
  contact.addColorStop(0,'#06060785');
  contact.addColorStop(1,'#04040700');
  ctx.fillStyle = contact;
  ctx.fillRect(-1,-1,2,2);
  ctx.restore();
  ctx.drawImage(atlas,(cell%3)*tileWidth,Math.floor(cell/3)*tileHeight,tileWidth,tileHeight,
    x-width/2,y-height*.93,width,height);
}

const PAD_THEMES = {
  brick:{
    liftTop:'#383c40',liftTopHi:'#4b5056',liftSide:'#a8481b',liftRail:'#de6a2b',liftTread:'#24272a',
    ramp:'#3a3f44',rampEdge:'#757a80',frame:'#23272b',piston:'#aeb8c2',bayLine:'rgba(225,180,82,0.34)',
    padFill:'#272b2f',padTop:'#33383d',padSide:'#1a1d20',padEdge:'rgba(218,178,92,0.68)',padTrim:'rgba(255,255,255,0.14)',label:'#ebd094',
  },
  concrete:{
    liftTop:'#373c41',liftTopHi:'#495057',liftSide:'#b05420',liftRail:'#e07b32',liftTread:'#22262a',
    ramp:'#3c4146',rampEdge:'#7c8288',frame:'#25292d',piston:'#b6c0ca',bayLine:'rgba(215,190,130,0.30)',
    padFill:'#2b3035',padTop:'#393f45',padSide:'#1c1f22',padEdge:'rgba(182,192,202,0.66)',padTrim:'rgba(255,255,255,0.16)',label:'#e5dcc8',
  },
  epoxy:{
    liftTop:'#313c48',liftTopHi:'#425060',liftSide:'#2d6286',liftRail:'#589ec9',liftTread:'#202832',
    ramp:'#384450',rampEdge:'#7990a6',frame:'#1f2730',piston:'#c2d0dc',bayLine:'rgba(120,185,225,0.32)',
    padFill:'#222c36',padTop:'#2d3946',padSide:'#161d24',padEdge:'rgba(118,176,210,0.70)',padTrim:'rgba(185,225,245,0.16)',label:'#c6e2f2',
  },
  corporate:{
    liftTop:'#32363d',liftTopHi:'#444952',liftSide:'#963622',liftRail:'#cc5234',liftTread:'#1e2126',
    ramp:'#383c44',rampEdge:'#767c86',frame:'#1f2228',piston:'#bcc4ce',bayLine:'rgba(215,180,120,0.28)',
    padFill:'#1f2227',padTop:'#2c3037',padSide:'#15171b',padEdge:'rgba(212,188,140,0.72)',padTrim:'rgba(235,214,172,0.20)',label:'#e6d8be',
  },
  stone:{
    liftTop:'#363a40',liftTopHi:'#4a4f56',liftSide:'#8e6a3c',liftRail:'#c49a5b',liftTread:'#222529',
    ramp:'#3b4046',rampEdge:'#7f858d',frame:'#23262b',piston:'#c0c7d0',bayLine:'rgba(212,184,132,0.30)',
    padFill:'#d8d0c4',padTop:'#ebe5dc',padSide:'#6e523a',padEdge:'rgba(182,146,98,0.75)',padTrim:'rgba(255,250,242,0.40)',label:'#ead6b3',
  },
  center:{
    liftTop:'#2f3842',liftTopHi:'#414e5c',liftSide:'#245a85',liftRail:'#3d86bf',liftTread:'#1d232a',
    ramp:'#3c444d',rampEdge:'#8ea0b2',frame:'#1c2228',piston:'#c6d2de',bayLine:'rgba(96,170,224,0.30)',
    padFill:'#21252b',padTop:'#313740',padSide:'#14171b',padEdge:'rgba(176,192,208,0.72)',padTrim:'rgba(220,234,248,0.24)',label:'#cfe2f4',
  },
};

function isoPt(cx,cy,du,dv,angle=-0.26) {
  const ux = Math.cos(angle), uy = Math.sin(angle);
  const vx = Math.cos(-angle)*0.88, vy = Math.sin(-angle)*0.88;
  return [cx+du*ux+dv*vx, cy+du*uy+dv*vy];
}

function isoQuad(cx,cy,u0,u1,v0,v1,angle=-0.26,z=0) {
  return [
    isoPt(cx,cy-z,u0,v0,angle),
    isoPt(cx,cy-z,u1,v0,angle),
    isoPt(cx,cy-z,u1,v1,angle),
    isoPt(cx,cy-z,u0,v1,angle),
  ];
}

function paintCustomBay(ctx,plan,bay,zone) {
  const theme = PAD_THEMES[plan.padTheme] ?? PAD_THEMES.brick;
  const w = bay.padW ?? 144;
  const h = bay.padH ?? 56;
  const angle = bay.padAngle ?? -0.26;
  const hw = w/2, hh = h/2;
  const cx = bay.x;
  const cy = bay.y + 3;

  if (zone==='service') {
    // Painted floor bay outline
    polygon(ctx,isoQuad(cx,cy+6,-hw*1.26,hw*1.16,-hh*1.32,hh*1.32,angle),null,theme.bayLine,1.4);
    // Soft ambient drop shadow under raised lift
    polygon(ctx,isoQuad(cx+2,cy+9,-hw*1.12,hw*1.08,-hh*1.08,hh*1.18,angle),'rgba(5,7,9,0.58)');

    // Sloped diamond-plate steel entry ramp at rear-left (-hw)
    const rTop = [isoPt(cx,cy-6,-hw,-hh*0.78,angle), isoPt(cx,cy-6,-hw,hh*0.78,angle)];
    const rBot = [isoPt(cx,cy+6,-hw-w*0.20,hh*0.80,angle), isoPt(cx,cy+6,-hw-w*0.20,-hh*0.80,angle)];
    polygon(ctx,[rBot[1],rTop[0],rTop[1],rBot[0]],theme.ramp,theme.rampEdge,1.1);
    for (let t=0.25;t<=0.75;t+=0.25) {
      const a = isoPt(cx,cy-6+t*12,-hw-w*0.20*t,-hh*0.66,angle);
      const b = isoPt(cx,cy-6+t*12,-hw-w*0.20*t,hh*0.66,angle);
      line(ctx,a,b,'rgba(255,255,255,0.16)',1);
    }

    // Bolted steel floor base rails & scissor linkage
    for (const side of [-hh*0.58, hh*0.58]) {
      line(ctx,isoPt(cx,cy+7,-hw*0.72,side,angle),isoPt(cx,cy+7,hw*0.74,side,angle),theme.frame,3.4);
      line(ctx,isoPt(cx,cy+7,-hw*0.64,side,angle),isoPt(cx,cy-1,hw*0.42,side,angle),'#4a5058',2.2);
      line(ctx,isoPt(cx,cy+7,hw*0.56,side,angle),isoPt(cx,cy-1,-hw*0.44,side,angle),'#393e45',2.2);
    }
    // Central hydraulic piston cylinder
    line(ctx,isoPt(cx,cy+6,-hw*0.28,0,angle),isoPt(cx,cy-1,hw*0.24,0,angle),'#2d3339',3.5);
    line(ctx,isoPt(cx,cy+3,-hw*0.02,0,angle),isoPt(cx,cy-1,hw*0.26,0,angle),theme.piston,2.0);

    // 3D raised lift deck (z = 6px)
    const topPts = isoQuad(cx,cy,-hw,hw,-hh,hh,angle,6);
    const botPts = isoQuad(cx,cy,-hw,hw,-hh,hh,angle,0.5);
    polygon(ctx,[topPts[3],topPts[2],botPts[2],botPts[3]],theme.liftSide,'#14171a',1);
    polygon(ctx,[topPts[2],topPts[1],botPts[1],botPts[2]],theme.liftRail,'#14171a',1);

    // Metallic deck surface with directional sheen
    const deckGrad = ctx.createLinearGradient(...topPts[0],...topPts[2]);
    deckGrad.addColorStop(0,theme.liftTop);
    deckGrad.addColorStop(0.5,theme.liftTopHi);
    deckGrad.addColorStop(1,theme.liftTop);
    polygon(ctx,topPts,deckGrad,theme.liftRail,1.6);

    // Inner diamond-plate anti-slip tread strip
    polygon(ctx,isoQuad(cx,cy,-hw*0.88,hw*0.84,-hh*0.62,hh*0.62,angle,6),theme.liftTread,'rgba(255,255,255,0.10)',0.9);
    for (let u=-hw*0.72;u<=hw*0.72;u+=w*0.12) {
      line(ctx,isoPt(cx,cy-6,u,-hh*0.48,angle),isoPt(cx,cy-6,u+w*0.04,hh*0.48,angle),'rgba(255,255,255,0.08)',0.9);
    }
    // Tie-down bolts / rivets along front & back rail
    for (const u of [-hw*0.75, 0, hw*0.72]) {
      const [rx,ry] = isoPt(cx,cy-4,u,hh*0.88,angle);
      ctx.fillStyle = '#d6dce2';
      ctx.fillRect(rx-1.2,ry-1.2,2.4,2.4);
    }

    // 3D Upright front wheel chock stopper at +hw
    const cFront = isoQuad(cx,cy,hw*0.72,hw*0.92,-hh*0.42,hh*0.42,angle,6);
    const cTop = isoQuad(cx,cy,hw*0.72,hw*0.92,-hh*0.42,hh*0.42,angle,16);
    polygon(ctx,[cFront[3],cFront[2],cTop[2],cTop[3]],theme.liftSide,'#14171a',1);
    polygon(ctx,[cFront[2],cFront[1],cTop[1],cTop[2]],theme.liftRail,'#14171a',1);
    polygon(ctx,cTop,theme.liftRail,'#f0d8be',0.9);
  } else {
    // Gallery / Showroom platform: 3D beveled metallic or granite plinth
    const elev = plan.padTheme==='corporate' ? 4.5 : 3;
    polygon(ctx,isoQuad(cx+1.5,cy+5.5,-hw*1.05,hw*1.05,-hh*1.08,hh*1.08,angle),'rgba(5,7,9,0.46)');
    const topPts = isoQuad(cx,cy,-hw,hw,-hh,hh,angle,elev);
    const botPts = isoQuad(cx,cy,-hw,hw,-hh,hh,angle,0);
    polygon(ctx,[topPts[3],topPts[2],botPts[2],botPts[3]],theme.padSide,'#111417',1);
    polygon(ctx,[topPts[2],topPts[1],botPts[1],botPts[2]],theme.padFill,'#111417',1);

    const padGrad = ctx.createLinearGradient(...topPts[0],...topPts[2]);
    padGrad.addColorStop(0,theme.padFill);
    padGrad.addColorStop(0.48,theme.padTop);
    padGrad.addColorStop(1,theme.padFill);
    polygon(ctx,topPts,padGrad,theme.padEdge,1.4);
    polygon(ctx,isoQuad(cx,cy,-hw*0.86,hw*0.86,-hh*0.72,hh*0.72,angle,elev),null,theme.padTrim,1);
    // Corner anchor plates
    for (const [cu,cv] of [[-hw*0.88,-hh*0.74],[hw*0.88,-hh*0.74],[hw*0.88,hh*0.74],[-hw*0.88,hh*0.74]]) {
      const [ax,ay] = isoPt(cx,cy-elev,cu,cv,angle);
      ctx.fillStyle = theme.padEdge;
      ctx.fillRect(ax-1.3,ay-1.3,2.6,2.6);
    }
  }
  ctx.fillStyle = theme.label;
  ctx.textAlign = 'center';
  ctx.font = '700 11px system-ui';
  ctx.fillText(String(bay.index+1).padStart(2,'0'),cx,cy+(zone==='service'?24:20));
}

const PLATFORM_SPECS = {
  'platforms/lift-4.webp':{ax:0.50,ay:0.39,widthMul:1.48,shadowMul:1.18,shadowY:20},
  'platforms/pad-4.webp':{ax:0.50,ay:0.47,widthMul:1.22,shadowMul:1.06,shadowY:6},
  'platforms/lift-5.webp':{ax:0.50,ay:0.39,widthMul:1.48,shadowMul:1.18,shadowY:20},
  'platforms/pad-5.webp':{ax:0.50,ay:0.47,widthMul:1.22,shadowMul:1.06,shadowY:6},
  'platforms/lift-6.webp':{ax:0.49,ay:0.41,widthMul:1.48,shadowMul:1.18,shadowY:20},
  'platforms/pad-6.webp':{ax:0.50,ay:0.47,widthMul:1.22,shadowMul:1.06,shadowY:6},
  'platforms/lift-10.webp':{ax:0.50,ay:0.40,widthMul:1.48,shadowMul:1.18,shadowY:18},
  'platforms/pad-10.webp':{ax:0.50,ay:0.46,widthMul:1.22,shadowMul:1.06,shadowY:7},
  'platforms/lift-20.webp':{ax:0.50,ay:0.39,widthMul:1.48,shadowMul:1.18,shadowY:20},
  'platforms/pad-20.webp':{ax:0.50,ay:0.50,widthMul:1.24,shadowMul:1.06,shadowY:7},
  'platforms/lift-40.webp':{ax:0.50,ay:0.40,widthMul:1.48,shadowMul:1.18,shadowY:18},
  'platforms/pad-40.webp':{ax:0.50,ay:0.50,widthMul:1.24,shadowMul:1.06,shadowY:6},
};

function paintPlatformShadow(ctx,bay,zone,spec,theme) {
  const w = (bay.padW ?? 144) * (spec?.shadowMul ?? 1.12);
  const h = (bay.padH ?? 56) * (zone==='service' ? 1.16 : 1.06);
  const angle = bay.padAngle ?? -0.26;
  const cy = bay.y + (bay.groundY ?? spec?.shadowY ?? (zone==='service' ? 20 : 8));
  ctx.save();
  polygon(ctx,isoQuad(bay.x+2,cy,-w*0.52,w*0.52,-h*0.52,h*0.52,angle),
    zone==='service' ? 'rgba(4,6,8,0.52)' : 'rgba(4,6,8,0.40)');

  ctx.restore();
}

function paintPlatformAsset(ctx,plan,bay,zone,padImg,assetFile) {
  const theme = PAD_THEMES[plan.padTheme] ?? PAD_THEMES.brick;
  const spec = PLATFORM_SPECS[assetFile];
  if (!padImg || !spec) {
    paintCustomBay(ctx,plan,bay,zone);
    return;
  }
  paintPlatformShadow(ctx,bay,zone,spec,theme);
  const drawW = (bay.padW ?? 144) * spec.widthMul;
  const iw = padImg.naturalWidth || padImg.width || 640;
  const ih = padImg.naturalHeight || padImg.height || 400;
  const drawH = drawW * (ih / iw);
  const deckY = bay.deckY ?? (zone==='service' ? -20 : -6);
  const dx = bay.x - spec.ax * drawW;
  const dy = bay.y + deckY - spec.ay * drawH;
  ctx.drawImage(padImg,dx,dy,drawW,drawH);

  ctx.fillStyle = theme.label;
  ctx.textAlign = 'center';
  ctx.font = '700 11px system-ui';
  const labelY = bay.y + (bay.groundY ?? (zone==='service' ? 24 : 12)) + (zone==='service' ? 10 : 12);
  ctx.fillText(String(bay.index+1).padStart(2,'0'),bay.x,labelY);
}

export function paintBay(ctx,plan,bay,zone=bay.zone,atlas=null) {
  if (plan.original) return;
  if (plan.artwork && !plan.legacy) {
    const bayZone = bay.zone;
    if (!plan.proceduralOnly && atlas && !atlas.tagName) {
      const assetFile = bayZone==='service' ? plan.platformAssets?.service : plan.platformAssets?.gallery;
      const padImg = bayZone==='service' ? atlas.servicePad : atlas.galleryPad;
      paintPlatformAsset(ctx,plan,bay,bayZone,padImg,assetFile);
      return;
    }
    paintCustomBay(ctx,plan,bay,bayZone);
    return;
  }
  const {u,v,x,y} = bay;
  const color = zone==='service' ? '#f3b476ba' : '#b9cfca8a';
  const corners = [[u-71,v-41],[u+71,v-41],[u+71,v+41],[u-71,v+41]];
  face(ctx,plan,corners,zone==='service'?'#2d3539':'#333c3b',color,1.8);
  if (zone==='service') {
    for (const a of [-60,60]) line(ctx,plan.project(u+a,v-40),plan.project(u+a,v+40),'#c48a57a6',4);
  } else {
    line(ctx,plan.project(u-59,v+31),plan.project(u+59,v+31),'#d9e0caa8',1.25);
  }
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.font = '700 13px system-ui';
  ctx.fillText(String(bay.index+1).padStart(2,'0'),x,y+27);
}

export function paintWorkshop(ctx,plan,atlas) {
  const backdrop = ctx.createRadialGradient(plan.width*.49,plan.height*.47,10,plan.width*.5,plan.height*.51,plan.width*.65);
  backdrop.addColorStop(0,'#353936');
  backdrop.addColorStop(1,'#141819');
  ctx.fillStyle = backdrop;
  ctx.fillRect(0,0,plan.width,plan.height);
  const bg = atlas && !atlas.tagName ? atlas.bg : atlas;
  if ((plan.original || (plan.artwork && !plan.legacy)) && bg) {
    ctx.drawImage(bg,0,0,plan.width,plan.height);
    if (!plan.original) {
      for (const bay of plan.bays) paintBay(ctx,plan,bay,bay.zone,atlas);
    }
    return;
  }
  if (plan.original || (plan.artwork && !plan.legacy)) return;
  ctx.save();
  ctx.shadowColor = '#000a';
  ctx.shadowBlur = 23;
  ctx.shadowOffsetY = 17;
  face(ctx,plan,[[0,0],[plan.uSize,0],[plan.uSize,plan.vSize],[0,plan.vSize]],'#292f31');
  ctx.restore();
  floor(ctx,plan,atlas?.surfaces);
  wall(ctx,plan,plan.vSize,'v',plan.material==='center');
  wall(ctx,plan,plan.uSize,'u',['stone','center'].includes(plan.material));
  stageRooms(ctx,plan,atlas);
  for (const bay of plan.bays) paintBay(ctx,plan,bay);
  const props = atlas?.props;
  if (props) {
    drawProp(ctx,props,1,...plan.project(plan.uSize-53,plan.rear+48),126);
    drawProp(ctx,props,0,...plan.project(31,plan.rear+78),120);
    if (plan.material==='stone'||plan.material==='center') {
      drawProp(ctx,props,5,...plan.project(plan.uSize-52,plan.vSize-82),101);
      drawProp(ctx,props,5,...plan.project(38,plan.vSize-71),101);
    }
  }
  floorLabel(ctx,plan,'SERVİS',plan.uSize-81,plan.rear+124);
  floorLabel(ctx,plan,plan.material==='concrete'?'TESLİM':'SHOWROOM',plan.uSize-95,plan.vSize-49);
}

export function paintStation(ctx,plan,bay,zone,architecture) {
  if (!architecture || plan.original || (plan.artwork && !plan.legacy)) return;
  if (zone==='service') drawProp(ctx,architecture,0,bay.x,bay.y+23,195,.67);
  else if ((plan.material==='stone'||plan.material==='center') && bay.index%3===0)
    drawProp(ctx,architecture,5,bay.x,bay.y+12,178);
}

const pendingPreviews = new WeakMap();

export async function drawGaragePreview(canvas,plan) {
  const pending = workshopArt(plan);
  const request = Symbol();
  pendingPreviews.set(canvas,request);
  const ctx = canvas.getContext('2d',{alpha:false});
  const draw = art=>{
    ctx.setTransform(1,0,0,1,0,0);
    ctx.fillStyle = '#171a1c';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    const scale = fitGarage(plan,canvas.width,canvas.height);
    ctx.setTransform(scale,0,0,scale,(canvas.width-plan.width*scale)/2,(canvas.height-plan.height*scale)/2);
    paintWorkshop(ctx,plan,art);
    for (const bay of plan.bays) paintStation(ctx,plan,bay,bay.zone,art?.architecture);
  };
  draw(null);
  const art = await pending;
  if (pendingPreviews.get(canvas)===request && art) draw(art);
}

export function paintWorkshopForeground(ctx, plan) {
  if (!plan || plan.original || plan.legacy || plan.bays.length !== 40) return;
  const x0 = 975, y0 = 1520;
  const x1 = 1855, y1 = 1045;
  const h = 258;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineTo(x1, y1 - h);
  ctx.lineTo(x0, y0 - h);
  ctx.closePath();
  const grad = ctx.createLinearGradient(x0, y0 - h, x0, y0);
  grad.addColorStop(0, 'rgba(175, 215, 232, 0.06)');
  grad.addColorStop(0.55, 'rgba(165, 208, 226, 0.09)');
  grad.addColorStop(1, 'rgba(150, 195, 215, 0.05)');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();
}
