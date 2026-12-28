import {renderManufacturer} from './manufacturer-view.mjs?v=0.27-45';
import {pdiPlan,pdiStatus} from './pdi.mjs?v=0.27-45';
import {review,risk} from './dealer-economy.mjs?v=0.27-45';
import {baseStock,usedSlots,getShowroomSnapshot,dealerCommand,statusNames} from './dealer-core.mjs?v=0.27-45';
import {workshopView,renderOrders,serviceAccounts,serviceCRM} from './service-view.mjs?v=0.27-45';
import {inspectionSchedule} from './business.mjs?v=0.27-45';
import { createMarketingView } from './marketing-view.mjs?v=0.27-34';
import { createServiceWorkshopStage } from './service-workshop-stage.mjs?v=0.27-441';
import { createServiceDesk } from './service-desk.mjs?v=0.27-45';
import { renderGarageInspectionControls, renderInspectionHistoryPanel, renderInspectionReportCard } from './inspection-view.mjs?v=0.27-34';
import { SaveWriteError } from './save-codec.mjs?v=0.27-34';
import { personnelSummary } from './personnel-view.mjs?v=0.27-34';
import { createGalleryView } from './gallery-view.mjs?v=0.27-34';
import { createCompetitionView } from './competition-view.mjs?v=0.27-34';
import { createGraphicsController } from './graphics/controller.mjs?v=0.27-34';
import { createMarketAnalysis } from './market-view.mjs?v=0.27-34';
import { garageLayout, garageParking, garageStock } from './garage-layout.mjs?v=0.27-45';
import { drawGaragePreview } from './garage-scene.mjs?v=0.27-34';
import { createNotifications } from './notification-view.mjs?v=0.27-34';
import { AUTO_STEPS, gameDuration, nextOfficeAction, shopStatus, stepEnabled, workerAssignment } from './automation.mjs?v=0.27-34';
import { BRANCH_TIERS, STAFF_ROLES, TRAINING_COST, branchProvince, firstWorkshopJob, hasManager, staffCount, workers,
  repairSchedule, repairTeamRate, workshopLevel, workshopLiftCount, workshopRate, workshopUpgradeOption } from './business.mjs?v=0.27-45';
import { hasReturned } from './trade-finance.mjs?v=0.27-34';
import { createSaleUI } from './sale-ui.mjs?v=0.27-34';
import { financeReport } from './finance.mjs?v=0.27-45';
import { ANSWERS, QUESTIONS, RESOLUTIONS, STRATEGIES, complaintCost, hasDocuments, reputationTier } from './characters.mjs?v=0.27-34';
import { purchasePreview } from './valuation.mjs?v=0.27-34';
import { METHODS, PACKAGES, POLICY_TYPES, SYSTEMS, activePolicy, legacyDamageRecords,
  policyQuote, serviceQuote, verifiedFindings, visibleListing } from './risk.mjs?v=0.27-34';
import { pace, DAY_MS, HOUR_MS, deliveryTime, gameTime, projectedOffset, startClock } from './clock.mjs?v=0.27-45';
import { createTimeStore, readArchiveChunks, saveLock } from './time-store.mjs?v=0.27-4711';
const archiveCache = new Map();
async function loadArchiveHistory() {
  const ids = state?.archiveSummary?.chunkIds ?? [];
  const missing = ids.filter(id => !archiveCache.has(id));
  if (missing.length && window.indexedDB) {
    const chunks = await readArchiveChunks(window.indexedDB, missing);
    for (const chunk of chunks) archiveCache.set(chunk.id, chunk);
  }
  const sales = [], ledger = [], tradeHistory = [], reviews = [], settledPayouts = [], financeSnapshots = [];
  for (let i = ids.length - 1; i >= 0; i--) {
    const chunk = archiveCache.get(ids[i]);
    if (!chunk) throw new Error('Kariyer arşiv parçası bulunamadı.');
    if (chunk.sales?.length) sales.push(...chunk.sales);
    if (chunk.ledger?.length) ledger.push(...chunk.ledger);
    if (chunk.tradeHistory?.length) tradeHistory.push(...chunk.tradeHistory);
    if (chunk.reviews?.length) reviews.push(...chunk.reviews);
    if (chunk.settledPayouts?.length) settledPayouts.push(...chunk.settledPayouts);
    if (chunk.financeSnapshots?.length) financeSnapshots.push(...chunk.financeSnapshots);
  }
  return { sales, ledger, tradeHistory, reviews, settledPayouts, financeSnapshots };
}
import { createFinanceView } from './finance-view.mjs?v=0.27-46';
import { dailyCashMovement } from './finance.mjs?v=0.27-45';
import { PROVINCES, provinceName } from './provinces.mjs?v=0.27-34';
import {
  DAILY_WAGE, INSPECTION_FEE, LOAN_LIMIT, PARTS, RENTAL_DAYS,
  assets, branchCapacity, nextBranchTier, estimatedListingProfit, newGame, nextRiskEvent, operatingCost,
  perform, purchaseAnalysis, purchaseForecast, rentalRate, repairCapacity, repairPartCost, repairQuote, roadValue, STORAGE_KEY,
} from './game.mjs?v=0.27-4711';
import { createGarageRenderer } from './art.mjs?v=0.27-34';
import { catalog, categoryLabel, filterListings, gradeLabel, listingGrade, modelOf, segmentLabel, specsFor } from './bikes.mjs?v=0.27-34';

import { MAX_ROUNDS, avatarForName, buyerQuestion, isActive, tradeSummary } from './trade.mjs?v=0.27-34';
import { visualDamageDescription, visibleDamageBike } from './visual-damage.mjs?v=0.27-34';
import { loadSprite, renderSprite, spriteFor } from './sprite-display.mjs?v=0.27-34';

import { ISSUE_KIND_LABELS, PART_TIERS, SELLER_URGENCY, activeIssues, allowedPartTiers, conditionBreakdown, historicalIssues,
  repairForecast } from './damage.mjs?v=0.27-34';

const byId = id => document.getElementById(id);
let drawGarage;
const numeric = new Intl.NumberFormat('tr-TR');
const money = value => `${numeric.format(value)} TL`;
const signed = value => value > 0 ? `+${money(value)}` : money(value);
const stages = {
  pdi:'Teslimat öncesi kontrol bekliyor',
  unchecked: 'Ekspertiz bekliyor', inspected: 'Tamir bekliyor',
  repairing: 'Tamirde', ready: 'Satışa hazır', listed: 'Satışta', reserved: 'Rezerve', rented: 'Kirada', shipping: 'Yolda', claiming:'Kasko onayı bekliyor', riding:'Test sürüşünde', internalInspection:'Şirket içi ekspertiz', internalRepair:'Şirket içi tamir',
};

let state;
let branchId = 1;
let upgradePreview;
let currentPage = 'home';
let meetingView;
let sellerReturn;
let listingDetailId;
let archiveLimit = 20;
let marketPage = 0;
const LISTINGS_PER_PAGE = 10;
const deliveryLabel = delivery => delivery.days ? `${delivery.days} oyun günü` : 'Aynı gün';
const activeBranch = () => state.branches.find(branch => branch.id === branchId);
let saveAvailable = true;

function notice(message, error = false) {
  byId('notice').textContent = message;
  byId('notice').dataset.error = error;
  byId('notice').dataset.active = Boolean(message);
}

function updateSave() {
  byId('save').textContent = saveAvailable ? '● Otomatik kayıt açık' : '● Kayıt kullanılamıyor';
  byId('save').dataset.error = !saveAvailable;
}

const saveUpdates = typeof BroadcastChannel === 'function' ? new BroadcastChannel('motor-empire-save') : null;
let transact;
let timer;
let ticking = false;
let busy = false;

function stopSaving(error) {
  saveAvailable = false;
  clearInterval(timer);
  updateSave();
  notice(error?.message ? `Kayıt kullanılamıyor · ${error.message}` : 'Kayıt kullanılamıyor.',true);
}

// Mobile WebKit can keep its pre-rotation layout width after screen.width changes.
// Re-apply the same directive only for a stale, unzoomed layout, once per width.
let correctedWidth;
window.addEventListener('resize',()=>{
  if(innerWidth!==screen.width||window.visualViewport?.scale!==1)return;
  if(document.documentElement.clientWidth===innerWidth){correctedWidth=undefined;return;}
  if(correctedWidth===innerWidth)return;
  correctedWidth=innerWidth;
  const viewport=document.querySelector('meta[name=viewport]');
  if(viewport)viewport.content=viewport.content.endsWith(' ')?viewport.content.trim():viewport.content+' ';
});

function timedText(bike) {
  if (bike.stage === 'shipping') {
    const remaining = Math.max(0,deliveryTime(bike)-gameTime(state.day,projectedOffset(state.clock,Date.now())));
    const hours = Math.ceil(remaining/HOUR_MS);
    return `${provinceName(bike.shipping.origin ?? bike.province)} → ${provinceName(bike.shipping.destination)} · Kalan ${Math.floor(hours/24)} gün ${hours%24} sa · Teslimat: Gün ${bike.shipping.arrivalDay}`;
  }
  if (bike.stage==='claiming' || bike.stage==='riding') {
    return countdownText(bike.claim?.due ?? bike.ride.end);
  }
  if (['internalInspection','internalRepair'].includes(bike.stage)) {
    const branch = activeBranch();
    if (bike.stage==='internalRepair') {
      if (bike.blocked) return 'Parça için kasa yetersiz. Süre belirsiz.';
      if (!bike.internalJob.liftNo) return 'Lift bekleniyor.';
      const speed=repairTeamRate(branch,bike);
      if (!speed) return 'Usta bekleniyor.';
      return 'Lift '+bike.internalJob.liftNo+' · '+countdownText(gameTime(state.day,state.clock.offset)+Math.ceil(bike.internalJob.remaining/speed));
    }
    const plan=inspectionSchedule(branch).get(bike.id);
    if(!plan)return 'Uzman bekleniyor.';
    return (bike.internalJob.inspectorId?'':'Sırada · ')+countdownText(gameTime(state.day,state.clock.offset)+plan.time);
  }
  if (bike.readyDay) return `Teslim · Gün ${bike.readyDay}`;
  const branch = activeBranch();
  const elapsed = projectedOffset(state.clock,Date.now())-state.clock.offset;
  const free = Math.max(0,repairCapacity(branch)*HOUR_MS-(branch.workMs ?? 0));
  const ahead = branch.garage.filter(item=>item.stage==='repairing' && !item.readyDay
    && (item.repairOrder ?? 0)<(bike.repairOrder ?? 0))
    .reduce((total,item)=>total+item.remainingHours*HOUR_MS-(item.repairProgress ?? 0),0);
  const work = Math.max(0,Math.min(free,elapsed*(1+branch.staff))-ahead);
  const remaining = Math.max(0,bike.remainingHours*HOUR_MS-(bike.repairProgress ?? 0)-work);
  const minutes = Math.ceil(remaining*60/HOUR_MS);
  return `Kalan işçilik · ${Math.floor(minutes/60)} sa ${minutes%60} dk`;
}

function countdownText(due, now = Date.now()) {
  const remaining = Math.max(0,due-gameTime(state.day,projectedOffset(state.clock,now)));
  const minutes = Math.ceil(remaining*60/HOUR_MS);
  return `Kalan ${Math.floor(minutes/60)} sa ${minutes%60} dk`;
}

function clockDisplay(now = Date.now()) {
  if (!state?.clock) return;
  const offset = projectedOffset(state.clock,now);
  const minute = Math.min(1439,Math.floor(offset*1440/DAY_MS));
  const pad = value => String(value).padStart(2,'0');
  byId('clock-time').textContent = `Gün ${state.day} · ${pad(Math.floor(minute/60))}:${pad(minute%60)}`;
  byId('clock-countdown').textContent = state.clock.paused ? 'Duraklatıldı' : `Yeni güne ${Math.ceil((DAY_MS-offset)/1000/pace.speed)} sn`;
  byId('clock-progress').value = offset;
  const toggle=byId('toggle-clock');
  const label=state.clock.paused ? 'Devam et' : 'Duraklat';
  if(toggle.textContent!==label){
    toggle.textContent=label;
    toggle.setAttribute('aria-label',label);
    toggle.classList.toggle('paused',state.clock.paused);
  }
  if (currentPage==='business') for (const node of byId('business').querySelectorAll('[data-next-office]')) {
    const branch = state.branches[Number(node.dataset.nextOffice)-1];
    const remaining = nextOfficeAction(branch,state);
    const live = remaining===null ? null : Math.max(0,remaining-(offset-state.clock.offset));
    node.textContent = `Sonraki otomatik kontrol · ${gameDuration(live)}`;
  }
  if (currentPage==='staff') updatePersonnelClock(now);
  if(currentPage==='garage'||currentPage==='service'){
    const scope=byId(currentPage+'-page');
    for(const node of scope.querySelectorAll('[data-pdi-progress]')){
      const b=activeBranch(),v=b.garage.find(x=>x.id===node.dataset.pdiProgress);
      if(!v?.internalJob)continue;
      const j=v.internalJob,remaining=j.remaining-Math.max(0,offset-state.clock.offset)*repairTeamRate(b,v);
      const count=Math.min(6,Math.floor(7*(1-remaining/j.totalWork)));
      if(node.dataset.count===String(count))continue;
      node.dataset.count=String(count);
      node.querySelector('summary').textContent='Kontrol listesi · '+count+' / 7';
      node.querySelectorAll('p').forEach((line,i)=>line.textContent=(i<count?'✓ ':'○ ')+line.textContent.slice(2));
    }
  }
  if (currentPage==='service') serviceDesk.refresh(activeBranch(),offset-state.clock.offset);
  const inspection = byId('listing-inspections').querySelector('[data-due]');
  if (inspection) inspection.textContent = countdownText(Number(inspection.dataset.due));
  if (currentPage === 'garage') for (const node of byId('garage').querySelectorAll('[data-timed-bike]')) {
    const bike = activeBranch().garage.find(item=>item.id === node.dataset.timedBike);
    if (bike && ['shipping','repairing','claiming','riding','internalInspection','internalRepair'].includes(bike.stage)) node.textContent = timedText(bike);
  }
}

function showOffline(summary) {
  if (!summary || document.hidden || !(summary.days || summary.completed || summary.delivered || summary.inspected || summary.approved || summary.rides || summary.complaints)) return;
  const dialog = byId('offline-summary');
  byId('offline-totals').replaceChildren(
    metric('Geçen oyun günü',summary.days),metric('Tamamlanan tamir',summary.completed),
    metric('Teslim edilen nakliye',summary.delivered),metric('Dönen kiralık',summary.returned),
    metric('Gelen müşteri',summary.visits),metric('Hazır ekspertiz',summary.inspected),
    metric('Onaylanan kasko',summary.approved),metric('Kaza',summary.accidents),
    metric('Müşteri şikâyeti',summary.complaints),metric('Gelir',money(summary.income)),metric('Gider',money(summary.expenses)));
  byId('offline-limit').hidden = !summary.capped;
  if (!dialog.open) dialog.showModal();
}

