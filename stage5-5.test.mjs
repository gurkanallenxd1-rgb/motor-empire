import test from 'node:test';
import assert from 'node:assert/strict';
import {perform,synchronize,assets,STORAGE_KEY,loadGame,newGame} from './game.mjs?v=0.26-562';
import {DAY_MS,HOUR_MS} from './clock.mjs?v=0.26-562';
import {compactState} from './save-archive.mjs?v=0.26-562';
import {encodeSave} from './save-codec.mjs?v=0.26-562';
import {makeEmployee,workerRate} from './business.mjs?v=0.26-562';
import {createTimeStore,persistGame} from './time-store.mjs?v=0.26-562';
import {sample,warranty,run,accept,jobOf} from './tests/service-fixture.mjs';
import {schedule} from './service-runtime.mjs?v=0.26-562';
import {visibleListing} from './risk.mjs?v=0.26-562';
const reload=s=>loadGame({getItem:k=>k===STORAGE_KEY?encodeSave(s):null});
test('A55 · service isolation, scope and version locks, cash reconciliation and two stores',()=>{
  const s=sample();
  const a=accept(s);
  assert.equal(jobOf(s).status,'requested');
  assert.equal(assets(a).inventory,0);
  assert.equal(a.cash,s.cash);
  for(const cmd of ['list','rent','transfer-bike','internal-repair','sell'])assert.throws(()=>perform(a,cmd,jobOf(a).id,2));
  assert.throws(()=>run(a,'decide',0,{version:1}));
  const b=run(run(s,'book',0,{day:1}),'check');
  assert.throws(()=>run(b,'quote',0,{version:0,parts:{yag:'oem'}}));
  assert.throws(()=>perform(b,'svc-quote',jobOf(b).id,{version:0},2));
  const started=synchronize(a,10).state;
  assert.equal(started.cash,s.cash-jobOf(a).quote.cost/100);
  const ready=reload(synchronize(started,55000).state);
  assert.equal(jobOf(ready).status,'ready');
  const map=new Map([[STORAGE_KEY,encodeSave(ready)]]);
  const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
  const store=()=>createTimeStore(storage,fn=>fn(),()=>55000);
  const one=store(),two=store();
  two('refresh');
  const result=one('svc-deliver',jobOf(a).id);
  assert.equal(result.state.cash,ready.cash+jobOf(a).quote.amount/100);
  assert.ok(two('svc-deliver',jobOf(a).id).error);
  const after=loadGame(storage);
  assert.equal(after.sales.length,0);
  assert.equal(after.ledger.filter(l=>l.category==='service_income').length,1);
  assert.equal(after.branches[0].service.customers[0].id,jobOf(a).customerId);
  after.day=300;
  const compact=compactState(after);
  assert.equal(compact.chunks[0].serviceJobs.length,1);
  assert.throws(()=>perform(compact.activeState,'svc-deliver',jobOf(a).id));
  assert.throws(()=>persistGame(storage,{writeChunk(){throw Error('quota')}},after),/quota/);
  assert.equal(jobOf(after).status,'delivered');
});
test('A55 · diagnosis does not give away hidden repairs or charge for them',()=>{
  const s=sample();
  s.branches[0].garage.push({id:'hidden',name:'Yamaha MT-07',year:2022,km:10000,price:90000,value:100000,spent:90000,slot:0,
    condition:55,stage:'inspected',faults:['yag','motor'],damageHistory:[],disclosure:{hidden:['motor'],condition:70,trust:.1}});
  for(const action of ['internal-repair','repair']){
    const a=perform(s,action,'hidden',action==='repair'?'private':'oem').state;
    const item=synchronize(a,20*HOUR_MS).state.branches[0].garage[0];
    assert.deepEqual(item.faults,['motor']);
    assert.deepEqual(item.lastRepair.fixed,['yag']);
    assert.equal(item.condition,57);
    assert.deepEqual(visibleListing(item).faults,[]);
    assert.equal(visibleListing(item).condition,72);
  }
});
test('A55 · insufficient parts cash skips the first order, no double assignment',()=>{
  const s=accept(accept(sample(2)),1);
  s.cash=2000;
  const a=synchronize(s,100).state;
  assert.equal(jobOf(a).status,'queued');
  assert.ok(jobOf(a).blocked);
  assert.equal(jobOf(a,1).status,'working');
  assert.equal(a.cash,1020);
  assert.equal(reload(a).cash,1020);
});
test('A55 · one lift gives remaining time to customer, split clock matches',()=>{
  const s=sample(),b=s.branches[0];
  const rate=workerRate(b.workers[0]);
  b.garage.push({id:'g',name:'Yamaha MT-07',year:2022,km:12000,price:180000,value:210000,
    spent:180000,condition:75,slot:0,stage:'internalRepair',faults:['yag'],damageHistory:[],
    internalJob:{remaining:2*HOUR_MS*rate,order:1,cost:980,liftNo:1,leadWorkerId:'P1',helperIds:[]}});
  const start=accept(s);
  const a=synchronize(start,4*HOUR_MS).state;
  const split=synchronize(synchronize(start,2*HOUR_MS).state,4*HOUR_MS).state;
  assert.equal(jobOf(a).remaining,jobOf(start).remaining-2*HOUR_MS*rate);
  assert.deepEqual(jobOf(a),jobOf(split));
  assert.equal(a.cash,split.cash);
  assert.equal(a.branches[0].garage[0].stage,'ready');
});
test('A55 · warranty refund and free repair mutually exclusive, claim survives compaction',()=>{
  const s=warranty(),j=jobOf(s);
  assert.equal(compactState({...s,day:500}).activeState.branches[0].service.jobs[0].id,j.id);
  const refund=run(s,'refund');
  assert.equal(refund.cash,s.cash-j.quote.amount/100);
  assert.throws(()=>run(reload(refund),'refund'));
  const active=synchronize(run(s,'repair'),55100).state;
  assert.throws(()=>run(active,'refund'));
  const end=synchronize(active,110000).state;
  assert.ok(jobOf(end).claim.resolvedDay);
  assert.equal(end.ledger.filter(l=>l.category==='service_warranty').length,1);
  assert.equal(end.ledger.filter(l=>l.category==='service_income').length,1);
  assert.throws(()=>run(reload(end),'deliver'));
});
test('A55 · malformed payments, wrong branch, deep copies, personnel absence',()=>{
  const s=synchronize(accept(sample()),500).state;
  for(const edit of [j=>j.quote.amount++,j=>j.remaining=Infinity,j=>j.assignment.helperIds=['P1'],j=>j.posted=[],j=>j.id='service:2:1:0']){
    const clone=structuredClone(s);edit(jobOf(clone));assert.throws(()=>reload(clone));
  }
  const b=s.branches[0];
  const remaining=jobOf(s).remaining;
  b.workers[0].training=2000;
  const stopped=synchronize(s,1500).state;
  assert.equal(jobOf(stopped).remaining,remaining);
  const updated=synchronize(stopped,2500).state;
  assert.ok(jobOf(updated).remaining<remaining);
  jobOf(updated).quote.lines[0].cost=0;
  jobOf(updated).assignment.helperIds.push('z');
  assert.ok(jobOf(s).quote.lines[0].cost>0);
  assert.deepEqual(jobOf(s).assignment.helperIds,[]);
});
test('A55 · v9/v10 lazy service, offline days, same timestamp and 60 day cap',()=>{
  for(const version of [9,10]){
    const old={...newGame(),version,day:35};
    delete old.branches[0].service;
    const s=synchronize(reload(reload(old)),0).state;
    assert.ok(s.branches[0].service.jobs.every(j=>j.requestedDay===35));
    assert.equal(synchronize(s,0).state,s);
  }
  const s=accept(sample());
  let live=s;
  for(const n of [1,7,30,60,65]){
    while(live.day<=Math.min(60,n))live=synchronize(live,live.clock.wall+DAY_MS).state;
    const off=synchronize(s,n*DAY_MS).state;
    assert.deepEqual(off.branches[0].service,live.branches[0].service);
    assert.equal(off.cash,live.cash);
  }
});
test('A55 · 1/2/3/5/8 capacity, worker sharing, simultaneous completion',()=>{
  for(const [idx,lifts] of [1,2,3,5,8].entries())for(const n of [0,3,8]){
    const s=sample(8),b=s.branches[0];
    b.workshopLevel=idx+1;
    b.workers=Array.from({length:n},(_,i)=>makeEmployee('P'+(i+1),'master'));
    for(const j of b.service.jobs)Object.assign(j,{status:'queued',queuedDay:1,quote:{cost:1,lines:[]},remaining:1});
    const rows=schedule(b,1,s.cash).filter(r=>r.rate);
    assert.equal(rows.length,Math.min(lifts,n));
    assert.equal(new Set(rows.map(r=>r.liftNo)).size,rows.length);
    assert.equal(new Set(rows.map(r=>r.leadWorkerId)).size,rows.length);
    if(n){
      const result=synchronize(s,1);
      assert.equal(result.summary.completed,rows.length);
      assert.equal(result.state.ledger.length,rows.length);
    }
  }
});
