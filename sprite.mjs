import { modelOf, paintOptions } from './bikes.mjs?v=0.26-560';
import { approvedSprites } from './sprite-catalog.mjs?v=0.26-560';
import { atlasFor, legacySprite } from './model-atlas.mjs?v=0.26-560';
import { generationFor } from './generations.mjs?v=0.26-560';

export function spriteFor(bike, entries = approvedSprites) {
  const model = modelOf(bike);
  if (!model || !Number.isInteger(bike.year)) return null;
  const matches = entries.filter(entry => entry.modelId === model.id
    && Number.isInteger(entry.firstYear) && Number.isInteger(entry.lastYear)
    && bike.year >= entry.firstYear && bike.year <= entry.lastYear);
  if (matches.length !== 1) return null;
  const [entry] = matches;
  const validFile = file => typeof file === 'string' && /^[a-z0-9-]+\.webp$/.test(file);
  return validFile(entry.base) && validFile(entry.mask) && entry.base !== entry.mask
    && entry.author && entry.license && validLink(entry.source) && validLink(entry.licenseUrl) ? entry : null;
}

function validLink(value) {
  return typeof value === 'string' && /^https:\/\/[^\s]+$/.test(value);
}

const validHex = color => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color);

export function paintFor(bike) {
  const options = paintOptions(modelOf(bike),bike.year);
  const color = validHex(bike.color) ? bike.color.toLowerCase() : options[0]?.hex;
  return {color,accent:validHex(bike.paintAccent) ? bike.paintAccent.toLowerCase() : color};
}

export function spriteKey(bike) {
  const model = modelOf(bike);
  if (!model) return null;
  const entry = spriteFor(bike);
  const generation = generationFor(model.id,bike.year);
  const {color,accent} = paintFor(bike);
  return JSON.stringify([model.id,entry?.base,entry?.mask,generation?.firstYear,color,accent]);
}

// The mask's alpha represents paint coverage. Outside it all bytes are preserved.
export function applyPaint(pixels, mask, color, channel=3) {
  if (!validHex(color)) return;
  const target = [1,3,5].map(offset => parseInt(color.slice(offset,offset + 2),16));
  for (let i=0;i<pixels.length;i+=4) {
    const coverage = mask[i + channel] / 255;
    if (!coverage || !pixels[i + 3]) continue;
    const luminance = (.2126 * pixels[i] + .7152 * pixels[i + 1] + .0722 * pixels[i + 2]) / 255;
    for (let channel=0;channel<3;channel+=1) {
      // Keep shadows and specular highlights from the validated neutral base.
      const shade = luminance < .5
        ? target[channel] * luminance * 2
        : target[channel] + (255 - target[channel]) * (luminance - .5) * 2;
      pixels[i + channel] += (shade - pixels[i + channel]) * coverage;
    }
  }
}

const cache = new Map();

const sources = new Map();

const failedSources = new Map();

export function loadWebP(path, version='0.16.1') {
  if (sources.has(path)) {
    const hit = sources.get(path);
    sources.delete(path);
    sources.set(path, hit);
    return hit;
  }
  const failures = failedSources.get(path) ?? 0;
  const pending = new Promise((resolve,reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      failedSources.delete(path);
      if (typeof image.decode === 'function') image.decode().catch(() => {}).then(() => resolve(image));
      else resolve(image);
    };
    image.onerror = () => {
      if (sources.get(path) === pending) sources.delete(path);
      if (failedSources.size >= 32) failedSources.delete(failedSources.keys().next().value);
      failedSources.set(path,failures+1);
      reject(new Error('Görsel yüklenemedi.'));
    };
    const url = new URL(`./assets/${path}?v=${version}`,import.meta.url);
    if (failures) url.searchParams.set('retry',String(failures));
    image.src = url.href;
  });
  if (sources.size >= 36) sources.delete(sources.keys().next().value);
  sources.set(path,pending);
  return pending;
}

