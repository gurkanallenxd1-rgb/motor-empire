import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,perform,synchronize,loadGame,STORAGE_KEY} from './game.mjs?v=0.27-441';
import {testDealerCommand,usedSlots,getShowroomSnapshot} from './dealer-core.mjs?v=0.27-441';
import {factoryCatalog,factoryCommand} from './factory.mjs?v=0.27-441';
import {HOUR_MS,startClock} from './clock.mjs?v=0.27-34';
import {compactState} from './save-archive.mjs?v=0.27-34';
import {serviceAudit} from './service-audit.mjs?v=0.27-441';
const branch=s=>s.branches[0];
const reload=s=>loadGame({getItem:k=>k===STORAGE_KEY?JSON.stringify(s):null});
const dealer=(s,action,data)=>perform(s,'dealer',undefined,testDealerCommand(branch(s),action,data)).state;
function enable(s,brandId){
 for(const a of ['apply','approve','activate'])s=dealer(s,a,{brandId});
 return s;
}
const fresh=()=>enable({...newGame(),cash:60000000,clock:startClock(0)},'Yamaha');
const send=(s,c)=>perform(s,'factory',undefined,c).state;
const command=(s,type,fields)=>factoryCommand(branch(s),type,fields);
function create(s,qty=1,brandId='Yamaha',modelId='yamaha-mt25'){
 const p=factoryCatalog(s,branch(s),brandId).find(x=>x.modelId===modelId);
 return command(s,'create',{brandId,modelId,qty,color:p?.colors[0].hex});
}
function update(s,type='pay',i=0){
 const o=branch(s).factoryOrders[i];
 return command(s,type,{brandId:o.brandId,id:o.id,total:o.unit*o.qty});
}
import {pdiStatus,pdiPlan} from './pdi.mjs';
import {risk} from './dealer-economy.mjs';
import {workshopView} from './service-view.mjs';
const act=(s,...args)=>perform(s,...args).state;
const advance=(s,h)=>synchronize(s,s.clock.wall+h*HOUR_MS).state;
const start=(s,i=0)=>act(s,'start-pdi',branch(s).garage[i].id);
const hire=(s,role='master')=>act(s,'hire-worker',undefined,role);
function order(s,model='yamaha-mt25',term=60){
 s=send(s,{...create(s,1,'Yamaha',model),term});
 return send(s,update(s,'pay',branch(s).factoryOrders.length-1));
}
const arrival=()=>reload(advance(order(fresh()),51));
test('financed MT-25: queue, no funds, replay, suspension, termination, offline and archive',()=>{
 let s=arrival();
 const debt=risk(s).debt,cash=s.cash;
 assert.ok(debt>0);
 assert.throws(()=>start({...s,cash:0}));
 assert.throws(()=>start({...s,depositLiabilities:cash}));
 s=reload(start(s));
 assert.equal(cash-s.cash,650);
 assert.equal(pdiStatus(branch(s).garage[0]),'PDI sırasında');
 assert.throws(()=>start(s));
 s=advance(s,4);
 assert.equal(branch(s).garage[0].internalJob.remaining,pdiPlan(branch(s).garage[0]).totalWork);
 s=hire(s);
 s=reload(advance(s,.4));
 assert.equal(pdiStatus(branch(s).garage[0]),'PDI yapılıyor');
 assert.equal(workshopView(branch(s)).garage[0].serviceKind,'PDI');
 for(const action of ['suspend','terminate'])s=reload(dealer(s,action,{brandId:'Yamaha'}));
 const bad=structuredClone(s);bad.ledger.find(r=>r.factoryId?.endsWith(':pdi')).amount++;
 assert.throws(()=>reload(bad));
 s=reload(advance(s,5));
 const b=branch(s),v=b.garage[0];
 assert.equal(pdiStatus(v),'Satışa hazır');
 assert.equal(risk(s).debt,debt);
 assert.equal(usedSlots(b),1);
 assert.equal(getShowroomSnapshot(b).displaySlots[0],v.id);
 assert.equal(s.ledger.filter(r=>r.factoryId?.endsWith(':pdi')).length,1);
 assert.ok(!s.ledger.some(r=>r.category==='service_income'));
 for(const a of ['sell','list','start-pdi','internal-repair','transfer-bike'])assert.throws(()=>act(s,a,v.id));
 const {activeState,chunks}=compactState({...s,day:200});
 const audit=serviceAudit(activeState);for(const chunk of chunks)audit.read(chunk);audit.finish();
});
test('cash Delight 125 CVT, two PDI jobs on one lift',()=>{
 let s=advance(order(order(hire(fresh()),'yamaha-delight125',0)),52);
 const scooter=branch(s).garage.find(v=>v.name.includes('Delight'));
 assert.ok(scooter);
 assert.equal(pdiPlan(scooter).checks.length,7);
 assert.doesNotMatch(pdiPlan(scooter).checks.join(' '),/zincir/i);
 s=reload(start(start(s),1));
 assert.equal(branch(s).garage.filter(v=>v.internalJob.liftNo).length,1);
 s=reload(advance(s,7));
 assert.equal(branch(s).garage.filter(x=>x.pdi.completedAt).length,2);
});
function customer(s){
 const id='service:1:2:0';
 for(const [cmd,data] of [['book',{day:s.day}],['check',{}],['quote',{version:0,parts:{sanziman:'aftermarket'},markup:.9}],['decide',{version:1}]])
   s=act(s,'svc-'+cmd,id,data);
 assert.equal(branch(s).service.jobs.find(j=>j.id===id).status,'queued');
 return advance(s,.05);
}
for(const capacity of [1,2])test('customer and PDI share '+capacity+' lift(s) and unique teams',()=>{
 let s=hire(arrival());
 if(capacity===2){
   branch(s).workshopLevel=2;
   s=hire(s);
 }
 s=reload(start(customer(s)));
 const job=branch(s).service.jobs.find(j=>j.status==='working');
 const v=branch(s).garage[0];
 assert.ok(job.assignment.leadWorkerId);
 if(capacity===1)assert.equal(pdiStatus(v),'PDI sırasında');
 else{
   assert.equal(pdiStatus(v),'PDI yapılıyor');
   assert.notEqual(job.assignment.liftNo,v.internalJob.liftNo);
   assert.notEqual(job.assignment.leadWorkerId,v.internalJob.leadWorkerId);
 }
 s=reload(advance(s,40));
 assert.ok(branch(s).garage[0].pdi.completedAt);
});
test('occupied inspection lift holds PDI until release',()=>{
 let s=hire(hire(arrival()),'inspector');
 const id=s.listings[0].id;
 s=act(act(s,'buy',id),'internal-inspect',id);
 s=reload(start(s));
 assert.equal(branch(s).garage[1].internalJob.liftNo,1);
 assert.equal(pdiStatus(branch(s).garage[0]),'PDI sırasında');
 assert.equal(advance(s,.1).branches[0].garage[0].internalJob.remaining,pdiPlan(branch(s).garage[0]).totalWork);
 s=reload(advance(s,24));
 assert.ok(branch(s).garage[0].pdi.completedAt);
});
test('active PDI survives archive import, duplicate receipt and missing receipt fail',()=>{
 const s=advance(start(hire(arrival())),.25);
 const {activeState,chunks}=compactState({...s,day:200});
 const restore=records=>{
   const copy=reload({...activeState,version:10});
   const audit=serviceAudit(copy);
   for(const chunk of records)audit.read(chunk);
   audit.finish();
   return copy;
 };
 const restored=restore(chunks);
 assert.deepEqual(branch(restored).garage,branch(s).garage);
 assert.deepEqual(branch(restored).factoryOrders,branch(s).factoryOrders);
 const record=chunks.find(c=>c.ledger.some(r=>r.factoryId?.endsWith(':pdi')));
 const payment=record.ledger.find(r=>r.factoryId?.endsWith(':pdi'));
 record.ledger.push(payment);
 assert.throws(()=>restore(chunks));
 record.ledger=record.ledger.filter(row=>row!==payment);
 assert.throws(()=>restore(chunks));
});
