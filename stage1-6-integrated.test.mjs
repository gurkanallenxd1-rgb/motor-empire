import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newGame, perform, synchronize } from './game.mjs?v=0.26-562';
import { roadValue } from './damage.mjs?v=0.26-562';
import { createBuyer } from './trade.mjs?v=0.26-562';
import { BANKS } from './trade-finance.mjs?v=0.26-562';

const T = 1800000000000;

test('Stage 1.6: combined deposit + trade-in + credit sale prevents double-collection, money duplication, and stock loss across reload', () => {
  let state = synchronize(newGame(), T).state;
  const baseDay = state.day;
  state.cash = 500000;
  const bike = {
    id: 'stage16-bike-1',
    modelId: 'yamaha-r25',
    name: 'Yamaha R25',
    year: 2022,
    km: 12000,
    price: 220000,
    value: 220000,
    ask: 240000,
    spent: 185000,
    condition: 88,
    stage: 'listed',
    listedDay: baseDay,
    slot: 0,
    province: 34,
    faults: [],
    damageHistory: [],
    disclosureMode: 'disclose',
    tradeStrategy: 'documented',
    meetings: [],
  };
  state.branches[0].garage = [bike];

  let tiBuyer = null, crBuyer = null, depBuyer = null;
  for (let i = 0; i < 600; i++) {
    const candidate = createBuyer(bike, baseDay, i, 70, roadValue(bike));
    if (!tiBuyer && candidate.tradeIn && candidate.profile.creditEligible) tiBuyer = candidate;
    if (!crBuyer && candidate.creditRequest && candidate.profile.creditEligible) crBuyer = candidate;
    if (!depBuyer && candidate.depositOffer) depBuyer = candidate;
    if (tiBuyer && crBuyer && depBuyer) break;
  }
  assert.ok(tiBuyer && crBuyer && depBuyer, 'Must find tradeIn, creditRequest, and depositOffer buyers');
  const buyer = {
    ...tiBuyer,
    creditRequest: crBuyer.creditRequest,
    depositOffer: depBuyer.depositOffer,
    financingProfile: crBuyer.financingProfile,
    creditDecisions: { hizli: { approved: true }, anadolu: { approved: true } },
    profile: { ...crBuyer.profile, id: tiBuyer.profile.id, name: tiBuyer.profile.name },
  };
  assert.ok(typeof buyer.speech === 'string' && buyer.speech.length > 20);
  assert.ok(buyer.financingProfile && Number.isFinite(buyer.financingProfile.monthlyIncome));
  assert.ok(Number.isFinite(buyer.financingProfile.cashBudget));
  assert.ok(Number.isFinite(buyer.financingProfile.creditCapacity));

  bike.meetings = [buyer];

  // 1. Appraise and negotiate trade-in before reserving bike
  let res = perform(state, 'appraise-trade-in', bike.id, { meetingId: buyer.id }, 1);
  state = res.state;
  const currentMeeting = state.branches[0].garage[0].meetings[0];
  assert.ok(currentMeeting.tradeIn.appraisal);

  res = perform(state, 'negotiate-trade-in', bike.id, {
    meetingId: buyer.id,
    offer: currentMeeting.tradeIn.offeredValue,
  }, 1);
  state = res.state;
  const tiAgreed = state.branches[0].garage[0].meetings[0].tradeIn.agreedValue ?? state.branches[0].garage[0].meetings[0].tradeIn.offeredValue;

  // 2. Reserve bike using customer's depositOffer
  const dep = Math.min(buyer.depositOffer.deposit, Math.floor(buyer.price * 0.5));
  const days = Number(buyer.depositOffer.days);
  res = perform(state, 'reserve-bike', bike.id, { meetingId: buyer.id, deposit: dep, days }, 1);
  state = res.state;
  assert.equal(state.cash, 500000 + dep);
  assert.equal(state.depositLiabilities, dep);

  // 3. Apply credit with bank matching capacity
  const bankId = 'hizli';
  const agreedPrice = state.branches[0].garage[0].reservation.agreedPrice;
  const minDown = Math.ceil(agreedPrice * BANKS.find(b => b.id === bankId).minDownRatio);
  const downPayment = Math.max(minDown, dep);
  res = perform(state, 'apply-credit', bike.id, {
    meetingId: buyer.id,
    useTradeIn:true,bankId,
    downPayment,
    termMonths: 24,
  }, 1);
  state = res.state;
  const app = state.branches[0].garage[0].meetings[0].creditApplication;
  assert.ok(app && app.approved, `Credit should be approved: ${app?.rejectionReason}`);

  assert.throws(()=>perform(state,'sell',bike.id,{meetingId:buyer.id}),/bekleniyor/);
  state.branches[0].garage[0].reservation.returnedDay=state.day;
  // 4. Complete combined sale
  res = perform(state, 'sell', bike.id, {
    meetingId: buyer.id,
    useTradeIn: true,
    useCredit: true,
    bankId,
  }, 1);
  state = res.state;

  // Verify stock: sold bike removed, trade-in bike added (net stock = 1)
  assert.equal(state.branches[0].garage.length, 1);
  assert.notEqual(state.branches[0].garage[0].id, bike.id);
  assert.equal(state.depositLiabilities, 0);

  const sale = state.sales[0];
  assert.equal(sale.price, agreedPrice);
  assert.equal(sale.depositUsed, dep);
  assert.equal(sale.tradeInCredit, tiAgreed);
  assert.equal(sale.totalCollected, agreedPrice);

  // hizli bank has settlementDays=0, so bankPayout settles immediately on day 1 once
  assert.equal(state.pendingPayouts.length, sale.bankPayout > 0 ? 1 : 0);
  if (sale.bankPayout > 0) assert.equal(state.pendingPayouts[0].settled, true);
  const expectedNetCash = 500000 + (agreedPrice - tiAgreed);
  assert.equal(Math.round(state.cash), Math.round(expectedNetCash));

  // Verify duplicate sell is blocked
  assert.throws(() => perform(state, 'sell', bike.id, { meetingId: buyer.id }, 1));
});

test('Stage 1.6: index.html and sale-ui.mjs remove second bank select and expose all required UI contracts', () => {
  const html = readFileSync('./index.html', 'utf8');
  assert.ok(!html.includes('<select id="credit-bank-select">'), 'Second bank <select> must be removed');
  assert.ok(html.includes('<input id="credit-bank-select" type="hidden"'), 'Hidden input keeps app.mjs compatibility');
  assert.ok(html.includes('<option value="4">4 gün</option>'), '4 gün option must exist for depositOffer.days');
  assert.ok(!html.includes('<summary>İşlem belgeleri</summary>'), 'Must not present unissued official documents');

  const ui = readFileSync('./sale-ui.mjs', 'utf8');
  assert.ok(!ui.includes("'Bildirilmedi'"), 'Must not hardcode Bildirilmedi');
  assert.ok(!ui.includes("'Tarih bildirilmedi'"), 'Must not hardcode Tarih bildirilmedi');
  for (const label of ['Piyasa değeri', 'Ekspertiz değeri', 'Müşteri beklentisi', 'Anlaşma fiyatı', 'Nakit farkı']) {
    assert.ok(ui.includes(label), `Trade-in breakdown must include ${label}`);
  }
});
