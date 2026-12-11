// Positions are traced on the matching 640 × 480 sprites. Link coordinates
// describe the bend and collector in sprite space, independently of can size.
export const exhaustFitments = {
  'honda-cbr250r:2011': {
    mount: [142, 299, 48, 11.5, 29], hanger: [138, 266], link: [192, 326, 200, 345, 220, 353],
    pipes: ['M220 353Q230 356 239 360'], pipeMask: 'M213 340L225 341 245 350 241 365 216 358Z',
    foreground: 'M190 316L202 313 213 319 208 325 198 327 194 334 189 330Z',
    stock: 'M69 263Q81 250 92 248Q104 246 117 257L135 270 154 283Q171 287 191 305L202 316 190 327 202 331 219 343 213 354Q191 352 166 341L137 329 94 308Q69 295 68 281Z',
    wheel: [114, 322, 60, 83, .17], arm: 'M109 313Q158 297 182 299L198 310 186 323 117 331Z',
  },
  'honda-cbr250r:2014': {
    mount: [125, 306, 43, 11, 39], hanger: [148, 269], link: [164, 337, 184, 347, 214, 357],
    pipes: ['M202 355Q211 359 223 362'], pipeMask: 'M200 351L224 357 228 365 207 363 198 356Z',
    stock: 'M77 267Q87 257 98 267L128 290 148 314 158 345 153 349 134 345 95 316 79 289Q73 278 77 267Z',
    wheel: [112, 325, 65, 88, .12], arm: 'M107 312L171 297 185 308 161 329 114 333Z',
  },
  'yamaha-mt25:2024': {
    mount: [178, 333, 39, 11, 29], hanger: [213, 325], link: [219, 353, 232, 360, 265, 364],
    pipes: ['M240 361Q274 371 311 364Q327 358 349 293','M319 362Q338 351 363 293'],
    pipeMask: 'M239 356Q269 364 303 357Q317 360 329 330L345 286 366 287 365 301 346 350Q332 376 310 375L270 375 239 367Z',
    stock: 'M145 307Q154 294 166 300L205 317 245 362 245 367 230 370 205 361 158 338Q142 329 145 307Z',
    wheel: [105, 315, 64, 92, .13],
  },
  'yamaha-r25:2024': {
    mount: [159, 310, 42, 11, 30], hanger: [216, 310], link: [201, 335, 214, 349, 250, 358],
    pipes: ['M249 359Q266 368 291 367Q302 367 311 362',
      'M375 327C375 312 395 301 386 284L380 277',
      'M382 342C383 322 394 311 399 298Q404 287 394 278'],
    pipeMask: 'M248 358Q270 362 301 363L313 366Q298 373 279 372L255 368Z M373 312Q378 301 382 294Q387 282 377 277L381 274Q396 283 391 297Q386 310 376 327Z M378 329Q379 316 391 301Q403 285 392 279L395 275Q408 282 405 294Q401 300 395 308Q389 318 385 338L382 343Z',
    stock: 'M102 291Q110 278 128 281L148 291 184 311 209 332 211 343 200 352 177 346 128 326 109 314Q101 303 104 291Z',
    wheel: [105, 317, 65, 91, .12], arm: 'M100 306L182 283 207 302 180 325 112 328Z',
  },
  'ktm-super-duke1390:2024': {
    mount: [179, 338, 35, 12, 30], hanger: [223, 319], link: [217, 359, 224, 371, 257, 379],
    pipes: ['M242 373Q272 386 309 374Q325 335 349 319','M304 378Q330 367 351 333L366 310'],
    pipeMask: 'M238 365Q269 376 301 371L312 345 345 317 367 308 369 323 344 355Q326 388 306 387L268 387 238 380Z',
    stock: 'M137 324Q141 305 156 308L180 319 211 346 239 377 229 387 212 384 183 369 148 350Q134 342 139 324Z',
    wheel: [89, 320, 69, 93, .16],
  },
  'kawasaki-z900:2020': {
    mount: [172, 309, 45, 11, 37], hanger: [198, 301], link: [212, 340, 226, 355, 266, 363],
    pipes: ['M221 350Q262 370 327 365Q354 368 353 323L362 282',
      'M326 365Q365 367 365 330L374 283','M340 369Q373 370 378 331L387 284',
      'M350 371Q384 371 391 332L399 286'],
    pipeMask: 'M219 343L259 354 328 356Q345 352 346 328L357 276 404 278Q404 296 394 337 388 377 354 377L273 376 216 357Z',
    stock: 'M121 274Q129 256 145 264L164 280 181 305 214 337 232 351 228 361 208 358 171 336 144 307Q119 294 123 274Z',
    wheel: [106, 319, 66, 91, .13], arm: 'M102 312L184 291 200 303 180 320 111 332Z',
  },
};

