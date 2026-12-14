import { modelOf } from './bikes.mjs?v=0.26-562';
import { chance, characterFor, stableNumber } from './characters.mjs?v=0.26-562';

export const MAX_CUSTOMER_RECORDS = 250;
export const MAX_PURCHASE_HISTORY = 8;
export const MAX_BRANCH_SCORES = 10;
export const MAX_BRAND_PREFS = 3;

export const CUSTOMER_TIERS = Object.freeze({
  new: 'Yeni',
  regular: 'Düzenli',
  vip: 'VIP',
});

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

export function computeLoyaltyScore(member) {
  if (!member) return 0;
  const purchases = member.purchases ?? 0;
  const returningVisits = member.returningVisits ?? 0;
  const referrals = member.referralsCount ?? 0;
  const sat = Number.isFinite(member.satisfaction) ? member.satisfaction : 75;
  const purchasePts = Math.min(50, purchases * 15);
  const visitPts = Math.min(15, returningVisits * 5);
  const referralPts = Math.min(15, referrals * 6);
  const satPts = clamp(Math.round((sat - 50) * 0.6), -25, 30);
  return clamp(Math.round(purchasePts + visitPts + referralPts + satPts), 0, 100);
}

export function customerTierFor(member) {
  if (!member) return 'new';
  const loyalty = Number.isFinite(member.loyaltyScore) ? member.loyaltyScore : computeLoyaltyScore(member);
  const purchases = member.purchases ?? 0;
  const spent = member.totalSpent ?? 0;
  if ((purchases >= 3 && loyalty >= 75) || (spent >= 1_000_000 && loyalty >= 60)) return 'vip';
  if (purchases >= 2 || loyalty >= 60) return 'regular';
  return 'new';
}

export function pruneCustomers(customers, max = MAX_CUSTOMER_RECORDS) {
  if (!customers || typeof customers !== 'object') return customers;
  const keys = Object.keys(customers);
  if (keys.length <= max) return customers;
  const tierRank = { vip: 3, regular: 2, new: 1 };
  const ranked = keys
    .map(id => {
      const m = customers[id];
      const tier = m.tier ?? customerTierFor(m);
      return {
        id,
        score: (tierRank[tier] ?? 1) * 1_000_000 + (m.purchases ?? 0) * 10_000 + (m.loyaltyScore ?? 0) * 100 + (m.lastDay ?? 0),
      };
    })
    .sort((a, b) => b.score - a.score);
  for (let i = max; i < ranked.length; i++) {
    delete customers[ranked[i].id];
  }
  return customers;
}

function addBrandPref(existing, brand) {
  if (!brand) return Array.isArray(existing) ? existing.slice(0, MAX_BRAND_PREFS) : [];
  const list = Array.isArray(existing) ? existing.filter(b => b !== brand) : [];
  list.unshift(brand);
  return list.slice(0, MAX_BRAND_PREFS);
}

function pruneBranchScores(branchScores) {
  if (!branchScores || typeof branchScores !== 'object') return {};
  const entries = Object.entries(branchScores);
  if (entries.length <= MAX_BRANCH_SCORES) return branchScores;
  entries.sort((a, b) => (b[1]?.lastDay ?? 0) - (a[1]?.lastDay ?? 0));
  return Object.fromEntries(entries.slice(0, MAX_BRANCH_SCORES));
}

export function updateCustomerOnVisit(trade, meeting, bike, day) {
  if (!trade || !meeting?.profile?.id) return null;
  const customers = trade.customers ??= {};
  const id = meeting.profile.id;
  const prev = customers[id] ?? { id, purchases: 0, visits: 0 };
  const member = {
    ...prev,
    visits: (prev.visits ?? 0) + 1,
    lastVisitDay: day,
    ...(meeting.profile.archetypeId ? { archetypeId: meeting.profile.archetypeId } : {}),
    ...(meeting.referredBy && !prev.referredBy ? { referredBy: meeting.referredBy } : {}),
  };
  if (meeting.returning || meeting.returningOffer) {
    member.returningVisits = (prev.returningVisits ?? 0) + 1;
  }
  const brand = modelOf(bike)?.brand;
  if (brand) {
    member.brandPrefs = addBrandPref(prev.brandPrefs, brand);
  }
  const branchId = String(bike?.branch ?? 1);
  const prevBranch = prev.branchScores?.[branchId] ?? { visits: 0, purchases: 0, satisfaction: null, lastDay: day };
  member.branchScores = pruneBranchScores({
    ...(prev.branchScores ?? {}),
    [branchId]: {
      ...prevBranch,
      visits: (prevBranch.visits ?? 0) + 1,
      lastDay: day,
    },
  });
  member.loyaltyScore = computeLoyaltyScore(member);
  member.tier = customerTierFor(member);
  customers[id] = member;
  pruneCustomers(customers);
  return customers[id];
}

