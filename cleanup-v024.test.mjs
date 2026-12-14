import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newGame,loadGame,STORAGE_KEY} from './game.mjs?v=0.26-561';
import {createTimeStore} from './time-store.mjs?v=0.26-561';
import {encodeSave} from './save-codec.mjs?v=0.26-561';

const part = {uid:'p',partId:'x',source:'used_market',productCode:'A',brand:'B',productName:'X',boughtPrice:1000};
const purchase = {day:1,branchId:1,kind:'expense',category:'mod_part_purchase',amount:1200,label:'B A parça siparişi',model:'X'};
function fixture(){
  const s=newGame();
  delete s.branches[0].service; // The v0.24 source save predates per-office service.
  s.branches.push({...structuredClone(s.branches[0]),id:2,partsInventory:[part]});
  s.ledger.push(purchase);
  return s;
}
function storageFor(s){
  const data = new Map([[STORAGE_KEY,JSON.stringify(s)]]);
  return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
}
const convert=s=>loadGame(storageFor(s));

test('unmodified save round trips without credit or changes',()=>{
  const state=newGame();
  assert.deepEqual(convert(state),JSON.parse(JSON.stringify(state)));
});
test('two branches, pending order and duplicate UID consume one receipt including freight',()=>{
  const s=fixture();
  s.partOrders=[{branchId:1,orderedDay:1,shippingFee:200,partInstance:part}];
  s.branches[0].partsInventory=[part,{...part,uid:'ghost'}];
  const after=convert(s);
  assert.equal(after.cash,s.cash+1200);
  assert.deepEqual(convert(after),after);
  assert.equal(after.ledger.length,2);
});
test('no credits for sold, stock, unsupported or undocumented purchases',()=>{
  const s=fixture();
  s.ledger.unshift({...purchase,category:'mod_part_sale',kind:'income',label:'B A parça satışı'});
  assert.equal(convert(s).cash,s.cash);
  s.ledger.shift();
  s.branches[1].partsInventory=[{...part,systemType:'original'},{...part,uid:'other',productCode:'C'}];
  assert.equal(convert(s).cash,s.cash);
  s.ledger=[];
  s.branches[1].partsInventory=[part];
  assert.equal(convert(s).cash,s.cash);
});
for (const action of ['install','remove']) test('recover '+action+' without duplicating motorcycle, payment or labor',()=>{
  const s=fixture();
  const bike={...s.listings.shift(),stage:'modifying',condition:90,slot:0,spent:action==='install'?5500:6500,
    modJob:{action,returnStage:'ready',cost:500}};
  if (action==='install') bike.modJob.pendingPart=part;
  else bike.mods={exhaust:{...part,costAddedToBike:1000}};
  s.branches[0].garage.push(bike);
  s.ledger.unshift({...purchase,category:'mod_labor',amount:500,model:bike.name,
    label:bike.name+' egzoz '+(action==='install'?'montaj':'söküm')+' işçiliği'});
  const after=convert(convert(s));
  assert.equal(after.cash,s.cash+1700);
  const bikes=after.branches.flatMap(b=>b.garage);
  assert.equal(bikes.length,1);
  assert.equal(bikes[0].spent,5000);
  assert.equal(bikes[0].stage,'ready');
  assert.ok(!bikes[0].modJob && !bikes[0].mods);
  s.branches[1].garage.push(bike);
  assert.throws(()=>convert(s));
});
test('local backup precedes credit and quota failure leaves original untouched',()=>{
  const s=fixture(),storage=storageFor(s),raw=storage.getItem(STORAGE_KEY);
  const open=()=>createTimeStore(storage,task=>task())('refresh');
  assert.equal(open().state.cash,s.cash+1200);
  assert.equal(open().state.cash,s.cash+1200);
  assert.equal(storage.getItem(STORAGE_KEY+'.pre-v024'),raw);
  storage.setItem(STORAGE_KEY,raw);
  storage.setItem=()=>{throw Error('quota')};
  assert.throws(open,/quota/);
  assert.equal(storage.getItem(STORAGE_KEY),raw);
});
test('indexed v10 gzip save keeps exact backup and credits once across tabs',()=>{
  const s={...fixture(),version:10};
  const original=encodeSave(s,{force:true});
  let raw=original,backup,writes=0;
  const open=()=>createTimeStore(storageFor(s),task=>task({raw,backupClean:r=>{backup=r},
    write:r=>{raw=r;writes++}}))('refresh');
  assert.equal(open().state.cash,s.cash+1200);
  assert.equal(open().state.cash,s.cash+1200);
  assert.equal(backup,original);
  assert.equal(writes,1);
});

import {ECONOMY_MODELS,marketMovers} from './economy.mjs?v=0.26-561';
test('v0.23.1 positional prices and regional supply keep their original model',()=>{
  const s=newGame(), i=ECONOMY_MODELS.findIndex(m=>m.id==='rks-rz125');
  const row=s.economy.history[0];
  for(const arr of [row.samples,row.counts,row.index,s.economy.supply]) arr.splice(i,1);
  s.economy.localSupply={[81*i+33]:4};
  const price=row.index[i], after=convert(s);
  assert.equal(after.economy.history[0].index[i+1],price);
  assert.equal(after.economy.localSupply[81*(i+1)+33],4);
  assert.equal(after.cash,s.cash);
  assert.deepEqual(convert(after),after);
  assert.ok(marketMovers(after.economy).every(x=>Number.isFinite(x.change)));
});

test('archived payment proof works once and archived sale consumes it',()=>{
  const s=fixture();
  s.ledger=[];
  const storage=storageFor(s);
  const sold={...purchase,kind:'income',category:'mod_part_sale',label:'B A parça satışı'};
  assert.equal(loadGame(storage,[purchase]).cash,s.cash+1200);
  assert.equal(loadGame(storage,[sold,purchase]).cash,s.cash);
});
