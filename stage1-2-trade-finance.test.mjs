import test from 'node:test';
import assert from 'node:assert/strict';
import { makeEmployee } from './business.mjs?v=0.26-562';
import { createEconomy, macroFor } from './economy.mjs?v=0.26-562';
import { encodeSave, decodeSave } from './save-codec.mjs?v=0.26-562';
import { createCompetition } from './rivals.mjs?v=0.26-562';
import { createBuyer } from './trade.mjs?v=0.26-562';
import { reservationEvent, BANKS, MAX_MONTHLY_RATE, MIN_MONTHLY_RATE, bankMonthlyRate, calculateCreditPlan, createTradeInForMeeting } from './trade-finance.mjs?v=0.26-562';
import { assets, branchCapacity, newGame, perform } from './game.mjs?v=0.26-562';

const act = (state, type, id, amount, branchId = 1) => perform(state, type, id, amount, branchId).state;

function makeListedBikeState(ask = 120000) {
  let state = newGame();
  state.cash = 500000;
  state.competition = createCompetition(1, createEconomy(1));
  state.branches[0].garage = [{
    id: 's12-bike-1', name: 'Honda PCX 125', year: 2023, km: 10000, condition: 92,
    price: 95000, value: 110000, spent: 90000, faults: [], stage: 'ready', slot: 0,
  }];
  state = act(state, 'list-strategy', 's12-bike-1', { strategy: 'repaired', price: ask });
  return state;
}

function attachDeterministicBuyer(state, bikeId = 's12-bike-1', { withTradeIn = false, price = 115000 } = {}) {
  const bike = state.branches[0].garage.find(b => b.id === bikeId);
  const buyer = createBuyer(bike, state.day, 0, state.trade.reputation, 110000, undefined, state.trade);
  buyer.creditRequest={bankId:'anadolu',termMonths:24,requestedBy:'buyer'};
  buyer.profile.cashBudget=150000;
  buyer.profile.creditEligible=true;
  buyer.financingProfile.creditEligible=true;
  buyer.price = price;
  buyer.limit = Math.max(price, 125000);
  if (withTradeIn) {
    buyer.tradeIn = {
      bike: {
        id: `tradein:${buyer.id}`,
        name: 'Yamaha NMAX 125',
        year: 2021,
        km: 18000,
        condition: 76,
        price: 75000,
        faults: ['brake_pads'],
        damageHistory: [],
        province: 34,
      },
      marketValue: 75000,
      customerAsk: 82000,
      customerFloor: 65000,
      offeredValue: 82000,
      agreedValue: null,
      round: 0,
      maxRounds: 3,
      status: 'open',
      appraisal: null,
      log: [{ round: 0, actor: 'customer', price: 82000, text: 'Takas için 82.000 TL bekliyorum.' }],
    };
  }
  bike.meetings.push(buyer);
  return buyer;
}