function renderComplaints() {
  const panel = byId('complaint-notices');
  const unread = state.sales.filter(sale=>sale.openComplaint || (sale.complaintResult && !sale.complaintResult.seen));
  const shortcut = byId('complaint-shortcut');
  shortcut.hidden = !unread.length;
  shortcut.textContent = `Şikâyetler · ${unread.length}`;
  const heading = byId('complaint-heading');
  const header = `Yeni müşteri şikâyeti · ${unread.length}`;
  if (heading.textContent!==header) heading.textContent = header;
  panel.hidden = !unread.length;
  if (!unread.length) return;
  byId('complaint-list').replaceChildren(...unread.map(sale=>{
    const row = element('article','','complaint-entry');
    if (sale.openComplaint) {
      const options = element('details','','risk-panel');
      options.append(element('summary','Çözüm seç'));
      for (const [choice,label] of Object.entries(RESOLUTIONS)) {
        const cost = complaintCost(sale,choice,repairQuote);
        options.append(actionButton(cost ? `${label} · ${money(cost)}` : label,'resolve-complaint',sale.id,false,choice));
      }
      row.append(element('h3',sale.name),element('p',`Gün ${sale.openComplaint.openedDay} · Müşteri açıklanmayan hasarı bildirdi.`,'spec'),options);
      return row;
    }
    const {outcome,day,amount,reputationLoss,destination} = sale.complaintResult;
    const labels = {refund:'İade',compensation:'Tazminat',repair:'Onarım karşılandı',dismiss:'Şikâyet reddedildi'};
    const outcomeText = `${labels[outcome]} · ${money(amount)}`;
    const location = destination==='waiting' ? ' · Garaj dolu, teslim bekliyor'
      : destination==='garage' ? ' · Motosiklet garaja döndü' : '';
    row.append(element('h3',sale.name),element('p',`Gün ${day} · ${outcomeText} · İtibar −${reputationLoss}${location}`,'spec'),
      actionButton('Okundu','acknowledge-complaint',sale.id));
    return row;
  }));
}

function acceptTime(next,{live=true} = {}) {
  const refresh = !state || next.day !== state.day || next.clock?.revision !== state.clock?.revision;
  const y = window.scrollY;
  state = next;
  updateNotifications(state,{live});
  if (refresh) {
    render();
    window.scrollTo(0,y);
    if (byId('meeting').open) updateMeeting();
    if (byId('listing-detail').open && listingDetailId) {
      if (next.listings.some(item=>item.id===listingDetailId)) openListing(listingDetailId);
      else {
        byId('listing-detail').close();
        notice('İlanın süresi doldu.');
      }
    }
  }
  clockDisplay();
}

function clockIsDue(now) {
  const offset = projectedOffset(state.clock,now);
  if (offset >= DAY_MS || nextRiskEvent(state)<=gameTime(state.day,offset)) return true;
  return state.branches.some(branch=>{
    const activeWork = Math.min((offset-state.clock.offset)*(1+branch.staff),
      Math.max(0,repairCapacity(branch)*HOUR_MS-(branch.workMs ?? 0)));
    const head = branch.garage.filter(bike=>bike.stage === 'repairing' && !bike.readyDay)
      .sort((a,b)=>(a.repairOrder ?? 0)-(b.repairOrder ?? 0))[0];
    return (head && activeWork >= head.remainingHours*HOUR_MS-(head.repairProgress ?? 0))
      || branch.garage.some(bike=>bike.stage === 'shipping' && deliveryTime(bike) <= gameTime(state.day,offset));
  });
}

async function tickClock(background = false) {
  if (!state || !saveAvailable || ticking || (busy && !background) || (document.hidden && !background)) return;
  ticking = true;
  try {
    if (background || pace.speed>1 || clockIsDue(Date.now())) {
      const result = await transact();
      acceptTime(result.state,{live:!background});
      if (background) showOffline(result.summary);
    } else clockDisplay();
  } catch (error) { stopSaving(error); }
  finally { ticking = false; }
}

function startTicker() {
  clearInterval(timer);
  if (saveAvailable && !document.hidden && !state.clock.paused) timer = setInterval(()=>tickClock(),pace.speed>1?500:1000);
}

async function startGame() {
  try {
    const run = createTimeStore(window.localStorage,saveLock(navigator,window.indexedDB));
    transact = async (...args)=>{
      const result = await run(...args);
      if(result.state?.clock)pace.commit(result.state.clock.wall);
      if (result.indexedWrite) saveUpdates?.postMessage('refresh');
      return result;
    };
    const result = await transact();
    acceptTime(result.state,{live:false});
    showOffline(result.summary);
  } catch (error) {
    // A failed shared save stays read-only so another tab's progress cannot be overwritten.
    state ??= {...newGame(),clock:{...startClock(Date.now()),paused:true}};
    render();
    clockDisplay();
    stopSaving(error);
  }
  startTicker();
}


function actionButton(label, action, id, disabled = false, index) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.dataset.action = action;
  if (id !== undefined) button.dataset.id = id;
  button.disabled = disabled;
  if (index !== undefined) button.dataset.index = index;
  return button;
}

