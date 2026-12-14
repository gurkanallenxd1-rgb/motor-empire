import test from 'node:test';
import assert from 'node:assert/strict';
import { adEstimate, applyPromotion, campaignStats, chargeCampaign, CHANNELS, promotionFor, validCampaign } from './marketing.mjs?v=0.26-562';
import { advertisedArrival, createTrade } from './trade.mjs?v=0.26-562';
import { DAY_MS } from './clock.mjs?v=0.26-562';
import { newGame, perform, synchronize, saveGame, loadGame, STORAGE_KEY, assets } from './game.mjs?v=0.26-562';
import { financeReport } from './finance.mjs?v=0.26-562';
import { encodeSave } from './save-codec.mjs?v=0.26-562';

const wall=1_800_000_000_000;
const plan={name:'Deneme',channel:'facebook',kind:'ad',branchId:1,city:34,category:'',days:7,budget:500,
  minPrice:0,maxPrice:200000};
const act=(state,...args)=>perform(state,...args).state;
const initial=()=>synchronize(newGame(),wall).state;

test('paid channels differ, advertising saturates and value, reputation, staff and city matter',()=>{
  const stock=Array.from({length:8},(_,i)=>({id:String(i),name:'Honda PCX',ask:45000,marketValue:46000,marketTerms:{demand:1}}));
  const context={stock,province:34,staff:3,reputation:70};
  const reference=adEstimate(plan,context);
  const sameCitySplit=reference.reach+adEstimate(plan,{...context,already:plan.budget}).reach;
  assert.ok(Math.abs(sameCitySplit-adEstimate({...plan,budget:2*plan.budget},context).reach)<=1);
  const expensive=adEstimate({...plan,budget:50000},context);
  assert.ok(expensive.reach>reference.reach && expensive.reach<reference.reach*6);
  assert.ok(adEstimate(plan,{...context,pressure:5000}).reach<reference.reach);
  assert.ok(adEstimate(plan,{...context,staff:0}).potential<=1);
  assert.ok(adEstimate(plan,{...context,stock:[]}).potential===0);
  assert.ok(adEstimate(plan,{...context,stock:stock.map(bike=>({...bike,marketValue:15000}))}).potential<reference.potential);
  assert.ok(adEstimate({...plan,city:17},context).potential<reference.potential);
  assert.equal(new Set(Object.keys(CHANNELS).map(channel=>adEstimate({...plan,channel},context).reach)).size,7);
  assert.equal(validCampaign({...plan,channel:'billboard',budget:700,city:17},[{id:1}]),false);
});

test('charges at most once per day and stops on rejected spend',()=>{
  const campaign={...plan,id:1,daily:[],start:2,remaining:7,status:'active'};
  const context={stock:[],province:34};
  let spent=0;
  assert.equal(chargeCampaign(campaign,1,()=>true,context),null);
  assert.ok(chargeCampaign(campaign,2,cost=>{spent+=cost;return true;},context));
  assert.equal(chargeCampaign(campaign,2,()=>{throw Error('Duplicate');},context),null);
  assert.equal(chargeCampaign(campaign,3,()=>false,context),null);
  assert.equal(campaign.status,'funds');
  assert.equal(spent,500);
  const waste={...campaign,budget:50000,daily:[],remaining:3,status:'active'};
  let available=75000;
  const charge=cost=>{
    if (available-cost<250) return false;
    available-=cost;
    return true;
  };
  chargeCampaign(waste,2,charge,context);
  chargeCampaign(waste,3,charge,context);
  assert.equal(available,25000);
  assert.equal(waste.status,'funds');
  assert.equal(campaignStats(waste,[]).net,-50000);
});

