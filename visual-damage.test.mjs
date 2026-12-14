import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalog, paintOptions } from './bikes.mjs?v=0.26-562';
import { completeRepair } from './damage.mjs?v=0.26-562';
import { damageLayouts, damageYearAliases } from './damage-layouts.mjs?v=0.26-562';
import { displaySpriteSources } from './sprite-display.mjs?v=0.26-562';
import { damageLayout, damageLayers, drawVisualDamage, visualDamageTypes } from './visual-damage.mjs?v=0.26-562';

test('pilot part layouts point to existing catalogue years and their displayed sources', () => {
  const classes = new Set();
  for (const [key,{base,character,...regions}] of Object.entries(damageLayouts)) {
    const [id,yearText] = key.split(':');
    const year = Number(yearText);
    const model = catalog.find(entry=>entry.id===id);
    classes.add(model.category);
    assert.ok(year>=model.firstYear && year<=model.lastYear,key);
    assert.ok(paintOptions(model,year).length,key);
    assert.equal(displaySpriteSources({name:model.name,year})[0].base,base,key);
    assert.equal(character.length,3);
    for (const [type,[x,y,w,h,angle,boundary]] of Object.entries(regions)) {
      assert.ok(visualDamageTypes[type],type);
      assert.match(boundary,/^M.*Z$/);
      assert.ok([x,y,w,h,angle].every(Number.isFinite),type);
      assert.ok(w>0 && h>0 && x-w>0 && x+w<640 && y-h>0 && y+h<480,type);
    }
  }
  assert.equal(Object.keys(damageLayouts).length,142);
  assert.deepEqual([...classes].sort(),['adventure','commuter','cruiser','naked','scooter','sport','touring']);
  let years = 0, colors = 0;
  for (const model of catalog) for (let year=model.firstYear;year<=model.lastYear;year++) {
    years++;
    colors += paintOptions(model,year).length;
  }
  assert.equal(years,520);
  assert.equal(colors,1071);
});

test('layers follow active faults and existing incident severity after individual and full repair', () => {
  const bike = {name:'KTM 1390 Super Duke R',year:2024,value:1000000,condition:80,
    faults:['depo','grenaj','ayna','sinyal','manet','zincir'],
    damageRecords:[{codes:['grenaj','saseIslem']}]};
  const before = damageLayers(bike);
  assert.deepEqual(before,[
    {type:'tankScratch',severity:3},{type:'tankDent',severity:2},{type:'mirror',severity:1},
    {type:'signal',severity:1},{type:'lever',severity:1},{type:'fairingScratch',severity:3},
    {type:'fairingCrack',severity:3},
  ]);
  assert.deepEqual(damageLayers({...bike,faults:bike.faults.filter(code=>code!=='ayna')}),
    before.filter(layer=>layer.type!=='mirror'));
  assert.deepEqual(damageLayers({...bike,year:2025}),[]);
  assert.deepEqual(damageLayers({...bike,name:'KTM 1290 Super Duke R'}),[]);
  assert.ok(!damageLayers({...bike,name:'Honda PCX 125',year:2025}).some(layer=>layer.type.startsWith('tank')));
  completeRepair(bike,2);
  assert.deepEqual(damageLayers(bike),[]);
  assert.ok(bike.damageHistory.includes('depo'));
  assert.deepEqual(damageLayers({...bike,faults:bike.lastRepair.fixed}),before);
});