function element(tag, text, className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

function issueDetails(bike,{active=true}={}) {
  bike=visibleDamageBike(bike);
  const details = element('div','','damage-details');
  const faults = activeIssues(bike);
  if (active && !faults.length) details.append(element('p','Aktif arıza veya hasar kaydı yok.','spec'));
  const kindLabels = {...ISSUE_KIND_LABELS,accident:'Aktif kaza hasarı',mechanical:'Mekanik arıza'};
  for (const [kind,label] of Object.entries(kindLabels)) {
    const items = active ? faults.filter(code=>PARTS[code].kind === kind) : [];
    if (!items.length) continue;
    const list = element('ul','','parts');
    for (const code of items) {
      const part = PARTS[code];
      list.append(element('li',`${part.name} · ${money(repairPartCost(bike,code))} · ${part.hours} sa. · +${part.gain} kondisyon`));
    }
    details.append(element('h3',label),list);
  }
  const history = legacyDamageRecords(bike);
  if (history.length) {
    const sources = {unknown:'Kayıt kaynağı bilinmiyor',private:'Özel servis kaydı',authorized:'Yetkili servis kaydı',
      insured:'Sigorta kaydı',unrepaired:'Yeni kaza'};
    details.append(element('h3','Kalıcı hasar geçmişi'));
    const groups = [
      ['Sigorta kayıtlı hasarlar',history.filter(record=>record.source==='insured')],
      ['Servis ve diğer hasar kayıtları',history.filter(record=>record.source!=='insured')],
    ];
    for (const [title,records] of groups) {
      if (!records.length) continue;
      const list = element('ul','','parts');
      for (const record of records) {
        const status = record.method ? 'Onarılmış' : 'Aktif hasar';
        const labels = record.codes.map(code=>({agir:'Ağır hasar kaydı',pert:'Pert geçmişi'})[code] ?? PARTS[code].name);
        const date = record.date ?? (record.day ? `Gün ${record.day}` : 'Tarih bilinmiyor');
        const cost = record.amount == null ? 'Tutar bilinmiyor' : `${record.estimated ? 'Tahmini ' : ''}${money(record.amount)}`;
        const method = METHODS[record.method]?.label ?? (record.method==='unknown' ? 'Yöntem bilinmiyor' : '');
        list.append(element('li',[`${status} · ${labels.join(', ')}`,date,cost,sources[record.source],method].filter(Boolean).join(' · ')));
      }
      details.append(element('p',title,'spec'),list);
    }
  }
  return details;
}

function repairComparison(report,label) {
  const section = element('div','','repair-comparison');
  section.append(element('h3',label),
    element('p',`Kondisyon · %${report.beforeCondition} → %${report.afterCondition}`,'spec'),
    element('p',`Piyasa değeri · ${money(report.beforeValue)} → ${money(report.afterValue)}`,'spec'),
    element('p',`Tamir masrafı · ${money(report.cost)}`,'spec'));
  return section;
}

function reportCard(report, bike) {
  return renderInspectionReportCard(report, bike, { countdownText, money });
}

function inspectionControls(bike) {
  const node = byId('listing-inspections');
  const expanded = new Set([...node.querySelectorAll('details[open]')].map(item=>item.dataset.report));
  const reports = bike.inspections ?? [];
  const panel = element('details','','risk-panel');
  panel.dataset.report = 'packages';
  panel.open = !reports.length || expanded.has('packages');
  panel.append(element('summary','Satın alma öncesi ekspertiz'));
  for (const [id,plan] of Object.entries(PACKAGES)) {
    const button = actionButton(`${plan.label} · ${money(plan.cost)} · ${plan.hours} sa`,'pre-inspect',bike.id,
      state.cash<plan.cost || reports.some(report=>!report.result || report.cost>=plan.cost),id);
    const coverage = plan.areas.map(area=>SYSTEMS[area]).join(', ');
    panel.append(button,element('p',coverage,'spec'));
  }
  const rendered = reports.map(report=>{
    const card = reportCard(report, bike);
    card.dataset.report = report.id;
    card.open = !report.result || expanded.has(report.id) || report===reports.at(-1);
    return card;
  });
  if (reports.length && reports.every(report=>report.result) && reports.some(report=>!report.closed)) {
    panel.append(actionButton('Alımdan vazgeç · Ekspertizi gider kaydet','close-inspection',bike.id));
  }
  node.replaceChildren(panel,...rendered);
}

function insuranceControls(bike) {
  const details = element('details','','risk-panel');
  details.append(element('summary','Sigorta ve poliçeler'));
  const time = gameTime(state.day,projectedOffset(state.clock,Date.now()));
  for (const [type,plan] of Object.entries(POLICY_TYPES)) {
    const current = activePolicy(bike,type,time);
    const quote = current ?? policyQuote(bike,type);
    details.append(element('h3',plan.label),element('p',plan.coverage,'spec'),
      element('p',`Prim ${money(quote.premium)} · Süre ${quote.days} gün · Limit ${money(quote.limit)} · Muafiyet ${money(quote.deductible)}`,'spec'));
    if (current) details.append(element('p',`Başlangıç: Gün ${Math.floor(current.start/DAY_MS)+1} · Bitiş: Gün ${Math.floor(current.end/DAY_MS)+1}`,'spec'));
    else if (['unchecked','inspected','ready'].includes(bike.stage)) details.append(
      actionButton(`${plan.label} al · ${money(quote.premium)}`,'policy',bike.id,state.cash<quote.premium,type));
  }
  for (const policy of bike.policies ?? []) {
    if (policy.end>time) continue;
    details.append(element('p',`${POLICY_TYPES[policy.type].label} · Süresi doldu · Gün ${Math.floor(policy.end/DAY_MS)+1} · ${money(policy.premium)}`,'spec'));
  }
  return details;
}

function appendCondition(card,bike) {
  const scores = conditionBreakdown(visibleDamageBike(bike));
  card.append(element('p',`Görsel %${scores.visual} · Mekanik %${scores.mechanical} · Yapısal %${scores.structural}`,'spec'));
}

function saleOptions(bike) {
  const panel = element('details','','risk-panel sale-strategies');
  panel.append(element('summary','Satış yöntemi seç'));
  const ask = element('label','İlan fiyatı (TL)','ask-price');
  const price = element('input','');
  price.type = 'number';
  price.min = '1';
  price.step = '.01';
  price.inputMode = 'decimal';
  price.value = roadValue(visibleDamageBike(bike));
  ask.append(price);
  panel.append(ask);
  const damaged = Boolean(visibleDamageBike(bike).faults.length || historicalIssues(visibleDamageBike(bike)).length);
  const allowed = [bike.stage==='ready' ? 'repaired' : 'damaged'];
  if (hasDocuments(bike)) allowed.push('documented');
  if (damaged) allowed.push('conceal','cosmetic');
  for (const strategy of allowed) {
    const cosmeticFee = strategy==='cosmetic' && !bike.cosmeticPresentation ? Math.max(450,Math.round(roadValue(visibleDamageBike(bike))*.012)) : 0;
    const label = STRATEGIES[strategy]+(cosmeticFee ? ` · ${money(cosmeticFee)}` : '');
    panel.append(actionButton(label,'list-strategy',bike.id,cosmeticFee>state.cash,strategy));
  }
  return panel;
}

function repairControls(bike,estimate,initial={},onQuote) {
  const partSel = {};
  for (const code of activeIssues(bike)) partSel[code] = initial[code] ?? 'oem';
  const partWrap = element('div','','part-tier-box');
  const bulkRow = element('div','','part-bulk-row');
  const selects = new Map();
  const summaryEl = element('p','','spec part-tier-summary');
  const repBtn = actionButton('','internal-repair',bike.id);
  const syncPartUI = () => {
    const q = repairQuote(bike, partSel);
    const updated=repairComparison(repairForecast(bike,partSel),'Şirket içi tamir tahmini');
    estimate.replaceChildren(...updated.childNodes);
    summaryEl.textContent = `Parça: ${money(q.partsCost)} · İç işçilik: ${money(q.laborValue)} (maaşa dahil) · Süre: ${q.hours} sa · Arıza riski: %${(q.failureRisk*100).toFixed(1)} · Garanti: ${q.warrantyDays}g / Dayanım: ${q.durabilityDays}g`;
    repBtn.textContent = `Şirket içi tamir · ${money(q.partsCost)}`;
    repBtn.disabled = state.cash < q.partsCost || !q.hours;
    if (state.cash < q.partsCost) summaryEl.textContent += ' · Yetersiz bakiye';
    onQuote?.(q);
    repBtn.dataset.partSelections = JSON.stringify(q.partSelections);
  };
  for (const [tid, tlabel] of [['oem','Tümü: Orijinal'],['aftermarket','Tümü: Yan Sanayi'],['used','Tümü: Çıkma']]) {
    const b = element('button', tlabel, 'ghost part-bulk-btn');
    b.type = 'button';
    b.addEventListener('click', () => {
      for (const code of Object.keys(partSel)) {
        const allowed = allowedPartTiers(code);
        const nextTier = allowed.includes(tid) ? tid : (tid === 'used' && allowed.includes('aftermarket') ? 'aftermarket' : 'oem');
        partSel[code] = nextTier;
        const sel = selects.get(code);
        if (sel) sel.value = nextTier;
      }
      syncPartUI();
    });
    bulkRow.append(b);
  }
  partWrap.append(bulkRow);
  for (const code of activeIssues(bike)) {
    const allowed = allowedPartTiers(code);
    const sel = element('select','','part-select');
    sel.setAttribute('aria-label', `${PARTS[code].name} parça kalitesi`);
    for (const tid of allowed) {
      sel.append(new Option(`${PART_TIERS[tid].label} · ${money(repairPartCost(bike, code, tid))}`, tid));
    }
    sel.value = partSel[code];
    sel.addEventListener('change', () => {
      partSel[code] = sel.value;
      syncPartUI();
    });
    selects.set(code, sel);
    const row = element('label', PARTS[code].name, 'part-select-row');
    row.append(sel);
    partWrap.append(row);
  }
  syncPartUI();
  partWrap.append(summaryEl, repBtn);
  return partWrap;
}

function pdiPanel(bike){
  const box=element('div','','order-detail');
  const {hours,cost,checks,totalWork}=pdiPlan(bike);
  box.append(element('strong',(bike.demo?'':'Sıfır · ')+pdiStatus(bike)),
    element('p',bike.factoryId+' · '+bike.colorName,'spec'));
  const done=!!bike.pdi?.completedAt;
  const progress=done?1:bike.internalJob?1-bike.internalJob.remaining/totalWork:0;
  const details=element('details','');
  if(bike.internalJob)details.dataset.pdiProgress=bike.id;
  details.append(element('summary','Kontrol listesi · '+Math.floor(progress*checks.length)+' / '+checks.length));
  for(const [i,title] of checks.entries())details.append(element('p',(i<Math.floor(progress*checks.length)?'✓ ':'○ ')+title,'spec'));
  box.append(element('p',(bike.pdi?'Ödendi · ':'Geçici tarife · ')+money(cost)+' · '+hours+' oyun saati (ekip hızına bağlı)','spec'),details);
  if(done){
    const sell=element('button',bike.demo?(bike.demo.active?'Demo yönetimi':'İkinci el satış'):bike.newBuyer?.status==='agreed'?'Showroom’da teslim et':'Showroom’da satış');
    sell.type='button';
    const owner=state.branches.find(b=>b.garage.some(v=>v.id===bike.id));
    sell.disabled=!owner;
    sell.onclick=()=>visitShowroom(owner,bike.id);
    box.append(sell);
  }
  if(!bike.pdi){
    const poor=state.cash-(state.depositLiabilities??0)<cost;
    box.append(actionButton('Teslimat öncesi kontrolü başlat','start-pdi',bike.id,poor));
    if(poor)box.append(element('p','Serbest nakit yetersiz.','spec'));
  }else if(!done){
    const j=bike.internalJob;
    box.append(element('p',j.leadWorkerId?'Lift '+j.liftNo:'Boş lift ve uygun usta bekleniyor.','spec'));
    const time=element('p',timedText(bike),'spec');
    time.dataset.timedBike=bike.id;box.append(time);
  }
  return box;
}

function garageCard(bike, slot) {
  const card = element('article', '', bike ? 'card' : 'empty');
  card.append(element('p', `BÖLME ${String(slot + 1).padStart(2, '0')}`, 'slot'));
  if (!bike) {
    card.append(element('h3', 'Boş bölme'), element('p', 'Pazardan motosiklet satın al.', 'muted'));
    return card;
  }

  card.append(element('h3', bike.name), element('p', `${pdiStatus(bike)||stages[bike.stage]} · ${numeric.format(bike.km)} km · Kondisyon %${visibleDamageBike(bike).condition}`, 'spec'),
    element('p', `Toplam maliyet · ${money(bike.spent)}`, 'spec'));
  if(bike.factoryId){
    card.append(pdiPanel(bike));
    const detail=element('button','Motosiklet detayı');
    detail.onclick=()=>openBike(bike);
    card.append(detail);
    return card;
  }
  appendCondition(card,bike);
  if (activeBranch().automation) card.append(actionButton(bike.autoPaused ? 'Otomasyona bırak' : 'Manuel yönet',
    'pause-bike-automation',bike.id));
  if (bike.stage === 'shipping') {
    const countdown = element('p',timedText(bike),'spec');
    countdown.dataset.timedBike = bike.id;
    card.append(countdown,
      element('p',`Nakliye · ${money(bike.shipping.fee)} · ${numeric.format(bike.shipping.km)} km`,'spec'));
    return card;
  }
  const closeup = element('button','Motosiklet detayı');
  closeup.type = 'button';
  closeup.addEventListener('click',()=>openBike(bike));
  card.append(closeup);
  const representation = element('span','Temsili görsel','representative-label');
  representation.hidden = Boolean(spriteFor(bike));
  if (representation.hidden) loadSprite(bike).then(asset=>{ representation.hidden = !asset?.representative; });
  card.append(representation);
  if (['unchecked','inspected'].includes(bike.stage)) {
    const media = element('div','','inspection-media');
    const canvas = element('canvas','');
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label',bike.name + ' ekspertiz görseli');
    const missing = element('p','Görsel yüklenemedi','muted');
    media.append(canvas,missing);
    renderSprite(canvas,missing,bike,undefined,{damage:true});
    card.append(media);
  }
  for (const report of bike.inspections ?? []) if (report.result) card.append(reportCard(report, bike));
  if (bike.garageInspection) {
    card.append(reportCard(bike.garageInspection, bike));
  }
  const inspHistPanel = renderInspectionHistoryPanel(bike, { countdownText, money });
  if (inspHistPanel) card.append(inspHistPanel);
  if (Array.isArray(bike.serviceHistory) && bike.serviceHistory.length) {
    const sh = element('details','','risk-panel');
    sh.append(element('summary',`Servis geçmişi (${bike.serviceHistory.length})`));
    for (const rec of [...bike.serviceHistory].reverse()) {
      const tiers = [...new Set(Object.values(rec.partSelections ?? {}).map(t => PART_TIERS[t]?.label ?? t))].join(', ') || 'Orijinal';
      sh.append(element('p',`Gün ${rec.day} · ${rec.branchName ?? ''} · ${tiers} · Parça ${money(rec.partsCost)} · İşçilik ${money(rec.laborCost ?? 0)}${rec.method==="internal" ? " (maaşa dahil)" : ""}${rec.insurancePayout ? " · Kasko "+money(rec.insurancePayout) : ""} · Net ${money(rec.totalCashCost ?? rec.partsCost)}`,'spec'));
    }
    card.append(sh);
  }
  if (bike.lastRepair) card.append(repairComparison(bike.lastRepair,`Tamir sonucu · Gün ${bike.lastRepair.day}`));
  if (['unchecked', 'inspected', 'ready'].includes(bike.stage)) {
    const inspControls = renderGarageInspectionControls(bike, activeBranch(), state.cash, { actionButton, money });
    if (inspControls) card.append(inspControls);
  }
  if (bike.stage === 'unchecked') {
    const visible = visibleDamageBike(bike);
    if (historicalIssues(visible).length) card.append(issueDetails(visible,{active:false}));
  } else if (bike.stage === 'inspected') {
    const knownBike = visibleDamageBike(bike);
    let estimate = repairComparison(repairForecast(knownBike),'Tamir tahmini');
    const options = element('details','','risk-panel');
    options.open = true;
    options.append(element('summary','Onarım seçenekleri'));
    for (const [id,method] of Object.entries(METHODS)) {
      const service = serviceQuote(bike,id,{knownOnly:true});
      if (id==='insured' && !service.eligible) continue;
      options.append(actionButton(`${method.label} · ${money(service.cost)}`,'repair',bike.id,state.cash<service.cost,id),
        element('p',`${service.hours} sa işçilik${id==='private' ? '' : ' · Daha az kalıcı değer kaybı'}${service.payout
          ? ` · 4 sa onay · ${money(service.payout)} ödeme · Net ${money(service.cost-service.payout)}` : ''}`,'spec'));
    }
    if (workshopRate(activeBranch(),'internalRepair')) {
      options.append(repairControls(knownBike,estimate));
    }
    card.append(issueDetails(knownBike),estimate,options);
    card.append(saleOptions(bike));
  } else if (['claiming','riding','internalInspection','internalRepair'].includes(bike.stage)) {
    const countdown = element('p',timedText(bike),'spec');
    countdown.dataset.timedBike = bike.id;
    card.append(countdown);
  } else if (bike.stage === 'repairing') {
    const progress = element('p',timedText(bike),'spec');
    progress.dataset.timedBike = bike.id;
    card.append(progress,repairComparison(repairForecast(visibleListing(bike)),'Tamir tahmini'));
  } else if (bike.stage === 'ready') {
    const time = gameTime(state.day,projectedOffset(state.clock,Date.now()));
    const traffic = activePolicy(bike,'traffic',time);
    const rentActions = element('div', '', 'quick-actions rent-actions');
    rentActions.setAttribute('aria-label','Kiralama süresi');
    rentActions.setAttribute('role','group');
    for (const days of RENTAL_DAYS) {
      const button = actionButton(`${days} gün`, 'rent', bike.id, !(traffic?.end>=gameTime(state.day+days)), days);
      button.setAttribute('aria-label', `${bike.name} · ${days} gün kirala`);
      rentActions.append(button);
    }
    card.append(saleOptions(bike));
    card.append(element('p',`Kiralama · ${money(rentalRate(bike))} / gün${traffic ? '' : ' · Trafik poliçesi gerekiyor'}`,'spec rental-rate'),
      rentActions,actionButton('Test sürüşü · 1 sa','ride',bike.id,!(traffic?.end>=time+HOUR_MS)));
  } else if (bike.stage === 'rented') {
    card.append(element('p', `Dönüş · Gün ${bike.rental.endDay} · ${money(bike.rental.rate)} / gün`, 'spec'));
  } else if (bike.stage === 'listed') {
    const active = bike.meetings.filter(isActive);
    card.append(element('p',`İstenen fiyat · ${money(bike.ask)}`,'spec'));
    if (bike.tradeStrategy) card.append(element('p',STRATEGIES[bike.tradeStrategy],'spec'));
    if (!active.length) card.append(element('p','Müşteri bekleniyor. Yeni günde talep yeniden hesaplanır.','muted'));
    for (const meeting of active) {
      const row = element('div','','offer');
      const details = element('div','');
      details.append(element('b',meeting.profile.name),
        element('p',`${meeting.profile.type} · ${money(meeting.price)}`,'spec'));
      row.append(details,actionButton('Görüş', 'open-buyer', bike.id, false, meeting.id));
      card.append(row);
    }
    card.append(actionButton('Satış ilanını kaldır', 'unlist', bike.id));
  } else if (bike.stage === 'reserved' && bike.reservation) {
    const res = bike.reservation;
    card.append(
      element('p', `Rezerve: ${res.customerName} · ${hasReturned(res,state.day)?'Müşteri döndü':res.extensionRequested?'Ek süre istiyor':'Tahmini dönüş: Gün '+(res.returnDay??res.expiresDay)} · Kapora: ${money(res.deposit)} · Son gün: ${res.expiresDay}`, 'spec'),
      element('p', `Anlaşılan fiyat · ${money(res.agreedPrice)}`, 'spec'),
      actionButton('Rezerve Müşteriyle Görüş', 'open-buyer', bike.id, false, res.meetingId),
    );
  }
  if (!['unchecked','inspected'].includes(bike.stage) && historicalIssues(visibleDamageBike(bike)).length) {
    card.append(issueDetails(bike,{active:false}));
  }
  card.append(insuranceControls(bike));
  if (state.branches.length>1 && ['unchecked','inspected','ready'].includes(bike.stage)) {
    card.append(destinationForm('transfer-bike',bike.id,activeBranch().id));
  }
  return card;
}

function bikeSpecs(bike) {
  const model = specsFor(bike);
  const specs = [String(bike.year), `${numeric.format(bike.km)} km`, `Kondisyon %${visibleDamageBike(bike).condition ?? 100}`];
  if (model) specs.unshift(`${numeric.format(model.cc)} cc`, `${numeric.format(model.hp)} bg`);
  if (bike.colorName) specs.push(bike.colorName);
  return specs.join(' · ');
}

function openBike(bike,from3d=false) {
  bike=visibleDamageBike(bike);
  const model = modelOf(bike);
  const currentDamage = visualDamageDescription(bike);
  const beforeRepair = {...bike,disclosure:undefined,faults:bike.lastRepair?.fixed ?? []};
  // The completed report supplies the old faults; the matching repair records retain their impact codes.
  beforeRepair.damageRecords = bike.damageRecords?.filter(record=>record.codes.some(code=>beforeRepair.faults.includes(code)))
    .map(record=>({...record,method:undefined}));
  const previousDamage = visualDamageDescription(beforeRepair);
  const reference = byId('detail-reference');
  reference.hidden = !bike.lastRepair?.fixed?.length || !currentDamage && !previousDamage;
  byId('detail-image-label').hidden = reference.hidden;
  const currentLabel = currentDamage ? 'Hasarlı' : 'Tamir sonrası';
  byId('detail-image-label').textContent = currentLabel;
  byId('detail-image').setAttribute('aria-label',[bike.name,currentDamage].filter(Boolean).join(' · '));
  renderSprite(byId('detail-image'),byId('detail-image-missing'),bike,byId('detail-representative'),{damage:true});
  if (!reference.hidden) {
    const referenceLabel = currentDamage ? 'Sağlam referans' : 'Tamir öncesi';
    byId('detail-reference-label').textContent = referenceLabel;
    byId('detail-reference-image').setAttribute('aria-label',
      [bike.name,referenceLabel,currentDamage ? '' : previousDamage].filter(Boolean).join(' · '));
    renderSprite(byId('detail-reference-image'),byId('detail-reference-missing'),
      currentDamage ? {...bike,faults:[]} : beforeRepair,undefined,{damage:true});
  }
  byId('detail-name').textContent = bike.name;
  byId('detail-class').textContent = categoryLabel[model?.category] ?? '';
  byId('detail-spec').textContent = `${bikeSpecs(bike)} · ${pdiStatus(bike)||stages[bike.stage]}`;
  const facts = byId('graphics-detail-facts');
  facts.hidden = !from3d;
  if (from3d) {
    const condition = conditionBreakdown(bike);
    facts.replaceChildren(...[
      ['Mekanik kondisyon',`%${condition.mechanical}`],['Görsel kondisyon',`%${condition.visual}`],
      ['Yapısal kondisyon',`%${condition.structural}`],['Alış fiyatı',money(bike.noticeCosts?.purchase ?? bike.price)],
      [bike.ask ? 'Satış ilanı' : 'Piyasa değeri',money(bike.ask ?? roadValue(visibleDamageBike(bike)))],
    ].flatMap(([label,value])=>[element('dt',label),element('dd',value)]));
  }
  byId('bike-detail').showModal();
  garageGraphics.inspect(bike,model,from3d);
}

const lazyMarketImages = new WeakMap();
const marketObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries=>{
  for (const {target,isIntersecting} of entries) {
    if (!isIntersecting) continue;
    marketObserver.unobserve(target);
    const job = lazyMarketImages.get(target);
    if (job && target.isConnected) renderSprite(...job);
    lazyMarketImages.delete(target);
  }
},{rootMargin:'96px 0px'}) : null;

