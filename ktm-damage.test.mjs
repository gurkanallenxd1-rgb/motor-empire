import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { completeRepair } from './damage.mjs';
import { ktmDamageLayers } from './ktm-damage.mjs';

test('KTM 1390 overlays follow active visual faults through repair', () => {
  const bike = {name:'KTM 1390 Super Duke R',year:2024,value:1000000,condition:80,
    faults:['depo','grenaj','ayna','zincir']};
  assert.deepEqual(ktmDamageLayers(bike),['grenaj','depo','ayna']);
  assert.deepEqual(ktmDamageLayers({...bike,faults:['ayna']}),['ayna']);
  assert.deepEqual(ktmDamageLayers({...bike,year:2025}),[]);
  assert.deepEqual(ktmDamageLayers({...bike,name:'KTM 1290 Super Duke R'}),[]);
  completeRepair(bike,2);
  assert.deepEqual(ktmDamageLayers(bike),[]);
  assert.ok(bike.damageHistory.includes('depo'));
  assert.deepEqual(ktmDamageLayers({...bike,faults:bike.lastRepair.fixed}),['grenaj','depo','ayna']);
});