test('only explicitly verified in-catalogue years inherit the correct pilot part layout', () => {
  const expected = {
    'honda-cb125f':[2016,2017,2018,2019,2020,2021,2022,2023,2024],
    'bajaj-pulsar-ns200':[2015,2016,2017,2018,2019,2020,2021,2022,2023,2024,2025],
    'yamaha-ybr125':[2009,2010,2011,2012,2013,2014,2015,2016,2017],
    'suzuki-gn125':[2005,2006,2007,2008,2009,2010,2011,2012,2013,2014,2015,2016,2017,2018],
    'tvs-apache-rtr160':[2016,2017,2018,2019,2020,2021,2022,2023,2024],
    'mondial-drift-l':[2016,2017,2018,2019,2020,2021,2022,2023],
    'honda-cbr125r':[2011,2012,2013,2014,2015,2016,2017],
    'yamaha-delight125':[2018,2019,2020,2021,2022,2023,2024,2025],
    'yamaha-mt25':[2016,2017,2018,2019,2020,2021,2022,2023,2024,2025],
    'yamaha-r25':[2015,2016,2017,2018,2019,2020,2021,2022,2023,2024,2025],
    'yamaha-mt07':[2014,2015,2016,2017,2018,2019,2020,2021,2022,2023,2024,2025],
    'yamaha-mt09':[2021,2022,2023,2024,2025],
    'honda-cb250r':[2018,2019,2020,2021,2022,2023,2024],
    'honda-cbr250r':[2011,2012,2013,2014,2015,2016],
    'honda-pcx125':[2021,2022,2023,2024,2025],
    'honda-forza250':[2018,2019,2020,2021,2022,2023,2024,2025],
    'ktm-duke250':[2017,2018,2019,2020,2021,2022,2023],
    'ktm-duke390':[2017,2018,2019,2020,2021,2022,2023],
    'bajaj-dominar400':[2019,2020,2021,2022,2023,2024,2025],
    'kawasaki-ninja400':[2018,2019,2020,2021,2022,2023],
    'kawasaki-z900':[2017,2018,2019,2020,2021,2022,2023,2024,2025],
    'rks-arome125':[2021,2022,2023,2024,2025],
    'yamaha-mt125':[2020,2021,2022,2023,2024,2025],
    'yamaha-mt03':[2020,2021,2022,2023,2024,2025],
    'yamaha-mt10':[2022,2023,2024,2025],
    'yamaha-r125':[2023,2024,2025],
    'yamaha-r3':[2019,2020,2021,2022,2023,2024],
    'yamaha-r6':[2017,2018,2019,2020],
    'yamaha-r7':[2022,2023,2024,2025],
    'yamaha-r1':[2020,2021,2022,2023,2024],
    'yamaha-xmax250':[2018,2019,2020,2021,2022],
    'yamaha-tmax560':[2020,2021,2022,2023,2024],
    'yamaha-tracer9':[2021,2022,2023,2024],
    'yamaha-tenere700':[2019,2020,2021,2022,2023,2024],
    'honda-cb125r':[2021,2022,2023,2024,2025],
    'honda-cb650r':[2019,2020,2021,2022,2023],
    'honda-cbr650r':[2019,2020,2021,2022,2023],
    'honda-cbr600rr':[2024,2025],
    'honda-cbr1000rr-r':[2020,2021,2022,2023],
    'honda-adv350':[2022,2023,2024],
    'honda-africa-twin':[2020,2021,2022,2023],
    'honda-nc750x':[2021,2022,2023,2024],
    'kawasaki-z125':[2019,2020,2021,2022,2023,2024],
    'kawasaki-z400':[2019,2020,2021,2022,2023],
    'kawasaki-z650':[2020,2021,2022,2023,2024],
    'kawasaki-z1000':[2014,2015,2016,2017,2018,2019,2020],
    'kawasaki-ninja250':[2013,2014,2015,2016,2017],
    'kawasaki-ninja650':[2020,2021,2022,2023,2024],
    'kawasaki-zx6r':[2024,2025],
    'kawasaki-zx10r':[2021,2022,2023,2024],
    'kawasaki-ninja-h2':[2019,2020,2021,2022,2023,2024],
    'bmw-g310r':[2021,2022,2023,2024],
    'bmw-g310gs':[2021,2022,2023,2024],
    'bmw-f900r':[2020,2021,2022,2023,2024],
    'bmw-s1000r':[2021,2022,2023,2024],
    'bmw-s1000rr':[2023,2024],
    'bmw-m1000rr':[2023,2024],
    'bmw-r1300gs':[2024,2025],
    'ducati-monster':[2021,2022,2023,2024],
    'ducati-panigale-v2':[2020,2021,2022,2023,2024],
    'ducati-panigale-v4':[2022,2023,2024],
    'ducati-streetfighter-v4':[2020,2021,2022],
    'ducati-diavel':[2023,2024,2025],
    'ducati-multistrada':[2021,2022,2023,2024],
    'ktm-duke125':[2017,2018,2019,2020,2021,2022,2023],
    'ktm-duke200':[2020,2021,2022,2023,2024],
    'ktm-duke790':[2018,2019,2020],
    'ktm-duke890':[2021,2022,2023],
    'ktm-duke990':[2024,2025],
    'ktm-super-duke1290':[2020,2021,2022,2023],
    'ktm-super-duke1390':[2024],
    'ktm-rc125':[2017,2018,2019,2020,2021],
    'ktm-rc390':[2022,2023,2024],
    'suzuki-gsxr125':[2017,2018,2019,2020,2021],
    'suzuki-gsxr600':[2011,2012,2013,2014,2015,2016,2017],
    'suzuki-gsxr750':[2011,2012,2013,2014,2015,2016,2017],
    'suzuki-gsxr1000':[2017,2018,2019,2020,2021,2022],
    'suzuki-gsxs750':[2017,2018,2019,2020,2021],
    'suzuki-hayabusa':[2021,2022,2023,2024],
    'suzuki-vstrom650':[2017,2018,2019,2020,2021,2022,2023,2024],
    'cfmoto-250nk':[2022,2023,2024,2025],
    'cfmoto-250sr':[2022,2023,2024,2025],
    'cfmoto-450nk':[2023,2024,2025],
    'cfmoto-450sr':[2023,2024,2025],
    'cfmoto-650nk':[2021,2022,2023],
    'cfmoto-675srr':[2025],
    'cfmoto-800nk':[2023,2024,2025],
    'aprilia-rs125':[2021,2022,2023,2024],
    'aprilia-rs660':[2021,2022,2023,2024],
    'aprilia-tuono660':[2021,2022,2023,2024],
    'triumph-trident660':[2021,2022,2023,2024],
    'triumph-street-triple765':[2023,2024,2025],
    'harley-iron883':[2016,2017,2018,2019,2020,2021,2022],
    'harley-sportster-s':[2021,2022,2023,2024],
    'rks-freccia150':[2022,2023,2024,2025],
    'rks-rz125':[2024],
    'mondial-uag125':[2015,2016,2017,2018,2019,2020,2021,2022],
    'kuba-bluebird125':[2022,2023,2024,2025],
    'benelli-tnt125':[2018,2019,2020,2021,2022,2023,2024],
    'royal-enfield-classic350':[2021,2022,2023,2024],
    'royal-enfield-himalayan450':[2024,2025],
    'vespa-primavera125':[2021,2022,2023,2024],
  };
  assert.equal(Object.keys(damageLayouts).length+Object.keys(damageYearAliases).length,520);
  for (const [id,years] of Object.entries(expected)) {
    const model = catalog.find(entry=>entry.id===id);
    for (let year=model.firstYear-1;year<=model.lastYear+1;year++) {
      const bike={name:model.name,year,faults:['ayna']};
      const layout=damageLayout(bike);
      if (!years.includes(year)) {
        assert.equal(layout,undefined,`${id} ${year}`);
        assert.deepEqual(damageLayers(bike),[]);
        continue;
      }
      assert.equal(layout.base,displaySpriteSources(bike)[0].base);
      const sameBaseYear = years.findLast(y=>displaySpriteSources({name:model.name,year:y})[0].base===layout.base);
      assert.equal(layout,damageLayout({...bike,year:sameBaseYear}));
      assert.deepEqual(damageLayers(bike),[{type:'mirror',severity:1}]);
    }
  }
  assert.equal(damageLayout({name:'Benelli TRK 502X',year:2024}),undefined);
  const bike={name:'Yamaha MT-25',year:2024,faults:['ayna']};
  assert.doesNotThrow(()=>drawVisualDamage(null,{base:'2d-pilot/yamaha-mt25-2025.webp'},bike));
  assert.doesNotThrow(()=>drawVisualDamage(null,{base:damageLayout(bike).base},{...bike,year:2019}));
});

