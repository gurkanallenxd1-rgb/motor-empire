import { catalog, modelOf } from './bikes.mjs?v=0.16.1';
import { chance, stableNumber } from './characters.mjs?v=0.18.4';
import { availableStaff } from './business.mjs?v=0.18.4';
import { roadValue } from './damage.mjs?v=0.16.1';
import { examine } from './risk.mjs?v=0.20';

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
export const round2 = n => Math.round(n * 100) / 100;
export const roundPrice = n => Math.round(n / 100) * 100;

export const MIN_MONTHLY_RATE = 0.015; // %1.5 aylık alt sınır
export const MAX_MONTHLY_RATE = 0.085; // %8.5 aylık üst sınır

export const BANKS = Object.freeze([
  {
    id: 'anadolu',
    name: 'Anadolu Taşıt Bankası',
    spread: -0.008,
    minDownRatio: 0.25,
    baseApproval: 0.62,
    settlementDays: 1,
    terms: [12, 24, 36],
  },
  {
    id: 'marmara',
    name: 'Marmara Finans',
    spread: 0.004,
    minDownRatio: 0.20,
    baseApproval: 0.74,
    settlementDays: 1,
    terms: [12, 24, 36],
  },
  {
    id: 'hizli',
    name: 'Hızlı Motor Kredi',
    spread: 0.016,
    minDownRatio: 0.15,
    baseApproval: 0.85,
    settlementDays: 0,
    terms: [12, 18, 24, 36],
  },
]);

export function bankById(bankId) {
  return BANKS.find(bank => bank.id === bankId) ?? null;
}

/**
 * Enflasyon birimi economy.mjs'te aylık ölçekte (%3.0 - %11.3) tanımlıdır.
 * Banka aylık faiz oranı güvenli [1.5%, 8.5%] bandında sınırlandırılır.
 */
export function bankMonthlyRate(bank, economy) {
  const inflation = Number.isFinite(economy?.macro?.inflation) ? economy.macro.inflation : 0.045;
  const raw = inflation * 0.62 + (bank?.spread ?? 0);
  return round2(clamp(raw, MIN_MONTHLY_RATE, MAX_MONTHLY_RATE) * 10000) / 10000;
}

export function calculateCreditPlan(financedBase, downPayment, termMonths, monthlyRate) {
  const base = round2(financedBase);
  const down = round2(downPayment);
  const principal = round2(base - down);
  if (!(principal > 0) || !Number.isInteger(termMonths) || termMonths <= 0) {
    throw new Error('Geçerli kredi anaparası ve vade seçin.');
  }
  const r = clamp(monthlyRate, MIN_MONTHLY_RATE, MAX_MONTHLY_RATE);
  const factor = Math.pow(1 + r, termMonths);
  const monthlyPayment = round2((principal * r * factor) / (factor - 1));
  const totalRepayment = round2(monthlyPayment * termMonths);
  const totalInterest = round2(totalRepayment - principal);
  return {
    financedBase: base,
    downPayment: down,
    principal,
    termMonths,
    monthlyRate: r,
    monthlyPayment,
    totalRepayment,
    totalInterest,
  };
}

