import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,perform,synchronize,loadGame,assets,STORAGE_KEY} from './game.mjs?v=0.27-42';
import {dealerBrands,testDealerCommand,getInvestmentQuote,usedSlots,getShowroomSnapshot} from './dealer-core.mjs?v=0.27-42';
import {factoryCatalog,factoryCommand,orderStep,factoryTime} from './factory.mjs?v=0.27-42';
import {HOUR_MS,startClock} from './clock.mjs?v=0.27-34';
import {financeReport} from './finance.mjs?v=0.27-34';
import {compactState} from './save-archive.mjs?v=0.27-34';
import {serviceAudit} from './service-audit.mjs?v=0.27-42';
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
test('19 brands: only explicit current production, years, paints and technical data',()=>{
 let s=fresh(),total=0,eligible=0;
 assert.equal(dealerBrands.length,19);
 for(const brand of dealerBrands){
   if(brand!=='Yamaha')s=enable(s,brand);
   const rows=factoryCatalog(s,branch(s),brand);
   total+=rows.length;if(rows.length)eligible++;
   for(const p of rows)assert.ok(p.year===2025&&p.brandId===brand&&p.cc&&p.hp&&p.colors.length&&p.remaining===p.limit);
 }
 assert.deepEqual([eligible,total],[12,32]);
 assert.throws(()=>send(s,create(s,1,'Yamaha','honda-pcx125')));
 assert.throws(()=>send(s,create(s,1,'Yamaha','yamaha-ybr125')));
});
test('holds, duplicate actions, cancellation and brand isolation',()=>{
 let s=enable(fresh(),'KTM');
 const c=create(s);
 for(const qty of [0,-1,1.5,3,NaN])assert.throws(()=>send(s,{...c,qty}));
 assert.throws(()=>send({...s,cash:1},c));
 assert.throws(()=>send({...s,depositLiabilities:s.cash},c));
 assert.throws(()=>send(s,{...c,color:'wrong'}));
 s=send(s,c);assert.throws(()=>send(s,c));
 const next=send(s,create(s,1,'KTM','ktm-duke990'));
 assert.equal(usedSlots(branch(next)),2);
 assert.equal(usedSlots(branch(s)),1);
 assert.throws(()=>send(next,create(next)));
 const cancel=update(next,'cancel');
 s=send(next,cancel);
 assert.throws(()=>send(s,cancel));
 assert.equal(usedSlots(branch(s)),1);
 assert.equal(s.cash,next.cash);
 assert.equal(factoryCatalog(s,branch(s),'KTM')[0].remaining,2);
 s=send(s,update(s,'pay',1));
 assert.equal(reload(s).ledger.filter(x=>x.factoryId).length,1);
});
test('paid in transit survives suspension, termination, offline time and reload; PDI cannot sell',()=>{
 let s=fresh();
 const net=assets(s).net;
 s=send(s,create(s,2));
 const pay=update(s);
 assert.throws(()=>send({...s,cash:0},pay));
 assert.throws(()=>send(s,{...pay,total:1}));
 s=send(s,pay);
 assert.equal(assets(s).net,net);
 assert.equal(financeReport(s,assets(s),0).totals.profit,0);
 assert.throws(()=>send(s,pay));assert.throws(()=>send(s,update(s,'cancel')));
 for(const action of ['suspend','terminate']){
   s=dealer(s,action,{brandId:'Yamaha'});
   assert.equal(factoryCatalog(s,branch(s),'Yamaha').length,0);
   assert.throws(()=>send(s,create(s)));
   s=reload(s);
 }
 const original=s;
 for(const [hour,step] of [[0,1],[2,2],[12,3],[47,3],[48,4],[50,5],[72,5]]){
   s=reload(synchronize(s,hour*HOUR_MS).state);
   const b=branch(s);
   assert.equal(orderStep(b.factoryOrders[0],factoryTime(s)),step);
   assert.equal(b.garage.length,hour>=48?2:0);
   assert.equal(usedSlots(b),2);
 }
 const offline=reload(synchronize(original,72*HOUR_MS).state);
 assert.deepEqual(branch(offline).garage.map(v=>v.id),branch(s).garage.map(v=>v.id));
 assert.equal(s.cash,offline.cash);
 assert.equal(s.ledger.filter(r=>r.factoryId).length,1);
 for(const v of branch(s).garage){
   assert.equal(v.stage,'pdi');
   for(const action of ['sell','list','inspect','transfer-bike','rent'])assert.throws(()=>perform(s,action,v.id));
 }
 for(const mutate of [s=>s.ledger.push(s.ledger.find(r=>r.factoryId)),s=>branch(s).garage.pop(),s=>branch(s).garage[0].stage='ready',s=>branch(s).factoryOrders[0].unit=1,s=>s.ledger.find(r=>r.factoryId).amount=1]){
   const bad=structuredClone(s);mutate(bad);assert.throws(()=>reload(bad));
 }
 const {activeState,chunks}=compactState({...s,day:200});
 function audit(){const a=serviceAudit(activeState);for(const chunk of chunks)a.read(chunk);a.finish();}
 audit();chunks.flatMap(c=>c.ledger).find(r=>r.factoryId).amount=1;assert.throws(audit);
});
test('120 capacity including reservations, no 121st and no seventh factory unit',()=>{
 let s=fresh();branch(s).tier=4;
 for(let i=0;i<5;i++)s=dealer(s,'invest',getInvestmentQuote(branch(s),'warehouse'));
 s=send(s,create(s,6));assert.throws(()=>send(s,create(s,1)));
 s=send(s,update(s));
 branch(s).garage=Array.from({length:114},(_,slot)=>({id:'old'+slot,name:'Yamaha MT-07',year:2022,km:100,price:100000,value:150000,spent:100000,condition:95,slot,stage:'ready',faults:[],damageHistory:[]}));
 assert.equal(getShowroomSnapshot(branch(s)).availableStockSlots,0);
 assert.throws(()=>dealer(s,'reserve',{}));
 s=reload(synchronize(s,51*HOUR_MS).state);
 assert.equal(branch(s).garage.length,120);
 assert.equal(new Set(branch(s).garage.map(v=>v.slot)).size,120);
});

