import {financeReport} from './finance.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { assets,newGame,perform,synchronize,loadGame,STORAGE_KEY} from './game.mjs?v=0.27-45';
import {testDealerCommand,usedSlots,getShowroomSnapshot} from './dealer-core.mjs?v=0.27-45';
import {factoryCatalog,factoryCommand} from './factory.mjs?v=0.27-45';
import {HOUR_MS,startClock} from './clock.mjs?v=0.27-34';
import {compactState} from './save-archive.mjs?v=0.27-34';
import {serviceAudit} from './service-audit.mjs?v=0.27-45';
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
import {pdiStatus,pdiPlan} from './pdi.mjs?v=0.27-45';
import {risk} from './dealer-economy.mjs?v=0.27-45';
import {workshopView} from './service-view.mjs';
const act=(s,...args)=>perform(s,...args).state;
const advance=(s,h)=>synchronize(s,s.clock.wall+h*HOUR_MS).state;
const start=(s,i=0)=>act(s,'start-pdi',branch(s).garage[i].id);
const hire=(s,role='master')=>act(s,'hire-worker',undefined,role);
function order(s,model='yamaha-mt25',term=60){
 s=send(s,{...create(s,1,'Yamaha',model),term});
 return send(s,update(s,'pay',branch(s).factoryOrders.length-1));
}
import {saleCommand,brandResults} from './factory-sales.mjs?v=0.27-45';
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
import {usedQuote} from './factory-sales.mjs?v=0.27-45';
test('A4.5 retired demo: used negotiation, cash and archived proof without brand credit',()=>{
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

import {certificates,incident,verdict} from './manufacturer.mjs?v=0.27-45';
const newDelivery=()=>trade(trade(trade(ready(),'meet',141000),'accept'),'deliver');
const cert=s=>certificates(branch(s))[0];
const claim=s=>branch(s).oemJobs.at(-1);
const request=s=>act(s,'oem-submit',incident(branch(s),cert(s),s.day).id);
const oemRows=s=>s.ledger.filter(r=>r.category?.startsWith('oem_'));
test('manufacturer: legacy dated certificate, coverage and isolated demo',()=>{
 const old=newDelivery();
 assert.equal(branch(old).factoryOrders[0].deliveries[0].warranty.start,old.day);
 delete branch(old).factoryOrders[0].deliveries[0].warranty;
 const s=reload(advance(old,48)),c=cert(s);
 assert.equal(branch(s).factoryOrders[0].deliveries[0].warranty.start,old.day);
 assert.equal(c.start,s.sales[0].day);
 assert.equal(c.customer,s.sales[0].customer);
 assert.equal(c.vin,s.sales[0].vehicleId);
 assert.equal(verdict(c,c.end,c.limit-1,0),'Onaylandı');
 assert.notEqual(verdict(c,c.end+1,0,0),'Onaylandı');
 assert.notEqual(verdict(c,c.start,c.limit,0),'Onaylandı');
 for(const cause of [1,2,3])assert.notEqual(verdict(c,c.start,0,cause),'Onaylandı');
 const d=trade(trade(advance(trade(trade(trade(ready(),'demo-on'),'demo-request'),'demo-start'),1),'demo-close'),'demo-off');
 assert.equal(certificates(branch(trade(trade(trade(d,'used-meet',120000),'accept'),'deliver'))).length,0);
});
test('manufacturer: review, no staff, shared lift, liability, reimbursement and audit',()=>{
 let s=advance(newDelivery(),72);
 const id=incident(branch(s),cert(s),s.day).id;
 assert.throws(()=>request(dealer(s,'suspend',{brandId:'Yamaha'})));
 s=reload(request(s));
 assert.throws(()=>act(s,'oem-submit',id));
 assert.equal(claim(s).status,'pendingReview');
 const debt=risk(s).debt;
 const stopped=dealer(dealer(s,'suspend',{brandId:'Yamaha'}),'terminate',{brandId:'Yamaha'});
 const noStaff=structuredClone(s);branch(noStaff).workers=[];
 const queued=advance(noStaff,30);
 assert.equal(claim(queued).status,'queued');
 assert.equal(oemRows(queued).length,0);
 s=reload(advance(stopped,24-s.clock.offset/HOUR_MS+.1));
 assert.equal(claim(s).status,'working');
 assert.equal(workshopView(branch(s)).garage.find(v=>v.id===id).serviceKind,'Üretici');
 assert.equal(usedSlots(branch(s)),0);
 assert.equal(oemRows(s).length,2);
 assert.throws(()=>act(s,'svc-deliver',id));
 s=reload(advance(s,5));
 assert.equal(claim(s).status,'receivable');
 assert.equal(oemRows(s).filter(r=>r.kind==='income').length,0);
 assert.throws(()=>act(s,'oem-deliver',id));
 s=reload(advance(s,24*9));
 assert.equal(claim(s).status,'paid');
 assert.equal(risk(s).debt,debt);
 assert.equal(oemRows(s).length,3);
 assert.equal(oemRows(s)[0].amount,claim(s).quote.amount/100);
 assert.equal(brandResults(s,'Yamaha').year,1);
 assert.throws(()=>act(s,'oem-deliver',id));
 assert.throws(()=>act(s,'oem-submit',id));
 for(const mutate of [t=>t.ledger.push(oemRows(t)[0]),t=>oemRows(t)[0].amount++,t=>claim(t).km++]){const t=structuredClone(s);mutate(t);assert.throws(()=>reload(t));}
 const {activeState,chunks}=compactState({...s,day:200});
 const audit=serviceAudit(activeState);for(const chunk of chunks)audit.read(chunk);audit.finish();
});
test('manufacturer: wear is declined, ordinary paid quote, no duplicate consumer payment',()=>{
 let s=hire(fresh());
 s=send(s,create(s,2));s=send(s,update(s));
 s=advance(s,51);
 s=advance(start(s,1),6);
 branch(s).garage.reverse();
 s=trade(trade(trade(s,'meet',141000),'accept'),'deliver');
 s=advance(s,72);
 s=request(s);
 s=advance(s,23-s.clock.offset/HOUR_MS);
 s=start(s);
 s=reload(advance(s,1));
 const id=claim(s).id;
 assert.equal(claim(s).status,'rejected');
 s=reload(act(s,'oem-offer',id));
 s=reload(act(s,'oem-send',id));
 assert.throws(()=>act(s,'oem-send',id));
 assert.equal(claim(s).status,'queued');
 {
   s=reload(advance(s,24));
   s=reload(act(s,'oem-deliver',id));
   assert.throws(()=>act(s,'oem-deliver',id));
   assert.equal(oemRows(s)[0].category,'oem_customer');
 }
 assert.equal(oemRows(s).filter(r=>r.category==='oem_payment').length,0);
});

test('manufacturer and PDI share one lift while the sold bike stays off the stock list',()=>{
 let s=order(newDelivery());
 s=request(advance(s,72));
 s=advance(s,23.95-s.clock.offset/HOUR_MS);
 s=start(s);
 s=reload(advance(s,.1));
 assert.equal(usedSlots(branch(s)),1);
 assert.ok(bike(s).internalJob.liftNo);
 assert.equal(claim(s).assignment?.leadWorkerId,undefined);
 assert.equal(oemRows(s).length,0);
 s=reload(advance(s,10));
 assert.ok(bike(s).pdi.completedAt);
 assert.equal(claim(s).status,'receivable');
 assert.equal(usedSlots(branch(s)),1);
});
import {pace,DAY_MS} from './clock.mjs?v=0.27-45';
import {offer,balances} from './incentives.mjs?v=0.27-45';
function deliverPromo(s){
 s=trade(trade(s,'meet',141000),'accept');
 const c=cmd(s,'campaign'),a=offer(s,bike(s),c.price);
 return run(s,{...c,campaign:a.campaign,net:a.price});
}
function simulation(speed){
 let s=hire(fresh());
 pace.set(speed,0);
 const go=ms=>{s=synchronize(s,s.clock.wall+ms/speed).state;};
 for(let i=0;i<4;i++){
  s=order(s,'yamaha-mt25',0);
  go(52*HOUR_MS);
  s=start(s);
  go(6*HOUR_MS);
  s=i<3?deliverPromo(s):trade(trade(trade(s,'meet',141000),'accept'),'deliver');
 }
 for(const day of [30,90,365]){
  let remaining=day*DAY_MS-(s.day-1)*DAY_MS-s.clock.offset;
  while(remaining>0){const ms=Math.min(remaining,30*DAY_MS);go(ms);remaining-=ms;}
  console.log(JSON.stringify({day,cash:s.cash,net:assets(s).net,loans:risk(s).debt+s.debt,balances:balances(s),sales:s.sales.length,rows:s.ledger.length}));
 }
}
import {periods,settleBrands,campaign,season} from './incentives.mjs?v=0.27-45';
import {createPace} from './clock.mjs?v=0.27-45';
if(process.env.MOTOR_SIMULATION)simulation(Number(process.env.MOTOR_SIMULATION));
test('pace: changed, paused, hidden and offline intervals do not overlap',()=>{
 const p=createPace();p.set(4,100);p.set(2,200);p.set(1,400);
 assert.equal(p.extra(0,5000),500);
 assert.equal(p.extra(150,250),200);
 p.commit(400);assert.equal(p.extra(400,6000),0);
 const original=order(fresh());
 const out=[];
 for(const x of [1,2,4]){
  const s=structuredClone(original);
  pace.set(x,s.clock.wall);
  const later=synchronize(s,s.clock.wall+3*DAY_MS/x).state;
  out.push([later.day,later.clock.offset,later.cash,later.ledger,later.branches[0].garage]);
  assert.equal(synchronize(later,later.clock.wall).state.cash,later.cash);
  pace.set(1,later.clock.wall);pace.commit(later.clock.wall);
 }
 assert.deepEqual(out[0],out[1]);assert.deepEqual(out[0],out[2]);
});
test('campaign, limits, settlement after suspension, chargeback, prior career',()=>{
 const s=ready(),cash=s.cash;
 let t=reload(deliverPromo(s));
 const d=t.sales[0];
 assert.equal(t.cash,cash+d.price);
 assert.equal(d.price,d.agreed-d.support-d.dealerDiscount);
 assert.equal(assets(t).receivables.support,d.support);
 assert.equal(balances(t).bonus,0);
 assert.equal(campaign(t,'Yamaha').count,1);
 assert.equal(offer({...s,day:46},bike(s),140000),undefined);
 assert.ok(offer({...s,day:45},bike(s),140000));
 assert.equal(offer(s,{...bike(s),year:2024},140000),undefined);
 assert.equal(offer(s,bike(s),1000000),undefined);
 assert.equal(season(92,'Yamaha').start,92);
 const refund=t=>act(t,'factory-return',d.vehicleId,d.price);
 const early=reload(refund(t));
 assert.equal(early.cash,cash);
 assert.equal(brandResults(early,'Yamaha').month,0);
 assert.equal(balances(early).support,0);
 assert.equal(branch(early).garage[0].stage,'ready');
 assert.throws(()=>refund(early));
 t=reload(advance(dealer(t,'suspend',{brandId:'Yamaha'}),24*6));
 assert.equal(balances(t).support,d.support);
 t=reload(advance(t,24));
 assert.equal(t.ledger.find(x=>x.category==='brand_support').day,d.day+7);
 assert.equal(t.ledger.filter(x=>x.category==='brand_support').length,1);
 assert.equal(balances(t).support,0);
 const after=reload(refund(t));
 assert.equal(after.cash,t.cash-d.price-d.support);
 assert.equal(brandResults(after,'Yamaha').year,0);
 assert.equal(risk(after).debt,risk(t).debt);
 assert.throws(()=>reload({...after,ledger:[...after.ledger,after.ledger[0]]}));
});
test('month and year ledgers, usage limit, no double payout or unearned credit',()=>{
 const ds=Array.from({length:44},(_,i)=>({origin:'factory',brandId:'Yamaha',contractId:'valid',pdi:{completedAt:1},id:'new:'+i,vehicleId:String(i),day:1+Math.floor(i/4)*30,price:100000,monthlyBP:100,annualBP:50}));
 const s={day:30,branches:[{factoryOrders:[{deliveries:ds}]}],cash:0,ledger:[]};
 assert.equal(balances(s).bonus,4000);
 s.day=37;settleBrands(s);settleBrands(s);assert.equal(s.cash,4000);
 ds[1].returnedDay=38;s.day=38;settleBrands(s);assert.equal(s.cash,0);
 ds.push({...ds[0],id:'new:44',day:361,vehicleId:'44'});
 s.day=365;settleBrands(s);assert.equal(balances(s).bonus,22000);
 s.day=372;settleBrands(s);settleBrands(s);
 assert.equal(s.cash,62000);
 assert.equal(periods(s).filter(x=>x.kind==='year')[0].count,44);
 assert.equal(balances(s).bonus,0);
 const t=ready();
 for(let i=0;i<3;i++)ds.push({...ds[0],campaign:'Yamaha:1',support:1000});
 assert.equal(offer({...s,day:10},bike(t),140000),undefined);
});

import {salesContract} from './factory-sales.mjs?v=0.27-4711';
test('A4.7.1.1 Yamaha MT-09 F1-0009:0 checks live branch, model, late debt and termination',()=>{
 let s=fresh();
 for(let i=0;i<8;i++){
   s=send(s,create(s));
   s=send(s,update(s,'cancel',i));
 }
 s=reload(advance(start(hire(advance(order(s,'yamaha-mt09',30),63))),12));
 const v=bike(s),b=branch(s);
 assert.equal(v.id,'F1-0009:0');
 assert.equal(v.year,2025);
 assert.ok(v.pdi.completedAt);
 assert.equal(salesContract(b,v).contract.brandId,'Yamaha');
 assert.equal(salesContract({...b,id:2},v).contract,undefined);
 assert.equal(salesContract(b,{...v,name:'Yamaha MT-25'}).contract,undefined);
 const opened=trade(s,'meet',v.value);
 assert.ok(bike(opened).newBuyer);
 const late=reload(advance(s,28*24));
 assert.match(salesContract(branch(late),bike(late)).agreement.reason,/vadesi geçti/);
 assert.throws(()=>trade(late,'meet',v.value));
 const ended=reload(advance(late,31*24));
 assert.equal(salesContract(branch(ended),bike(ended)).agreement.status,'terminated');
 assert.throws(()=>trade(ended,'meet',v.value));
 for(const state of [late,ended]){
  assert.equal(bike(state).id,v.id);
  assert.ok(risk(state).debt>0);
  assert.equal(state.sales.length,s.sales.length);
 }
});