test('Stage 1.2: trade-in independent negotiation, staff-experience appraisal, and atomic full-garage swap', () => {
  let stateNoStaff = makeListedBikeState(120000);
  const buyerNoStaff = attachDeterministicBuyer(stateNoStaff, 's12-bike-1', { withTradeIn: true });
  stateNoStaff = act(stateNoStaff, 'appraise-trade-in', 's12-bike-1', buyerNoStaff.id);
  const appNoStaff = stateNoStaff.branches[0].garage[0].meetings[0].tradeIn.appraisal;
  assert.equal(appNoStaff.staffExperience, 20);
  assert.equal(appNoStaff.detectedFaults.length, 0);

  let state = makeListedBikeState(120000);
  const expert = { ...makeEmployee('w1', 'inspector'), experience: 8, skill: 85 };
  state.branches[0].workers = [expert];
  // Fill the 2-slot garage completely to test atomic full-garage trade-in swap
  state.branches[0].garage.push({
    id: 's12-bike-2', name: 'Honda CB250R', year: 2022, km: 14000, condition: 88,
    price: 130000, value: 140000, spent: 120000, faults: [], stage: 'ready', slot: 1,
  });
  assert.equal(state.branches[0].garage.length, branchCapacity(state.branches[0]));

  const buyer = attachDeterministicBuyer(state, 's12-bike-1', { withTradeIn: true, price: 115000 });
  state = act(state, 'appraise-trade-in', 's12-bike-1', buyer.id);
  const appExpert = state.branches[0].garage[0].meetings[0].tradeIn.appraisal;
  assert.ok(appExpert.staffExperience >= 80);
  assert.ok(appExpert.errorMarginPct < appNoStaff.errorMarginPct);
  assert.deepEqual(appExpert.detectedFaults, ['brake_pads']);

  // Negotiate trade-in independently — main sale meeting.round stays 0
  state = act(state, 'negotiate-trade-in', 's12-bike-1', { meetingId: buyer.id, offer: 82000 });
  const updatedMeeting = state.branches[0].garage[0].meetings[0];
  assert.equal(updatedMeeting.round, 0);
  assert.equal(updatedMeeting.tradeIn.status, 'agreed');
  assert.equal(updatedMeeting.tradeIn.agreedValue, 82000);

  const cashBefore = state.cash;
  state = act(state, 'sell', 's12-bike-1', { meetingId: buyer.id, useTradeIn: true });
  assert.equal(state.branches[0].garage.length, branchCapacity(state.branches[0]));
  assert.equal(state.cash, cashBefore + (115000 - 82000));
  const acquired = state.branches[0].garage.find(b => b.id === `tradein:${buyer.id}`);
  assert.ok(acquired);
  assert.equal(acquired.slot, 0);
  assert.equal(acquired.spent, 82000);
  assert.equal(acquired.stage, 'inspected');

  // Anti-duplication: re-selling throws
  assert.throws(() => act(state, 'sell', 's12-bike-1', { meetingId: buyer.id, useTradeIn: true }), /geçerli değil/);
});

test('Stage 1.2: trade-in paying difference to customer checks cash sufficiency and updates cash cleanly', () => {
  let state = makeListedBikeState(70000);
  state.cash = 5000; // Not enough to pay 82000 - 70000 = 12000 difference
  const buyer = attachDeterministicBuyer(state, 's12-bike-1', { withTradeIn: true, price: 70000 });
  state = act(state, 'negotiate-trade-in', 's12-bike-1', { meetingId: buyer.id, offer: 82000 });
  assert.throws(() => act(state, 'sell', 's12-bike-1', { meetingId: buyer.id, useTradeIn: true }), /yeterli nakit yok/);

  state.cash = 50000;
  state = act(state, 'sell', 's12-bike-1', { meetingId: buyer.id, useTradeIn: true });
  assert.equal(state.cash, 50000 - 12000);
});

function dueEvent(state,event) {
  const copy=structuredClone(state);
  const bike=copy.branches[0].garage[0],r=bike.reservation;
  let id=0;
  do { r.meetingId='event-'+id++; } while(reservationEvent(r)!==event);
  bike.meetings[0].id=r.meetingId;
  r.returnDay=copy.day+1;
  return act(copy,'advance');
}

