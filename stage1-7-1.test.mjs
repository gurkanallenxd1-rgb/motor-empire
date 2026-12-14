import {macroFor} from './economy.mjs?v=0.26-561';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,perform,synchronize,saveGame,loadGame} from './game.mjs?v=0.26-561';
import {createBuyer} from './trade.mjs?v=0.26-561';
import {reservationEvent,paymentContext} from './trade-finance.mjs?v=0.26-561';
import {DAY_MS} from './clock.mjs?v=0.26-561';

const wall=1800000000000;
const bike=s=>s.branches[0].garage[0];
const person=s=>bike(s).meetings[0];
const act=(s,type,arg)=>perform(s,type,'ios',arg).state;
function reload(s){
  const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  saveGame(storage,s);
  return loadGame(storage);
}
function fixture({cash=120000,request=true,event='return'}={}){
  let s=synchronize({...newGame(),cash:500000,listings:[]},wall).state;
  s.branches[0].garage=[{id:'ios',name:'Yamaha R25',year:2021,km:22000,price:65000,value:110000,
    province:34,stage:'ready',slot:0,spent:65000,condition:100,faults:[],damageHistory:[],color:'#3560ab',colorName:'Mavi'}];
  s=act(s,'list-strategy',{strategy:'repaired',price:120000});
  const b=bike(s),m=createBuyer(b,1,0,65,110000);
  for(let i=0;reservationEvent({meetingId:m.id,createdDay:1})!==event;i++) m.id='ios-'+i;
  m.price=100000;
  m.limit=110000;
  Object.assign(m.profile,{cashBudget:cash,creditEligible:true,monthlyIncome:100000});
  Object.assign(m.financingProfile,{cashBudget:cash,creditEligible:true,monthlyIncome:100000});
  m.creditRequest=request?{requestedBy:'buyer',bankId:'anadolu',termMonths:24,downPayment:30000}:null;
  m.creditDecisions={anadolu:{approved:true},marmara:{approved:false}};
  m.depositOffer={days:1,deposit:10000};
  m.tradeIn={status:'agreed',agreedValue:25000,offeredValue:25000,marketValue:25000,log:[],
    bike:{id:'other',value:25000,price:25000,province:34,name:'Honda PCX 125',year:2023,condition:94,km:20000,faults:[],damageHistory:[]}};
  b.meetings=[m];
  b.nextVisit=99;
  return s;
}
const jump=(s,days)=>synchronize(s,s.clock.wall+days*DAY_MS).state;
const reserve=(s,terms)=>act(s,'reserve-bike',{meetingId:person(s).id,deposit:10000,days:3,terms});
const apply=(s,bankId='anadolu',useTradeIn=false)=>act(s,'apply-credit',{meetingId:person(s).id,bankId,downPayment:30000,termMonths:24,useTradeIn});
const sell=(s,useTradeIn=false,useCredit=false)=>act(s,'sell',{meetingId:person(s).id,useTradeIn,useCredit});
const refunds=s=>s.ledger.filter(e=>e.category==='deposit_refund');

test('iPhone: only the returning owner can complete a reserved sale, including after reload',()=>{
  const s=reserve(fixture());
  assert.equal(bike(s).reservation.returnDay,2);
  assert.equal(bike(s).reservation.expiresDay,4);
  assert.throws(()=>sell(s),/bekleniyor/);
  assert.throws(()=>act(s,'sell','other'),/rezerve/);
  assert.throws(()=>act(s,'cancel-reservation',{reason:'expired'}));
  const returned=reload(jump(reload(s),1));
  assert.equal(bike(returned).reservation.returnedDay,2);
  assert.equal(returned.inbox.items.filter(i=>i.title.includes('geri döndü')).length,1);
  const sold=sell(returned);
  assert.equal(sold.cash-returned.cash,90000);
  assert.equal(sold.depositLiabilities??0,0);
  assert.equal(sold.branches[0].garage.length,0);
  assert.throws(()=>act(sold,'sell',person(s).id));
  assert.equal(refunds(jump(sold,4)).length,0);
});

for(const reason of ['customer','gallery','bank','expired']) for(const refund of [true,false]){
  test('Kapora · '+reason+' · '+(refund?'iade':'galeride kalır'),()=>{
    let s=reserve(fixture({event:reason==='customer'?'customer':'return'}),{
      forfeitOnCustomerCancel:!refund,refundOnGalleryCancel:refund,refundOnBankReject:refund,refundOnExpiry:refund
    });
    if(reason!=='gallery') assert.throws(()=>act(s,'cancel-reservation',{reason}));
    if(reason==='expired'){
      s=jump(reload(s),3);
      assert.equal(bike(s).stage,'reserved');
      s=jump(s,1);
    } else if(reason==='customer') s=jump(s,1);
    else if(reason==='bank') s=apply(s,'marmara');
    else s=act(s,'cancel-reservation',{reason});
    assert.equal(bike(s).stage,'listed');
    assert.equal(s.depositLiabilities,0);
    assert.equal(refunds(s).length,+refund);
    assert.equal(s.cash,500000+(refund?0:10000)-(s.day-1)*250);
    assert.equal(s.debt,0);
    assert.throws(()=>act(s,'cancel-reservation',{reason:'gallery'}));
    assert.equal(refunds(jump(reload(s),4)).length,+refund);
  });
}

