import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CUSTOMER_TIERS,
  MAX_BRANCH_SCORES,
  MAX_BRAND_PREFS,
  MAX_CUSTOMER_RECORDS,
  MAX_PURCHASE_HISTORY,
  computeLoyaltyScore,
  customerCrmStats,
  customerTierFor,
  pickReferralCandidate,
  pruneCustomers,
  updateCustomerOnComplaint,
  updateCustomerOnSale,
  updateCustomerOnVisit,
} from './customer-crm.mjs?v=0.26-562';
import { recallCustomer } from './characters.mjs?v=0.26-562';
import { createBuyer } from './trade.mjs?v=0.26-562';
import { CRM_REVIEW_TEMPLATES, evaluateSale, saleReview } from './reviews.mjs?v=0.26-562';
import { customerDirectory } from './customer-view.mjs?v=0.26-562';
import { newGame, perform, roadValue } from './game.mjs?v=0.26-562';
import { encodeSave, decodeSave } from './save-codec.mjs?v=0.26-562';

test('Stage 1.3: loyalty score, customer tiers (Yeni/Düzenli/VIP), and bounded customer history', () => {
  const newMember = { id: 'c-new', purchases: 1, visits: 1, satisfaction: 78, totalSpent: 90_000 };
  assert.equal(customerTierFor(newMember), 'new');

  const regularMember = { id: 'c-reg', purchases: 2, visits: 3, returningVisits: 1, satisfaction: 82, totalSpent: 240_000 };
  regularMember.loyaltyScore = computeLoyaltyScore(regularMember);
  assert.equal(customerTierFor(regularMember), 'regular');

  const vipMember = {
    id: 'c-vip',
    purchases: 3,
    visits: 4,
    returningVisits: 2,
    referralsCount: 2,
    satisfaction: 95,
    totalSpent: 1_200_000,
  };
  vipMember.loyaltyScore = computeLoyaltyScore(vipMember);
  assert.ok(vipMember.loyaltyScore >= 80);
  assert.equal(customerTierFor(vipMember), 'vip');
  assert.equal(CUSTOMER_TIERS[customerTierFor(vipMember)], 'VIP');

  // Kayıt sayısı MAX_CUSTOMER_RECORDS (250) ile sınırlandırılmalı ve VIP korunmalı
  const pool = { 'c-vip': { ...vipMember, tier: 'vip', lastDay: 1 } };
  for (let i = 0; i < MAX_CUSTOMER_RECORDS + 35; i++) {
    pool[`c-${i}`] = { id: `c-${i}`, purchases: 0, visits: 1, satisfaction: 60, loyaltyScore: 10, tier: 'new', lastDay: i };
  }
  pruneCustomers(pool);
  assert.equal(Object.keys(pool).length, MAX_CUSTOMER_RECORDS);
  assert.ok(pool['c-vip'], 'VIP müşteri budamada korunmalı');
});

test('Stage 1.3: bounded purchase history, branch scores, brand prefs, and complaint satisfaction sync', () => {
  const trade = { reputation: 65, customers: {}, reviews: [], history: [] };
  const meeting = {
    id: 'm1',
    kind: 'sale',
    profile: { id: 'cust-42', name: 'Deniz Kaya', archetypeId: 'commuter' },
    round: 1,
    dialogue: { answers: [{ topic: 'history', choice: 'document' }] },
  };

  for (let i = 1; i <= MAX_PURCHASE_HISTORY + 4; i++) {
    const branchId = ((i - 1) % 12) + 1;
    const models = ['Yamaha MT-25', 'Honda CB250R', 'Kawasaki Z400', 'Bajaj Pulsar NS200'];
    const modelName = models[i % models.length];
    const bike = { id: `b-${i}`, name: modelName, branch: branchId };
    updateCustomerOnVisit(trade, meeting, bike, i);
    updateCustomerOnSale(
      trade,
      { id: `s-${i}`, name: modelName, day: i, price: 220_000, branchId, strategy: 'documented' },
      meeting,
      bike,
      90
    );
  }

  const cust = trade.customers['cust-42'];
  assert.equal(cust.purchaseHistory.length, MAX_PURCHASE_HISTORY);
  assert.ok(Object.keys(cust.branchScores).length <= MAX_BRANCH_SCORES);
  assert.ok(cust.brandPrefs.length <= MAX_BRAND_PREFS);
  assert.equal(cust.tier, 'vip');

  // Şikayet açıldığında ve çözüldüğünde memnuniyet güncellenmeli
  updateCustomerOnComplaint(trade, 'cust-42', 42, false);
  assert.equal(trade.customers['cust-42'].satisfaction, 42);
  assert.equal(trade.customers['cust-42'].lastExperience, 'complaint_open');

  updateCustomerOnComplaint(trade, 'cust-42', 74, true);
  assert.equal(trade.customers['cust-42'].satisfaction, 74);
  assert.equal(trade.customers['cust-42'].lastExperience, 'complaint_resolved');
});

