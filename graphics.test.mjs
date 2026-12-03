import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdir,readFile } from 'node:fs/promises';
import test from 'node:test';
import { DEFAULT_GRAPHICS,GRAPHICS_KEY,QUALITY,graphicsOptions,initialQuality,prototypeAllowed,
  qualityProfile,readGraphics,worldBays,writeGraphics } from './graphics/config.mjs';
import { MOTORCYCLE_3D,motorcycleAsset } from './graphics/registry.mjs';
import { loadGame,newGame,STORAGE_KEY } from './game.mjs';
import { catalog } from './bikes.mjs';

test('3D is opt-in, respects only ten bays and saves its settings separately',()=>{
  const seed=newGame();
  const game=JSON.stringify(seed);
  const storage=new Map([[STORAGE_KEY,game]]);
  const port={getItem:name=>storage.get(name) ?? null,setItem:(name,value)=>storage.set(name,value)};
  assert.deepEqual(readGraphics(port),DEFAULT_GRAPHICS);
  writeGraphics(port,{mode:'3d',quality:'ultra',fps:30,meter:true});
  const settings = readGraphics(port);
  assert.equal(settings.quality,'ultra');
  assert.equal(settings.fps,30);
  assert.equal(settings.meter,true);
  assert.ok(storage.has(GRAPHICS_KEY));
  assert.equal(storage.get(STORAGE_KEY),game);
  assert.deepEqual(loadGame(port),seed);
  assert.deepEqual([2,5,10,20,40].map(capacity=>prototypeAllowed(settings,capacity)),[false,false,true,false,false]);
  assert.equal(worldBays.length,10);
  assert.equal(new Set(worldBays.map(value=>value.join(','))).size,10);
  assert.deepEqual(readGraphics({getItem(){throw Error('Quota');}}),DEFAULT_GRAPHICS);
});

test('automatic and explicit profiles have bounded backing size, shadows and LOD',()=>{
  assert.equal(initialQuality({memory:2,cores:8}),'low');
  assert.equal(initialQuality({cores:8}),'medium');
  const normalized=graphicsOptions({quality:'high',shadows:'off',reflections:'low',resolution:'high',fps:120});
  assert.equal(normalized.fps,60);
  assert.deepEqual(qualityProfile(normalized),{...QUALITY.high,name:'high',shadow:0,reflection:.25,dpr:2});
  assert.equal(qualityProfile(graphicsOptions(),'low').lod,5);
});

test('target model mappings verify catalog IDs and never substitute an unlicensed model',()=>{
  assert.equal(MOTORCYCLE_3D.length,3);
  for (const row of MOTORCYCLE_3D) {
    const item=catalog.find(item=>item.id===row.id);
    assert.ok(item.firstYear<=row.year && item.lastYear>=row.year);
    assert.equal(motorcycleAsset(row.id,row.year,row.colors[0],row.accent),null);
  }
  assert.equal(motorcycleAsset('unrelated',2024,'#292b2e'),null);
});