test('visual layers reveal only disclosed or verified faults and incident severity', () => {
  const bike={name:'Yamaha MT-09',year:2025,condition:65,faults:['ayna','manet','saseIslem'],
    disclosure:{condition:88,hidden:['ayna','saseIslem']},
    damageRecords:[{codes:['manet','saseIslem']}]};
  assert.deepEqual(damageLayers(bike),[{type:'lever',severity:1}]);
  const body={checked:true,codes:['ayna']};
  const frame={checked:true,codes:['saseIslem']};
  const inspected={...bike,inspections:[{result:[body,{...frame,checked:false}]}]};
  assert.deepEqual(damageLayers(inspected),[{type:'mirror',severity:1},{type:'lever',severity:1}]);
  assert.deepEqual(damageLayers({...bike,garageInspection:{package:'full',result:[body,frame]}}),
    [{type:'tankScratch',severity:2},{type:'mirror',severity:1},{type:'lever',severity:3},
     {type:'fairingScratch',severity:3},{type:'fairingCrack',severity:3},{type:'headlight',severity:2}]);
  assert.deepEqual(bike.disclosure.hidden,['ayna','saseIslem']);
});

test('heavy structural faults map deterministically across all 520 model years and respect inspection disclosure', () => {
  const africaTwin = {
    id:'at-2021',name:'Honda Africa Twin',year:2021,value:420000,condition:58,
    faults:['agir'],damageHistory:['agir'],
    disclosure:{trust:0.2,condition:86,hidden:['agir']},
  };
  assert.deepEqual(damageLayers(africaTwin),[]);
  const inspectedAt = {...africaTwin,garageInspection:{package:'full',result:[{checked:true,codes:['agir']}]}};
  assert.deepEqual(damageLayers(inspectedAt),[
    {type:'tankScratch',severity:3},{type:'tankDent',severity:2},
    {type:'fairingScratch',severity:3},{type:'fairingCrack',severity:3},
    {type:'headlight',severity:3},{type:'exhaust',severity:2},
  ]);
  completeRepair(inspectedAt,5);
  assert.deepEqual(damageLayers(inspectedAt),[]);
  assert.equal(damageLayers({...inspectedAt,faults:inspectedAt.lastRepair.fixed}).length,6);

  const sase = damageLayers({name:'Honda Africa Twin',year:2021,faults:['grenaj','saseIslem']});
  assert.deepEqual(sase,[
    {type:'tankScratch',severity:2},{type:'fairingScratch',severity:3},{type:'fairingCrack',severity:3},{type:'headlight',severity:2},
  ]);
  const masa = damageLayers({name:'Honda Africa Twin',year:2021,faults:['masa']});
  assert.deepEqual(masa,[{type:'headlight',severity:2},{type:'wheel',severity:2}]);

  for (const model of catalog) {
    for (let year=model.firstYear;year<=model.lastYear;year++) {
      const heavy = damageLayers({name:model.name,year,faults:['agir']});
      assert.ok(heavy.some(layer=>layer.severity===3), `${model.id}:${year} heavy`);
      assert.ok(!heavy.some(layer=>layer.type==='mirror' || layer.type==='signal' || layer.type==='lever'),
        `${model.id}:${year} should not break trim without trim fault`);
    }
  }
});

