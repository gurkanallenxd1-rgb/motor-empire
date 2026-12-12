import { entryDetails } from './finance.mjs?v=0.20';
import { isRisky } from './characters.mjs?v=0.18.4';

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
    hasLegacyArchivedSale: false,
    chunkIds: [],
    dailyRollups: [],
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

  if (
    !archivedSales.length &&
    !archivedLedger.length &&
    !archivedTradeHistory.length &&
    !archivedReviews.length
  ) {
    return { activeState: state, chunks: [], changed: false };
  }

  const summary = cloneSummary(state.archiveSummary);
  summary.cutoffDay = Math.max(summary.cutoffDay, cutoffDay);
  const rollupMap = new Map(summary.dailyRollups.map(row => [row[0], row]));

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
    if (entry.kind === 'income' && !['sale', 'insurance_payout', 'takeover_cash', 'cleanup_credit'].includes(details.category)) {
      dayRow[3] += amountCents;
      summary.revenue += amountCents;
    }
    if (entry.kind === 'expense' && !['investment', 'company_investment'].includes(details.category) && !stockExpenses.has(details.category)) {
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
    if (matchedCount > 0) {
      matchedSaleEntries.set(key, matchedCount - 1);
    } else {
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
    ...archivedSales.map(s => s.day),
    ...archivedLedger.map(e => e.day),
    ...archivedTradeHistory.map(h => h.day),
    ...archivedReviews.map(r => r.day),
  ];
  const minDay = days.length ? Math.min(...days) : cutoffDay;
  const maxDay = days.length ? Math.max(...days) : cutoffDay;

  const chunk = {
    id: chunkId,
    minDay,
    maxDay,
    sales: archivedSales,
    ledger: archivedLedger,
    tradeHistory: archivedTradeHistory,
    reviews: archivedReviews,
  };
  summary.chunkIds.push(chunkId);

  const activeState = {
    ...state,
    sales: activeSales,
    ledger: activeLedger,
    trade: {
      ...state.trade,
      history: activeTradeHistory,
      reviews: activeReviews,
    },
    archiveSummary: summary,
  };

  return { activeState, chunks: [chunk], changed: true };
}
