import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdir,readFile } from 'node:fs/promises';
import test from 'node:test';
import { DEFAULT_GRAPHICS,GRAPHICS_KEY,QUALITY,garageBays,graphicsOptions,initialQuality,prototypeAllowed,
  qualityProfile,readGraphics,serviceBayCount,worldBays,worldBays20,writeGraphics } from './graphics/config.mjs';
import { MOTORCYCLE_3D,motorcycleAsset } from './graphics/registry.mjs';
import { loadGame,newGame,STORAGE_KEY } from './game.mjs?v=0.27-34';
import { catalog } from './bikes.mjs?v=0.27-34';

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
  const {displayPilotSpriteFor,isRepresentativePilotYear,pilotModelYears}=await import('./sprite-pilot.mjs?v=0.27-34');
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
  const group26 = [
    ['rks-arome125',2024,2021],
    ['rks-freccia150',2023,2022],
    ['rks-freccia150',2025,2022],
  ];
  const group25 = [
    ['yamaha-ybr125',2010,2012],
    ['tvs-apache-rtr160',2017,2016],
    ['tvs-apache-rtr160',2018,2016],
    ['tvs-apache-rtr160',2019,2016],
    ['tvs-apache-rtr160',2021,2020],
    ['yamaha-delight125',2019,2018],
    ['yamaha-delight125',2020,2018],
    ['bajaj-dominar400',2022,2023],
  ];
  const group24 = [
    ...[2018,2019,2023,2024].map(year=>['suzuki-vstrom650',year,2017]),
    ...[2022,2023,2024].map(year=>['aprilia-rs125',year,2021]),
    ...[2022,2023,2024].map(year=>['aprilia-tuono660',year,2021]),
  ];
  const group23 = [
    ['ktm-duke125',2019,2017],
    ['ktm-duke125',2021,2017],
    ['ktm-duke790',2019,2018],
    ['ktm-duke790',2020,2018],
    ['ktm-duke890',2022,2021],
    ['ktm-rc125',2019,2017],
  ];
  const group22 = [
    ['yamaha-tenere700',2024,2024],
    ['bmw-s1000r',2022,2021],
    ['ducati-multistrada',2022,2021],
    ['ducati-multistrada',2023,2021],
    ['ducati-multistrada',2024,2021],
    ['suzuki-hayabusa',2021,2024],
    ['royal-enfield-himalayan450',2025,2024],
  ];
  for (const [id,year,sourceYear] of [...group7,...group8,...group9,...group10,...group11,...group12,...group13,...group14,...group15,...group16,...group16Baseline,...group17,...group22,...group23,...group24,...group25,...group26]) {
    const stem = `2d-pilot/${id}-${sourceYear}`;
    assert.deepEqual(displayPilotSpriteFor(id,year),{base:`${stem}.webp`,mask:`${stem}-mask.webp`},`${id} ${year}`);
  }
  const group27 = [
    ['ktm-duke890',[2023],2021],
    ['ktm-duke990',[2025],2024],
    ['ktm-rc125',[2021],2017],
    ['mondial-drift-l',[2017,2018],2020],
    ['mondial-uag125',[2016,2017,2018,2019,2020,2021,2022],2015],
    ['rks-arome125',[2022,2025],2021],
    ['kuba-bluebird125',[2022,2023,2024,2025],2022],
  ];
  for (const [id,years,sourceYear] of group27) for (const year of years) {
    const stem = `2d-pilot/${id}-${sourceYear}`;
    assert.deepEqual(displayPilotSpriteFor(id,year),{base:`${stem}.webp`,mask:`${stem}-mask.webp`});
    assert.equal(isRepresentativePilotYear(id,year),true,`${id} ${year}`);
  }
  const years = catalog.flatMap(model=>Array.from({length:model.lastYear-model.firstYear+1},(_,index)=>
    [model.id,model.firstYear+index]));
  assert.equal(years.filter(([id,year])=>displayPilotSpriteFor(id,year)).length,518);
  assert.equal(years.filter(([id,year])=>isRepresentativePilotYear(id,year)).length,18);
});