function listingStatusLabel(listing) {
  const grade = listingGrade(visibleDamageBike(listing));
  if (grade==='clean' || grade==='neglected' || grade==='totaled') return gradeLabel[grade];
  const faults = activeIssues(visibleDamageBike(listing));
  if (faults.some(code=>PARTS[code].kind==='accident')) return gradeLabel[grade];
  if (faults.some(code=>PARTS[code].kind==='mechanical')) {
    return {heavy:'Ağır mekanik arıza',moderate:'Orta mekanik arıza',light:'Hafif mekanik arıza'}[grade];
  }
  if ((visibleDamageBike(listing).damageHistory ?? []).length) {
    return {heavy:'Onarılmış ağır hasar',moderate:'Onarılmış orta hasar',light:'Onarılmış hafif hasar'}[grade];
  }
  return gradeLabel[grade];
}

function listingClass(listing) {
  const model = modelOf(listing);
  return [categoryLabel[model?.category],segmentLabel[model?.segment],listingStatusLabel(listing)].filter(Boolean).join(' · ');
}

function marketCard(listing) {
  const card = actionButton('', 'open-listing',listing.id);
  card.className = 'listing-row';
  card.setAttribute('aria-label',`${listing.name} · ${provinceName(listing.province)} · ${money(listing.price)} · İlan detayı`);
  const media = element('span','','listing-media');
  const image = document.createElement('canvas');
  image.hidden = true;
  image.setAttribute('aria-hidden','true');
  const fallback = element('span','Görsel yok','missing-image');
  fallback.hidden = true;
  const label = element('span','Temsili görsel','representative-label');
  label.hidden = true;
  media.append(image,fallback,label);
  if (marketObserver) {
    lazyMarketImages.set(media,[image,fallback,listing,label,{damage:true,compact:true}]);
    marketObserver.observe(media);
  } else renderSprite(image,fallback,listing,label,{damage:true,compact:true});

  const forecast = purchaseForecast(listing,listing.price,branchProvince(activeBranch()),state.economy);
  const details = element('span','','listing-details');
  details.append(element('strong',listing.name,'listing-name'),
    element('span',`${listing.year} · ${numeric.format(listing.km)} km · ${listing.colorName || 'Renk belirtilmedi'}`,'spec listing-meta'),
    element('span',provinceName(listing.province),'spec listing-meta'),
    element('span',`Kondisyon %${visibleDamageBike(listing).condition ?? 100} · ${listingStatusLabel(listing)}`,'spec listing-meta'));
  const values = element('span','','listing-values');
  values.append(element('strong',money(listing.price),'price'),
    element('span',`Nakliye ${money(forecast.delivery.fee)} · ${deliveryLabel(forecast.delivery)}`,'spec'),
    element('span',`Tahmini net ${forecast.profit < 0 ? 'zarar' : 'kâr'} ${signed(forecast.profit)}`,'spec'));
  card.append(media,details,values);
  return card;
}

const percentage = new Intl.NumberFormat('tr-TR',{style:'percent',maximumFractionDigits:2});

function signedRatio(amount,ratio) {
  if (amount===0) return money(0);
  return `${signed(amount)} · ${percentage.format(Math.abs(ratio)<.00005 ? 0 : ratio)}`;
}

function priceSummaryRow(label,value,id) {
  const row = element('div','','valuation-row');
  const output = element('dd',value);
  if (id) output.id = id;
  row.append(element('dt',label),output);
  return row;
}

function renderInspectionSummary(container,analysis,meeting = false) {
  const summary = element('dl','','price-summary-rows inspection-summary');
  const status = analysis.pending ? 'Ekspertiz sürüyor' : analysis.completed ? 'Ekspertiz tamamlandı' : 'Ekspertiz yapılmadı';
  summary.append(
    priceSummaryRow('Ekspertizle bulunan ek kayıp',analysis.completed
      ? signedRatio(-analysis.difference,-analysis.differenceShare) : status,meeting ? 'live-inspection-difference' : ''),
    priceSummaryRow('Hasar kaynaklı toplam kayıp',signedRatio(-analysis.damageLoss,-analysis.damageLossShare),
      meeting ? 'live-damage-loss' : ''),
    priceSummaryRow('Tahmini tamir maliyeti',money(analysis.cost)));
  container.replaceChildren(summary);
}

function refreshOfferPreview(view) {
  const editing = view.canNegotiate && byId('purchase-offer-editor').open;
  const amount = editing ? view.draft : view.analysis.offer;
  const preview = purchasePreview(view.analysis,amount);
  const input = byId('player-offer');
  const offerAccepted = Boolean(preview && input.validity.valid && view.draft<=view.analysis.offer);
  byId('meeting-submit-offer').disabled = !editing || !offerAccepted;
  byId('offer-warning').textContent = editing && preview && view.draft>view.analysis.offer
    ? 'Gönderilecek teklif satıcının fiyatını aşamaz.' : '';
  const range = byId('player-offer-range');
  range.setAttribute('aria-valuetext',money(range.valueAsNumber));
  const extra = preview ? Math.round((view.analysis.offer-preview.amount)*100)/100 : undefined;
  byId('live-seller-discount').textContent = signedRatio(view.analysis.discount,view.analysis.discountShare);
  byId('live-extra-discount').textContent = extra===undefined ? '—' : signedRatio(extra,extra/view.analysis.offer);
  for (const [id,amount,ratio,colored] of [
    ['live-advantage',preview?.advantage,preview?.advantageShare,true],
    ['live-potential-discount',preview?.discount,preview?.discountShare,true],
    ['live-total-cost',preview?.total,null,false],
    ['live-sale-profit',preview?.profit,preview?.profitShare,true],
  ]) {
    const output = byId(id);
    output.textContent = amount === undefined ? '—' : ratio === null ? money(amount) : signedRatio(amount,ratio);
    output.classList.toggle('negative',colored && amount<0);
    output.classList.toggle('positive',colored && amount>0);
  }
}

function showOfferEditor(view,analysis,meeting,canNegotiate) {
  const input = byId('player-offer');
  const range = byId('player-offer-range');
  const maximum = Math.min(Number.MAX_SAFE_INTEGER/100,Math.max(analysis.initialPrice,analysis.offer)*2);
  input.max = range.max = String(maximum);
  view.draft ??= meeting.playerOffer ?? analysis.offer;
  if (meeting.status==='agreed') view.draft = analysis.offer;
  view.analysis = analysis;
  view.canNegotiate = canNegotiate;
  const editor = byId('purchase-offer-editor');
  editor.hidden = !canNegotiate;
  if (!canNegotiate) editor.open = false;
  input.disabled = range.disabled = !canNegotiate;
  for (const shortcut of byId('offer-shortcuts').querySelectorAll('button')) {
    shortcut.disabled = !canNegotiate || analysis.offer<=Number(shortcut.dataset.discount);
  }
  const amount = canNegotiate ? view.draft : analysis.offer;
  if (input.valueAsNumber!==amount) input.value = Number.isFinite(amount) ? String(amount) : '';
  syncOfferRange(view,amount);
  refreshOfferPreview(view);
}

function syncOfferRange(view,amount) {
  byId('player-offer-range').value = String(Number.isFinite(amount) ? amount : view.analysis.offer);
}

function setOfferDraft(view,amount,source) {
  if (!view?.canNegotiate || !byId('purchase-offer-editor').open) return;
  view.draft = amount;
  if (source!=='input') byId('player-offer').value = String(amount);
  if (source!=='range') syncOfferRange(view,amount);
  refreshOfferPreview(view);
}
byId('purchase-offer-editor').addEventListener('toggle',()=>{
  if (meetingView?.analysis && byId('meeting').open) refreshOfferPreview(meetingView);
});
byId('player-offer').addEventListener('input',event=>setOfferDraft(meetingView,event.target.valueAsNumber,'input'));
byId('player-offer-range').addEventListener('input',event=>setOfferDraft(meetingView,event.target.valueAsNumber,'range'));
byId('offer-shortcuts').addEventListener('click',event=>{
  const button = event.target.closest('button[data-discount]');
  if (!button || button.disabled || !meetingView?.analysis) return;
  const offer = meetingView.analysis.offer;
  setOfferDraft(meetingView,(Math.round(offer*100)-Number(button.dataset.discount)*100)/100,'shortcut');
});

function renderPurchaseAnalysis(container, analysis, meeting = false) {
  const pair = (label,value,tone = '')=>{
    const row = element('div','','valuation-row');
    row.append(element('dt',label),element('dd',value,tone));
    return row;
  };
  const share = ratio=>percentage.format(ratio);
  const loss = (amount,ratio)=>amount===0 ? money(0) : `${money(amount)} · ${share(ratio)}`;
  const delta = amount=>amount ? signed(amount) : money(0);
  const advantage = analysis.advantage > 0 ? 'Teklif avantajı' : analysis.advantage < 0 ? 'Teklif dezavantajı' : 'Piyasayla fiyat farkı';
  const comparison = element('dl','','valuation-list');
  comparison.append(
    pair('Hasarsız piyasa değeri',money(analysis.clean)),
    priceSummaryRow('Ekspertiz öncesi tahmini piyasa değeri',money(analysis.beforeInspection),meeting ? 'live-before-value' : ''));
  if (!meeting) comparison.append(priceSummaryRow('Satıcının pazarlık indirimi',signedRatio(analysis.discount,analysis.discountShare)));
  if (meeting) comparison.prepend(priceSummaryRow('Başlangıç ilan fiyatı',money(analysis.initialPrice),'live-start-price'));
  else if (analysis.offer!==analysis.initialPrice) comparison.append(pair('Satıcının güncel teklifi',money(analysis.offer)));
  if (!meeting) comparison.append(
    pair(advantage,loss(Math.abs(analysis.advantage),Math.abs(analysis.advantageShare)),
      analysis.advantage < 0 ? 'negative' : analysis.advantage > 0 ? 'positive' : ''));

  const damage = element('details','','valuation-group');
  const depreciation = element('dl','','valuation-list');
  depreciation.append(...analysis.findings.map(item=>pair(PARTS[item.code].name,loss(item.loss,item.share))));
  depreciation.append(pair('Diğer beyan edilen hasar ve yıpranma',money(analysis.otherLoss)),
    pair('Toplam değer kaybı',loss(analysis.totalLoss,analysis.totalLossShare)),
    pair('Onarım sonrası kalıcı değer kaybı',loss(analysis.permanentLoss,analysis.permanentLossShare)));
  damage.append(element('summary','Hasar bazında değer kaybı'),depreciation,
    element('p','Bulguların katkısı birlikte hesaplanır. Bir hasarın etkisi başka bir bulgunun içinde kalıyorsa satırda 0 TL gösterilir.','spec'));

  const costs = element('dl','','valuation-list');
  const margin = analysis.profit < 0 ? 'Tahmini satış zararı' : 'Tahmini satış kârı';
  costs.append(pair('Ödenen ekspertiz',money(analysis.feesPaid)),
    pair('Garaj ekspertizi tahmini',money(analysis.intakeFee)),
    pair('Nakliye ücreti',money(analysis.delivery.fee)),
    pair('Tamir sonrası tahmini piyasa değeri',money(analysis.afterValue)));
  if (analysis.expectedPrice!==undefined) costs.append(pair('Beklenen kapanış fiyatı',money(analysis.expectedPrice)));
  if (!meeting) costs.append(pair('Tahmini toplam maliyet',money(analysis.total)),
    pair(margin,analysis.profit===0 ? money(0) : `${delta(analysis.profit)} · ${share(analysis.profitShare)}`,
      analysis.profit < 0 ? 'negative' : 'positive'));
  const preserveExpanded = container.querySelector('.valuation-group')?.open;
  damage.open = Boolean(preserveExpanded);
  container.replaceChildren(comparison,damage,costs);
}

function openListing(id) {
  const listing = state.listings.find(item=>item.id === id);
  if (!listing) return;
  listingDetailId = id;
  const previous = visibleListing(listing);
  const pending = listing.inspections?.some(report=>!report.result);
  const dialog = byId('listing-detail');
  byId('listing-name').textContent = listing.name;
  byId('listing-class').textContent = listingClass(previous);
  byId('listing-spec').textContent = `${bikeSpecs(previous)} · ${provinceName(listing.province)}`;
  byId('listing-error').hidden = true;
  byId('listing-image').setAttribute('aria-label',[listing.name,visualDamageDescription(listing)].filter(Boolean).join(' · '));
  renderSprite(byId('listing-image'),byId('listing-image-missing'),listing,byId('listing-representative'),{damage:true,compact:true});
  const analysis = purchaseAnalysis(listing,isActive(listing.seller) ? listing.seller : undefined,branchProvince(activeBranch()),state.economy);
  const payable = listing.price + analysis.delivery.fee;
  byId('listing-prices').replaceChildren(
    metric('İlan fiyatı',money(listing.price)),
    metric('Piyasa değeri',money(analysis.beforeValue))
  );
  renderInspectionSummary(byId('listing-inspection-summary'),analysis);
  if (analysis.delivery.days) byId('listing-inspection-summary').append(element('p',
    `Teslimat · ${deliveryLabel(analysis.delivery)}`,'spec'));
  renderPurchaseAnalysis(byId('listing-analysis-content'),analysis);
  const urgency = SELLER_URGENCY[listing.urgency];
  byId('listing-urgency').textContent = urgency ? `Satıcı aciliyeti · ${urgency.label}` : '';
  const trust = listing.disclosure?.trust;
  const verdict = trust === undefined ? 'Bilinmiyor' : trust>=.7 ? 'Yüksek' : trust>=.23 ? 'Orta' : 'Düşük';
  byId('listing-trust').textContent = `Satıcı geçmişi · ${verdict}`;
  byId('listing-damage').replaceChildren(issueDetails(previous));
  inspectionControls(listing);
  const branch = activeBranch();
  const reason = pending ? 'Ekspertiz bekleniyor' : usedSlots(branch) >= branchCapacity(branch) ? 'Garaj dolu'
    : state.cash < payable ? 'Yetersiz bakiye' : '';
  const buy = actionButton(reason || 'Satın al · '+money(payable),'buy',id,Boolean(reason));
  buy.classList.add('primary');
  const canNegotiate = !pending && (!listing.seller || isActive(listing.seller));
  const talk = actionButton(isActive(listing.seller) ? 'Görüşmeye dön'
    : canNegotiate ? 'Satıcıyla pazarlık' : pending ? 'Ekspertiz bekleniyor' : 'Görüşme kapandı','meet-seller',id,!canNegotiate);
  byId('listing-detail-actions').replaceChildren(talk,buy);
  if (!dialog.open) {
    byId('listing-analysis').open = false;
    dialog.showModal();
    dialog.scrollTop = 0;
  }
}