import {dealerCommand} from './dealer-core.mjs';
import {risk,balance,performanceFor,profile} from './dealer-economy.mjs';
import {DAY_MS} from './clock.mjs';
test('career approval requires actual resources, test commands cannot be serialized',()=>{
 const request=s=>perform(s,'dealer',undefined,dealerCommand(branch(s),'request',{brandId:'RKS'})).state;
 let s=newGame();
 assert.throws(()=>perform(s,'dealer',undefined,JSON.parse(JSON.stringify(testDealerCommand(branch(s),'apply',{brandId:'RKS'})))));
 s=request(s);
 assert.equal(branch(s).dealer.contracts[0].status,'rejected');
 s=request(perform({...s,cash:200000},'hire-worker',undefined,'sales').state);
 assert.equal(branch(reload(s)).dealer.contracts[0].status,'active');
 for(const brand of dealerBrands)assert.ok(profile(brand).credit>0);
});
for(const term of [30,60,90])test('finance '+term+' days, offline, immutable ledger and single collection',()=>{
 let s=fresh();
 const before=assets(s).net;
 s=send(s,{...create(s),term});
 const pay=update(s);
 s=reload(send(s,pay));
 assert.throws(()=>send(s,pay));
 const debt=risk(s);
 assert.ok(debt.debt>0&&debt.fees>0);
 assert.equal(assets(s).net,before-debt.fees);
 const bad=structuredClone(s);branch(bad).factoryOrders[0].term=term===30?60:30;
 assert.throws(()=>reload(bad));
 s=reload(synchronize(s,3*DAY_MS).state);
 const cmd=command(s,'settle',{brandId:'Yamaha',id:'F1-0001',total:debt.debt});
 assert.throws(()=>send({...s,cash:0},cmd));
 assert.throws(()=>send(s,{...cmd,total:1}));
 const net=assets(s).net;
 s=reload(send(s,cmd));
 assert.equal(assets(s).net,net);
 assert.equal(risk(s).debt,0);
 assert.throws(()=>send(s,cmd));
 const {activeState,chunks}=compactState({...s,day:200});
 const audit=serviceAudit(activeState);for(const chunk of chunks)audit.read(chunk);audit.finish();
});
test('late debt suspends and terminates without forfeiting inventory or debt',()=>{
 let s=fresh();s=send(s,{...create(s),term:30});s=send(s,update(s));
 for(const day of [30,31,60,61]){
   s=reload(synchronize(s,day*DAY_MS).state);
   assert.equal(branch(s).dealer.contracts[0].status,day===30?'active':day===61?'terminated':'suspended');
 }
 assert.throws(()=>perform(s,'borrow',undefined,1000));
 assert.equal(branch(s).garage.length,1);
 assert.ok(balance(branch(s).factoryOrders[0],s.day).penalty>0);
 s=reload(send(s,command(s,'settle',{brandId:'Yamaha',id:'F1-0001',total:risk(s).debt})));
 assert.equal(risk(s).debt,0);
});
test('credit checks at payment include all branches, brand, bank and prior reservations',()=>{
 let s=fresh();
 assert.throws(()=>send(s,{...create(s),term:31}));
 assert.throws(()=>send({...s,debt:1999999},{...create(s),term:30}));
 branch(s).tier=4;
 s=send(s,{...create(s,4),term:90});
 s=send(s,{...create(s,2),term:90});
 s=send(s,update(s));
 s=send(s,update(s,'pay',1));
 assert.throws(()=>send(s,{...create(s,1,'Yamaha','yamaha-r25'),term:30}));
});
test('legacy reservation keeps original quote and lead time',()=>{
 let s=fresh();s=send(s,create(s));
 const o=branch(s).factoryOrders[0];
 delete o.term;delete o.tariff;delete o.eta;o.unit=126900;
 s=reload(send(reload(s),update(s)));
 assert.equal(branch(s).factoryOrders[0].unit,126900);
});
test('target projection excludes used, pending, wrong brand and duplicate sales',()=>{
 const sale={brandId:'Yamaha',day:10,origin:'factory',factoryId:'F1-0001',price:100000};
 const sales=Array.from({length:5},(_,i)=>({...sale,vehicleId:sale.factoryId+':'+i}));
 const clear=new Set(sales.map(x=>x.vehicleId));
 sales[0].origin='used';sales.push(sales[1]);
 assert.equal(performanceFor('Yamaha',20,sales,new Set()).month,0);
 assert.equal(performanceFor('Honda',20,sales,clear).year,0);
 assert.deepEqual(performanceFor('Yamaha',20,sales,clear),{month:4,year:4,score:55,bonus:4000,support:1000});
 assert.equal(performanceFor('Yamaha',31,sales,clear).month,0);
});
