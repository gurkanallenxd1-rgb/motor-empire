import test from 'node:test';
import {validateSaveFile} from './_private/save-files.mjs';
import {repairSchedule} from './business.mjs?v=0.26-562';
import {appendServiceHistory,repairQuote,repairForecast,permanentDiscount} from './damage.mjs?v=0.26-562';
import {buyerComplaint} from './risk.mjs?v=0.26-562';
import assert from 'node:assert/strict';
import {newGame,synchronize,perform,loadGame,STORAGE_KEY} from './game.mjs?v=0.26-562';
import {workshopLiftCount,repairTeamRate} from './business.mjs?v=0.26-562';
import {DAY_MS,HOUR_MS} from './clock.mjs?v=0.26-562';
import {encodeSave} from './save-codec.mjs?v=0.26-562';
const wall=1800000000000;
const apply=(s,...a)=>perform(s,...a).state;
const reload=s=>loadGame({getItem:k=>k===STORAGE_KEY?encodeSave(s,{force:true}):null});
const branch=s=>s.branches[0],jobs=s=>branch(s).garage.map(x=>x.internalJob),step=(s,t)=>synchronize(s,s.clock.wall+t).state;
function makeBrokenBike(id, slot, faults = ['yag']) {
  return {
    id,
    name: 'Yamaha MT-07',
    year: 2022,
    color: '#2b4c7e',
    km: 12000,
    price: 180000,
    value: 210000,
    spent: 180000,
    condition: 75,
    slot,
    stage: 'inspected',
    faults: [...faults],
    damageHistory: [],
    costs: { purchase: 180000 },
  };
}
function prepare(level,count,masters=1,extras=[],faults=['yag']){
 let s=synchronize({...newGame(),cash:50000000},wall).state;
 const b=branch(s);b.level=4;b.workshopLevel=level;
 for(let i=0;i<count;i++)b.garage.push(makeBrokenBike('m'+i,i,faults));
 for(const r of [...Array(masters).fill('master'),...extras])s=apply(s,'hire-worker',null,r);
 for(let i=0;i<count;i++)s=apply(s,'internal-repair','m'+i);
 return s;
}
const profile=s=>({day:s.day,cash:s.cash,stage:branch(s).garage[0]?.stage,listed:branch(s).garage[0]?.listedDay,notices:s.inbox?.items.filter(x=>x.type==='repair'||x.type==='training').map(x=>[x.type,x.time]),history:branch(s).autoReport?.history?.map(x=>[x.step,x.day,x.time])});
for(const mode of ['train','travel','plain'])test("live and offline events "+mode,()=>{
 let t=prepare(1,1,1,['sales','manager']);
 t=step(t,300);
 t=apply(t,'set-automation',null,{buy:false,inspect:false,repair:true,list:true,negotiate:false,sell:false,maxPrice:300000,budget:600000,reserve:150000,minProfit:0,brand:'',minCc:0,maxCc:3000});
 if(mode==='train')t=apply(t,'train-worker','P1');
 if(mode==='travel') {
   t=apply(t,'open-office',null,{province:6,tier:2});
   t=apply(t,'hire-worker',null,'master',2);
   t=apply(t,'fire-worker','P1');
   t=apply(t,'transfer-worker','P4',1,2);
 }
 let end=(branch(t).workers.find(w=>w.role==='master').travel??(mode==='train'?DAY_MS+300:300))-300;
 const off=step(t,end+DAY_MS);
 let live=t;for(let ms=0;ms<end+DAY_MS;ms+=HOUR_MS/4)live=step(live,Math.min(HOUR_MS/4,end+DAY_MS-ms));
 assert.deepEqual(profile(off),profile(live));
});

