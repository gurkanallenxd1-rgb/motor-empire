import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY_MS } from './clock.mjs?v=0.26-562';
import { newGame, perform, roadValue, synchronize } from './game.mjs?v=0.26-562';
import { createEconomy, macroFor } from './economy.mjs?v=0.26-562';
import { encodeSave, decodeSave } from './save-codec.mjs?v=0.26-562';
import { createBuyer } from './trade.mjs?v=0.26-562';
import { BANKS, MAX_MONTHLY_RATE, MIN_MONTHLY_RATE, bankMonthlyRate, calculateCreditPlan } from './trade-finance.mjs?v=0.26-562';
import { CUSTOMER_TIERS, MAX_CUSTOMER_RECORDS, MAX_PURCHASE_HISTORY, customerCrmStats, updateCustomerOnSale, updateCustomerOnVisit } from './customer-crm.mjs?v=0.26-562';
import { customerDirectory } from './customer-view.mjs?v=0.26-562';
import { modelOf } from './bikes.mjs?v=0.26-562';

const act = (state, type, id, amount, branchId = 1) => perform(state, type, id, amount, branchId).state;

test('Stage 1.4: full integrated flow (counter-offer + trade-in + deposit + bank credit + CRM + RKS RZ 125)', () => {
  let state = newGame();
  state.cash = 1_500_000;
  // RKS RZ 125 v0.24 modelinin katalogda korunduğunu doğrula
  const rksModel = modelOf({ name: 'RKS RZ 125' });
  assert.ok(rksModel, 'RKS RZ 125 modeli katalogda korunmalı');

  // Uzman satış personeli işe al ve ikinci şube ekle
  state = act(state, 'hire-worker', 1, 'sales', 1);
  const branch1 = state.branches[0];
  state.branches.push({
    ...branch1,
    service: undefined, // independent new branch, no copied service identities
    id: 2,
    name: 'Ankara Şubesi',
    province: 6,
    garage: [],
    workers: [],
  });

  const listing = state.listings[0];
  const fairVal = roadValue(listing);
  const bike = {
    ...listing,
    id: 'int-bike-1',
    spent: listing.price,
    ask: fairVal,
    slot: 1,
    branch: 1,
    stage: 'listed',
    listedDay: state.day,
    faults: [],
    damageHistory: [],
    inspections: [{ package: 'full', verified: true, result: ['Temiz'] }],
    tradeStrategy: 'documented',
    disclosureMode: 'disclose',
    meetings: [],
    nextVisit: state.day,
  };
  branch1.garage.push(bike);

  const buyer = createBuyer(bike, state.day, 0, state.trade.reputation, fairVal, false, state.trade, {
    branchId: 1,
    province: 34,
    referral: false,
  });
  buyer.limit = Math.max(buyer.limit, fairVal);
  buyer.price = Math.min(fairVal, Math.round(fairVal * 0.92));
  buyer.tradeIn = {
    bike: { id: 'ti-int-1', name: 'Honda CB125F', year: 2021, km: 14000, condition: 88, faults: [], damageHistory: [] },
    marketValue: Math.round(fairVal * 0.4),
    customerAsk: Math.round(fairVal*0.35), customerFloor: Math.round(fairVal*0.3),
    offeredValue: Math.round(fairVal * 0.35),
    ceilingValue: Math.round(fairVal * 0.39),
    round: 0,
    maxRounds: 2,
    status: 'open',
    appraisal: null,
  };
  buyer.profile.cashBudget=buyer.price;
  buyer.profile.creditEligible=buyer.financingProfile.creditEligible=true;
  buyer.creditRequest={bankId:'anadolu',termMonths:12};
  bike.meetings.push(buyer);

  // 1) Oyuncu karşı teklifi (Stage 1.1)
  state = act(state, 'offer-sale', bike.id, { meetingId: buyer.id, price: buyer.price }, 1);
  // 2) Takas ekspertizi ve pazarlığı (Stage 1.2)
  state = act(state, 'appraise-trade-in', bike.id, buyer.id, 1);
  state = act(state, 'negotiate-trade-in', bike.id, { meetingId: buyer.id, offer: buyer.tradeIn.offeredValue }, 1);
  // 3) Banka kredisi başvurusu (Stage 1.2)
  state = act(state, 'apply-credit', bike.id, { meetingId: buyer.id, useTradeIn:true, bankId: BANKS[0].id, downPayment: Math.round(buyer.price * 0.25), termMonths: 12 }, 1);
  // 4) Kapora rezervasyonu (Stage 1.2)
  const deposit = Math.max(1000, Math.round(buyer.price * 0.1));
  state = act(state, 'reserve-bike', bike.id, { meetingId: buyer.id, deposit }, 1);
  assert.equal(state.depositLiabilities, deposit);

  state.branches[0].garage.find(x=>x.id===bike.id).reservation.returnedDay=state.day;
  // 5) Satış tamamlama: Takas + Kapora + Kredi tek seferde
  const meetingAfter = state.branches[0].garage[0].meetings.find(m => m.id === buyer.id);
  const useCredit = Boolean(meetingAfter.creditApplication?.approved);
  state = act(state, 'sell', bike.id, {
    meetingId: buyer.id,
    useTradeIn: true,
    useCredit,
    bankId: BANKS[0].id,
  }, 1);

  assert.equal(state.depositLiabilities, 0);
  assert.equal(state.branches[0].garage.some(b => b.id === bike.id), false);
  assert.equal(state.branches[0].garage.some(b => b.id === buyer.tradeIn.bike.id), true);

  // CRM kaydı ve şube puanı (Stage 1.3)
  const custId = state.sales[0].customerId;
  const cust = state.trade.customers[custId];
  assert.ok(cust);
  assert.equal(cust.purchases,1);
  assert.ok(cust.branchScores['1'].purchases >= 1);
  assert.ok(CUSTOMER_TIERS[cust.tier]);

  // Gün sonu havale tahsilatı ve tekrar tahsil etmeme
  const t0 = state.clock?.anchor ?? 0;
  const settled = synchronize(state, t0 + 3 * DAY_MS).state;
  const reloaded = decodeSave(encodeSave(settled));
  const afterReload = synchronize(reloaded, t0 + 4 * DAY_MS).state;
  assert.equal((afterReload.pendingPayouts ?? []).filter(p => !p.settled).length, 0);
  assert.deepEqual(afterReload.trade.customers[custId], reloaded.trade.customers[custId]);
});

