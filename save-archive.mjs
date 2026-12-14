import {chunkProof} from './service-proof.mjs?v=0.26-561';
import {archiveCustomerJobs} from './customer-service.mjs?v=0.26-561';
import { entryDetails } from './finance.mjs?v=0.26-561';
import { isRisky } from './characters.mjs?v=0.26-561';

export const ACTIVE_WINDOW_DAYS = 90;
export const ECONOMY_MIN_SALES = 250;
export const ARCHIVE_CHUNK_DAYS = 250;

const cents = value => Math.round((value ?? 0) * 100);
const cashSign = entry => (entry.kind === 'income' || entry.kind === 'loan' ? 1 : -1);
const stockExpenses = new Set(['purchase', 'repair', 'shipping', 'inspection', 'service', 'refund', 'cosmetic', 'mod_part_purchase', 'mod_labor']);
const saleKey = (day, model, price) => `${day}\0${model}\0${cents(price)}`;

export function createEmptyArchiveSummary() {
  return {
    cutoffDay: 0,
    salesRecords: 0,
    cashIn: 0,
    cashOut: 0,
    revenue: 0,
    operatingCost: 0,
    salesRevenue: 0,
    salesCost: 0,
    salesCount: 0,
    rentalRevenue: 0,
    rentalDays: 0,
    afterSaleCost: 0,
    interest: 0,
    principalPaid: 0,
    honestProfit: 0,
    riskyProfit: 0,
    refund: 0,
    compensation: 0,
    complaintRepair: 0,
    complaintLoss: 0,
    reviewCount: 0,
    reviewStarSum: 0,
    reviewStarCounts: [0, 0, 0, 0, 0],
    complaintsCount: 0,
    resolvedComplaintsCount: 0,
    tradeBuyers: 0,
    tradeSold: 0,
    tradeSatisfactionSum: 0,
    settledPayoutsCount: 0,
    settledPayoutsAmountCents: 0,
    archivedSnapshotsCount: 0,
    hasLegacyArchivedSale: false,
    chunkIds: [],
    dailyRollups: [],
    dailyNetWorth: [],
    oldestSatisfactions: [],
  };
}

export function totalSalesRecords(state) {
  return (state.archiveSummary?.salesRecords ?? 0) + (state.sales?.length ?? 0);
}

function cloneSummary(summary) {
  const base = summary ? { ...summary } : createEmptyArchiveSummary();
  base.reviewStarCounts = [...(base.reviewStarCounts ?? [0, 0, 0, 0, 0])];
  base.chunkIds = [...(base.chunkIds ?? [])];
  base.dailyRollups = (base.dailyRollups ?? []).map(row => row.slice());
  base.dailyNetWorth = (base.dailyNetWorth ?? []).map(row => row.slice());
  return base;
}