function renderMarket() {
  const current = state.listings.filter(listing=>listing.inspections?.some(report=>!report.closed) || isActive(listing.seller));
  const follow = byId('inspection-follow');
  follow.hidden = !current.length;
  byId('inspection-follow-list').replaceChildren(...current.map(listing=>{
    const group = element('div','','inspection-shortcut');
    const pending = listing.inspections?.some(report=>!report.result);
    const status = pending ? 'Ekspertiz sürüyor' : isActive(listing.seller) ? 'Açık satıcı görüşmesi' : 'Ekspertiz raporu hazır';
    group.append(element('p',`${listing.name} · ${status}`,'spec'),actionButton('İlanı aç','open-listing',listing.id));
    if (!pending && (!listing.seller || isActive(listing.seller))) group.append(
      actionButton(isActive(listing.seller) ? 'Görüşmeye dön' : 'Satıcıyla pazarlık','meet-seller',listing.id));
    return group;
  }));
  byId('inspection-archive').hidden = !state.inspectionArchive?.length;
  const records = (state.inspectionArchive ?? []).slice(0,archiveLimit).map(item=>{
    const detail = element('details','','risk-panel');
    detail.append(element('summary',`${item.name} · Gün ${item.day}`),...(item.reports ?? []).map(reportCard));
    if (item.listing) detail.append(actionButton('İlanı yeniden aç','resume-inspection',item.id),
      actionButton('Satıcıyla pazarlık','meet-seller',item.id));
    return detail;
  });
  byId('inspection-history').replaceChildren(...records);
  byId('more-inspections').hidden = (state.inspectionArchive?.length ?? 0)<=archiveLimit;
  const readLimit = id => {
    const field = byId(id);
    return field.value === '' ? null : field.valueAsNumber;
  };
  const listings = filterListings(state.listings.map(listing=>visibleListing(listing)), {
    province: Number(byId('filter-province').value),
    brand: byId('filter-brand').value,
    modelId: byId('filter-model').value,
    color: byId('filter-color').value,
    search: byId('market-search').value,
    category: byId('filter-category').value,
    grade: byId('filter-grade').value,
    minYear: readLimit('filter-year'),
    maxYear: readLimit('filter-year-max'),
    sort: byId('filter-sort').value,
    minPrice: readLimit('filter-price-min'),
    maxPrice: readLimit('filter-price'),
    minKm: readLimit('filter-km-min'),
    maxKm: readLimit('filter-km'),
    minCc: readLimit('filter-cc-min'),
    maxCc: readLimit('filter-cc'),
  },bike=>estimatedListingProfit(bike,branchProvince(activeBranch()),state.economy));
  byId('market-count').textContent = `${listings.length} / ${state.listings.length} İLAN`;
  const pages = Math.max(1,Math.ceil(listings.length / LISTINGS_PER_PAGE));
  marketPage = Math.min(marketPage,pages - 1);
  byId('market-pagination').hidden = pages < 2;
  byId('market-page-number').textContent = `${marketPage + 1} / ${pages}`;
  byId('market-prev').disabled = marketPage === 0;
  byId('market-next').disabled = marketPage + 1 === pages;
  const first = marketPage * LISTINGS_PER_PAGE;
  marketObserver?.disconnect();
  byId('market').replaceChildren(...(listings.length
    ? listings.slice(first,first + LISTINGS_PER_PAGE).map(marketCard)
    : [element('p', 'Filtrelere uyan ilan bulunamadı.', 'muted')]));
}

function metric(label, value) {
  const card = element('div', '', 'metric');
  card.append(element('span', label, 'spec'), element('strong', value));
  return card;
}

function renderGarage(branch, action, bike) {
  drawGarage ??= createGarageRenderer(byId('garage-scene'),openBike);
  const capacity = branchCapacity(branch);
  const stock=garageStock(branch.garage,capacity);
  const cardList = byId('garage');
  cardList.dataset.occupied = Boolean(branch.garage.length);
  const floor=baseStock(branch);
  const layout = garageLayout(floor);
  const parking = garageParking(layout,branch.garage.filter(v=>v.slot<floor));
  document.querySelector('.garage-overview').textContent =
    `${layout.name} · ${layout.area.toLocaleString('tr-TR')} m² · ${parking.length}/${floor} parkta`;
  const onLift=branch.garage.filter(v=>v.factoryId&&v.internalJob?.liftNo).length;
  byId('garage-stock-summary').textContent =
    `Kapasite ${stock.capacity} · Parkta ${parking.length} · Depoda ${stock.physical-parking.length-onLift} · Nakliyede ${stock.shipping} · Rezerve ${stock.reserved} · Yer ayrılan ${usedSlots(branch)-branch.garage.length} · Boş ${capacity-usedSlots(branch)} · Serviste ${stock.service} · Satışa hazır ${stock.ready}`;
  const assigned = new Map(parking.map(({bike,bay})=>[bike.id,bay.index]));
  if (capacity===2) {
    const byBay = new Map(branch.garage.map(item=>[assigned.get(item.id) ?? item.slot,item]));
    cardList.replaceChildren(...layout.bays.map(({index})=>garageCard(byBay.get(index),index)));
  } else {
    const open = new Set([...cardList.querySelectorAll('details[data-stock-key][open]')].map(item=>item.dataset.stockKey));
    cardList.replaceChildren(...[...branch.garage].sort((a,b)=>
      (assigned.get(a.id) ?? a.slot)-(assigned.get(b.id) ?? b.slot)).map(item=>{
      const bay = assigned.get(item.id) ?? item.slot;
      if (capacity<=10) return garageCard(item,bay);
      const group = element('details','','card stock-card');
      group.dataset.stockKey = `${branch.id}:${item.id}`;
      const summary = element('summary',`${item.name} · ${pdiStatus(item)||stages[item.stage]}`);
      group.append(summary);
      const populate = ()=>{
        if (group.open && group.children.length===1) group.append(garageCard(item,bay));
      };
      group.open = open.has(group.dataset.stockKey);
      populate();
      group.addEventListener('toggle',populate);
      return group;
    }));
  }
  byId('garage-returns').replaceChildren(...(state.waitingReturns ?? []).filter(item=>item.branchId===branch.id)
    .map(item=>actionButton(`İade bekliyor · ${item.bike.name}`,'take-return',item.bike.id,usedSlots(branch)>=capacity)));
  const webgl = garageGraphics.show(parking,floor,branch.id);
  if (!webgl) drawGarage(parking,action,bike,layout,branch.id);
}

function previewUpgrade(id) {
  const branch = state.branches.find(item=>item.id===id);
  const plan = branch && nextBranchTier(branch);
  if (!plan) return;
  upgradePreview = {id,capacity:plan.capacity,increase:plan.increase};
  const layout = garageLayout(plan.capacity);
  const spec = `${branch.name} · ${layout.name} · ${layout.area.toLocaleString('tr-TR')} m² · ${plan.capacity} bölme`;
  byId('garage-upgrade-spec').textContent = spec;
  const confirm = byId('garage-upgrade-confirm');
  confirm.textContent = `Yükselt · ${money(plan.increase)}`;
  confirm.disabled = state.cash<plan.increase;
  byId('garage-upgrade-error').textContent = confirm.disabled ? 'Yükseltme için yeterli nakit yok.' : '';
  const canvas = byId('garage-upgrade-art');
  canvas.setAttribute('aria-label',spec);
  void drawGaragePreview(canvas,layout);
  if (!byId('garage-upgrade').open) byId('garage-upgrade').showModal();
}

byId('garage-upgrade-confirm').addEventListener('click',async ()=>{
  const {id,capacity,increase} = upgradePreview;
  const button = byId('garage-upgrade-confirm');
  button.disabled = true;
  if (!await runAction('upgrade-office',undefined,{capacity,increase},id)) {
    previewUpgrade(id);
    byId('garage-upgrade-error').textContent = byId('notice').textContent || 'Yükseltme tamamlanamadı.';
    return;
  }
  byId('garage-upgrade').close();
  branchId = id;
  showPage('garage');
  render();
});

function field(label,input) {
  const node = element('label',label);
  node.append(input);
  return node;
}

function submitButton(label) {
  const button = element('button',label);
  button.type = 'submit';
  return button;
}

function destinationForm(action,id,source) {
  const form = element('form','','office-form');
  form.dataset.officeAction = action;
  form.dataset.item = id;
  form.dataset.branch = source;
  const select = element('select','');
  select.name = 'destination';
  for (const branch of state.branches) if (branch.id!==source) {
    select.append(new Option(branch.name,String(branch.id)));
    if(action==='transfer-bike')for(const reservationId of getShowroomSnapshot(branch).reservations){
      const choice=new Option(branch.name+' · ayrılan yer #'+reservationId.split(':')[2],String(branch.id));
      choice.dataset.command=JSON.stringify(dealerCommand(branch,'consume',{reservationId}));
      select.append(choice);
    }
  }
  form.append(field('Hedef şube',select),submitButton('Transfer et'));
  return form;
}

function automationForm(branch) {
  const details = element('details','','risk-panel');
  details.append(element('summary','Müdür otomasyonu'));
  const form = element('form','','office-form');
  form.dataset.officeAction = 'set-automation';
  form.dataset.branch = branch.id;
  const settings = branch.automation ?? {maxPrice:0,minProfit:0,budget:0,brand:'',minCc:0,maxCc:3000,buy:false,sell:false};
  for (const [name,label] of [['maxPrice','En yüksek alış (TL)'],['minProfit','En düşük kâr (TL)'],
    ['budget','Günlük bütçe (TL)'],['reserve','Nakit rezervi (TL)'],['minCc','En az cc'],['maxCc','En çok cc']]) {
    const input = element('input','');
    Object.assign(input,{name,type:'number',min:'0',step:'1',required:true,value:String(settings[name] ?? 0)});
    form.append(field(label,input));
  }
  const brand = element('select','');
  brand.name = 'brand';
  brand.append(new Option('Tüm markalar',''),...[...new Set(catalog.map(model=>model.brand))].sort().map(name=>new Option(name,name)));
  brand.value = settings.brand;
  form.append(field('Marka tercihi',brand));
  const partTierSel = element('select','');
  partTierSel.name = 'partTier';
  for (const [val,lbl] of [['oem','Orijinal (OEM)'],['aftermarket','Yan Sanayi'],['used','Çıkma (uygun parçalar)'],['balanced','Dengeli (otomatik)']]) {
    partTierSel.append(new Option(lbl,val));
  }
  partTierSel.value = settings.partTier ?? 'oem';
  form.append(field('Otomatik tamir parçası',partTierSel));
  for (const [name,label] of Object.entries(AUTO_STEPS)) {
    const input = element('input','');
    Object.assign(input,{name,type:'checkbox',checked:stepEnabled(settings,name),disabled:!hasManager(branch)});
    form.append(field(label,input));
  }
  if (!hasManager(branch)) form.append(element('p','Görevde müdür gerekli.','spec'));
  form.append(submitButton('Ayarları kaydet'));
  details.append(form);
  return details;
}

function automationReport(branch) {
  const box = element('details','','risk-panel automation-report');
  box.dataset.reportBranch = branch.id;
  const report = branch.autoReport;
  const soon = nextOfficeAction(branch,state);
  const next = element('p',`Sonraki otomatik kontrol · ${gameDuration(soon)}`,'spec');
  next.dataset.nextOffice = branch.id;
  const staff = workers(branch);
  const wage = staff.reduce((total,worker)=>total+STAFF_ROLES[worker.role].wage,branch.staff*DAILY_WAGE);
  const pending = branch.garage.filter(bike=>!bike.autoPaused && (
    ['internalInspection','internalRepair'].includes(bike.stage)
    || ['unchecked','shipping'].includes(bike.stage) && stepEnabled(branch.automation,'inspect')
    || bike.stage==='inspected' && stepEnabled(branch.automation,'repair')
    || bike.stage==='ready' && stepEnabled(branch.automation,'list')
    || bike.stage==='listed' && (stepEnabled(branch.automation,'sell') || stepEnabled(branch.automation,'negotiate'))));
  const status = element('p',shopStatus(branch,state),'spec');
  status.dataset.automationStatus = '';
  box.append(element('summary','Otomasyon raporu'),status,next,
    element('p',`Bekleyen iş ${pending.length} · Günlük personel gideri ${money(wage)}`,'spec'));
  for (const kind of ['internalInspection','internalRepair']) {
    const jobs = pending.filter(bike=>bike.stage===kind);
    if (!jobs.length) continue;
    if (kind==='internalRepair') {
      const schedule=repairSchedule(workshopView(branch));
      const estimate=schedule.size===jobs.length
        ? gameDuration(Math.max(...Array.from(schedule.values(),job=>job.time))) : 'Usta bekleniyor';
      box.append(element('p',`Tamir sırası · ${jobs.length} iş · ${estimate}`,'spec'));
      continue;
    }
    const projections = inspectionSchedule(branch);
    const duration = projections.size ? gameDuration(Math.max(...Array.from(projections.values(),j=>j.time))) : 'Personel bekleniyor';
    box.append(element('p',`${kind==='internalInspection' ? 'Ekspertiz' : 'Tamir'} sırası · ${jobs.length} iş · ${duration}`,'spec'));
  }
  const view=workshopView(branch);
  for (const person of staff) box.append(element('p',`${person.name} · ${STAFF_ROLES[person.role].name} · ${workerAssignment(view,person)}`,'spec'));
  const line = entry=>`Gün ${entry.day} · ${AUTO_STEPS[entry.step]} · ${entry.name} · ${entry.worker}`;
  const latest = report?.history[0];
  box.append(element('p',latest ? 'Son işlem · '+line(latest) : 'Henüz otomatik işlem kaydı yok','spec'));
  for (const entry of report?.history.filter(item=>['buy','sell'].includes(item.step)) ?? []) box.append(element('p',line(entry),'spec'));
  for (const [reason,count] of Object.entries(report?.rejectionCounts ?? {})) {
    const examples = report.rejections.filter(row=>row.reason===reason).map(row=>row.name).join(', ');
    box.append(element('p',`${count} ret · ${reason} · ${examples}`,'spec'));
  }
  return box;
}