test('the new body drawings preserve every previously approved mapping and cover only verified matching years',async()=>{
  const baseline=JSON.parse(await readFile(new URL('./docs/v0211-approved-2d-map.json',import.meta.url),'utf8'));
  const {displayPilotSpriteFor,pilotModelYears}=await import('./sprite-pilot.mjs');
  const changedYears=new Set([
    'honda-cbr250r:2014','honda-cbr250r:2015','honda-cbr250r:2016',
    'bajaj-pulsar-ns200:2023','bajaj-pulsar-ns200:2024','bajaj-pulsar-ns200:2025',
    'honda-forza250:2023','honda-forza250:2024','honda-forza250:2025',
    'yamaha-tmax560:2022','yamaha-tmax560:2023','yamaha-tmax560:2024',
  ]);
  assert.equal(baseline.count,282);
  for(const mapping of baseline.mappings){
    if(changedYears.has(`${mapping.id}:${mapping.year}`))continue;
    assert.deepEqual(displayPilotSpriteFor(mapping.id,mapping.year),{
      base:mapping.base,mask:mapping.mask,
    },`${mapping.id} ${mapping.year}`);
  }
  for(const [id,first,last,sourceYear] of [
    ['honda-cbr250r',2014,2016,2014],
    ['bajaj-pulsar-ns200',2023,2023,2023],
    ['bajaj-pulsar-ns200',2024,2025,2024],
    ['honda-forza250',2023,2025,2023],
    ['yamaha-tmax560',2022,2024,2022],
  ]){
    for(let year=first;year<=last;year++)assert.equal(
      displayPilotSpriteFor(id,year)?.base,`2d-pilot/${id}-${sourceYear}.webp`,`${id} ${year}`);
  }
  for(const [id,year] of [
    ['honda-cbr250r',2014],['bajaj-pulsar-ns200',2023],['bajaj-pulsar-ns200',2024],
    ['honda-forza250',2023],['yamaha-tmax560',2022],
  ])assert.ok(pilotModelYears.some(entry=>entry[0]===id&&entry[1]===year),`${id} ${year}`);
  const group7 = JSON.parse(await readFile(new URL('./docs/v0211-group-7-approved-2d-map.json',import.meta.url),'utf8'));
  assert.equal(group7.length,294);
  const group8 = JSON.parse(await readFile(new URL('./docs/v0211-group-8-approved-2d-map.json',import.meta.url),'utf8'));
  assert.equal(group8.length,305);
  const group9 = JSON.parse(await readFile(new URL('./docs/v0211-group-9-approved-2d-map.json',import.meta.url),'utf8'));
  assert.equal(group9.length,323);
  const group10 = JSON.parse(await readFile(new URL('./docs/v0211-group-10-approved-2d-map.json',import.meta.url),'utf8'));
  assert.equal(group10.length,341);
  const group11 = JSON.parse(await readFile(new URL('./docs/v0211-group-11-approved-2d-map.json',import.meta.url),'utf8'));
  assert.equal(group11.length,360);
  const group12 = JSON.parse(await readFile(new URL('./docs/v0211-group-12-approved-2d-map.json',import.meta.url),'utf8'));
  assert.equal(group12.length,368);
  const group13 = JSON.parse(await readFile(new URL('./docs/v0211-group-13-approved-2d-map.json',import.meta.url),'utf8'));
  assert.equal(group13.length,388);
  const group14 = JSON.parse(await readFile(new URL('./docs/v0211-group-14-approved-2d-map.json',import.meta.url),'utf8'));
  assert.equal(group14.length,415);
  const group15 = JSON.parse(await readFile(new URL('./docs/v0211-group-15-approved-2d-map.json',import.meta.url),'utf8'));
  assert.equal(group15.length,434);
  const group16 = [
    ...[2017,2018,2019,2020,2021,2022].map(year=>['harley-iron883',year,2017]),
    ...[2022,2023,2024].map(year=>['harley-sportster-s',year,2021]),
    ...[2019,2020,2021,2022,2023,2024].map(year=>['benelli-tnt125',year,2018]),
    ...[2018,2019,2020,2021].map(year=>['ktm-duke250',year,2017]),
    ...[2019,2020,2021].map(year=>['suzuki-gsxr125',year,2017]),
  ];
  const group16Baseline = JSON.parse(await readFile(new URL('./docs/v0211-group-16-approved-2d-map.json',import.meta.url),'utf8'));
  assert.equal(group16Baseline.length,456);
  const group17 = [
    ['rks-arome125',2023,2021],
    ['rks-freccia150',2024,2022],
    ['royal-enfield-classic350',2022,2021],
    ['royal-enfield-classic350',2023,2021],
    ['royal-enfield-classic350',2024,2024],
  ];
  for (const [id,year,sourceYear] of [...group7,...group8,...group9,...group10,...group11,...group12,...group13,...group14,...group15,...group16,...group16Baseline,...group17]) {
    const stem = `2d-pilot/${id}-${sourceYear}`;
    assert.deepEqual(displayPilotSpriteFor(id,year),{base:`${stem}.webp`,mask:`${stem}-mask.webp`},`${id} ${year}`);
  }
  for (const [id,years] of [
    ['mondial-uag125',[2016,2017,2018,2019,2020,2021,2022]],
    ['rks-arome125',[2022,2024,2025]],
    ['rks-freccia150',[2023,2025]],
    ['kuba-bluebird125',[2023,2024,2025]],
  ]) {
    for (const year of years) assert.equal(displayPilotSpriteFor(id,year),null,`${id} ${year}`);
  }
  assert.equal(catalog.flatMap(model=>Array.from({length:model.lastYear-model.firstYear+1},(_,index)=>
    displayPilotSpriteFor(model.id,model.firstYear+index))).filter(Boolean).length,461);
});

