// Each entry names the production year used for the drawing.
export const pilotModelYears = Object.freeze([
  Object.freeze(['aprilia-rs660',2021]),
  Object.freeze(['bmw-f900r',2020]),
  Object.freeze(['bmw-m1000rr',2023]),
  Object.freeze(['bmw-r1300gs',2024]),
  Object.freeze(['bmw-s1000r',2021]),
  Object.freeze(['bmw-s1000rr',2024]),
  Object.freeze(['ducati-monster',2021]),
  Object.freeze(['ducati-panigale-v4',2022]),
  Object.freeze(['ducati-streetfighter-v4',2020]),
  Object.freeze(['honda-africa-twin',2020]),
  Object.freeze(['honda-cb650r',2019]),
  Object.freeze(['honda-cbr1000rr-r',2020]),
  Object.freeze(['honda-cbr600rr',2024]),
  Object.freeze(['honda-cbr650r',2019]),
  Object.freeze(['honda-pcx125',2021]),
  Object.freeze(['honda-pcx125',2025]),
  Object.freeze(['kawasaki-ninja-h2',2024]),
  Object.freeze(['kawasaki-ninja400',2018]),
  Object.freeze(['kawasaki-ninja650',2020]),
  Object.freeze(['kawasaki-z900',2017]),
  Object.freeze(['kawasaki-z900',2020]),
  Object.freeze(['kawasaki-z900',2025]),
  Object.freeze(['kawasaki-zx10r',2021]),
  Object.freeze(['kawasaki-zx6r',2024]),
  Object.freeze(['royal-enfield-himalayan450',2024]),
  Object.freeze(['suzuki-hayabusa',2024]),
  Object.freeze(['triumph-street-triple765',2023]),
  Object.freeze(['yamaha-mt07',2014]),
  Object.freeze(['yamaha-mt07',2018]),
  Object.freeze(['yamaha-mt07',2021]),
  Object.freeze(['yamaha-mt07',2025]),
  Object.freeze(['yamaha-mt09',2021]),
  Object.freeze(['yamaha-mt09',2024]),
  Object.freeze(['yamaha-mt25',2025]),
  Object.freeze(['yamaha-r1',2020]),
  Object.freeze(['yamaha-r25',2025]),
  Object.freeze(['yamaha-r7',2022]),
  Object.freeze(['yamaha-tenere700',2019]),
  Object.freeze(['yamaha-tmax560',2020]),
  Object.freeze(['yamaha-tracer9',2021]),
  Object.freeze(['yamaha-xmax250',2018]),
]);

const stems = new Set(pilotModelYears.map(([id,year])=>`${id}-${year}`));

export function pilotSpriteFor(modelId,year) {
  if (!Number.isInteger(year)) return null;
  const token = `${modelId}-${year}`;
  if (!stems.has(token)) return null;
  const stem = `2d-pilot/${token}`;
  return {base:`${stem}.webp`,mask:`${stem}-mask.webp`};
}