const brandSelection=new Map();
async function visitShowroom(b,saleId){
    const {openShowroom}=await import('./showroom-live.mjs?v=0.27-4711');
    const read=()=>state.branches.find(x=>x.id===b.id);
    openShowroom(read,brandSelection.get(b.id),{
      state:()=>state,saleId,refund:d=>runAction('factory-return',d.vehicleId,d.price,b.id),sale:(id,c)=>runAction('factory-sale',id,c,b.id),
      factory:command=>runAction('factory',undefined,command,b.id),
      bike(id){
        const bike=read()?.garage.find(v=>v.id===id);
        if(bike)openBike(bike);
      },
      navigate(page,brand){
        if(!read())return;
        branchId=b.id;
        if(brand)brandSelection.set(b.id,brand);
        showPage(page);
        render();
        if(page==='business'){
          const target=byId('business').children[state.branches.indexOf(read())]?.querySelector('.dealer-panel');
          target?.scrollIntoView({block:'center'});
          if(brand)target?.querySelector('select')?.focus({preventScroll:true});
        }
      }
    });
  };

function dealerPanel(b){
  const vm=getShowroomSnapshot(b);
  const panel=element('section','','dealer-panel');
  const button=(title,action,fields,disabled=false)=>actionButton(title,'dealer',b.id,disabled,
    JSON.stringify(dealerCommand(b,action,fields)));
  panel.append(element('h4','Showroom S'+vm.showroomLevel+' · Depo D'+vm.warehouseLevel),
    element('p',vm.displayCapacity+' teşhir · '+vm.deliveryCapacity+' teslimat · '+vm.baseStockCapacity+
      ' taban + '+vm.extraStockCapacity+' depo · '+vm.availableStockSlots+' boş yer','spec'),
    element('p','Test tarifesi · Yalnızca yatırım farkı ödenir.','spec'));
  const tour=element('button','Showroom’u aç');
  tour.type='button';
  tour.onclick=()=>visitShowroom(b);
  panel.append(tour);
  for(const [key,name] of [['showroom','Showroom'],['warehouse','Depo']]){
    const q=vm.investmentQuotes.find(item=>item.assetType===key);
    if(!q)continue;
    panel.append(button(name+' '+q.targetLevel+' · '+money(q.amountCents/100),'invest',q,
      !q.eligible||state.cash-(state.depositLiabilities??0)<q.amountCents/100));
    if(!q.eligible)panel.append(element('small',BRANCH_TIERS[q.targetLevel-1].name+' şube gerekli.'));
  }
  panel.append(button('Transfer için yer ayır · '+vm.reservations.length+' ayrıldı','reserve',{},!vm.availableStockSlots));
  if(vm.reservations.length)panel.append(button('Son ayrılan yeri bırak','release',{reservationId:vm.reservations.at(-1)}));
  const select=element('select','');
  select.setAttribute('aria-label','Bayilik markası · '+b.name);
  for(const c of vm.contracts)select.add(new Option(c.brandId+' · '+statusNames[c.status],c.brandId));
  select.value=brandSelection.get(b.id)??vm.contracts[0].brandId;
  const controls=element('div','','dealer-controls');
  const choices={apply:['Başvur','request'],approve:['Değerlendir','evaluate'],activate:['Etkinleştir','accept'],resume:['Yeniden değerlendir','restore'],terminate:['Feshet','terminate']};
  function refresh(){
    brandSelection.set(b.id,select.value);
    const c=vm.contracts.find(x=>x.brandId===select.value);
    const check=review(state,b,c.brandId,vm);
    controls.replaceChildren(element('p',check.criteria+' · Teminat başvuru anında kontrol edilir.','spec'),
      element('p',c.reason||check.reason||'Koşullar uygun.','spec'),
      ...c.allowedActions.filter(a=>choices[a]).map(a=>button(...choices[a],{brandId:c.brandId})));
  }
  select.addEventListener('change',refresh);refresh();
  panel.append(element('h4','Bayilik yönetimi'),element('p','Sıfır satışlar için aktif bayilik ve tamamlanmış PDI gerekir.','spec'),select,controls);
  return panel;
}

function renderBusiness() {
  const open = new Set([...document.querySelectorAll('.automation-report[open]')].map(item=>item.dataset.reportBranch));
  const cards = state.branches.map(branch=>{
    const card = element('article','','card business-card');
    const plan = nextBranchTier(branch);
    const scoped = {...state,ledger:state.ledger.filter(row=>row.branchId===branch.id),
      sales:state.sales.filter(row=>row.branchId===branch.id),financeSnapshots:[]};
    const summary = financeReport(scoped,assets(state),1);
    const today = summary.today;
    card.append(element('h3',branch.name),
      element('p',`${provinceName(branchProvince(branch))} · ${BRANCH_TIERS[branch.tier]?.name ?? 'Mevcut şube'} · ${branch.garage.length}/${branchCapacity(branch)} motosiklet · ${staffCount(branch)} çalışan`,'spec'),
      element('p',`Günlük sabit gider ${money(operatingCost(branch))}`,'spec'),
      element('p',`Bugün gelir ${money(today.revenue)} · gider ${money(today.operatingCost)} · net kâr ${signed(today.profit)}`,'spec'),
      element('p',`Satış ${summary.totals.salesCount} · Toplam gelir ${money(summary.totals.revenue)} · Net kâr ${signed(summary.totals.profit)}`,'spec'),
      plan ? actionButton(`${plan.name} önizlemesi · ${money(plan.increase)}`,'preview-upgrade',branch.id)
        : element('p','En yüksek şube seviyesi','spec'));
    const wsLv = workshopLevel(branch);
    const wsOpt = workshopUpgradeOption(branch, state.trade?.reputation ?? 0);
    card.append(element('p',`Atölye: Seviye ${wsLv} (${workshopLiftCount(branch)} Lift)`,'spec'));
    if (wsOpt) {
      const wsBtn = actionButton(`Atölyeyi Seviye ${wsOpt.level}'e Yükselt · ${money(wsOpt.cost)}`,'upgrade-workshop',branch.id,!wsOpt.eligible || state.cash < wsOpt.cost,wsOpt.level);
      card.append(wsBtn);
      if (!wsOpt.eligible) card.append(element('p',wsOpt.reasons.join(' · '),'spec'));
    } else {
      card.append(element('p','En yüksek atölye seviyesi (8 Lift)','spec'));
    }
    card.append(dealerPanel(branch),automationForm(branch));
    const automation = automationReport(branch);
    automation.open = open.has(String(branch.id));
    card.append(automation);
    return card;
  });
  byId('business').replaceChildren(...cards);
}

function personnelDeadline(due) {
  const node = element('span',countdownText(due),'spec');
  node.dataset.staffDue = due;
  return node;
}

function updatePersonnelClock(now) {
  for (const node of byId('staff-page').querySelectorAll('[data-staff-due]')) {
    node.textContent = countdownText(Number(node.dataset.staffDue),now);
  }
}

function renderPersonnel() {
  const branch = activeBranch();
  byId('staff-branch').textContent = branch.name;
  const summary = personnelSummary(workshopView(branch),gameTime(state.day,state.clock?.offset));
  byId('staff-overview').replaceChildren(metric('Görevde',summary.onDuty),
    metric('Eğitimde',summary.inTraining),metric('Transferde',summary.inTransit));
  byId('staff-queue').replaceChildren(...(summary.queues.length ? summary.queues.map(queue=>{
    const row = element('li','','management-item');
    row.append(element('strong',`${queue.label} · ${queue.count} iş`),
      element('p',queue.due===null ? 'Personel bekleniyor' : queue.head.name,'spec'));
    if (queue.due!==null) row.append(personnelDeadline(queue.due));
    return row;
  }) : [element('li','Atölyede bekleyen iş yok.','spec')]));
  byId('staff-missing').hidden = !summary.missing.size;
  byId('staff-missing-list').replaceChildren(...Array.from(summary.missing,([role,work])=>
    element('li',`${STAFF_ROLES[role].name} bekleniyor · ${work.join(', ')}`,'spec')));
  const cards = workers(branch).map(worker=>{
    const card = element('article','','card business-card');
    const role = STAFF_ROLES[worker.role];
    const disabled = Boolean(worker.training || worker.travel);
    const assignment = summary.assignments.get(worker.id);
    card.append(element('h3',worker.name),element('p',`${role.name} · ${money(role.wage)}/gün`,'spec'),
      element('p',`Deneyim ${worker.experience} · Beceri ${worker.skill} · Motivasyon ${worker.motivation}`,'spec'),
      element('p',`Hız ${worker.speed} · Kalite ${worker.quality}`,'spec'),
      element('p',worker.travel ? 'Bu şubeye transferde' : assignment.label,'spec'));
    if (assignment.due!==null) card.append(personnelDeadline(assignment.due));
    card.append(actionButton(`Eğitim · ${money(TRAINING_COST)}`,'train-worker',worker.id,disabled || state.cash<TRAINING_COST),
      actionButton('İşten çıkar','fire-worker',worker.id,disabled));
    if (!disabled && state.branches.length>1) card.append(destinationForm('transfer-worker',worker.id,branch.id));
    return card;
  });
  if (branch.staff) {
    const legacy = element('article','','card business-card');
    legacy.append(element('p',`${branch.staff} mevcut usta · ${money(DAILY_WAGE)}/gün`,'spec'),
      actionButton('Bir ustayı çıkar','fire',branch.id));
    cards.unshift(legacy);
  }
  byId('staff-list').replaceChildren(...(cards.length ? cards : [element('p','Bu şubeye henüz personel alınmadı.','spec')]));
}

byId('office-province').append(...PROVINCES.map(province=>new Option(province.name,String(province.id))));
byId('office-tier').append(...BRANCH_TIERS.map((tier,index)=>
  new Option(`${tier.name} · ${tier.capacity} motosiklet · ${money(tier.cost)}`,String(index))));
byId('staff-role').append(...Object.entries(STAFF_ROLES).map(([id,role])=>new Option(`${role.name} · ${money(role.wage)}/gün`,id)));
document.addEventListener('submit',event=>{
  const form = event.target;
  const action = form.dataset.officeAction;
  if (!action) return;
  event.preventDefault();
  const data = new FormData(form);
  const branch = Number(form.dataset.branch) || branchId;
  const value = name=>Number(data.get(name));
  const reserved=action==='transfer-bike'&&form.elements.destination.selectedOptions[0]?.dataset.command;
  const amount = reserved ? JSON.parse(reserved) : action==='open-office' ? {province:value('province'),tier:value('tier')}
    : action==='hire-worker' ? data.get('role')
    : action==='set-automation' ? {maxPrice:value('maxPrice'),minProfit:value('minProfit'),budget:value('budget'),
      reserve:value('reserve'),minCc:value('minCc'),maxCc:value('maxCc'),brand:data.get('brand'),
      partTier:data.get('partTier') || 'oem',
      ...Object.fromEntries(Object.keys(AUTO_STEPS).map(step=>[step,data.has(step)]))}
    : value('destination');
  runAction(action,form.dataset.item,amount,branch);
});

const renderFinance = createFinanceView({byId,element,metric,money,signed,repairForecast,
  inspectionFee:INSPECTION_FEE,loanLimit:LOAN_LIMIT,tradeSummary,issueDetails,reportCard,loadArchive:loadArchiveHistory});

function render(action, animationBike) {
  const branch = activeBranch();
  const cashChange = dailyCashMovement(state.ledger,state.day);
  const worth = assets(state);
  byId('cash').textContent = money(state.cash);
  byId('day').textContent = String(state.day).padStart(2, '0');
  byId('capacity').textContent = `${branch.garage.length} / ${branchCapacity(branch)}`;
  byId('profit').textContent = signed(cashChange);
  byId('profit').className = cashChange < 0 ? 'negative' : cashChange > 0 ? 'positive' : '';
  const select = byId('branch');
  if (select.options.length !== state.branches.length) {
    select.replaceChildren(...state.branches.map(item => new Option(item.name, item.id)));
  }
  select.value = branchId;
  if (currentPage === 'home') {
    galleryView.overview();
    byId('home-summary').replaceChildren(metric('Toplam varlık', money(worth.total)),
      metric('Banka borcu',money(state.debt)), metric('Fabrika borcu',money(risk(state).debt)), metric('Aktif şube iş kapasitesi', `${repairCapacity(branch)} saat/gün`),
      metric('Toplam şube sayısı', state.branches.length),metric('İşletme itibarı',`${state.trade.reputation} / 100`));
  }
  if (currentPage === 'garage') renderGarage(branch, action, animationBike);
  if (currentPage === 'service') renderServicePage(branch);
  if (currentPage === 'market') {
    refreshMarketColors();
    renderMarket();
  }
  if (currentPage === 'market-analysis') marketAnalysis.refresh();
  if (currentPage === 'business') renderBusiness();
  if (currentPage === 'gallery-profile') {galleryView.detail();serviceCRM(byId('service-crm'),state);}
  if (currentPage === 'competition') competitionView.render();
  if (currentPage === 'marketing') marketingView.render();
  if (currentPage === 'staff') renderPersonnel();
  if (currentPage === 'finance') { renderFinance(state,worth); saleUI.finance(state); serviceAccounts(byId('service-accounts'),state,loadArchiveHistory); }
  renderComplaints();
  updateSave();
}

let garagePosition;
function showPage(page) {
  if (page!=='garage' && currentPage==='garage') {
    garagePosition = {branchId, top:window.scrollY};
    garageGraphics.leave();
  }
  if (page!=='service' && currentPage==='service') { serviceRequest++; serviceStage?.leave(); }
  currentPage = page;
  document.body.dataset.view = page;
  document.querySelectorAll('.page').forEach(section => { section.hidden = section.id !== `${page}-page`; });
  document.querySelectorAll('.bottom-nav button').forEach(button => {
    if (button.dataset.page === (page==='market-analysis' ? 'market' : (['competition','staff','marketing'].includes(page)) ? 'business' : page==='gallery-profile' ? 'home' : page)) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  });
  window.scrollTo(0,0);
}

async function runAction(action, id, amount, targetBranch = branchId) {
  if (!state || !saveAvailable || busy) return false;
  busy = true;
  const oldBike = action === 'sell' ? activeBranch().garage.find(bike=>bike.id === id) : undefined;
  try {
    const result = await transact(action,id,amount,targetBranch);
    if (result.error) {
      acceptTime(result.state);
      throw result.error;
    }
    if (action === 'toggle-clock' || action === 'hold-buyer') {
      acceptTime(result.state);
      if (action === 'toggle-clock') startTicker();
      return true;
    }
    state = result.state;
    if(result.event)window.dispatchEvent(new CustomEvent("motor:dealer",{detail:result.event}));
    updateNotifications(state);
    const isPurchase = ['buy','buy-negotiated'].includes(action);
    const animationBike = isPurchase
      ? state.branches.find(branch=>branch.id===targetBranch).garage.find(bike=>bike.id===id) : oldBike;
    if (isPurchase) {
      if (byId('listing-detail').open) byId('listing-detail').close();
      branchId = targetBranch;
      showPage('garage');
    }
    render(isPurchase && animationBike.stage !== 'shipping' ? 'buy' : action,animationBike);
    if (result.message) notice(result.message);
    clockDisplay();
    return true;
  } catch (error) {
    if(error instanceof SaveWriteError)stopSaving(error);
    else notice(error.message,true);
    if (action === 'borrow' || action === 'repay') byId('credit-message').textContent = error.message;
    if (byId('meeting').open) {
      byId('meeting-error').textContent = error.message;
      byId('meeting-error').hidden = false;
    } else if (byId('listing-detail').open) {
      byId('listing-error').textContent = error.message;
      byId('listing-error').hidden = false;
    }
    return false;
  } finally { busy = false; }
}

