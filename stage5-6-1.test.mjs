import test from 'node:test';
import assert from 'node:assert/strict';
import {loadGame,STORAGE_KEY,synchronize} from './game.mjs?v=0.26-561';
import {serviceAudit} from './service-audit.mjs?v=0.26-561';
import {compactState} from './save-archive.mjs?v=0.26-561';
import {sample,accept,jobOf,run,warranty} from './tests/service-fixture.mjs';
import {createTimeStore} from './time-store.mjs?v=0.26-561';
const load=s=>loadGame({getItem:k=>k===STORAGE_KEY?JSON.stringify(s):null});
const sold=()=>run(synchronize(accept(sample()),55000).state,'deliver');
function rewind(s){
  const j=jobOf(s);
  j.status='ready';
  j.posted=j.posted.filter(id=>!id.endsWith(':service_income'));
  s.ledger=s.ledger.filter(r=>r.category!=='service_income');
  delete j.deliveredDay;delete j.warrantyEnd;
  return s;
}
const audit=(s,chunks=[])=>{
  const a=serviceAudit(s);
  for(const c of chunks)a.read(c);
  return a.finish();
};
test('F01 linked rollback: journal and flags removed, 23800 cannot be charged again',()=>{
  const s=rewind(sold()),b=s.branches[0];
  assert.equal(s.cash,5008400);
  assert.throws(()=>load(s));
  assert.throws(()=>run(s,'deliver'));
  assert.throws(()=>createTimeStore({getItem:()=>JSON.stringify(s)},fn=>fn(),()=>55000)('svc-deliver',jobOf(s).id));
  assert.equal(s.trade.serviceContacts[jobOf(s).customerId].visits,1);
  delete s.trade.serviceContacts;
  b.service.customers=[];
  assert.throws(()=>load(s));assert.throws(()=>run(s,'deliver'));
  assert.equal(s.cash,5008400);
});
test('F01 legacy rollback rejected with either CRM witness and without receipt',()=>{
  for(const company of [true,false]){
    const s=rewind(sold()),b=s.branches[0];
    delete b.service.settled;delete jobOf(s).quote.tariff;
    if(company)b.service.customers=[];else delete s.trade.serviceContacts;
    assert.throws(()=>load(s));assert.throws(()=>run(s,'deliver'));
  }
});
test('F01 reverse status constraints and missing receipts',()=>{
  for(const edit of [s=>delete s.branches[0].service.settled,s=>jobOf(s).status='ready',s=>delete jobOf(s).deliveredDay,
    s=>jobOf(s).closedDay=1,s=>jobOf(s).warrantyEnd++,s=>s.trade.serviceContacts[jobOf(s).customerId].visits++]){
    const s=sold();edit(s);assert.throws(()=>load(s));
  }
});
test('F02 archive missing, duplicated, edited together and legacy tariff tampering',()=>{
  const {activeState:s,chunks}=compactState({...sold(),day:500});
  assert.equal(audit(s,chunks),2);
  assert.throws(()=>audit(s));assert.throws(()=>audit(s,[...chunks,...chunks]));
  assert.throws(()=>audit({...s,archiveSummary:{...s.archiveSummary,chunkIds:[]}}));
  for(const change of ['cost','amount','hours','risk','branch','type','date']){
    const x=structuredClone(s),cs=structuredClone(chunks),j=cs[0].serviceJobs[0];
    delete x.archiveSummary.serviceProofs;delete j.quote.tariff;
    const part=cs[0].ledger.find(l=>l.category==='service_parts');
    const income=cs[0].ledger.find(l=>l.category==='service_income');
    if(change==='cost'){j.quote.cost+=100;j.quote.lines[0].cost+=100;part.cents-=100;part.amount++;}
    if(change==='amount'){j.quote.amount+=100;income.cents+=100;income.amount++;}
    if(change==='hours')j.quote.lines[0].hours++;
    if(change==='risk')j.quote.lines[0].risk=0;
    if(change==='branch')part.branchId++;
    if(change==='type')j.type='missing';
    if(change==='date')income.day=2;
    assert.throws(()=>audit(x,cs),change);
  }
});
test('F03 payroll validates integer cents, bounds and category across active and cold entries',()=>{
  const wage={label:'Usta maaşı',model:null,category:'wages',day:1,branchId:1,amount:1000,kind:'expense'};
  for(const patch of [{serviceShare:-1},{serviceShare:.1},{serviceShare:100001},{serviceShare:1,category:'repair'},
    {serviceShare:null},{serviceShare:0,kind:'income'},{serviceShare:NaN}]){
    const s=sold(),w={...wage,...patch};
    assert.throws(()=>audit({...s,ledger:[...s.ledger,w]}));
    assert.throws(()=>audit(s,[{ledger:[w]}]));
  }
  const x=sold();x.ledger.push(wage);
  assert.ok(!Object.hasOwn(load(x).ledger.at(-1),'serviceShare'));
});
test('F04 event dates, work chronology and future entries',()=>{
  const claim=warranty(),repair=synchronize(run(claim,'repair'),55001).state;
  for(const [s,category] of [[sold(),'income'],[sold(),'parts'],[repair,'warranty'],[run(claim,'refund'),'refund']]){
    for(const day of [0,1.5,s.day+1,s.day-1]){
      const x=structuredClone(s);x.day+=3;
      x.ledger.find(r=>r.category==='service_'+category).day=day;
      assert.throws(()=>load(x),category);
    }
    assert.equal(load(s).cash,s.cash);
  }
});
test('F01/F02 verified legacy closure migrates without invented dates or charge',()=>{
  const s=sold(),j=jobOf(s);
  delete j.startedDay;delete j.readyDay;delete j.quote.tariff;delete s.branches[0].service.settled;
  const x=load(s);
  assert.ok(x.branches[0].service.settled[j.id]);
  assert.equal(jobOf(x).startedDay,undefined);
  assert.deepEqual(x.ledger,s.ledger);
  assert.equal(x.cash,s.cash);
});

import {readdirSync,readFileSync,existsSync} from 'node:fs';
test('P3 Node test entries and helpers use the application cache key',()=>{
  const root=new URL('.',import.meta.url);
  for(const dir of [root,new URL('tests/',root)]){
    for(const name of readdirSync(dir).filter(n=>n.endsWith(dir===root?'.test.mjs':'.mjs'))){
      const file=new URL(name,dir);
      for(const [,path] of readFileSync(file,'utf8').matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.{1,2}\/[^'"]+\.mjs(?:\?[^'"]*)?)['"]/g)){
        const url=new URL(path,file);
        if(new URL('.',url).href===root.href&&existsSync(url)&&!url.pathname.endsWith('.test.mjs'))
          assert.equal(url.search,'?v=0.26-561',name+' -> '+path);
      }
    }
  }
});
