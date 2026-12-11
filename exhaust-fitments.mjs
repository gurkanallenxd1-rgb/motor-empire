// Positions are traced on the matching 640 × 480 sprites. Link coordinates
// describe the bend and collector in sprite space, independently of can size.
export const exhaustFitments = {
  'honda-cbr250r:2011': {
    mount: [142, 299, 48, 11.5, 29], hanger: [138, 266], link: [192, 326, 200, 345, 220, 353],
    stock: 'M69 263Q81 250 92 248Q104 246 117 257L135 270 154 283Q171 287 191 305L202 316 190 327 202 331 219 343 213 354Q191 352 166 341L137 329 94 308Q69 295 68 281Z',
    wheel: [114, 322, 60, 83, .17], arm: 'M109 313Q158 297 182 299L198 310 186 323 117 331Z',
  },
  'honda-cbr250r:2014': {
    mount: [125, 306, 43, 11, 39], link: [164, 337, 184, 347, 214, 357],
    stock: 'M77 267Q87 257 98 267L128 290 148 314 158 345 153 349 134 345 95 316 79 289Q73 278 77 267Z',
    wheel: [112, 325, 65, 88, .12], arm: 'M107 312L171 297 185 308 161 329 114 333Z',
  },
  'yamaha-mt25:2024': {
    mount: [178, 333, 39, 11, 29], link: [219, 353, 232, 360, 265, 364],
    stock: 'M145 307Q154 294 166 300L205 317 245 362 245 367 230 370 205 361 158 338Q142 329 145 307Z',
    wheel: [105, 315, 64, 92, .13],
  },
  'yamaha-r25:2024': {
    mount: [159, 310, 42, 11, 30], link: [201, 335, 214, 349, 250, 358],
    stock: 'M102 291Q110 278 128 281L148 291 184 311 209 332 211 343 200 352 177 346 128 326 109 314Q101 303 104 291Z',
    wheel: [105, 317, 65, 91, .12], arm: 'M100 306L182 283 207 302 180 325 112 328Z',
  },
  'ktm-super-duke1390:2024': {
    mount: [179, 338, 35, 12, 30], link: [217, 359, 224, 371, 257, 379],
    stock: 'M137 324Q141 305 156 308L180 319 211 346 239 377 229 387 212 384 183 369 148 350Q134 342 139 324Z',
    wheel: [89, 320, 69, 93, .16],
  },
  'kawasaki-z900:2020': {
    mount: [172, 309, 45, 11, 37], link: [212, 340, 226, 355, 266, 363],
    stock: 'M121 274Q129 256 145 264L164 280 181 305 214 337 232 351 228 361 208 358 171 336 144 307Q119 294 123 274Z',
    wheel: [106, 319, 66, 91, .13], arm: 'M102 312L184 291 200 303 180 320 111 332Z',
  },
};

// Rebuild the hidden wheel from unobstructed pixels of the same sprite.
// Exclude the old silencer from every sample, including its antialiased edge.
export function drawStockRemoval(ctx, image, { stock, wheel, arm }) {
  const [x, y, rx, ry, shear] = wheel;
  const boundary = new Path2D(stock);
  const sample = new Path2D();
  sample.rect(0, 0, 640, 480);
  sample.addPath(boundary);
  const wheelOutline = new Path2D();
  wheelOutline.ellipse(x + 5, y - 1, rx, ry, shear, 0, 2 * Math.PI);
  ctx.save();
  ctx.clip(boundary);
  ctx.clearRect(0, 0, 640, 480);
  ctx.save();
  ctx.clip(wheelOutline);

  const vertical = [1, 0, -2 * shear, -1, 2 * shear * y, 2 * y];
  const horizontal = [-1, 0, 2 * shear, 1, 2 * x - 2 * shear * y, 0];
  const halfTurn = [-1, 0, 0, -1, 2 * x, 2 * y];
  const reflections = arm ? [halfTurn, vertical, horizontal] : [halfTurn, horizontal, vertical];
  for (const transform of reflections) {
    ctx.save();
    ctx.transform(...transform);
    ctx.clip(wheelOutline);
    ctx.clip(sample, 'evenodd');
    ctx.drawImage(image, 0, 0);
    ctx.restore();
  }
  ctx.restore();
  if (arm) {
    const shade = ctx.createLinearGradient(0, y - 29, 0, y + 12);
    shade.addColorStop(0, '#4a4b50');
    shade.addColorStop(.38, '#303237');
    shade.addColorStop(1, '#1c1e21');
    const path = new Path2D(arm);
    ctx.fillStyle = shade;
    ctx.fill(path);
    ctx.strokeStyle = '#242529';
    ctx.lineWidth = 1;
    ctx.stroke(path);
  }
  ctx.restore();
}
