import test from 'node:test';
import assert from 'node:assert/strict';
import {sample,accept,run,jobOf} from './tests/service-fixture.mjs';
import {assets,synchronize} from './game.mjs?v=0.26-562';
import {financeReport} from './finance.mjs?v=0.26-562';
import {compactState} from './save-archive.mjs?v=0.26-562';
import {serviceAudit} from './service-audit.mjs?v=0.26-562';

const sold=run(synchronize(accept(sample()),55000).state,'deliver');
const archive=()=>compactState({...structuredClone(sold),day:500});
function verify({activeState,chunks}){
  const audit=serviceAudit(activeState);
  for(const c of chunks)audit.read(c);
  audit.finish();
  return activeState;
}
test('A561-F05 closed service is counted once',()=>{
  const s=verify(archive());
  assert.equal(s.cash,5008400);
  assert.equal(s.trade.serviceContacts[jobOf(sold).customerId].visits,1);
  const r=financeReport(s,assets(s),0).totals;
  assert.deepEqual([r.cashIn,r.cashOut,r.profit],[23800,15400,8400]);
});
test('A561-F05 reject each column, missing/duplicate days and corrupted aggregates',()=>{
  for(const mutate of [
    ...Array.from({length:13},(_,i)=>a=>a.dailyRollups[0][i]+=2380000),
    a=>a.dailyRollups.pop(),a=>a.dailyRollups.push(a.dailyRollups[0]),
    a=>a.revenue++,a=>a.refund++,a=>a.interest++,a=>a.salesCost++
  ]){
    const fixture=archive();
    mutate(fixture.activeState.archiveSummary);
    assert.throws(()=>verify(fixture),/Arşiv finans/);
  }
});
test('A561-F05 mixed daily, monthly and lifetime flows separate borrowing from profit',()=>{
  const s=structuredClone(sold);
  s.day=500;
  s.ledger.push({day:480,kind:'loan',category:'loan',amount:100},
    {day:485,kind:'expense',category:'interest',amount:5},
    {day:500,kind:'expense',category:'wages',amount:20});
  const fixture=compactState(s,{minWindowDays:1});
  const x=verify(fixture);
  for(const [period,profit,cash] of [[1,-20,-20],[30,-25,75],[0,8375,8475]]){
    const r=financeReport(x,assets(x),period).periodTotals;
    assert.equal(r.profit,profit);
    assert.equal(r.cashIn-r.cashOut,cash);
  }
  const rows=x.archiveSummary.dailyRollups;
  rows[0][3]++;rows[1][3]--;
  assert.throws(()=>verify(fixture),/Arşiv finans/);
});
test('A561-F05 legacy summary rebuild requires complete history and preserves cash',()=>{
  const fixture=archive(), summary=fixture.activeState.archiveSummary;
  const expected=structuredClone(summary.dailyRollups);
  delete summary.archivedSnapshotsCount;
  summary.dailyRollups[0][3]+=2380000;
  const incomplete=structuredClone(fixture);
  incomplete.chunks=[];
  assert.throws(()=>verify(incomplete));
  assert.equal(verify(fixture).cash,5008400);
  assert.deepEqual(summary.dailyRollups,expected);
  assert.equal(verify(fixture).archiveSummary.revenue,2380000);
});
test('A561-F05 return reverses margin on return day independently from cash',()=>{
  const s=structuredClone(sold);
  s.day=500;
  s.sales=Array.from({length:250},()=>({name:'held',price:10,spent:10,day:500}));
  s.sales.push({name:'returned',price:100,spent:70,day:40,returnedDay:42,settlementSplit:true});
  s.ledger.push({day:43,kind:'expense',category:'refund',amount:100});
  const fixture=compactState(s);
  const a=verify(fixture).archiveSummary;
  assert.equal(a.refund,10000);
  assert.deepEqual(a.dailyRollups.filter(r=>r[0]>=40).map(r=>[r[0],r[2],r[3]-r[4]]),
    [[40,0,3000],[42,0,-3000],[43,10000,0]]);
  a.dailyRollups.find(r=>r[0]===42)[6]=0;
  assert.throws(()=>verify(fixture),/Arşiv finans/);
});
