import test from 'node:test';
import assert from 'node:assert/strict';

import { newGame, perform } from './game.mjs?v=0.26-562';
import { createEconomy, nextEconomy } from './economy.mjs?v=0.26-562';
import { characterFor, cooldownDaysFor, recallCustomer } from './characters.mjs?v=0.26-562';
import { updateCustomerOnSale, updateCustomerOnVisit } from './customer-crm.mjs?v=0.26-562';
import { createBuyer, negotiate } from './trade.mjs?v=0.26-562';
import {
  BANKS,
  MAX_MONTHLY_RATE,
  MIN_MONTHLY_RATE,
  appraiseTradeIn,
  bankMonthlyRate,
  evaluateCreditApplication,
  negotiateTradeInOffer,
} from './trade-finance.mjs?v=0.26-562';
import { roadValue } from './damage.mjs?v=0.26-562';
import { catalog } from './bikes.mjs?v=0.26-562';

function makeTestBike(overrides = {}) {
  const base = {
    id: 'bike-691k',
    name: 'Yamaha MT-09',
    modelId: 'mt09',
    brand: 'Yamaha',
    category: 'naked',
    cc: 890,
    year: 2023,
    km: 6500,
    condition: 94,
    cleanBase: 710_000,
    value: 691_000,
    price: 691_000,
    ask: 715_000,
    spent: 620_000,
    branch: 1,
    province: 34,
    stage: 'listed',
    listedDay: 1,
    faults: [],
    damageHistory: [],
    inspections: [{ package: 'full', result: [] }],
    tradeStrategy: 'documented',
    disclosureMode: 'disclose',
    meetings: [],
    ...overrides,
  };
  return base;
}

test('Stage 1.5-A: bargaining caps prevent offers above asking price on 691k bike and preserve automatic negotiation', () => {
  const bike = makeTestBike();
  const trade = { reputation: 95, customers: {}, history: [], reviews: [] };

  for (let i = 0; i < 60; i++) {
    const buyer = createBuyer(bike, 10 + i, i, 95, 691_000, false, trade, {
      branchId: 1,
      province: 34,
      season: 'yaz',
      regime: 'growth',
    });
    assert.ok(buyer.price <= bike.ask, `Teklif (${buyer.price}) ilan fiyatını (${bike.ask}) aşmamalı`);
    assert.ok(buyer.limit <= bike.ask, `Müşteri üst limiti (${buyer.limit}) ilan fiyatını (${bike.ask}) aşmamalı`);
    assert.ok(buyer.price < 750_000, `691k motorda 800k-835k gibi aşırı teklif oluşmamalı (gelen: ${buyer.price})`);

    if (buyer.status === 'open') {
      const beforeRound = buyer.round;
      negotiate(buyer);
      assert.equal(buyer.round, beforeRound + 1, 'Otomatik pazarlık turu artmalı');
      assert.ok(buyer.price <= Math.min(bike.ask, buyer.limit), 'Otomatik pazarlık sonucu fiyat tavanı aşmamalı');
      assert.ok(['open', 'agreed', 'rejected', 'walked'].includes(buyer.status));
    }
  }
});