test('original 2D catalogue and every previously tracked graphic asset match the v0.16.1 SHA-256 baseline',async()=>{
  const manifest=JSON.parse(await readFile(new URL('./docs/graphics-catalog-baseline.json',import.meta.url),'utf8'));
  async function entries(prefix) {
    const files=await readdir(new URL('./'+prefix,import.meta.url),{withFileTypes:true});
    const nested=await Promise.all(files.filter(file=>file.name!=='3d').map(file=>
      file.isDirectory() ? entries(prefix+'/'+file.name) : [prefix+'/'+file.name]));
    return nested.flat();
  }
  const {pilotModelYears,pilotSpriteFor} = await import('./sprite-pilot.mjs');
  const allowed = pilotModelYears.flatMap(([modelId,year])=>Object.values(pilotSpriteFor(modelId,year)).map(path=>'assets/'+path));
  const protectedAssets = Object.keys(manifest.sha256).filter(name=>name.startsWith('assets/'));
  const auditPreview = 'assets/2d-preview/yamaha-tmax560-2025.webp';
  const previewBytes = await readFile(new URL('./'+auditPreview,import.meta.url));
  assert.equal(createHash('sha256').update(previewBytes).digest('hex'),
    'cda47ab09ec3f3b41edf0a300e0fa66f0d4d8f5abebceb787e2821ee1a0d62c4');
  assert.equal(pilotSpriteFor('yamaha-tmax560',2025),null);
  assert.equal(catalog.find(model=>model.id==='yamaha-tmax560').lastYear,2024);
  const exportPreview = 'assets/2d-preview/suzuki-gn125f-export.webp';
  assert.equal(pilotSpriteFor('suzuki-gn125',2017),null);
  assert.deepEqual((await entries('assets')).sort(),[...protectedAssets,...allowed,auditPreview,exportPreview,'assets/2d-preview/ktm-duke200-led-export.webp'].sort());
  for (const [name,digest] of Object.entries(manifest.sha256)) {
    // Stage 1 intentionally changes loader behavior; assets and catalog sources remain pinned.
    if (name==='sprite.mjs') continue;
    const file=await readFile(new URL('./'+name,import.meta.url));
    assert.equal(createHash('sha256').update(file).digest('hex'),digest,name);
  }
});

test('authored plinth is a self-contained metallic glTF 2.0 binary',async()=>{
  const bytes=await readFile(new URL('./assets/3d/models/showroom-plinth.glb',import.meta.url));
  assert.equal(bytes.toString('ascii',0,4),'glTF');
  assert.equal(bytes.readUInt32LE(4),2);
  assert.equal(bytes.readUInt32LE(8),bytes.length);
  const manifest=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
  assert.equal(manifest.meshes.length,3);
  assert.ok(manifest.materials.some(x=>x.pbrMetallicRoughness.metallicFactor>.5));
  assert.equal(manifest.buffers[0].uri,undefined);
});

test('garage cutaway hides camera-side walls across four sides but keeps far walls and high-view glazing',async()=>{
  const {cutaway,GARAGE_WALLS}=await import('./graphics/camera.mjs');
  const target={x:0,y:.2,z:0};
  for (const [name,wall] of Object.entries(GARAGE_WALLS)) {
    const eye={...target,[wall.axis]:wall.edge+wall.inside*2,y:5};
    assert.equal(cutaway(name,eye,target),true,name);
    assert.equal(cutaway(name,eye,target,true),true,name);
    assert.equal(cutaway(name,{...eye,y:12},target,true),false,name);
    assert.equal(cutaway(name,{...eye,[wall.axis]:-eye[wall.axis]},target),false,name);
  }
});

test('short one-finger taps select but drag, multi-touch, cancellation and long press do not',async()=>{
  const {tapGesture}=await import('./graphics/camera.mjs');
  const gesture=tapGesture();
  const p=(pointerId,type,timeStamp=0,clientX=40)=>({pointerId,type,timeStamp,clientX,clientY:25,button:0});
  gesture.down(p(1,'pointerdown'));
  assert.ok(gesture.up(p(1,'pointerup',160)));
  gesture.down(p(1,'pointerdown'));
  gesture.move(p(1,'pointermove',30,75));
  assert.equal(gesture.up(p(1,'pointerup',60)),false);
  gesture.down(p(1,'pointerdown'));
  gesture.down(p(2,'pointerdown',20,80));
  assert.equal(gesture.up(p(1,'pointerup',90)),false);
  assert.equal(gesture.up(p(2,'pointerup',100,80)),false);
  gesture.down(p(1,'pointerdown'));
  assert.equal(gesture.up(p(1,'pointerup',600)),false);
  gesture.down(p(1,'pointerdown'));
  assert.equal(gesture.up(p(1,'pointercancel',50)),false);
});

test('iOS selection and callout rules apply specifically to the WebGL canvas',async()=>{
  const css=await readFile(new URL('./style.css',import.meta.url),'utf8');
  const canvasRule=css.match(/\.graphics-canvas canvas\s*\{([^}]+)\}/)?.[1];
  assert.ok(canvasRule);
  for(const declaration of ['touch-action:none','user-select:none','-webkit-user-select:none','-webkit-touch-callout:none']) {
    assert.ok(canvasRule.includes(declaration),declaration);
  }
});