export function updateCustomerOnSale(trade, sale, meeting, bike, satisfaction) {
  if (!trade || !meeting?.profile?.id) return null;
  const customers = trade.customers ??= {};
  const id = meeting.profile.id;
  const prev = customers[id] ?? { id, purchases: 0, visits: 0 };
  const brand = modelOf(bike ?? { name: sale.name })?.brand ?? sale.name.split(' ')[0];
  const branchId = String(sale.branchId ?? bike?.branch ?? 1);

  let exp = 'honest';
  if (sale.tradeInBikeId) exp = 'tradein';
  else if (sale.creditBank) exp = 'credit';
  else if (sale.strategy === 'documented') exp = 'documented';
  else if ((meeting.round ?? 0) > 0) exp = 'bargain';

  const prevHistory = Array.isArray(prev.purchaseHistory) ? prev.purchaseHistory.slice() : [];
  const summary = {
    saleId: sale.id,
    day: sale.day,
    model: sale.name,
    brand,
    price: sale.price,
    branchId: sale.branchId ?? 1,
    satisfaction,
    ...(bike?.year ? { year: bike.year } : {}),
    ...(Number.isFinite(bike?.km) ? { km: bike.km } : {}),
    ...(Number.isFinite(bike?.condition) ? { condition: bike.condition } : {}),
    ...(bike?.color ? { color: bike.color } : {}),
    ...(bike?.colorName ? { colorName: bike.colorName } : {}),
    ...(bike?.faults?.length ? { faults: bike.faults.slice() } : {}),
    ...(bike?.damageHistory?.length ? { damageHistory: bike.damageHistory.slice() } : {}),
  };
  const purchaseHistory = [summary, ...prevHistory.filter(h => h.saleId !== sale.id)].slice(0, MAX_PURCHASE_HISTORY);

  const prevBranch = prev.branchScores?.[branchId] ?? { visits: 1, purchases: 0, satisfaction: null, lastDay: sale.day };
  const branchPurchases = (prevBranch.purchases ?? 0) + 1;
  const branchSat = Number.isFinite(prevBranch.satisfaction)
    ? Math.round((prevBranch.satisfaction * (branchPurchases - 1) + satisfaction) / branchPurchases)
    : satisfaction;

  const member = {
    ...prev,
    purchases: (prev.purchases ?? 0) + 1,
    totalSpent: (prev.totalSpent ?? 0) + (sale.price ?? 0),
    lastModel: sale.name,
    lastBrand: brand,
    lastAnswers: (meeting.dialogue?.answers ?? []).slice(),
    lastDay: sale.day,
    satisfaction,
    lastExperience: exp,
    ...(meeting.profile.archetypeId ? { archetypeId: meeting.profile.archetypeId } : {}),
    ...(meeting.referredBy && !prev.referredBy ? { referredBy: meeting.referredBy } : {}),
    brandPrefs: addBrandPref(prev.brandPrefs, brand),
    purchaseHistory,
    branchScores: pruneBranchScores({
      ...(prev.branchScores ?? {}),
      [branchId]: {
        ...prevBranch,
        purchases: branchPurchases,
        satisfaction: branchSat,
        lastDay: sale.day,
      },
    }),
  };
  member.loyaltyScore = computeLoyaltyScore(member);
  member.tier = customerTierFor(member);
  customers[id] = member;

  if (meeting.referredBy && customers[meeting.referredBy]) {
    const ref = { ...customers[meeting.referredBy] };
    ref.referralsCount = (ref.referralsCount ?? 0) + 1;
    ref.loyaltyScore = computeLoyaltyScore(ref);
    ref.tier = customerTierFor(ref);
    customers[meeting.referredBy] = ref;
  }

  pruneCustomers(customers);
  return customers[id];
}

export function updateCustomerOnComplaint(trade, customerId, satisfaction, resolved) {
  if (!trade?.customers?.[customerId]) return null;
  const prev = trade.customers[customerId];
  const member = {
    ...prev,
    satisfaction: clamp(satisfaction, 0, 100),
    lastExperience: resolved ? 'complaint_resolved' : 'complaint_open',
  };
  member.loyaltyScore = computeLoyaltyScore(member);
  member.tier = customerTierFor(member);
  trade.customers[customerId] = member;
  return member;
}

