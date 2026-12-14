import assert from 'node:assert/strict';
import {DAY_MS} from '../clock.mjs?v=0.26-562';
import {newGame,perform,synchronize,STORAGE_KEY} from '../game.mjs?v=0.26-562';
import {encodeSave} from '../save-codec.mjs?v=0.26-562';
import {decodeSaveFile,exportSave,importSave,validateSaveFile} from '../_private/save-files.mjs';
import {createTimeStore} from '../time-store.mjs?v=0.26-562';

const wall = 1_800_000_000_000;
let state = synchronize({...newGame(),cash:5_000_000},wall).state;
const act = (...args)=>{state = perform(state,...args).state;};
act('open-office',null,{province:17,tier:1});
for (const {id} of state.branches) {
  for (const role of ['manager','inspector','master','sales']) act('hire-worker',null,role,id);
  act('set-automation',null,{buy:true,inspect:true,repair:true,list:true,negotiate:true,sell:true,
    maxPrice:180000,budget:300000,reserve:150000,minProfit:0,brand:'',minCc:0,maxCc:3000},id);
}

const checkpoints = new Set([365,1000,2000]);
let elapsed = 0;
while (elapsed < 2000) {
  const step = Math.min(30,...[...checkpoints].filter(day=>day>elapsed).map(day=>day-elapsed));
  elapsed += step;
  state = synchronize(state,wall+elapsed*DAY_MS).state;
  if (!checkpoints.has(elapsed)) continue;
  const persisted = JSON.parse(JSON.stringify(state));
  const encoded = encodeSave(persisted);
  assert.deepEqual(decodeSaveFile(encoded),persisted);
  assert.deepEqual(validateSaveFile(decodeSaveFile(encoded)),persisted);
  const opening = encodeSave(newGame());
  let indexedRaw = null;
  const storage = {
    getItem:key=>key===STORAGE_KEY ? opening : null,
    setItem:()=>{throw new DOMException('Synthetic local quota','QuotaExceededError');}
  };
  const lock = task=>task({raw:indexedRaw,write:raw=>{indexedRaw=raw;}});
  const clock = ()=>wall+elapsed*DAY_MS;
  const imported = await importSave(storage,lock,persisted,clock());
  const reopened = createTimeStore(storage,lock,clock);
  assert.deepEqual((await reopened('refresh')).state,imported.state);
  assert.deepEqual({cash:imported.state.cash,branches:imported.state.branches,sales:imported.state.sales},
    {cash:persisted.cash,branches:persisted.branches,sales:persisted.sales});
  assert.equal(await exportSave(storage,lock),indexedRaw);
  assert.equal(storage.getItem(STORAGE_KEY),opening);
  console.log(JSON.stringify({elapsed,day:state.day,cash:state.cash,branches:state.branches.length,
    workers:state.branches.reduce((count,branch)=>count+branch.workers.length,0),
    stock:state.branches.reduce((count,branch)=>count+branch.garage.length,0),
    sales:state.sales.length,bytes:Buffer.byteLength(encoded),indexedFallback:true}));
}
