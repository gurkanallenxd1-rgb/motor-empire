import test from 'node:test';
import assert from 'node:assert/strict';
import { applyPaint, paintFor, spriteFor, spriteKey } from './sprite.mjs?v=0.26-561';

import { generationFor } from './generations.mjs?v=0.26-561';

const approved = {
  modelId:'yamaha-mt25', firstYear:2022,lastYear:2024,base:'mt25.webp',mask:'mt25-mask.webp',
  source:'https://example.test/source',author:'Test',license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',
};

test('selects only an unambiguous licensed model and year with its own mask',()=>{
  assert.equal(spriteFor({name:'Yamaha MT-25',year:2023},[approved]),approved);
  for(const bike of [{name:'Yamaha MT-07',year:2023},{name:'Yamaha MT-25',year:2021},{name:'Yamaha MT-25',year:'2023'}]){
    assert.equal(spriteFor(bike,[approved]),null);
  }
  const bike={name:'Yamaha MT-25',year:2023};
  assert.equal(spriteFor(bike,[approved,approved]),null);
  assert.equal(spriteFor(bike,[{...approved,licenseUrl:''}]),null);
  assert.equal(spriteFor(bike,[{...approved,mask:approved.base}]),null);
  assert.equal(spriteFor(bike,[{...approved,base:'../other.webp'}]),null);
});

test('paint preserves unmasked metal, tires and the base alpha channel',()=>{
  const original=[128,128,128,255, 40,45,50,255, 200,205,210,255, 30,30,30,0, 80,90,100,140];
  const pixels=new Uint8ClampedArray(original);
  const mask=new Uint8ClampedArray([0,0,0,255, 0,0,0,0, 0,0,0,0, 0,0,0,255, 0,0,0,128]);
  applyPaint(pixels,mask,'#ff0000');
  assert.deepEqual([...pixels.slice(0,4)],[255,1,1,255]);
  assert.deepEqual([...pixels.slice(4,16)],original.slice(4,16));
  assert.equal(pixels[19],140);
  assert.ok(pixels[16]>original[16]&&pixels[17]<original[17]);
});

test('separate paint channels colour only their own surfaces and retain unmasked pixels',()=>{
  const colors = new Uint8ClampedArray([128,128,128,255,128,128,128,255,44,59,72,255]);
  const mask = new Uint8ClampedArray([255,0,0,255,0,255,0,255,0,0,0,255]);
  applyPaint(colors,mask,'#ff0000',0);
  applyPaint(colors,mask,'#0000ff',1);
  assert.deepEqual([...colors],[255,1,1,255,1,1,255,255,44,59,72,255]);
});

test('factory variants and retained paint contribute to the same sprite identity across contexts',()=>{
  const early = {name:'Yamaha MT-09',year:2021,color:'#3564ba'};
  const newer = {...early,year:2024};
  assert.notDeepEqual(generationFor('yamaha-mt09',2021).rect,generationFor('yamaha-mt09',2024).rect);
  assert.notEqual(spriteKey(early),spriteKey(newer));
  assert.equal(generationFor('yamaha-mt09','2024'),null);
  assert.equal(generationFor('yamaha-mt09',2017),null);
  assert.deepEqual(paintFor({...early,color:'#bf5014',paintAccent:'#113377'}),{color:'#bf5014',accent:'#113377'});
  assert.notEqual(spriteKey({...early,paintAccent:'#113377'}),spriteKey(early));
  assert.equal(spriteKey({...early,stage:'repairing',spent:41900}),spriteKey(early));
});

