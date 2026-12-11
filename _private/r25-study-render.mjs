import { drawStockRemoval, exhaustFitments } from '../exhaust-fitments.mjs?v=0.24-stage4.4.4';

const layout = exhaustFitments['yamaha-r25:2024'];
const studyFit = {
  ...layout,
  stock: 'M108 290Q121 278 136 283Q156 289 175 302L197 320Q211 331 214 340Q222 345 235 350L252 359L250 363Q228 361 210 356L187 348Q144 331 123 320Q110 314 105 306Z',
};

// Restrict replacement to the kit and leave the rearset, fasteners and fairing
// in the original image plane. The front pipes are only visible through the slot.
const foreground = 'M184 259Q195 252 210 261Q218 270 220 283L215 289L218 294L230 285L234 287L233 292L212 302L211 308L227 315L235 316L235 322L228 324L209 315L204 310L194 308L191 315L185 314L188 307L189 300L202 296L206 291Q194 288 189 279Z';
const headerRoutes = [
  ['M374 325C377 304 395 294 382 279', 7.1, -.15],
  ['M382 341C384 320 393 308 397 292Q399 286 394 279', 7.4, .15],
];
const shell = 'M-31-10.5Q-25-12 32-10L35-5L35 6L29 11L-31 10.5Z';
const cap = 'M-43-7L-37-10.7L-30-11Q-25-1-31 10.5L-38 9L-44 5Q-46-1-43-7Z';
const mouth = 'M-42-6L-38-6.7L-35-3.8L-34 2.8L-38 6.5L-42 5.1L-44 .1Z';
const bore = 'M-41.5-4.5L-38-4.8L-36.4-2L-36.1 2L-38.6 4.7L-41.8 3.4L-43-.1Z';

function paint(ctx,d,value) {
  ctx.fillStyle=value;
  ctx.fill(new Path2D(d));
}
function line(ctx,d,value,width) {
  ctx.strokeStyle=value;
  ctx.lineWidth=width;
  ctx.stroke(new Path2D(d));
}
function gradient(ctx,from,to,stops) {
  const result=ctx.createLinearGradient(0,from,0,to);
  for (const [offset,color] of stops) result.addColorStop(offset,color);
  return result;
}
function drawTexture(ctx) {
  ctx.save();
  ctx.clip(new Path2D(shell));
  for (let y=-11;y<12;y+=1.45) {
    for (let x=-31;x<34;x+=2.8) {
      const stagger=Math.round((y+11)/1.45)%2;
      ctx.fillStyle=stagger?'#b8c4d524':'#00000043';
      ctx.fillRect(x+stagger*1.3,y,1.9,.68);
    }
  }
  ctx.restore();
}
function artwork(ctx,oval=false) {
  const outlet=oval ? 'M-42-6C-34-7-32 7-40 7S-48-5-42-6Z' : mouth;
  paint(ctx,'M30-9L36-6Q40-5 43-4.5L43 4.5Q40 5 36 6L30 9Z',
    gradient(ctx,-9,9,[[0,'#3d3b37'],[.18,'#9d988d'],[.38,'#635c51'],[.58,'#b1a596'],[.79,'#615951'],[1,'#302d2b']]));
  line(ctx,'M35-6Q38 0 35 6','#d4bf9b85',.8);
  paint(ctx,cap,gradient(ctx,-11,11,[[0,'#4f5055'],[.24,'#1b1d21'],[.45,'#313335'],[.76,'#18191d'],[1,'#0e1115']]));
  paint(ctx,outlet,gradient(ctx,-7,7,[[0,'#b8b7af'],[.27,'#5f5d57'],[.68,'#282a2c'],[1,'#787975']]));
  paint(ctx,bore,'#101113');
  line(ctx,'M-41-4Q-37-2-37 2','#858079',.65);
  for (const x of [-28,28]) {
    const band=`M${x} -11Q${x+4} 0 ${x} 10.5L${x+2.5} 10.5Q${x+7} 0 ${x+2.5} -11Z`;
    paint(ctx,band,gradient(ctx,-11,11,[[0,'#484948'],[.19,'#a1a19a'],[.47,'#353535'],[.72,'#898782'],[1,'#292b2b']]));
    for (const y of [-7,6]) {
      ctx.fillStyle='#233033';ctx.fillRect(x+1.7,y,.95,1.35);
      ctx.fillStyle='#c2c4bc';ctx.fillRect(x+1.7,y,.6,.55);
    }
  }
  paint(ctx,'M-22-7L-8-7L-7-1L-22-1Z','#16181b');
  paint(ctx,'M-22-7L-17-7L-18-4L-22-4Z','#b23326');
  ctx.font='italic 3.6px system-ui';
  ctx.fillStyle='#d7c888';
  ctx.fillText('AKR',-17,-2.8);
}
function vectorShell(ctx) {
  paint(ctx,shell,gradient(ctx,-11,11,[
    [0,'#242830'],[.12,'#73777a'],[.23,'#333940'],[.39,'#242930'],
    [.60,'#16191d'],[.80,'#303137'],[.94,'#43464b'],[1,'#212226'],
  ]));
  drawTexture(ctx);
}

