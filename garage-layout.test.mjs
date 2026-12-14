import assert from 'node:assert/strict';
import test from 'node:test';
import { bikeBounds, fitGarage, garageLayout, garageParking, platformPolygon } from './garage-layout.mjs?v=0.26-562';
import { newGame,nextBranchTier,perform } from './game.mjs?v=0.26-562';

test('all five levels grow physically with one unique unobstructed bay per motorcycle',()=>{
  const levels = [[2,80],[5,180],[10,350],[20,700],[40,1400]];
  let previousArea = 0;
  for (const [capacity,area] of levels) {
    const plan = garageLayout(capacity);
    assert.equal(plan.area,area);
    assert.equal(plan.bays.length,capacity);
    if (capacity>5) assert.ok(plan.width*plan.height>previousArea);
    previousArea = plan.width*plan.height;
    for (const width of [320,390,844]) {
      const height = Math.min(width/1.5,258);
      const fit = fitGarage(plan,width,height);
      assert.ok(plan.width*fit<=width && plan.height*fit<=height);
    }
    const boxes = plan.bays.map(bay=>bikeBounds(plan,bay));
    for (let i=0;i<boxes.length;i++) {
      const a = boxes[i];
      assert.ok(a.left>=0 && a.top>=0 && a.right<=plan.width && a.bottom<=plan.height);
      for (const b of boxes.slice(i+1)) assert.ok(a.right<=b.left || a.left>=b.right || a.bottom<=b.top || a.top>=b.bottom);
    }
  }
  assert.equal(garageLayout(4).bays.length,4);
  assert.equal(garageLayout(6).bays.length,6);
});

test('service and showroom parking are presentation only and keep shipping, rentals and rides off the floor',()=>{
  const stock = [
    {id:'show',slot:0,stage:'listed'}, {id:'service',slot:8,stage:'internalRepair'},
    {id:'arriving',slot:2,stage:'shipping'}, {id:'renting',slot:3,stage:'rented'},
    {id:'riding',slot:4,stage:'riding'}, {id:'stock',slot:1,stage:'ready'},
  ];
  const parked = garageParking(garageLayout(10),stock);
  assert.equal(parked.length,3);
  assert.equal(parked.find(item=>item.bike.id==='show').bay.zone,'gallery');
  assert.equal(parked.find(item=>item.bike.id==='service').bay.zone,'service');
  assert.ok(parked.every(item=>![2,3,4].includes(item.bay.index)));
  assert.deepEqual(stock.map(item=>item.slot),[0,8,2,3,4,1]);
});

test('40 service jobs and 40 stocked sale motorcycles use distinct bays with expandable zone markings',()=>{
  for (const [stage,zone] of [['repairing','service'],['listed','gallery']]) {
    const stock = Array.from({length:40},(_,slot)=>({id:String(slot),slot,stage}));
    const parked = garageParking(garageLayout(40),stock);
    assert.ok(parked.every(item=>item.zone===zone));
    assert.equal(new Set(parked.map(item=>item.bay.index)).size,40);
  }
});

test('upgrade preview rejects stale capacity or price and existing upgrade still uses its exact investment',()=>{
  const state = {...newGame(),cash:2000000};
  const plan = nextBranchTier(state.branches[0]);
  assert.equal(plan.capacity,5);
  assert.throws(()=>perform(state,'upgrade-office',undefined,{capacity:10,increase:plan.increase}),/önizleme/);
  assert.throws(()=>perform(state,'upgrade-office',undefined,{capacity:5,increase:0}),/önizleme/);
  const outcome = perform(state,'upgrade-office',undefined,{capacity:plan.capacity,increase:plan.increase});
  assert.equal(outcome.state.cash,state.cash-plan.increase);
});

test('expanded branches use compact footprints and room programs separate from parking rows',()=>{
  const expected = {
    5:['inspection','stock'],
    10:['stock','reception'],
    20:['stock','office','reception'],
    40:['loading','stock','office','office','reception'],
  };
  for (const [capacity,types] of Object.entries(expected)) {
    const plan = garageLayout(Number(capacity));
    const ratio = plan.uSize/plan.vSize;
    assert.ok(ratio>.70 && ratio<1.3);
    assert.deepEqual(plan.rooms.map(room=>room.type),types);
    assert.ok(plan.rooms.every(room=>plan.bays.every(bay=>bay.v>room.y+room.depth)));
    assert.ok(plan.bays.every(bay=>bay.zone==='service' ? bay.v<plan.boundary : bay.v>plan.boundary));
    assert.ok(plan.bikeWidth>=160);
  }
});

function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi + 1e-12) + xi)) inside = !inside;
  }
  return inside;
}

function polysIntersect(p1, p2) {
  for (const poly of [p1, p2]) {
    for (let i = 0; i < poly.length; i++) {
      const [x1, y1] = poly[i];
      const [x2, y2] = poly[(i + 1) % poly.length];
      const nx = -(y2 - y1);
      const ny = x2 - x1;
      let min1 = Infinity, max1 = -Infinity, min2 = Infinity, max2 = -Infinity;
      for (const [x, y] of p1) { const d = x * nx + y * ny; if (d < min1) min1 = d; if (d > max1) max1 = d; }
      for (const [x, y] of p2) { const d = x * nx + y * ny; if (d < min2) min2 = d; if (d > max2) max2 = d; }
      if (max1 <= min2 || max2 <= min1) return false;
    }
  }
  return true;
}

test('premium 20 and 40 garages enforce full platform, ramp, bikeBounds and forbidden-zone separation', () => {
  for (const capacity of [20, 40]) {
    const plan = garageLayout(capacity);
    assert.ok(Array.isArray(plan.floorPolygons) && plan.floorPolygons.length === 2);
    assert.ok(Array.isArray(plan.forbiddenPolygons) && plan.forbiddenPolygons.length >= 3);
    const platPolys = plan.bays.map(bay => platformPolygon(bay));
    const bikePolys = plan.bays.map(bay => {
      const b = bikeBounds(plan, bay);
      return [[b.left, b.top], [b.right, b.top], [b.right, b.bottom], [b.left, b.bottom]];
    });
    for (let i = 0; i < plan.bays.length; i++) {
      const bay = plan.bays[i];
      const floor = plan.floorPolygons[bay.zone === 'service' ? 0 : 1];
      for (const [px, py] of platPolys[i]) {
        assert.ok(pointInPoly(px, py, floor), `cap ${capacity} bay ${i + 1} corner outside floor`);
      }
      for (let f = 0; f < plan.forbiddenPolygons.length; f++) {
        const forb = plan.forbiddenPolygons[f];
        assert.ok(!polysIntersect(platPolys[i], forb), `cap ${capacity} bay ${i + 1} platform hits forbidden[${f}]`);
        assert.ok(!polysIntersect(bikePolys[i], forb), `cap ${capacity} bay ${i + 1} bikeBounds hits forbidden[${f}]`);
      }
      for (let j = i + 1; j < plan.bays.length; j++) {
        assert.ok(!polysIntersect(platPolys[i], platPolys[j]), `cap ${capacity} platform ${i + 1} hits ${j + 1}`);
        assert.ok(!polysIntersect(bikePolys[i], bikePolys[j]), `cap ${capacity} bikeBounds ${i + 1} hits ${j + 1}`);
      }
    }
  }
});
