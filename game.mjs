import {balances,settleBrands} from './incentives.mjs?v=0.27-45';
import {restoreWarranties,manufacturerAction,manufacturerDay} from './manufacturer.mjs?v=0.27-45';
import {factorySale,returnDemos} from './factory-sales.mjs?v=0.27-4711';
import {startPdi} from './pdi.mjs?v=0.27-45';
import {risk} from './dealer-economy.mjs?v=0.27-45';
import {advances,factoryAction,receiveFactory,nextFactoryEvent} from './factory.mjs?v=0.27-471';
import {careerDealer,monitorDealer,applyDealer,baseStock,stockCapacity,usedSlots,dealerInvestment,validateDealer} from './dealer-core.mjs?v=0.27-45';
import {serviceAudit} from './service-audit.mjs?v=0.27-471';
import {allJobs,serviceDay, serviceAction, schedule, pending, moveService, validService as validCustomerService} from './service-runtime.mjs?v=0.27-45';

function prepareService(state){
  for(const b of state.branches){
    serviceDay(b,state.day);
    schedule(b,state.day,state.cash);
  }
}

import { cleanModifications } from './cleanup-v024.mjs?v=0.27-34';
import { applyPromotion, campaignStock, chargeCampaign, marketingPressure, promotionFor, validCampaign, validMarketing } from './marketing.mjs?v=0.27-34';
import { generateMarket } from './market-generation.mjs?v=0.27-34';
import { INTAKE_FEE,managedAsking,managedOffer,nextManagedVisit,shouldNegotiate,purchaseForecast } from './commerce.mjs?v=0.27-34';
export {generateMarket,purchaseForecast};
import { decodeSave,encodeSave,SaveWriteError } from './save-codec.mjs?v=0.27-34';
import { totalSalesRecords } from './save-archive.mjs?v=0.27-34';
import { migrateRivalIdentities } from './rival-identity.mjs?v=0.27-34';
import { advanceCompetition,competitiveChoice,createCompetition,inheritedStock,removeAcquired,regionalRivalValue,rivalOffer,rivalRoles } from './rivals.mjs?v=0.27-34';
import { ECONOMY_MODELS, createEconomy, markToMarket, marketNews, marketRandom, nextEconomy, observeMarket } from './economy.mjs?v=0.27-45';
import { appendBikeCost, notificationAction, notify, saleSnapshot } from './notifications.mjs?v=0.27-34';
import { AUTO_STEPS, bestStaff, rankMarket, resolveAutomationPartTier, staffQuality, stepEnabled } from './automation.mjs?v=0.27-34';
import { BRANCH_TIERS, STAFF_ROLES, TRAINING_COST, TRAINING_TIME, availableStaff, branchProvince, createOffice,
  validWorkerStats, firstWorkshopJob, hasManager, jobWork, makeEmployee, reconcileWorkshopAssignments, reconcileInspectionAssignments, availableInspectors, workerRate, repairTeamRate, upgradeOption, validAutomation, workers, workshopLevel, workshopRate, workshopUpgradeOption } from './business.mjs?v=0.27-45';
import { modelOf } from './bikes.mjs?v=0.27-34';
import { isYusufListing, yusufListing, YUSUF_MODEL, YUSUF_PRICE } from './easter-eggs.mjs?v=0.27-34';
import { updateCustomerOnComplaint, updateCustomerOnSale } from './customer-crm.mjs?v=0.27-34';
import { RESOLUTIONS, STRATEGIES, complaintCost, hasDocuments, isRisky, rememberSale, reviewComplaint,
  setReputation } from './characters.mjs?v=0.27-34';
import { inspectionBaseline, purchaseValuation } from './valuation.mjs?v=0.27-34';
import { METHODS, PACKAGES, accidentAt, activePolicy, buyerComplaint, examine, legacyDamageRecords,
  markNewDamageOnBike, markRepairedInArchive, policyEnd, policyQuote, recordInspectionArchive,
  serviceQuote, staffInspectionBase, verifiedFindings, visibleListing } from './risk.mjs?v=0.27-34';
import { DAY_MS, HOUR_MS, OFFLINE_LIMIT, deliveryTime, elapsedWall, gameTime, startClock } from './clock.mjs?v=0.27-45';
import { FINANCE_CATEGORIES, entryDetails } from './finance.mjs?v=0.27-45';
import { ISTANBUL, provinceName, provinceOf, shippingQuote } from './provinces.mjs?v=0.27-34';
import { normalizePaint } from './bikes.mjs?v=0.27-34';
import { syncBuyerRequests, advertisedArrival, answerBuyer, arrive, buyerQuestion, observeBuyer, createBuyer, createSeller, createTrade, finishTrade, isActive, negotiate } from './trade.mjs?v=0.27-34';
import { BANKS, settlementAmounts, DEFAULT_RESERVATION_TERMS, paymentContext, paymentBlock, reservationRefund, reservationEvent, appraiseTradeIn, evaluateCreditApplication, negotiateTradeInOffer, round2 } from './trade-finance.mjs?v=0.27-34';
export { BANKS } from './trade-finance.mjs?v=0.27-34';

import { allowedPartTiers, PART_TIERS, PARTS, SELLER_URGENCY, appendServiceHistory, completeRepair, historicalIssues,
  knownPart, repairForecast, repairQuote, roadValue } from './damage.mjs?v=0.27-34';
export { PARTS, repairPartCost, repairQuote, roadValue } from './damage.mjs?v=0.27-34';

export const INSPECTION_FEE = INTAKE_FEE;
export const LEGACY_STORAGE_KEY = 'motor-empire.v1';
export const BUSINESS_STORAGE_KEY = 'motor-empire.v2';
export const PREVIOUS_STORAGE_KEY = 'motor-empire.v3';
export const MARKET_STORAGE_KEY = 'motor-empire.v4';
export const DAMAGE_STORAGE_KEY = 'motor-empire.v5';
export const TURKEY_STORAGE_KEY = 'motor-empire.v6';
export const FINANCE_STORAGE_KEY = 'motor-empire.v7';
export const CLOCK_STORAGE_KEY = 'motor-empire.v8';
export const STORAGE_KEY = 'motor-empire.v9';
export const DAILY_OVERHEAD = 250;
export const DAILY_WAGE = 750;
export const BRANCH_COST = 250000;
export const LOAN_LIMIT = 250000;
export const RENTAL_DAYS = Object.freeze([1, 3, 7]);
export const GARAGE_LEVELS = Object.freeze([
  { capacity: 2, cost: 0 },
  { capacity: 4, cost: 50000 },
  { capacity: 6, cost: 125000 },
  { capacity: 10, cost: 250000 },
]);

function replenishMarket(state,day) {
  if (state.marketDay===day) return;
  state.marketDay = day;
  const previous = state.economy;
  const economy = nextEconomy(state,day);
  const listings = generateMarket(day,marketRandom(day),true,economy);
  if (!state.listings.some(isYusufListing)) {
    const special = yusufListing(day);
    if (special) {
      const slot = listings.findLastIndex(item=>item.province===special.province);
      listings[slot] = special;
    }
  }
  state.economy = observeMarket(economy,listings);
  const story = marketNews(previous,state.economy);
  if (story) {
    notify(state,'economy',gameTime(day),story);
    const box = state.economy;
    box.lastNews = day;
    box.newsMacro = box.macro;
    box.partsNews = box.macro.parts;
    if (story.model) box.lastModelNews = story.model;
  }
  state.listings.push(...listings);
}

function createBranch(id) {
  return { id, name: id === 1 ? 'İstanbul Merkez' : `İstanbul Şubesi ${id}`, level: 1, workshopLevel: 1, staff: 0, garage: [] };
}

export function newGame() {
  let economy=createEconomy(1);
  const listings=generateMarket(1,marketRandom(1),true,economy);
  economy=observeMarket(economy,listings);
  const initial=createBranch(1);
  serviceDay(initial,1);
  return {version:9,day:1,productionStartDay:1,cash:75000,debt:0,listings,economy,competition:createCompetition(1,economy),
    branches:[initial],sales:[],ledger:[],financeSnapshots:[],trade:createTrade()};
}

export const branchCapacity = stockCapacity;
export const branchInvestment = branch => branch.tier===undefined
  ? (branch.id===1 ? 0 : BRANCH_COST)+GARAGE_LEVELS.slice(0,branch.level).reduce((total,level)=>total+level.cost,0)
  : BRANCH_TIERS[branch.tier].cost;
export const nextBranchTier = branch=>upgradeOption(branch,baseStock(branch),branchInvestment(branch));
export const repairCapacity = branch => 8 * (1 + branch.staff);
export const operatingCost = branch => DAILY_OVERHEAD + branch.staff*DAILY_WAGE
  +workers(branch).reduce((sum,worker)=>sum+STAFF_ROLES[worker.role].wage,0);

export function purchaseAnalysis(bike, meeting, destination = ISTANBUL, economy) {
  return purchaseValuation(bike,meeting,INSPECTION_FEE,shippingQuote(bike.province,destination),
    economy ? markToMarket({...bike},economy,destination) : bike);
}

export function estimatedListingProfit(bike,destination = ISTANBUL,economy) {
  return purchaseForecast(bike,bike.price,destination,economy).profit;
}

export function rentalRate(bike) {
  return decimal(roadValue(visibleListing(bike)) * .006);
}

export function assets(state) {
  let equipment = 0;
  let inventory = 0;
  for (const branch of state.branches) {
    inventory+=advances(branch);
    equipment += branchInvestment(branch)+dealerInvestment(branch);
    for (const bike of branch.garage) {
      inventory += bike.factoryId?bike.spent:roadValue(visibleListing(bike));
    }
  }
  for (const {bike} of state.waitingReturns ?? []) inventory += roadValue(visibleListing(bike));
  const receivables=balances(state);
  const liabilities=risk(state).debt+state.debt+(state.depositLiabilities??0);
  const total=state.cash+equipment+inventory+receivables.warranty+receivables.bonus+receivables.support;
  return { equipment, inventory, total,receivables,liabilities,net:total-liabilities };
}

export function regionalPlayerValue(state,province) {
  const branches=state.branches.filter(branch=>branchProvince(branch)===province);
  const cashShare=branches.length/state.branches.length;
  return assets({...state,branches,cash:state.cash*cashShare,debt:state.debt*cashShare,
    waitingReturns:(state.waitingReturns??[]).filter(row=>branches.some(b=>b.id===row.branchId))}).net;
}

export function dailyTotals(ledger, day) {
  const summary = { income: 0, expenses: 0, net: 0 };
  for (const entry of ledger) {
    if (entry.day !== day) continue;
    if (entry.kind === 'income') summary.income += entry.amount;
    if (entry.kind === 'expense') summary.expenses += entry.amount;
  }
  summary.income = decimal(summary.income);
  summary.expenses = decimal(summary.expenses);
  summary.net = decimal(summary.income - summary.expenses);
  return summary;
}

export function realizedSales(sales,day) {
  const results = sales.filter(sale=>day === undefined || sale.day === day);
  const refunds = sales.filter(sale=>sale.returnedDay !== undefined && (day === undefined || sale.returnedDay===day));
  const revenue = decimal(results.reduce((sum,sale)=>sum+sale.price,0)-refunds.reduce((sum,sale)=>sum+sale.price,0));
  const cost = decimal(results.reduce((sum,sale)=>sum+sale.spent,0)-refunds.reduce((sum,sale)=>sum+sale.spent,0));
  const afterSaleCost = sales.filter(sale=>day===undefined || (sale.complaintResult?.day ?? sale.complaintDay)===day)
    .reduce((sum,sale)=>sum+(sale.afterSaleCost ?? sale.compensation ?? 0),0);
  return { revenue,cost,profit:decimal(revenue-cost-afterSaleCost) };
}

const decimal = value => Math.round(value * 100) / 100;
export const validMoney = value => Number.isFinite(value) && value >= 0 && Number.isSafeInteger(Math.round(value * 100));
const validAmount = value => validMoney(value) && value > 0 && decimal(value) === value;

function cloneBike(bike) {
  if (!bike || typeof bike !== 'object') return bike;
  const copy = { ...bike };
  if (bike.faults) copy.faults = bike.faults.slice();
  if (bike.damageHistory) copy.damageHistory = bike.damageHistory.slice();
  if (bike.damageRecords) copy.damageRecords = bike.damageRecords.map(r => ({ ...r, codes: r.codes ? r.codes.slice() : r.codes }));
  if (bike.inspections) copy.inspections = bike.inspections.map(r => ({
    ...r,
    ...(r.result ? { result: r.result.map(a => ({ ...a, codes: a.codes ? a.codes.slice() : a.codes })) } : {})
  }));
  if (bike.garageInspection) copy.garageInspection = {
    ...bike.garageInspection,
    ...(bike.garageInspection.inspectorIds ? { inspectorIds: bike.garageInspection.inspectorIds.slice() } : {}),
    ...(bike.garageInspection.faultGeneration ? { faultGeneration: { ...bike.garageInspection.faultGeneration } } : {}),
    ...(bike.garageInspection.result ? { result: bike.garageInspection.result.map(a => ({ ...a, codes: a.codes ? a.codes.slice() : a.codes, ...(a.activeCodes ? { activeCodes: a.activeCodes.slice() } : {}), ...(a.historyCodes ? { historyCodes: a.historyCodes.slice() } : {}) })) } : {})
  };
  if (bike.inspectionHistory) copy.inspectionHistory = bike.inspectionHistory.map(r => ({
    ...r,
    ...(r.inspectorIds ? { inspectorIds: r.inspectorIds.slice() } : {}),
    ...(r.faultGeneration ? { faultGeneration: { ...r.faultGeneration } } : {}),
    ...(r.result ? { result: r.result.map(a => ({ ...a, codes: a.codes ? a.codes.slice() : a.codes, ...(a.activeCodes ? { activeCodes: a.activeCodes.slice() } : {}), ...(a.historyCodes ? { historyCodes: a.historyCodes.slice() } : {}) })) } : {})
  }));
  if (bike.verifiedFindingsArchive) copy.verifiedFindingsArchive = bike.verifiedFindingsArchive.map(e => ({ ...e }));
  if (bike.faultGeneration) copy.faultGeneration = { ...bike.faultGeneration };
  if (bike.policies) copy.policies = bike.policies.map(p => ({ ...p }));
  if (bike.meetings) copy.meetings = bike.meetings.map(m => ({
    ...m,
    profile: m.profile ? { ...m.profile } : m.profile,
    ...(m.dialogue ? { dialogue: { ...m.dialogue, answers: m.dialogue.answers ? m.dialogue.answers.map(a => ({ ...a })) : [] } } : {}),
    ...(m.tradeIn ? { tradeIn: { ...m.tradeIn, bike: { ...m.tradeIn.bike, faults: (m.tradeIn.bike.faults ?? []).slice(), damageHistory: (m.tradeIn.bike.damageHistory ?? []).slice() }, log: (m.tradeIn.log ?? []).map(e => ({ ...e })), ...(m.tradeIn.appraisal ? { appraisal: { ...m.tradeIn.appraisal } } : {}) } } : {}),
    ...(m.creditRequest ? { creditRequest: { ...m.creditRequest } } : {}),
    ...(m.depositOffer ? { depositOffer: { ...m.depositOffer } } : {}),
    ...(m.negotiationLog ? { negotiationLog: m.negotiationLog.map(entry=>({...entry})) } : {}),
    ...(m.creditDecisions ? { creditDecisions: Object.fromEntries(Object.entries(m.creditDecisions).map(([k, v]) => [k, { ...v }])) } : {}),
    ...(m.creditApplication ? { creditApplication: { ...m.creditApplication } } : {}),
  }));
  if (bike.internalJob) copy.internalJob = {
    ...bike.internalJob,
    ...(bike.internalJob.helperIds ? { helperIds: bike.internalJob.helperIds.slice() } : {}),
    ...(bike.internalJob.inspectorIds ? { inspectorIds: bike.internalJob.inspectorIds.slice() } : {}),
    ...(bike.internalJob.partSelections ? { partSelections: { ...bike.internalJob.partSelections } } : {}),
  };
  if (Array.isArray(bike.serviceHistory)) copy.serviceHistory = bike.serviceHistory.map(e => ({
    ...e,
    ...(e.codes ? { codes: e.codes.slice() } : {}),
    ...(e.partSelections ? { partSelections: { ...e.partSelections } } : {}),
  }));
  if (bike.reservation) copy.reservation = { ...bike.reservation };
  if (bike.seller) copy.seller = {
    ...bike.seller,
    profile: bike.seller.profile ? { ...bike.seller.profile } : bike.seller.profile,
    ...(bike.seller.dialogue ? { dialogue: { ...bike.seller.dialogue, answers: bike.seller.dialogue.answers ? bike.seller.dialogue.answers.map(a => ({ ...a })) : [] } } : {})
  };
  if (bike.shipping) copy.shipping = { ...bike.shipping };
  if (bike.claim) copy.claim = { ...bike.claim };
  if (bike.ride) copy.ride = { ...bike.ride };
  if (bike.rental) copy.rental = { ...bike.rental };
  if (bike.noticeCosts) copy.noticeCosts = { ...bike.noticeCosts };
  if (bike.lastRepair) copy.lastRepair = { ...bike.lastRepair };
  if (bike.marketTerms) copy.marketTerms = { ...bike.marketTerms };
  if (bike.disclosure) copy.disclosure = { ...bike.disclosure, hidden: bike.disclosure.hidden ? bike.disclosure.hidden.slice() : bike.disclosure.hidden };
  return copy;
}

function cloneBranch(branch) {
  const copy = { ...branch, garage: branch.garage.map(cloneBike) };
  if(branch.oemJobs)copy.oemJobs=structuredClone(branch.oemJobs);
  if(branch.service){
    const s=branch.service;
    copy.service={...s,customers:s.customers.map(c=>({...c,bike:{...c.bike}})),jobs:s.jobs.map(j=>{
      const job={...j,bike:{...j.bike},codes:[...j.codes]};
      if(j.findings)job.findings=[...j.findings];
      if(j.posted)job.posted=[...j.posted];
      if(j.quote)job.quote={...j.quote,lines:j.quote.lines.map(l=>({...l}))};
      if(j.assignment)job.assignment={...j.assignment,...(j.assignment.helperIds?{helperIds:[...j.assignment.helperIds]}:{})};
      if(j.claim)job.claim={...j.claim,codes:[...j.claim.codes]};
      return job;
    })};
  }
  if (branch.workers) copy.workers = branch.workers.map(w => ({ ...w }));
  if (branch.automation) copy.automation = { ...branch.automation };
  if (branch.autoBuyBudget) copy.autoBuyBudget = { ...branch.autoBuyBudget };
  if (branch.autoReport) {
    copy.autoReport = {
      ...branch.autoReport,
      history: (branch.autoReport.history ?? []).slice(),
      rejections: (branch.autoReport.rejections ?? []).slice(),
      rejectionCounts: { ...(branch.autoReport.rejectionCounts ?? {}) }
    };
  }
  return copy;
}

