import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalog, paintOptions } from './bikes.mjs';
import { completeRepair } from './damage.mjs';
import { damageLayouts } from './damage-layouts.mjs';
import { displaySpriteSources } from './sprite-display.mjs';
import { damageLayers, visualDamageTypes } from './visual-damage.mjs';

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
  assert.equal(Object.keys(damageLayouts).length,5);
  assert.deepEqual([...classes].sort(),['adventure','naked','scooter','sport']);
  let years = 0, colors = 0;
  for (const model of catalog) for (let year=model.firstYear;year<=model.lastYear;year++) {
    years++;
    colors += paintOptions(model,year).length;
  }
  assert.equal(years,519);
  assert.equal(colors,1068);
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