function getDailyBucket(rollupMap, day) {
  let row = rollupMap.get(day);
  if (!row) {
    row = [day, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    rollupMap.set(day, row);
  }
  return row;
}

function saleMaxDay(sale) {
  return Math.max(
    sale.day,
    sale.returnedDay ?? 0,
    sale.complaintResult?.day ?? sale.complaintDay ?? 0
  );
}

function isSaleActiveLocked(sale, index, cutoffDay) {
  if (index < ECONOMY_MIN_SALES) return true;
  if (sale.complaint || sale.openComplaint) return true;
  if (sale.complaintResult && sale.complaintResult.seen === false) return true;
  if (saleMaxDay(sale) > cutoffDay) return true;
  return false;
}

export function compactState(state, { minWindowDays = ACTIVE_WINDOW_DAYS } = {}) {
  const cutoffDay = state.day - minWindowDays;
  if (cutoffDay < 1) return { activeState: state, chunks: [], changed: false };

  const activeSales = [];
  const archivedSales = [];
  const activeSaleIds = new Set();
  const activeSaleKeys = new Map();

  for (let i = 0; i < state.sales.length; i++) {
    const sale = state.sales[i];
    if (isSaleActiveLocked(sale, i, cutoffDay)) {
      activeSales.push(sale);
      if (sale.id) activeSaleIds.add(sale.id);
      const key = saleKey(sale.day, sale.name, sale.price);
      activeSaleKeys.set(key, (activeSaleKeys.get(key) ?? 0) + 1);
    } else {
      archivedSales.push(sale);
    }
  }

  const activeLedger = [];
  const archivedLedger = [];
  for (const entry of state.ledger) {
    const details = entryDetails(entry);
    const maxDay = Math.max(entry.day, entry.recognizedDay ?? entry.day);
    if (entry.allocation === 'pending' || maxDay > cutoffDay) {
      activeLedger.push(entry);
      continue;
    }
    if (details.category === 'sale') {
      const key = saleKey(entry.day, details.model, entry.amount);
      const hold = activeSaleKeys.get(key) ?? 0;
      if (hold > 0) {
        activeSaleKeys.set(key, hold - 1);
        activeLedger.push(entry);
        continue;
      }
    }
    archivedLedger.push(entry);
  }

  const activeTradeHistory = [];
  const archivedTradeHistory = [];
  for (const row of state.trade?.history ?? []) {
    if (row.day > cutoffDay || (row.saleId && activeSaleIds.has(row.saleId))) {
      activeTradeHistory.push(row);
    } else {
      archivedTradeHistory.push(row);
    }
  }

  const activeReviews = [];
  const archivedReviews = [];
  for (const review of state.trade?.reviews ?? []) {
    if (review.day > cutoffDay || (review.saleId && activeSaleIds.has(review.saleId))) {
      activeReviews.push(review);
    } else {
      archivedReviews.push(review);
    }
  }

  const activePendingPayouts = [];
  const archivedSettledPayouts = [];
  // Keep the same settled-first identity as settlePendingPayouts. Otherwise moving
  // the paid copy to cold storage could make a stale pending copy payable again.
  const payouts = new Map();
  for (const payout of state.pendingPayouts ?? []) {
    const key = payout.saleId ?? payout.id;
    if (!payouts.has(key) || payout.settled) payouts.set(key,payout);
  }
  for (const payout of payouts.values()) {
    if (payout.settled === true && (payout.dueDay ?? 0) <= cutoffDay) {
      archivedSettledPayouts.push(payout);
    } else {
      activePendingPayouts.push(payout);
    }
  }

  const activeSnapshots = [];
  const archivedSnapshots = [];
  for (const snap of state.financeSnapshots ?? []) {
    if ((snap.day ?? 0) > 1 && (snap.day ?? 0) <= cutoffDay) {
      archivedSnapshots.push(snap);
    } else {
      activeSnapshots.push(snap);
    }
  }

  const serviceJobs=[];
  const branches=state.branches?.map(b=>{
    if(!b.service)return b;
    const service={...b.service};
    serviceJobs.push(...archiveCustomerJobs(service,state.day));
    return {...b,service};
  });
  if (
    !serviceJobs.length &&
    !archivedSales.length &&
    !archivedLedger.length &&
    !archivedTradeHistory.length &&
    !archivedReviews.length &&
    !archivedSettledPayouts.length &&
    !archivedSnapshots.length
  ) {
    return { activeState: state, chunks: [], changed: false };
  }

  const summary = cloneSummary(state.archiveSummary);
  summary.cutoffDay = Math.max(summary.cutoffDay, cutoffDay);
  const rollupMap = new Map(summary.dailyRollups.map(row => [row[0], row]));

  accumulateFinance(summary,rollupMap,archivedLedger,archivedSales);

  const prevOldest = summary.oldestSatisfactions ?? [];
  if (prevOldest.length < 10 && archivedTradeHistory.length) {
    const newlyArchivedSat = archivedTradeHistory
      .filter(row => row.satisfaction !== null && row.satisfaction !== undefined)
      .map(row => row.satisfaction);
    summary.oldestSatisfactions = [...newlyArchivedSat, ...prevOldest].slice(-10);
  }

  for (const row of archivedTradeHistory) {
    if (row.kind === 'sale' && row.outcome !== 'expired') {
      summary.tradeBuyers += 1;
      if (row.outcome === 'sold') {
        summary.tradeSold += 1;
        summary.tradeSatisfactionSum += row.satisfaction ?? 0;
      }
    }
  }

  for (const review of archivedReviews) {
    summary.reviewCount += 1;
    summary.reviewStarSum += review.stars ?? 0;
    const idx = (review.stars ?? 1) - 1;
    if (idx >= 0 && idx < 5) summary.reviewStarCounts[idx] += 1;
  }

  summary.dailyRollups = [...rollupMap.values()].sort((a, b) => a[0] - b[0]);

  const chunkIndex = (summary.chunkIds.length) + 1;
  const chunkId = `chunk:${chunkIndex}`;
  const days = [
    ...serviceJobs.map(j=>j.closedDay??j.deliveredDay),
    ...archivedSales.map(s => s.day),
    ...archivedLedger.map(e => e.day),
    ...archivedTradeHistory.map(h => h.day),
    ...archivedReviews.map(r => r.day),
    ...archivedSnapshots.map(s => s.day),
    ...archivedSettledPayouts.map(p => p.dueDay),
  ];
  const minDay = days.length ? Math.min(...days) : cutoffDay;
  const maxDay = days.length ? Math.max(...days) : cutoffDay;

  for (const payout of archivedSettledPayouts) {
    summary.settledPayoutsCount = (summary.settledPayoutsCount ?? 0) + 1;
    summary.settledPayoutsAmountCents = (summary.settledPayoutsAmountCents ?? 0) + cents(payout.amount);
  }
  summary.archivedSnapshotsCount = (summary.archivedSnapshotsCount ?? 0) + archivedSnapshots.length;
  if (archivedSnapshots.length) {
    const nwMap = new Map((summary.dailyNetWorth ?? []).map(row => [row[0], row[1]]));
    for (const snap of archivedSnapshots) {
      if (Number.isSafeInteger(snap?.day) && Number.isFinite(snap?.netWorth)) {
        nwMap.set(snap.day, cents(snap.netWorth));
      }
    }
    summary.dailyNetWorth = [...nwMap.entries()].sort((a, b) => a[0] - b[0]);
  }

  const chunk = {
    id: chunkId,
    minDay,
    maxDay,
    ...(serviceJobs.length?{serviceJobs}:{}),
    sales: archivedSales,
    ledger: archivedLedger,
    tradeHistory: archivedTradeHistory,
    reviews: archivedReviews,
    ...(archivedSettledPayouts.length ? { settledPayouts: archivedSettledPayouts } : {}),
    ...(archivedSnapshots.length ? { financeSnapshots: archivedSnapshots } : {}),
  };
  if(summary.serviceProofs||!summary.chunkIds.length)
    summary.serviceProofs=[...(summary.serviceProofs??[]),chunkProof(chunk)];
  summary.chunkIds.push(chunkId);

  const activeState = {
    ...state,
    ...(serviceJobs.length?{branches}:{}),
    sales: activeSales,
    ledger: activeLedger,
    ...(state.financeSnapshots !== undefined ? { financeSnapshots: activeSnapshots } : {}),
    ...(state.pendingPayouts !== undefined ? { pendingPayouts: activePendingPayouts } : {}),
    trade: {
      ...state.trade,
      history: activeTradeHistory,
      reviews: activeReviews,
    },
    archiveSummary: summary,
  };

  return { activeState, chunks: [chunk], changed: true };
}

// Keep the original ledger and archive chunks immutable. Older rollups counted
// financed receipts as extra revenue and split sales as missing cash receipts.
export function archiveFinanceReader(summary,lastDay) {
  if (!summary) return null;
  const legacy=summary.archivedSnapshotsCount==null;
  const totals=createEmptyArchiveSummary(), days=new Map();
  const verify=ok=>{if(!ok)throw Error('Arşiv finans özeti tutarsız. Kayıt korunuyor.');};
  return {
    read(chunk) {
      verify(Array.isArray(chunk.ledger)&&Array.isArray(chunk.sales));
      accumulateFinance(totals,days,chunk.ledger,chunk.sales);
    },
    finish() {
      // The caller verifies chunk identity and completeness. Never fold in active entries.
      const rows=summary.dailyRollups;
      verify(Array.isArray(rows)&&totals.salesRecords===summary.salesRecords);
      for(const row of days.values())
        verify(row.every(Number.isSafeInteger)&&row[0]>=1&&row[0]<=lastDay);
      const keys=['cashIn','cashOut','revenue','operatingCost','salesRevenue','salesCost',
        'salesCount','rentalRevenue','rentalDays','afterSaleCost','interest','principalPaid',
        'honestProfit','riskyProfit','refund','compensation','complaintRepair','complaintLoss',
        '_returnedDiffCents'];
      for(const key of keys)verify(Number.isSafeInteger(totals[key]??0));
      if(legacy&&summary.chunkIds.length){
        for(const key of keys)summary[key]=totals[key]??0;
        summary.hasLegacyArchivedSale=totals.hasLegacyArchivedSale;
        summary.dailyRollups=[...days.values()].sort((a,b)=>a[0]-b[0]);
        summary.archivedSnapshotsCount=0;
        return;
      }
      verify(rows.length===days.size);
      let previous=0;
      for(const row of rows){
        verify(Array.isArray(row)&&row[0]>previous);
        const expected=days.get(row[0]);
        verify(expected&&row.length===expected.length&&expected.every((n,i)=>row[i]===n));
        previous=row[0];
      }
      for(const key of keys)verify((summary[key]??0)===(totals[key]??0));
      verify((summary.hasLegacyArchivedSale??false)===totals.hasLegacyArchivedSale);
    }
  };
}

function accumulateFinance(summary,rollupMap,archivedLedger,archivedSales) {
  // Match archived sales against archived sale ledger entries for legacy v1 parity.
  const matchedSaleEntries = new Map();
  for (const entry of archivedLedger) {
    const details = entryDetails(entry);
    const amountCents = cents(entry.amount);
    const sign = cashSign(entry);
    const dayRow = getDailyBucket(rollupMap, entry.day);

    if (sign >= 0) {
      dayRow[1] += amountCents;
      summary.cashIn += amountCents;
    } else {
      dayRow[2] += amountCents;
      summary.cashOut += amountCents;
    }

    if (details.category === 'sale') {
      const key = saleKey(entry.day, details.model, entry.amount);
      matchedSaleEntries.set(key, (matchedSaleEntries.get(key) ?? 0) + 1);
    }
    if (details.category === 'rental') {
      dayRow[9] += 1;
      dayRow[8] += amountCents;
      summary.rentalDays += 1;
      summary.rentalRevenue += amountCents;
    }
    if (entry.kind === 'income' && !['sale', 'bank_transfer', 'deposit_liability', 'insurance_payout', 'takeover_cash', 'cleanup_credit'].includes(details.category)) {
      dayRow[3] += amountCents;
      summary.revenue += amountCents;
    }
    if (entry.kind === 'expense' && !['investment', 'company_investment', 'deposit_refund'].includes(details.category) && !stockExpenses.has(details.category)) {
      dayRow[4] += amountCents;
      summary.operatingCost += amountCents;
    }
    if (details.category === 'inspection' && entry.allocation === 'operating') {
      const recDay = entry.recognizedDay ?? entry.day;
      getDailyBucket(rollupMap, recDay)[4] += amountCents;
      summary.operatingCost += amountCents;
    }
    if (['compensation', 'complaint_repair'].includes(details.category)) {
      dayRow[10] += amountCents;
      summary.afterSaleCost += amountCents;
    }
    if (details.category === 'interest') {
      dayRow[11] += amountCents;
      summary.interest += amountCents;
    }
    if (details.category === 'principal') {
      dayRow[12] += amountCents;
      summary.principalPaid += amountCents;
    }

    if (details.category === 'refund') summary.refund += amountCents;
    if (details.category === 'compensation') summary.compensation += amountCents;
    if (details.category === 'complaint_repair') summary.complaintRepair += amountCents;
  }

  for (const sale of archivedSales) {
    summary.salesRecords += 1;
    const key = saleKey(sale.day, sale.name, sale.price);
    const matchedCount = matchedSaleEntries.get(key) ?? 0;
    const priceCents = cents(sale.price);
    const spentCents = cents(sale.spent);
    if (!sale.settlementSplit && matchedCount > 0) {
      matchedSaleEntries.set(key, matchedCount - 1);
    } else if (!sale.settlementSplit) {
      // Legacy v1 sale without ledger entry
      const d = getDailyBucket(rollupMap, sale.day);
      d[1] += priceCents;
      summary.cashIn += priceCents;
      summary.hasLegacyArchivedSale = true;
    }

    const dayRow = getDailyBucket(rollupMap, sale.day);
    dayRow[7] += 1;
    dayRow[5] += priceCents;
    dayRow[6] += spentCents;
    dayRow[3] += priceCents;
    dayRow[4] += spentCents;

    summary.salesCount += 1;
    summary.salesRevenue += priceCents;
    summary.salesCost += spentCents;
    summary.revenue += priceCents;
    summary.operatingCost += spentCents;

    if (sale.returnedDay !== undefined) {
      const retRow = getDailyBucket(rollupMap, sale.returnedDay);
      retRow[7] -= 1;
      retRow[5] -= priceCents;
      retRow[6] -= spentCents;
      retRow[3] -= priceCents;
      retRow[4] -= spentCents;

      summary.salesCount -= 1;
      summary.salesRevenue -= priceCents;
      summary.salesCost -= spentCents;
      summary.revenue -= priceCents;
      summary.operatingCost -= spentCents;
    }

    if (sale.complaintResult || sale.complaintDay !== undefined || sale.openComplaint) {
      summary.complaintsCount += 1;
      if ((sale.complaintResult?.outcome && sale.complaintResult.outcome !== 'dismiss') ||
          (sale.complaintDay !== undefined && !sale.openComplaint && !sale.complaintResult)) {
        summary.resolvedComplaintsCount += 1;
      }
    }
    const netCents = (sale.returnedDay === undefined ? priceCents - spentCents : 0) - cents(sale.afterSaleCost ?? sale.compensation ?? 0);
    if (isRisky(sale.strategy ?? sale.disclosureMode)) summary.riskyProfit += netCents;
    else summary.honestProfit += netCents;
  }

  summary._returnedDiffCents = (summary._returnedDiffCents ?? 0) +
    archivedSales.filter(s => s.returnedDay !== undefined).reduce((sum, s) => sum + cents(s.price) - cents(s.spent), 0);
  summary.complaintLoss = summary.compensation + summary.complaintRepair + summary._returnedDiffCents;
}
