import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,perform,loadGame,assets,branchCapacity,nextBranchTier,STORAGE_KEY} from './game.mjs?v=0.27-34';
import {dealerBrands,testDealerCommand,getInvestmentQuote,getShowroomSnapshot,usedSlots} from './dealer-core.mjs?v=0.27-34';
import {compactState} from './save-archive.mjs?v=0.27-34';
import {serviceAudit} from './service-audit.mjs?v=0.27-34';
import {financeReport} from './finance.mjs?v=0.27-34';

const load=s=>loadGame({getItem:k=>k===STORAGE_KEY?JSON.stringify(s):null});
const fresh=()=>({...newGame(),cash:30000000});
const cmd=(s,a,fields)=>testDealerCommand(s.branches[0],a,fields);
const act=(s,c)=>perform(s,'dealer',undefined,c);
const invest=(s,key)=>cmd(s,'invest',getInvestmentQuote(s.branches[0],key));
const vm=s=>getShowroomSnapshot(s.branches[0]);
test('legacy 2/4/6/10 and tier rights survive reads without charge or free capacity',()=>{
  for(const [i,n] of [2,4,6,10].entries()){
    const s=fresh();s.branches[0].level=i+1;
    const x=load(s);assert.equal(x.cash,s.cash);assert.deepEqual(x.ledger,[]);
    assert.equal(vm(x).totalStockCapacity,n);assert.equal(vm(x).warehouseLevel,0);
    assert.ok(vm(x).contracts.every(c=>c.status==='eligible'));
  }
});
test('D1–D5 follow branch only, S1 unchanged, office credits only base investment',()=>{
  for(const [i,n] of [7,15,30,60,120].entries()){
    let s=fresh();s.branches[0].tier=i;
    for(let d=0;d<=i;d++)s=act(s,invest(s,'warehouse')).state;
    assert.equal(branchCapacity(load(s).branches[0]),n);
    assert.equal(vm(s).displayCapacity,2);
    assert.equal(s.cash,30000000-[150000,350000,800000,1800000,4000000][i]);
    if(i<4)assert.throws(()=>act(s,invest(s,'warehouse')));
  }
  let s=fresh();s=act(s,invest(s,'warehouse')).state;
  const plan=nextBranchTier(s.branches[0]);assert.equal(plan.capacity,5);
  s=perform(s,'upgrade-office',undefined,plan).state;
  assert.equal(vm(s).totalStockCapacity,10);
  assert.equal(s.cash,29100000);
});
test('showroom increments, stale quote, capital, immutable projection and deposit protection',()=>{
  let s=fresh();const initial=assets(s).net;
  for(const [i,n] of [2,4,6,10,16].entries()){
    const v=vm(s);assert.equal(v.displayCapacity,n);assert.equal(v.deliveryCapacity,[0,1,1,2,2][i]);
    assert.throws(()=>v.displaySlots.push('fake'));
    if(i===4)break;
    const c=invest(s,'showroom');
    assert.throws(()=>act({...s,depositLiabilities:s.cash},c));
    const next=act(s,{...c,amountCents:1}).state;
    assert.throws(()=>act(next,c));assert.equal(vm(s).revision,i);
    s=load(next);
  }
  assert.equal(s.cash,28500000);assert.equal(s.ledger.length,4);
  assert.equal(assets(s).net,initial);assert.equal(financeReport(s,assets(s),0).totals.profit,0);
});
test('19 brands, legal lifecycle, separate terminal event and new contract identity',()=>{
  assert.equal(dealerBrands.length,19);
  let s=fresh();
  for(const brandId of dealerBrands){
    const run=a=>{const r=act(s,cmd(s,a,{brandId}));s=r.state;return r.event;};
    assert.throws(()=>run('activate'));
    const first=run('apply');run('reject');assert.notEqual(run('apply').contractId,first.contractId);
    for(const a of ['approve','activate','suspend','resume'])run(a);
    assert.equal(run('expire').type,'DEALERSHIP_ENDED');
    run('apply');run('approve');assert.equal(run('terminate').status,'terminated');
    assert.throws(()=>run('resume'));
  }
  assert.equal(load(s).ledger.length,0);assert.equal(s.cash,30000000);
});
test('capacity holds, transfer consumes once and preserves unique ownership',()=>{
  let s=perform(fresh(),'open-office',undefined,{tier:0,province:34}).state;
  const b=s.branches[1];
  b.garage.push({id:'stock',name:'Yamaha MT-07',year:2022,km:100,price:100000,value:150000,
    spent:100000,condition:95,slot:0,stage:'ready',faults:[],damageHistory:[]});
  const a=act(s,cmd(s,'reserve'));s=act(a.state,cmd(a.state,'reserve')).state;
  assert.throws(()=>act(s,cmd(s,'reserve')));
  assert.throws(()=>perform(s,'transfer-bike','stock',1,2));
  const consume=cmd(s,'consume',{reservationId:a.event.reservationId});
  s=perform(s,'transfer-bike','stock',consume,2).state;
  assert.equal(usedSlots(s.branches[0]),2);assert.equal(s.branches[1].garage.length,0);
  assert.throws(()=>perform(s,'transfer-bike','stock',consume,2));
  s=load(s);s.branches[1].garage.push(s.branches[0].garage[0]);assert.throws(()=>load(s));
});
test('active and archived investment proofs reject duplicates, bad amounts, missing rows and free levels',()=>{
  let s=fresh();s=act(s,invest(s,'showroom')).state;
  for(const edit of [x=>x.ledger.pop(),x=>x.ledger.push(x.ledger[0]),x=>x.ledger[0].amount++,x=>x.branches[0].dealer.showroom++]){
    const x=structuredClone(s);edit(x);assert.throws(()=>load(x));
  }
  const {activeState,chunks}=compactState({...s,day:200});
  function audit(){
    const a=serviceAudit(activeState);for(const c of chunks)a.read(c);a.finish();
  }
  audit();chunks[0].ledger[0].dealerOp='dealer:1:99';assert.throws(audit);
});
test('120 real slots survive reload with S1, no 121st hold and no duplicate stock',()=>{
  let s=fresh();s.branches[0].tier=4;
  for(let i=0;i<5;i++)s=act(s,invest(s,'warehouse')).state;
  s.branches[0].garage=Array.from({length:120},(_,slot)=>({id:'owned-'+slot,name:'Yamaha MT-07',year:2022,
    km:100,price:100000,value:150000,spent:100000,condition:95,slot,stage:'ready',faults:[],damageHistory:[]}));
  const x=load(s),v=vm(x);
  assert.equal(v.availableStockSlots,0);assert.equal(v.displaySlots.length,2);
  assert.equal(v.vehicles.filter(m=>m.location==='warehouse').length,80);
  assert.throws(()=>act(x,cmd(x,'reserve')));
  x.branches[0].garage[119].id='owned-0';assert.throws(()=>load(x));
});
