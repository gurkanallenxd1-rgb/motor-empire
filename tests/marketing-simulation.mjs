import assert from 'node:assert/strict';
import { DAY_MS } from '../clock.mjs?v=0.26-562';
import { newGame, perform, synchronize, assets } from '../game.mjs?v=0.26-562';
import { campaignStats } from '../marketing.mjs?v=0.26-562';
import { encodeSave } from '../save-codec.mjs?v=0.26-562';
import { rivalValue } from '../rivals.mjs?v=0.26-562';

const wall=1_800_000_000_000;
const mode=process.argv[2];
const ads=mode==='ads';
assert.ok(ads || mode==='control','Use ads or control');
let state=synchronize({...newGame(),cash:5_000_000},wall).state;
if (!ads) state.competition.adsDisabled=true;
const act=(...args)=>{state=perform(state,...args).state;};
act('open-office',null,{province:17,tier:2});
act('upgrade-office');
act('upgrade-office');
for (const {id} of state.branches) {
  for (const role of ['manager','inspector','master','sales']) act('hire-worker',null,role,id);
  act('set-automation',null,{buy:true,inspect:true,repair:true,list:true,negotiate:true,sell:true,
    maxPrice:180000,budget:300000,reserve:150000,minProfit:4000,brand:'',minCc:0,maxCc:3000},id);
}
const points=new Set([0,7,30,90,365,1000]);
for (let elapsed=0;elapsed<=1000;elapsed++) {
  if (ads && elapsed<1000 && elapsed%30===0) for (const branch of state.branches) {
    for (const plan of state.marketing?.campaigns.filter(row=>row.branchId===branch.id && row.status==='funds') ?? []) {
      act('marketing-status',plan.id,'ended');
    }
    act('marketing-create',null,{name:`Deney ${branch.id} · ${elapsed}`,kind:'ad',
      channel:branch.id===1?'classifieds':'facebook',budget:branch.id===1?350:250,days:30,
      branchId:branch.id,city:branch.province ?? 34,category:'',minPrice:0,maxPrice:100000000});
  }
  if (points.has(elapsed)) {
    const plans=state.marketing?.campaigns ?? [];
    const reports=plans.map(plan=>campaignStats(plan,state.sales));
    const total=key=>reports.reduce((sum,row)=>sum+row[key],0);
    const rivals=state.competition.companies;
    const sum=fn=>rivals.reduce((acc,company)=>acc+fn(company),0);
    assert.equal(total('spend'),state.ledger.filter(row=>row.category==='advertising').reduce((sum,row)=>sum+row.amount,0));
    assert.equal(total('sold'),new Set(state.sales.filter(row=>row.campaignId && row.returnedDay===undefined).map(row=>row.id)).size);
    assert.ok(total('sold')<=total('customers'));
    assert.ok(state.cash>=0 && state.debt>=0);
    assert.equal(new Set(state.branches.flatMap(branch=>branch.garage.map(bike=>bike.id))).size,
      state.branches.reduce((sum,branch)=>sum+branch.garage.length,0));
    for (const company of rivals) {
      assert.equal(company.cash,company.openingCash+company.cashIn-company.cashOut);
      assert.equal(company.bookValue,rivalValue(company));
    }
    console.log(JSON.stringify({mode,elapsed,cash:state.cash,debt:state.debt,worth:assets(state).net,sales:state.sales.length,
      spend:total('spend'),reach:total('reach'),leads:total('customers'),attributed:total('sold'),net:total('net'),
      rivals:rivals.length,rivalSales:state.competition.sold,rivalValue:sum(c=>c.bookValue),
      rivalProfit:sum(c=>c.profit),rivalAds:sum(c=>c.adTotals?.spend ?? 0),
      leaderShare:Math.max(0,...rivals.map(c=>c.marketShare)),takeovers:state.competition.rivalTakeovers?.length ?? 0,
      storedSize:encodeSave(state).length}));
  }
  if (elapsed<1000) state=synchronize(state,wall+(elapsed+1)*DAY_MS).state;
}
