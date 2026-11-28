import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const baseRoot = process.env.MOTOR_BASE_ROOT;
assert.ok(baseRoot,'MOTOR_BASE_ROOT must point to a v0.18.4 checkout');
const checkpoints = [0,7,30,90,365];
const wall = 1_800_000_000_000;
const hash = value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');

async function run(root) {
  const {newGame,perform,synchronize} = await import(new URL('game.mjs',root));
  const {DAY_MS} = await import(new URL('clock.mjs',root));
  const {rivalValue} = await import(new URL('rivals.mjs',root));
  const opening = newGame();
  let state = synchronize({...opening,cash:5_000_000},wall).state;
  assert.deepEqual(state.competition,opening.competition);
  const act = (...args)=>{state=perform(state,...args).state;};
  act('open-office',null,{province:17,tier:1});
  for (const {id} of state.branches) {
    for (const role of ['manager','inspector','master','sales']) act('hire-worker',null,role,id);
    act('set-automation',null,{buy:true,inspect:true,repair:true,list:true,negotiate:true,sell:true,
      maxPrice:180000,budget:300000,reserve:150000,minProfit:0,brand:'',minCc:0,maxCc:3000},id);
  }
  const results = [];
  for (let elapsed=0;elapsed<=checkpoints.at(-1);elapsed++) {
    if (elapsed) state=synchronize(state,wall+elapsed*DAY_MS).state;
    if (!checkpoints.includes(elapsed)) continue;
    const {companies,rivalTakeovers,history} = state.competition;
    for (const company of companies) {
      assert.equal(company.cash,company.openingCash+company.cashIn-company.cashOut);
      assert.equal(company.bookValue,rivalValue(company));
    }
    const total = key=>companies.reduce((sum,company)=>sum+(company[key] ?? 0),0);
    results.push({elapsed,active:companies.length,openingCash:total('openingCash'),cash:total('cash'),debt:total('debt'),
      bought:total('totalBought'),sold:total('totalSold'),profit:total('profit'),value:total('bookValue'),
      branches:companies.reduce((sum,company)=>sum+company.branches.length,0),takeovers:rivalTakeovers?.length ?? 0,
      playerCash:state.cash,playerSales:state.sales.length,rivalDigest:hash({companies,rivalTakeovers,history}),saveDigest:hash(state)});
  }
  return results;
}
const base = await run(pathToFileURL(resolve(baseRoot)+'/'));
const candidate = await run(new URL('../',import.meta.url));
assert.deepEqual(candidate,base);
for (const row of candidate) console.log(JSON.stringify(row));
