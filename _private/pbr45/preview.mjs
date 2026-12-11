import { drawBikeSprite, loadSprite } from '../../sprite-display.mjs?v=0.24-stage4.4.4';
import { drawStockRemoval, exhaustFitments } from '../../exhaust-fitments.mjs?v=0.24-stage4.4.4';
import { pilots } from './pilots.mjs?v=4.5';

const rksFit = {
  mount:[203,341,33,11,25], wheel:[139,322,70,91,.14],
  stock:'M167 323Q170 308 181 310L218 325 234 338 242 351 236 364 217 361 199 352 174 343Z',
};
const r25Stock='M106 291Q113 278 132 281Q158 288 178 303L203 324Q216 338 215 349L239 355 255 361 247 365Q223 365 204 354Q174 343 148 336L118 323Q106 314 104 304Z';
const r25Rearset = 'M184 259Q195 252 210 261Q218 270 220 283L215 289L218 294L230 285L234 287L233 292L212 302L211 308L227 315L235 316L235 322L228 324L209 315L204 310L194 308L191 315L185 314L188 307L189 300L202 296L206 291Q194 288 189 279Z';
const r25Fairing = 'M235 324Q260 335 284 326L330 302L330 365Q286 365 262 362L248 359Q239 348 235 324Z';
const rksFairing = 'M242 343L294 337L330 321L348 346L379 368L365 376L310 365L283 360L248 361Z';
const rksRearset = 'M179 261L227 281 264 300 263 317 252 330 242 330 231 305 187 284Z';

function imageAt(url) {
  const image = new Image();
  image.src = url;
  return image.decode().then(()=>image);
}

function setupContext(width) {
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=width*.75;
  const ctx=canvas.getContext('2d');
  ctx.scale(width/640,width/640);
  ctx.imageSmoothingQuality='high';
  return ctx;
}

export function composePilot(ctx,key,pilot,image,layer) {
  const isRks=key==='rks', isR25=key==='r25';
  const layout=isRks?rksFit:exhaustFitments[pilot.layout];
  const paths=[layout.foreground,isR25&&r25Rearset,isR25&&r25Fairing,isRks&&rksFairing,isRks&&rksRearset];
  ctx.drawImage(image,0,0);
  ctx.save();
  for(const path of paths.filter(Boolean)) {
    const visible=new Path2D();
    visible.rect(0,0,640,480);
    visible.addPath(new Path2D(path));
    ctx.clip(visible,'evenodd');
  }
  drawStockRemoval(ctx,image,isR25?{...layout,stock:r25Stock}:layout);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0,0,isR25?322:isRks?314:640,480);
  ctx.clip();
  ctx.save();
  ctx.globalCompositeOperation='source-atop';
  ctx.filter='brightness(0) blur(1.6px)';
  ctx.globalAlpha=.27;
  ctx.drawImage(layer,0,2,640,480);
  ctx.restore();
  ctx.drawImage(layer,0,0,640,480);
  ctx.restore();
  if(isR25) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(349,0,91,480);
    ctx.clip();
    ctx.clip(new Path2D(layout.pipeMask));
    ctx.fillStyle='#26211f';
    ctx.fillRect(349,270,90,80);
    ctx.drawImage(layer,0,0,640,480);
    ctx.restore();
  }
  ctx.restore();
}

const picker=document.getElementById('pilot');
const resolution=document.getElementById('size');
const view=document.getElementById('view');
const status=document.getElementById('status');
const compare=document.getElementById('compare');
const oldCanvas=document.getElementById('old');
const newCanvas=document.getElementById('new');
const reference=document.getElementById('reference-link');
const figures=document.getElementById('reference-grid');
let token=0;
let frames;

for(const [key,pilot] of Object.entries(pilots)) picker.add(new Option(pilot.label,key));

function showReferences(pilot) {
  document.getElementById('pilot-title').textContent=`${pilot.label} · ${pilot.code}`;
  document.getElementById('pilot-note').textContent=pilot.note;
  reference.href=pilot.url;
  figures.replaceChildren(...pilot.photos.map(([label,url])=>{
    const figure=document.createElement('figure');
    const caption=document.createElement('figcaption');
    caption.textContent=label;
    const anchor=document.createElement('a');
    anchor.href=url;
    const photo=document.createElement('img');
    photo.loading='lazy';
    photo.alt=label;
    photo.referrerPolicy='no-referrer';
    photo.src=url;
    anchor.append(photo);
    figure.append(caption,anchor);
    return figure;
  }));
}

function showCrop() {
  if(!frames) return;
  const [pilot,width,oldFrame,newFrame]=frames;
  const ratio=width/640;
  const [x,y,w,h]=(view.value==='whole'?[0,0,640,480]:pilot.crop).map(v=>v*ratio);
  for(const [canvas,frame] of [[oldCanvas,oldFrame],[newCanvas,newFrame]]) {
    canvas.width=w;
    canvas.height=h;
    canvas.getContext('2d').drawImage(frame.canvas,x,y,w,h,0,0,w,h);
  }
}

async function selectPilot() {
  const key=picker.value;
  const pilot=pilots[key];
  const width=key==='r25'?Number(resolution.value):640;
  const version=++token;
  frames=null;
  document.getElementById('size-group').hidden=key!=='r25';
  document.getElementById('old-title').textContent=key==='rks'?'Fabrika egzozu':key==='r25'?'4.4.7 · Önceki render':'Mevcut çizim';
  if (figures.dataset.pilot!==key) {
    figures.dataset.pilot=key;
    showReferences(pilot);
  }
  compare.hidden=true;
  status.hidden=false;
  status.textContent='Çizimler yükleniyor…';
  const bike=pilot.bike&&{...pilot.bike,mods:{exhaust:{
    partId:pilot.part,material:pilot.material,systemType:pilot.type,
  }}};
  try {
    const [sprite,layer,previous]=await Promise.all([
      bike?loadSprite(bike):imageAt('./rks-source.webp').then(image=>({image})),
      imageAt(`./${key}-${width}.webp?v=4.5`),
      key==='r25'?imageAt('../r25-photoreal-kit.webp?v=0.24-stage4.4.7'):null,
    ]);
    if(version!==token) return;
    if(!sprite||sprite.image.width!==640||sprite.image.height!==480) throw new Error('Unexpected source');
    const oldFrame=setupContext(width),newFrame=setupContext(width);
    if(previous) composePilot(oldFrame,key,pilot,sprite.image,previous);
    else if(bike) drawBikeSprite(oldFrame,sprite,bike);
    else oldFrame.drawImage(sprite.image,0,0);
    composePilot(newFrame,key,pilot,sprite.image,layer);
    frames=[pilot,width,oldFrame,newFrame];
    showCrop();
    compare.hidden=false;
    status.hidden=true;
  } catch {
    if(version===token) status.textContent='Bu pilotun çizimleri yüklenemedi.';
  }
}

picker.addEventListener('change',selectPilot);
resolution.addEventListener('change',selectPilot);
view.addEventListener('change',showCrop);
selectPilot();
