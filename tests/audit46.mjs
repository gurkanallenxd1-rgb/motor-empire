import assert from 'node:assert/strict';
import {newGame,perform,assets,LOAN_LIMIT} from '../game.mjs';
import {dealerBrands,testDealerCommand} from '../dealer-core.mjs';
import {profile} from '../dealer-economy.mjs';
import {factoryCatalog} from '../factory.mjs';

assert.equal(dealerBrands.length,19);
for(const brandId of dealerBrands){
  let s={...newGame(),cash:60000000};
  const catalog=()=>factoryCatalog(s,s.branches[0],brandId);
  const act=action=>{
    s=perform(s,'dealer',undefined,testDealerCommand(s.branches[0],action,{brandId})).state;
  };
  assert.equal(catalog().length,0);
  for(const action of ['apply','approve','activate'])act(action);
  const list=catalog(),p=profile(brandId);
  assert.ok(list.every(v=>v.brandId===brandId&&v.unit>0&&v.retail>v.unit));
  const sum=fn=>list.reduce((n,v)=>n+fn(v),0);
  console.log(JSON.stringify({brandId,tier:p.tier,models:list.length,stock:sum(v=>v.remaining),monthly:p.monthly,annual:p.annual,
    gross:sum(v=>v.retail-v.unit),retail:sum(v=>v.retail)}));
  act('suspend');
  assert.equal(catalog().length,0);
  act('terminate');
  assert.equal(catalog().length,0);
}
const s=perform(newGame(),'borrow',undefined,LOAN_LIMIT).state;
assert.throws(()=>perform(s,'borrow',undefined,1));
s.depositLiabilities=1599;
const a=assets(s);
assert.equal(a.liabilities,s.debt+1599);
assert.equal(a.total-a.liabilities,a.net);