test('Stage 1.4: legacy save migration compatibility with CRM directory and new trades', () => {
  const base = newGame();
  // Eski sürüm kaydını simüle et: customers, depositLiabilities, pendingPayouts yok
  const legacy = {
    ...base,
    sales: [{ id: 'legacy-1', name: 'Honda CBR250R', day: 1, price: 140_000, spent: 115_000, branchId: 1 }],
    trade: { reputation: 55, history: [{ day: 1, kind: 'sale', name: 'Honda CBR250R', person: 'Eski Alıcı', outcome: 'sold', rounds: 1, price: 140_000, satisfaction: 82 }], reviews: [] },
  };
  delete legacy.depositLiabilities;
  delete legacy.pendingPayouts;

  const restored = decodeSave(encodeSave(legacy));
  const dir = customerDirectory(restored);
  assert.equal(dir.directory.length, 0);
  assert.equal(dir.legacySales.length, 1);
  const stats = customerCrmStats(restored);
  assert.equal(stats.totalCustomers, 0);
});

test('Stage 1.4: 100, 1000, and 10000-day multi-branch economic, credit, and CRM boundedness stress test', () => {
  let state = newGame();
  state.branches.push({ ...state.branches[0], service: undefined, id: 2, name: 'İzmir Şubesi', province: 35, garage: [] });
  let economy = createEconomy(state.day);

  const checkpoints = new Map();
  for (let day = 1; day <= 10_000; day++) {
    const macro = macroFor(day);
    for (const bank of BANKS) {
      const rate = bankMonthlyRate(bank, macro);
      assert.ok(Number.isFinite(rate) && rate >= MIN_MONTHLY_RATE && rate <= MAX_MONTHLY_RATE);
      if (day % 250 === 0) {
        const plan = calculateCreditPlan(180_000, 45_000, 12, rate);
        assert.ok(Number.isFinite(plan.monthlyPayment) && plan.totalRepayment >= plan.principal);
      }
    }

    // Her 10 günde bir müşteri ziyareti ve satışı simüle ederek CRM sınırlarını test et
    if (day % 10 === 0) {
      const custNum = (day / 10) % 320; // 320 benzersiz müşteri > MAX_CUSTOMER_RECORDS (250)
      const branchId = (day / 10) % 2 === 0 ? 1 : 2;
      const bike = { id: `stress-b-${day}`, name: 'Yamaha MT-25', branch: branchId };
      const meeting = {
        id: `stress-m-${day}`,
        kind: 'sale',
        profile: { id: `stress-c-${custNum}`, name: `Müşteri ${custNum}`, archetypeId: 'commuter' },
        round: 1,
        returning: custNum < 20,
        dialogue: { answers: [{ topic: 'history', choice: 'document' }] },
      };
      updateCustomerOnVisit(state.trade, meeting, bike, day);
      updateCustomerOnSale(
        state.trade,
        { id: `stress-s-${day}`, name: 'Yamaha MT-25', day, price: 210_000, branchId, strategy: 'documented' },
        meeting,
        bike,
        88
      );
      assert.ok(Object.keys(state.trade.customers).length <= MAX_CUSTOMER_RECORDS);
    }

    if (day === 100 || day === 1000 || day === 3000 || day === 10_000) {
      const encoded = encodeSave(state);
      const stats = customerCrmStats(state);
      const maxHist = Math.max(0, ...Object.values(state.trade.customers).map(c => c.purchaseHistory?.length ?? 0));
      assert.ok(maxHist <= MAX_PURCHASE_HISTORY);
      assert.ok(encoded.length < 600_000, `Day ${day} save size too large: ${encoded.length}`);
      checkpoints.set(day, { customers: stats.totalCustomers, bytes: encoded.length });
    }
  }

  assert.equal(checkpoints.size, 4);
  assert.ok(checkpoints.get(10_000).customers <= MAX_CUSTOMER_RECORDS);
  assert.ok(checkpoints.get(10_000).bytes <= checkpoints.get(3000).bytes + 10_000, '10.000 günde kayıt boyutu sınırsız büyümemeli');
});