test('Ek süre isteği tekrar bildirilmez, dönüşe kadar satış engellenir',()=>{
  let s=jump(reserve(fixture({event:'extension'})),1);
  assert.equal(s.inbox.items.filter(i=>i.title.includes('ek süre')).length,1);
  assert.throws(()=>sell(s),/Ek süre/);
  s=act(reload(s),'extend-reservation',{days:2});
  assert.throws(()=>sell(s),/bekleniyor/);
  assert.throws(()=>act(s,'extend-reservation',{days:1}));
  assert.equal(bike(s).reservation.expiresDay,6);
  assert.equal(sell(jump(s,2)).sales.length,1);
});

test('Kredi talebi ve bütçe, ret sonrası nakit, geçersiz eski onay ve banka değişikliği',()=>{
  const cash=fixture({request:false});
  assert.throws(()=>apply(cash),/talep/);
  assert.equal(sell(cash).cash,600000);
  const optional=fixture();
  assert.equal(paymentContext(person(optional)).mode,'Tercihen kredi');
  person(optional).creditRequest.preference='flexible';
  assert.equal(paymentContext(person(optional)).mode,'Esnek');
  assert.equal(sell(apply(optional,'marmara')).cash,600000);
  const limited=fixture({cash:40000});
  assert.throws(()=>sell(limited),/Kredi/);
  assert.throws(()=>sell(limited,false,true),/kredi/);
  const approved=apply(limited);
  const denied=reload(apply(approved,'marmara'));
  assert.throws(()=>sell(denied),/reddedildi/);
  assert.throws(()=>sell(denied,false,true),/kredi/);
  assert.throws(()=>sell(approved,true,true),/kredi/);
  assert.equal(sell(apply(denied),false,true).sales.length,1);
  assert.equal(sell(fixture({cash:75000}),true).cash,575000);
  assert.throws(()=>sell(fixture({cash:74999}),true),/Kredi/);
});

for(const [deposit,trade,credit] of [[1,0,0],[1,0,1],[0,1,0],[0,1,1],[1,1,0],[1,1,1]]){
  test('Ödeme · kapora '+deposit+' takas '+trade+' kredi '+credit,()=>{
    let s=fixture({cash:credit?40000:120000});
    if(deposit) s=jump(reserve(s),1);
    if(credit) s=apply(s,'anadolu',!!trade);
    const plan=person(s).creditApplication;
    const sold=sell(s,!!trade,!!credit);
    const sale=sold.sales[0],principal=credit?70000-trade*25000:0;
    assert.equal(sale.price,100000);
    assert.equal(sale.totalCollected,sale.price);
    assert.equal(sale.depositUsed??0,deposit*10000);
    assert.equal(sale.tradeInCredit??0,trade*25000);
    assert.equal(sale.downPayment??0,credit*30000);
    assert.equal(sale.bankPayout??0,principal);
    assert.equal(sold.cash-s.cash,100000-principal-deposit*10000-trade*25000);
    assert.equal(sold.branches[0].garage.length,trade);
    assert.equal(sold.depositLiabilities??0,0);
    assert.equal(sold.debt,0);
    if(credit){
      assert.equal(plan.principal,principal);
      assert.ok(plan.totalInterest>0);
      assert.equal(Math.round((plan.totalRepayment-plan.totalInterest)*100),principal*100);
      const paid=jump(reload(sold),1);
      const again=jump(reload(paid),1);
      assert.equal(paid.cash-sold.cash,principal-250);
      assert.deepEqual(again.ledger.filter(e=>e.category==='bank_transfer').map(e=>[e.amount,e.day]),[[principal,s.day+1]]);
    }
  });
}

test('Otomatik satış reddedilen ve yetersiz nakitli teklifi atlar',()=>{
  let s=apply(fixture({cash:40000}),'marmara');
  for(const role of ['manager','sales']) s=perform(s,'hire-worker',null,role).state;
  s=perform(s,'set-automation',null,{buy:false,sell:true,inspect:false,repair:false,list:false,negotiate:false,
    maxPrice:150000,minProfit:0,budget:150000,reserve:20000,brand:'',minCc:0,maxCc:3000}).state;
  assert.equal(jump(s,1).sales.length,0);
  person(s).profile.cashBudget=110000;
  person(s).depositOffer=null;
  person(s).creditRequest.preference='flexible';
  assert.equal(jump(s,1).sales.length,1);
});

test('1.7 rezervasyonu son güne kadar kilitli kalır ve arşivli sürümden açılır',()=>{
  const s=reserve(fixture());
  delete bike(s).reservation.returnDay;
  const legacy=reload(s);
  assert.throws(()=>sell(legacy),/bekleniyor/);
  const due=jump(legacy,3);
  assert.equal(sell(due).sales[0].depositUsed,10000);
  delete bike(due).reservation.returnedDay;
  assert.equal(sell(reload(due)).sales[0].depositUsed,10000);
});

test('RKS · vadeli anapara, faiz ve tekrar açılış',()=>{
  const s=fixture();
  const buyer=person(s);
  buyer.price=100650;
  buyer.profile.cashBudget=1587328;
  buyer.creditRequest.preference='preferred';
  s.economy.macro=macroFor(151);
  buyer.creditDecisions.marmara={approved:true};
  const loan=act(s,'apply-credit',{meetingId:buyer.id,bankId:'marmara',termMonths:24,downPayment:24700});
  assert.equal(person(loan).creditApplication.totalRepayment,134585.76);
  assert.equal(person(loan).creditApplication.totalInterest,58635.76);
  const sold=sell(loan,false,true);
  assert.equal(sold.cash-s.cash,24700);
  assert.equal(sold.pendingPayouts[0].amount,75950);
  const paid=jump(reload(sold),1);
  assert.equal(paid.cash-sold.cash,75950-250);
  assert.equal(jump(reload(paid),1).ledger.filter(e=>e.category==='bank_transfer').length,1);
});