async function compose(basePath, maskPath, color, minWidth, rect, accent, maxWidth) {
  const [base,mask] = await Promise.all([loadWebP(basePath),loadWebP(maskPath)]);
  if (base.naturalWidth < minWidth || !base.naturalHeight) throw new Error('Model görseli çözünürlüğü yetersiz.');
  if (base.naturalWidth !== mask.naturalWidth || base.naturalHeight !== mask.naturalHeight) {
    throw new Error('Boya maskesi ile model görselinin ölçüleri farklı.');
  }
  if (!color && !rect) return base;
  const srcW = rect?.[2] ?? base.naturalWidth;
  const srcH = rect?.[3] ?? base.naturalHeight;
  const outW = maxWidth && srcW > maxWidth ? maxWidth : srcW;
  const outH = outW === srcW ? srcH : Math.round(srcH * outW / srcW);
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const context = canvas.getContext('2d',{willReadFrequently:true});
  const draw = image => {
    if (rect) context.drawImage(image,...rect,0,0,outW,outH);
    else context.drawImage(image,0,0,outW,outH);
  };
  draw(mask);
  const coverage = context.getImageData(0,0,canvas.width,canvas.height);
  context.clearRect(0,0,canvas.width,canvas.height);
  draw(base);
  const pixels = context.getImageData(0,0,canvas.width,canvas.height);
  applyPaint(pixels.data,coverage.data,color,accent ? 0 : 3);
  if (accent) applyPaint(pixels.data,coverage.data,accent,1);
  context.putImageData(pixels,0,0);
  return canvas;
}

export function originalSpriteSources(bike) {
  const model = modelOf(bike);
  if (!model) return [];
  const entry = spriteFor(bike);
  const generation = generationFor(model.id,bike.year);
  const cell = atlasFor(model.id);
  return [
    entry && {...entry,kind:'verified',base:`verified/${entry.base}`,mask:`verified/${entry.mask}`,minWidth:960},
    generation && {...generation,kind: model.eventOnly || model.id==='rks-rz125' ? 'original' : 'generation',minWidth:generation.minWidth ?? 1080},
    cell && {...cell,kind:'atlas',minWidth:960},
    legacySprite(model.id) && {kind:'legacy',base:`models/${model.id}.webp`,
      mask:`model-masks/${model.id}.webp`,minWidth:480},
  ].filter(Boolean);
}

export function loadSprite(bike, {maxWidth} = {}) {
  const model = modelOf(bike);
  if (!model) return Promise.resolve(null);
  const baseKey = spriteKey(bike);
  const key = maxWidth ? `${baseKey}:${maxWidth}` : baseKey;
  const cached = cache.get(key);
  if (cached) {
    cache.delete(key);
    cache.set(key, cached);
    return cached;
  }
  const {color,accent} = paintFor(bike);
  const pending = (async () => {
    let retry = false;
    for (const source of originalSpriteSources(bike)) {
      const {kind,base,mask,minWidth,rect} = source;
      try {
        const image = await compose(base,mask,base==='generations/rks-rz125-2024.webp' && color==='#d8e624' ? null : color,minWidth,rect,
          kind==='generation' || kind==='original' ? accent : undefined, maxWidth);
        return {image,source,representative:kind!=='verified',retry};
      } catch {
        retry = true;
        if (kind==='legacy') {
          const image = await loadWebP(base);
          return {image,source:{...source,mask:null},representative:true,retry};
        }
      }
    }
    return null;
  })().catch(() => null).then(result=>{
    if ((!result || result.retry) && cache.get(key)===pending) cache.delete(key);
    return result;
  });
  if (cache.size >= 48) cache.delete(cache.keys().next().value);
  cache.set(key,pending);
  return pending;
}

const pendingPreviews = new WeakMap();
export async function renderSprite(canvas, fallback, bike, label) {
  if (label) label.hidden = true;
  const pending = loadSprite(bike);
  pendingPreviews.set(canvas,pending);
  canvas.hidden = true;
  fallback.hidden = Boolean(modelOf(bike));
  const sprite = await pending;
  if (pendingPreviews.get(canvas) !== pending) return;
  fallback.hidden = Boolean(sprite);
  if (!sprite) return;
  const { image,representative } = sprite;
  canvas.width = image.naturalWidth ?? image.width;
  canvas.height = image.naturalHeight ?? image.height;
  canvas.getContext('2d').drawImage(image,0,0);
  canvas.hidden = false;
  if (label) {
    label.hidden = !representative;
  }
}
