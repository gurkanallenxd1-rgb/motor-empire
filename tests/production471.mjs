// Bounded supply-only stress. No customer, retail revenue or simulated sale.
import assert from 'node:assert/strict';
import {existsSync,readFileSync,writeFileSync,renameSync} from 'node:fs';
import {newGame,perform,loadGame,STORAGE_KEY,synchronize,assets} from '../game.mjs';
import {dealerBrands,testDealerCommand} from '../dealer-core.mjs';
import {profile} from '../dealer-economy.mjs';
import {factoryCommand,factoryCatalog,remainingStock} from '../factory.mjs';
import {DAY_MS,startClock,pace} from '../clock.mjs?v=0.27-45';

const branch=s=>s.branches[0];
function setup(brandId){
  let s={...newGame(),cash:60000000,clock:startClock(0)};
  for(const a of ['apply','approve','activate'])
    s=perform(s,'dealer',undefined,testDealerCommand(branch(s),a,{brandId})).state;
  return s;
}
const list=(s,id)=>factoryCatalog(s,branch(s),id);
const path=process.argv[2];
const models=dealerBrands.flatMap(id=>list(setup(id),id));
assert.equal(models.length,32);
assert.equal(new Set(models.map(p=>p.brandId)).size,12);
const key=JSON.stringify(models.map(p=>[p.modelId,p.year,p.limit,p.cycle,p.batch]));
let checkpoint={key,elapsed:0,rows:models.map(p=>({brand:p.brandId,name:p.name,model:p.modelId,year:p.year,limit:p.limit,cycle:p.cycle,batch:p.batch,eta:p.eta,orders:[],counts:{}}))};
if(path&&existsSync(path))checkpoint=JSON.parse(readFileSync(path));
assert.equal(checkpoint.key,key);
for(const end of [30,90,365,730]){
  if(end<=checkpoint.elapsed)continue;
  for(const [i,row] of checkpoint.rows.entries()){
    const p=models[i];
    const s={branches:[{factoryOrders:row.orders}]};
    // Drain opening supply and each new batch. Only the factory order journal
    // is needed for this upper bound, not a career with unlimited garage space.
    for(let d=Math.ceil(checkpoint.elapsed/p.cycle)*p.cycle;d<end;d+=p.cycle){
      s.day=d+1;
      const qty=remainingStock(s,p);
      assert.equal(qty,d===0?p.limit:p.batch);
      assert.equal(remainingStock(s,p),qty);
      row.orders.push({createdAt:d*DAY_MS,paidAt:d*DAY_MS,tariff:43,modelId:p.modelId,year:p.year,qty});
      assert.equal(remainingStock(s,p),0);
    }
    row.counts[end]=row.orders.reduce((n,o)=>n+o.qty,0);
    assert.equal(row.counts[end],p.limit+Math.floor((end-1)/p.cycle)*p.batch);
    assert.equal(remainingStock({day:end,branches:[]},p),p.limit);
    assert.equal(remainingStock(s,{...p,year:p.year-1}),0);
  }
  checkpoint.elapsed=end;
  if(path){
    writeFileSync(path+'.tmp',JSON.stringify(checkpoint));
    renameSync(path+'.tmp',path);
  }
}
for(const brand of dealerBrands){
  const rows=checkpoint.rows.filter(r=>r.brand===brand);
  const total=day=>rows.reduce((n,r)=>n+r.counts[day],0);
  if(rows.length){
    assert.ok(total(30)>=profile(brand).monthly);
    assert.ok(total(365)>=profile(brand).annual);
    assert.ok(total(730)-total(365)>=profile(brand).annual);
  }
  console.log(brand,rows.length,rows.reduce((n,r)=>n+r.limit,0),...[30,90,365,730].map(total));
}
const brandId='Ducati';
const product=s=>list(s,brandId)[0];
function command(s,type){
  const p=product(s);
  return factoryCommand(branch(s),type,{brandId,modelId:p.modelId,qty:1,color:p.colors[0].hex,id:branch(s).factoryOrders?.at(-1)?.id,total:p.unit});
}
const send=(s,c)=>perform(s,'factory',undefined,c).state;
const reload=s=>loadGame({getItem:k=>k===STORAGE_KEY?JSON.stringify(s):null});
let s=setup(brandId);
const create=command(s,'create');
s=send(s,create);
assert.throws(()=>send(s,create));
assert.throws(()=>send(s,command(s,'create')),/Fabrika stoğu/);
const held=synchronize(s,28*DAY_MS).state;
assert.equal(product(held).remaining,0);
assert.equal(product(held).expected,0);
const cancel=command(held,'cancel');
const freed=send(held,cancel);
assert.equal(product(reload(freed)).remaining,1);
assert.throws(()=>send(freed,cancel));
s=send(s,command(s,'pay'));
assert.equal(product(s).remaining,0);
assert.equal(product(s).expected,1);
assert.equal(product({...s,day:28}).remaining,0);
const split=synchronize(s,28*DAY_MS).state;
assert.equal(product(split).remaining,1);
assert.equal(product(reload(split)).nextDay,57);
const old=structuredClone(split);
delete old.productionStartDay;
const migrated=reload(old);
assert.equal(product(migrated).remaining,0);
assert.equal(product(reload(migrated)).nextDay,57);
assert.equal(product({...migrated,day:57}).remaining,1);
assert.deepEqual(branch(migrated).factoryOrders,branch(split).factoryOrders);
assert.equal(migrated.cash,split.cash);
assert.throws(()=>reload({...migrated,productionStartDay:58}));
const again=send(split,command(split,'create'));
assert.equal(product(reload(again)).remaining,0);
const invalid=structuredClone(again);
branch(invalid).factoryOrders[1].createdAt=1;
assert.throws(()=>reload(invalid));
const other={...s,branches:[{factoryOrders:[]},branch(s)]};
assert.equal(remainingStock(other,product(s)),0);
const results=[];
for(const speed of [1,2,4]){
  pace.set(speed,0);
  const wall=28*DAY_MS/speed;
  const t=synchronize(s,wall).state;
  pace.set(1,wall);pace.commit(wall);
  results.push([t.day,t.cash,t.debt,assets(t),product(t),branch(t).factoryOrders]);
}
assert.deepEqual(results[1],results[0]);assert.deepEqual(results[2],results[0]);
assert.equal(results[0][0],29);
console.log('PASS reservations, cancellation, cross-branch, oversubscription, reload, offline, 1/2/4x');
