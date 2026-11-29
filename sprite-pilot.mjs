import { generationFor } from './generations.mjs?v=0.16.1';

// Each entry names the production year used for the drawing.
export const pilotModelYears = Object.freeze([
  Object.freeze(['aprilia-rs125',2021]),
  Object.freeze(['aprilia-rs660',2021]),
  Object.freeze(['aprilia-tuono660',2021]),
  Object.freeze(['bajaj-dominar400',2019]),
  Object.freeze(['bajaj-pulsar-ns200',2015]),
  Object.freeze(['benelli-tnt125',2018]),
  Object.freeze(['bmw-f900r',2020]),
  Object.freeze(['bmw-g310gs',2021]),
  Object.freeze(['bmw-g310r',2021]),
  Object.freeze(['bmw-m1000rr',2023]),
  Object.freeze(['bmw-r1300gs',2024]),
  Object.freeze(['bmw-s1000r',2021]),
  Object.freeze(['bmw-s1000rr',2024]),
  Object.freeze(['cfmoto-250nk',2022]),
  Object.freeze(['cfmoto-250sr',2022]),
  Object.freeze(['cfmoto-450nk',2023]),
  Object.freeze(['cfmoto-450sr',2023]),
  Object.freeze(['cfmoto-650nk',2021]),
  Object.freeze(['cfmoto-675srr',2025]),
  Object.freeze(['cfmoto-800nk',2023]),
  Object.freeze(['ducati-diavel',2023]),
  Object.freeze(['ducati-monster',2021]),
  Object.freeze(['ducati-multistrada',2021]),
  Object.freeze(['ducati-panigale-v2',2020]),
  Object.freeze(['ducati-panigale-v4',2022]),
  Object.freeze(['ducati-streetfighter-v4',2020]),
  Object.freeze(['harley-iron883',2016]),
  Object.freeze(['harley-sportster-s',2021]),
  Object.freeze(['honda-adv350',2022]),
  Object.freeze(['honda-africa-twin',2020]),
  Object.freeze(['honda-cb125f',2016]),
  Object.freeze(['honda-cb125f',2021]),
  Object.freeze(['honda-cb125r',2021]),
  Object.freeze(['honda-cb250r',2018]),
  Object.freeze(['honda-cb650r',2019]),
  Object.freeze(['honda-cbr1000rr-r',2020]),
  Object.freeze(['honda-cbr125r',2011]),
  Object.freeze(['honda-cbr250r',2011]),
  Object.freeze(['honda-cbr600rr',2024]),
  Object.freeze(['honda-cbr650r',2019]),
  Object.freeze(['honda-forza250',2018]),
  Object.freeze(['honda-nc750x',2021]),
  Object.freeze(['honda-pcx125',2021]),
  Object.freeze(['honda-pcx125',2025]),
  Object.freeze(['kawasaki-ninja-h2',2024]),
  Object.freeze(['kawasaki-ninja250',2013]),
  Object.freeze(['kawasaki-ninja400',2018]),
  Object.freeze(['kawasaki-ninja650',2020]),
  Object.freeze(['kawasaki-z1000',2014]),
  Object.freeze(['kawasaki-z125',2019]),
  Object.freeze(['kawasaki-z400',2019]),
  Object.freeze(['kawasaki-z650',2020]),
  Object.freeze(['kawasaki-z900',2017]),
  Object.freeze(['kawasaki-z900',2020]),
  Object.freeze(['kawasaki-z900',2025]),
  Object.freeze(['kawasaki-zx10r',2021]),
  Object.freeze(['kawasaki-zx6r',2024]),
  Object.freeze(['ktm-duke125',2017]),
  Object.freeze(['ktm-duke200',2020]),
  Object.freeze(['ktm-duke250',2017]),
  Object.freeze(['ktm-duke390',2017]),
  Object.freeze(['ktm-duke390',2023]),
  Object.freeze(['ktm-duke790',2018]),
  Object.freeze(['ktm-duke890',2021]),
  Object.freeze(['ktm-duke990',2024]),
  Object.freeze(['ktm-rc125',2017]),
  Object.freeze(['ktm-rc390',2022]),
  Object.freeze(['ktm-super-duke1290',2020]),
  Object.freeze(['kuba-bluebird125',2022]),
  Object.freeze(['mondial-drift-l',2016]),
  Object.freeze(['mondial-uag125',2015]),
  Object.freeze(['rks-arome125',2021]),
  Object.freeze(['rks-freccia150',2022]),
  Object.freeze(['royal-enfield-classic350',2021]),
  Object.freeze(['royal-enfield-himalayan450',2024]),
  Object.freeze(['suzuki-gn125',2005]),
  Object.freeze(['suzuki-gsxr1000',2017]),
  Object.freeze(['suzuki-gsxr125',2017]),
  Object.freeze(['suzuki-gsxr600',2011]),
  Object.freeze(['suzuki-gsxr750',2011]),
  Object.freeze(['suzuki-gsxs750',2017]),
  Object.freeze(['suzuki-hayabusa',2024]),
  Object.freeze(['suzuki-vstrom650',2017]),
  Object.freeze(['triumph-street-triple765',2023]),
  Object.freeze(['triumph-trident660',2021]),
  Object.freeze(['tvs-apache-rtr160',2016]),
  Object.freeze(['vespa-primavera125',2021]),
  Object.freeze(['vespa-primavera125',2024]),
  Object.freeze(['yamaha-delight125',2018]),
  Object.freeze(['yamaha-mt03',2020]),
  Object.freeze(['yamaha-mt07',2014]),
  Object.freeze(['yamaha-mt07',2018]),
  Object.freeze(['yamaha-mt07',2021]),
  Object.freeze(['yamaha-mt07',2025]),
  Object.freeze(['yamaha-mt09',2021]),
  Object.freeze(['yamaha-mt09',2024]),
  Object.freeze(['yamaha-mt10',2022]),
  Object.freeze(['yamaha-mt125',2020]),
  Object.freeze(['yamaha-mt25',2016]),
  Object.freeze(['yamaha-mt25',2020]),
  Object.freeze(['yamaha-mt25',2025]),
  Object.freeze(['yamaha-r1',2020]),
  Object.freeze(['yamaha-r125',2023]),
  Object.freeze(['yamaha-r25',2015]),
  Object.freeze(['yamaha-r25',2019]),
  Object.freeze(['yamaha-r25',2025]),
  Object.freeze(['yamaha-r3',2019]),
  Object.freeze(['yamaha-r6',2017]),
  Object.freeze(['yamaha-r7',2022]),
  Object.freeze(['yamaha-tenere700',2019]),
  Object.freeze(['yamaha-tmax560',2020]),
  Object.freeze(['yamaha-tracer9',2021]),
  Object.freeze(['yamaha-xmax250',2018]),
  Object.freeze(['yamaha-ybr125',2009]),
]);