function cloneCompetition(comp) {
  if (!comp) return comp;
  return {
    ...comp,
    companies: comp.companies.map(c => ({
      ...c,
      branches: c.branches.map(b => ({ ...b, ...(b.roles ? { roles: b.roles.slice() } : {}) })),
      stock: c.stock.map(s => ({ ...s, ...(s.vehicle ? { vehicle: cloneBike(s.vehicle) } : {}) })),
      history: c.history.slice(),
      regional: c.regional ? c.regional.slice() : c.regional,
      events: c.events ? c.events.slice() : c.events,
      ...(c.daily ? { daily: { ...c.daily, ...(c.daily.soldIds ? { soldIds: c.daily.soldIds.slice() } : {}) } } : {}),
      ...(c.localDay ? { localDay: Object.fromEntries(Object.entries(c.localDay).map(([k, v]) => [k, v.slice()])) } : {}),
      ...(c.adCampaign ? { adCampaign: { ...c.adCampaign, daily: (c.adCampaign.daily ?? []).map(r => r.slice()) } } : {}),
      ...(c.adTotals ? { adTotals: { ...c.adTotals } } : {}),
      ...(c.categoryPerformance ? { categoryPerformance: { ...c.categoryPerformance } } : {}),
      ...(c.customers ? { customers: Object.fromEntries(Object.entries(c.customers).map(([k, v]) => [k, { ...v }])) } : {}),
    })),
    news: comp.news ? comp.news.slice() : [],
    retired: comp.retired ? comp.retired.slice() : [],
    priceIndex: comp.priceIndex ? comp.priceIndex.slice() : [],
    customerNotes: comp.customerNotes ? comp.customerNotes.slice() : [],
    ...(comp.playerHistory ? { playerHistory: comp.playerHistory.slice() } : {}),
    ...(comp.takeovers ? { takeovers: comp.takeovers.slice() } : {}),
    ...(comp.rivalTakeovers ? { rivalTakeovers: comp.rivalTakeovers.slice() } : {}),
  };
}

function cloneStateForMutation(state, { includeCompetition = false, includeEconomy = false } = {}) {
  const next = {
    ...state,
    ...(state.clock ? { clock: { ...state.clock } } : {}),
    listings: state.listings.map(cloneBike),
    branches: state.branches.map(cloneBranch),
    sales: state.sales.slice(),
    ledger: state.ledger.slice(),
    financeSnapshots: state.financeSnapshots ? state.financeSnapshots.slice() : [],
    ...(state.pendingPayouts ? { pendingPayouts: state.pendingPayouts.map(p => ({ ...p })) } : {}),
    trade: {
      ...state.trade,
      history: state.trade.history.slice(),
      ...(state.trade.reviews ? { reviews: state.trade.reviews.slice() } : {}),
      ...(state.trade.reputationHistory ? { reputationHistory: state.trade.reputationHistory.slice() } : {}),
      ...(state.trade.customers ? { customers: { ...state.trade.customers } } : {}),
      ...(state.trade.followUps ? { followUps: state.trade.followUps.map(item => ({ ...item })) } : {}),
    },
  };
  if (state.inbox) {
    next.inbox = { ...state.inbox, muted: { ...state.inbox.muted }, items: state.inbox.items.slice() };
  }
  if (state.marketing) {
    next.marketing = {
      ...state.marketing,
      campaigns: state.marketing.campaigns.map(c => ({ ...c, daily: (c.daily ?? []).map(r => r.slice()) })),
    };
  }
  if (state.inspectionArchive) {
    next.inspectionArchive = state.inspectionArchive.map(e => ({
      ...e,
      reports: e.reports ? e.reports.map(r => ({ ...r })) : e.reports,
      ...(e.listing ? { listing: cloneBike(e.listing) } : {}),
    }));
  }
  if (state.waitingReturns) {
    next.waitingReturns = state.waitingReturns.map(r => ({ ...r, bike: cloneBike(r.bike) }));
  }
  if (includeEconomy && state.economy) {
    next.economy = {
      ...state.economy,
      ...(state.economy.macro ? { macro: { ...state.economy.macro } } : {}),
      ...(state.economy.supply ? { supply: state.economy.supply.slice() } : {}),
      ...(state.economy.history ? { history: state.economy.history.slice() } : {}),
    };
  }
  if (includeCompetition && state.competition) {
    next.competition = cloneCompetition(state.competition);
  }
  return next;
}

export function perform(state, action, id, amount, branchId = 1) {
  const includeCompetition = action === 'acquire-rival';
  const result=applyAction(cloneStateForMutation(state,{includeCompetition}),action,id,amount,branchId);
  if(action==='sell' && !result.state.clock?.paused)automate(result.state,{daily:false,refillBranch:branchId});
  if(result.state.clock || result.state.branches.some(b=>b.service))prepareService(result.state);
  return result;
}