test('Stage 1.5-A: customer archetypes enforce cooldown, memory persistence, financing profile, and proactive credit/deposit/tradeIn', () => {
  const profile = characterFor('buyer-1042');
  assert.ok(profile.cashBudget > 0);
  assert.ok(profile.monthlyIncome > 0);
  assert.ok(typeof profile.creditEligible === 'boolean');
  assert.ok(profile.totalBudget >= profile.cashBudget);
  assert.ok(profile.cooldownDays >= 9 && profile.cooldownDays <= 28);

  const trade = { reputation: 85, customers: {}, history: [], reviews: [] };
  const boughtBike = makeTestBike({ id: 'sold-r25', name: 'Yamaha R25', modelId: 'r25', value: 250_000, ask: 265_000 });
  const buyer = createBuyer(boughtBike, 5, 0, 85, 250_000, false, trade, { branchId: 1, province: 34 });
  updateCustomerOnVisit(trade, buyer, boughtBike, 5);
  updateCustomerOnSale(trade, { id: 's-1', name: boughtBike.name, day: 5, price: 260_000, branchId: 1, strategy: 'documented' }, buyer, boughtBike, 92);

  const savedCust = trade.customers[buyer.profile.id];
  assert.equal(savedCust.lastVisitDay, 5);
  assert.equal(savedCust.purchaseHistory[0].year, boughtBike.year, 'Satın alınan motorun detayları CRM geçmişinde saklanmalı');

  // Cooldown sırasında müşteri geri çağrılmamalı
  const cd = cooldownDaysFor(savedCust);
  for (let i = 0; i < 30; i++) {
    const blocked = recallCustomer(trade, { id: `next-${i}`, name: boughtBike.name, branch: 1 }, 5 + Math.max(1, cd - 1), i);
    assert.equal(blocked, null, 'Bekleme süresi dolmadan aynı müşteri geri çağrılmamalı');
  }

  // Aynı gün ikinci ziyaret engellenmeli
  savedCust.lastDay = 0;
  savedCust.lastVisitDay = 40;
  for (let i = 0; i < 30; i++) {
    const sameDay = recallCustomer(trade, { id: `same-${i}`, name: boughtBike.name, branch: 1 }, 40, i);
    assert.equal(sameDay, null, 'Aynı gün ziyaret eden müşteri tekrar gelmemeli');
  }

  // Cooldown sonrası geri çağrılabilmeli
  savedCust.lastVisitDay = 5;
  let recalled = null;
  for (let i = 0; i < 60 && !recalled; i++) {
    recalled = recallCustomer(trade, { id: `after-${i}`, name: boughtBike.name, branch: 1 }, 45, i);
  }
  assert.ok(recalled, 'Bekleme süresi dolduktan sonra müşteri geri çağrılabilmeli');

  // Proaktif kredi / kapora / takas sinyalleri üretilebilmeli
  let sawCreditReq = false;
  let sawDepositOffer = false;
  for (let i = 0; i < 120; i++) {
    const b = makeTestBike({ id: `sig-${i}`, ask: 690_000, value: 660_000 });
    const m = createBuyer(b, 20 + i, i, 80, 660_000, false, trade, { branchId: 1, province: 34 });
    if (m.creditRequest?.requestedBy === 'buyer') sawCreditReq = true;
    if (m.depositOffer?.requestedBy === 'buyer') sawDepositOffer = true;
    if (sawCreditReq && sawDepositOffer) break;
  }
  assert.ok(sawCreditReq, 'Nakit bütçesi yetmeyen kredi uygun müşteriler proaktif kredi talebi üretebilmeli');
  assert.ok(sawDepositOffer, 'Müşteriler proaktif kapora teklifi üretebilmeli');
});

test('Stage 1.5-A: 3 banks enforce maxLoan, monthlyIncome installmentRatio, single settlement at dueDay, and sale accounting fields', () => {
  const state = newGame(10);
  delete state.clock;
  state.cash = 1_000_000;
  const branch = state.branches[0];
  const bike = makeTestBike({ id: 'credit-bike', ask: 1_200_000, value: 1_150_000, spent: 950_000 });
  branch.garage.push(bike);

  const meeting = createBuyer(bike, state.day, 0, state.trade.reputation, 1_150_000, false, state.trade, { branchId: branch.id, province: 34 });
  meeting.profile.monthlyIncome = 45_000;
  meeting.price = 1_250_000;
  meeting.status = 'agreed';
  bike.meetings.push(meeting);

  // Anadolu: maxLoan 900_000 -> 937_500 principal reddedilmeli
  const overLoan = evaluateCreditApplication({
    meeting,
    bike,
    bankId: 'anadolu',
    downPayment: 312_500,
    termMonths: 24,
    economy: state.economy,
    day: state.day,
  });
  assert.equal(overLoan.approved, false);
  assert.ok(overLoan.rejectionReason.includes('limit'));

  // Gelir / taksit oranı aşımı reddedilmeli
  const overRatio = evaluateCreditApplication({
    meeting,
    bike,
    bankId: 'marmara',
    downPayment: 280_000,
    termMonths: 12,
    economy: state.economy,
    day: state.day,
  });
  assert.equal(overRatio.approved, false);
  assert.ok(overRatio.rejectionReason.includes('gelir'));

  // Uygun gelirle Marmara (settlementDays: 1) onayı ve satışta nakdin erken yatmaması
  meeting.profile.monthlyIncome = 180_000;
  meeting.profile.cashBudget = 350_000;
  meeting.creditRequest={bankId:'marmara',termMonths:24};
  const resCredit = perform(state, 'apply-credit', bike.id, {
    meetingId: meeting.id,
    bankId: 'marmara',
    downPayment: 350_000,
    termMonths: 24,
  }, branch.id);
  const approvedApp = resCredit.state.branches[0].garage[0].meetings[0].creditApplication;
  assert.equal(approvedApp.approved, true);

  const cashBeforeSale = resCredit.state.cash;
  const soldRes = perform(resCredit.state, 'sell', bike.id, {
    meetingId: meeting.id,
    useCredit: true,
    bankId: 'marmara',
  }, branch.id);

  const sale = soldRes.state.sales[0];
  assert.equal(sale.downPayment, 350_000);
  assert.equal(sale.bankPayout, 900_000);
  assert.equal(sale.totalCollected, 1_250_000);
  assert.equal(sale.creditDueDay, resCredit.state.day + 1);
  assert.equal(soldRes.state.cash, cashBeforeSale + 350_000, 'Satış anında yalnızca peşinat kasaya girmeli, banka havalesi erken eklenmemeli');

  // Gün atlandığında banka havalesi tam olarak 1 kez tahsil edilmeli
  const nextDayRes = perform(soldRes.state, 'advance');
  assert.equal(nextDayRes.state.pendingPayouts[0].settled, true);
  assert.ok(nextDayRes.state.cash >= cashBeforeSale + 1_250_000 - 20_000, 'Vade gününde banka havalesi kasaya geçmeli');
});

