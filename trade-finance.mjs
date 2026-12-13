import { catalog, modelOf } from './bikes.mjs?v=0.26-521';
import { chance, stableNumber } from './characters.mjs?v=0.26-521';
import { availableStaff } from './business.mjs?v=0.26-521';
import { roadValue } from './damage.mjs?v=0.26-521';
import { examine } from './risk.mjs?v=0.26-521';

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
    maxLoan: 900_000,
    maxInstallmentRatio: 0.40,
    baseApproval: 0.60,
    settlementDays: 1,
    terms: [12, 24, 36],
    riskPolicy: 'Muhafazakâr',
  },
  {
    id: 'marmara',
    name: 'Marmara Finans',
    spread: 0.004,
    minDownRatio: 0.20,
    maxLoan: 1_400_000,
    maxInstallmentRatio: 0.48,
    baseApproval: 0.74,
    settlementDays: 1,
    terms: [12, 24, 36],
    riskPolicy: 'Dengeli',
  },
  {
    id: 'hizli',
    name: 'Hızlı Motor Kredi',
    spread: 0.016,
    minDownRatio: 0.15,
    maxLoan: 1_800_000,
    maxInstallmentRatio: 0.56,
    baseApproval: 0.84,
    settlementDays: 0,
    terms: [12, 18, 24, 36],
    riskPolicy: 'Esnek',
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

  const monthlyIncome = meeting.profile?.monthlyIncome
    ?? Math.max(30_000, Math.round((meeting.profile?.cashBudget ?? meeting.profile?.budget ?? 150_000) * 0.25));
  const installmentRatio = round2(plan.monthlyPayment / Math.max(1, monthlyIncome));

  // Kredi kararı müşteri + motosiklet + banka + vade + peşinat bandı bazında deterministik olarak mühürlenir.
  // Risk çekilişi (riskSeed) müşteri+motosiklet+banka bazında sabittir; küçük şart değişiklikleriyle yeniden zar atılamaz.
  const downRatio = round2(downPayment / Math.max(1, financedBase));
  const downBucket = Math.floor((downPayment / Math.max(1, financedBase)) * 20);
  const sealKey = `${meeting.profile?.id ?? meeting.id}:${bike.id}:${bank.id}:${termMonths}:d${downBucket}`;
  const riskSeed = `${meeting.profile?.id ?? meeting.id}:${bike.id}:${bank.id}`;
  const existing = meeting.creditDecisions?.[bank.id];
  const canReevaluateRejection = () => {
    if (!existing || existing.approved !== false) return false;
    if (existing.rejectionCode === 'eligibility') return false;
    if (existing.rejectionCode === 'limit' || existing.rejectionCode === 'capacity') return true;
    const prevDown = existing.downPayment ?? 0;
    const prevDownRatio = existing.downRatio ?? 0;
    const prevInstRatio = existing.installmentRatio ?? 1;
    if (downPayment < prevDown || installmentRatio > prevInstRatio) return false;
    return downRatio >= prevDownRatio + 0.10 || installmentRatio <= prevInstRatio - 0.05;
  };
  let approved;
  let rejectionCode = null;
  let rejectionReason = null;
  if (meeting.profile?.creditEligible === false) {
    approved = false;
    rejectionCode = 'eligibility';
    rejectionReason = 'Müşteri profili banka kredisi için uygun değil.';
  } else if (plan.principal > bank.maxLoan) {
    approved = false;
    rejectionCode = 'limit';
    rejectionReason = 'Talep edilen kredi tutarı banka limitini aşıyor.';
  } else if (installmentRatio > bank.maxInstallmentRatio) {
    approved = false;
    rejectionCode = 'capacity';
    rejectionReason = 'Aylık taksit tutarı müşterinin gelir kapasitesini aşıyor.';
  } else if (existing && typeof existing.approved === 'boolean' && (existing.sealKey === sealKey || (!existing.sealKey && existing.approved === true) || (existing.approved === false && !canReevaluateRejection()))) {
    approved = existing.approved;
    rejectionCode = existing.rejectionCode ?? (approved ? null : 'risk');
    rejectionReason = existing.rejectionReason ?? (approved ? null : 'Banka risk değerlendirmesi olumsuz sonuçlandı.');
  } else {
    const downBonus = clamp((downPayment / financedBase - bank.minDownRatio) * 0.35, 0, 0.12);
    const trustBonus = clamp(((meeting.profile?.trust ?? 50) - 50) * 0.002, -0.08, 0.08);
    const incomeHeadroom = clamp((bank.maxInstallmentRatio - installmentRatio) * 0.25, -0.10, 0.10);
    const prob = clamp(bank.baseApproval + downBonus + trustBonus + incomeHeadroom, 0.20, 0.96);
    approved = chance(riskSeed, 'credit-approval') < prob;
    if (!approved) {
      rejectionCode = 'risk';
      rejectionReason = 'Banka risk değerlendirmesi olumsuz sonuçlandı.';
    }
  }

  return {
    bankId: bank.id,
    bankName: bank.name,
    riskPolicy: bank.riskPolicy,
    settlementDays: bank.settlementDays,
    settlementDay: day + bank.settlementDays,
    appliedDay: day,
    monthlyIncome,
    downRatio,
    installmentRatio,
    approved,
    ...(rejectionCode ? { rejectionCode } : {}),
    ...(rejectionReason ? { rejectionReason } : {}),
    sealKey,
    ...plan,
  };
}