export function evaluateCreditApplication({ meeting, bike, bankId, downPayment, termMonths, economy, day }) {
  const bank = bankById(bankId);
  if (!bank) throw new Error('Geçersiz banka seçimi.');
  if (!bank.terms.includes(termMonths)) throw new Error('Seçilen vade bu banka için uygun değil.');
  const financedBase = round2(meeting.price);
  const minDown = roundPrice(financedBase * bank.minDownRatio);
  if (!Number.isFinite(downPayment) || downPayment < minDown || downPayment >= financedBase) {
    throw new Error(`Peşinat en az ${minDown.toLocaleString('tr-TR')} TL olmalı ve satış tutarından düşük kalmalıdır.`);
  }
  const monthlyRate = bankMonthlyRate(bank, economy);
  const plan = calculateCreditPlan(financedBase, downPayment, termMonths, monthlyRate);

  // Kredi kararı müşteri + motosiklet + banka bazında deterministik olarak mühürlenir; tekrar başvuru ile manipüle edilemez.
  const sealKey = `${meeting.profile?.id ?? meeting.id}:${bike.id}:${bank.id}`;
  const existing = meeting.creditDecisions?.[bank.id];
  let approved;
  if (existing && typeof existing.approved === 'boolean') {
    approved = existing.approved;
  } else {
    const downBonus = clamp((downPayment / financedBase - bank.minDownRatio) * 0.35, 0, 0.12);
    const trustBonus = clamp(((meeting.profile?.trust ?? 50) - 50) * 0.002, -0.08, 0.08);
    const prob = clamp(bank.baseApproval + downBonus + trustBonus, 0.20, 0.96);
    approved = chance(sealKey, 'credit-approval') < prob;
  }

  return {
    bankId: bank.id,
    bankName: bank.name,
    settlementDays: bank.settlementDays,
    appliedDay: day,
    approved,
    sealKey,
    ...plan,
  };
}

const TRADE_IN_ARCHETYPES = new Set([
  'commuter', 'tourer', 'performance', 'collector', 'trader', 'premium', 'courier',
]);

export function createTradeInForMeeting(meeting, targetBike, day) {
  if (!meeting || meeting.kind !== 'sale' || meeting.tradeIn) return null;
  const archetypeId = meeting.profile?.archetypeId ?? '';
  if (!TRADE_IN_ARCHETYPES.has(archetypeId)) return null;
  if (chance(meeting.id, 'trade-in-eligible') >= 0.42) return null;

  const pool = catalog.filter(m => !m.eventOnly && m.id !== modelOf(targetBike)?.id);
  const seed = stableNumber(`${meeting.id}:tradein:${day}`);
  const model = pool[seed % pool.length];
  const span = Math.max(1, model.lastYear - model.firstYear + 1);
  const year = model.firstYear + (seed % span);
  const km = 6000 + ((seed >>> 5) % 45) * 1000;
  const condition = 68 + ((seed >>> 11) % 28);
  const faults = condition < 80 ? ['fren'] : [];
  const yearRatio = (year - model.firstYear + 1) / span;
  const cleanBase = Math.round((model.value ?? model.price ?? 50000) * (0.84 + 0.16 * yearRatio));
  const tradeBike = {
    id: `tradein:${meeting.id}`,
    name: model.name,
    year,
    km,
    condition,
    cleanBase,
    value: cleanBase,
    price: 0,
    faults,
    damageHistory: [],
    province: targetBike.province ?? 34,
  };
  const marketValue = roadValue(tradeBike);
  tradeBike.price = marketValue;
  const customerAsk = roundPrice(marketValue * (0.96 + (seed % 14) / 100));
  const customerFloor = roundPrice(marketValue * (0.76 + (seed % 11) / 100));

  return {
    bike: tradeBike,
    marketValue,
    customerAsk,
    customerFloor,
    offeredValue: customerAsk,
    agreedValue: null,
    round: 0,
    maxRounds: 3,
    status: 'open',
    appraisal: null,
    log: [{ round: 0, actor: 'customer', price: customerAsk, text: `Takas motorum (${model.name} ${year}) için ${customerAsk.toLocaleString('tr-TR')} TL bekliyorum.` }],
  };
}

export function appraiseTradeIn(tradeIn, branch, day) {
  if (!tradeIn?.bike) throw new Error('Takas motosikleti bulunamadı.');
  if (tradeIn.appraisal) return tradeIn.appraisal;

  const staff = availableStaff(branch);
  const priority = ['inspector', 'master', 'technician', 'manager', 'sales', 'apprentice'];
  let best = null;
  for (const role of priority) {
    const match = staff.filter(w => w.role === role).sort((a, b) => (b.experience + b.skill) - (a.experience + a.skill))[0];
    if (match) {
      best = match;
      break;
    }
  }
  const staffExperience = best ? clamp(Math.round(best.experience * 7 + best.skill * 0.45), 25, 98) : 20;
  const maxError = clamp(0.16 - staffExperience * 0.0014, 0.02, 0.14);
  const sign = (stableNumber(`${tradeIn.bike.id}:err`) % 2 === 0) ? 1 : -1;
  const mag = ((stableNumber(`${tradeIn.bike.id}:mag`) % 100) / 100) * maxError;
  const appraisedValue = roundPrice(tradeIn.marketValue * (1 + sign * mag));
  const detectedFaults = staffExperience >= 55 ? (tradeIn.bike.faults ?? []).slice() : [];
  const report = examine(tradeIn.bike, staffExperience >= 55 ? 'full' : 'basic');

  tradeIn.appraisal = {
    appraisedValue,
    staffName: best ? best.name : 'Galeri ön incelemesi',
    staffExperience,
    errorMarginPct: Math.round(maxError * 1000) / 10,
    detectedFaults,
    report,
    day,
  };
  return tradeIn.appraisal;
}