test('Stage 1.5-A: reservation terms, extension, auto-expiry, and trade-in netCashDifference work atomically', () => {
  const state = newGame(1);
  delete state.clock;
  state.cash = 500_000;
  const branch = state.branches[0];
  const bike = makeTestBike({ id: 'res-bike', ask: 300_000, value: 290_000, spent: 240_000 });
  branch.garage.push(bike);

  const meeting = createBuyer(bike, state.day, 0, 80, 290_000, false, state.trade, { branchId: branch.id, province: 34 });
  meeting.price = 290_000;
  meeting.status = 'agreed';
  bike.meetings.push(meeting);

  const reserved = perform(state, 'reserve-bike', bike.id, {
    meetingId: meeting.id,
    deposit: 30_000,
    days: 2,
    terms: { refundOnExpiry: true, maxExtensions: 1 },
  }, branch.id).state;

  const resObj = reserved.branches[0].garage[0].reservation;
  assert.equal(resObj.remainingBalance, 260_000);
  assert.equal(resObj.terms.refundOnExpiry, true);
  assert.equal(reserved.depositLiabilities, 30_000);

  // Uzatma 1 kez çalışmalı, 2. kez reddedilmeli
  assert.throws(()=>perform(reserved,'extend-reservation',bike.id,{days:2},branch.id),/istemedi/);
  resObj.extensionRequested=true;
  const extended = perform(reserved, 'extend-reservation', bike.id, { days: 2 }, branch.id).state;
  assert.equal(extended.branches[0].garage[0].reservation.expiresDay, resObj.expiresDay + 2);
  assert.throws(() => perform(extended, 'extend-reservation', bike.id, { days: 1 }, branch.id), /uzatılamaz/);

  // Süre aşımında otomatik iptal ve şartlı iade çalışmalı
  let cur = extended;
  const expDay = cur.branches[0].garage[0].reservation.expiresDay;
  while (cur.day <= expDay) cur = perform(cur, 'advance').state;
  const afterExpiry = cur;
  const expiredBike = afterExpiry.branches[0].garage.find(item => item.id === bike.id);
  assert.equal(expiredBike.stage, 'listed');
  assert.equal(expiredBike.reservation, undefined);
  assert.equal(afterExpiry.depositLiabilities, 0);

  // Takas anlaşmasında netCashDifference erken dönüşlerde de güncellenmeli
  const tradeInMeeting = {
    bike: makeTestBike({ id: 'ti-1', name: 'Honda CB250R', modelId: 'cb250r', value: 180_000 }),
    marketValue: 180_000,
    customerAsk: 185_000,
    customerFloor: 150_000,
    targetAsk: 300_000,
    offeredValue: 185_000,
    agreedValue: null,
    netCashDifference: 115_000,
    round: 0,
    maxRounds: 3,
    status: 'open',
    log: [],
  };
  negotiateTradeInOffer(tradeInMeeting, 185_000);
  assert.equal(tradeInMeeting.status, 'agreed');
  assert.equal(tradeInMeeting.agreedValue, 185_000);
  assert.equal(tradeInMeeting.netCashDifference, 115_000);

  // Ekspertiz personel deneyimine göre hata payı düşmeli
  const lowStaffBranch = { ...branch, workers: [] };
  const app = appraiseTradeIn({ ...tradeInMeeting, appraisal: null }, lowStaffBranch, 1);
  assert.ok(app.appraisedValue > 0);
  assert.ok(app.errorMarginPct > 5);
});

