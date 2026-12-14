// Accelerated service-only event/archive stress. No market, rival or full career days.
import assert from 'node:assert/strict';
import {makeEmployee} from '../business.mjs';
import {serviceDay,serviceAction,moveService,schedule,validService} from '../service-runtime.mjs';
import {compactState} from '../save-archive.mjs';
import {encodeSave,decodeSave,encodeArchiveChunk,decodeArchiveChunk} from '../save-codec.mjs';
import {HOUR_MS} from '../clock.mjs';
let s={day:1,cash:5000000,ledger:[],sales:[],financeSnapshots:[],trade:{history:[],reviews:[]},branches:[{
  id:1,workshopLevel:5,garage:[],workers:[1,2,3].map(i=>makeEmployee('P'+i,'master'))
}]};
const seen=new Set(),archive=new Set();
let bytes=0,cents=500000000,deliveries=0,refunds=0,repairs=0,chunks=0;
function check(rows){
  for(const r of rows){
    assert.ok(!seen.has(r.id));seen.add(r.id);
    cents+=r.cents;
    if(r.category==='service_warranty')repairs++;
  }
}
for(let d=1;d<=2000;d++){
  s.day=d;
  const b=s.branches[0];
  serviceDay(b,d);serviceDay(b,d);
  for(const j of b.service.jobs){
    const act=(key,arg)=>serviceAction(s,b,'svc-'+key,j.id,arg);
    if(j.status==='requested'){
      act('book',{day:d});act('check');act('quote',{version:0,markup:.9});act('decide',{version:1});
    }
    if(j.status==='ready'){
      act('deliver');deliveries++;assert.throws(()=>act('deliver'));
    }else if(j.status==='warrantyDecision'){
      if(d%2){act('repair');continue;}
      act('refund');refunds++;assert.throws(()=>act('refund'));
    }
  }
  for(let i=0;i<24;i++){
    const plan=schedule(b,d,s.cash);
    if(!plan.some(r=>r.rate))break;
    moveService(s,b,HOUR_MS,plan);
  }
  if(d%25===0){
    assert.ok(validService(b,d));
    const data=compactState(s);
    for(const c of data.chunks){
      const stored=encodeArchiveChunk(c);
      bytes+=Buffer.byteLength(JSON.stringify(stored));chunks++;
      const copy=decodeArchiveChunk(stored);
      check(copy.ledger);
      for(const j of copy.serviceJobs??[]){
        assert.ok(!archive.has(j.id));archive.add(j.id);
        assert.ok(j.status==='closed'||j.status==='delivered'&&j.warrantyEnd<d&&(!j.claim||j.claim.resolvedDay));
      }
    }
    s=decodeSave(encodeSave(data.activeState,{force:true}));
    assert.equal(compactState(s).changed,false);
    assert.ok(validService(s.branches[0],d));
    assert.equal(cents+s.ledger.reduce((n,r)=>n+r.cents,0),Math.round(s.cash*100));
  }
}
check(s.ledger);
assert.ok(refunds&&repairs&&deliveries&&chunks);
assert.equal(cents,Math.round(s.cash*100));
console.log(JSON.stringify({mode:'accelerated-service-only',days:2000,deliveries,refunds,repairs,cash:s.cash,transactions:seen.size,
  archived:archive.size,chunks,bytes,active:Buffer.byteLength(encodeSave(s,{force:true})),contacts:s.branches[0].service.customers.length}));