test('Stage 1.2: deposit liability accounting, reservation completion without double collection, and 3 cancel reasons', () => {
  let state = makeListedBikeState(120000);
  const buyer = attachDeterministicBuyer(state, 's12-bike-1', { price: 115000 });
  const netBefore = assets(state).net;
  const cashBefore = state.cash;

  // Reserve with 15,000 TL deposit for 3 days
  state = act(state, 'reserve-bike', 's12-bike-1', { meetingId: buyer.id, deposit: 15000, days: 3 });
  assert.equal(state.cash, cashBefore + 15000);
  assert.equal(state.depositLiabilities, 15000);
  assert.equal(assets(state).net, netBefore); // Liability offsets cash so net worth is unchanged
  assert.equal(state.branches[0].garage[0].stage, 'reserved');

  // 1. Bank rejection cancel: refunds deposit, clears liability, 0 reputation penalty
  const repBeforeBank = state.trade.reputation;
  assert.throws(()=>act(state,'cancel-reservation','s12-bike-1',{reason:'bank'}));
  const decline=structuredClone(state);
  decline.branches[0].garage[0].meetings[0].profile.monthlyIncome=1;
  const bankCancel=act(decline,'apply-credit','s12-bike-1',{meetingId:buyer.id,bankId:'anadolu',termMonths:12,downPayment:35000});
  assert.equal(bankCancel.cash, cashBefore);
  assert.equal(bankCancel.depositLiabilities, 0);
  assert.equal(bankCancel.trade.reputation, repBeforeBank);
  assert.equal(bankCancel.branches[0].garage[0].stage, 'listed');

  // 2. Gallery cancel: refunds deposit, clears liability, -2 reputation penalty
  const galCancel = act(state, 'cancel-reservation', 's12-bike-1', { reason: 'gallery' });
  assert.equal(galCancel.cash, cashBefore);
  assert.equal(galCancel.depositLiabilities, 0);
  assert.equal(galCancel.trade.reputation, repBeforeBank - 2);

  // 3. Customer cancel: deposit stays in cash, liability cleared
  const custCancel=dueEvent(state,'customer');
  assert.equal(custCancel.cash, cashBefore + 15000 - 250);
  assert.equal(custCancel.depositLiabilities, 0);

  // 4. Completing reserved sale collects ONLY remaining 100,000 TL
  assert.throws(()=>act(state,'sell','s12-bike-1',buyer.id),/bekleniyor/);
  const arrived=dueEvent(state,'return');
  const completed=act(arrived,'sell','s12-bike-1',arrived.branches[0].garage[0].reservation.meetingId);
  assert.equal(completed.cash, arrived.cash + 100000);
  assert.equal(completed.depositLiabilities, 0);
  assert.equal(completed.sales[0].price, 115000);
});