test('Stage 1.5-A: 100, 1000, and 10000-day economy and credit rate stress invariants hold', () => {
  for (const horizon of [100, 1000, 10000]) {
    let economy = createEconomy(1);
    for (let day = 1; day <= horizon; day++) {
      economy = nextEconomy({ day: day - 1, sales: [], economy }, day);
      for (const bank of BANKS) {
        const rate = bankMonthlyRate(bank, economy);
        assert.ok(Number.isFinite(rate));
        assert.ok(rate >= MIN_MONTHLY_RATE && rate <= MAX_MONTHLY_RATE);
      }
    }
  }
  const bike = makeTestBike();
  assert.ok(Number.isFinite(roadValue(bike)) && roadValue(bike) > 0);
});

test('Stage 1.5-A.2: segment-matched model preference, capped creditCapacity, synced creditRequest after negotiation, and strict creditEligible rejection', () => {
  // 1. & 2. Segment/cc/bütçe uyumu ve banka limiti / ödeme gücü sınırı
  for (let i = 0; i < 150; i++) {
    const prof = characterFor(`audit-prof-${i}`);
    const model = catalog.find(m => m.id === prof.model);
    assert.ok(model, 'Tercih edilen model katalogda bulunmalı');
    if (prof.archetypeId === 'student' || prof.archetypeId === 'courier') {
      assert.ok(model.cc <= 250, `${prof.archetypeId} 250cc üzeri model tercih etmemeli (gelen: ${model.name} ${model.cc}cc)`);
    }
    if (prof.archetypeId === 'premium') {
      assert.ok(model.cc >= 600, `premium müşteri 600cc altı tercih etmemeli (gelen: ${model.name} ${model.cc}cc)`);
    }
    if (prof.creditEligible) {
      assert.ok(prof.creditCapacity <= 1_800_000, `creditCapacity en yüksek banka limitini (1.8M) aşmamalı: ${prof.creditCapacity}`);
      assert.ok(
        prof.creditCapacity <= Math.round(prof.monthlyIncome * 0.56 * 18),
        `creditCapacity ödeme gücünü aşmamalı: ${prof.creditCapacity}`
      );
    } else {
      assert.equal(prof.creditCapacity, 0);
    }
  }

  // 3. Pazarlık sonrası creditRequest peşinatı ve finansman tutarı güncellenmeli
  const bike = makeTestBike({ id: 'sync-cr-bike', ask: 690_000, value: 660_000 });
  const trade = { reputation: 80, customers: {}, history: [], reviews: [] };
  let crMeeting = null;
  for (let i = 0; i < 150; i++) {
    const m = createBuyer(bike, 30 + i, i, 80, 660_000, false, trade, { branchId: 1, province: 34 });
    if (m.creditRequest && m.status === 'open' && m.price > 400_000) {
      crMeeting = m;
      break;
    }
  }
  assert.ok(crMeeting, 'Kredi talepli bir müşteri görüşmesi üretilmeli');
  const initialFinanced = crMeeting.creditRequest.financedAmount;
  assert.equal(
    crMeeting.creditRequest.downPayment + crMeeting.creditRequest.financedAmount,
    crMeeting.price,
    'Başlangıçta peşinat + finansman tutarı teklife eşit olmalı'
  );
  const lowerOffer = Math.round((crMeeting.price * 0.92) / 100) * 100;
  negotiate(crMeeting, lowerOffer);
  assert.equal(crMeeting.price, lowerOffer);
  assert.equal(
    crMeeting.creditRequest.downPayment + crMeeting.creditRequest.financedAmount,
    crMeeting.price,
    'Pazarlık sonrası peşinat + finansman tutarı güncel fiyata eşit olmalı'
  );
  assert.notEqual(crMeeting.creditRequest.financedAmount, initialFinanced, 'Fiyat değişince finansman tutarı güncellenmeli');

  // 4. creditEligible: false müşteri başvurusu kesin olarak reddedilmeli
  const ineligibleMeeting = {
    id: 'inelig-1',
    kind: 'sale',
    price: 150_000,
    profile: { id: 'stud-1', creditEligible: false, monthlyIncome: 250_000, cashBudget: 100_000, trust: 90 },
  };
  const rejected = evaluateCreditApplication({
    meeting: ineligibleMeeting,
    bike,
    bankId: 'hizli',
    downPayment: 40_000,
    termMonths: 24,
    economy: { macro: { inflation: 0.04 } },
    day: 10,
  });
  assert.equal(rejected.approved, false);
  assert.ok(rejected.rejectionReason.includes('uygun değil'));
});

