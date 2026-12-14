import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeSave,encodeSave} from './save-codec.mjs?v=0.26-561';
import {CLOCK_STORAGE_KEY,loadGame,newGame,readStoredSave,saveGame,STORAGE_KEY,synchronize} from './game.mjs?v=0.26-561';
import {decodeSaveFile,validateSaveFile} from './_private/save-files.mjs';
import {createTimeStore} from './time-store.mjs?v=0.26-561';
import {garageLayout,garageParking,garageStock} from './garage-layout.mjs?v=0.26-561';

const wall=1800000000000;
test('a large Unicode save round-trips all structured records with lossless compression',()=>{
  const state=synchronize(newGame(),wall).state;
  state.archivedAudit=Array.from({length:40_000},(_,id)=>({id,name:'Çanakkale şubesi',amount:12345,detail:'Ödenen ekspertiz ve tamir'}));
  const encoded=encodeSave(state);
  assert.ok(encoded.startsWith('motor:gzip:1:'));
  assert.ok(encoded.length<JSON.stringify(state).length/3);
  assert.deepEqual(decodeSave(encoded),state);
  assert.deepEqual(loadGame({getItem:key=>key===STORAGE_KEY?encoded:null}),state);
});

test('quota failure during a locked action preserves the last save and allows reloading it',async()=>{
  const state=synchronize(newGame(),wall).state;
  let raw=JSON.stringify(state);
  const storage={getItem:()=>raw,setItem(){throw new DOMException('Quota','QuotaExceededError');}};
  const transact=createTimeStore(storage,task=>task(),()=>wall);
  await assert.rejects(async()=>transact('borrow',null,1000),/kotası doldu/);
  assert.equal(raw,JSON.stringify(state));
  assert.deepEqual(loadGame(storage),state);
  assert.equal((await transact('refresh')).state.cash,state.cash);
});

test('a truncated compressed save is reported and left untouched',async()=>{
  const full=encodeSave({history:'Motosiklet'.repeat(180_000)});
  const partial=full.slice(0,-50);
  let writes=0;
  const storage={getItem:()=>partial,setItem(){writes++;}};
  await assert.rejects(async()=>createTimeStore(storage,task=>task(),()=>wall)(),/Kayıt okunamadı/);
  assert.equal(writes,0);
});

test('2D and 3D receive all eight physically parked bikes with separate reservations and service subset',()=>{
  const stages=['ready','listed','internalRepair','unchecked','repairing','internalInspection','ready','listed','shipping','rented'];
  const inventory=stages.map((stage,slot)=>({id:String(slot),stage,slot}));
  const stats=garageStock(inventory,10);
  assert.deepEqual(stats,{capacity:10,physical:8,shipping:1,reserved:2,free:0,service:4,ready:4});
  assert.equal(garageParking(garageLayout(10),inventory).length,stats.physical);
  inventory[8].stage='unchecked';
  assert.equal(garageStock(inventory,10).physical,9);
  assert.equal(garageParking(garageLayout(10),inventory).length,9);
});


test('a soft quota retries a small JSON save in compressed form without deleting the old key',()=>{
  const state=synchronize(newGame(),wall).state;
  let raw='previous';
  let writes=0;
  const storage={getItem:()=>raw,setItem(_key,value){
    writes++;
    if(value.length>200_000)throw new DOMException('Quota','QuotaExceededError');
    raw=value;
  }};
  saveGame(storage,state);
  assert.equal(writes,2);
  assert.ok(raw.startsWith('motor:gzip:1:'));
  assert.deepEqual(loadGame(storage),state);
});

test('failed legacy migration leaves the old raw save available for download',async()=>{
  const legacy = {...synchronize(newGame(),wall).state,version:8};
  const oldRaw = JSON.stringify(legacy);
  const entries = new Map([[CLOCK_STORAGE_KEY,oldRaw]]);
  const storage = {getItem:key=>entries.get(key)??null,setItem(){throw new DOMException('Quota','QuotaExceededError');}};
  await assert.rejects(async()=>createTimeStore(storage,task=>task(),()=>wall)(),/kotası doldu/);
  assert.equal(entries.has(STORAGE_KEY),false);
  assert.deepEqual(readStoredSave(storage),{source:CLOCK_STORAGE_KEY,raw:oldRaw});
  const migrated = validateSaveFile(decodeSaveFile(oldRaw));
  assert.equal(migrated.version,9);
  assert.equal(migrated.cash,legacy.cash);
  assert.deepEqual(migrated.branches,legacy.branches);
  assert.throws(()=>validateSaveFile({...migrated,version:10}),/desteklenmiyor/);
  assert.throws(()=>validateSaveFile({...migrated,competition:{companies:[null]}}),/geçersiz/);
  entries.set(STORAGE_KEY,'');
  assert.deepEqual(readStoredSave(storage),{source:STORAGE_KEY,raw:''});
  assert.throws(()=>loadGame(storage),/Kayıt okunamadı/);
});