test('invalid staff cannot enter the clock via files or in-memory rates',()=>{
 const s=prepare(2,2,2,['technician','technician']);
 for(const v of [-1,NaN,Infinity,Number.MAX_VALUE,101,2.5,null]){
  const x=structuredClone(s);
  branch(x).workers[0].speed=v;
  assert.throws(()=>validateSaveFile(x));
  assert.throws(()=>step(x,1));
 }
 branch(s).workers[3].id='P3';
 assert.throws(()=>validateSaveFile(s));
});
test('IDs cannot collide after old counter import, dismissal or recruitment',()=>{
 let s=prepare(5,9,1,['apprentice']);
 delete s.employeeSequence;
 s=apply(reload(s),'hire-worker',null,'master');
 assert.equal(jobs(s)[1].leadWorkerId,'P3');
 s=apply(s,'fire-worker','P1');
 assert.equal(jobs(s)[0].leadWorkerId,undefined);
 assert.equal(jobs(step(s,10))[0].remaining,jobs(s)[0].remaining);
 s=apply(s,'hire-worker',null,'master');
 assert.ok(jobs(s)[0].leadWorkerId);
});
for(const [i,n] of [1,2,3,5,8].entries())test('capacity, work and exact completion forecast level '+(i+1),()=>{
 const s=prepare(i+1,n+1,n,['technician','apprentice','manager','sales']);
 assert.equal(workshopLiftCount(branch(s)),n);
 const a=jobs(s),b=jobs(step(s,50));
 const crew=a.flatMap(j=>j.leadWorkerId?[j.leadWorkerId,...j.helperIds]:[]);
 assert.equal(crew.length,n+2);
 assert.equal(new Set(crew).size,n+2);
 assert.equal(new Set(a.map(j=>j.liftNo).filter(Boolean)).size,n);
 assert.equal(b.filter((v,i)=>v.remaining<a[i].remaining).length,n);
 assert.deepEqual(jobs(reload(s)),a);
 assert.throws(()=>apply(s,'internal-repair','m0'));
 const estimates=repairSchedule(branch(s));
 assert.equal(estimates.size,n+1);
 for(const [id,{time}] of estimates){
   assert.equal(branch(step(s,time)).garage.find(b=>b.id===id).stage,'ready');
   assert.equal(branch(step(s,time-1)).garage.find(b=>b.id===id).stage,'internalRepair');
 }
 const end=step(s,20*HOUR_MS);
 assert.equal(end.cash,s.cash);
 assert.equal(end.ledger.length,s.ledger.length);
});
test('helpers respect chassis and engine restrictions',()=>{
 for(const [part,ids] of [['saseIslem',[]],['motor',['P2']],['yag',['P2','P3']]]){
   const s=prepare(1,1,1,['technician','apprentice'],[part]);
   assert.deepEqual(jobs(s)[0].helperIds,ids);
   assert.ok(repairTeamRate(branch(s),branch(s).garage[0])>0);
 }
});
test('investment is conditional, prepaid work remains intact, old button cannot buy next level',()=>{
 const s=prepare(1,1,1,['technician']);
 branch(s).tier=4;
 assert.throws(()=>apply({...s,cash:349999},'upgrade-workshop',1,2));
 const next=apply(s,'upgrade-workshop',1,2);
 assert.equal(next.debt,s.debt);assert.equal(s.cash-next.cash,350000);
 assert.equal(next.ledger[0].category,'investment');
 assert.deepEqual(jobs(next),jobs(s));
 assert.throws(()=>apply(next,'upgrade-workshop',1,2));
 const level3=apply(next,'upgrade-workshop',1,3);
 assert.throws(()=>apply(level3,'upgrade-workshop',1,4));
});
test('mixed quote matches completed service; risk and structural loss survive 20-row rotation',()=>{
 let s=prepare(1,0);
 const bike=makeBrokenBike('mixed',0,['saseIslem','motor','fren','grenaj']);
 branch(s).garage.push(bike);
 const tiers={defaultTier:'used',fren:'aftermarket'};
 const q=repairQuote(bike,tiers),forecast=repairForecast(bike,tiers);
 const loss=permanentDiscount(bike);
 const started=apply(s,'internal-repair','mixed',tiers);
 assert.equal(s.cash-started.cash,q.partsCost);
 assert.equal(jobs(started)[0].partSelections.saseIslem,'oem');
 const forged=structuredClone(started);jobs(forged)[0].partSelections.fren='used';
 assert.throws(()=>validateSaveFile(forged));
 const completed=branch(step(reload(started),3*DAY_MS)).garage[0];
 assert.equal(completed.condition,forecast.afterCondition);
 assert.equal(completed.lastRepair.partFailureRisk,q.failureRisk);
 assert.ok(permanentDiscount(completed)>=loss);
 const complaint=buyerComplaint(completed,'example');
 for(let i=0;i<25;i++)appendServiceHistory(completed,{day:i,codes:['yag'],partsCost:980});
 assert.equal(completed.serviceHistory.length,20);
 assert.equal(completed.serviceHistory[0].day,5);
 assert.deepEqual(buyerComplaint(completed,'example'),complaint);
 assert.equal(completed.lastRepair.partFailureRisk,q.failureRisk);
 assert.ok(permanentDiscount(completed)>=loss);
});
test('automation uses selected parts and respects exact reserve boundary',()=>{
 for(const gap of [0,1]){
  let s=prepare(1,0,1,['manager']);
  const b=makeBrokenBike('r',0,['grenaj','fren']);
  branch(s).garage.push(b);
  const cost=repairQuote(b,'used').cost;
  s.cash=50000+cost-gap;
  s=apply(s,'set-automation',null,{buy:false,inspect:false,repair:true,list:false,negotiate:false,sell:false,maxPrice:300000,budget:600000,reserve:50000,minProfit:0,brand:'',minCc:0,maxCc:3000,partTier:'used'});
  // Use a delivery event instead of closing the day and changing payroll.
  branch(s).garage.push({...makeBrokenBike('arrive',1),stage:'shipping',shipping:{arrivalMs:10,acquiredStage:'unchecked'}});
  const after=step(s,10);
  if(gap)assert.equal(jobs(after)[0],undefined);
  else {assert.deepEqual(jobs(after)[0].partSelections,{grenaj:'used',fren:'aftermarket'});assert.equal(after.cash,50000)}
 }
});