test('Stage 1.5-A.3: dynamic Turkish dialogues reflect real credit, tradeIn, deposit, bargaining conditions, and profile variety without false claims', () => {
  const bike = makeTestBike({ id: 'dlg-bike', ask: 690_000, value: 660_000, km: 42_000, condition: 82, faults: ['debriyaj'] });
  const trade = { reputation: 80, customers: {}, history: [], reviews: [] };

  let creditBuyer = null;
  let depositBuyer = null;
  let tradeInBuyer = null;
  let plainBuyer = null;
  const speeches = new Set();

  for (let i = 0; i < 200; i++) {
    const m = createBuyer(bike, 50 + i, i, 80, 660_000, false, trade, { branchId: 1, province: 34 });
    speeches.add(m.speech);
    if (!creditBuyer && m.creditRequest && !m.request) creditBuyer = m;
    if (!depositBuyer && m.depositOffer && !m.request) depositBuyer = m;
    if (!tradeInBuyer && m.tradeIn && !m.request) tradeInBuyer = m;
    if (!plainBuyer && !m.creditRequest && !m.depositOffer && !m.tradeIn && !m.request) plainBuyer = m;
  }

  assert.ok(speeches.size >= 15, `Farklı müşteriler çeşitli cümleler kurmalı (benzersiz: ${speeches.size})`);

  // Kredi talebi olan müşteri: mevcut nakit, eksik tutar, kredi miktarı ve vade söylemeli
  assert.ok(creditBuyer, 'Kredi talepli müşteri bulunmalı');
  assert.ok(creditBuyer.creditRequest.reason.toLowerCase().includes('nak'), 'Kredi diyalogu nakit bilgisini içermeli');
  assert.ok(creditBuyer.creditRequest.reason.includes('ay'), 'Kredi diyalogu vade bilgisini içermeli');
  assert.ok(creditBuyer.creditRequest.reason.includes('kredi'), 'Kredi diyalogu kredi tutarını içermeli');
  assert.ok(Number.isFinite(creditBuyer.creditRequest.shortfall));

  // Kapora talebi olan müşteri: kapora, kalan bakiye ve gün söylemeli
  assert.ok(depositBuyer, 'Kapora teklifli müşteri bulunmalı');
  assert.ok(depositBuyer.depositOffer.reason.includes('kapora'));
  assert.ok(depositBuyer.depositOffer.reason.includes('gün'));
  assert.ok(Number.isFinite(depositBuyer.depositOffer.remainingBalance));

  // Takas talebi olan müşteri: marka, model, yıl ve beklediği fiyatı söylemeli
  assert.ok(tradeInBuyer, 'Takas talepli müşteri bulunmalı');
  assert.ok(tradeInBuyer.speech.includes(String(tradeInBuyer.tradeIn.bike.year)));
  assert.ok(tradeInBuyer.speech.includes(tradeInBuyer.tradeIn.bike.brand));

  // Pazarlık sonrası yeni fiyat ve kredi tutarı konuşmaya yansımalı
  const newPrice = Math.round((creditBuyer.price * 0.93) / 100) * 100;
  negotiate(creditBuyer, newPrice);
  assert.ok(creditBuyer.speech.includes(Math.round(creditBuyer.creditRequest.financedAmount).toLocaleString('tr-TR')));

  // Talebi olmayan müşteride kredi/kapora/takas varmış gibi konuşma olmamalı
  assert.ok(plainBuyer, 'Talepsiz müşteri bulunmalı');
  assert.equal(plainBuyer.speech.includes('kredi çekmem'), false);
  assert.equal(plainBuyer.speech.includes('kapora bırak'), false);
  assert.equal(plainBuyer.speech.includes('takasa'), false);
});
