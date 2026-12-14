import test from 'node:test';
import assert from 'node:assert/strict';
import {loadGame,STORAGE_KEY,synchronize,perform} from './game.mjs?v=0.26-561';
import {serviceAudit} from './service-audit.mjs?v=0.26-561';
import {sample,warranty,run,accept,jobOf} from './tests/service-fixture.mjs';
import {DAY_MS} from './clock.mjs?v=0.26-561';
const reload=s=>loadGame({getItem:k=>k===STORAGE_KEY?JSON.stringify(s):null});
const delivered=()=>run(synchronize(accept(sample()),55000).state,'deliver');
test('A56 local duplicate 23800 and forged entries rejected',()=>{
  const s=delivered(),income=s.ledger.find(r=>r.category==='service_income');
  assert.equal(income.amount,23800);
  for(const change of [r=>r.amount++,r=>r.cents++,r=>r.jobId+='x',r=>r.branchId++,r=>r.category='service_parts',r=>r.kind='expense',r=>r.id+='x']){
    const bad=structuredClone(s);
    change(bad.ledger.find(r=>r.id===income.id));
    assert.throws(()=>reload(bad));
  }
  assert.throws(()=>reload({...s,ledger:[income,...s.ledger]}));
  assert.throws(()=>reload({...s,ledger:s.ledger.filter(r=>r!==income)}));
  const j=jobOf(s);
  j.status='ready';j.posted=j.posted.filter(id=>id!==income.id);
  delete j.deliveredDay;delete j.warrantyEnd;
  assert.throws(()=>reload(s));
  s.ledger=s.ledger.filter(r=>r!==income);
  const a=serviceAudit(s);a.read({ledger:[income]});assert.throws(()=>a.finish());
});
test('A56 archive proof covers separate chunks and mutually exclusive refunds',()=>{
  const s=run(warranty(),'refund'),j=jobOf(s);
  const a=serviceAudit({...s,day:500,branches:[{id:1}],ledger:[]});
  a.read({serviceJobs:[j],ledger:[]});
  a.read({ledger:s.ledger});a.finish();
  assert.throws(()=>a.read({ledger:s.ledger}));
  j.posted.push(j.id+':service_warranty');
  assert.throws(()=>reload(s));
});
for(const delay of [1,1000,30000,DAY_MS*5])test('A56 warranty decision survives '+delay,()=>{
  const s=warranty(),x=reload(synchronize(s,55000+delay).state);
  assert.equal(jobOf(x).status,'warrantyDecision');
  assert.equal(jobOf(x).assignment,undefined);
  assert.ok(!x.ledger.some(r=>['service_warranty','service_refund'].includes(r.category)));
  assert.throws(()=>run(run(x,'refund'),'repair'));
  const queued=run(x,'repair');
  assert.throws(()=>run(queued,'refund'));
  assert.equal(jobOf(reload(queued)).status,'warrantyQueued');
});
test('A56 CRM never synthesizes a buyer and priorities persist',()=>{
  const s=reload(delivered()),id=jobOf(s).customerId;
  assert.equal(s.trade.serviceContacts[id].visits,1);
  assert.equal(s.trade.customers?.[id],undefined);
  for(const priority of ['internal','customer','balanced']){
    const x=perform(s,'svc-priority',null,{priority}).state;
    assert.equal(reload(x).branches[0].service.priority,priority);
  }
  assert.throws(()=>perform(s,'svc-priority',null,{priority:'invalid'}));
});
import {createTimeStore} from './time-store.mjs?v=0.26-561';
import {createEmptyArchiveSummary} from './save-archive.mjs?v=0.26-561';
import {schedule} from './service-runtime.mjs?v=0.26-561';
import {makeEmployee} from './business.mjs?v=0.26-561';
test('A56 cold load reads a split journal once, rejects archived 23800 before any write',()=>{
  const s=delivered(),row=s.ledger.find(r=>r.category==='service_income');
  s.version=10;s.archiveSummary={...createEmptyArchiveSummary(),chunkIds:['chunk'],cashIn:row.cents,revenue:row.cents,
    dailyRollups:[[row.day,row.cents,0,row.cents,0,0,0,0,0,0,0,0,0]]};
  s.ledger=s.ledger.filter(r=>r!==row);
  let reads=0;
  const store=()=>{
    const raw=JSON.stringify(s);
    return createTimeStore({},task=>{
      const ctx={raw,write(){assert.fail('unexpected write');},readReceipts(ids,reader){
        assert.deepEqual(ids,['chunk']);reads++;
        reader.read({id:'chunk',sales:[],ledger:[row]});
        ctx.reconciled=reader.finish();
        return task(ctx);
      }};
      return task(ctx);
    },()=>55000);
  };
  const refresh=store();
  refresh('refresh');refresh('refresh');assert.equal(reads,1);
  const j=jobOf(s);j.status='ready';delete j.deliveredDay;delete j.warrantyEnd;
  j.posted=j.posted.filter(id=>id!==row.id);
  assert.throws(()=>store()('svc-deliver',j.id),/Servis finansı/);
});
test('A56 legacy queued claim requires a decision, working claim keeps paid progress',()=>{
  const s=run(warranty(),'repair');
  delete jobOf(s).repairDecisionDay;
  assert.equal(jobOf(reload(s)).status,'warrantyDecision');
  const active=synchronize(s,55001).state;
  assert.equal(jobOf(active).status,'warrantyWorking');
  assert.equal(jobOf(reload(active)).remaining,jobOf(active).remaining);
});
test('A56 shared capacity concurrently assigns three kinds, no duplicate master or lift',()=>{
  const s=run(warranty(),'repair'),b=s.branches[0];
  b.workshopLevel=3;
  b.workers=[1,2,3].map(i=>makeEmployee('P'+i,'master'));
  b.service.jobs.push(jobOf(accept(sample(2),1),1));
  b.garage.push({id:'gallery',stage:'internalRepair',faults:['yag'],internalJob:{order:1,remaining:1234}});
  const rows=schedule(b,s.day,s.cash).filter(r=>r.rate);
  for(const key of ['kind','leadWorkerId','liftNo'])assert.equal(new Set(rows.map(r=>r[key])).size,3);
});
test('A56 payroll allocation is informational, worker time is split invariant',()=>{
  const s=accept(sample());
  const one=synchronize(s,DAY_MS).state;
  const split=synchronize(synchronize(s,200).state,DAY_MS).state;
  const wage=x=>x.ledger.filter(r=>r.category==='wages');
  assert.deepEqual(wage(one),wage(split));
  assert.equal(wage(one).length,1);
  assert.ok(wage(one)[0].serviceShare>0&&wage(one)[0].serviceShare<=100000);
  assert.equal(one.cash,split.cash);
});
test('A56 250 contacts cannot erase an unresolved warranty',()=>{
  const s=warranty(),b=s.branches[0],id=jobOf(s).id;
  b.service.customers=Array.from({length:250},(_,i)=>({...b.service.customers[0],id:'service:1:1:'+(i+1),crmId:'service:1:1:'+(i+1)}));
  // Each contact must have its own delivery and journal, even after CRM eviction.
  for(const c of b.service.customers){
    const j={...jobOf(s),id:c.id,customerId:c.id,status:'delivered',queuedDay:1,remaining:0,
      posted:[c.id+':service_parts',c.id+':service_income']};
    delete j.claim;
    b.service.jobs.push(j);
    b.service.settled[c.id]=c.id+'|1|'+j.quote.amount;
    for(const r of s.ledger.slice(0,2))s.ledger.push({...r,jobId:c.id,id:c.id+':'+r.category});
  }
  const x=reload(s);
  assert.equal(jobOf(x).id,id);
  assert.equal(jobOf(x).status,'warrantyDecision');
  assert.equal(jobOf(run(x,'refund')).status,'delivered');
});
test('A56 honest archive summary cannot be bypassed by a duplicate transfer row',()=>{
  const s=delivered(),a=serviceAudit(s);
  assert.throws(()=>a.read({ledger:[s.ledger.find(r=>r.category==='service_income')]}));
});
import {readFileSync} from 'node:fs';
test('A56 one cache key across public, private and lazy graphics module graph',()=>{
  const seen=new Set();
  function visit(url){
    if(seen.has(url.pathname))return;
    seen.add(url.pathname);
    const source=readFileSync(url,'utf8');
    for(const [,path] of source.matchAll(/(?:from\s*|import\s*\(\s*|import\s*)['"](\.{1,2}\/[^'"]+\.mjs(?:\?[^'"]*)?)['"]/g)){
      const next=new URL(path,url);
      if(next.pathname.includes('/vendor/'))continue;
      assert.equal(next.search,'?v=0.26-561',url.pathname+' -> '+path);
      visit(next);
    }
  }
  for(const f of ['app','_private/transfer','_private/save-tools'])visit(new URL('./'+f+'.mjs',import.meta.url));
  for(const f of ['risk','game','finance','save-archive','trade','clock','inspection-view','valuation','visual-damage','competition-view','commerce','rivals','service-desk'])
    assert.ok(seen.has(new URL('./'+f+'.mjs',import.meta.url).pathname),f);
  console.log(seen.size,'application modules');
});
import {customerDirectory} from './customer-view.mjs?v=0.26-561';
test('A56 sales and service histories join by persistent identity only',()=>{
  const s=delivered(),id=jobOf(s).customerId;
  s.trade.customers={[id]:{id,purchases:2,name:'Ada'},other:{id:'other',purchases:0,name:'Ada'}};
  const {directory}=customerDirectory(reload(s));
  const match=directory.find(r=>r.customer.id===id);
  assert.equal(match.service.visits,1);
  assert.equal(match.customer.purchases,2);
  assert.equal(directory.find(r=>r.customer.id==='other').service,undefined);
});