// Build a perspective ribbon from the visible portion of an elliptical tube.
// The projected normal controls both the broad light and the narrower reflection.
function volumeShell(ctx) {
  ctx.save();
  ctx.clip(new Path2D(shell));
  for (let i=0;i<33;i++) {
    const u=(i+.5)/33*2-1;
    const phi=Math.asin(u);
    const diffuse=Math.max(0,Math.cos(phi+.55));
    const reflection=Math.exp(-Math.pow((phi+.68)/.15,2));
    const level=Math.round(15+27*diffuse+60*reflection+11*Math.abs(u));
    paint(ctx,`M-35 ${-11+i*22/33} L38 ${-10+i*22/33} v.85 L-35 ${-10.15+i*22/33}Z`,
      `rgb(${level} ${level+2} ${level+4})`);
  }
  drawTexture(ctx);
  ctx.restore();
}

// Transfer luminance frequency from the factory silencer surface. The sampled
// strip supplies highlights and fine grain only, with the new product geometry
// remaining wholly drawn.
function sourceShell(ctx,photo) {
  vectorShell(ctx);
  const texture=ctx.canvas.ownerDocument.createElement('canvas');
  texture.width=68;texture.height=24;
  const pen=texture.getContext('2d',{willReadFrequently:true});
  pen.translate(34,12);
  pen.rotate(-Math.PI/6);
  pen.drawImage(photo,-159,-314);
  const pixels=pen.getImageData(0,0,68,24);
  const {data}=pixels;
  for(let i=0;i<data.length;i+=4) {
    const luma=.21*data[i]+.72*data[i+1]+.07*data[i+2];
    const light=luma>125;
    data[i]=light?186:14;
    data[i+1]=light?184:17;
    data[i+2]=light?172:22;
    data[i+3]=Math.round(data[i+3]*Math.min(.42,Math.abs(luma-125)/230));
  }
  pen.putImageData(pixels,0,0);
  ctx.save();
  ctx.clip(new Path2D(shell));
  ctx.drawImage(texture,-34,-12);
  ctx.restore();
}

function drawTubes(ctx,method) {
  // The link and collector run under the rearset and stop at the fairing lip.
  const link='M183 330C193 336 202 343 216 350S252 364 277 366Q298 370 311 365';
  const pipes=[[link,9.2,.3],...headerRoutes];
  ctx.save();
  ctx.lineCap='round';
  ctx.lineJoin='round';
  for (const [i,[d,width,offset]] of pipes.entries()) {
    ctx.save();
    if (i>0) ctx.clip(new Path2D(layout.pipeMask));
    line(ctx,d,'#191817',width+2);
    const light=ctx.createLinearGradient(i?380:190,i?279:330,i?388:305,i?341:367);
    const steel=method==='source'?'#9d9382':method==='volume'?'#a5a9a4':'#b0a38e';
    light.addColorStop(0,'#302c2a');light.addColorStop(.28,steel);
    light.addColorStop(.60,'#897d6d');light.addColorStop(1,'#514941');
    line(ctx,d,light,width);
    if (method==='volume') {
      // Reflected bands move across the tube normal. The near layer overlaps
      // the far layer, leaving the lower half in the fairing's shadow.
      ctx.translate(i ? 1.6 : 0, i ? -.25 : -1.65);
      line(ctx,d,'#c5c2b78c',width*.47);
      ctx.translate(i ? .6 : 0, i ? 0 : -.55);
      line(ctx,d,'#f1e2c980',width*.12);
    } else {
      ctx.translate(i ? offset : 0,-1.15);
      line(ctx,d,method==='vector'?'#d7c7ad82':'#c9b49774',width*(method==='vector'?.30:.47));
    }
    ctx.restore();
  }
  line(ctx,'M198 336Q195 341 195 345M211 343Q208 347 208 351M259 359Q258 364 257 369','#433934',1.35);
  line(ctx,'M200 337Q197 342 197 345M213 344Q210 349 210 351','#c9b396',.55);
  // Spring fastener and the welded mounting tab.
  line(ctx,'M188 335Q195 338 200 340','#302e2b',2.25);
  for(const x of [190,192,194,196]) line(ctx,`M${x} 335l-1 2.9`,'#b6ada0',.65);
  ctx.restore();
}

export function drawStudyVariant(ctx,image,method) {
  ctx.drawImage(image,0,0);
  ctx.save();
  const visible=new Path2D();
  visible.rect(0,0,640,480);
  visible.addPath(new Path2D(foreground));
  visible.addPath(new Path2D('M235 324Q260 335 284 326L317 310L317 365Q286 365 262 362L248 359Q239 348 235 324Z'));
  ctx.clip(visible,'evenodd');
  drawStockRemoval(ctx,image,studyFit);
  ctx.save();
  ctx.globalCompositeOperation='source-atop';
  ctx.filter='blur(2px)';
  line(ctx,'M119 300Q151 316 193 338','#00000082',17);
  ctx.restore();

  drawTubes(ctx,method);
  line(ctx,'M181 297L171 313','#202326',4);
  line(ctx,'M181 297L171 313','#74716c',1.15);
  ctx.translate(151,309);
  ctx.rotate(30*Math.PI/180);
  if (method==='volume') volumeShell(ctx);
  else if (method==='source') sourceShell(ctx,image);
  else vectorShell(ctx);
  artwork(ctx,method==='volume');
  ctx.restore();
}