// Both sides of the comparison use this same rectangle in source pixels.
export function exhaustInspectionRect(fit, region) {
  const [x, y, halfLength, , degrees] = fit.mount;
  const [, , , , collectorX, collectorY] = fit.link;
  const angle = degrees * Math.PI / 180;
  if (region === 'outlet') {
    const outletX = x - halfLength * Math.cos(angle);
    const outletY = y - halfLength * Math.sin(angle);
    return [Math.max(0, Math.round(outletX - 37)), Math.round(outletY - 36), 144, 80];
  }
  if (region === 'header') {
    return [Math.round(collectorX - 48), Math.round(collectorY - 104), 250, 139];
  }
  return [Math.max(0, Math.round(x - halfLength - 24)), Math.round(y - 65), 200, 111];
}

// Rebuild the hidden wheel from unobstructed pixels of the same sprite.
// Exclude the old silencer from every sample, including its antialiased edge.
const wheelPatches = new WeakMap();

function buildWheelPatch(image, { stock, wheel, arm, mount }, document) {
  const [x, y, rx, ry, shear] = wheel;
  const boundary = new Path2D(stock);
  const sample = new Path2D();
  sample.rect(0, 0, 640, 480);
  sample.addPath(boundary);
  const wheelOutline = new Path2D();
  wheelOutline.ellipse(x + 5, y - 1, rx, ry, shear, 0, 2 * Math.PI);
  // Composite samples in a separate layer so repeated reflections cannot
  // paint over an already reconstructed rim, disk or spoke.
  const wheelPatch = document.createElement('canvas');
  const left = Math.max(0, Math.floor(mount[0] - mount[2] - 40));
  const top = Math.floor(mount[1] - 72);
  wheelPatch.width = 220;
  wheelPatch.height = 146;
  const patch = wheelPatch.getContext('2d', { willReadFrequently: true });
  patch.translate(-left, -top);
  patch.save();
  patch.clip(wheelOutline);
  const vertical = [1, 0, -2 * shear, -1, 2 * shear * y, 2 * y];
  const horizontal = [-1, 0, 2 * shear, 1, 2 * x - 2 * shear * y, 0];
  const halfTurn = [-1, 0, 0, -1, 2 * x, 2 * y];
  const reflections = arm ? [vertical, horizontal, halfTurn] : [horizontal, vertical, halfTurn];
  for (const transform of reflections) {
    patch.save();
    patch.transform(...transform);
    patch.clip(wheelOutline);
    patch.clip(sample, 'evenodd');
    patch.drawImage(image, 0, 0);
    patch.restore();
    patch.globalCompositeOperation = 'destination-over';
  }
  patch.restore();
  if (arm) {
    const shade = patch.createLinearGradient(0, y - 29, 0, y + 12);
    shade.addColorStop(0, '#4a4b50');
    shade.addColorStop(.38, '#303237');
    shade.addColorStop(1, '#1c1e21');
    const path = new Path2D(arm);
    patch.fillStyle = shade;
    patch.fill(path);
    patch.strokeStyle = '#242529';
    patch.lineWidth = 1;
    patch.stroke(path);
  }
  return [wheelPatch, left, top];
}

export function drawStockRemoval(ctx, image, fit) {
  let patches = wheelPatches.get(image);
  if (!patches) wheelPatches.set(image, patches = new Map());
  if (!patches.has(fit)) {
    patches.set(fit, buildWheelPatch(image, fit, ctx.canvas.ownerDocument));
  }
  ctx.save();
  ctx.clip(new Path2D(fit.stock));
  ctx.clearRect(0, 0, 640, 480);
  ctx.drawImage(...patches.get(fit));
  ctx.restore();
}