function applyAction(next, action, id, amount, branchId, worker) {
  const branch = next.branches.find(item => item.id === branchId);
  if (!branch) throw new Error('Şube bulunamadı.');
  const bike = branch.garage.find(item => item.id === id);

  function record(kind, value, label, at = branch, details = {}) {
    const entry = { day: next.day, branchId: at?.id ?? null, kind, amount: value, label,...details };
    next.ledger.unshift({...entry,...entryDetails(entry)});
  }

  function pay(cost, label, at = branch, mandatory = false, details) {
    if (next.cash < cost) {
      if (!mandatory) throw new Error('Kasanızda yeterli nakit yok. Finans bölümünden borç alabilirsiniz.');
      const shortfall = decimal(cost - next.cash);
      next.debt = decimal(next.debt + shortfall);
      next.cash = decimal(next.cash + shortfall);
      record('loan', shortfall, 'Zorunlu gider için borç', at);
    }
    next.cash = decimal(next.cash - cost);
    record('expense', cost, label, at, details);
  }

  function earn(value, label, at = branch, details) {
    next.cash = decimal(next.cash + value);
    record('income', value, label, at, details);
  }

  const now = gameTime(next.day,next.clock?.offset);
  let listing = next.listings.find(item => item.id === id);
  function purchase(price) {
    if (!listing) throw new Error('Bu ilan artık açık değil.');
    if (isYusufListing(listing)) price = YUSUF_PRICE;
    if (usedSlots(branch) >= branchCapacity(branch)) throw new Error('Bu şubenin garajı dolu.');
    const slot = Array.from({length:branchCapacity(branch)},(_,index)=>index)
      .find(index=>!branch.garage.some(item=>item.slot === index));
    if (listing.inspections?.some(report=>!report.result)) throw new Error('Ekspertiz raporu henüz hazır değil.');
    const delivery = shippingQuote(listing.province,branchProvince(branch));
    const spent = decimal(price + delivery.fee);
    if (next.cash < spent) throw new Error('Alım ve nakliye için yeterli nakit yok.');
    pay(price,`${listing.name} alımı`);
    if (delivery.fee) pay(delivery.fee,`${listing.name} nakliyesi · ${provinceName(listing.province)}`);
    if (isActive(listing.seller)) {
      listing.seller.price = price;
      finishTrade(next,listing.seller,listing,'bought');
    }
    const { seller, easterEgg, ...vehicle } = listing;
    markToMarket(vehicle,next.economy,branchProvince(branch));
    const reportIds = new Set(listing.inspections?.map(report=>report.id));
    if(reportIds.size) for (let i = 0; i < next.ledger.length; i++) {
      if (reportIds.has(next.ledger[i].inspectionId)) next.ledger[i] = { ...next.ledger[i], allocation: 'stock' };
    }
    const inspected = listing.inspections?.some(report=>report.package==='full' && report.result);
    const knownPurchaseFaults = visibleListing(listing).faults;
    const acquiredStage = inspected ? (knownPurchaseFaults.length ? 'inspected' : 'ready') : 'unchecked';
    const inspectionCost = listing.inspections?.reduce((sum,report)=>sum+report.cost,0) ?? 0;
    branch.garage.push({...vehicle,stockDay:next.day,noticeCosts:{purchase:price,shipping:delivery.fee,inspection:inspectionCost,repair:0},slot,stage:delivery.days ? 'shipping' : acquiredStage,spent:decimal(spent+inspectionCost),
      ...(delivery.days ? {shipping:{...delivery,arrivalDay:next.day+delivery.days,acquiredStage,destination:branchProvince(branch),
        ...(next.clock ? {arrivalMs:gameTime(next.day+delivery.days,next.clock.offset)} : {})}} : {}),
      condition:listing.condition ?? 100});
    next.listings = next.listings.filter(item=>item.id !== id);
    notify(next,'purchase',now,{title:listing.name,branch:branch.name,amount:price});
    return delivery.days ? `${listing.name} yolda · ${branch.name} · Teslimat: Gün ${next.day+delivery.days}.`
      : `${listing.name} · ${branch.name} garajına alındı.`;
  }

  function vehiclePay(item, category, cost, title, office = branch, mandatory = false, details = {}) {
    if (cost) pay(cost,`${item.name} · ${title}`,office,mandatory,{category,model:item.name,...details});
  }

  function vehicleEarn(item, category, value, title, office = branch) {
    if (value) earn(value,`${item.name} · ${title}`,office,{category,model:item.name});
  }

  function beginRepair(item, hours) {
    item.remainingHours = hours;
    item.repairOrder = (next.repairOrder ?? 0)+1;
    next.repairOrder = item.repairOrder;
    item.stage = 'repairing';
  }

  function recordAccident(item, office, at, activity) {
    const incident = accidentAt(item,next.day,at,activity);
    if (!incident) return false;
    item.damageRecords = [...legacyDamageRecords(item),incident];
    item.openIncident = incident.id;
    item.faults = [...new Set([...item.faults,...incident.codes])];
    item.damageHistory = historicalIssues(item);
    item.condition = Math.max(25,item.condition-incident.codes.reduce((sum,code)=>sum+PARTS[code].gain,0));
    markNewDamageOnBike(item);
    item.stage = 'inspected';
    delete item.rental;
    vehicleEarn(item,'traffic_payout',incident.trafficPayout,'Trafik sigortası ödemesi',office);
    vehiclePay(item,'accident',Math.round(incident.amount*.035)+incident.thirdParty,
      'Kaza kurtarma ve üçüncü kişi zararı',office,true);
    return true;
  }

  function placeReturn(item,office) {
    if(usedSlots(office)>=branchCapacity(office))return false;
    const slot = Array.from({length:branchCapacity(office)},(_,index)=>index)
      .find(index=>!office.garage.some(bike=>bike.slot===index));
    if (slot === undefined) return false;
    office.garage.push({...item,slot,stage:visibleListing(item).faults.length ? 'inspected' : 'ready'});
    return true;
  }

  function settleComplaints(at) {
    let count = 0;
    for (let i = 0; i < next.sales.length; i++) {
      let sale = next.sales[i];
      const pending = sale.complaint;
      if (!pending || complaintTime(pending)>at) continue;
      sale = next.sales[i] = { ...sale };
      delete sale.complaint;
      if (sale.complaintResult || sale.returnedDay !== undefined || sale.compensation !== undefined) continue;
      const complaintBranch = next.branches.find(office=>office.id===sale.branchId);
      notify(next,'complaint',complaintTime(pending),{title:sale.name,branch:complaintBranch?.name});
      if (pending.requiresDecision) {
        sale.openComplaint = {...pending,openedDay:next.day};
        sale.complaintDay = next.day;
        reviewComplaint(next,sale,'open');
        if (sale.customerId) {
          updateCustomerOnComplaint(next.trade, sale.customerId, Math.min(next.trade.customers?.[sale.customerId]?.satisfaction ?? 65, 50), false);
        }
        count++;
        continue;
      }
      const {item,refund} = pending;
      const office = next.branches.find(branch=>branch.id===sale.branchId);
      const reputation = next.trade.reputation;
      setReputation(next,-(refund ? 12 : 6),'Eski şikâyet sonucu');
      sale.complaintDay = next.day;
      const result = {day:next.day,outcome:refund ? 'refund' : 'compensation',
        reputationLoss:reputation-next.trade.reputation,seen:false};
      const hIdx = next.trade.history.findIndex(row=>row.saleId===sale.id);
      if (hIdx !== -1) next.trade.history[hIdx] = { ...next.trade.history[hIdx], satisfaction: Math.min(next.trade.history[hIdx].satisfaction,refund ? 30 : 50) };
      if (sale.customerId) {
        updateCustomerOnComplaint(next.trade, sale.customerId, Math.min(next.trade.customers?.[sale.customerId]?.satisfaction ?? 65, refund ? 30 : 50), true);
      }
      if (refund) {
        vehiclePay(item,'refund',sale.price,'Satış iadesi',office,true,{saleId:sale.id});
        sale.returnedDay = next.day;
        result.amount = sale.price;
        result.destination = placeReturn(item,office) ? 'garage' : 'waiting';
        if (result.destination==='waiting') (next.waitingReturns ??= []).push({bike:item,branchId:office.id,saleId:sale.id});
      } else {
        const compensation = Math.max(500,Math.round(sale.price*.085));
        vehiclePay(item,'compensation',compensation,'Müşteri tazminatı',office,true,{saleId:sale.id});
        sale.compensation = compensation;
        result.amount = compensation;
      }
      sale.complaintResult = result;
      count++;
    }
    return count;
  }

  function resolveComplaint(sale,choice) {
    const {item} = sale.openComplaint;
    const office = next.branches.find(branch=>branch.id===sale.branchId);
    const result = {day:next.day,outcome:choice,amount:0,seen:false};
    const reputation = next.trade.reputation;
    if (choice==='refund') {
      vehiclePay(item,'refund',sale.price,'Satış iadesi',office,true,{saleId:sale.id});
      sale.returnedDay = next.day;
      result.amount = sale.price;
      result.destination = placeReturn(item,office) ? 'garage' : 'waiting';
      if (result.destination==='waiting') (next.waitingReturns ??= []).push({bike:item,branchId:office.id,saleId:sale.id});
    } else if (choice==='repair' || choice==='compensation') {
      const amount = complaintCost(sale,choice,repairQuote);
      const category = choice==='repair' ? 'complaint_repair' : 'compensation';
      vehiclePay(item,category,amount,RESOLUTIONS[choice],office,true,{saleId:sale.id});
      if (choice==='compensation') sale.compensation = amount;
      sale.afterSaleCost = amount;
      result.amount = amount;
    }
    delete sale.openComplaint;
    const effect = {repair:-2,compensation:-5,refund:-3,dismiss:-12};
    setReputation(next,effect[choice],'Müşteri şikâyeti');
    result.reputationLoss = reputation-next.trade.reputation;
    sale.complaintResult = result;
    const satCap = {repair:78,compensation:60,refund:60,dismiss:20}[choice];
    const hIdx = next.trade.history.findIndex(row=>row.saleId===sale.id);
    if (hIdx !== -1) next.trade.history[hIdx] = { ...next.trade.history[hIdx], satisfaction: Math.min(next.trade.history[hIdx].satisfaction,satCap) };
    reviewComplaint(next,sale,choice);
    if (sale.customerId) {
      updateCustomerOnComplaint(next.trade, sale.customerId, Math.min(next.trade.customers?.[sale.customerId]?.satisfaction ?? 75, satCap), choice !== 'dismiss');
    }
  }

  function considerEvidence(item) {
    if (item.seller?.status!=='open' || isYusufListing(item)) return;
    const verified = verifiedFindings(item).filter(code=>item.disclosure?.hidden.includes(code));
    if (!verified.length) return;
    const discount = Math.min(.11,verified.reduce((sum,code)=>sum+PARTS[code].gain*.003,0));
    const marketFloor = item.seller.profile.id && item.seller.profile.knowledge>=65
      ? Math.round(roadValue(visibleListing(item))*(item.urgency==='urgent' ? .72 : .84)) : 0;
    item.seller.limit = Math.min(item.seller.limit,Math.max(50,marketFloor,Math.round(item.price*(.84-discount))));
    item.seller.speech = 'Ekspertiz raporundaki bulguları fiyat görüşmesinde değerlendirelim.';
  }

  function restoreInspection() {
    const archived = next.inspectionArchive?.find(item=>item.id===id && item.listing);
    if (!archived || listing || (isYusufListing(archived.listing) && next.listings.some(isYusufListing))) return false;
    listing = {...archived.listing,inspectionResumedDay:next.day,inspections:archived.reports};
    markToMarket(listing,next.economy);
    next.listings.unshift(listing);
    next.inspectionArchive = next.inspectionArchive.filter(item=>item!==archived);
    return true;
  }

  function activeMeeting(meetingId) {
    const meeting = listing?.seller && listing.seller.id === meetingId ? listing.seller
      : (bike?.stage === 'listed' || bike?.stage === 'reserved') ? bike.meetings.find(item=>item.id === meetingId) : null;
    if (bike?.reservation && bike.reservation.meetingId!==meetingId) throw new Error('Başka müşteriye rezerve.');
    if (bike?.stage==='reserved' && ['negotiate','reject','offer-sale','answer-buyer','appraise-trade-in','negotiate-trade-in'].includes(action)) {
      throw new Error('Önce rezervasyonu tamamlayın veya iptal edin.');
    }
    if (!isActive(meeting)) throw new Error('Bu teklif artık geçerli değil.');
    return meeting;
  }

  function closeReservation(item,office,reason,day) {
    const r=item.reservation;
    const refund=reservationRefund(r.terms,reason);
    const label={customer:'Müşteri iptali',gallery:'Galeri iptali',bank:'Banka kredi reddi',expired:'Rezervasyon süresi doldu'}[reason];
    next.depositLiabilities=decimal(Math.max(0,(next.depositLiabilities??0)-r.deposit));
    if(refund) pay(r.deposit,item.name+' kapora iadesi ('+label+')',office,true,
      {category:'deposit_refund',day,model:item.name});
    const owner=item.meetings.find(m=>m.id===r.meetingId);
    if(owner && (reason!=='bank' || !refund) && isActive(owner)) finishTrade(next,owner,item,'expired');
    const result=label+' · '+r.deposit.toLocaleString('tr-TR')+' TL '+(refund?'iade edildi':'galeride kaldı');
    if(owner && (reason!=='bank' || !refund)) owner.speech=result;
    delete item.reservation;
    item.stage='listed';
    item.nextVisit=day+1;
    notify(next,'sale',day===next.day?now:gameTime(day),{title:item.name+' · '+result,branch:office.name});
    return result;
  }

  function settlePendingPayouts(upToDay) {
    if (!next.pendingPayouts?.length) return 0;
    if (!next.pendingPayouts.some(p=>!p.settled && p.dueDay<=upToDay)) return 0;
    const unique = new Map();
    for (const payout of next.pendingPayouts) {
      const key = payout.saleId ?? payout.id;
      if (!unique.has(key) || payout.settled) unique.set(key,payout);
    }
    if (unique.size !== next.pendingPayouts.length) next.pendingPayouts = [...unique.values()];
    let settledCount = 0;
    for (const payout of next.pendingPayouts) {
      if (payout.settled || payout.dueDay > upToDay) continue;
      payout.settled = true;
      if (payout.id && next.ledger.some(row=>row.payoutId===payout.id && row.category==='bank_transfer')) continue;
      const office = next.branches.find(b => b.id === payout.branchId) ?? branch;
      next.cash = decimal(next.cash + payout.amount);
      record('income', payout.amount, `${payout.bankName} havalesi · ${payout.bikeName}`, office, {
        category: 'bank_transfer', day: upToDay,
        model: payout.bikeName,
        payoutId: payout.id,
      });
      settledCount += 1;
    }
    return settledCount;
  }

  let message,transferEvent;
  if(action==='factory')return factoryAction(next,branch,amount,pay,branchCapacity(branch)-usedSlots(branch));
  if(action==='start-pdi')return startPdi(next,branch,bike,pay);
  if(action==='factory-return'){
    const order=branch.factoryOrders?.find(o=>o.deliveries?.some(d=>d.vehicleId===id));
    const d=order?.deliveries.find(x=>x.vehicleId===id);
    const index=next.sales.findIndex(x=>x.id===d?.id);
    if(!d||index<0||d.origin!=='factory'||d.returnedDay||next.day-d.day>14||amount!==d.price||
       branch.oemJobs?.some(j=>j.vin===id))throw Error('Bu teslimat iade edilemiyor.');
    const item={id:'return:'+id,name:d.name,year:d.year,color:d.color,km:(next.day-d.day)*32,
      price:order.unit,value:d.agreed??d.price,condition:100,spent:d.spent,faults:[],damageHistory:[],acquiredDay:next.day};
    if(!placeReturn(item,branch))throw Error('İade için boş stok yeri gerekli.');
    pay(d.price,'Sıfır satış iadesi · '+id,branch,false,{category:'refund',saleId:d.id,factoryId:'refund:'+id,model:d.name});
    next.sales[index]={...next.sales[index],returnedDay:next.day};
    branch.factoryOrders=branch.factoryOrders.map(o=>o!==order?o:{...o,deliveries:o.deliveries.map(x=>x===d?{...x,returnedDay:next.day}:x)});
    settleBrands(next);
    return {state:next,message:'İade kaydedildi. Araç ikinci el stoka döndü.'};
  }
  if(action==='factory-sale')return factorySale(next,branch,bike,amount,record,pay);
  if(bike?.factoryId)throw Error('Sıfır araç işlemleri için showroom satış ekranını kullan.');
  if(action.startsWith('oem-'))return {state:next,message:manufacturerAction(next,branch,action,id)};
  if(action.startsWith('svc-'))return {state:next,message:serviceAction(next,branch,action,id,amount)};
  if(action==='dealer'){
    if(amount?.action==='consume')throw Error('Rezervasyon yalnızca transferle kullanılabilir.');
    const event=careerDealer(next,branch,amount,pay);
    return {state:next,message:'İşletme kaydı güncellendi.',event};
  }
  switch (action) {
    case 'notice-read': case 'notices-read-all': case 'notices-clear': case 'notice-type': case 'notice-sound':
      if (['notices-read-all','notices-clear'].includes(action) && id!==undefined && typeof id!=='string') throw new Error('Geçersiz bildirim filtresi.');
      notificationAction(next,action,id,amount);
      break;
    case 'pre-inspect': {
      const plan = Object.prototype.hasOwnProperty.call(PACKAGES,amount) ? PACKAGES[amount] : null;
      if (!listing || !plan) throw new Error('İlan veya ekspertiz paketi geçersiz.');
      const reports = listing.inspections ??= [];
      if (reports.some(report=>!report.result || PACKAGES[report.package].cost>=plan.cost)) {
        throw new Error('Mevcut ekspertiz bekleniyor veya bu kapsam zaten incelendi.');
      }
      listing.inspectionBaseline ??= inspectionBaseline(listing);
      const report = {id:`${listing.id}:${amount}`,package:amount,cost:plan.cost,branchId:branch.id,due:now+plan.hours*HOUR_MS};
      vehiclePay(listing,'inspection',plan.cost,`${plan.label} ekspertiz`,branch,false,
        {inspectionId:report.id,allocation:'pending'});
      reports.push(report);
      message = `${plan.label} ekspertiz başladı · ${plan.hours} oyun saati.`;
      break;
    }
    case 'resume-inspection': {
      if (!restoreInspection()) throw new Error('Bu ekspertiz artık görüşmeye açılamıyor.');
      message = 'Ekspertiz raporuna ait ilan yeniden açıldı.';
      break;
    }
    case 'close-inspection':
      if (!listing?.inspections?.length || listing.inspections.some(report=>!report.result)) {
        throw new Error('Kapatılabilir bir ekspertiz yok.');
      }
      for (const report of listing.inspections) {
        if (!report.closed) report.closed = true;
        for (let i = 0; i < next.ledger.length; i++) if (next.ledger[i].inspectionId===report.id && next.ledger[i].allocation==='pending') {
          next.ledger[i] = { ...next.ledger[i], allocation: 'operating', recognizedDay: next.day };
        }
      }
      message = 'Ekspertiz gider kaydedildi. Sonuçlar ilan açık kaldığı sürece görülebilir.';
      break;
    case 'policy': {
      const quote = Object.prototype.hasOwnProperty.call({traffic:1,casco:1},amount) && bike && policyQuote(bike,amount);
      if (!quote || !['ready','inspected','unchecked'].includes(bike.stage) || activePolicy(bike,amount,now)) {
        throw new Error('Bu poliçe şu anda düzenlenemiyor.');
      }
      const policy = {...quote,id:`${bike.id}:${amount}:${now}`,type:amount,start:now,end:policyEnd(now,quote.days)};
      vehiclePay(bike,'insurance_premium',policy.premium,amount==='traffic' ? 'Trafik primi' : 'Kasko primi');
      (bike.policies ??= []).push(policy);
      message = 'Poliçe başladı.';
      break;
    }
    case 'ride':
      if (bike?.stage !== 'ready' || !activePolicy(bike,'traffic',now) ||
          activePolicy(bike,'traffic',now).end<now+HOUR_MS) throw new Error('Sürüş boyunca geçerli trafik sigortası gerekiyor.');
      bike.stage = 'riding';
      bike.ride = {end:now+HOUR_MS,sequence:(bike.rideSequence ?? 0)+1};
      bike.rideSequence = bike.ride.sequence;
      message = 'Test sürüşü başladı · 1 oyun saati.';
      break;
    case 'resolve-complaint': {
      const sIdx = next.sales.findIndex(item=>item.id===id);
      const sale = sIdx !== -1 ? next.sales[sIdx] : null;
      if (!sale?.openComplaint || !Object.prototype.hasOwnProperty.call(RESOLUTIONS,amount)) {
        throw new Error('Çözülebilecek açık bir şikâyet bulunamadı.');
      }
      if (sale.branchId!==branch.id) throw new Error('Şikâyetin ait olduğu şubeyi seçin.');
      next.sales[sIdx] = { ...sale };
      resolveComplaint(next.sales[sIdx],amount);
      message = 'Şikâyet kararı işlendi.';
      break;
    }
    case 'acknowledge-complaint': {
      const sIdx = next.sales.findIndex(sale=>sale.id===id);
      const result = sIdx !== -1 ? next.sales[sIdx].complaintResult : null;
      if (!result) throw new Error('Şikâyet kaydı bulunamadı.');
      next.sales[sIdx] = { ...next.sales[sIdx], complaintResult: { ...result, seen: true } };
      message = 'Şikâyet bildirimi okundu.';
      break;
    }
    case 'take-return': {
      const returned = next.waitingReturns?.find(item=>item.bike.id===id && item.branchId===branch.id);
      if (!returned || !placeReturn(returned.bike,branch)) throw new Error('İade için boş garaj bölmesi gerekiyor.');
      next.waitingReturns = next.waitingReturns.filter(item=>item!==returned);
      const sIdx = next.sales.findIndex(sale=>sale.id===returned.saleId);
      if (sIdx !== -1 && next.sales[sIdx].complaintResult) {
        next.sales[sIdx] = { ...next.sales[sIdx], complaintResult: { ...next.sales[sIdx].complaintResult, destination: 'garage' } };
      }
      message = 'İade edilen motosiklet garaja alındı.';
      break;
    }
    case 'settle-events': {
      const summary = {inspected:0,approved:0,accidents:0,rides:0,complaints:settleComplaints(now)};
      for (const item of next.listings) {
        for (const report of item.inspections ?? []) {
          if (report.result || report.due>now) continue;
          item.inspectionBaseline ??= inspectionBaseline(item);
          report.source = 'external';
          report.result = examine(item, report.package, {
            source: 'external',
            baseAccuracy: PACKAGES[report.package].externalBase,
            priorVerified: verifiedFindings(item),
          });
          report.completedDay = next.day;
          considerEvidence(item);
          const office = next.branches.find(branch=>branch.id===report.branchId
            || branch.id===next.ledger.find(row=>row.inspectionId===report.id)?.branchId);
          notify(next,'inspection',report.due,{title:item.name,branch:office?.name});
          summary.inspected++;
        }
      }
      for (const office of next.branches) for (const item of office.garage) {
        if (item.stage==='claiming' && item.claim.due<=now) {
          vehicleEarn(item,'insurance_payout',item.claim.payout,'Kasko hasar ödemesi',office);
          item.spent = decimal(item.spent-item.claim.payout);
          appendBikeCost(item,'repair',-item.claim.payout);
          item.repairPayout = item.claim.payout;
          beginRepair(item,item.claim.hours);
          delete item.claim;
          summary.approved++;
        }
        if (item.stage==='riding' && item.ride.end<=now) {
          const {sequence,end} = item.ride;
          item.km += 12;
          item.stage = 'ready';
          delete item.ride;
          summary.accidents += Number(recordAccident(item,office,end,`ride:${sequence}`));
          summary.rides++;
        }
      }
      return {state:next,...summary};
    }
    case 'buy':
      message = purchase(listing?.price);
      break;
    case 'meet-seller':
      if (!listing && !restoreInspection()) throw new Error('Bu ilan artık açık değil.');
      if (listing.inspections?.some(report=>!report.result)) throw new Error('Ekspertiz raporu henüz hazır değil.');
      if (listing.seller && !isActive(listing.seller)) throw new Error('Satıcı bu görüşmeyi kapattı.');
      if (listing.inspections?.length) listing.inspectionBaseline ??= inspectionBaseline(listing);
      if (!listing.seller) {
        listing.seller = createSeller(listing,next.day,roadValue(visibleListing(listing)));
        considerEvidence(listing);
      }
      message = listing.seller.speech;
      break;
    case 'hold-buyer': {
      const meeting = activeMeeting(amount);
      if (meeting.kind !== 'sale') throw new Error('Geçersiz müşteri görüşmesi.');
      meeting.held = true;
      break;
    }
    case 'answer-buyer': {
      const meeting = activeMeeting(amount?.meetingId);
      if (meeting.kind!=='sale') throw new Error('Bu görüşmede müşteri sorusu yok.');
      const from = meeting.price;
      answerBuyer(meeting,visibleListing(bike),amount.topic,amount.choice);
      if (meeting.price!==from) meeting.priceChange = {from,to:meeting.price};
      if (meeting.status==='left') finishTrade(next,meeting,bike,'left',undefined,branch.id);
      message = meeting.speech;
      break;
    }
    case 'offer-purchase':
    case 'offer-sale':
    case 'negotiate': {
      const submittedPurchase = action==='offer-purchase';
      const submittedSale = action==='offer-sale';
      const submitted = submittedPurchase || submittedSale;
      const meeting = activeMeeting(submitted ? amount?.meetingId : amount);
      const offer = submitted ? amount.price : undefined;
      if (submittedPurchase && (meeting.kind!=='purchase' || !validAmount(offer) || offer>meeting.price)) {
        throw new Error('Teklif pozitif olmalı ve satıcının güncel fiyatını aşmamalı.');
      }
      if (submittedSale && (meeting.kind!=='sale' || !validAmount(offer) || offer>bike.ask*2.5)) {
        throw new Error('Karşı teklif pozitif olmalı ve makul bir satış sınırını aşmamalı.');
      }
      if (meeting.kind==='purchase' && listing.inspections?.some(report=>!report.result)) {
        throw new Error('Ekspertiz raporu henüz hazır değil.');
      }
      if (meeting.kind==='purchase' && listing.urgency) meeting.urgency ??= listing.urgency;
      const from = meeting.price;
      negotiate(meeting,offer);
      if (meeting.kind==='sale') {
        observeBuyer(meeting,visibleListing(bike));
        if (meeting.price!==from) meeting.priceChange = {from,to:meeting.price};
      }
      if (meeting.status === 'left') finishTrade(next,meeting,bike ?? listing,'left',undefined,branch.id);
      message = meeting.speech;
      break;
    }
    case 'reject': {
      const meeting = activeMeeting(amount);
      finishTrade(next,meeting,bike ?? listing,'rejected');
      meeting.speech = 'Görüşme sona erdi.';
      message = 'Görüşme reddedildi.';
      break;
    }
    case 'buy-negotiated': {
      const meeting = activeMeeting(amount);
      if (meeting.kind !== 'purchase') throw new Error('Geçersiz alış görüşmesi.');
      message = purchase(meeting.price);
      break;
    }
    case 'inspect': {
      const pkgId = typeof amount === 'string' ? amount : 'full';
      const plan = Object.prototype.hasOwnProperty.call(PACKAGES, pkgId) ? PACKAGES[pkgId] : null;
      const canReinspect = typeof amount === 'string' && ['inspected', 'ready'].includes(bike?.stage);
      if (!plan || (bike?.stage !== 'unchecked' && !canReinspect)) throw new Error('Ekspertiz şu anda yapılamıyor.');
      const fee = typeof amount === 'string' ? plan.cost : INSPECTION_FEE;
      pay(fee, `${bike.name} ${plan.label.toLowerCase()} ekspertizi`);
      bike.spent = decimal(bike.spent + fee);
      appendBikeCost(bike, 'inspection', fee);
      notify(next, 'inspection', now, { title: bike.name, branch: branch.name });
      const result = examine(bike, pkgId, {
        source: 'external',
        baseAccuracy: plan.externalBase,
        priorVerified: verifiedFindings(bike),
      });
      const report = {
        id: `${bike.id}:ext:${next.day}:${(bike.inspectionHistory?.length ?? 0) + 1}`,
        package: pkgId,
        title: `${plan.label} harici ekspertiz`,
        source: 'external',
        result,
        completedDay: next.day,
        effectiveAccuracy: plan.externalBase,
        faultRevision: bike.faultRevision ?? 0,
        ...(bike.faultGeneration ? { faultGeneration: { ...bike.faultGeneration } } : {}),
      };
      recordInspectionArchive(bike, report, next.day);
      const knownFaults = visibleListing(bike).faults;
      bike.stage = knownFaults.length ? 'inspected' : 'ready';
      message = knownFaults.length ? 'Ekspertiz tamamlandı. Parça ve işçilik dökümü hazır.' : 'Ekspertiz tamamlandı. Motosiklet satışa hazır.';
      break;
    }
    case 'repair': {
      if (bike?.stage !== 'inspected') throw new Error('Önce ekspertiz yaptırın.');
      const method = amount ?? 'private';
      const quote = Object.prototype.hasOwnProperty.call(METHODS,method) && serviceQuote(bike,method,{knownOnly:true});
      if (!quote || (method==='insured' && !quote.eligible)) throw new Error('Bu hasar için kasko onarımı kullanılamıyor.');
      if (!quote.hours) {
        bike.stage = 'ready';
        message = 'Motosiklet satışa hazır.';
        break;
      }
      if (method==='private') pay(quote.cost,`${bike.name} tamir parçaları`);
      else vehiclePay(bike,'service',quote.cost,METHODS[method].label);
      bike.spent += quote.cost;
      appendBikeCost(bike,'repair',quote.cost);
      bike.repairCost = quote.cost;
      bike.repairPartsCost = quote.partsCost;
      bike.repairLaborCost = quote.laborCost;
      bike.repairMethod = method;
      if (method==='insured') {
        const incident = bike.damageRecords.find(row=>row.id===bike.openIncident);
        incident.claimed = true;
        bike.claim = {due:now+quote.approval,payout:quote.payout,hours:quote.hours,incident:incident.id};
        bike.stage = 'claiming';
        message = 'Kasko onayı bekleniyor. Onaydan sonra ödeme işlenecek ve onarım başlayacak.';
      } else {
        beginRepair(bike,quote.hours);
        message = 'Tamir iş sırasına alındı.';
      }
      break;
    }
    case 'list-strategy': {
      const strategy = amount?.strategy;
      if (!bike || !Object.prototype.hasOwnProperty.call(STRATEGIES,strategy) || !validAmount(amount.price)) {
        throw new Error('Geçerli bir satış yöntemi ve fiyat seçin.');
      }
      const known=visibleListing(bike);
      const damaged = Boolean(known.faults.length || known.damageHistory?.length);
      const ready = bike.stage==='ready';
      const inspected = bike.stage==='inspected';
      const allowed = strategy==='damaged' ? inspected
        : strategy==='repaired' ? ready
        : strategy==='documented' ? (ready || inspected) && hasDocuments(bike)
        : (ready || inspected) && damaged;
      if (!allowed) throw new Error('Bu motosiklet seçilen satış yöntemine uygun değil.');
      if (strategy==='cosmetic' && !bike.cosmeticPresentation) {
        const cost = Math.max(450,Math.round(roadValue(visibleListing(bike))*.012));
        vehiclePay(bike,'cosmetic',cost,'Görsel bakım');
        bike.spent += cost;
        bike.cosmeticPresentation = true;
      }
      bike.tradeStrategy = strategy;
      bike.disclosureMode = isRisky(strategy) ? 'conceal' : 'disclose';
      bike.documented = strategy==='documented';
      bike.listedFrom = bike.stage;
      bike.stage = 'listed';
      bike.ask = amount.price;
      bike.listedDay = next.day;
      bike.managedAsking = Boolean(worker);
      bike.nextVisit = nextManagedVisit(visibleListing(bike),next.day);
      bike.meetings = [];
      message = 'Motosiklet seçilen yöntemle ilana çıktı.';
      break;
    }
    case 'list-quiet':
    case 'list':
      if (bike?.stage !== 'ready') throw new Error('Yalnızca satışa hazır motosikletler ilana çıkabilir.');
      if (amount !== undefined && !validAmount(amount)) throw new Error('Geçerli bir ilan fiyatı girin.');
      bike.disclosureMode = action==='list-quiet' ? 'conceal' : 'disclose';
      bike.stage = 'listed';
      bike.ask = amount ?? roadValue(visibleListing(bike));
      bike.listedDay = next.day;
      bike.managedAsking = Boolean(worker);
      bike.nextVisit = nextManagedVisit(visibleListing(bike),next.day);
      bike.meetings = [];
      message = 'İlan açıldı. Müşteriler sonraki günlerde gelebilir.';
      break;
    case 'unlist':
      if (bike?.stage !== 'listed') throw new Error('Bu motosiklet satışta değil.');
      for (const meeting of bike.meetings.filter(isActive)) finishTrade(next,meeting,bike,'expired');
      bike.stage = bike.listedFrom ?? 'ready';
      delete bike.listedFrom;
      delete bike.meetings;
      delete bike.ask;
      delete bike.listedDay;
      delete bike.managedAsking;
      delete bike.nextVisit;
      message = 'Satış ilanı kaldırıldı.';
      break;
    case 'appraise-trade-in': {
      const meeting = activeMeeting(typeof amount === 'string' ? amount : amount?.meetingId);
      if (meeting.kind !== 'sale' || !meeting.tradeIn) throw new Error('Bu görüşmede takas motosikleti yok.');
      const appraisal = appraiseTradeIn(meeting.tradeIn, branch, next.day);
      message = `Takas ekspertizi (${appraisal.staffName}): ${appraisal.appraisedValue.toLocaleString('tr-TR')} TL.`;
      break;
    }
    case 'negotiate-trade-in': {
      const meeting = activeMeeting(amount?.meetingId);
      if (meeting.kind !== 'sale' || !meeting.tradeIn) throw new Error('Bu görüşmede takas motosikleti yok.');
      negotiateTradeInOffer(meeting.tradeIn, amount?.offer);
      syncBuyerRequests(meeting);
      message = meeting.tradeIn.log.at(-1)?.text ?? 'Takas teklifi işlendi.';
      break;
    }
    case 'reserve-bike': {
      if (bike?.stage !== 'listed') throw new Error('Yalnızca ilandaki motosikletler rezerve edilebilir.');
      const meeting = activeMeeting(amount?.meetingId);
      if (meeting.kind !== 'sale') throw new Error('Geçersiz satış görüşmesi.');
      const deposit = round2(amount?.deposit);
      const days = amount?.days === undefined ? 3 : amount.days;
      if (!validAmount(deposit) || deposit > meeting.price || !Number.isInteger(days) || days < 1 || days > 7) {
        throw new Error('Geçerli bir kapora tutarı ve 1-7 gün arası rezervasyon süresi seçin.');
      }
      if(deposit>paymentContext(meeting).budget) throw new Error('Kapora nakit bütçeyi aşıyor.');
      const terms = { ...DEFAULT_RESERVATION_TERMS, ...(amount?.terms ?? {}) };
      earn(deposit, `${bike.name} kapora`, branch, { category: 'deposit_liability', model: bike.name });
      next.depositLiabilities = decimal((next.depositLiabilities ?? 0) + deposit);
      bike.stage = 'reserved';
      bike.reservation = {
        meetingId: meeting.id,
        customerId: meeting.profile.id,
        customerName: meeting.profile.name,
        deposit,
        agreedPrice: meeting.price,
        remainingBalance: round2(Math.max(0, meeting.price - deposit)),
        createdDay: next.day,
        expiresDay: next.day + days,
        returnDay: next.day + Math.max(1,Math.min(days,meeting.depositOffer?.days ?? days-1)),
        extensionCount: 0,
        terms,
      };
      for (const other of bike.meetings.filter(isActive)) {
        if (other.id !== meeting.id) finishTrade(next, other, bike, 'expired');
      }
      message = `${bike.name}, ${deposit.toLocaleString('tr-TR')} TL kapora ile ${days} günlüğüne rezerve edildi.`;
      break;
    }
    case 'extend-reservation': {
      if (bike?.stage !== 'reserved' || !bike.reservation) throw new Error('Bu motosiklette aktif rezervasyon yok.');
      const terms = { ...DEFAULT_RESERVATION_TERMS, ...(bike.reservation.terms ?? {}) };
      const extCount = bike.reservation.extensionCount ?? 0;
      if (extCount >= (terms.maxExtensions ?? 1)) {
        throw new Error('Bu rezervasyon daha fazla uzatılamaz.');
      }
      if(!bike.reservation.extensionRequested) throw new Error('Müşteri ek süre istemedi.');
      const extraDays = amount?.days === undefined ? 2 : amount.days;
      if (!Number.isInteger(extraDays) || extraDays < 1 || extraDays > 3) {
        throw new Error('Rezervasyon süresi 1-3 gün arasında uzatılabilir.');
      }
      bike.reservation.expiresDay += extraDays;
      bike.reservation.extensionCount = extCount + 1;
      bike.reservation.returnDay = next.day + extraDays;
      delete bike.reservation.extensionRequested;
      message = `${bike.name} rezervasyonu ${extraDays} gün uzatıldı (Yeni bitiş: Gün ${bike.reservation.expiresDay}).`;
      break;
    }
    case 'cancel-reservation': {
      if (bike?.stage !== 'reserved' || !bike.reservation) throw new Error('Bu motosiklette aktif rezervasyon yok.');
      const reason = typeof amount === 'string' ? amount : amount?.reason;
      if (reason!=='gallery') throw new Error('Yalnızca galeri iptali yapılabilir.');
      setReputation(next, -2, 'Galeri rezervasyonu iptal etti');
      message = closeReservation(bike,branch,reason,next.day);
      break;
    }
    case 'apply-credit': {
      const meeting = activeMeeting(amount?.meetingId);
      if (meeting.kind !== 'sale' || !['listed', 'reserved'].includes(bike?.stage)) {
        throw new Error('Kredi başvurusu yalnızca satış görüşmesinde yapılabilir.');
      }
      const ctx=paymentContext(meeting,bike.reservation,amount.useTradeIn);
      if(!ctx.requested) throw new Error('Müşteri kredi talep etmiyor.');
      if(amount.downPayment>ctx.budget || amount.downPayment<ctx.deposit || round2(amount.downPayment)!==amount.downPayment)
        throw new Error('Peşinat kaporadan düşük veya nakit bütçeden yüksek olamaz.');
      const decision = evaluateCreditApplication({
        meeting:{...meeting,price:ctx.base},
        bike,
        bankId: amount?.bankId,
        downPayment: amount?.downPayment,
        termMonths: amount?.termMonths,
        economy: next.economy,
        day: next.day,
      });
      meeting.creditDecisions ??= {};
      meeting.creditDecisions[decision.bankId] = {
        approved: decision.approved,
        sealKey: decision.sealKey,
        rejectionCode: decision.rejectionCode ?? null,
        rejectionReason: decision.rejectionReason ?? null,
        downPayment: decision.downPayment,
        downRatio: decision.downRatio,
        termMonths: decision.termMonths,
        installmentRatio: decision.installmentRatio,
      };
      meeting.creditApplication = decision;
      if(!decision.approved && bike.reservation){
        message=closeReservation(bike,branch,'bank',next.day);
        break;
      }
      message = decision.approved
        ? `${decision.bankName} kredisi onaylandı (Aylık ${decision.monthlyPayment.toLocaleString('tr-TR')} TL).`
        : `${decision.bankName} kredi başvurusunu reddetti.`;
      break;
    }
    case 'sell': {
      const opts = amount && typeof amount === 'object' ? amount : { meetingId: amount };
      const meeting = activeMeeting(opts.meetingId);
      if (meeting.kind !== 'sale' || !['listed', 'reserved'].includes(bike?.stage)) {
        throw new Error('Bu teklif artık geçerli değil.');
      }
      if (bike.stage === 'reserved' && bike.reservation?.meetingId !== meeting.id) {
        throw new Error('Bu motosiklet başka bir müşteri adına rezerve edilmiş.');
      }
      const salePrice = bike.stage === 'reserved' ? bike.reservation.agreedPrice : meeting.price;
      const depositUsed = bike.stage === 'reserved' ? bike.reservation.deposit : 0;
      const useTradeIn = Boolean(opts.useTradeIn);
      const useCredit = Boolean(opts.useCredit);
      const ctx=paymentContext(meeting,bike.reservation,useTradeIn);
      const blocked=paymentBlock(meeting,bike.reservation,next.day,ctx,useCredit);
      if(blocked) throw new Error(blocked);
      let tradeInCredit = 0;
      let acquiredBike = null;
      if (useTradeIn) {
        const ti = meeting.tradeIn;
        if (!ti || ti.settled || !['open', 'agreed'].includes(ti.status)) {
          throw new Error('Geçerli bir takas teklifi bulunamadı.');
        }
        if (usedSlots(branch) > branchCapacity(branch)) {
          throw new Error('Şube garaj kapasitesi aşılmış durumda.');
        }
        tradeInCredit = round2(ti.agreedValue ?? ti.offeredValue);
        if(!validAmount(tradeInCredit)) throw new Error("Geçersiz takas bedeli.");
        const existingIds = new Set([
          ...next.listings.map(item => item.id),
          ...next.branches.flatMap(office => office.garage.map(item => item.id)),
        ]);
        let tradeId = ti.bike.id;
        if (existingIds.has(tradeId)) tradeId = `${ti.bike.id}:${next.day}:${branch.garage.length}`;
        const faults = (ti.bike.faults ?? []).slice();
        acquiredBike = {
          ...ti.bike,
          id: tradeId,
          price: ti.marketValue,
          spent: tradeInCredit,
          slot: bike.slot,
          province: branchProvince(branch),
          stockDay: next.day,
          stage: ti.appraisal ? (faults.length ? 'inspected' : 'ready') : 'unchecked',
          faults,
          damageHistory: (ti.bike.damageHistory ?? []).slice(),
          noticeCosts: { purchase: tradeInCredit, shipping: 0, inspection: 0, repair: 0 },
        };
      }

      let credit = null;
      if (useCredit) {
        credit = opts.bankId && meeting.creditApplication?.bankId !== opts.bankId
          ? null
          : meeting.creditApplication;
        if (!credit?.approved) throw new Error('Onaylanmış banka kredisi bulunamadı.');
      }
      const {immediateCash,bankPayout} = settlementAmounts(salePrice,tradeInCredit,depositUsed,credit);
      if (immediateCash < 0 && next.cash < -immediateCash) {
        throw new Error('Takas farkını ödemek için yeterli nakit yok.');
      }

      // Atomik garaj değişimi ve mükerrer satış koruması
      branch.garage = branch.garage.filter(item => item.id !== id);
      if (acquiredBike) {
        branch.garage.push(acquiredBike);
        meeting.tradeIn.settled = true;
        meeting.tradeIn.status = 'agreed';
      }
      if (depositUsed > 0) {
        next.depositLiabilities = decimal(Math.max(0, (next.depositLiabilities ?? 0) - depositUsed));
      }

      const saleId = `${meeting.id}:settled`;
      if (useTradeIn) {
        const grossCashIn = round2(Math.max(0, salePrice - depositUsed - bankPayout));
        if (grossCashIn > 0) earn(grossCashIn, `${bike.name} satışı`, branch, { category: 'sale', model: bike.name });
        if (tradeInCredit > 0) pay(tradeInCredit, `${acquiredBike.name} takas alımı`, branch, false, { category: 'purchase', model: acquiredBike.name });
      } else if (immediateCash > 0) {
        earn(immediateCash, `${bike.name} satışı`, branch, { category: 'sale', model: bike.name });
      }

      if (bankPayout > 0) {
        (next.pendingPayouts ??= []).push({
          id: `payout:${saleId}`,
          saleId,
          branchId: branch.id,
          bankId: credit.bankId,
          bankName: credit.bankName,
          bikeName: bike.name,
          amount: bankPayout,
          dueDay: next.day + (credit.settlementDays ?? 1),
          settled: false,
        });
        if ((credit.settlementDays ?? 1) === 0) settlePendingPayouts(next.day);
      }

      const complaint = buyerComplaint(bike,saleId,meeting.dialogue?.disclosed);
      const settlementSplit = depositUsed > 0 || bankPayout > 0 || useTradeIn;
      const totalCollected = round2(immediateCash + depositUsed + bankPayout + tradeInCredit);
      const creditDueDay = bankPayout > 0 ? next.day + (credit.settlementDays ?? 1) : null;
      const sale = {id:saleId,name:bike.name,day:next.day,handedOverDay:next.day,price:salePrice,spent:bike.spent,branchId:branch.id,
        totalCollected,
        ...(settlementSplit ? {settlementSplit:true} : {}),
        ...(depositUsed > 0 ? {depositUsed} : {}),
        ...(bankPayout > 0 ? {downPayment: round2(immediateCash + depositUsed)} : {}),
        ...(bankPayout > 0 ? {creditBank:credit.bankId, bankPayout, creditDueDay} : {}),
        ...(useTradeIn ? {tradeInBikeId:acquiredBike.id, tradeInCredit} : {}),
        ...(bike.listedDay===undefined ? {} : {daysListed:next.day-bike.listedDay}),
        ...(meeting.campaignId ? {campaignId:meeting.campaignId} : {}),
        ...(meeting.promotion ? {promotion:meeting.promotion} : {}),
        damageRecords:legacyDamageRecords(bike),disclosureMode:bike.disclosureMode ?? 'disclose',
        ...(bike.tradeStrategy ? {strategy:meeting.dialogue?.disclosed && isRisky(bike.tradeStrategy) ? 'damaged' : bike.tradeStrategy,
          customerId:meeting.profile.id,returning:meeting.returning ?? false,
          ...(meeting.referredBy ? {referredBy:meeting.referredBy} : {}),
          ...(meeting.tier ? {tier:meeting.tier} : {})} : {}),
        inspections:[...(bike.inspections ?? []),...(bike.garageInspection ? [bike.garageInspection] : [])]};
      if (complaint) {
        const {meetings,ask,nextVisit,reservation,...item} = bike;
        sale.complaint = {item,day:next.day+complaint.delay,
          due:now+complaint.delay*DAY_MS,refund:complaint.returnBike,requiresDecision:Boolean(bike.tradeStrategy)};
      }
      next.sales.unshift(sale);
      notify(next,'sale',now,{title:bike.name,branch:branch.name,sale:saleSnapshot(bike,salePrice,worker)});
      meeting.price = salePrice;
      finishTrade(next,meeting,bike,'sold',worker);
      next.trade.history[0].saleId = saleId;
      rememberSale(next,sale,meeting,bike,worker);
      updateCustomerOnSale(next.trade, sale, meeting, bike, next.trade.history[0].satisfaction ?? 75);
      if (next.trade.reviews?.length > 200) next.trade.reviews = next.trade.reviews.slice(0, 200);
      if (next.trade.history.length > 300) next.trade.history = next.trade.history.slice(0, 300);
      for (const other of bike.meetings.filter(isActive)) finishTrade(next,other,bike,'expired');
      delete bike.reservation;
      message = `${bike.name}, ${meeting.profile.name} adlı müşteriye satıldı.`;
      break;
    }
    case 'marketing-create': {
      if (!validCampaign(amount,next.branches)) throw new Error('Kampanya bilgilerini ve platformun asgari bütçesini kontrol edin.');
      const book=next.marketing ??= {sequence:0,campaigns:[]};
      if (book.campaigns.filter(plan=>['active','paused','funds'].includes(plan.status)).length>=12) {
        throw new Error('Aynı anda en fazla 12 açık kampanya olabilir.');
      }
      const {name,kind,channel,budget,days,branchId,city,category,minPrice,maxPrice,discount,model}=amount;
      if (kind==='offer' && channel==='model' && !next.branches.find(office=>office.id===branchId).garage.some(item=>item.id===model)) {
        throw new Error('Hedef motosiklet şube stoğunda bulunamadı.');
      }
      book.campaigns.push({name:name.trim(),kind,channel,days,branchId,city,category,minPrice,maxPrice,
        ...(kind==='ad'?{budget}:{discount,...(channel==='model'?{model}:{})}),id:++book.sequence,
        start:next.day+1,remaining:days,status:'active',daily:[]});
      message='Kampanya ertesi oyun günü başlayacak.';
      break;
    }
    case 'marketing-status': {
      const plan=next.marketing?.campaigns.find(entry=>entry.id===id);
      if (!plan || ['completed','ended'].includes(plan.status) || !['active','paused','ended'].includes(amount)
        || plan.status===amount || amount==='paused' && plan.status!=='active') throw new Error('Kampanya durumu değiştirilemedi.');
      plan.status=amount;
      message=amount==='active'?'Kampanya sürdürülecek.':amount==='paused'?'Kampanya duraklatıldı.':'Kampanya sonlandırıldı.';
      break;
    }
    case 'rent':
      if (bike?.stage !== 'ready' || !RENTAL_DAYS.includes(amount)) throw new Error('Geçerli süreyle satışa hazır bir motosiklet seçin.');
      const endDay = next.day+amount;
      if (next.clock && !(activePolicy(bike,'traffic',now)?.end>=gameTime(endDay))) {
        throw new Error('Kiralama boyunca geçerli trafik sigortası gerekiyor.');
      }
      bike.stage = 'rented';
      bike.rental = { endDay, days: amount, rate: rentalRate(bike),...(next.clock ? {roadRisk:true} : {}) };
      message = `${bike.name} ${amount} günlüğüne kiralandı.`;
      break;
    case 'open-office': {
      if (!provinceOf(amount?.province) || !Number.isInteger(amount.tier) || !BRANCH_TIERS[amount.tier]) {
        throw new Error('İl ve şube seviyesi seçin.');
      }
      const office = createOffice(next.branches.length+1,amount.province,amount.tier);
      pay(BRANCH_TIERS[amount.tier].cost,'Şube açılışı',office);
      next.branches.push(office);
      message = `${office.name} açıldı.`;
      break;
    }
    case 'upgrade-office': {
      const plan = nextBranchTier(branch);
      if (!plan) throw new Error('Şube en yüksek seviyede.');
      if (amount && typeof amount==='object' && (amount.capacity!==plan.capacity || amount.increase!==plan.increase)) {
        throw new Error('Garaj yükseltmesi değişti. Güncel önizlemeyi kontrol edin.');
      }
      pay(plan.increase,'Garaj geliştirme');
      branch.tier = plan.tier;
      message = `Şube ${plan.name} seviyesine yükseldi.`;
      break;
    }
    case 'hire-worker': {
      if (!Object.prototype.hasOwnProperty.call(STAFF_ROLES,amount) || workers(branch).length>=80) {
        throw new Error('Geçerli bir görev seçin veya personel sınırını kontrol edin.');
      }
      const assignedIds = new Set(next.branches.flatMap(b=>workers(b).map(w=>w.id)));
      do {
        next.employeeSequence = (next.employeeSequence ?? 0)+1;
        if (!Number.isSafeInteger(next.employeeSequence)) throw new Error('Personel kimliği geçersiz.');
      } while (assignedIds.has('P'+next.employeeSequence));
      (branch.workers ??= []).push(makeEmployee(`P${next.employeeSequence}`,amount));
      schedule(branch,next.day,next.cash);
      reconcileInspectionAssignments(branch);
      message = 'Personel işe alındı.';
      break;
    }
    case 'fire-worker':
    case 'train-worker':
    case 'transfer-worker': {
      const worker = workers(branch).find(item=>item.id===id);
      if (!worker || worker.travel || worker.training) throw new Error('Personel şu anda uygun değil.');
      if (action==='fire-worker') branch.workers = branch.workers.filter(item=>item!==worker);
      else if (action==='train-worker') {
        if (worker.skill===100 && worker.quality===100 && worker.speed===100) throw new Error('Personel eğitim sınırına ulaştı.');
        pay(TRAINING_COST,`${worker.name} eğitimi`,branch,false,{category:'training'});
        worker.training = now+TRAINING_TIME;
      } else {
        const office = next.branches.find(item=>item.id===amount && item.id!==branch.id);
        if (!office || workers(office).length>=80) throw new Error('Personel kabul edebilen bir hedef şube seçin.');
        const route = shippingQuote(branchProvince(branch),branchProvince(office));
        if (route.fee) pay(route.fee,`${worker.name} şube transferi`,branch,false,{category:'staff_transfer'});
        if (route.days) worker.travel = now+route.days*DAY_MS;
        branch.workers = branch.workers.filter(item=>item!==worker);
        (office.workers ??= []).push(worker);
      }
      schedule(branch,next.day,next.cash);
      reconcileInspectionAssignments(branch);
      if (action === 'transfer-worker') {
        const office = next.branches.find(item => item.id === amount && item.id !== branch.id);
        if (office) { schedule(office,next.day,next.cash); reconcileInspectionAssignments(office); }
      }
      message = action==='fire-worker' ? 'Personel işten çıkarıldı.' : action==='train-worker' ? 'Eğitim başladı.' : 'Personel transferi kaydedildi.';
      break;
    }
    case 'upgrade-workshop': {
      const opt = workshopUpgradeOption(branch, next.trade?.reputation ?? 0);
      if (!opt) throw new Error('Atölye zaten en yüksek seviyede.');
      // The original first upgrade had no payload. Replaying it cannot request level 3.
      if ((amount ?? 2) !== opt.level) throw new Error('Atölye seviyesi değişti.');
      if (!opt.eligible) throw new Error(opt.reasons[0] || 'Atölye yükseltme koşulları sağlanmıyor.');
      pay(opt.cost, `Atölye Seviye ${opt.level} yükseltme`, branch, false, { category: 'investment' });
      branch.workshopLevel = opt.level;
      schedule(branch,next.day,next.cash);
      message = `${branch.name} atölyesi Seviye ${opt.level} (${opt.lifts} lift) düzeyine yükseltildi.`;
      break;
    }
    case 'transfer-bike': {
      const office = next.branches.find(item=>item.id===(amount?.branchId??amount) && item.id!==branch.id);
      if (!office || !bike || !['unchecked','inspected','ready'].includes(bike.stage)) throw new Error('Bu motosiklet transfer edilemiyor.');
      if(amount?.action==='consume')transferEvent=applyDealer(next,office,amount,pay);
      if(usedSlots(office)>=branchCapacity(office))throw Error('Hedef şubenin garajı dolu.');
      const slot = Array.from({length:branchCapacity(office)},(_,i)=>i).find(i=>!office.garage.some(item=>item.slot===i));
      if (slot===undefined) throw new Error('Hedef şubenin garajı dolu.');
      const origin = branchProvince(branch);
      const destination = branchProvince(office);
      const route = shippingQuote(origin,destination);
      if (route.fee) vehiclePay(bike,'shipping',route.fee,'Şubeler arası nakliye',office);
      bike.spent = decimal(bike.spent+route.fee);
      appendBikeCost(bike,'shipping',route.fee);
      if (!route.days) notify(next,'delivery',now,{title:bike.name,branch:office.name});
      bike.slot = slot;
      if (route.days) {
        bike.shipping = {...route,origin,destination,arrivalDay:next.day+route.days,arrivalMs:now+route.days*DAY_MS,acquiredStage:bike.stage};
        bike.stage = 'shipping';
      }
      branch.garage = branch.garage.filter(item=>item!==bike);
      if (next.trade?.followUps?.length) {
        next.trade.followUps = next.trade.followUps.filter(item=>item.bikeId!==bike.id);
      }
      markToMarket(bike,next.economy,destination);
      office.garage.push(bike);
      message = 'Transfer kaydedildi ve hedef bölme ayrıldı.';
      break;
    }
    case 'internal-inspect': {
      if (!bike || !['unchecked', 'inspected', 'ready'].includes(bike.stage)) {
        throw new Error('Motosiklet ekspertiz için uygun durumda değil.');
      }
      const lvl = workshopLevel(branch);
      const defaultPkg = lvl >= 3 ? 'full' : lvl >= 2 ? 'detailed' : 'basic';
      const pkgId = typeof amount === 'string' ? amount : defaultPkg;
      const plan = Object.prototype.hasOwnProperty.call(PACKAGES, pkgId) ? PACKAGES[pkgId] : null;
      if (!plan) throw new Error('Geçersiz ekspertiz paketi.');
      if (lvl < plan.minWorkshopLevel) {
        throw new Error(`${plan.label} şirket içi ekspertiz için en az Seviye ${plan.minWorkshopLevel} atölye gerekiyor.`);
      }
      if (!availableInspectors(branch).length) {
        throw new Error('Motosiklet ve uygun şirket içi personel gerekiyor.');
      }
      const cost = plan.internalCost ?? 0;
      if (cost) vehiclePay(bike, 'inspection', cost, `${plan.label} şirket içi ekspertiz`);
      bike.spent = decimal(bike.spent + cost);
      if (cost) appendBikeCost(bike, 'inspection', cost);
      next.repairOrder = (next.repairOrder ?? 0) + 1;
      const totalWork = jobWork(plan.hours);
      bike.internalJob = {
        package: pkgId,
        remaining: totalWork,
        totalWork,
        order: next.repairOrder,
        cost,
        weightedAccuracySum: 0,
        totalWorkDone: 0,
        inspectorIds: [],
      };
      bike.stage = 'internalInspection';
      reconcileInspectionAssignments(branch);
      message = `${plan.label} şirket içi ekspertiz iş sırasına alındı.`;
      break;
    }
    case 'internal-repair': {
      const kind = 'internalRepair';
      if (bike?.stage!=='inspected' || !workshopRate(branch,kind)) {
        throw new Error('Motosiklet ve uygun şirket içi personel gerekiyor.');
      }
      const knownBike = visibleListing(bike);
      const quote = repairQuote(knownBike, amount ?? 'oem');
      if (!quote.hours) throw new Error('Onarılacak parça yok.');
      const cost = quote.partsCost;
      if (cost) vehiclePay(bike,'repair',cost,'Şirket içi tamir parçaları');
      bike.spent = decimal(bike.spent + cost);
      appendBikeCost(bike,'repair',cost);
      next.repairOrder = (next.repairOrder ?? 0)+1;
      bike.internalJob = {
        queuedDay:next.day, remaining: jobWork(quote.hours),
        order: next.repairOrder,
        cost,
        partsCost: quote.partsCost,
        laborValue: quote.laborValue,
        partSelections: quote.partSelections,
        failureRisk: quote.failureRisk,
        warrantyDays: quote.warrantyDays,
        durabilityDays: quote.durabilityDays,
      };
      bike.stage = kind;
      schedule(branch,next.day,next.cash);
      message = 'Motosiklet iş sırasına alındı.';
      break;
    }
    case 'pause-bike-automation':
      if (!bike) throw new Error('Motosiklet bulunamadı.');
      bike.autoPaused = !bike.autoPaused;
      message = bike.autoPaused ? 'Motosiklet manuel yönetime alındı.' : 'Motosiklet otomasyona açıldı.';
      break;
    case 'set-automation':
      if (!validAutomation(amount) || Object.keys(AUTO_STEPS).some(step=>stepEnabled(amount,step)) && !hasManager(branch)) {
        throw new Error('Ayarları kontrol edin. Otomasyon için görevde bir müdür gerekiyor.');
      }
      branch.automation = {...amount};
      message = 'Müdürün işlem sınırları kaydedildi.';
      break;
    case 'hire':
      if (!validMoney(operatingCost({ staff: branch.staff + 1 }))) throw new Error('Personel sınırı aşıldı.');
      branch.staff += 1;
      message = `${branch.name} için bir usta işe alındı.`;
      break;
    case 'fire':
      if (!branch.staff) throw new Error('Bu şubede çalışan usta yok.');
      branch.staff -= 1;
      message = 'Bir usta işten çıkarıldı.';
      break;
    case 'upgrade': {
      if(branch.tier!==undefined)throw Error('Şube yükseltmesini kullanın.');
      const upgrade = GARAGE_LEVELS[branch.level];
      if (!upgrade) throw new Error('Garaj en yüksek seviyede.');
      pay(upgrade.cost, 'Garaj geliştirme');
      branch.level += 1;
      message = `Garaj kapasitesi ${upgrade.capacity} motosiklete çıktı.`;
      break;
    }
    case 'open-branch': {
      const office = createBranch(next.branches.length + 1);
      pay(BRANCH_COST, 'Şube açılışı', office);
      next.branches.push(office);
      message = `${office.name} açıldı.`;
      break;
    }
    case 'acquire-rival': {
      const company=next.competition?.companies.find(item=>String(item.id)===String(id));
      if(!company || amount?.confirmed!==true || !validAmount(amount.price) || !Number.isSafeInteger(amount.price) || amount.price>1e9)
        throw new Error('Onaylı ve geçerli bir devralma teklifi gerekli.');
      const quote=rivalOffer(company,amount.price);
      if(amount.stamp!==next.competition.day)throw new Error('Değerleme değişti. Teklifi tekrar açın.');
      if(!quote.accepted)throw new Error('Şirket yönetimi teklifi reddetti.');
      if(next.cash<quote.total)throw new Error('Devralma bedeli için yeterli nakit yok.');
      const basis=Math.max(0,quote.total-company.cash+company.debt);
      const offices=company.branches.map((source,index)=>{
        const office=createOffice(next.branches.length+index+1,source.province,source.tier);
        office.workers=rivalRoles(source).map((role,index)=>
          makeEmployee(`r${company.id}-${source.id}-${index}`,role));
        office.garage=company.stock.filter(item=>item.branch===source.id).map((item,slot)=>
          inheritedStock(item,next.day,source.province,
            Math.round(basis*item.value/Math.max(1,quote.assets+quote.stock)),slot));
        return office;
      });
      next.cash=decimal(next.cash-quote.total+company.cash);
      next.debt=decimal(next.debt+company.debt);
      next.branches.push(...offices);
      record('expense',quote.total,`${company.name} şirket devralması`,null,{category:'company_investment'});
      if(company.cash)record('income',company.cash,'Devralınan kasa',null,{category:'takeover_cash'});
      removeAcquired(next.competition,company,quote,offices);
      notify(next,'competition',now,{title:'Şirket devralındı',body:`${company.name} · ${offices.length} şube`});
      message=`${company.name} devralındı.`;
      break;
    }
    case 'borrow':
      if (!validAmount(amount) || risk(next).late || amount > decimal(Math.min(LOAN_LIMIT,2000000-risk(next).debt) - next.debt)) throw new Error('Borç tutarı kredi limitini aşıyor veya geçersiz.');
      next.debt = decimal(next.debt + amount);
      next.cash = decimal(next.cash + amount);
      record('loan', amount, 'Alınan borç', null);
      message = 'Borç nakit kasaya eklendi.';
      break;
    case 'repay':
      if (!validAmount(amount) || amount > next.debt || amount > next.cash) throw new Error('Geçerli bir ödeme tutarı girin.');
      next.debt = decimal(next.debt - amount);
      next.cash = decimal(next.cash - amount);
      record('repayment', amount, 'Borç ödemesi', null);
      message = 'Borç ödemesi yapıldı.';
      break;
    case 'advance': {
      if (next.clock && next.clock.offset !== DAY_MS) throw new Error('Gün henüz tamamlanmadı.');
      const tomorrow = next.day + 1;
      let completed = 0;
      let returned = 0;
      let accidents = 0;
      const delivered = deliver(next,gameTime(tomorrow));
      settlePendingPayouts(tomorrow);
      for (const office of next.branches) {
        for (const item of office.garage) {
          const r=item.reservation;
          if(item.stage!=='reserved' || !r) continue;
          if(tomorrow>r.expiresDay){
            closeReservation(item,office,'expired',tomorrow);
            continue;
          }
          if(r.returnedDay || r.extensionRequested || tomorrow<(r.returnDay??r.expiresDay)) continue;
          const event=r.returnDay==null?'return':reservationEvent(r);
          if(event==='customer'){
            closeReservation(item,office,event,tomorrow);
            continue;
          }
          if(event==='extension') r.extensionRequested=true;
          else r.returnedDay=tomorrow;
          const title=r.customerName+(r.extensionRequested?' ek süre istiyor':' satın almak için geri döndü');
          notify(next,'sale',gameTime(tomorrow),{title:item.name+' · '+title,branch:office.name});
        }
      }
      let visits = 0;
      // Today's rentals are earned before any branch settles its mandatory expenses.
      for (const office of next.branches) {
        for (const item of office.garage) {
          if (item.stage !== 'rented') continue;
          earn(item.rental.rate, `${item.name} kira geliri`, office);
          const {rental} = item;
          if (rental.roadRisk && recordAccident(item,office,gameTime(tomorrow)-1,'rental')) {
            item.km += (rental.days-(rental.endDay-tomorrow))*85;
            accidents++;
            continue;
          }
          if (item.rental.endDay === tomorrow) {
            item.km += item.rental.days * 85;
            item.condition = Math.max(25, item.condition - item.rental.days);
            delete item.rental;
            item.stage = 'ready';
            returned += 1;
          }
        }
      }
      for (const office of next.branches) {
        pay(DAILY_OVERHEAD, 'Günlük işletme gideri', office, true);
        if (office.staff) pay(office.staff * DAILY_WAGE, 'Usta maaşları', office, true);
        for (const worker of workers(office)) {
          pay(STAFF_ROLES[worker.role].wage,`${worker.name} · ${STAFF_ROLES[worker.role].name} maaşı`,office,true,{category:'wages',
            serviceShare:Math.round(100*STAFF_ROLES[worker.role].wage*Math.min(1,Math.max(0,Number(worker.serviceMs)||0)/DAY_MS))});
          delete worker.serviceMs;
        }
        if (!next.clock) completed += workInternal(next,office,DAY_MS,next.day,gameTime(tomorrow)).completed;
        if (!next.clock) completed += workRepairs(next,office,tomorrow,repairCapacity(office)*HOUR_MS,gameTime(tomorrow));
        else {
          completed += workRepairs(next,office,tomorrow,0,gameTime(tomorrow));
          delete office.workMs;
        }

      }
      const complaints = next.clock ? 0 : settleComplaints(gameTime(tomorrow));
      next.financeSnapshots ??= [];
      next.financeSnapshots.push({day:next.day,cash:next.cash,netWorth:assets(next).net});
      next.day = tomorrow;
      monitorDealer(next);
      settleBrands(next);
      for(const b of next.branches){serviceDay(b,tomorrow);manufacturerDay(next,b);}
      if (next.clock) next.clock.offset = 0;
      next.listings = next.listings.filter(item=>{
        const reports = item.inspections ?? [];
        if (isActive(item.seller) || reports.some(report=>!report.closed &&
          (item.inspectionResumedDay===tomorrow-1 || !report.result || report.completedDay+1>=tomorrow))) return true;
        if (reports.length) {
          const resumable = reports.some(report=>!report.closed && report.result) && !item.seller;
          (next.inspectionArchive ??= []).unshift({name:item.name,id:item.id,day:tomorrow-1,
            reports,...(resumable ? {listing:{...item,inspections:undefined}} : {})});
          const ids = new Set(reports.map(report=>report.id));
          for (let i = 0; i < next.ledger.length; i++) if (ids.has(next.ledger[i].inspectionId) && next.ledger[i].allocation==='pending') {
            next.ledger[i] = { ...next.ledger[i], allocation: 'operating', recognizedDay: tomorrow-1 };
          }
        }
        return false;
      });
      // Generate and record the same observable market on every elapsed day, online or offline.
      replenishMarket(next,tomorrow);
      next.competition ??= createCompetition(tomorrow-1,next.economy);
      const rivalMarket=next.competition;
      const oldRank=rivalMarket.rank;
      const oldCityRank=rivalMarket.cityRank;
      const plans=next.marketing?.campaigns ?? [];
      const pressure=marketingPressure(plans,rivalMarket.marketingDay===tomorrow-1?rivalMarket.adPressure:null,tomorrow-1);
      advanceCompetition(rivalMarket,tomorrow,next.economy,next.sales,next.branches.length,undefined,
        next.competition.adsDisabled ? undefined : {pressure});
      const worth=assets(next).net;
      rivalMarket.rank=1+rivalMarket.companies.filter(company=>company.bookValue>worth).length;
      const headquarters=branchProvince(next.branches[0]);
      const regionalWorth=regionalPlayerValue(next,headquarters);
      rivalMarket.cityRank=1+rivalMarket.companies.filter(company=>company.branches.some(office=>office.province===headquarters)
        && regionalRivalValue(company,headquarters)>regionalWorth).length;
      if(tomorrow%7===0 && (rivalMarket.rank<oldRank || rivalMarket.cityRank<oldCityRank)) {
        const text=rivalMarket.rank<oldRank?`Türkiye sıralamasında ${rivalMarket.rank}. sıraya yükseldiniz.`
          : `${provinceName(headquarters)} sıralamasında ${rivalMarket.cityRank}. sıraya yükseldiniz.`;
        rivalMarket.news.push({day:tomorrow,id:null,type:'rank',text});
        if(rivalMarket.news.length>45)rivalMarket.news.shift();
      }
      const latest=rivalMarket.news.at(-1);
      if(latest?.day===tomorrow && tomorrow-(rivalMarket.lastNotice??0)>=4) {
        notify(next,'competition',gameTime(tomorrow),{title:'Rekabet haberi',body:latest.text});
        rivalMarket.lastNotice=tomorrow;
      }

      const offers=plans.filter(plan=>plan.kind==='offer' && plan.status==='active' && tomorrow>=plan.start);
      const campaignReserve=plans.some(plan=>plan.kind==='ad' && plan.status==='active')
        ? next.branches.reduce((sum,office)=>sum+operatingCost(office),0)+next.debt*.001 : 0;
      function acceptCustomer(office,item,meeting,city=branchProvince(office)) {
        const activeSat = next.trade.history.filter(row=>row.satisfaction!==null).map(row=>row.satisfaction);
        const archivedOldest = next.archiveSummary?.oldestSatisfactions ?? [];
        const satSample = archivedOldest.length >= 10
          ? archivedOldest.slice(-10)
          : [...activeSat, ...archivedOldest].slice(-10);
        return !competitiveChoice(rivalMarket,meeting,item,city,next.trade.reputation,
          {protected:totalSalesRecords(next)<6 && next.branches.length===1,stock:office.garage.length,
            service:office.staff+workers(office).length,
            satisfaction:satSample.reduce((total,val,_,all)=>total+val/all.length,0)||65});
      }
      const spentByCity=new Map();
      for (const item of next.listings) if (!item.id.startsWith(`${tomorrow}-`)) markToMarket(item,next.economy);
      for (const office of next.branches) {
        for (const item of office.garage) markToMarket(item,next.economy,branchProvince(office));
        for (const item of office.garage) {
          if (item.stage !== 'listed') continue;
          for (const meeting of item.meetings.filter(isActive)) {
            if (!meeting.held && (!meeting.round || meeting.staffHandled) && meeting.status !== 'agreed' && tomorrow - meeting.day >= 3) finishTrade(next,meeting,item,'expired');
          }
          item.meetings = item.meetings.filter(isActive);
          const accept=meeting=>acceptCustomer(office,item,meeting);
          const arrivalContext = {branchId:office.id,province:branchProvince(office),
            season:next.economy?.macro?.season,regime:next.economy?.macro?.regime,competition:next.competition};
          visits += arrive(item,tomorrow,next.trade.reputation,roadValue(visibleListing(item)),next.trade,accept,
            plans.length ? meeting=>applyPromotion(meeting,item,promotionFor(offers,item,tomorrow,meeting,branchProvince(office))) : undefined,
            arrivalContext);
        }
        const dailyPlans=plans.filter(plan=>plan.kind==='ad' && plan.branchId===office.id && plan.status==='active');
        if (!dailyPlans.length) continue;
        const stock=office.garage.filter(item=>item.stage==='listed').map(item=>({...item,marketValue:roadValue(visibleListing(item))}));
        const byId=new Map(office.garage.map(item=>[item.id,item]));
        const staff=availableStaff(office).filter(worker=>worker.role==='sales').length;
        const used=new Set();
        let branchLeads=0;
        const limit=Math.min(8,1+staff*2);
        for (const plan of dailyPlans) {
          const funded=chargeCampaign(plan,tomorrow,cost=>{
            if (next.cash-cost<campaignReserve) return false;
            pay(cost,`${plan.name} · reklam`,office,false,{category:'advertising',campaignId:plan.id});
            return true;
          },{stock,province:branchProvince(office),reputation:next.trade.reputation,staff,pressure:pressure.get(plan.city),already:spentByCity.get(plan.city)});
          if (!funded) continue;
          spentByCity.set(plan.city,(spentByCity.get(plan.city) ?? 0)+plan.budget);
          for (const placed of campaignStock(plan,stock,tomorrow,funded.estimate,'player',used)) {
            if (branchLeads>=limit) break;
            used.add(placed.id);
            const item=byId.get(placed.id);
            const adContext = {branchId:office.id,province:plan.city ?? branchProvince(office),
              season:next.economy?.macro?.season,regime:next.economy?.macro?.regime,competition:next.competition,channel:plan.channel};
            const accepted=advertisedArrival(item,tomorrow,next.trade.reputation,placed.marketValue,next.trade,plan.id,
              meeting=>acceptCustomer(office,item,meeting,plan.city),meeting=>{
                meeting.campaignId=plan.id;
                applyPromotion(meeting,item,promotionFor(offers,item,tomorrow,meeting,plan.city));
              },adContext);
            if (accepted) {funded.row[3]++;branchLeads++;visits++;}
          }
        }
      }
      for (const plan of offers) if (!--plan.remaining) plan.status='completed';
      automate(next);
      if (!validMoney(next.cash) || !validMoney(next.debt)) throw new Error('Nakit veya borç sınırı aşıldı.');
      return {state:next,completed,returned,delivered,visits,accidents,complaints,
        message:`Gün kapandı · ${completed} tamir tamamlandı · ${returned} kiralık motosiklet döndü · ${delivered} nakliye teslim edildi · ${visits} müşteri geldi.`};
    }
    default:
      throw new Error('Geçersiz işlem.');
  }
  if (!validMoney(next.cash) || !validMoney(next.debt)) throw new Error('Nakit veya borç sınırı aşıldı.');
  return { state: next, message, ...(transferEvent?{event:transferEvent}:{}) };
}

