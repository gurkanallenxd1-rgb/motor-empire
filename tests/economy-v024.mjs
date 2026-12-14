// Deterministic market-only stress test. Full company simulation lives in save-v10-benchmark.
import assert from 'node:assert/strict';
import {createEconomy, nextEconomy, observeMarket, marketRandom, marketMovers} from '../economy.mjs?v=0.26-562';
import {generateMarket} from '../market-generation.mjs?v=0.26-562';
import {encodeSave,decodeSave} from '../save-codec.mjs?v=0.26-562';
let economy=createEconomy(1);
for(let day=1;day<=10000;day++){
  const next=nextEconomy({economy,sales:[]},day);
  const listings=generateMarket(day,marketRandom(day),true,next);
  assert.equal(new Set(listings.map(b=>b.id)).size,listings.length);
  assert.ok(listings.every(b=>Number.isFinite(b.price)&&b.price>0));
  economy=observeMarket(next,listings);
  if([100,1000,10000].includes(day)){
    assert.equal(economy.history.length,90);
    assert.ok(marketMovers(economy).every(row=>Number.isFinite(row.change)));
    const packed=encodeSave(economy,{force:true});
    const loaded=decodeSave(packed);
    assert.equal(JSON.stringify(loaded),JSON.stringify(economy));
    economy=loaded;
    console.log({day,offers:listings.length,bytes:packed.length});
  }
}
