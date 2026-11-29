import { modelOf } from './bikes.mjs?v=0.16.1';
import {
  applyPaint, loadSprite as loadOriginal, paintFor, spriteFor, spriteKey as originalKey,
} from './sprite.mjs?v=0.16.1';
import { pilotSpriteFor } from './sprite-pilot.mjs';

export { spriteFor };

function pilotFor(bike) {
  return pilotSpriteFor(modelOf(bike)?.id,bike.year);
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
    image.src = new URL(`./assets/${path}`,import.meta.url).href;
  });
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
  const {color} = paintFor(bike);
  // These exact model/year palettes use a single painted surface channel.
  applyPaint(pixels.data,maskPixels.data,color,0);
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