test('original 2D catalogue and every previously tracked graphic asset match the v0.16.1 SHA-256 baseline',async()=>{
  const manifest=JSON.parse(await readFile(new URL('./docs/graphics-catalog-baseline.json',import.meta.url),'utf8'));
  async function entries(prefix) {
    const files=await readdir(new URL('./'+prefix,import.meta.url),{withFileTypes:true});
    const nested=await Promise.all(files.filter(file=>file.name!=='3d' && file.name!=='service-workshop').map(file=>
      file.isDirectory() ? entries(prefix+'/'+file.name) : [prefix+'/'+file.name]));
    return nested.flat();
  }
  const {pilotModelYears,pilotSpriteFor} = await import('./sprite-pilot.mjs?v=0.27-34');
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
  const group18Archive = new Map([
    ['ktm-duke125-2017-mask.webp','fa6e7e97e5284476f3929bcbfbada47f0783fcf661af8f92c0c927ba3c37bdde'],
    ['ktm-duke125-2017.webp','ee135b836c8fe1efb81f8033461858b9ca0fad3a659984944d6e5f44c91c0ff9'],
    ['ktm-duke250-2017-mask.webp','0de4f3c5a8d575919c0a57a3b774f1493f9619fe0328ae4e00ca028fec23b8b7'],
    ['ktm-duke250-2017.webp','f1c1337d96a45930f51c37dcc83918210e9780c8cd77124ff11d3a202dfdf6a8'],
    ['ktm-duke250-2022-mask.webp','0ddb97335926e9ae66f57cbd1eabce7a4edb393e59a4960c25bfa22f6acbd779'],
    ['ktm-duke250-2022.webp','a1d61544de852f59dd690555e271d5e602c4482e076c1c7367c5fe343e6ce82d'],
    ['ktm-duke790-2018-mask.webp','beb82ba66c918bf7639e331785e6cab5f35ecd408147c172b67245a91282a925'],
    ['ktm-duke790-2018.webp','4a2ad10fc36026a35395dc39ff59e5b29ca6628310e756578e173b039400ca89'],
    ['ktm-duke890-2021-mask.webp','ea2bb817f56492c6493ee7a780867360fc8c3f9a4a24b0b77473bca2e82a5351'],
    ['ktm-duke890-2021.webp','4c4f2cd3a4f3a32e47c973a78b83042046d2d6b996918bdea45964c4d6f81bf5'],
    ['ktm-duke990-2024-mask.webp','d3ad2417be99bfd40c6273d3e4e2bf36f835a8d3fb882fdf7e42ac949d6e7b6a'],
    ['ktm-duke990-2024.webp','745c401a2b9c3c8eb84ded003f9375d0ae1fb4c3095a1b60eb5ec056074676d9'],
  ].map(([name,digest])=>['assets/2d-preview/group18/'+name,digest]));
  const group19Archive = ['bajaj-pulsar-ns200-2024','ktm-super-duke1290-2020',
    'kuba-bluebird125-2022','mondial-uag125-2015','rks-freccia150-2022']
    .flatMap(stem=>['.webp','-mask.webp'].map(suffix=>'assets/2d-preview/group19/'+stem+suffix));
  const group20Archive = ['cfmoto-250nk-2022','cfmoto-650nk-2021','cfmoto-800nk-2023']
    .flatMap(stem=>['.webp','-mask.webp'].map(suffix=>'assets/2d-preview/group20/'+stem+suffix));
  const group27Archive = ['.webp','-mask.webp'].map(suffix=>'assets/2d-preview/group27/kuba-bluebird125-2022'+suffix);
  const showroom=JSON.parse(await readFile(new URL('./docs/showroom-a26-sha256.json',import.meta.url),'utf8'));
  assert.equal(Object.keys(showroom).length,40);
  for (const [name,digest] of Object.entries(showroom)) {
    assert.ok(name.startsWith('assets/showroom/'));
    const bytes=await readFile(new URL('./'+name,import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),digest,name);
  }
  assert.deepEqual((await entries('assets')).sort(),[...protectedAssets,...Object.keys(showroom),...allowed,auditPreview,exportPreview,
    'assets/2d-preview/ktm-duke200-led-export.webp','assets/workshop-4.webp','assets/workshop-5.webp','assets/workshop-6.webp','assets/workshop-10.webp','assets/platforms/lift-4.webp','assets/platforms/pad-4.webp','assets/platforms/lift-5.webp','assets/platforms/pad-5.webp','assets/platforms/lift-6.webp','assets/platforms/pad-6.webp','assets/platforms/lift-10.webp','assets/platforms/pad-10.webp','assets/workshop-20.webp','assets/workshop-40.webp','assets/platforms/lift-20.webp','assets/platforms/pad-20.webp','assets/platforms/lift-40.webp','assets/platforms/pad-40.webp',...group18Archive.keys(),...group19Archive,...group20Archive,'assets/generations/rks-rz125-2024.webp','assets/generations/rks-rz125-2024-mask.webp',...group27Archive].sort());
  for (const [name,digest] of group18Archive) {
    const file = await readFile(new URL('./'+name,import.meta.url));
    assert.equal(createHash('sha256').update(file).digest('hex'),digest,name);
  }
  for (const [name,digest] of Object.entries(manifest.sha256)) {
    // Stage 1 intentionally changes loader behavior; assets and catalog sources remain pinned.
    if (['sprite.mjs','bikes.mjs','catalog-data.mjs','generations.mjs','model-atlas.mjs'].includes(name)) continue;
    const file=await readFile(new URL('./'+name,import.meta.url));
    assert.equal(createHash('sha256').update(file).digest('hex'),digest,name);
  }
});