test('Stage 1.2: 3 banks, bounded monthly rates, deterministic credit seal, and single-settlement payout across save/reload', () => {
  assert.equal(BANKS.length, 3);
  for (const bank of BANKS) {
    assert.ok(bankMonthlyRate(bank, { macro: { inflation: 0.001 } }) >= MIN_MONTHLY_RATE);
    assert.ok(bankMonthlyRate(bank, { macro: { inflation: 0.99 } }) <= MAX_MONTHLY_RATE);
  }
  const plan = calculateCreditPlan(100000, 20000, 12, 0.04);
  assert.equal(plan.principal, 80000);
  assert.ok(plan.monthlyPayment > 0 && plan.totalRepayment === Math.round(plan.monthlyPayment * 12 * 100) / 100);
  assert.equal(plan.totalInterest, Math.round((plan.totalRepayment - 80000) * 100) / 100);

  let state = makeListedBikeState(120000);
  const buyer = attachDeterministicBuyer(state, 's12-bike-1', { price: 115000 });
  const cashStart = state.cash;

  // Apply credit with Anadolu (settlementDays: 1); find a deterministic approved case by tweaking trust/buyer id if needed
  let approvedState = state;
  let chosenBuyer = buyer;
  for (let idx = 0; idx < 20; idx += 1) {
    const candidateState = makeListedBikeState(120000);
    const b = attachDeterministicBuyer(candidateState, 's12-bike-1', { price: 115000 });
    b.profile = { ...b.profile, id: `credit-cust-${idx}`, trust: 90 };
    const applied = act(candidateState, 'apply-credit', 's12-bike-1', {
      meetingId: b.id, bankId: 'anadolu', downPayment: 35000, termMonths: 24,
    });
    if (applied.branches[0].garage[0].meetings[0].creditApplication.approved) {
      approvedState = applied;
      chosenBuyer = b;
      break;
    }
  }
  assert.ok(approvedState.branches[0].garage[0].meetings[0].creditApplication.approved);

  // Also test deterministic rejection sealing (cannot flip rejection by re-applying)
  for (let idx = 0; idx < 50; idx += 1) {
    const s = makeListedBikeState(120000);
    const b = attachDeterministicBuyer(s, 's12-bike-1', { price: 115000 });
    b.profile = { ...b.profile, id: `rej-cust-${idx}`, trust: 10 };
    const first = act(s, 'apply-credit', 's12-bike-1', {
      meetingId: b.id, bankId: 'anadolu', downPayment: 30000, termMonths: 12,
    });
    if (!first.branches[0].garage[0].meetings[0].creditApplication.approved) {
      const second = act(first, 'apply-credit', 's12-bike-1', {
        meetingId: b.id, bankId: 'anadolu', downPayment: 80000, termMonths: 36,
      });
      assert.equal(second.branches[0].garage[0].meetings[0].creditApplication.approved, false);
      break;
    }
  }

  // Reserve with 15,000 deposit, then sell with approved credit (35,000 downPayment -> 20,000 remaining down + 80,000 bank transfer)
  approvedState = act(approvedState, 'reserve-bike', 's12-bike-1', { meetingId: chosenBuyer.id, deposit: 15000, days: 3 });
  assert.equal(approvedState.cash, cashStart + 15000);

  approvedState=dueEvent(approvedState,'return');
  const beforeSale=approvedState.cash;
  approvedState = act(approvedState, 'sell', 's12-bike-1', { meetingId: approvedState.branches[0].garage[0].reservation.meetingId, useCredit: true, bankId: 'anadolu' });
  assert.equal(approvedState.cash, beforeSale + 20000); // 15k deposit + 20k remaining down
  assert.equal(approvedState.depositLiabilities, 0);
  assert.equal(approvedState.pendingPayouts.length, 1);
  assert.equal(approvedState.pendingPayouts[0].amount, 80000);
  assert.equal(approvedState.pendingPayouts[0].settled, false);

  // Save/reload round-trip before payout dueDay
  const reloaded = decodeSave(encodeSave(approvedState));
  assert.equal(reloaded.pendingPayouts[0].amount, 80000);

  // Advance day -> bank transfer settles exactly once
  const day2 = act(reloaded, 'advance');
  assert.equal(day2.pendingPayouts[0].settled, true);
  assert.ok(day2.ledger.filter(e => e.category === 'bank_transfer').length === 1);
  assert.equal(day2.ledger.find(e => e.category === 'bank_transfer').amount, 80000);

  assert.equal(day2.ledger.find(e=>e.category==='bank_transfer').day,day2.day);
  const duplicate=structuredClone(reloaded);
  duplicate.pendingPayouts.push({...duplicate.pendingPayouts[0]});
  const once=act(duplicate,'advance');
  assert.equal(once.cash,day2.cash);
  assert.equal(once.ledger.filter(e=>e.category==='bank_transfer').length,1);

  // Advancing another day does NOT re-credit bank transfer
  const day3 = act(day2, 'advance');
  assert.equal(day3.ledger.filter(e => e.category === 'bank_transfer').length, 1);
});

test('Stage 1.2: 100, 1000, and 10000-day stress test keeps bank rates bounded and math finite', () => {
  for (const horizon of [100, 1000, 10000]) {
    let minRate = Infinity;
    let maxRate = -Infinity;
    for (let day = 1; day <= horizon; day += 1) {
      const macro = macroFor(day);
      for (const bank of BANKS) {
        const r = bankMonthlyRate(bank, { macro });
        assert.ok(Number.isFinite(r) && r >= MIN_MONTHLY_RATE && r <= MAX_MONTHLY_RATE);
        if (r < minRate) minRate = r;
        if (r > maxRate) maxRate = r;
      }
    }
    assert.ok(minRate >= MIN_MONTHLY_RATE && maxRate <= MAX_MONTHLY_RATE);
  }
});

test('Aşama 1.7: iptal sonrası aynı müşteriden tekrar kapora alınamaz',()=>{
  const state=makeListedBikeState();
  const {id:meetingId}=attachDeterministicBuyer(state);
  const reserve=s=>act(s,'reserve-bike','s12-bike-1',{meetingId,deposit:15000});
  const first=reserve(state);
  assert.throws(()=>act(first,'cancel-reservation','s12-bike-1',{reason:'customer'}));
  const cancelled=dueEvent(first,'customer');
  assert.throws(()=>reserve(cancelled),/geçerli değil/);
  assert.equal(cancelled.cash,state.cash+15000-250);
});