function automate(state,{daily=true,refillBranch}={}) {
  for (const branch of state.branches) {
    const config = branch.automation;
    const manager = bestStaff(branch,'manager');
    if (!config || daily && branch.lastAutomationDay===state.day || refillBranch!==undefined && branch.id!==refillBranch) continue;
    if (!Object.keys(AUTO_STEPS).some(step=>stepEnabled(config,step))) continue;
    const time = gameTime(state.day,state.clock?.offset);
    const report = branch.autoReport ??= {history:[],rejections:[],rejectionCounts:{}};
    if (!manager) {
      const warning = 'Görevde müdür yok';
      if (report.noticeWarning!==warning) notify(state,'automation',time,{title:warning,branch:branch.name});
      report.noticeWarning = warning;
      continue;
    }
    const statuses = new Set();
    let performed = false;
    const reserve = config.reserve ?? 0;
    const run = (step,action,bike,worker,arg)=>{
      applyAction(state,action,bike.id,arg,branch.id,worker);
      report.history.unshift({day:state.day,time,step,id:bike.id,name:bike.name,worker:worker.name});
      report.history.length = Math.min(report.history.length,40);
      performed = true;
    };
    const inspector = bestStaff(branch,'inspector');
    const master = bestStaff(branch,'master');
    const advisor = bestStaff(branch,'sales');
    for (const bike of [...branch.garage]) {
      if (bike.autoPaused) continue;
      if (bike.stage==='unchecked' && stepEnabled(config,'inspect')) {
        if (inspector) run('inspect','internal-inspect',bike,inspector);
        else statuses.add('Ekspertiz uzmanı bekleniyor');
      }
      const knownBikeFaults = visibleListing(bike).faults;
      if (bike.stage==='inspected' && knownBikeFaults.length && stepEnabled(config,'repair')) {
        const partSel = resolveAutomationPartTier(config, visibleListing(bike), state.cash, reserve);
        const q = repairQuote(visibleListing(bike), partSel);
        if (!master) statuses.add('Usta bekleniyor');
        else if (state.cash - q.partsCost < reserve) statuses.add('Tamir için nakit rezervi korunuyor');
        else run('repair','internal-repair',bike,master,partSel);
      }
      if (bike.stage==='ready' && !knownBikeFaults.length && stepEnabled(config,'list')) {
        if (!advisor) statuses.add('Satış danışmanı bekleniyor');
        else run('list','list-strategy',bike,advisor,{strategy:hasDocuments(bike) ? 'documented' : 'repaired',
          price:managedAsking(visibleListing(bike),config.minProfit,state.day)});
      }
      if (!daily || bike.stage!=='listed' || knownBikeFaults.length || bike.disclosureMode!=='disclose' || isRisky(bike.tradeStrategy)) continue;
      if (!stepEnabled(config,'negotiate') && !stepEnabled(config,'sell')) continue;
      if (!advisor) { statuses.add('Satış danışmanı bekleniyor'); continue; }
      const age = state.day-(bike.listedDay ?? state.day);
      if (bike.managedAsking && stepEnabled(config,'list') && age>=5 && age%5===0 && !bike.meetings.some(meeting=>isActive(meeting) && meeting.held)) {
        bike.ask = managedAsking(visibleListing(bike),config.minProfit,state.day,true);
      }
      const target = bike.spent+config.minProfit;
      const canAutoCashSell = m => !paymentContext(m).shortfall && m.creditRequest?.preference !== 'preferred' && !m.depositOffer;
      const offer = managedOffer(bike.meetings.filter(canAutoCashSell),target);
      if (!offer) { statuses.add('Uygun müşteri bekleniyor'); continue; }
      const question = buyerQuestion(offer);
      if (stepEnabled(config,'negotiate') && question) {
        offer.staffHandled = true;
        run('negotiate','answer-buyer',bike,advisor,{meetingId:offer.id,topic:question,
          choice:hasDocuments(bike) ? 'document' : 'disclose'});
      }
      if (stepEnabled(config,'negotiate') && shouldNegotiate(offer,target,staffQuality(advisor))) {
        offer.staffHandled = true;
        run('negotiate','negotiate',bike,advisor,offer.id);
      }
      if (stepEnabled(config,'sell') && isActive(offer)) {
        if (visibleListing(bike).damageHistory?.length && question && !offer.dialogue?.disclosed) statuses.add('Hasar geçmişi açıklaması bekleniyor');
        else if (!canAutoCashSell(offer)) statuses.add(paymentContext(offer).shortfall ? 'Nakit yetersiz' : 'Müşteri ödeme tercihi bekliyor');
        else if (offer.price>=target) run('sell','sell',bike,advisor,offer.id);
        else statuses.add('Asgari satış kârına ulaşılmadı');
      }
    }
    if (daily) branch.lastAutomationDay = state.day;
    if ((daily || refillBranch===branch.id) && stepEnabled(config,'buy')) {
      // A legacy same-day scan has no durable spend counter. Start on the following day.
      if(!daily && branch.lastAutomationDay===state.day && branch.autoBuyBudget?.day!==state.day)continue;
      if(!daily && usedSlots(branch)>=branchCapacity(branch))continue;
      const buying=branch.autoBuyBudget?.day===state.day
        ? branch.autoBuyBudget : (branch.autoBuyBudget={day:state.day,committed:0});
      let budget = Math.max(0,config.budget-buying.committed);
      const {candidates,rejected} = rankMarket(state.listings,config,item=>purchaseForecast(item,item.price,branchProvince(branch),state.economy),
        inspector && stepEnabled(config,'inspect'),manager);
      let bought = 0;
      const addRejection = (item,reason)=>rejected.push({id:item.id,name:item.name,reason});
      for (const {item,total} of candidates) {
        if (usedSlots(branch)>=branchCapacity(branch)) addRejection(item,'Garaj kapasitesi dolu');
        else if (total>budget) addRejection(item,'Günlük alım bütçesi');
        else if (total>state.cash-reserve) addRejection(item,'Nakit rezervi');
        else {
          run('buy','buy',item,manager);
          budget = decimal(budget-total);
          buying.committed = decimal(buying.committed+total);
          bought++;
          const bike = branch.garage.find(entry=>entry.id===item.id);
          if (bike.stage==='unchecked' && stepEnabled(config,'inspect') && inspector) run('inspect','internal-inspect',bike,inspector);
        }
      }
      const counts = {};
      for (const {reason} of rejected) counts[reason] = (counts[reason] ?? 0)+1;
      // Keep rejection totals for the entire market with readable examples per cause.
      const sampled = {};
      report.rejections = rejected.filter(({reason})=>(sampled[reason]=(sampled[reason] ?? 0)+1)<=3);
      report.rejectionCounts = counts;
      if (!bought) statuses.add(usedSlots(branch)>=branchCapacity(branch) ? 'Garaj kapasitesi dolu'
        : counts['Nakit rezervi'] ? 'Nakit rezervi korunuyor'
        : counts['Günlük alım bütçesi'] ? 'Günlük alım bütçesi yetersiz' : 'Kurallara uyan ilan bulunamadı');
    }
    report.status = [...statuses].join(' · ') || (performed ? 'Otomatik işlem tamamlandı' : 'Uygun iş bekleniyor');
    const warning = [...statuses].filter(status=>status!=='Uygun müşteri bekleniyor').join(' · ');
    if (warning && warning!==report.noticeWarning) notify(state,'automation',time,{title:warning,branch:branch.name});
    report.noticeWarning = warning;
  }
}

