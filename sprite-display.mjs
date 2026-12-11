import { drawVisualDamage } from './visual-damage.mjs?v=0.22.1';
import { drawBikeExhaustMod } from './exhaust-visuals.mjs?v=0.24-stage4.4.2';
import { modelOf } from './bikes.mjs?v=0.16.1';
import {
  applyPaint, loadSprite as loadOriginal, loadWebP, originalSpriteSources, paintFor, spriteFor, spriteKey as originalKey,
} from './sprite.mjs?v=0.21.1-stage1';
import { displayPilotSpriteFor } from './sprite-pilot.mjs?v=0.21.1-tr-25';

export { spriteFor };

function pilotFor(bike) {
  return displayPilotSpriteFor(modelOf(bike)?.id,bike.year);
}

function hasSafeOriginal(bike) {
  // The Bluebird atlas predates the documented 125 cc donor. Keep it for comparison only.
  return modelOf(bike)?.id!=='kuba-bluebird125';
}

export function displaySpriteSources(bike) {
  const original = hasSafeOriginal(bike) ? originalSpriteSources(bike) : [];
  const pilot = pilotFor(bike);
  return pilot && !spriteFor(bike) ? [{...pilot,kind:'pilot'}, ...original] : original;
}

export function spriteKey(bike) {
  const key = originalKey(bike);
  const pilot = pilotFor(bike);
  return pilot ? JSON.stringify([key,pilot.base]) : key;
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

export async function paintPilot(base,mask,bike) {
  const [image,coverage] = await Promise.all([loadWebP(base,'0.21.1-tr-25'),loadWebP(mask,'0.21.1-tr-25')]);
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
  return {image:canvas,source:{kind:'pilot',base,mask},representative:true};
}

const cache = new Map();

export function loadSprite(bike, options) {
  const pilot = pilotFor(bike);
  if (!pilot || spriteFor(bike)) return loadOriginal(bike, options);
  const key = spriteKey(bike);
  if (cache.has(key)) {
    const hit = cache.get(key);
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  }
  const pending = paintPilot(pilot.base,pilot.mask,bike).catch(async()=>{
    if (cache.get(key)===pending) cache.delete(key);
    if (!hasSafeOriginal(bike)) {
      const image = await loadWebP(pilot.base,'0.21.1-tr-25').catch(()=>null);
      return image ? {image,source:{kind:'pilot',base:pilot.base,mask:null},representative:true,retry:true} : null;
    }
    const original = await loadOriginal(bike);
    return original ? {...original,retry:true} : null;
  });
  if (cache.size>=48) cache.delete(cache.keys().next().value);
  cache.set(key,pending);
  return pending;
}

const retryDelays = [350,1000,2500];

export async function watchSprite(bike,onAsset,active=()=>true,onAttempt=()=>{},options) {
  if (!modelOf(bike)) {
    onAsset(null);
    return;
  }
  let displayed = false;
  for (let attempt=0;attempt<=retryDelays.length && active();attempt++) {
    onAttempt(attempt+1);
    const sprite = await loadSprite(bike, options);
    if (!active()) return;
    if (sprite || !displayed) onAsset(sprite);
    if (sprite) displayed = true;
    if (sprite && !sprite.retry) return;
    if (attempt<retryDelays.length) await new Promise(resolve=>setTimeout(resolve,retryDelays[attempt]));
  }
}

// Compose in the sprite's native coordinates on all three screens.
export function drawBikeSprite(context, {image,source}, bike, {damage=false,compact=false,layers}={}) {
  context.drawImage(image,0,0);
  if ((image.naturalWidth ?? image.width)!==640 || (image.naturalHeight ?? image.height)!==480) return;
  drawBikeExhaustMod(context,source,bike,image);
  if (damage || layers) drawVisualDamage(context,source,bike,layers,{compact});
}

const previews = new WeakMap();

export function renderSprite(canvas,fallback,bike,label,{damage=false,compact=false,layers}={}) {
  if (label) label.hidden = true;
  const token = {};
  previews.set(canvas,token);
  canvas.hidden = true;
  fallback.hidden = Boolean(modelOf(bike));
  let started = false;
  return watchSprite(bike,sprite=>{
    started = true;
    fallback.hidden = Boolean(sprite);
    if (!sprite) return;
    const {image,representative} = sprite;
    canvas.width = image.naturalWidth ?? image.width;
    canvas.height = image.naturalHeight ?? image.height;
    const context = canvas.getContext('2d');
    drawBikeSprite(context,sprite,bike,{damage,compact,layers});
    canvas.hidden = false;
    if (label) label.hidden = !representative;
  },()=>previews.get(canvas)===token && (!started || canvas.isConnected));
}