const stems = new Set(pilotModelYears.map(([id,year])=>`${id}-${year}`));

export function pilotSpriteFor(modelId,year) {
  if (!Number.isInteger(year)) return null;
  const token = `${modelId}-${year}`;
  if (!stems.has(token)) return null;
  const stem = `2d-pilot/${token}`;
  return {base:`${stem}.webp`,mask:`${stem}-mask.webp`};
}

// Turkish catalogue matches and supporting sources are recorded in docs/v0211-turkiye-2d.md.
const turkishPilotRanges = [
  ['ducati-diavel',2024,2025,2023],
  ['ducati-panigale-v2',2024,2024,2020],
  ['honda-adv350',2024,2024,2022],
  ['honda-africa-twin',2023,2023,2020],
  ['honda-cb250r',2019,2020,2018],
  ['honda-cb650r',2020,2020,2019],
  ['honda-cbr125r',2012,2017,2011],
  ['honda-cbr250r',2012,2013,2011],
  ['honda-cbr650r',2020,2020,2019],
  ['honda-forza250',2019,2020,2018],
  ['honda-nc750x',2023,2024,2021],
  ['suzuki-hayabusa',2022,2023,2024],
  ['triumph-street-triple765',2024,2025,2023],
  ['triumph-trident660',2024,2024,2021],
  ['yamaha-mt03',2022,2024,2020],
  ['yamaha-mt10',2023,2024,2022],
  ['yamaha-mt125',2021,2024,2020],
  ['yamaha-mt125',2025,2025,2020],
  ['yamaha-r1',2022,2022,2020],
  ['yamaha-r1',2024,2024,2020],
  ['yamaha-r6',2018,2020,2017],
  ['yamaha-r7',2024,2024,2022],
  ['yamaha-tenere700',2020,2023,2019],
  ['yamaha-tracer9',2023,2024,2021],
  ['yamaha-xmax250',2019,2022,2018],
];

// Keep the approved drawing for its own year. Only borrow a drawing from
// an explicitly documented generation with a single approved source year.
export function displayPilotSpriteFor(modelId,year) {
  if (!Number.isInteger(year)) return null;
  const exact = pilotSpriteFor(modelId,year);
  if (exact) return exact;
  const generation = generationFor(modelId,year);
  if (generation) {
    const matches = pilotModelYears.filter(([id,sourceYear])=>id===modelId
      && sourceYear>=generation.firstYear && sourceYear<=generation.lastYear);
    if (matches.length===1) return pilotSpriteFor(modelId,matches[0][1]);
  }
  const local = turkishPilotRanges.find(([id,first,last])=>id===modelId && year>=first && year<=last);
  return local ? pilotSpriteFor(modelId,local[3]) : null;
}
