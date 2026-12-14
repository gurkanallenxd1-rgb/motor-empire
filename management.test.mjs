import assert from 'node:assert/strict';
import test from 'node:test';
import { characterFor } from './characters.mjs?v=0.26-561';
import { DAY_MS, HOUR_MS, gameTime } from './clock.mjs?v=0.26-561';
import { customerDirectory } from './customer-view.mjs?v=0.26-561';
import { generateMarket, loadGame, newGame, perform, purchaseForecast, saveGame, synchronize } from './game.mjs?v=0.26-561';
import { marketRandom, nextEconomy } from './economy.mjs?v=0.26-561';
import { personnelSummary } from './personnel-view.mjs?v=0.26-561';
import { shippingQuote } from './provinces.mjs?v=0.26-561';

const wall = 1800000000000;
const act = (state,...args)=>perform(state,...args).state;
const staff = (state,index)=>personnelSummary(state.branches[index],gameTime(state.day,state.clock.offset));

test('İstanbul and Çanakkale retain roles, training, transfer and funded branch automation after reload',()=>{
  let state = synchronize({...newGame(),cash:5_000_000},wall).state;
  state = act(state,'open-office',undefined,{province:17,tier:0});
  state = act(state,'hire-worker',undefined,'manager',1);
  state = act(state,'hire-worker',undefined,'manager',2);
  state = act(state,'hire-worker',undefined,'inspector',1);
  const economy = nextEconomy(state,2);
  const ads = generateMarket(2,marketRandom(2),true,economy);
  const budget = 180_000;
  const reserve = 150_000;
  assert.ok(ads.some(ad=>!ad.faults.length && !ad.damageHistory.length
    && purchaseForecast(ad,ad.price,17,economy).total<=budget && purchaseForecast(ad,ad.price,17,economy).profit>=0));
  for (const branch of state.branches) {
    state = act(state,'set-automation',undefined,{buy:true,sell:false,inspect:true,
      maxPrice:budget,budget,reserve,minProfit:0,brand:'',minCc:0,maxCc:3000},branch.id);
  }
  state = synchronize(state,wall+HOUR_MS).state;
  const [manager,inspector] = state.branches[0].workers;
  state = act(state,'train-worker',manager.id);
  assert.equal(staff(state,0).inTraining,1);
  assert.deepEqual(staff(state,0).missing.get('manager'),['Otomasyon']);
  state = act(state,'transfer-worker',inspector.id,2);
  assert.equal(staff(state,1).inTransit,1);
  assert.equal(staff(state,1).assignments.get(inspector.id).due,gameTime(state.day,state.clock.offset)+shippingQuote(34,17).days*DAY_MS);
  assert.equal(staff(state,0).assignments.has(inspector.id),false);

  const records = new Map();
  const storage = {getItem:key=>records.get(key)??null,setItem:(key,value)=>records.set(key,value)};
  saveGame(storage,state);
  const copy = loadGame(storage);
  assert.deepEqual(staff(copy,1),staff(state,1));
  const first = synchronize(copy,wall+DAY_MS).state;
  assert.equal(first.branches[0].garage.length,0);
  assert.ok(first.branches[1].garage.length>0);
  assert.ok(first.branches[1].autoBuyBudget.committed<=budget);
  const resumed = synchronize(first,wall+(shippingQuote(34,17).days+2)*DAY_MS+HOUR_MS).state;
  assert.equal(staff(resumed,0).inTraining,0);
  assert.equal(staff(resumed,1).inTransit,0);
  assert.ok(resumed.branches[0].garage.length>0);
  assert.ok(resumed.cash>=reserve);
  assert.equal(resumed.debt,0);
  const ids = resumed.branches.flatMap(branch=>branch.garage.map(bike=>bike.id));
  assert.equal(new Set(ids).size,ids.length);
  assert.equal(resumed.ledger.filter(row=>row.category==='training').length,1);
  assert.equal(resumed.ledger.filter(row=>row.category==='staff_transfer').length,1);
  assert.equal(synchronize(resumed,resumed.clock.wall).state.cash,resumed.cash);
});

test('atölye estimates use current team and expose a missing master even when a technician is present',()=>{
  const master = {id:'P1',role:'master',training:9000};
  const technician = {id:'P2',role:'technician',speed:70,skill:70,motivation:70,experience:2};
  const inspection = {id:'a',name:'Yamaha R25',stage:'internalRepair',internalJob:{remaining:100_000,order:1}};
  const branch = {staff:0,workers:[master,technician],garage:[inspection]};
  const pending = personnelSummary(branch,1_000);
  assert.deepEqual(pending.missing.get('master'),['Tamir']);
  assert.equal(pending.queues[0].due,null);
  assert.equal(pending.assignments.get(master.id).due,9000);
  Object.assign(master,{training:undefined,speed:70,skill:70,motivation:70,experience:2});
  const working = personnelSummary(branch,1_000);
  assert.equal(working.missing.size,0);
  assert.ok(working.queues[0].due>1000);
  assert.equal(working.assignments.get(technician.id).due,working.queues[0].due);
});

test('customer history links direct and legacy sales by ID, avoids name collisions and leaves saved state intact',()=>{
  const first = 'buyer-1';
  let second;
  for (let index=2;index<2400;index++) {
    const id = 'buyer-'+index;
    if (characterFor(id).name===characterFor(first).name) { second=id; break; }
  }
  assert.ok(second);
  const state = {
    branches:[{id:1,name:'İstanbul'},{id:2,name:'Çanakkale'}],
    sales:[
      {id:'new',customerId:first,day:9,branchId:2},
      {id:'old',day:3,branchId:1,openComplaint:{}},
      {id:'other',customerId:second,day:7,branchId:1},
      {day:1,branchId:1},
      {id:'missing-customer',customerId:'buyer-missing',day:2,branchId:2},
    ],
    trade:{
      customers:{[first]:{id:first,visits:6,returningVisits:2,purchases:3,lastDay:9},[second]:{id:second,purchases:1,lastDay:7}},
      reviews:[{saleId:'old',customerId:first,stars:3},{saleId:'new',customerId:second,stars:5},{customerId:first,stars:2}],
    },
  };
  const before = structuredClone(state);
  const {directory:[repeat,other],legacySales} = customerDirectory(state);
  assert.equal(repeat.name,other.name);
  assert.deepEqual(repeat.purchases.map(({sale,branch})=>[sale.id,branch]),[['new','Çanakkale'],['old','İstanbul']]);
  assert.equal(repeat.purchases[0].review,undefined);
  assert.equal(repeat.purchases[1].review.stars,3);
  assert.deepEqual(other.purchases.map(({sale})=>sale.id),['other']);
  assert.deepEqual(state,before);
  assert.deepEqual(legacySales.map(({sale,branch})=>[sale.id,branch]),[
    ['missing-customer','Çanakkale'],[undefined,'İstanbul'],
  ]);
  assert.equal(customerDirectory({...state,trade:{}}).legacySales.length,state.sales.length);
  assert.deepEqual(customerDirectory({...state,trade:{}}).directory,[]);
});