test('Stage 1.3: referral acquisition, referrer credit, contextual reviews, and buyer memory speech', () => {
  const trade = {
    reputation: 88,
    customers: {
      'vip-ref': {
        id: 'vip-ref',
        purchases: 4,
        visits: 5,
        returningVisits: 2,
        satisfaction: 94,
        loyaltyScore: 92,
        tier: 'vip',
        lastDay: 3,
        lastModel: 'Yamaha MT-25',
        lastExperience: 'tradein',
        brandPrefs: ['Yamaha'],
        branchScores: { '1': { visits: 4, purchases: 3, satisfaction: 94, lastDay: 3 } },
      },
    },
    reviews: [],
    history: [],
  };

  // Tavsiye adayı deterministik olarak bulunabilmeli
  let picked = null;
  for (let i = 0; i < 60 && !picked; i++) {
    picked = pickReferralCandidate(trade, { id: `bike-${i}`, name: 'Yamaha R25', branch: 1 }, 10, i);
  }
  assert.ok(picked, 'Yüksek memnuniyetli VIP müşteriden tavsiye adayı üretilmeli');
  assert.equal(picked.referrerId, 'vip-ref');

  // Yeni alıcı tavsiye ile geldiğinde konuşma ve memoryTrust eklenmeli
  const bike = {
    id: 'bike-ref-test',
    name: 'Yamaha R25',
    modelId: 'r25',
    brand: 'Yamaha',
    cc: 249,
    year: 2022,
    km: 12000,
    condition: 93,
    cleanBase: 265_000,
    value: 255_000,
    serviceFactor: 1,
    price: 255_000,
    ask: 260_000,
    branch: 1,
    faults: [],
    damageHistory: [],
    inspections: [{ package: 'full', verified: true }],
    tradeStrategy: 'documented',
    disclosureMode: 'disclose',
  };

  const referredBuyer = createBuyer(bike, 12, 0, 88, 255_000, false, trade, {
    branchId: 1,
    province: 34,
    referral: picked,
  });
  assert.equal(referredBuyer.referredBy, 'vip-ref');
  assert.equal(referredBuyer.dialogue.memoryTrust, 8);
  assert.ok(referredBuyer.speech.includes('tavsiye etti'));

  // Satış gerçekleştiğinde tavsiye eden müşterinin referralsCount değeri artmalı
  updateCustomerOnSale(
    trade,
    { id: 'sale-ref-1', name: 'Yamaha R25', day: 12, price: 255_000, branchId: 1, strategy: 'documented' },
    referredBuyer,
    bike,
    92
  );
  assert.equal(trade.customers['vip-ref'].referralsCount, 1);

  // Bağlamsal CRM yorumları (VIP / Tavsiye / Takas / Kredi / Olumsuz)
  const vipReviewText = saleReview(
    { ...bike, disclosureMode: 'disclose' },
    { id: 'm-vip', profile: { id: 'vip-ref' }, tier: 'vip', dialogue: { disclosed: true }, round: 1 },
    { price: 255_000, day: 12, handedOverDay: 12, strategy: 'documented', inspections: [] },
    94,
    { name: 'Usta' },
    3
  );
  assert.ok(CRM_REVIEW_TEMPLATES.vip.includes(vipReviewText));

  const negReviewText = saleReview(
    { ...bike, disclosureMode: 'conceal', km: 5000, condition: 90 },
    { id: 'm-neg', profile: { id: 'c-neg' }, dialogue: { disclosed: false }, round: 1 },
    { price: 255_000, day: 12, handedOverDay: 12, strategy: 'concealed', inspections: [] },
    38,
    null,
    5
  );
  assert.ok(CRM_REVIEW_TEMPLATES.disappointed.includes(negReviewText));

  const satBoosted = evaluateSale(bike, {
    profile: { skepticism: 40 },
    price: 250_000,
    anchor: 260_000,
    round: 1,
    tier: 'vip',
    referredBy: 'vip-ref',
    tradeIn: { status: 'agreed', settled: true },
    creditApplication: { approved: true },
    dialogue: { disclosed: true, suspicion: 0 },
  }, { honest: true, roll: 0 });
  assert.ok(satBoosted >= 90);
});