test('all 142 layouts have physical wheel, footpeg and signal regions; 7 target bikes and 30,600 listings verified', async () => {
  const { generateMarket } = await import('./game.mjs?v=0.26-562');
  const { PARTS } = await import('./damage.mjs?v=0.26-562');

  // All 142 layouts must have wheel, footpeg, and signal.
  assert.equal(Object.keys(damageLayouts).length, 142);
  for (const [key, layout] of Object.entries(damageLayouts)) {
    assert.ok(layout.wheel, `${key} missing wheel`);
    assert.ok(layout.footpeg, `${key} missing footpeg`);
    assert.ok(layout.signal, `${key} missing signal`);
  }

  // Mechanical faults never produce exterior visual damage.
  assert.deepEqual(damageLayers({name:'KTM RC 390',year:2022,faults:['motor']}),[]);
  assert.deepEqual(damageLayers({name:'KTM RC 390',year:2022,faults:['sanziman']}),[]);

  // Physical isolation: jant -> wheel only (no headlight), ayaklik -> footpeg only (no exhaust), sinyal -> signal only (no headlight).
  assert.deepEqual(damageLayers({name:'KTM RC 390',year:2022,faults:['jant']}),[{type:'wheel',severity:2}]);
  assert.deepEqual(damageLayers({name:'KTM RC 390',year:2022,faults:['ayaklik']}),[{type:'footpeg',severity:1}]);
  assert.deepEqual(damageLayers({name:'KTM RC 390',year:2022,faults:['sinyal']}),[{type:'signal',severity:1}]);

  // Repaired historical saseIslem never draws again.
  assert.deepEqual(damageLayers({
    name:'KTM RC 390',year:2022,faults:[],damageHistory:['saseIslem'],
    damageRecords:[{id:'old',codes:['saseIslem'],method:'replace'}],
  }),[]);

  // 7 specific iPhone verification models across light, moderate, heavy, pert.
  const sevenBikes = [
    ['Kuba Bluebird 125', 2024],
    ['KTM 1290 Super Duke R', 2023],
    ['Mondial Drift L', 2016],
    ['Benelli TNT 125', 2024],
    ['Kawasaki Ninja 400', 2018],
    ['Suzuki GSX-R125', 2018],
    ['KTM RC 390', 2022],
  ];
  for (const [name, year] of sevenBikes) {
    assert.ok(damageLayers({name,year,faults:['ayna']}).length >= 1, `${name} ${year} light`);
    assert.ok(damageLayers({name,year,faults:['jant']}).some(l=>l.type==='wheel'), `${name} ${year} jant`);
    assert.ok(damageLayers({name,year,faults:['ayaklik']}).some(l=>l.type==='footpeg'), `${name} ${year} ayaklik`);
    assert.ok(damageLayers({name,year,faults:['sinyal']}).some(l=>l.type==='signal'), `${name} ${year} sinyal`);
    assert.ok(damageLayers({name,year,faults:['agir']}).some(l=>l.severity===3), `${name} ${year} agir`);
    assert.ok(damageLayers({name,year,faults:['pert']}).length >= 6, `${name} ${year} pert`);
  }

  // 60-day real market scan (30,600 listings): every visible accident fault (except scooter depo without tank) has >= 1 layer.
  for (let day=1;day<=60;day++) {
    let s = (day*2654435761)>>>0;
    const rng = () => { s = (Math.imul(s,1664525)+1013904223)>>>0; return s/4294967296; };
    for (const listing of generateMarket(day,rng,true)) {
      const visible = listing.disclosure
        ? listing.faults.filter(c=>!listing.disclosure.hidden.includes(c))
        : listing.faults;
      const layout = damageLayout(listing);
      const hasMappedAccident = visible.some(c=>PARTS[c]?.kind==='accident' && (c!=='depo' || layout?.tankDent));
      if (hasMappedAccident) {
        assert.ok(damageLayers(listing).length > 0, `${listing.name} ${listing.year} ${visible.join(',')}`);
      }
      if (!visible.some(c=>PARTS[c]?.kind==='accident') && visible.some(c=>PARTS[c]?.kind==='mechanical')) {
        assert.deepEqual(damageLayers(listing),[],`${listing.name} ${listing.year} pure mechanical should have 0 layers`);
      }
    }
  }
});