test('each catalog model, production year and palette maps to an existing model-specific image',async()=>{
  const {existsSync} = await import('node:fs');
  const {catalog,paintOptions} = await import('./bikes.mjs?v=0.26-561');
  const {atlasFor,legacySprite} = await import('./model-atlas.mjs?v=0.26-561');
  const occupied = new Map();
  for (const model of catalog) for (let year=model.firstYear;year<=model.lastYear;year++) {
    const palette = paintOptions(model,year);
    assert.ok(palette.length && palette.every(paint=>/^#[a-f0-9]{6}$/i.test(paint?.hex)),model.id+' '+year);
    const art = generationFor(model.id,year) ?? atlasFor(model.id) ?? (legacySprite(model.id) && {
      base:`models/${model.id}.webp`,mask:`model-masks/${model.id}.webp`,
    });
    assert.ok(art,model.id+' '+year);
    for (const path of [art.base,art.mask]) assert.ok(existsSync(new URL('./assets/'+path,import.meta.url)),path);
    const key = JSON.stringify([art.base,art.rect]);
    assert.ok(!occupied.has(key) || occupied.get(key)===model.id,'Duplicate source assignment: '+model.id);
    occupied.set(key,model.id);
  }
  assert.notEqual(spriteKey({name:'Vespa Primavera 125',year:2023}),spriteKey({name:'Vespa Primavera 125',year:2024}));
});

test('adding the Easter egg cannot shift packed models into their neighbours’ cells',async()=>{
  const {atlasFor} = await import('./model-atlas.mjs?v=0.26-561');
  const firstAfterEasterEgg = atlasFor('ktm-rc125');
  assert.equal(firstAfterEasterEgg.base,'expanded/pack-08.webp');
  assert.deepEqual(firstAfterEasterEgg.rect,[0,0,320,248]);
  assert.deepEqual(atlasFor('harley-sportster-s').rect,[320,248,320,248]);
  assert.deepEqual(atlasFor('vespa-primavera125').rect,[640,248,320,248]);
  assert.equal(atlasFor('ktm-super-duke1390'),null);
});

test('2D pilot uses the exact reviewed model years and keeps other years on existing assets',async()=>{
  const {pilotSpriteFor} = await import('./sprite-pilot.mjs?v=0.26-561');
  const models = [
    ['yamaha-mt07',2025], ['yamaha-mt09',2024], ['bmw-s1000rr',2024],
    ['suzuki-hayabusa',2024], ['kawasaki-ninja-h2',2024],
  ];
  for (const [id,year] of models) {
    assert.deepEqual(pilotSpriteFor(id,year),{
      base:`2d-pilot/${id}-${year}.webp`,mask:`2d-pilot/${id}-${year}-mask.webp`,
    });
    assert.equal(pilotSpriteFor(id,year-1),null);
    assert.equal(pilotSpriteFor(id,year+1),null);
  }
  assert.equal(pilotSpriteFor('ktm-super-duke1390',2024),null);
});

test('pilot finishes retain racing red saturation and black H2 highlights on painted panels',async()=>{
  const {applyPilotPaint} = await import('./sprite-display.mjs?v=0.26-561');
  const source = [249,249,249,255, 128,128,128,255, 42,47,51,255, 240,240,240,0];
  const mask = new Uint8ClampedArray([255,0,0,255, 255,0,0,255, 0,0,0,255, 255,0,0,255]);
  const red = new Uint8ClampedArray(source);
  applyPilotPaint(red,mask,'#c93838','2d-pilot/bmw-s1000rr-2024.webp');
  assert.ok(red[0]>235 && red[1]<82 && red[2]<80);
  assert.deepEqual([...red.slice(8)],source.slice(8));
  const black = new Uint8ClampedArray(source);
  applyPilotPaint(black,mask,'#383a40','2d-pilot/kawasaki-ninja-h2-2024.webp');
  assert.ok(black[0]>black[4] && black[2]<135);
  assert.deepEqual([...black.slice(8)],source.slice(8));
});

test('each 2D drawing is assigned to a catalogue model year and fits the mobile asset budget',async()=>{
  const {stat} = await import('node:fs/promises');
  const {catalog} = await import('./bikes.mjs?v=0.26-561');
  const {pilotModelYears,pilotSpriteFor} = await import('./sprite-pilot.mjs?v=0.26-561');
  const entries = new Set();
  for (const [id,year] of pilotModelYears) {
    const model = catalog.find(item=>item.id===id);
    assert.ok(model && model.firstYear<=year && model.lastYear>=year,`${id} ${year}`);
    const {base,mask} = pilotSpriteFor(id,year);
    assert.ok(!entries.has(base),base);
    entries.add(base);
    const sizes = await Promise.all([base,mask].map(path=>stat(new URL('./assets/'+path,import.meta.url))));
    assert.ok(sizes.reduce((total,file)=>total+file.size,0)<=140*1024,base);
  }
});

test('Duke 390 retains independent primary and secondary factory paint areas',async()=>{
  const {applyPilotPaint} = await import('./sprite-display.mjs?v=0.26-561');
  const pixels = new Uint8ClampedArray([128,128,128,255,128,128,128,255,40,43,48,255]);
  const mask = new Uint8ClampedArray([255,0,0,255,0,0,255,255,0,0,0,255]);
  applyPilotPaint(pixels,mask,'#e86920','2d-pilot/ktm-duke390-2023.webp','#526279');
  assert.ok(pixels[0]>pixels[2] && pixels[6]>pixels[4]);
  assert.deepEqual([...pixels.slice(8)], [40,43,48,255]);
});

test('v0.21.1 preserves prior artwork and extends coverage only to verified model years and variants',async()=>{
  const {catalog} = await import('./bikes.mjs?v=0.26-561');
  const {displayPilotSpriteFor,pilotModelYears,pilotSpriteFor} = await import('./sprite-pilot.mjs?v=0.26-561');
  const expected = [
    ['honda-cb125f',2017,2020,2016], ['honda-cb125f',2022,2024,2021],
    ['honda-pcx125',2022,2024,2021], ['kawasaki-z900',2018,2019,2017],
    ['kawasaki-z900',2021,2024,2020], ['ktm-duke390',2018,2022,2017],
    ['vespa-primavera125',2022,2023,2021], ['yamaha-mt07',2015,2017,2014],
    ['yamaha-mt07',2019,2020,2018], ['yamaha-mt07',2022,2024,2021],
    ['yamaha-mt09',2022,2023,2021], ['yamaha-mt09',2025,2025,2024],
    ['yamaha-mt25',2017,2019,2016], ['yamaha-mt25',2021,2024,2020],
    ['yamaha-r25',2016,2018,2015], ['yamaha-r25',2020,2024,2019],
    ['honda-cbr250r',2014,2016,2014], ['bajaj-pulsar-ns200',2023,2023,2023],
    ['bajaj-pulsar-ns200',2024,2025,2024], ['honda-forza250',2023,2025,2023],
    ['yamaha-tmax560',2022,2024,2022],
    ['honda-forza250',2021,2022,2021], ['tvs-apache-rtr160',2022,2024,2022],
    ['yamaha-delight125',2021,2025,2021],
    ['honda-cb250r',2022,2024,2022], ['honda-cb650r',2021,2023,2021],
    ['honda-cbr650r',2021,2023,2021], ['ktm-duke250',2022,2023,2022],
    ['yamaha-ybr125',2011,2017,2012],
    ['bajaj-dominar400',2023,2025,2023], ['bajaj-pulsar-ns200',2017,2022,2022],
    ['mondial-drift-l',2019,2023,2020],
  ];
  const mapped = new Map();
  for (const [id,first,last,source] of expected)
    for (let year=first;year<=last;year++) mapped.set(`${id}:${year}`,source);
  assert.equal(mapped.size,103);
  const verifiedRanges = [
    ['benelli-tnt125',2019,2024,2018],
    ['harley-sportster-s',2022,2024,2021],
    ['ktm-duke250',2018,2021,2017],
    ['harley-iron883',2018,2022,2017],
    ['bmw-g310gs',2022,2024,2021],
    ['bmw-g310r',2022,2024,2021],
    ['kawasaki-ninja250',2014,2017,2013],
    ['kawasaki-z125',2020,2024,2019],
    ['suzuki-gsxs750',2018,2021,2017],
    ['bajaj-dominar400',2020,2021,2019],
    ['bajaj-pulsar-ns200',2016,2016,2015],
    ['aprilia-rs660',2022,2023,2021],
    ['aprilia-rs660',2024,2024,2021],
    ['bmw-f900r',2021,2024,2020],
    ['bmw-m1000rr',2024,2024,2023],
    ['bmw-r1300gs',2025,2025,2024],
    ['bmw-s1000r',2022,2024,2021],
    ['ducati-multistrada',2022,2024,2021],
    ['royal-enfield-himalayan450',2025,2025,2024],
    ['bmw-s1000rr',2023,2023,2024],
    ['ducati-diavel',2024,2025,2023],
    ['ducati-monster',2022,2024,2021],
    ['ducati-panigale-v2',2021,2023,2020],
    ['ducati-panigale-v2',2024,2024,2020],
    ['ducati-panigale-v4',2023,2024,2022],
    ['ducati-streetfighter-v4',2021,2022,2020],
    ['honda-adv350',2023,2023,2022],
    ['honda-adv350',2024,2024,2022],
    ['honda-africa-twin',2021,2022,2020],
    ['honda-africa-twin',2023,2023,2020],
    ['honda-cb250r',2019,2020,2018],
    ['honda-cb250r',2021,2021,2018],
    ['honda-cb650r',2020,2020,2019],
    ['honda-cbr125r',2012,2017,2011],
    ['honda-cbr600rr',2025,2025,2024],
    ['honda-cbr250r',2012,2013,2011],
    ['honda-cbr650r',2020,2020,2019],
    ['honda-forza250',2019,2020,2018],
    ['honda-nc750x',2022,2022,2021],
    ['honda-nc750x',2023,2024,2021],
    ['kawasaki-ninja400',2019,2023,2018],
    ['kawasaki-zx10r',2022,2024,2021],
    ['kawasaki-zx6r',2025,2025,2024],
    ['ktm-duke125',2018,2023,2017],
    ['ktm-duke790',2019,2020,2018],
    ['ktm-duke890',2022,2022,2021],
    ['ktm-rc125',2018,2020,2017],
    ['ktm-rc390',2023,2024,2022],
    ['suzuki-gsxr125',2018,2021,2017],
    ['suzuki-gsxr600',2012,2017,2011],
    ['suzuki-gsxr750',2012,2017,2011],
    ['suzuki-hayabusa',2021,2023,2024],
    ['yamaha-ybr125',2010,2010,2012],
    ['tvs-apache-rtr160',2017,2019,2016],
    ['tvs-apache-rtr160',2021,2021,2020],
    ['yamaha-delight125',2019,2020,2018],
    ['bajaj-dominar400',2022,2022,2023],
    ['suzuki-vstrom650',2018,2024,2017],
    ['aprilia-rs125',2022,2024,2021],
    ['aprilia-tuono660',2022,2024,2021],
    ['triumph-street-triple765',2024,2025,2023],
    ['triumph-trident660',2022,2022,2021],
    ['triumph-trident660',2023,2023,2021],
    ['triumph-trident660',2024,2024,2021],
    ['yamaha-mt03',2021,2021,2020],
    ['yamaha-mt03',2022,2024,2020],
    ['yamaha-mt10',2023,2025,2022],
    ['yamaha-mt125',2021,2024,2020],
    ['yamaha-mt125',2025,2025,2020],
    ['yamaha-r1',2021,2021,2020],
    ['yamaha-r1',2022,2022,2020],
    ['yamaha-r1',2023,2023,2020],
    ['yamaha-r1',2024,2024,2020],
    ['yamaha-r125',2024,2025,2023],
    ['yamaha-r3',2020,2024,2019],
    ['cfmoto-250nk',2023,2025,2022],
    ['cfmoto-650nk',2022,2023,2021],
    ['cfmoto-250sr',2024,2025,2023],
    ['cfmoto-450nk',2024,2025,2023],
    ['cfmoto-450sr',2025,2025,2024],
    ['cfmoto-800nk',2024,2025,2023],
    ['honda-cb125r',2022,2023,2021],
    ['honda-cb125r',2025,2025,2024],
    ['yamaha-r6',2018,2020,2017],
    ['yamaha-r7',2023,2023,2022],
    ['yamaha-r7',2024,2024,2022],
    ['yamaha-r7',2025,2025,2022],
    ['yamaha-tenere700',2020,2023,2019],
    ['yamaha-tmax560',2021,2021,2020],
    ['yamaha-tracer9',2022,2022,2021],
    ['yamaha-tracer9',2023,2024,2021],
    ['yamaha-xmax250',2019,2022,2018],
    ['kawasaki-z1000',2015,2020,2014],
    ['kawasaki-z650',2021,2024,2020],
    ['kawasaki-ninja650',2021,2024,2020],
    ['suzuki-gsxr1000',2018,2018,2017],
    ['suzuki-gsxr1000',2020,2022,2019],
    ['kawasaki-ninja-h2',2019,2023,2024],
    ['suzuki-gn125',2006,2018,2005],
    ['ktm-duke200',2021,2024,2020],
    ['kawasaki-z400',2020,2023,2019],
    ['ktm-super-duke1290',2021,2023,2020],
    ['honda-cbr1000rr-r',2021,2021,2022],
    ['honda-cbr1000rr-r',2023,2023,2022],
    ['rks-arome125',2023,2024,2021],
    ['rks-freccia150',2023,2025,2022],
    ['royal-enfield-classic350',2022,2023,2021],
    ['rks-arome125',2022,2022,2021],
    ['rks-arome125',2025,2025,2021],
    ['mondial-uag125',2016,2022,2015],
    ['mondial-drift-l',2017,2018,2020],
    ['kuba-bluebird125',2023,2025,2022],
    ['ktm-duke890',2023,2023,2021],
    ['ktm-duke990',2025,2025,2024],
    ['ktm-rc125',2021,2021,2017],
  ];
  for (const [id,first,last,source] of verifiedRanges)
    for (let year=first;year<=last;year++) {
      const key = `${id}:${year}`;
      assert.equal(mapped.has(key),false,key);
      assert.equal(pilotSpriteFor(id,year),null,key);
      assert.ok(pilotSpriteFor(id,source),key);
      mapped.set(key,source);
    }
  assert.equal(mapped.size,394);
  assert.equal(pilotModelYears.length,140);
  let checked=0;
  for (const model of catalog)
    for (let year=model.firstYear;year<=model.lastYear;year++) {
      const original = mapped.get(`${model.id}:${year}`) ?? year;
      assert.deepEqual(displayPilotSpriteFor(model.id,year),pilotSpriteFor(model.id,original),`${model.id} ${year}`);
      checked++;
    }
  assert.equal(checked,520);
});
