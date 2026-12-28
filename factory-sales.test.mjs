import {financeReport} from './finance.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { assets,newGame,perform,synchronize,loadGame,STORAGE_KEY} from './game.mjs?v=0.27-4431';
import {testDealerCommand,usedSlots,getShowroomSnapshot} from './dealer-core.mjs?v=0.27-4431';
import {factoryCatalog,factoryCommand} from './factory.mjs?v=0.27-4431';
import {HOUR_MS,startClock} from './clock.mjs?v=0.27-34';
import {compactState} from './save-archive.mjs?v=0.27-34';
import {serviceAudit} from './service-audit.mjs?v=0.27-4431';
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
import {pdiStatus,pdiPlan} from './pdi.mjs?v=0.27-4431';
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
import {saleCommand,brandResults} from './factory-sales.mjs?v=0.27-4431';
const bike=s=>branch(s).garage[0];
const cmd=(s,type,price)=>saleCommand(branch(s),bike(s),type,price??bike(s).newBuyer?.price);
const run=(s,c)=>act(s,'factory-sale',bike(s)?.id,c);
const trade=(s,type,price)=>run(s,cmd(s,type,price));
const arrival=()=>reload(advance(order(fresh()),51));
const ready=()=>reload(advance(start(hire(arrival())),6));
test('financed MT-25: open, bargain, reserve, cancel, deliver once, debt and earnings',()=>{
 let s=ready();
 assert.equal(bike(s).spent,128960);
 const cash=s.cash,debt=risk(s).debt,base=financeReport(s,assets(s),0).totals.profit;
 s=reload(trade(s,'meet',141000));
 const m=bike(s).newBuyer;
 assert.equal(m.status,'open');
 if(m.price<141000)s=reload(trade(s,'counter',141000));
 if(bike(s).newBuyer.status==='open')s=trade(s,'accept');
 assert.equal(pdiStatus(bike(s)),'Rezerve');
 const stale=cmd(s,'deliver');
 assert.equal(brandResults(s,'Yamaha').month,0);
 assert.equal(s.cash,cash);
 assert.throws(()=>trade(s,'meet',140000));
 s=reload(trade(s,'cancel'));
 assert.throws(()=>run(s,stale));
 s=reload(trade(trade(s,'meet',141000),'accept'));
 const c=cmd(s,'deliver'),id=bike(s).id;
 s=reload(run(s,c));
 assert.throws(()=>act(s,'factory-sale',id,c));
 assert.equal(s.cash,cash+c.price);
 assert.equal(risk(s).debt,debt);
 assert.equal(branch(s).garage.length,0);
 assert.equal(usedSlots(branch(s)),0);
 assert.equal(brandResults(s,'Yamaha').month,1);
 assert.equal(brandResults(s,'Yamaha').year,1);
 assert.equal(brandResults(s,'Honda').year,0);
 assert.equal(s.sales[0].profit,c.price-128960);
 assert.equal(financeReport(s,assets(s),0).totals.profit-base,c.price-128960);
 for(const mutate of [s=>s.sales.pop(),s=>s.ledger.push(s.ledger[0]),s=>s.sales[0].price++,s=>s.sales.push(s.sales[0])]){
   const bad=structuredClone(s);mutate(bad);assert.throws(()=>reload(bad));
 }
 const {activeState,chunks}=compactState({...s,day:200});
 const audit=serviceAudit(activeState);for(const chunk of chunks)audit.read(chunk);audit.finish();
});
test('A4.2 cash Delight 125 order preserves 35,910 after restore and delivery',()=>{
 let s=hire(fresh());
 s=send(s,create(s,1,'Yamaha','yamaha-delight125'));
 const o=branch(s).factoryOrders[0];
 delete o.eta;delete o.tariff;delete o.term;o.unit=35460;
 s=reload(advance(send(s,update(s)),52));
 assert.throws(()=>trade(s,'meet',39400));
 s=reload(advance(start(s),4));
 assert.equal(bike(s).spent,35910);
 s=reload(trade(trade(s,'meet',39400),'accept'));
 const price=bike(s).newBuyer.price;
 s=reload(trade(s,'deliver'));
 assert.equal(s.sales[0].profit,price-35910);
 assert.equal(risk(s).debt,0);
});
test('suspended and terminated contracts block delivery but keep stock and liabilities',()=>{
 let s=trade(trade(ready(),'meet',140000),'accept');
 const debt=risk(s).debt;
 for(const action of ['suspend','terminate']){
   s=reload(dealer(s,action,{brandId:'Yamaha'}));
   assert.throws(()=>trade(s,'deliver'));
   assert.throws(()=>trade(trade(s,'cancel'),'meet',140000));
   assert.equal(usedSlots(branch(s)),1);
   assert.equal(risk(s).debt,debt);
 }
});
test('demo: PDI, reject, retire unused, lock, offline return after suspension and termination',()=>{
 assert.throws(()=>trade(arrival(),'demo-on'));
 const original=ready();
 const demo=trade(original,'demo-on');
 assert.equal(pdiStatus(bike(demo)),'Demo');
 const pending=trade(demo,'demo-request');
 assert.throws(()=>trade(pending,'demo-request'));
 const rejected=trade(pending,'demo-reject');
 assert.equal(rejected.cash,demo.cash);
 assert.equal(pdiStatus(bike(trade(trade(rejected,'demo-close'),'demo-off'))),'Satışa hazır');
 const go=cmd(pending,'demo-start');
 const riding=reload(run(pending,go));
 assert.equal(usedSlots(branch(riding)),1);
 assert.ok(!getShowroomSnapshot(branch(riding)).displaySlots.includes(bike(riding).id));
 assert.throws(()=>run(riding,go));
 for(const type of ['meet','demo-request','demo-off','demo-start','demo-close','deliver'])assert.throws(()=>trade(riding,type,141000));
 assert.throws(()=>act(riding,'transfer-bike',bike(riding).id,2));
 assert.equal(riding.ledger.filter(x=>x.category==='demo').length,1);
 assert.equal(bike(pending).demo.ride,undefined);
 for(const suspended of [false,true]){
  let s=riding;
  if(suspended){
   assert.throws(()=>trade(dealer(pending,'suspend',{brandId:'Yamaha'}),'demo-start'));
   s=dealer(dealer(s,'suspend',{brandId:'Yamaha'}),'terminate',{brandId:'Yamaha'});
  }
  assert.ok(bike(reload(advance(s,.2))).demo.ride);
  s=reload(advance(s,1));
  const v=bike(s);
  assert.ok(v.km>0&&v.condition<100&&v.demo.fuelUsed>0);
  assert.ok(getShowroomSnapshot(branch(s)).displaySlots.includes(v.id));
  assert.equal(v.demo.history.length,1);
  assert.equal(v.spent,128960);
  assert.equal(risk(s).debt,risk(original).debt);
  assert.equal(s.sales.length,0);
  s=reload(trade(trade(s,'demo-close'),'demo-off'));
  assert.equal(bike(s).km,v.km);
  assert.throws(()=>trade(s,'meet',141000));
  if(suspended)assert.throws(()=>trade(s,'demo-on'));
 }
});
test('interested rider negotiates only for another PDI-ready unit',()=>{
 let s=advance(order(hire(ready()),'yamaha-mt25',0),51);
 s=reload(advance(start(s,1),6));
 s=trade(s,'demo-on');
 for(let i=0;i<20;i++){
   s=trade(s,'demo-request');
   assert.throws(()=>trade({...s,cash:0},'demo-start'));
   s=reload(advance(trade(s,'demo-start'),1));
   if(bike(s).demo.request.status==='lead')break;
   s=trade(s,'demo-close');
 }
 const name=bike(s).demo.request.name;
 const id=branch(s).garage[1].id;
 assert.throws(()=>trade(s,'demo-follow',bike(s).id));
 s=reload(trade(s,'demo-follow',id));
 assert.equal(branch(s).garage[1].newBuyer.profile.name,name);
 assert.equal(bike(s).newBuyer,undefined);
 assert.equal(s.sales.length,0);
});
import {usedQuote} from './factory-sales.mjs?v=0.27-4431';
test('A4.4.3.1 retired demo: used negotiation, cash and archived proof without brand credit',()=>{
 const road=trade(trade(trade(ready(),'demo-on'),'demo-request'),'demo-start');
 assert.throws(()=>trade(road,'used-meet',100000));
 const s=reload(trade(trade(advance(road,1),'demo-close'),'demo-off'));
 const v=bike(s),cash=s.cash,debt=risk(s).debt;
 const value=usedQuote(s,branch(s),v).value;
 assert.ok(value>0);
 const before=financeReport(s,assets(s),0).totals.profit;
 assert.throws(()=>trade(s,'meet',v.value));
 let t=reload(trade(s,'used-meet',value));
 assert.throws(()=>trade(t,'demo-on'));
 const bid=bike(t).newBuyer.price;
 if(bid<value){
   const bargained=reload(trade(t,'counter',bid+1));
   assert.ok(bike(bargained).newBuyer.round>=1);
 }
 t=reload(trade(t,'accept'));
 const c=cmd(t,'deliver');
 const sold=reload(run(t,c));
 assert.throws(()=>act(sold,'factory-sale',v.id,c));
 assert.equal(usedSlots(branch(sold)),0);
 assert.equal(sold.cash,cash+bid);
 assert.equal(risk(sold).debt,debt);
 assert.equal(sold.sales[0].profit,bid-v.spent);
 assert.equal(financeReport(sold,assets(sold),0).totals.profit-before,bid-v.spent);
 for(const k of ['km','year','condition','color','colorName','spent'])assert.equal(sold.sales[0][k],v[k]);
 assert.deepEqual(branch(sold).factoryOrders[0].deliveries[0].demo,v.demo);
 assert.equal(brandResults(sold,'Yamaha').month,0);
 assert.equal(brandResults(sold,'Yamaha').year,0);
 const {activeState,chunks}=compactState({...sold,day:200});
 const audit=serviceAudit(activeState);for(const chunk of chunks)audit.read(chunk);audit.finish();
 for(const mutate of [s=>s.sales.pop(),s=>s.sales.push(s.sales[0]),s=>s.sales[0].km++,s=>s.ledger.push(s.ledger[0]),s=>branch(s).factoryOrders[0].deliveries[0].demo.history.pop()]){
   const bad=structuredClone(sold);mutate(bad);assert.throws(()=>reload(bad));
 }
});