export function pickReferralCandidate(trade, bike, day, index) {
  if (!trade?.customers) return null;
  const key = `${bike.id}:${day}:${index}`;
  const prob = 0.04 + (trade.reputation ?? 50) * 0.002;
  if (chance(key, 'referral') >= prob) return null;
  const branchId = String(bike.branch ?? 1);
  const candidates = Object.values(trade.customers).filter(m =>
    (m.purchases ?? 0) >= 1 && (m.satisfaction ?? 0) >= 80 && (m.lastDay ?? 0) < day
  );
  if (!candidates.length) return null;
  const branchPreferred = candidates.filter(m => (m.branchScores?.[branchId]?.purchases ?? 0) > 0);
  const vipOrRegular = (branchPreferred.length ? branchPreferred : candidates).filter(m => (m.tier ?? customerTierFor(m)) !== 'new');
  const pool = vipOrRegular.length ? vipOrRegular : (branchPreferred.length ? branchPreferred : candidates);
  const picked = pool[stableNumber(`${key}:referral-source`) % pool.length];
  if (!picked) return null;
  return {
    referrerId: picked.id,
    referrerName: characterFor(picked.id).name,
    referrerTier: picked.tier ?? customerTierFor(picked),
  };
}

export function customerCrmStats(state) {
  const customers = Object.values(state?.trade?.customers ?? {});
  const totalCustomers = customers.length;
  let vipCount = 0;
  let regularCount = 0;
  let newCount = 0;
  let returningCustomers = 0;
  let referredCustomers = 0;
  let totalReferrals = 0;
  let satSum = 0;
  let satCount = 0;
  let loyaltySum = 0;
  let totalCustomerSpend = 0;
  const brandCounts = new Map();
  const branchMap = new Map();

  for (const branch of state?.branches ?? []) {
    branchMap.set(String(branch.id), {
      branchId: branch.id,
      name: branch.name,
      customers: 0,
      repeat: 0,
      satSum: 0,
      satCount: 0,
    });
  }

  for (const c of customers) {
    const tier = c.tier ?? customerTierFor(c);
    if (tier === 'vip') vipCount++;
    else if (tier === 'regular') regularCount++;
    else newCount++;

    if ((c.returningVisits ?? 0) > 0 || (c.purchases ?? 0) >= 2) returningCustomers++;
    if (c.referredBy) referredCustomers++;
    totalReferrals += c.referralsCount ?? 0;
    if (Number.isFinite(c.satisfaction)) {
      satSum += c.satisfaction;
      satCount++;
    }
    loyaltySum += Number.isFinite(c.loyaltyScore) ? c.loyaltyScore : computeLoyaltyScore(c);
    totalCustomerSpend += c.totalSpent ?? 0;

    for (const b of c.brandPrefs ?? []) {
      brandCounts.set(b, (brandCounts.get(b) ?? 0) + 1);
    }
    for (const [bId, bStats] of Object.entries(c.branchScores ?? {})) {
      const row = branchMap.get(bId);
      if (!row) continue;
      row.customers++;
      if ((bStats.purchases ?? 0) >= 2) row.repeat++;
      if (Number.isFinite(bStats.satisfaction)) {
        row.satSum += bStats.satisfaction;
        row.satCount++;
      }
    }
  }

  const topBrands = Array.from(brandCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([brand, count]) => ({ brand, count }));

  const branchBreakdown = Array.from(branchMap.values()).map(b => ({
    branchId: b.branchId,
    name: b.name,
    customers: b.customers,
    repeat: b.repeat,
    avgSatisfaction: b.satCount ? Math.round(b.satSum / b.satCount) : null,
  }));

  const buyersCount = customers.filter(c => (c.purchases ?? 0) > 0).length;
  const repeatBuyersCount = customers.filter(c => (c.purchases ?? 0) >= 2).length;

  return {
    totalCustomers,
    vipCount,
    regularCount,
    newCount,
    returningCustomers,
    referredCustomers,
    totalReferrals,
    avgSatisfaction: satCount ? Math.round(satSum / satCount) : null,
    avgLoyalty: totalCustomers ? Math.round(loyaltySum / totalCustomers) : null,
    repeatPurchaseRate: buyersCount ? Math.round((repeatBuyersCount * 100) / buyersCount) : null,
    totalCustomerSpend,
    topBrands,
    branchBreakdown,
  };
}