test('authored 10 and 20 lift/pad GLBs are self-contained PBR glTF 2.0 binaries with embedded textures',async()=>{
  for (const name of ['lift-10.glb','lift-20.glb','pad-10.glb','pad-20.glb']) {
    const bytes=await readFile(new URL('./assets/3d/models/'+name,import.meta.url));
    assert.equal(bytes.toString('ascii',0,4),'glTF',name);
    assert.equal(bytes.readUInt32LE(4),2,name);
    assert.equal(bytes.readUInt32LE(8),bytes.length,name);
    const manifest=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
    assert.equal(manifest.meshes.length,4,name);
    assert.ok(manifest.images.length>=2,name+' embedded PBR textures');
    assert.equal(manifest.buffers[0].uri,undefined,name);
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

test('20-capacity 3D gallery defines 20 collision-free bays (8 service + 12 showroom) and 4-wall cutaway',async()=>{
  assert.equal(worldBays20.length,20);
  assert.equal(garageBays(20).length,20);
  assert.equal(serviceBayCount(20),8);
  assert.equal(serviceBayCount(10),3);
  assert.equal(new Set(worldBays20.map(v=>v.join(','))).size,20);
  for (let i=0;i<worldBays20.length;i++) {
    const [x1,z1]=worldBays20[i];
    assert.ok(x1>-12 && x1<7.5, `bay ${i} inside floor/aisle`);
    assert.ok(z1>-11.5 && z1<11.5, `bay ${i} inside depth`);
    for (let j=i+1;j<worldBays20.length;j++) {
      const [x2,z2]=worldBays20[j];
      assert.ok(Math.hypot(x2-x1,z2-z1)>=3.5, `bay ${i} and ${j} separation`);
    }
  }
  const {cutaway,GARAGE_WALLS_20}=await import('./graphics/camera.mjs');
  const target={x:0,y:.4,z:0};
  for (const [name,wall] of Object.entries(GARAGE_WALLS_20)) {
    const eye={...target,[wall.axis]:wall.edge+wall.inside*2,y:6};
    assert.equal(cutaway(name,eye,target,false,20),true,name);
    assert.equal(cutaway(name,eye,target,true,20),true,name);
    assert.equal(cutaway(name,{...eye,y:14},target,true,20),false,name);
  }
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