function repairKnown(bike,day,codes,options){
  const history=historicalIssues(bike);
  const visible={...visibleListing(bike),faults:codes};
  completeRepair(visible,day,options);
  bike.faults=codes;
  completeRepair(bike,day,options);
  bike.damageHistory=history;
  bike.lastRepair=visible.lastRepair;
  if(bike.disclosure)bike.disclosure={...bike.disclosure,condition:visible.condition};
}

function workInternal(state,branch,elapsed,day,time) {
  const results = {completed:0,inspected:0};
  if (!allJobs(branch).some(pending) && !branch.garage.some(item => item.stage === 'internalInspection' || item.stage === 'internalRepair')) {
    return results;
  }
  // Snapshot the assignment for this clock slice before completed inspections release lifts.
  let initialPlan=schedule(branch,day,state.cash);
  let inspLeft = Math.max(0, elapsed);
  while (inspLeft > 0) {
    const inspectorsById = new Map(availableInspectors(branch).map(w => [w.id, w]));
    const activeInsp = branch.garage
      .filter(item => item.stage === 'internalInspection' && item.internalJob?.inspectorId && item.internalJob.remaining > 0)
      .map(item => {
        const inspector = inspectorsById.get(item.internalJob.inspectorId);
        return { item, inspector, rate: inspector ? workerRate(inspector) : 0 };
      })
      .filter(entry => entry.rate > 0)
      .sort((a, b) => (a.item.internalJob.order ?? 0) - (b.item.internalJob.order ?? 0));
    if (!activeInsp.length) break;

    let minFinish = Infinity;
    for (const entry of activeInsp) {
      minFinish = Math.min(minFinish, Math.ceil(entry.item.internalJob.remaining / entry.rate));
    }
    const dt = Math.min(inspLeft, Math.max(1, minFinish));
    inspLeft -= dt;

    const finishedInsp = [];
    for (const entry of activeInsp) {
      const job = entry.item.internalJob;
      const workDone = Math.min(job.remaining, dt * entry.rate);
      const acc = staffInspectionBase(entry.inspector);
      job.weightedAccuracySum = (job.weightedAccuracySum ?? 0) + workDone * acc;
      job.totalWorkDone = (job.totalWorkDone ?? 0) + workDone;
      if (!Array.isArray(job.inspectorIds)) job.inspectorIds = [];
      if (!job.inspectorIds.includes(entry.inspector.id)) job.inspectorIds.push(entry.inspector.id);
      job.lastInspectorName = entry.inspector.name;
      job.remaining = Math.max(0, job.remaining - workDone);
      if (job.remaining <= 0) finishedInsp.push(entry);
    }
    if (!finishedInsp.length) continue;

    finishedInsp.sort((a, b) => (a.item.internalJob.order ?? 0) - (b.item.internalJob.order ?? 0));
    for (const { item, inspector } of finishedInsp) {
      if (item.stage !== 'internalInspection' || !item.internalJob) continue;
      const job = item.internalJob;
      const pkgId = job.package ?? 'full';
      const baseAccuracy = job.totalWorkDone > 0
        ? job.weightedAccuracySum / job.totalWorkDone
        : staffInspectionBase(inspector);
      const result = examine(item, pkgId, {
        source: 'internal',
        baseAccuracy,
        priorVerified: verifiedFindings(item),
      });
      const report = {
        id: `${item.id}:int:${day}:${job.order}`,
        package: pkgId,
        title: `${PACKAGES[pkgId].label} şirket içi ekspertiz`,
        source: 'internal',
        result,
        completedDay: day,
        inspectorId: inspector?.id ?? job.inspectorId ?? null,
        inspectorName: inspector?.name ?? job.lastInspectorName ?? null,
        inspectorIds: job.inspectorIds?.length ? job.inspectorIds : (inspector ? [inspector.id] : []),
        effectiveAccuracy: Math.round(baseAccuracy * 1000) / 1000,
        faultRevision: item.faultRevision ?? 0,
        ...(item.faultGeneration ? { faultGeneration: { ...item.faultGeneration } } : {}),
      };
      recordInspectionArchive(item, report, day);
      const knownFaults = visibleListing(item).faults;
      item.stage = knownFaults.length ? 'inspected' : 'ready';
      results.inspected++;
      notify(state, 'inspection', time, { title: item.name, branch: branch.name });
      delete item.internalJob;
    }
    reconcileInspectionAssignments(branch);
  }

  // 2. Paralel lift onarımları (her lift yalnızca kendi atanan ekibinin hızıyla ilerler)
  let left = Math.max(0,elapsed);
  while (left>0) {
    const plan=initialPlan??schedule(branch,day,state.cash);
    initialPlan=null;
    const customers=plan.filter(r=>r.kind!=='internal'&&r.rate);
    const active = branch.garage
      .filter(item=>item.stage==='internalRepair' && item.internalJob?.liftNo && item.internalJob?.leadWorkerId && item.internalJob.remaining>0)
      .map(item=>({item,rate:repairTeamRate(branch,visibleListing(item))}))
      .filter(entry=>entry.rate>0)
      .sort((a,b)=>(a.item.internalJob.liftNo-b.item.internalJob.liftNo) || (a.item.internalJob.order-b.item.internalJob.order));
    if (!active.length && !customers.length) break;
    let minFinish = Infinity;
    for(const r of customers){
      const job=allJobs(branch).find(j=>j.id===r.id);
      minFinish=Math.min(minFinish,Math.ceil(job.remaining/r.rate));
    }
    for (const entry of active) {
      minFinish = Math.min(minFinish, Math.ceil(entry.item.internalJob.remaining/entry.rate));
    }
    const dt = Math.min(left, Math.max(1, minFinish));
    left -= dt;
    for(const job of moveService(state,branch,dt,plan)){
      results.completed++;
      notify(state,'repair',time,{title:job.bike.name+(job.claim||job.covered?' · Garanti tamamlandı':' · Teslim bekliyor'),branch:branch.name});
    }

    const finished = [];
    for (const entry of active) {
      entry.item.internalJob.remaining = Math.max(0, entry.item.internalJob.remaining - dt*entry.rate);
      if (entry.item.internalJob.remaining <= 0) finished.push(entry.item);
    }
    if (!finished.length) continue;

    // Deterministik sırayla (liftNo, order) ve yalnızca bir kez tamamla
    finished.sort((a,b)=>(a.internalJob.liftNo-b.internalJob.liftNo) || (a.internalJob.order-b.internalJob.order));
    const staffNow = availableStaff(branch);
    for (const item of finished) {
      if (item.stage !== 'internalRepair' || !item.internalJob) continue;
      if(item.factoryId){
        if(!item.pdi||item.pdi.completedAt!=null)throw Error('Geçersiz PDI iş emri.');
        item.pdi={...item.pdi,completedAt:time-left};
        delete item.internalJob;
        item.stage='pdi';
        results.completed++;
        notify(state,'repair',time-left,{title:item.name+' · PDI tamamlandı',branch:branch.name});
        continue;
      }
      const lead = staffNow.find(person=>person.id===item.internalJob.leadWorkerId && person.role==='master');
      const masters = lead ? [lead] : staffNow.filter(person=>person.role==='master');
      const quality = masters.length ? Math.max(...masters.map(person=>person.quality)) : 50;
      const partSelections = item.internalJob.partSelections ?? {};
      item.damageRecords = legacyDamageRecords(item);
      for (const record of item.damageRecords) {
        if (!record.method && record.codes.some(c=>visibleListing(item).faults.includes(c))) {
          record.method = 'private';
          record.source = 'private';
          record.repairedDay = day;
          let maxLossMult = 1;
          for (const c of record.codes) {
            const tier = partSelections[c] ?? 'oem';
            const lm = PART_TIERS[tier]?.lossMult ?? 1;
            if (lm > maxLossMult) maxLossMult = lm;
          }
          record.lossFactor = item.internalJob.partSelections
            ? Math.max(record.lossFactor ?? 1, maxLossMult)
            : Number((1 - quality * 0.002).toFixed(4));
        }
      }
      const knownForRepair = visibleListing(item);
      const repairedCodes = item.internalJob.partSelections
        ? Object.keys(item.internalJob.partSelections)
        : [...knownForRepair.faults];
      const undetectedHidden = item.faults.filter(c => !repairedCodes.includes(c));
      repairKnown(item,day,repairedCodes,{partSelections});
      if (undetectedHidden.length) item.faults = undetectedHidden;
      markRepairedInArchive(item, repairedCodes, day);
      item.lastRepair.cost = item.internalJob.cost;
      item.lastRepair.partsCost = item.internalJob.partsCost ?? item.internalJob.cost;
      item.lastRepair.laborCost = 0;
      item.lastRepair.laborValue = item.internalJob.laborValue ?? 0;
      if (item.internalJob.partSelections) {
        item.lastRepair.partFailureRisk = item.internalJob.failureRisk ?? 0;
        item.lastRepair.warrantyDays = item.internalJob.warrantyDays ?? 180;
        item.lastRepair.durabilityDays = item.internalJob.durabilityDays ?? 365;
      }
      appendServiceHistory(item, {
        day,
        branchId: branch.id,
        branchName: branch.name,
        method: 'internal',
        codes: repairedCodes,
        partSelections,
        partsCost: item.lastRepair.partsCost,
        laborCost: 0,
        laborValue: item.lastRepair.laborValue,
        totalCashCost: item.lastRepair.cost,
        leadWorkerId: lead?.id ?? null,
        leadWorkerName: lead?.name ?? null,
        quality,
        failureRisk: item.internalJob.failureRisk ?? 0,
        warrantyDays: item.internalJob.warrantyDays ?? 180,
        durabilityDays: item.internalJob.durabilityDays ?? 365,
      });
      delete item.openIncident;
      item.stage = 'ready';
      results.completed++;
      notify(state,'repair',time,{title:item.name,branch:branch.name});
      delete item.internalJob;
    }
    schedule(branch,day,state.cash);
    reconcileInspectionAssignments(branch);
  }
  return results;
}

