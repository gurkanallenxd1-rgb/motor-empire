import assert from 'node:assert/strict';
import fs from 'node:fs';
import { performance } from 'node:perf_hooks';
import { DAY_MS } from '../clock.mjs?v=0.26-562';
import { assets, loadGame, newGame, perform, synchronize } from '../game.mjs?v=0.26-562';
import { financeReport, reputationFinance } from '../finance.mjs?v=0.26-562';
import { encodeArchiveChunk, decodeArchiveChunk, encodeSave, decodeSave } from '../save-codec.mjs?v=0.26-562';
import { compactState, totalSalesRecords } from '../save-archive.mjs?v=0.26-562';

// Opt in to the full three-workshop run, e.g. WORKSHOP_BENCH_DIR=/tmp/run node tests/save-v10-benchmark.mjs 0 10000
const dir=process.env.WORKSHOP_BENCH_DIR;
if (dir) fs.mkdirSync(dir,{recursive:true});
const levels=process.env.WORKSHOP_CONTROL ? [1,1,1] : [1,3,5];
const maxWorking=[0,0,0];
const CHECKPOINT_FILE = (dir || '/tmp')+'/v10-bench-checkpoint.json';
const CHUNKS_FILE = (dir || '/tmp')+'/v10-bench-chunks.json';
const wall = 1_800_000_000_000;

const startPhase = Number(process.argv[2] ?? 0);
const endPhase = Number(process.argv[3] ?? 2000);
const reportSet = new Set([30,90,100,365,500,1000,2000,5000,10000]);
if (dir) for (const day of [2100,3000,4000,6000,7000,8000,9000]) reportSet.add(day);
const targets = [...new Set([...reportSet,endPhase])].filter(d=>d>startPhase && d<=endPhase).sort((a,b)=>a-b);
let state;
let chunkStore = {};

if (startPhase === 0) {
  state = synchronize({ ...newGame(), cash: 25_000_000 }, wall).state;
  const act = (...args) => { state = perform(state, ...args).state; };
  act('open-office', null, { province: 17, tier: 4 });
  act('open-office', null, { province: 6, tier: 4 });
  for (const b of state.branches) {
    while (true) {
      try { act('upgrade-office', null, null, b.id); } catch { break; }
    }
    const roles=['manager','inspector','master','sales'];
    if (dir) roles.push('master','technician','apprentice');
    for (const role of roles) act('hire-worker', null, role, b.id);
    act('set-automation', null, {
      buy: true, inspect: true, repair: true, list: true, negotiate: true, sell: true,
      maxPrice: 300000, budget: 600000, reserve: 150000, minProfit: 0, brand: '', minCc: 0, maxCc: 3000
    }, b.id);
  }
  // perform() clones the branches. Seed the current instances after hiring.
  if (dir) state.branches.forEach((b,i)=>{b.workshopLevel=levels[i]});
  act('marketing-create', null, {
    name: 'Sürekli İlan', kind: 'ad', channel: 'instagram', budget: 2000, days: 30,
    branchId: 1, city: 34, category: '', minPrice: 0, maxPrice: 1_000_000
  });
} else {
  // Reload from disk (simulates save, close, and reload!)
  const tLoad0 = performance.now();
  const raw = fs.readFileSync(CHECKPOINT_FILE, 'utf8');
  state = loadGame({ getItem: () => raw });
  const reloadMs = performance.now() - tLoad0;
  chunkStore = JSON.parse(fs.readFileSync(CHUNKS_FILE, 'utf8'));
  console.log(JSON.stringify({ event: 'RELOAD_FROM_DISK', day: state.day, reloadMs: +reloadMs.toFixed(2) }));
}

function stats(arr) {
  if (!arr.length) return { avg: 0, p95: 0, max: 0 };
  const sorted = [...arr].sort((a, b) => a - b);
  const sum = sorted.reduce((a, b) => a + b, 0);
  const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
  return {
    avg: +(sum / sorted.length).toFixed(2),
    p95: +p95.toFixed(2),
    max: +sorted[sorted.length - 1].toFixed(2),
  };
}