const TRADE_IN_ARCHETYPES = new Set([
  'commuter', 'tourer', 'performance', 'collector', 'trader', 'premium', 'courier',
]);

const TRADEIN_COLORS = Object.freeze([
  { color: '#1f2937', colorName: 'Siyah' },
  { color: '#f3f4f6', colorName: 'Beyaz' },
  { color: '#b91c1c', colorName: 'Kırmızı' },
  { color: '#1d4ed8', colorName: 'Mavi' },
  { color: '#6b7280', colorName: 'Gri' },
  { color: '#ea580c', colorName: 'Turuncu' },
]);

export function createTradeInForMeeting(meeting, targetBike, day, memory = null) {
  if (!meeting || meeting.kind !== 'sale' || meeting.tradeIn) return null;
  const archetypeId = meeting.profile?.archetypeId ?? '';
  if (!TRADE_IN_ARCHETYPES.has(archetypeId)) return null;
  const prevPurchase = memory?.purchaseHistory?.[0];
  const prevModel = prevPurchase ? modelOf({ name: prevPurchase.model }) : (memory?.lastModel ? modelOf({ name: memory.lastModel }) : null);
  const usePrevBike = Boolean(prevModel && prevModel.id !== modelOf(targetBike)?.id && chance(meeting.id, 'trade-in-prev') < 0.72);
  if (!usePrevBike && chance(meeting.id, 'trade-in-eligible') >= 0.42) return null;

  const pool = catalog.filter(m => !m.eventOnly && m.id !== modelOf(targetBike)?.id);
  const seed = stableNumber(`${meeting.id}:tradein:${day}`);
  const model = usePrevBike ? prevModel : pool[seed % pool.length];
  const span = Math.max(1, model.lastYear - model.firstYear + 1);
  const year = usePrevBike && prevPurchase?.year ? prevPurchase.year : model.firstYear + (seed % span);
  const elapsedDays = usePrevBike && prevPurchase?.day ? Math.max(1, day - prevPurchase.day) : 0;
  const km = usePrevBike && Number.isFinite(prevPurchase?.km)
    ? prevPurchase.km + elapsedDays * 25
    : 6000 + ((seed >>> 5) % 45) * 1000;
  const condition = usePrevBike && Number.isFinite(prevPurchase?.condition)
    ? clamp(prevPurchase.condition - Math.min(8, Math.floor(elapsedDays / 30)), 62, 98)
    : 68 + ((seed >>> 11) % 28);
  const faults = usePrevBike && Array.isArray(prevPurchase?.faults)
    ? prevPurchase.faults.slice()
    : (condition < 80 ? ['fren'] : []);
  const damageHistory = usePrevBike && Array.isArray(prevPurchase?.damageHistory)
    ? prevPurchase.damageHistory.slice()
    : [];
  const colorEntry = TRADEIN_COLORS[seed % TRADEIN_COLORS.length];
  const yearRatio = (year - model.firstYear + 1) / span;
  const cleanBase = Math.round((model.value ?? model.price ?? 50000) * (0.84 + 0.16 * yearRatio));
  const tradeBike = {
    id: `tradein:${meeting.id}`,
    name: model.name,
    brand: model.brand,
    year,
    km,
    condition,
    color: usePrevBike && prevPurchase?.color ? prevPurchase.color : colorEntry.color,
    colorName: usePrevBike && prevPurchase?.colorName ? prevPurchase.colorName : colorEntry.colorName,
    cleanBase,
    value: cleanBase,
    price: 0,
    faults,
    damageHistory,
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
    requestedBy: 'buyer',
    fromPreviousPurchase: usePrevBike,
    targetAsk: targetBike.ask ?? marketValue,
    offeredValue: customerAsk,
    agreedValue: null,
    netCashDifference: tradeInNetCash(targetBike.ask ?? marketValue, customerAsk),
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
    tradeIn.netCashDifference = tradeInNetCash(tradeIn.targetAsk ?? 0, tradeIn.agreedValue);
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
    tradeIn.netCashDifference = tradeInNetCash(tradeIn.targetAsk ?? 0, tradeIn.agreedValue);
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
  tradeIn.netCashDifference = tradeInNetCash(tradeIn.targetAsk ?? 0, tradeIn.agreedValue ?? tradeIn.offeredValue);
  return tradeIn;
}

export function tradeInNetCash(salePrice, tradeInCredit) {
  return round2(salePrice - (tradeInCredit ?? 0));
}

export const RESERVATION_CANCEL_REASONS = Object.freeze(['customer', 'gallery', 'bank', 'expired']);
export const DEFAULT_RESERVATION_TERMS = Object.freeze({
  forfeitOnCustomerCancel: true,
  refundOnGalleryCancel: true,
  refundOnBankReject: true,
  refundOnExpiry: false,
  maxExtensions: 1,
});


// A negative balance is owed by the gallery, even when credit was selected.
export function settlementAmounts(price, trade, deposit, credit) {
  const remaining = round2(price - trade - deposit);
  const bankPayout = credit ? round2(Math.max(0, price - trade - Math.max(deposit, credit.downPayment))) : 0;
  return { immediateCash: round2(remaining - bankPayout), bankPayout };
}

// Kapora müşterinin toplam nakdinden çıkar. Peşinat kaporayı içerir.
export function paymentContext(meeting, reservation, useTradeIn=false) {
  const salePrice=reservation?.agreedPrice ?? meeting.price;
  const deposit=reservation?.deposit ?? 0;
  const ti=meeting.tradeIn;
  const trade=useTradeIn && ti && !ti.settled && ['open','agreed'].includes(ti.status)
    ? round2(ti.agreedValue ?? ti.offeredValue) : 0;
  const base=round2(salePrice-trade);
  const cash=meeting.profile.cashBudget ?? meeting.financingProfile?.cashBudget ?? meeting.profile.budget;
  // Older price-only offers have no financing profile.
  const budget=Number.isFinite(cash)?cash:salePrice;
  const shortfall=round2(Math.max(0,base-Math.max(deposit,budget)));
  const requested=Boolean(meeting.creditRequest) && meeting.profile.creditEligible!==false
    && meeting.financingProfile?.creditEligible!==false && base>deposit;
  const mode=!requested?'Nakit':shortfall?'Zorunlu kredi':
    meeting.creditRequest.preference==='flexible'?'Esnek':'Tercihen kredi';
  return {salePrice,deposit,trade,base,budget,shortfall,requested,mode};
}

// Legacy reservations only have a deadline. Use that day as their return day.
export function hasReturned(r,day){
  return r.returnedDay!=null ? r.returnedDay<=day : r.returnDay==null && day===r.expiresDay;
}

export function paymentBlock(m,r,day,context,credit) {
  const {base,deposit,budget,requested,shortfall}=context;
  if(r){
    if(r.meetingId!==m.id) return 'Başka müşteriye rezerve';
    if(day>r.expiresDay) return 'Rezervasyon sona erdi';
    if(r.extensionRequested) return 'Ek süre talebi bekliyor';
    if(!hasReturned(r,day)) return 'Müşteri bekleniyor · Gün '+(r.returnDay??r.expiresDay);
  }
  if(credit){
    const app=m.creditApplication;
    if(!requested || !app?.approved || app.financedBase!==base ||
       !(app.downPayment>=deposit && app.downPayment<=budget && app.downPayment<base) ||
       app.principal!==round2(base-app.downPayment)) return 'Geçerli kredi onayı gerekli';
  } else if(shortfall>0){
    if(m.creditApplication?.approved===false) return 'Kredi reddedildi · Nakit yetersiz';
    return requested ? (m.creditApplication?.approved?'Onaylı krediyi seçin':'Kredi onayı bekleniyor') : 'Nakit yetersiz';
  }
  return '';
}

export function reservationRefund(terms,reason){
  const policy={...DEFAULT_RESERVATION_TERMS,...terms};
  return {customer:!policy.forfeitOnCustomerCancel,gallery:policy.refundOnGalleryCancel,
    bank:policy.refundOnBankReject,expired:policy.refundOnExpiry}[reason];
}

// Same result after reload, including when several offline days are processed.
export function reservationEvent(r) {
  const roll=chance(r.meetingId+':'+r.createdDay,'reservation');
  if(!r.extensionCount && roll<0.1) return 'customer';
  if(!r.extensionCount && roll<0.25 && (r.terms?.maxExtensions??1)>0) return 'extension';
  return 'return';
}