function deliver(state, time) {
  let count = 0;
  for(const b of state.branches)count+=receiveFactory(b,time,branchCapacity(b));
  for (const branch of state.branches) for (const bike of branch.garage) {
    if (bike.stage !== 'shipping' || deliveryTime(bike) > time) continue;
    notify(state,'delivery',deliveryTime(bike),{title:bike.name,branch:branch.name});
    bike.stage = bike.shipping.acquiredStage ?? 'unchecked';
    delete bike.shipping;
    count++;
  }
  return count;
}

function workRepairs(state,branch,day,availableMs,time) {
  let completed = 0;
  const queue = branch.garage.filter(bike=>bike.stage === 'repairing')
    .sort((a,b)=>(a.repairOrder ?? 0)-(b.repairOrder ?? 0));
  for (const bike of queue) {
    if (bike.readyDay !== undefined) {
      if (bike.readyDay > day) continue;
    } else {
      const needed = bike.remainingHours*HOUR_MS-(bike.repairProgress ?? 0);
      const worked = Math.min(availableMs,needed);
      availableMs -= worked;
      if (branch.workMs !== undefined) branch.workMs += worked;
      const remaining = needed-worked;
      if (remaining > 0) {
        bike.remainingHours = Math.ceil(remaining/HOUR_MS);
        bike.repairProgress = bike.remainingHours*HOUR_MS-remaining;
        continue;
      }
    }
    const beforeValue = roadValue(visibleListing(bike));
    bike.damageRecords = legacyDamageRecords(bike);
    const method = bike.repairMethod ?? 'private';
    for (const record of bike.damageRecords) {
      if (record.method || !record.codes.some(code=>visibleListing(bike).faults.includes(code))) continue;
      record.method = method;
      record.repairedDay = day;
      record.lossFactor = METHODS[method].loss;
      if (method==='insured' && record.claimed) record.source = 'insured';
      else if (['unknown','unrepaired'].includes(record.source)) record.source = method;
    }
    const knownExt = visibleListing(bike);
    const extCodes = [...knownExt.faults];
    const hiddenExt = bike.faults.filter(c => !extCodes.includes(c));
    repairKnown(bike,day,extCodes);
    if (hiddenExt.length) bike.faults = hiddenExt;
    markRepairedInArchive(bike, extCodes, day);
    bike.lastRepair.beforeValue = beforeValue;
    bike.lastRepair.cost = (bike.repairCost ?? bike.lastRepair.cost)-(bike.repairPayout ?? 0);
    bike.lastRepair.partsCost = bike.repairPartsCost ?? bike.lastRepair.cost;
    bike.lastRepair.laborCost = bike.repairLaborCost ?? Math.max(0,bike.lastRepair.cost-bike.lastRepair.partsCost);
    bike.lastRepair.insurancePayout = bike.repairPayout ?? 0;
    appendServiceHistory(bike, {
      day,
      branchId: branch.id,
      branchName: branch.name,
      method,
      codes: extCodes,
      partSelections: Object.fromEntries(extCodes.map(c => [c, 'oem'])),
      partsCost: bike.lastRepair.partsCost,
      laborCost: bike.lastRepair.laborCost,
      laborValue: bike.lastRepair.laborCost,
      totalCashCost: bike.lastRepair.cost,
      insurancePayout: bike.lastRepair.insurancePayout,
      leadWorkerId: null,
      leadWorkerName: METHODS[method]?.label ?? method,
      quality: method === 'authorized' ? 95 : 80,
      failureRisk: bike.lastRepair.partFailureRisk ?? 0,
      warrantyDays: 180,
      durabilityDays: 365,
    });
    delete bike.repairPartsCost;
    delete bike.repairLaborCost;
    delete bike.repairPayout;
    delete bike.openIncident;
    delete bike.repairMethod;
    bike.stage = 'ready';
    delete bike.repairCost;
    delete bike.repairProgress;
    delete bike.readyDay;
    delete bike.remainingHours;
    delete bike.repairOrder;
    notify(state,'repair',time,{title:bike.name,branch:branch.name});
    completed++;
  }
  return completed;
}

