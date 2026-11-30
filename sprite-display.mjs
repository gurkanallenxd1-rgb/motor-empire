import { modelOf } from './bikes.mjs?v=0.16.1';
import {
  applyPaint, loadSprite as loadOriginal, paintFor, spriteFor, spriteKey as originalKey,
} from './sprite.mjs?v=0.16.1';
import { displayPilotSpriteFor } from './sprite-pilot.mjs?v=0.21.1-tr-11';

export { spriteFor };

function pilotFor(bike) {
  return displayPilotSpriteFor(modelOf(bike)?.id,bike.year);
}

export function spriteKey(bike) {
  const key = originalKey(bike);
  const pilot = pilotFor(bike);
  return pilot ? JSON.stringify([key,pilot.base]) : key;
}

function loadImage(path) {
  return new Promise((resolve,reject)=>{
    const image = new Image();
    image.onload = ()=>resolve(image);
    image.onerror = reject;
    image.src = new URL(`./assets/${path}?v=0.21.1`,import.meta.url).href;
  });
}

const finishes = new Map([
  ['2d-pilot/bmw-s1000rr-2024.webp', {color:'#c93838', base:[201,56,56], peak:[244,80,74]}],
  ['2d-pilot/kawasaki-ninja-h2-2024.webp', {color:'#383a40', base:[56,58,64], peak:[119,124,134]}],
]);

function applyFinish(pixels,mask,finish,maskChannel) {
  for (let offset=0;offset<pixels.length;offset+=4) {
    const coverage = mask[offset+maskChannel] / 255;
    if (!coverage || !pixels[offset+3]) continue;
    const brightness = (.2126*pixels[offset]+.7152*pixels[offset+1]+.0722*pixels[offset+2]) / 127.5;
    for (let channel=0;channel<3;channel++) {
      const middle = finish.base[channel];
      const shade = brightness<1 ? middle*brightness : middle+(finish.peak[channel]-middle)*(brightness-1);
      pixels[offset+channel] += (shade-pixels[offset+channel])*coverage;
    }
  }
}

const darkTrim = {base:[41,43,46],peak:[94,99,106]};

export function applyPilotPaint(pixels,mask,color,source,accent=color) {
  const finish = finishes.get(source);
  if (finish && finish.color===color) applyFinish(pixels,mask,finish,0);
  else applyPaint(pixels,mask,color,0);
  if (color==='#292b2e') applyFinish(pixels,mask,darkTrim,1);
  if (source==='2d-pilot/ktm-duke390-2023.webp') applyPaint(pixels,mask,accent,2);
}

async function paintPilot(base,mask,bike) {
  const [image,coverage] = await Promise.all([loadImage(base),loadImage(mask)]);
  for (const file of [image,coverage]) {
    if (file.naturalWidth!==640 || file.naturalHeight!==480) throw new Error('Pilot görselinin ölçüsü geçersiz.');
  }
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 480;
  const context = canvas.getContext('2d',{willReadFrequently:true});
  context.drawImage(coverage,0,0);
  const maskPixels = context.getImageData(0,0,640,480);
  context.clearRect(0,0,640,480);
  context.drawImage(image,0,0);
  const pixels = context.getImageData(0,0,640,480);
  const {color,accent} = paintFor(bike);
  // R marks body paint, G marks darkened trim and B marks the second body color.
  applyPilotPaint(pixels.data,maskPixels.data,color,base,accent);
  context.putImageData(pixels,0,0);
  return {image:canvas,representative:true};
}

const cache = new Map();

export function loadSprite(bike) {
  const pilot = pilotFor(bike);
  if (!pilot || spriteFor(bike)) return loadOriginal(bike);
  const key = spriteKey(bike);
  if (cache.has(key)) return cache.get(key);
  const pending = paintPilot(pilot.base,pilot.mask,bike).catch(()=>{
    if (cache.get(key)===pending) cache.delete(key);
    return loadOriginal(bike);
  });
  if (cache.size>=6) cache.delete(cache.keys().next().value);
  cache.set(key,pending);
  return pending;
}

const previews = new WeakMap();

export async function renderSprite(canvas,fallback,bike,label) {
  if (label) label.hidden = true;
  const pending = loadSprite(bike);
  previews.set(canvas,pending);
  canvas.hidden = true;
  fallback.hidden = Boolean(modelOf(bike));
  const sprite = await pending;
  if (previews.get(canvas)!==pending) return;
  fallback.hidden = Boolean(sprite);
  if (!sprite) return;
  const {image,representative} = sprite;
  canvas.width = image.naturalWidth ?? image.width;
  canvas.height = image.naturalHeight ?? image.height;
  canvas.getContext('2d').drawImage(image,0,0);
  canvas.hidden = false;
  if (label) label.hidden = !representative;
}