export function negotiateTradeInOffer(tradeIn, offer) {
  if (!tradeIn || tradeIn.status !== 'open') throw new Error('Takas pazarlığı açık değil.');
  if (tradeIn.round >= tradeIn.maxRounds) throw new Error('Takas pazarlık hakkı doldu.');
  if (!Number.isFinite(offer) || offer <= 0) throw new Error('Geçerli bir takas teklifi girin.');

  const roundedOffer = round2(offer);
  tradeIn.round += 1;
  tradeIn.log.push({ round: tradeIn.round, actor: 'player', price: roundedOffer, text: `Takas teklifi: ${Math.round(roundedOffer).toLocaleString('tr-TR')} TL` });

  if (roundedOffer >= tradeIn.customerAsk) {
    tradeIn.offeredValue = roundedOffer;
    tradeIn.agreedValue = roundedOffer;
    tradeIn.status = 'agreed';
    const text = 'Takas teklifinizi kabul ediyorum.';
    tradeIn.log.push({ round: tradeIn.round, actor: 'customer', price: roundedOffer, text });
    return tradeIn;
  }

  const roll = stableNumber(`${tradeIn.bike.id}:neg:${tradeIn.round}`) % 100;
  if (roundedOffer < tradeIn.customerFloor * 0.72 && (tradeIn.round >= tradeIn.maxRounds || roll < 45)) {
    tradeIn.status = 'rejected';
    const text = 'Takas fiyatında anlaşamadık, motorumu takasa vermeyeceğim.';
    tradeIn.log.push({ round: tradeIn.round, actor: 'customer', price: tradeIn.offeredValue, text });
    return tradeIn;
  }

  if (roundedOffer >= tradeIn.customerFloor && (roll >= 35 || tradeIn.round === tradeIn.maxRounds)) {
    tradeIn.offeredValue = roundedOffer;
    tradeIn.agreedValue = roundedOffer;
    tradeIn.status = 'agreed';
    const text = 'Bu takas tutarı benim için uygun, kabul ediyorum.';
    tradeIn.log.push({ round: tradeIn.round, actor: 'customer', price: roundedOffer, text });
    return tradeIn;
  }

  if (tradeIn.round >= tradeIn.maxRounds) {
    tradeIn.status = 'rejected';
    const text = 'Takas konusunda orta yolu bulamadık.';
    tradeIn.log.push({ round: tradeIn.round, actor: 'customer', price: tradeIn.offeredValue, text });
    return tradeIn;
  }

  const nextAsk = Math.max(
    tradeIn.customerFloor,
    Math.min(tradeIn.offeredValue, roundPrice((tradeIn.offeredValue + Math.max(tradeIn.customerFloor, roundedOffer)) / 2)),
  );
  tradeIn.offeredValue = nextAsk;
  const text = `Takas için en az ${nextAsk.toLocaleString('tr-TR')} TL isterim.`;
  tradeIn.log.push({ round: tradeIn.round, actor: 'customer', price: nextAsk, text });
  return tradeIn;
}

export function tradeInNetCash(salePrice, tradeInCredit) {
  return round2(salePrice - (tradeInCredit ?? 0));
}

export const RESERVATION_CANCEL_REASONS = Object.freeze(['customer', 'gallery', 'bank']);