document.addEventListener('click', async event => {
  const button = event.target.closest('button');
  if (!state || !button || button.disabled) return;
  const { page, action, id, index } = button.dataset;
  if (page) {
    const restore = page==='garage' && currentPage!=='garage' && garagePosition?.branchId===branchId;
    showPage(page);
    render();
    if (restore) window.scrollTo(0,garagePosition.top);
    if (page === 'market') byId('market-title').scrollIntoView({block:'start'});
  } else if (action === 'show-complaints') {
    const panel = byId('complaint-notices');
    panel.open = true;
    panel.scrollIntoView({block:'start'});
  } else if (action === 'more-inspections') {
    archiveLimit += 20;
    renderMarket();
  } else if (action === 'dealer') {
    const command=JSON.parse(index);
    if(['terminate','expire'].includes(command.action)&&!confirm(command.brandId+' sözleşmesi sona ersin mi?'))return;
    await runAction('dealer',undefined,command,Number(id));
  } else if (action === 'preview-upgrade') {
    previewUpgrade(Number(id));
  } else if (action === 'open-listing') {
    openListing(id);
  } else if (action === 'open-buyer') {
    if (await runAction('hold-buyer',id,index)) openMeeting(id,index,'sale');
  } else if (action === 'meet-seller') {
    if (await runAction(action,id)) {
      const seller = state.listings.find(item=>item.id===id)?.seller;
      if (!seller) return;
      sellerReturn = id;
      if (byId('listing-detail').open) byId('listing-detail').close();
      openMeeting(id,seller.id,'purchase');
    }
  } else if (action) {
    const isBranchAction = ['hire','fire','upgrade','upgrade-office','upgrade-workshop'].includes(action);
    const targetBranch = action==='resolve-complaint' ? state.sales.find(sale=>sale.id===id)?.branchId
      : isBranchAction ? Number(id) : branchId;
    const amount = action==='list-strategy' ? {strategy:index,price:button.closest('.card').querySelector('.ask-price input').valueAsNumber}
      : action==='internal-repair' && button.dataset.partSelections ? JSON.parse(button.dataset.partSelections)
      : ['inspect','internal-inspect','policy','pre-inspect','repair','resolve-complaint'].includes(action) ? index : Number(index);
    if (await runAction(action,id,amount,targetBranch)
        && ['pre-inspect','close-inspection','resume-inspection'].includes(action)) openListing(id);
  }
});

function openMeeting(bikeId,meetingId,kind) {
  meetingView = {bikeId,meetingId,kind,branchId};
  byId('meeting-analysis').open = false;
  byId('purchase-offer-editor').open = false;
  byId('meeting-questions').open = false;
  updateMeeting();
  if (!byId('meeting').open) byId('meeting').showModal();
  byId('meeting').scrollTop=0;
}

function renderPortrait(profile) {
  const node = byId('meeting-avatar');
  const fallback = avatarForName(profile.name);
  const imagePath = profile.portrait?.type==='image' ? profile.portrait.src : null;
  node.textContent = fallback;
  if (typeof imagePath==='string' && /^assets\/[a-z0-9/_-]+\.(webp|png)$/.test(imagePath)) {
    const portrait = element('img','');
    portrait.alt = '';
    portrait.src = './'+imagePath;
    portrait.addEventListener('error',()=>{if (portrait.parentNode===node) node.textContent=fallback;},{once:true});
    node.replaceChildren(portrait);
  }
}

function renderQuestions(meeting,isSale) {
  const details = byId('meeting-questions');
  details.hidden = !isSale || !meeting.dialogue;
  if (details.hidden) return;
  const topic = buyerQuestion(meeting);
  const question = QUESTIONS[topic];
  byId('meeting-question-text').textContent = question || 'Şu anda yeni soru yok.';
  const answers = question ? Object.entries(ANSWERS).map(([choice,label])=>{
    const button = element('button',label);
    button.type = 'button';
    button.addEventListener('click',()=>meetingAction('answer-buyer',{meetingId:meeting.id,topic,choice}));
    return button;
  }) : [];
  byId('meeting-answer-actions').replaceChildren(...answers);
  byId('meeting-answer-history').replaceChildren(...meeting.dialogue.answers.map(answer=>
    element('li',`${QUESTIONS[answer.topic]} · ${ANSWERS[answer.choice]}`)));
}

function updateMeeting() {
  const view = meetingView;
  const isSale = view.kind === 'sale';
  const bike = isSale
    ? state.branches.find(branch=>branch.id === view.branchId)?.garage.find(item=>item.id === view.bikeId)
    : state.listings.find(item=>item.id === view.bikeId);
  const meeting = isSale ? bike?.meetings?.find(item=>item.id === view.meetingId) : bike?.seller;
  if (!meeting) { byId('meeting').close(); return; }
  const {profile} = meeting;
  byId('meeting-title').textContent = isSale ? 'Müşteri görüşmesi' : 'Satıcı görüşmesi';
  byId('meeting-role').textContent = profile.fictional ? 'Kurgusal oyun karakteri' : isSale ? profile.type : 'İKİNCİ EL PAZARI';
  renderPortrait(profile);
  renderQuestions(meeting,isSale);
  byId('meeting-name').textContent = profile.name;
  byId('meeting-job').textContent = profile.fictional ? `${profile.job} · ${profile.income}`
    : `${profile.age} yaş · ${profile.job}`;
  const retBadge = byId('meeting-returning-badge');
  if (retBadge) {
    const label = meeting.returningOffer ? 'Yeniden teklif veren müşteri' : meeting.returning ? 'Tekrar gelen müşteri' : '';
    retBadge.hidden = !label;
    retBadge.textContent = label;
  }
  const tagsEl = byId('meeting-profile-tags');
  if (tagsEl) {
    const parts = [];
    if (profile.goal) parts.push(`Amaç: ${profile.goal}`);
    if (Number.isFinite(profile.experience)) parts.push(`${profile.experience} yıl deneyim`);
    if (profile.personality) parts.push(`${profile.personality} · Pazarlık ${profile.skill}/5`);
    tagsEl.hidden = !isSale || !parts.length;
    tagsEl.textContent = parts.join(' · ');
  }
  const objEl = byId('meeting-objections');
  if (objEl) {
    const objs = isSale && meeting.objections?.length ? meeting.objections : [];
    objEl.hidden = !objs.length;
    objEl.replaceChildren(...objs.map(text => element('li', text)));
  }
  byId('meeting-speech').textContent = meeting.speech;
  const evidence = byId('meeting-evidence');
  const concealed = isSale && bike.disclosureMode==='conceal';
  const reports = bike.inspections?.filter(report=>report.result) ?? [];
  const verified = !isSale ? verifiedFindings(bike) : [];
  evidence.hidden = isSale ? !meeting.request && (concealed || !historicalIssues(visibleDamageBike(bike)).length) : !reports.length;
  const wasOpen=evidence.querySelector('details')?.open && byId('meeting').open;
  evidence.replaceChildren();
  if (!evidence.hidden) {
    const details = element('details','','risk-panel');
    const title = !isSale ? 'Pazarlıkta ekspertiz bulguları'
      : meeting.request==='inspection' ? 'Müşteri ekspertiz istedi' : 'Müşteri hasar kaydını inceliyor';
    details.append(element('summary',title));
    if (!isSale) {
      const findings = verified.map(code=>PARTS[code].name).join(', ');
      details.append(element('p',findings || 'İncelenen alanlarda hasar tespit edilmedi.','spec'));
      for (const report of reports) details.append(reportCard(report));
    } else if (concealed) details.append(element('p','Hasar bilgisi paylaşılmadı.','spec'));
    else {
      details.append(issueDetails(bike,{active:false}));
      for (const report of bike.inspections ?? []) if (report.result) details.append(reportCard(report));
      if (bike.garageInspection) details.append(reportCard(bike.garageInspection, bike));
      if (bike.lastRepair) details.append(repairComparison(bike.lastRepair,'Son onarım'));
    }
    details.open=!!wasOpen;
    evidence.append(details);
  }
  const rights = Math.min((meeting.maxRounds ?? MAX_ROUNDS) - meeting.round,meeting.patience);
  byId('meeting-round').textContent = `Sabır ${meeting.patience}/${profile.patience} · Kalan hak ${meeting.status === 'open' ? rights : 0}`;
  byId('meeting-patience').max = profile.patience;
  byId('meeting-patience').value = meeting.patience;
  byId('meeting-bike').textContent = bike.name;
  byId('meeting-spec').textContent = bikeSpecs(isSale ? bike : visibleListing(bike));
  byId('meeting-image').setAttribute('aria-label',bike.name);
  renderSprite(byId('meeting-image'),byId('meeting-image-missing'),bike,byId('meeting-representative'),{damage:true,compact:true});
  const forecast = isSale ? null : purchaseAnalysis(bike,meeting,branchProvince(state.branches.find(branch=>branch.id===view.branchId)),state.economy);
  const value = isSale ? roadValue(visibleDamageBike(bike)) : forecast.beforeValue;
  byId('meeting-price-label').textContent = isSale && meeting.promotion ? `Müşteri teklifi · %${meeting.promotion.discount} kampanya indirimi`
    : isSale ? 'Müşteri teklifi' : 'Satıcının fiyatı';
  byId('live-seller-price').textContent = money(meeting.price);
  byId('live-after-value').textContent = money(value);
  byId('meeting-analysis').hidden = isSale;
  byId('meeting-inspection-summary').hidden = isSale;
  byId('meeting-metrics').hidden = !isSale;
  byId('meeting-bars').hidden = !isSale;
  if (!isSale) byId('buyer-price-change').hidden = true;
  if (forecast) {
    renderInspectionSummary(byId('meeting-inspection-summary'),forecast,true);
    renderPurchaseAnalysis(byId('meeting-analysis-content'),forecast,true);
  } else renderSaleMetrics(bike,meeting,value);
  byId('meeting-error').hidden = true;
  const active = isActive(meeting);
  const canNegotiate = !(isSale && bike.reservation) && meeting.status==='open' && rights>0 && (isSale || !bike.inspections?.some(report=>!report.result));
  byId('live-purchase-prices').hidden = isSale;
  const negotiateButton = byId('meeting-negotiate');
  negotiateButton.textContent = 'Pazarlık yap';
  negotiateButton.disabled = !canNegotiate;
  negotiateButton.hidden = !isSale && !canNegotiate;
  byId('meeting-actions').classList.toggle('without-negotiation',negotiateButton.hidden);
  if (!isSale) showOfferEditor(view,forecast,meeting,canNegotiate);
  saleUI.show(view,visibleDamageBike(bike),meeting,isSale,active,state);
  const histPanel = byId('meeting-history-panel');
  const histList = byId('meeting-history-list');
  if (histPanel && histList) {
    const log = isSale && meeting.negotiationLog?.length ? meeting.negotiationLog : [];
    histPanel.hidden = !log.length;
    histList.replaceChildren(...log.map(entry =>
      element('li', `Tur ${entry.round} · ${entry.actor === 'player' ? 'Galeri' : profile.name}: ${money(entry.price)} — ${entry.text}`)
    ));
  }
  byId('meeting-reject').hidden = !active || Boolean(isSale && bike.reservation);
  byId('meeting-reject').textContent = isSale ? 'Görüşmeyi bitir' : 'Reddet';
  byId('meeting-confirm').hidden = !active;
  if(!isSale){
    byId('meeting-confirm').disabled=false;
    byId('meeting-confirm').textContent='Satın al · '+money(meeting.price+(forecast?.delivery.fee??0));
  }
}

function renderSaleMetrics(bike,meeting,value) {
  const cost = bike.spent;
  const offer = bike.reservation?.agreedPrice ?? meeting.price;
  const profit = Math.round((offer-cost)*100)/100;
  const rate = cost>0 ? ' · %'+(profit*100/cost).toLocaleString('tr-TR',{maximumFractionDigits:2}) : '';
  byId('estimate-cost').textContent = money(cost);
  byId('estimate-offer').textContent = money(offer);
  const result = byId('estimate-result');
  result.className = profit<0 ? 'negative' : profit>0 ? 'positive' : '';
  result.textContent = (profit<0 ? 'Tahmini net zarar' : 'Tahmini net kâr')+' · '+signed(profit)+rate;
  byId('meeting-metrics').replaceChildren(metric('Toplam maliyet',money(cost)),
    metric(profit < 0 ? 'Net zarar' : 'Net kâr',signed(profit)));
  const change = byId('buyer-price-change');
  change.hidden = !meeting.priceChange;
  if (meeting.priceChange) {
    const {from,to} = meeting.priceChange;
    change.replaceChildren(priceSummaryRow('Önceki teklif',money(from)),
      priceSummaryRow('Güncel teklif',money(to)),
      priceSummaryRow('Teklif farkı',signedRatio(to-from,(to-from)/from)));
  }
  const scale = Math.max(meeting.price,cost,value,1);
  const bars = byId('meeting-bars');
  const markers = [['Maliyet',cost],['Piyasa',value],['Teklif',meeting.price]];
  bars.setAttribute('aria-label',markers.map(([name,amount])=>`${name} ${money(amount)}`).join(' · '));
  const axis = element('div','','price-axis');
  const legend = element('div','','price-legend');
  markers.forEach(([name,amount],index)=>{
    const marker = element('span','','price-marker marker-' + index);
    marker.style.left = `${Math.max(2,Math.min(98,amount / scale * 100))}%`;
    axis.append(marker);
    const key = element('span',name,'legend-' + index);
    legend.append(key);
  });
  bars.replaceChildren(axis,legend);
}

async function meetingAction(action,amount) {
  const view = meetingView;
  if (!view || !await runAction(action,view.bikeId,amount,view.branchId)) return;
  if (action === 'sell' || action === 'buy-negotiated') byId('meeting').close();
  else {
    if (action==='negotiate' && view.kind==='purchase') {
      view.draft = undefined;
      byId('purchase-offer-editor').open = false;
    }
    updateMeeting();
  }
}

