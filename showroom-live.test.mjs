import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newGame,perform,loadGame,STORAGE_KEY} from './game.mjs?v=0.27-34';
import {testDealerCommand,getInvestmentQuote} from './dealer-core.mjs?v=0.27-34';
import {liveSnapshot} from './showroom-live.mjs';
import {adaptShowroomSnapshot,selectVisibleShowroomSlots,resolveBrandZoneVisual} from './showroom-stage.mjs?v=0.27-41';
const {levels}=JSON.parse(readFileSync('assets/showroom/design_manifest.json'));
const themes=JSON.parse(readFileSync('assets/showroom/03_brands/brand_themes.json'));
test('A4.1 real branch investment, reload and display projection',()=>{
  let state={...newGame(),cash:30000000};
  const branch=()=>state.branches[0];
  branch().tier=4;
  function command(action,fields){
    state=perform(state,'dealer',undefined,testDealerCommand(branch(),action,fields)).state;
  }
  const invest=key=>command('invest',getInvestmentQuote(branch(),key));
  for(let i=0;i<5;i++)invest('warehouse');
  branch().garage=Array.from({length:120},(_,slot)=>({id:'owned-'+slot,name:'Yamaha MT-07',year:2022,
    km:100,price:100000,value:150000,spent:100000,condition:95,slot,stage:'ready',faults:[],damageHistory:[]}));
  for(let level=1;level<=5;level++){
    if(level>1)invest('showroom');
    const save=JSON.stringify(state);
    state=loadGame({getItem:k=>k===STORAGE_KEY?save:null});
    const before=JSON.stringify(state);
    const snap=liveSnapshot(branch());
    assert.equal(snap.showroomLevel,level);
    assert.equal(snap.occupiedStock,120);
    const selected=selectVisibleShowroomSlots(snap,levels[level]);
    assert.equal(selected.placedCount,[0,2,4,6,10,16][level]);
    assert.equal(selected.slots.length,[0,2,5,7,12,18][level]);
    assert.equal(JSON.stringify(state),before);
    if(level===5){
      const full={...snap,deliverySlots:['owned-16','owned-17']};
      const result=selectVisibleShowroomSlots(full,levels[level]);
      assert.equal(result.placedCount,18);
      assert.equal(new Set(result.slots.map(s=>s.vehicleId)).size,18);
    }
  }
  for(const action of ['apply','approve','activate','suspend','expire']){
    command(action,{brandId:'Honda'});
    const zone=adaptShowroomSnapshot(liveSnapshot(branch(),'Honda')).brandZones[0];
    const v=resolveBrandZoneVisual(zone,themes);
    assert.equal(v.visible,['activate','suspend'].includes(action));
    assert.equal(Boolean(v.badgeAsset),action==='suspend');
    assert.equal(branch().garage.length,120);
  }
});

test('A4.1.1 termination removes the wall sign after reload without touching the garage',()=>{
  let state=newGame();
  const before=structuredClone(state.branches[0].garage);
  for(const action of ['apply','approve','activate','suspend','terminate']){
    const c=testDealerCommand(state.branches[0],action,{brandId:'KTM'});
    state=perform(state,'dealer',undefined,c).state;
    const save=JSON.stringify(state);
    state=loadGame({getItem:k=>k===STORAGE_KEY?save:null});
    const snap=liveSnapshot(state.branches[0],'KTM');
    assert.equal(snap.brandZones.some(z=>z.brandId==='KTM'),['activate','suspend'].includes(action));
    assert.deepEqual(state.branches[0].garage,before);
  }
});
test('Only available sales staff and managers are projected',()=>{
 const branch=newGame().branches[0];
 branch.workers=[{id:'a',role:'sales'},{id:'b',role:'manager',travel:1},{id:'c',role:'sales',training:1},{id:'d',role:'master'}];
 assert.deepEqual(liveSnapshot(branch).staff.map(w=>w.id),['a']);
});