test('Aşama 1.7: takas ve kapora fiyatı aşınca kredi farkı gizlemez',()=>{
  const state=makeListedBikeState(), id='s12-bike-1';
  const buyer=attachDeterministicBuyer(state,id,{withTradeIn:true});
  buyer.creditApplication={approved:true,bankId:'anadolu',financedBase:buyer.price,downPayment:35000};
  const meetingId=buyer.id;
  const reserved=act(state,'reserve-bike',id,{meetingId,deposit:40000});
  reserved.branches[0].garage[0].reservation.returnedDay=reserved.day;
  assert.throws(()=>act(reserved,'sell',id,{meetingId,useTradeIn:true,useCredit:true}),/kredi/);
  const sold=act(reserved,'sell',id,{meetingId,useTradeIn:true});
  assert.equal(sold.sales[0].totalCollected,buyer.price);
  assert.equal(sold.cash,reserved.cash-7000);
  assert.equal(sold.branches[0].garage.length,1);
  assert.equal(sold.pendingPayouts?.length??0,0);
  assert.equal(sold.depositLiabilities,0);
  assert.throws(()=>act(sold,'sell',id,meetingId));
  reserved.cash=0;
  assert.throws(()=>act(reserved,'sell',id,{meetingId,useTradeIn:true,useCredit:false}),/nakit/);
});

test('Aşama 1.7: eski fiyat üzerinden onaylanmış kredi kullanılamaz',()=>{
  const state=makeListedBikeState(),id='s12-bike-1';
  const buyer=attachDeterministicBuyer(state);
  buyer.creditApplication={approved:true,bankId:'anadolu',financedBase:buyer.price-5000,downPayment:35000};
  assert.throws(()=>act(state,'sell',id,{meetingId:buyer.id,useCredit:true}),/kredi/i);
});

test('Aşama 1.7: gerçek müşteri ve banka kararıyla birleşik ödeme, kayıt ve tek tahsilat',()=>{
  const initial=makeListedBikeState(165000);
  const bike=initial.branches[0].garage[0];
  for(let i=0;i<600;i++){
    const buyer=createBuyer(bike,1,i,65,165000,undefined,initial.trade);
    assert.ok(buyer.price<=buyer.limit && buyer.limit<=Math.min(bike.ask,buyer.profile.totalBudget));
    if(!buyer.creditRequest || !buyer.tradeIn || !buyer.profile.creditEligible) continue;
    const meetingId=buyer.id;
    const downPayment=Math.ceil(buyer.price*.35);
    const deposit=Math.floor(buyer.price*.1);
    if(buyer.tradeIn.offeredValue+downPayment>=buyer.price || buyer.profile.cashBudget<downPayment) continue;
    bike.meetings=[buyer];
    let state=act(initial,'apply-credit',bike.id,{meetingId,useTradeIn:true,bankId:'anadolu',downPayment,termMonths:24});
    if(!state.branches[0].garage[0].meetings[0].creditApplication.approved) continue;
    state=act(state,'reserve-bike',bike.id,{meetingId,deposit});
    assert.throws(()=>act(state,'reject',bike.id,meetingId),/rezervasyonu/);
    if(reservationEvent(state.branches[0].garage[0].reservation)!=='return') continue;
    const returnDay=state.branches[0].garage[0].reservation.returnDay;
    while(state.day<returnDay) state=act(state,'advance');
    const before=state.cash;
    state=act(state,'sell',bike.id,{meetingId,useCredit:true,useTradeIn:true});
    assert.equal(state.cash,before+downPayment-deposit);
    assert.equal(state.depositLiabilities,0);
    assert.equal(state.branches[0].garage.length,1);
    assert.equal(state.trade.customers[buyer.profile.id].purchases,1);
    const saved=decodeSave(encodeSave(state));
    assert.equal(saved.pendingPayouts[0].amount,buyer.price-downPayment-buyer.tradeIn.offeredValue);
    const paid=act(saved,'advance');
    assert.equal(paid.ledger.filter(r=>r.category==='bank_transfer').length,1);
    assert.equal(paid.ledger.find(r=>r.category==='bank_transfer').day,paid.day);
    return;
  }
  assert.fail('Uygun takas ve banka onayı bulunamadı');
});