test('İstanbul and Çanakkale have distinct charges, pause and reload without duplicate spends or forced credit',()=>{
  const base=initial();
  assert.equal(base.marketing,undefined);
  let state=act({...base,cash:1000000},'open-office',null,{province:17,tier:0});
  state=act(state,'marketing-create',null,plan);
  state=act(state,'marketing-create',null,{...plan,branchId:2,city:17});
  state=act(state,'marketing-status',1,'paused');
  state=synchronize(state,wall+DAY_MS).state;
  assert.deepEqual(state.ledger.filter(row=>row.category==='advertising').map(row=>row.branchId),[2]);
  const entries=new Map();
  const storage={getItem:key=>entries.get(key)??null,setItem:(key,raw)=>entries.set(key,raw)};
  saveGame(storage,state);
  assert.ok(entries.get(STORAGE_KEY));
  const after=loadGame(storage);
  assert.deepEqual(after.marketing,state.marketing);
  const packed=encodeSave(state,{force:true});
  assert.ok(packed.startsWith('motor:gzip:1:'));
  assert.deepEqual(loadGame({getItem:key=>key===STORAGE_KEY?packed:null}).marketing,state.marketing);
  assert.deepEqual(synchronize(after,wall+DAY_MS).state,after);
  assert.equal(financeReport(after,assets(after)).totals.operatingCost,1000);
  state=synchronize({...after,cash:500},wall+2*DAY_MS).state;
  assert.equal(state.marketing.campaigns[1].status,'funds');
  assert.equal(state.debt,0);
  assert.equal(state.ledger.filter(row=>row.category==='advertising').length,1);
});

test('special offers target a new meeting, respect the original offer and exclude Yusuf',()=>{
  const bike={id:'a',name:'Honda PCX',ask:60000,stockDay:1};
  const offer={...plan,id:7,kind:'offer',channel:'model',model:'a',discount:10,start:1,status:'active'};
  assert.equal(promotionFor([offer],{...bike,id:'b'},20,{},34),undefined);
  assert.equal(promotionFor([offer],{...bike,name:'KTM 1390 Super Duke R'},20,{},34),undefined);
  const meeting={price:50000,limit:65000,anchor:60000};
  applyPromotion(meeting,bike,promotionFor([offer],bike,20,meeting,34));
  assert.deepEqual([meeting.price,meeting.limit,meeting.anchor],[45000,54000,54000]);
  for (const [channel,day,returning,expected] of [
    ['season',84,false,true],['season',5,false,false],['weekend',6,false,true],
    ['weekend',8,false,false],['clearance',15,false,true],['loyalty',2,true,true],['loyalty',2,false,false],
  ]) assert.equal(Boolean(promotionFor([{...offer,channel}],bike,day,{returning},34)),expected);
});

test('paid arrivals follow normal capacity and one actual sale contributes to one campaign',()=>{
  const bike={id:'inventory-1',name:'Honda PCX',year:2024,condition:95,km:1000,value:63000,ask:62000,
    tradeStrategy:'repaired',disclosureMode:'disclose',meetings:[]};
  const trade=createTrade();
  assert.ok(advertisedArrival(bike,2,60,62000,trade,1,undefined,meeting=>{meeting.campaignId=1;}));
  assert.equal(trade.customers[bike.meetings[0].profile.id].visits,1);
  const before=bike.meetings[0].price;
  applyPromotion(bike.meetings[0],bike,{id:7,name:'İndirim',discount:10});
  assert.ok(bike.meetings[0].price<before);
  const state=initial();
  state.branches[0].garage.push({...bike,spent:45000,stage:'listed',faults:[],damageHistory:[],slot:0});
  const settled=act(state,'sell',bike.id,bike.meetings[0].id);
  assert.equal(settled.sales[0].campaignId,1);
  assert.equal(settled.sales[0].promotion.id,7);
  assert.equal(settled.cash-state.cash,bike.meetings[0].price);
  assert.throws(()=>act(settled,'sell',bike.id,bike.meetings[0].id));
  const campaign={...plan,id:1,daily:[[2,500,600,1]]};
  assert.equal(campaignStats(campaign,settled.sales).sold,1);
  assert.equal(campaignStats({...campaign,id:2},settled.sales).sold,0);
  assert.equal(campaignStats(campaign,settled.sales.map(sale=>({...sale,returnedDay:3}))).net,-500);
});