byId('meeting-negotiate').addEventListener('click',()=>{
  const view = meetingView;
  if (view) meetingAction('negotiate',view.meetingId);
});
byId('meeting-submit-offer').addEventListener('click',()=>{
  const view = meetingView;
  if (view?.canNegotiate && byId('purchase-offer-editor').open) {
    meetingAction('offer-purchase',{meetingId:view.meetingId,price:view.draft});
  }
});
byId('meeting-reject').addEventListener('click',()=>meetingAction('reject',meetingView.meetingId));
byId('meeting-confirm').addEventListener('click',()=>{
  if (!meetingView || busy || !byId('meeting').open) return;
  if (meetingView.kind !== 'sale') return meetingAction('buy-negotiated', meetingView.meetingId);
  const useTradeIn = Boolean(byId('tradein-use-check')?.checked);
  const useCredit = Boolean(byId('credit-use-check')?.checked);
  const bankId = byId('credit-bank-select')?.value;
  return meetingAction('sell', { meetingId: meetingView.meetingId, useTradeIn, useCredit, bankId });
});

byId('meeting').addEventListener('close',()=>{
  const id = sellerReturn;
  sellerReturn = undefined;
  if (id && ['market','market-analysis'].includes(currentPage)) openListing(id);
});

byId('branch').addEventListener('change', event => {
  branchId = Number(event.target.value);
  render();
});
byId('credit-form').addEventListener('submit', async event => {
  event.preventDefault();
  const amount = byId('credit-amount');
  byId('credit-message').textContent = '';
  if (event.submitter && await runAction(event.submitter.value, undefined, amount.valueAsNumber)) amount.value = '';
});

const brands = [...new Set(catalog.map(model=>model.brand))].sort((a,b)=>a.localeCompare(b,'tr'));
byId('filter-brand').append(...brands.map(brand=>new Option(brand,brand)));
byId('filter-category').append(...Object.entries(categoryLabel).map(([id,label])=>new Option(label,id)));

function updateFilterModels() {
  const brand = byId('filter-brand').value;
  const select = byId('filter-model');
  const selected = select.value;
  const options = catalog.filter(model=>!brand || model.brand === brand)
    .sort((a,b)=>a.name.localeCompare(b.name,'tr'));
  select.replaceChildren(new Option('Tümü',''),...options.map(model=>new Option(model.name,model.id)));
  select.value = options.some(model=>model.id === selected) ? selected : '';
}

function refreshMarketColors() {
  const select = byId('filter-color');
  const current = select.value;
  const colors = [...new Set(state.listings.map(item=>item.colorName).filter(Boolean))]
    .sort((a,b)=>a.localeCompare(b,'tr'));
  if (current && !colors.includes(current)) colors.push(current);
  select.replaceChildren(new Option('Tümü',''),...colors.map(color=>new Option(color,color)));
  select.value = colors.includes(current) ? current : '';
}

function resetMarketPage() {
  marketPage = 0;
  if (state) renderMarket();
}

const provinceSelect = byId('filter-province');
provinceSelect.append(...[...PROVINCES].sort((a,b)=>a.name.localeCompare(b.name,'tr'))
  .map(province=>new Option(province.name,String(province.id))));
provinceSelect.addEventListener('change',resetMarketPage);
updateFilterModels();
byId('filter-toggle').addEventListener('click',()=>{
  const panel = byId('market-filters');
  panel.hidden = !panel.hidden;
  byId('filter-toggle').setAttribute('aria-expanded',String(!panel.hidden));
});
byId('market-search').addEventListener('input',resetMarketPage);
byId('market-filters').addEventListener('input',event=>{
  if (event.target === byId('filter-brand')) updateFilterModels();
  resetMarketPage();
});
byId('market-filters').addEventListener('reset',()=>setTimeout(()=>{
  byId('market-search').value = '';
  provinceSelect.value = '';
  updateFilterModels();
  resetMarketPage();
},0));
byId('market-filters').addEventListener('submit',event=>event.preventDefault());
for (const [id,delta] of [['market-prev',-1],['market-next',1]]) {
  byId(id).addEventListener('click',()=>{
    marketPage += delta;
    renderMarket();
    byId('market-title').scrollIntoView({block:'start'});
  });
}

async function refreshSavedGame() {
  if (!transact || !state || document.hidden) return;
  try {
    const result = await transact('refresh');
    acceptTime(result.state);
    startTicker();
  } catch (error) { stopSaving(error); }
}
window.addEventListener('storage',event=>{
  if (event.key === STORAGE_KEY) refreshSavedGame();
});
saveUpdates?.addEventListener('message',refreshSavedGame);
document.addEventListener('visibilitychange',async ()=>{
  if(document.hidden)resetPace();
  clearInterval(timer);
  if (document.hidden || !state) return;
  await tickClock(true);
  startTicker();
});
window.addEventListener('pageshow',async event=>{
  if (event.persisted && state) {
    await tickClock(true);
    startTicker();
  }
});
const updateNotifications = createNotifications({byId,element,money,signed,dispatch:runAction});
const marketAnalysis = createMarketAnalysis({byId,element,money,signed,
  getState:()=>state,getDestination:()=>branchProvince(activeBranch()),estimate:purchaseForecast,openListing});
const galleryView=createGalleryView({byId,element,getState:()=>state,loadArchive:loadArchiveHistory});
const marketingView=createMarketingView({byId,element,money,getState:()=>state,dispatch:runAction});
const competitionView=createCompetitionView({byId,element,money,signed,assets,getState:()=>state,dispatch:runAction});
const garageGraphics = createGraphicsController({byId,select:openBike,refresh:()=>{
  if (currentPage==='garage') render();
}});
const saleUI = createSaleUI({loadArchive:loadArchiveHistory,byId,element,metric,money,modelOf,issueDetails,renderSprite,roadValue});
// Safari can reopen the bare site without the query, tab state or a reload event.
// Only a mode choice persists. Speed and career storage are independent.
const isServiceDevMode = (() => {
  const explicit=/[?&]dev=([01])(?:&|$)/.exec(location.search)?.[1]
    ??/[?&]test=([01])(?:&|$)/.exec(location.search)?.[1];
  const key='motor_empire_dev',tab='motor_empire_tab_dev';
  let choice=explicit;
  if(explicit!==undefined){
    try{localStorage.setItem(key,explicit);}catch{}
  }else{
    try{choice=localStorage.getItem(key);}catch{}
    if(choice==null)try{choice=sessionStorage.getItem(tab);}catch{}
    if(choice==null&&history.state?.motorDev!=null)choice=history.state.motorDev?'1':'0';
  }
  const enabled=choice==='1'||(choice==null&&window.__MOTOR_EMPIRE_DEV__===true);
  try{sessionStorage.setItem(tab,enabled?'1':'0');}catch{}
  try{history.replaceState({...history.state,motorDev:enabled},'');}catch{}
  return enabled;
})();
byId('dev-pace').hidden=!isServiceDevMode;
startGame();

byId('tradein-appraise-btn')?.addEventListener('click', () => {
  if (meetingView) meetingAction('appraise-trade-in', meetingView.meetingId);
});
byId('tradein-negotiate-btn')?.addEventListener('click', () => {
  const offer = Number(byId('tradein-offer-input')?.value);
  if (meetingView) meetingAction('negotiate-trade-in', { meetingId: meetingView.meetingId, offer });
});
byId('reservation-create-btn')?.addEventListener('click', () => {
  const deposit = Number(byId('reservation-deposit-input')?.value);
  const days = Number(byId('reservation-days-select')?.value) || 3;
  if (meetingView) meetingAction('reserve-bike', { meetingId: meetingView.meetingId, deposit, days });
});
byId('reservation-extend').onclick=()=>meetingAction('extend-reservation',{days:2});
byId('reservation-cancel-actions')?.addEventListener('click', event => {
  const btn = event.target.closest('button[data-cancel-reason]');
  if (!btn || !meetingView) return;
  if (window.confirm(btn.textContent+' işlemini onaylıyor musun?')) meetingAction('cancel-reservation', { reason: btn.dataset.cancelReason });
});
byId('credit-apply-btn')?.addEventListener('click', () => {
  if (!meetingView) return;
  meetingAction('apply-credit', {
    meetingId: meetingView.meetingId,
    useTradeIn: byId('tradein-use-check').checked,
    bankId: byId('credit-bank-select')?.value,
    downPayment: Number(byId('credit-down-input')?.value),
    termMonths: Number(byId('credit-term-select')?.value) || 24,
  });
});


if (isServiceDevMode) {
  document.querySelectorAll('[data-svc-dev-only]').forEach(el => { el.hidden = false; });
}

const serviceDesk=createServiceDesk(byId('service-desk'),{
  element,actionButton,repairControls,timedText,money,activeBranch:()=>workshopView(activeBranch()),inspection:b=>renderGarageInspectionControls(b,activeBranch(),state.cash,{actionButton,money}),elapsed:()=>projectedOffset(state.clock,Date.now())-state.clock.offset
});
const serviceCanvas = document.getElementById('service-workshop-canvas');
const serviceStage = serviceCanvas ? createServiceWorkshopStage({
  canvas: serviceCanvas,
  devMode: isServiceDevMode,
  onSelectBay: (idx, st) => {
    const snap = serviceStage?.getSnapshot();
    const vmLift = snap?.viewModel?.lifts?.[idx];
    if (vmLift?.bikeId) serviceDesk.select(vmLift.bikeId);
    const opLabel = snap?.operations?.[st.operation]?.label ?? st.operation;
    const warn = vmLift?.authWarning ? ` · ${vmLift.authWarning}` : '';
    const staff = vmLift?.leadWorkerName ? ` · Sorumlu: ${vmLift.leadWorkerName}` : '';
    updateServiceStatus(`Lift #${idx + 1} · ${opLabel}${staff}${warn}`);
  },
  onSelectZone: (z) => {
    const label = z.displayLabel || z.id;
    const detail = z.status === 'untested' ? 'KONTROL EDİLMEDİ' : (z.findingText || z.status.toUpperCase());
    updateServiceStatus(`Ekspertiz: ${label} · ${detail}`);
  },
}) : null;
if (serviceStage) window.__motorEmpireServiceStage = serviceStage;

function updateServiceStatus(msg) {
  const el = document.getElementById('service-status-line');
  if (el && msg) el.textContent = msg;
}

let serviceRequest=0;
async function loadWorkshop(branch) {
  const request=++serviceRequest;
  try {
    await serviceStage.init(branch);
  } catch {
    if (request===serviceRequest) updateServiceStatus('Atölye yüklenemedi. Yeniden denemek için Servis sekmesine dokunun.');
    return false;
  }
  return request===serviceRequest && currentPage==='service';
}

async function renderServicePage(branch) {
  if (!serviceStage) return;
  const openedOEM=new Set([...document.querySelectorAll('#oem-service details[open]')].map(el=>el.dataset.key));
  renderOrders(byId('service-orders'),branch,state.day,runAction,state.cash);
  const orders=byId('service-orders');
  const factory=branch.garage.filter(v=>v.factoryId);
  if(factory.length){
    const section=element('section','');
    section.append(element('h3','Teslimat öncesi kontroller'));
    for(const v of factory){
      const row=element('details','');
      row.append(element('summary',v.name+' · '+pdiStatus(v)),pdiPanel(v));
      section.append(row);
    }
    orders.prepend(section);
  }
  renderManufacturer(orders,branch,state.day,runAction,openedOEM);
  branch=workshopView(branch);
  serviceDesk.render(branch);
  if (!await loadWorkshop(branch)) return;
  serviceStage.setBranch(branch);
  const snap = serviceStage.getSnapshot();
  document.querySelectorAll('#service-level-btns button').forEach(b => {
    b.setAttribute('aria-pressed', String(Number(b.dataset.svcLevel) === snap.activeLevel));
  });
  const counts = { 1: '1 Lift, 2 Bekleme', 2: '2 Lift, 3 Bekleme', 3: '3 Lift, 5 Bekleme', 4: '5 Lift, 8 Bekleme', 5: '8 Lift, 12 Bekleme' };
  const alloc = snap.liveAllocation;
  const liveInfo = snap.occupancyMode === 'live' && alloc
    ? ` · Çalışan onarım ${alloc.workingCount} · Usta bekleyen ${alloc.waitingMasterCount} · Lift bekleyen ${alloc.waitingLiftCount} · Ekspertiz ${alloc.inspectionQueueCount} · Onarım ekibi ${alloc.teamCount}`
    : '';
  updateServiceStatus(`Seviye ${snap.activeLevel} · ${counts[snap.activeLevel] || ''}${liveInfo}${snap.missingAssets ? ' · Eksik görseller için Servis sekmesine tekrar dokunun.' : ''}`);
}

document.getElementById('service-page')?.addEventListener('click', async e => {
  if (!serviceStage) return;
  const btn = e.target.closest('button');
  if (!btn || btn.closest("#service-desk")) return;
  if (!await loadWorkshop()) return;
  if (btn.dataset.svcLevel) {
    document.querySelectorAll('#service-level-btns button').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    serviceStage.setLevel(Number(btn.dataset.svcLevel));
    renderServicePage(activeBranch());
  } else if (btn.dataset.svcOcc) {
    document.querySelectorAll('#service-occupancy-btns button').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    serviceStage.setOccupancyMode(btn.dataset.svcOcc);
  } else if (btn.dataset.svcCam) {
    const c = btn.dataset.svcCam;
    if (c === 'reset') serviceStage.resetCamera();
    else if (c === 'zoom_in') serviceStage.zoomBy(0.3);
    else if (c === 'zoom_out') serviceStage.zoomBy(-0.3);
    else serviceStage.focusPreset(c);
  } else if (btn.dataset.svcLift) {
    const snap = serviceStage.getSnapshot();
    serviceStage.setLiftState(snap.selectedLiftIndex, btn.dataset.svcLift);
  } else if (btn.dataset.svcOp) {
    const snap = serviceStage.getSnapshot();
    serviceStage.setLiftOperation(snap.selectedLiftIndex, btn.dataset.svcOp);
  } else if (btn.id === 'service-inspect-toggle') {
    const next = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', String(next));
    serviceStage.setInspectionMode(next);
  }
});

function showPace(){
  for(const button of byId('dev-pace').children)
    button.setAttribute('aria-pressed', String(Number(button.dataset.speed)===pace.speed));
}
function resetPace(){
  pace.set(1,Date.now());
  showPace();
}
if(isServiceDevMode){
  const picker=byId('dev-pace');
  showPace();
  picker.onclick=async event=>{
    const button=event.target.closest('[data-speed]');
    if(!button)return;
    if(!state||document.hidden)return resetPace();
    pace.set(Number(button.dataset.speed),Date.now());
    showPace();
    startTicker();
    await tickClock();
    clockDisplay();
  };
  window.addEventListener('pagehide',resetPace);
}