const complaintTime = pending=>pending.due ?? gameTime(pending.day);

// Called under the cross-tab save lock. Work is applied once to the latest persisted anchor.
export function nextRiskEvent(state) {
  let due = Infinity;
  for (const item of state.listings) for (const report of item.inspections ?? []) {
    if (!report.result) due = Math.min(due,report.due);
  }
  for (const branch of state.branches) {
    for (const worker of workers(branch)) due = Math.min(due,worker.travel ?? Infinity,worker.training ?? Infinity);
    const now = gameTime(state.day,state.clock?.offset);
    due=Math.min(due,nextFactoryEvent(branch,now));
    for(const bike of branch.garage)if(bike.stage==='internalInspection'){
      const rate=workerRate(availableInspectors(branch).find(w=>w.id===bike.internalJob.inspectorId));
      if(rate)due=Math.min(due,now+Math.ceil(bike.internalJob.remaining/rate));
    }
    for(const job of allJobs(branch))if(pending(job)&&job.assignment?.leadWorkerId){
      if(job.status==='queued'||job.status==='warrantyQueued')due=Math.min(due,now+1);
      const rate=repairTeamRate(branch,{stage:'internalRepair',faults:job.claim?.codes??job.codes,internalJob:job.assignment});
      if(rate)due=Math.min(due,now+Math.ceil(job.remaining/rate));
    }
    for (const bike of branch.garage) {
      if (bike.stage !== 'internalRepair' || !bike.internalJob?.liftNo || !bike.internalJob?.leadWorkerId) continue;
      const rate = repairTeamRate(branch, visibleListing(bike));
      if (rate > 0) due = Math.min(due, now + Math.ceil(bike.internalJob.remaining / rate));
    }
  }
  for (const branch of state.branches) for (const bike of branch.garage) {
    due = Math.min(due,bike.demo?.ride?.end ?? Infinity,bike.claim?.due ?? Infinity,bike.ride?.end ?? Infinity,
      bike.stage==='shipping' ? deliveryTime(bike) : Infinity);
  }
  for (const sale of state.sales) {
    if (sale.complaint) due = Math.min(due,complaintTime(sale.complaint));
  }
  return due;
}

export function synchronize(state, now) {
  if (!state.economy) {
    // A migrated save starts with the visible current market, never fabricated earlier days.
    const economy = observeMarket(createEconomy(state.day),state.listings);
    state = {...state,economy,listings:state.listings.map(item=>markToMarket({...item},economy)),
      branches:state.branches.map(branch=>({...branch,garage:branch.garage.map(item=>
        markToMarket({...item},economy,branchProvince(branch)))}))};
  }
  if (!state.competition) state={...state,competition:createCompetition(state.day,state.economy)};
  else if(state.competition.identityVersion!==1)state={...state,competition:migrateRivalIdentities(state.competition)};
  if (!state.clock) {
    const first={...state,branches:state.branches.map(cloneBranch),clock:startClock(now)};
    prepareService(first);
    return {state:first,summary:null};
  }
  const millis = elapsedWall(state.clock,now);
  const capped = !state.clock.paused && now-state.clock.wall > OFFLINE_LIMIT;
  if (!millis) {
    if(state.branches.every(b=>b.service))return {state,summary:null};
    const migrated={...state,branches:state.branches.map(cloneBranch)};
    prepareService(migrated);
    return {state:migrated,summary:null};
  }
  const next = cloneStateForMutation(state,{includeCompetition:true,includeEconomy:true});
  const clock = next.clock;
  clock.wall = Math.max(now,clock.wall);
  const summary = {days:0,completed:0,returned:0,delivered:0,visits:0,inspected:0,approved:0,accidents:0,complaints:0,rides:0,staffEvents:0,income:0,expenses:0,capped};
  let remaining = millis;
  const ledgerLength = next.ledger.length;
  for (const branch of next.branches) {
    if (branch.workshopLevel === undefined) branch.workshopLevel = 1;
    reconcileInspectionAssignments(branch);
  }
  prepareService(next);
  let stalled = false;
  while (remaining > 0) {
    const current = gameTime(next.day,clock.offset);
    const due = nextRiskEvent(next);
    const step = Math.min(remaining,DAY_MS-clock.offset,Math.max(0,due-current));
    if (!Number.isFinite(step) || step<0 || (step===0 && stalled)) {
      throw new Error('Oyun saati ilerleyemedi. Kayıt değiştirilmedi.');
    }
    stalled = step===0;
    remaining -= step;
    clock.offset += step;
    summary.rides += returnDemos(next,current+step);
    const newlyDelivered = deliver(next,gameTime(next.day,clock.offset));
    summary.delivered += newlyDelivered;
    let workChanged = newlyDelivered>0;
    for (const branch of next.branches) {
      const internal = workInternal(next,branch,step,next.day,current+step);
      summary.completed += internal.completed;
      summary.inspected += internal.inspected;
      workChanged ||= Boolean(internal.completed || internal.inspected);
      let staffChanged = false;
      const workEnd = current+step;
      for (const worker of workers(branch)) {
        if (worker.travel!==undefined && worker.travel<=workEnd) {
          delete worker.travel;
          staffChanged = true;
          summary.staffEvents++;
          workChanged = true;
        }
        if (worker.training!==undefined && worker.training<=workEnd) {
          notify(next,'training',worker.training,{title:worker.name,branch:branch.name});
          delete worker.training;
          staffChanged = true;
          summary.staffEvents++;
          workChanged = true;
          worker.experience = Math.min(Number.MAX_SAFE_INTEGER-1,worker.experience+1);
          worker.skill = Math.min(100,worker.skill+6);
          worker.speed = Math.min(100,worker.speed+4);
          worker.quality = Math.min(100,worker.quality+5);
          worker.motivation = Math.min(100,worker.motivation+3);
        }
      }
      if (staffChanged) { schedule(branch,next.day,next.cash); reconcileInspectionAssignments(branch); }
      branch.workMs ??= 0;
      const capacity = Math.max(0,repairCapacity(branch)*HOUR_MS-branch.workMs);
      const externalDone = workRepairs(next,branch,next.day,Math.min(step*(1+branch.staff),capacity),current+step);
      summary.completed += externalDone;
      workChanged ||= externalDone>0;
    }
    if (workChanged && clock.offset<DAY_MS) automate(next,{daily:false});
    if (clock.offset === DAY_MS) {
      const result = applyAction(next,'advance',undefined,undefined,1);
      summary.days++;
      for (const key of ['completed','returned','delivered','visits','accidents','complaints']) summary[key] += result[key];
    }
    if (due<=current+step) {
      const events = applyAction(next,'settle-events',undefined,undefined,1);
      for (const key of ['inspected','approved','accidents','rides','complaints']) summary[key] += events[key];
    }
    prepareService(next);
  }
  for (const row of next.ledger.slice(0,next.ledger.length-ledgerLength)) {
    if (row.kind === 'income') summary.income += row.amount;
    if (row.kind === 'expense') summary.expenses += row.amount;
  }
  summary.income = decimal(summary.income);
  summary.expenses = decimal(summary.expenses);
  if (!validMoney(next.cash) || !validMoney(next.debt)) throw new Error('Nakit veya borç sınırı aşıldı.');
  return {state:next,summary};
}

export function validBike(bike) {
  return bike && typeof bike.id === 'string' && typeof bike.name === 'string'
    && Number.isSafeInteger(bike.year) && Number.isSafeInteger(bike.km) && bike.km >= 0
    && validAmount(bike.price) && validAmount(bike.value) && bike.value >= 50
    && (bike.condition === undefined || (Number.isInteger(bike.condition) && bike.condition >= 25 && bike.condition <= 100))
    && (bike.serviceFactor === undefined || (Number.isFinite(bike.serviceFactor) && bike.serviceFactor >= 1 && bike.serviceFactor <= 2))
    && (bike.cleanBase === undefined || validAmount(bike.cleanBase))
    && (bike.urgency === undefined || Object.prototype.hasOwnProperty.call(SELLER_URGENCY,bike.urgency))
    && (bike.province === undefined || Boolean(provinceOf(bike.province)))
    && (bike.inspectionBaseline === undefined || validAmount(bike.inspectionBaseline))
    && (bike.inspections === undefined || (Array.isArray(bike.inspections) && bike.inspections.length<=3
      && bike.inspections.every(report=>report && typeof report.id==='string'
        && Object.prototype.hasOwnProperty.call(PACKAGES,report.package) && report.cost===PACKAGES[report.package].cost
        && Number.isSafeInteger(report.due) && report.due>=0
        && (report.result===undefined || (Array.isArray(report.result) && Number.isSafeInteger(report.completedDay)
          && report.result.every(area=>area && Array.isArray(area.codes) && area.codes.every(knownPart)))))))
    && (bike.inspectionHistory === undefined || (Array.isArray(bike.inspectionHistory) && bike.inspectionHistory.length <= 3))
    && (bike.verifiedFindingsArchive === undefined || (Array.isArray(bike.verifiedFindingsArchive) && bike.verifiedFindingsArchive.length <= 30
      && bike.verifiedFindingsArchive.every(e => e && knownPart(e.code) && Number.isSafeInteger(e.detectedDay))))
    && Array.isArray(bike.faults) && bike.faults.every(knownPart)
    && (bike.damageHistory === undefined || (Array.isArray(bike.damageHistory)
      && bike.damageHistory.every(code=>knownPart(code) && PARTS[code].kind !== 'maintenance')));
}

function validService(bike) {
  const validRisk = value => value===undefined || (Number.isFinite(value) && value>=0 && value<=1);
  if (!validRisk(bike.lastRepair?.partFailureRisk)) return false;
  const history=bike.serviceHistory;
  if (history!==undefined && (!Array.isArray(history) || history.length>20 || !history.every(row =>
      row && Array.isArray(row.codes) && row.codes.every(knownPart) && validRisk(row.failureRisk)
      && ['partsCost','laborCost','laborValue','totalCashCost'].every(k=>row[k]===undefined || validMoney(row[k]))))) return false;
  const job=bike.internalJob;
  if (!job || bike.stage!=='internalRepair') return true;
  // Older prepaid jobs have no tier metadata. Never reprice them at today's market.
  if (job.partSelections===undefined) return job.failureRisk===undefined;
  const tiers=job.partSelections;
  const knownFaults = visibleListing(bike).faults;
  if (!tiers || typeof tiers!=='object' || Array.isArray(tiers)
      || Object.keys(tiers).length!==new Set(knownFaults).size
      || !knownFaults.every(code=>allowedPartTiers(code).includes(tiers[code]))) return false;
  const quote=repairQuote(visibleListing(bike),tiers);
  return job.partsCost===job.cost && job.failureRisk===quote.failureRisk &&
    job.warrantyDays===quote.warrantyDays && job.durabilityDays===quote.durabilityDays;
}