test('disclosing damage suppresses concealment, never a separately rolled part failure',()=>{
 const bike={...makeBrokenBike('r',0,['saseIslem']),disclosureMode:'conceal',lastRepair:{partFailureRisk:0.99}};
 assert.equal(buyerComplaint(bike,'sale-det-1',true).reason,'part_failure');
 assert.equal(buyerComplaint({...bike,lastRepair:null},'sale-det-1',true),null);
});
test('all upgrade gates recheck tier, staff, reputation, target and exact available cash',()=>{
 let s=prepare(1,1);
 const costs=[0,0,350000,850000,1950000,4200000];
 const initial=jobs(s)[0];
 for(const level of [2,3,4,5]){
   const buy=state=>apply(state,'upgrade-workshop',1,level);
   branch(s).tier=level-2;
   assert.throws(()=>buy(s));
   branch(s).tier=level-1;
   if(level===3){assert.throws(()=>buy(s));s=apply(s,'hire-worker',null,'inspector')}
   if(level>=4){
     s.trade.reputation=level===4?45:65;
     assert.throws(()=>buy(s));
     s=apply(s,'hire-worker',null,'master');
     s.trade.reputation--;
     assert.throws(()=>buy(s));
     s.trade.reputation++;
   }
   assert.throws(()=>buy({...s,cash:costs[level]-1}));
   const before=s.cash;
   s=buy(s);
   assert.equal(before-s.cash,costs[level]);
   assert.deepEqual(jobs(s)[0],initial);
   assert.throws(()=>buy(s));
 }
});
test('legacy prepaid jobs retain paid amounts and remaining work without another cash movement',()=>{
 let s=prepare(1,1);
 const b=branch(s);
 delete b.workshopLevel;
 b.garage[0].internalJob={order:1,cost:321,remaining:500};
 const old=reload(s);
 const done=step(old,250);
 assert.equal(branch(done).garage[0].lastRepair.cost,321);
 assert.equal(old.cash,done.cash);
 assert.equal(old.ledger.length,done.ledger.length);
});

test('training at the highest accepted experience keeps the career reloadable',()=>{
 const s=prepare(1,0);
 branch(s).workers[0].experience=Number.MAX_SAFE_INTEGER-1;
 const trained=step(apply(s,'train-worker','P1'),DAY_MS+1);
 assert.equal(branch(trained).workers[0].training,undefined);
 assert.equal(branch(reload(trained)).workers[0].experience,Number.MAX_SAFE_INTEGER-1);
});