test('Stage 1.3: branch-specific recall preference, CRM stats, directory, and full game save/reload', () => {
  const state = newGame();
  const branch1 = state.branches[0];
  const listing = state.listings[0];
  branch1.garage.push({
    ...listing,
    id: 'b-crm-1',
    spent: listing.price,
    ask: listing.price,
    slot: 1,
    branch: branch1.id,
    stage: 'listed',
    listedDay: 1,
    faults: [],
    damageHistory: [],
    inspections: [{ package: 'full', verified: true, result: ['Temiz'] }],
    tradeStrategy: 'documented',
    disclosureMode: 'disclose',
    meetings: [],
    nextVisit: 1,
  });

  const testBike = branch1.garage.find(b => b.id === 'b-crm-1');
  const fairVal = roadValue(testBike);
  testBike.ask = fairVal;
  const buyer = createBuyer(testBike, state.day, 0, state.trade.reputation, fairVal, false, state.trade, {
    branchId: branch1.id,
    province: 34,
    referral: false,
  });
  buyer.status = 'agreed';
  buyer.price = fairVal;
  testBike.meetings.push(buyer);

  const afterSale = perform(state, 'sell', 'b-crm-1', { meetingId: buyer.id }, branch1.id).state;
  const custId = afterSale.sales[0].customerId;
  assert.ok(custId);
  assert.ok(afterSale.trade.customers[custId]);
  assert.equal(afterSale.trade.customers[custId].purchases,1);
  assert.equal(afterSale.trade.customers[custId].totalSpent,fairVal);
  assert.equal(afterSale.trade.customers[custId].purchaseHistory.length,1);

  const stats = customerCrmStats(afterSale);
  assert.equal(stats.totalCustomers, 1);
  assert.ok(stats.avgSatisfaction >= 60);
  assert.equal(stats.branchBreakdown.length, afterSale.branches.length);
  assert.equal(stats.branchBreakdown[0].customers, 1);

  const dir = customerDirectory(afterSale);
  assert.equal(dir.directory.length, 1);
  assert.equal(dir.directory[0].customer.id, custId);

  // Kayıt / Yükleme sonrası CRM alanları korunmalı
  const restored = decodeSave(encodeSave(afterSale));
  assert.deepEqual(restored.trade.customers[custId], afterSale.trade.customers[custId]);

  // Şube + marka tercihine göre recallCustomer davranışı
  restored.trade.customers[custId].satisfaction = 92;
  restored.trade.customers[custId].tier = 'vip';
  restored.trade.customers[custId].lastDay = 0;
  let recalled = null;
  for (let i = 0; i < 40 && !recalled; i++) {
    recalled = recallCustomer(restored.trade, {
      id: `b-next-${i}`,
      name: testBike.name,
      branch: branch1.id,
    }, 35, i);
  }
  assert.ok(recalled, 'VIP müşteri sonraki günlerde şubeye geri çağrılabilmeli');
  assert.equal(recalled.id, custId);
});