function validGarageBike(bike, day, offset) {
  if (!validBike(bike) || !validService(bike) || !validMoney(bike.spent)
      || !Number.isInteger(bike.condition) || bike.condition < 25 || bike.condition > 100) return false;
  switch (bike.stage) {
    case 'pdi':return typeof bike.factoryId==='string';
    case 'unchecked': case 'inspected': case 'ready': return true;
    case 'claiming': return Number.isSafeInteger(bike.claim?.due) && bike.claim.due>gameTime(day,offset)
      && validAmount(bike.claim.payout) && bike.claim.payout<=bike.spent && Number.isSafeInteger(bike.claim.hours)
      && bike.claim.hours>0;
    case 'riding': return Number.isSafeInteger(bike.ride?.end) && bike.ride.end>gameTime(day,offset);
    case 'internalInspection': case 'internalRepair':
      return Number.isSafeInteger(bike.internalJob?.remaining) && bike.internalJob.remaining>0
        && Number.isSafeInteger(bike.internalJob.order) && validMoney(bike.internalJob.cost)
        && (bike.internalJob.package === undefined || Object.prototype.hasOwnProperty.call(PACKAGES, bike.internalJob.package))
        && (bike.internalJob.inspectorId === undefined || typeof bike.internalJob.inspectorId === 'string')
        && (bike.internalJob.weightedAccuracySum === undefined || Number.isFinite(bike.internalJob.weightedAccuracySum))
        && (bike.internalJob.totalWorkDone === undefined || Number.isFinite(bike.internalJob.totalWorkDone))
        && (bike.internalJob.liftNo === undefined || (Number.isInteger(bike.internalJob.liftNo) && bike.internalJob.liftNo >= 1 && bike.internalJob.liftNo <= 8))
        && (bike.internalJob.leadWorkerId === undefined || typeof bike.internalJob.leadWorkerId === 'string')
        && (bike.internalJob.helperIds === undefined || (Array.isArray(bike.internalJob.helperIds) && bike.internalJob.helperIds.every(h => typeof h === 'string')))
        && (bike.internalJob.partsCost === undefined || validMoney(bike.internalJob.partsCost))
        && (bike.internalJob.laborValue === undefined || validMoney(bike.internalJob.laborValue));
    case 'shipping': {
      const quote = shippingQuote(bike.shipping?.origin ?? bike.province,bike.shipping?.destination ?? ISTANBUL);
      return quote.days > 0 && (bike.shipping?.arrivalMs === undefined ||
        (Number.isSafeInteger(bike.shipping.arrivalMs) && bike.shipping.arrivalMs >= gameTime(bike.shipping.arrivalDay)
          && bike.shipping.arrivalMs < gameTime(bike.shipping.arrivalDay+1))) && bike.shipping?.km === quote.km && bike.shipping.fee === quote.fee
        && bike.shipping.days === quote.days && bike.spent >= quote.fee
        && Number.isSafeInteger(bike.shipping.arrivalDay) && (bike.shipping.arrivalMs === undefined ? bike.shipping.arrivalDay>day : bike.shipping.arrivalMs>gameTime(day,offset))
        && bike.shipping.arrivalDay <= day+quote.days;
    }
    case 'repairing':
      return (bike.repairCost === undefined || (validAmount(bike.repairCost) && bike.repairCost <= bike.spent))
        && (bike.repairProgress === undefined || (Number.isSafeInteger(bike.repairProgress)
          && bike.repairProgress >= 0 && bike.repairProgress < HOUR_MS))
        && ((Number.isSafeInteger(bike.readyDay) && bike.readyDay > day)
          || (Number.isSafeInteger(bike.remainingHours) && bike.remainingHours > 0
            && Number.isSafeInteger(bike.repairOrder) && bike.repairOrder > 0));
    case 'listed':
      return validAmount(bike.ask) && Number.isSafeInteger(bike.nextVisit) && Array.isArray(bike.meetings)
        && bike.meetings.every(meeting => validMeeting(meeting,'sale'));
    case 'reserved':
      return validAmount(bike.ask) && Array.isArray(bike.meetings)
        && bike.meetings.every(meeting => validMeeting(meeting,'sale'))
        && bike.reservation && typeof bike.reservation.meetingId === 'string'
        && validAmount(bike.reservation.deposit) && validAmount(bike.reservation.agreedPrice)
        && Number.isSafeInteger(bike.reservation.expiresDay);
    case 'rented':
      return RENTAL_DAYS.includes(bike.rental?.days) && Number.isSafeInteger(bike.rental.endDay)
        && bike.rental.endDay > day && bike.rental.endDay <= day + bike.rental.days
        && validAmount(bike.rental.rate);
    default: return false;
  }
}

function validSave(saved) {
  if ((saved?.version !== 9 && saved?.version !== 10) || !validMoney(saved.cash) || !validMoney(saved.debt)
      || (saved.archiveSummary !== undefined && (!saved.archiveSummary || typeof saved.archiveSummary !== 'object'
        || !Number.isSafeInteger(saved.archiveSummary.cutoffDay) || saved.archiveSummary.cutoffDay < 0
        || !Number.isSafeInteger(saved.archiveSummary.salesRecords) || saved.archiveSummary.salesRecords < 0
        || !Array.isArray(saved.archiveSummary.chunkIds) || !Array.isArray(saved.archiveSummary.dailyRollups)
        || (saved.archiveSummary.settledPayoutsCount !== undefined && (!Number.isSafeInteger(saved.archiveSummary.settledPayoutsCount) || saved.archiveSummary.settledPayoutsCount < 0))
        || (saved.archiveSummary.settledPayoutsAmountCents !== undefined && (!Number.isSafeInteger(saved.archiveSummary.settledPayoutsAmountCents) || saved.archiveSummary.settledPayoutsAmountCents < 0))
        || (saved.archiveSummary.archivedSnapshotsCount !== undefined && (!Number.isSafeInteger(saved.archiveSummary.archivedSnapshotsCount) || saved.archiveSummary.archivedSnapshotsCount < 0))))
      || !Number.isSafeInteger(saved.day) || saved.day < 1
      || (saved.clock !== undefined && (!saved.clock || !Number.isSafeInteger(saved.clock.wall) || saved.clock.wall < 0
        || !Number.isSafeInteger(saved.clock.offset) || saved.clock.offset < 0 || saved.clock.offset >= DAY_MS
        || typeof saved.clock.paused !== 'boolean'
        || (saved.clock.revision !== undefined && (!Number.isSafeInteger(saved.clock.revision) || saved.clock.revision < 0))))
      || !Array.isArray(saved.listings) || !saved.listings.every(bike=>validBike(bike)
        && (bike.seller === undefined || validMeeting(bike.seller,'purchase')))
      || !saved.trade || !Number.isInteger(saved.trade.reputation) || saved.trade.reputation < 0 || saved.trade.reputation > 100
      || !Array.isArray(saved.trade.history) || !saved.trade.history.every(row=>row
        && ['sale','purchase'].includes(row.kind) && ['sold','bought','left','expired','rejected'].includes(row.outcome)
        && Number.isSafeInteger(row.day) && row.day >= 1 && row.day <= saved.day
        && typeof row.name === 'string' && typeof row.person === 'string' && validAmount(row.price)
        && Number.isInteger(row.rounds) && row.rounds >= 0 && row.rounds <= 5
        && (row.outcome === 'sold' ? Number.isInteger(row.satisfaction) && row.satisfaction >= 0 && row.satisfaction <= 100 : row.satisfaction === null))
      || !Array.isArray(saved.sales) || !Array.isArray(saved.ledger)
      || !Array.isArray(saved.financeSnapshots) || !saved.financeSnapshots.every((row,index,all)=>row
        && Number.isSafeInteger(row.day) && row.day > (all[index-1]?.day ?? 0) && row.day < saved.day
        && validMoney(row.cash) && Number.isFinite(row.netWorth))
      || !Array.isArray(saved.branches) || !saved.branches.length
      || (saved.depositLiabilities !== undefined && !validMoney(saved.depositLiabilities))
      || (saved.pendingPayouts !== undefined && (!Array.isArray(saved.pendingPayouts) || !saved.pendingPayouts.every(p => p
        && typeof p.id === 'string' && typeof p.settled === 'boolean' && validAmount(p.amount)
        && Number.isSafeInteger(p.dueDay) && p.dueDay >= 1
        && (p.branchId == null || (Array.isArray(saved.branches) && saved.branches.some(b => b.id === p.branchId))))))
      || (saved.trade.customers !== undefined && (!saved.trade.customers || typeof saved.trade.customers !== 'object'
        || Array.isArray(saved.trade.customers) || !Object.values(saved.trade.customers).every(c => c
          && typeof c.id === 'string' && Number.isSafeInteger(c.purchases ?? 0) && (c.purchases ?? 0) >= 0
          && Number.isSafeInteger(c.visits ?? 0) && (c.visits ?? 0) >= 0
          && (c.totalSpent === undefined || validMoney(c.totalSpent)))))
      || (saved.repairOrder !== undefined && (!Number.isSafeInteger(saved.repairOrder) || saved.repairOrder < 0))) return false;
  const contacts=saved.trade.serviceContacts;
  if(contacts!==undefined&&(!contacts||typeof contacts!=='object'||Array.isArray(contacts)||
    Object.keys(contacts).length>250||Object.entries(contacts).some(([id,c])=>!c||id!==c.id||
      !saved.branches.some(b=>b?.id===c.branchId)||!id.startsWith('service:'+c.branchId+':')||
      !Number.isSafeInteger(c.day)||c.day<1||c.day>saved.day||!Number.isSafeInteger(c.visits)||c.visits<1)))return false;
  if (!validMarketing(saved.marketing,saved.branches,saved.day)) return false;
  if (saved.employeeSequence !== undefined && (!Number.isSafeInteger(saved.employeeSequence) || saved.employeeSequence<0)) return false;
  const employeeIds=new Set();
  const ids = [...saved.listings.map(item => item.id),...(saved.waitingReturns??[]).map(r=>r.bike.id)];
  return saved.branches.every((branch,index) => {
    if (!branch || !validCustomerService(branch,saved.day) || branch.id !== index + 1 || typeof branch.name !== 'string'
        || !Number.isInteger(branch.level) || !GARAGE_LEVELS[branch.level - 1]
        || (branch.workshopLevel !== undefined && (!Number.isInteger(branch.workshopLevel) || branch.workshopLevel < 1 || branch.workshopLevel > 5))
        || !Number.isSafeInteger(branch.staff) || branch.staff < 0 || !validMoney(operatingCost(branch))
        || (branch.workMs !== undefined && (!Number.isSafeInteger(branch.workMs) || branch.workMs < 0))
        || (branch.tier!==undefined && (!Number.isInteger(branch.tier) || !BRANCH_TIERS[branch.tier]))
        || (branch.province!==undefined && !provinceOf(branch.province))
        || (branch.automation!==undefined && !validAutomation(branch.automation))
        || (branch.workers!==undefined && (!Array.isArray(branch.workers) || branch.workers.length>80 || !branch.workers.every(worker=>worker
          && typeof worker.id==='string' && Object.prototype.hasOwnProperty.call(STAFF_ROLES,worker.role)
          && worker.id.trim() && !employeeIds.has(worker.id) && employeeIds.add(worker.id)
          && (worker.serviceMs===undefined||Number.isSafeInteger(worker.serviceMs)&&worker.serviceMs>=0&&worker.serviceMs<=DAY_MS)
          && validWorkerStats(worker)
          && ['travel','training'].every(key=>worker[key]===undefined || Number.isSafeInteger(worker[key]) && worker[key]>=0))))
        || !Array.isArray(branch.garage)) return false;
    validateDealer(branch,saved.day);
    const slots = [];
    for (const bike of branch.garage) {
      if (!validGarageBike(bike,saved.day,saved.clock?.offset ?? 0) || ids.includes(bike.id) || !Number.isInteger(bike.slot)
          || bike.slot < 0 || bike.slot >= branchCapacity(branch) || slots.includes(bike.slot)) return false;
      ids.push(bike.id);
      slots.push(bike.slot);
    }
    return true;
  }) && new Set(ids).size === ids.length
    && saved.sales.every(sale => sale && typeof sale.name === 'string' && Number.isSafeInteger(sale.day)
      && sale.day >= 1 && sale.day <= saved.day && validMoney(sale.price) && validMoney(sale.spent))
    && saved.ledger.every(entry => entry && Number.isSafeInteger(entry.day) && entry.day >= 1 && entry.day <= saved.day
      && (entry.branchId === null || saved.branches.some(branch => branch.id === entry.branchId))
      && ['income','expense','loan','repayment'].includes(entry.kind)
      && validMoney(entry.amount) && typeof entry.label === 'string'
      && (entry.category === undefined || Object.prototype.hasOwnProperty.call(FINANCE_CATEGORIES,entry.category))
      && (entry.model == null || typeof entry.model === 'string'));
}

function validMeeting(meeting,kind) {
  return meeting && meeting.kind === kind && typeof meeting.id === 'string'
    && ['open','agreed','rejected','left','expired'].includes(meeting.status)
    && Number.isSafeInteger(meeting.day) && meeting.day >= 1
    && Number.isInteger(meeting.round) && meeting.round >= 0 && meeting.round <= 5
    && Number.isInteger(meeting.patience) && meeting.patience >= 0
    && (meeting.playerOffer === undefined || validAmount(meeting.playerOffer))
    && validAmount(meeting.price) && validAmount(meeting.limit) && validAmount(meeting.anchor)
    && typeof meeting.speech === 'string' && typeof meeting.profile?.name === 'string'
    && Number.isInteger(meeting.profile.skill) && meeting.profile.skill >= 1 && meeting.profile.skill <= 5;
}

export function readStoredSave(storage) {
  const priority = [STORAGE_KEY,CLOCK_STORAGE_KEY,FINANCE_STORAGE_KEY,TURKEY_STORAGE_KEY,DAMAGE_STORAGE_KEY,
    MARKET_STORAGE_KEY,PREVIOUS_STORAGE_KEY,BUSINESS_STORAGE_KEY,LEGACY_STORAGE_KEY];
  for (const source of priority) {
    const raw = storage.getItem(source);
    if (raw!==null) return {raw,source};
  }
  return {raw:null,source:null};
}

export function loadGame(storage, archived) {
  const {raw:stored,source} = readStoredSave(storage);
  if (stored===null) return newGame();
  return migrateSave(decodeSave(stored),source,archived);
}

function migrateSave(state,source,archived) {
  const legacy = source!==STORAGE_KEY;
  if (source === LEGACY_STORAGE_KEY && state?.version === 1 && Array.isArray(state.garage)) {
    const branch = createBranch(1);
    branch.garage = state.garage.map(bike=>({...bike,condition:100}));
    const { day,cash,listings,sales } = state;
    state = {version:2,day,cash,listings,sales,debt:0,ledger:[],branches:[branch]};
  }
  if (legacy && state?.version === 2 && Array.isArray(state.branches)) {
    state.version = 3;
    state.trade = createTrade();
    for (const branch of state.branches) {
      for (const bike of branch.garage) {
        if (bike.stage !== 'listed') continue;
        bike.ask = roadValue(visibleListing(bike));
        bike.nextVisit = state.day + 1;
        bike.meetings = (bike.offers ?? []).map((offer,index)=>createBuyer(bike,state.day,index,50,bike.ask,offer));
        delete bike.offers;
      }
    }
  }
  if (legacy && state?.version === 3 && Array.isArray(state.branches) && Array.isArray(state.listings)) {
    state.version = 4;
    for (const bike of [...state.listings,...state.branches.flatMap(branch=>branch.garage)]) normalizePaint(bike);
  }
  if (legacy && state?.version === 4 && Array.isArray(state.branches) && Array.isArray(state.listings)) {
    state.version = 5;
    for (const bike of [...state.listings,...state.branches.flatMap(branch=>branch.garage)]) {
      bike.damageHistory = historicalIssues(bike);
      // Completed jobs in older versions left their repaired faults in this array.
      if (['ready','listed','rented'].includes(bike.stage)) bike.faults = [];
    }
  }
  if (legacy && state?.version === 5 && Array.isArray(state.listings) && Number.isSafeInteger(state.day)) {
    state.version = 6;
    for (const listing of state.listings) if (listing) listing.province ??= ISTANBUL;
    // Keep the old day's inventory, including its negotiated offers and purchased gaps.
    // Seed the added provinces so a retry of the migration reconstructs the same market.
    let seed = state.day >>> 0;
    const random = () => {
      seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
      return seed/4294967296;
    };
    const occupied = new Set([...state.listings,...(state.branches ?? []).flatMap(branch=>branch.garage ?? [])]
      .map(bike=>bike?.id));
    state.listings.push(...generateMarket(state.day,random,false).filter(bike=>!occupied.has(bike.id)));
  }
  if (legacy && state?.version === 6 && Array.isArray(state.ledger)) {
    state.version = 7;
    state.financeSnapshots = [];
    state.ledger = state.ledger.map(entry=>entry && ({...entry,...entryDetails(entry)}));
  }
  if (legacy && state?.version === 7) state.version = 8;
  if (legacy && state?.version === 8) state.version = 9;
  cleanModifications(state, ECONOMY_MODELS, archived);
  if (!validSave(state)) throw new Error('Kayıt biçimi geçersiz.');
  const motorcycles = [...state.listings,...state.branches.flatMap(branch=>branch.garage),
    ...(state.inspectionArchive ?? []).map(entry=>entry.listing),
    ...(state.waitingReturns ?? []).map(entry=>entry.bike),
    ...state.sales.flatMap(sale=>[sale.complaint?.item,sale.openComplaint?.item])];
  for (const bike of motorcycles) {
    if (bike?.name===YUSUF_MODEL && bike.year===2025) bike.year = 2024;
  }
  for (const branch of state.branches) {
    if (branch.workshopLevel === undefined) branch.workshopLevel = 1;
    reconcileInspectionAssignments(branch);
  }
  // Old careers start their first production cycle on their saved day.
  // Earlier purchases stay deducted. Offline time since that save still counts.
  if(state.productionStartDay===undefined)state.productionStartDay=state.day;
  if(!Number.isSafeInteger(state.productionStartDay)||state.productionStartDay<1||state.productionStartDay>state.day)
    throw Error('Fabrika üretim başlangıcı geçersiz.');
  for(const b of state.branches)restoreWarranties(b);
  // Previously auto-queued claims have no explicit choice. Never demote working jobs.
  for(const branch of state.branches)for(const job of branch.service?.jobs??[]){
    if(job.status==='warrantyQueued'&&job.repairDecisionDay===undefined){
      job.status='warrantyDecision';
      delete job.assignment;
      delete job.blocked;
    }
  }
  if(!state.archiveSummary?.chunkIds?.length)serviceAudit(state).finish();
  for(const b of state.branches)schedule(b,state.day,state.cash);
  return state;
}

export function saveGame(storage, state) {
  try {
    const raw=encodeSave(state);
    try { storage.setItem(STORAGE_KEY,raw); }
    catch (error) {
      if(error.name!=='QuotaExceededError' || !raw.startsWith('{'))throw error;
      const packed=encodeSave(state,{force:true});
      if(packed.length>=raw.length)throw error;
      storage.setItem(STORAGE_KEY,packed);
    }
  } catch (error) { throw new SaveWriteError(error); }
}