let dayTimes = [];
for (const target of targets) {
  while (state.day < target) {
    const step = Math.min(30, target - state.day);
    const t0 = performance.now();
    state = synchronize(state, wall + (state.day + step - 1) * DAY_MS).state;
    if (dir) {
      assert.deepEqual(state.branches.map(b=>b.workshopLevel),levels);
      const ids=new Set();
      for(const [i,b] of state.branches.entries()){
        const slots=new Set();
        let working=0;
        for(const bike of b.garage.filter(x=>x.stage==='internalRepair')){
          const j=bike.internalJob;
          if(j.liftNo){
            assert.ok(!slots.has(j.liftNo) && j.liftNo<=[0,1,2,3,5,8][levels[i]]);
            slots.add(j.liftNo);
          }
          if(!j.leadWorkerId) continue;
          working++;
          for(const id of [j.leadWorkerId,...j.helperIds]){
            assert.ok(!ids.has(id));
            ids.add(id);
          }
        }
        maxWorking[i]=Math.max(working,maxWorking[i]);
      }
    }
    const perDay = (performance.now() - t0) / step;
    for (let i = 0; i < step; i++) dayTimes.push(perDay);
    if (state.day - (state.archiveSummary?.cutoffDay ?? 0) >= 120) {
      const c = compactState(state);
      if (c.changed) {
        state = { ...c.activeState, version: 10 };
        for (const ch of c.chunks) chunkStore[ch.id] = encodeArchiveChunk(ch);
      }
    }
  }

  // Compact at checkpoint
  const tComp0 = performance.now();
  const { activeState, chunks, changed } = compactState(state);
  if (changed) {
    state = { ...activeState, version: 10 };
    for (const c of chunks) chunkStore[c.id] = encodeArchiveChunk(c);
  }
  const compactMs = performance.now() - tComp0;

  // Measure save & load
  const tSave0 = performance.now();
  const activeRaw = encodeSave(state, { force: true });
  const saveMs = performance.now() - tSave0;

  const tLoad0 = performance.now();
  const loaded = loadGame({ getItem: () => activeRaw });
  const loadMs = performance.now() - tLoad0;
  assert.equal(loaded.day, state.day);

  // Measure financeReport
  const tFin0 = performance.now();
  const worth = assets(loaded);
  const rep = financeReport(loaded, worth, 0);
  const repFinance = reputationFinance(loaded);
  const financeMs = performance.now() - tFin0;

  // Measure archive chunk decode
  const chunkIds = state.archiveSummary?.chunkIds ?? [];
  let archiveDecodeMs = 0;
  let totalArchiveBytes = 0;
  for (const id of chunkIds) {
    const rec = chunkStore[id];
    totalArchiveBytes += Buffer.byteLength(rec.payload);
  }
  if (chunkIds.length) {
    const tArc0 = performance.now();
    decodeArchiveChunk(chunkStore[chunkIds[chunkIds.length - 1]]);
    archiveDecodeMs = performance.now() - tArc0;
  }

  const activeRawBytes = Buffer.byteLength(JSON.stringify(state));
  const activeGzipBytes = Buffer.byteLength(activeRaw);
  const idbTotalBytes = activeGzipBytes * 2 + totalArchiveBytes; // active + lastGood + chunks
  const mem = process.memoryUsage();

  if (reportSet.has(state.day)) console.log(JSON.stringify({
    day: state.day,service:state.branches.map(b=>({jobs:b.service.jobs.length,crm:b.service.customers.length,claims:b.service.jobs.filter(j=>j.claim).length})),
    totalSales: totalSalesRecords(state),
    activeSales: state.sales.length,
    activeLedger: state.ledger.length,
    chunks: chunkIds.length,
    activeRawBytes,
    activeGzipBytes,
    totalArchiveBytes,
    idbTotalBytes,
    heapUsedMB: +(mem.heapUsed / 1048576).toFixed(1),
    rssMB: +(mem.rss / 1048576).toFixed(1),
    daySimMs: stats(dayTimes),
    compactMs: +compactMs.toFixed(2),
    saveMs: +saveMs.toFixed(2),
    loadMs: +loadMs.toFixed(2),
    financeMs: +financeMs.toFixed(2),
    archiveDecodeMs: +archiveDecodeMs.toFixed(2),
    cash: state.cash,
    ...(dir?{levels:loaded.branches.map(b=>b.workshopLevel),maxWorking,debt:state.debt,
      stock:state.branches.map(b=>b.garage.length),totals:rep.totals,
      pending:state.pendingPayouts?.filter(p=>!p.settled).length??0,
      paid:(state.archiveSummary?.settledPayoutsCount??0)+(state.pendingPayouts?.filter(p=>p.settled).length??0),
      gaps:rep.series.filter(v=>v.netWorth==null).length}:{}),
    totalProfit: rep.totals.profit,
    reviews: repFinance.reviews,
  }));
  else console.log(JSON.stringify({ checkpoint: state.day, totalSales: totalSalesRecords(state), activeRawBytes, daySimMs: stats(dayTimes) }));
  if (dir) {
    assert.deepEqual(loaded.branches.map(b=>b.workshopLevel),levels);
    fs.writeFileSync(dir+'/raw'+state.day,activeRaw);
    fs.writeFileSync(CHUNKS_FILE, JSON.stringify(chunkStore));
  }
  dayTimes = [];
}

// Persist checkpoint for next phase (save, close, reload test)
fs.writeFileSync(CHECKPOINT_FILE, encodeSave(state, { force: true }));
fs.writeFileSync(CHUNKS_FILE, JSON.stringify(chunkStore));
