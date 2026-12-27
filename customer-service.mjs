import {receipt} from './service-proof.mjs?v=0.27-34';
import { catalog, normalizePaint } from './bikes.mjs?v=0.27-34';
import { PARTS, PART_TIERS, allowedPartTiers, repairPartCost, INTERNAL_LABOR_HOURLY_RATE } from './damage.mjs?v=0.27-34';
import { jobWork, reconcileWorkshopAssignments, workshopLiftCount, repairTeamRate } from './business.mjs?v=0.27-441';

import { ACTIVE_WINDOW_DAYS } from './save-archive.mjs?v=0.27-34';

const maintenance = [['yag', 'fren'], ['yag'], ['lastik'], ['zincir'], ['fren']];
const repairs = [['akü'], ['sinyal'], ['masa'], ['motor'], ['sanziman']];
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const pick = (items, draw) => items[Math.floor(draw * items.length)];
const qualities = ['used', 'aftermarket', 'oem'];

function draw(key) {
  let hash = 2166136261;
  for (const char of key) hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  return ((hash ^ (hash >>> 13)) >>> 0) / 4294967296;
}

export function createCustomerService() {
  return { generatedDay: -1, jobs: [], customers: [], reputation: 70, priority: 'balanced' };
}

export function generateServiceRequests(service, branch, day, seed, provinceFactor = 1) {
  if (service.branchId !== undefined && service.branchId !== branch.id) throw new Error('Servis şubesi uyuşmuyor.');
  if (day <= service.generatedDay) return;
  service.branchId = branch.id;
  service.generatedDay = day;
  const lifts = workshopLiftCount(branch);
  const open = service.jobs.filter(job => !['closed', 'delivered'].includes(job.status));
  const space = Math.max(0, 2 + 2 * lifts - open.length);
  const demand = 0.6 * lifts ** 0.65 * clamp(0.75 + service.reputation / 200, 0.75, 1.25)
    * clamp(provinceFactor, 0.85, 1.15) * clamp(1 - open.length / (2 + 2 * lifts), 0.25, 1);
  const dailyKey = `${seed}:${branch.id}:${day}`;
  const count = Math.min(space, 6, lifts + 1, Math.floor(demand) + Number(draw(dailyKey) < demand % 1));
  for (let index = 0; index < count; index++) {
    const id = `service:${branch.id}:${day}:${index}`;
    const random = field => draw(`${dailyKey}:${index}:${field}`);
    const repeat = service.customers.filter(customer => day - customer.day >= 30 &&
      !service.jobs.some(job => job.customerId === customer.id && job.status !== 'closed' && job.status !== 'delivered'));
    const previous = random('repeat') < 0.3 ? pick(repeat, random('customer')) : undefined;
    const model = pick(catalog, random('model'));
    const year = model.firstYear + Math.floor(random('year') * (model.lastYear - model.firstYear + 1));
    const bike = previous?.bike ?? normalizePaint({ name: model.name, year });
    const type = random('type') < 0.6 ? 'maintenance' : 'fault';
    const codes = pick(type === 'maintenance' ? maintenance : repairs, random('codes'));
    const reference = Math.round(codes.reduce((total, code) => total + PARTS[code].cost * 1.15 +
      PARTS[code].hours * INTERNAL_LABOR_HOURLY_RATE * 1.45, 0) * 100);
    service.jobs.push({
      id, customerId: previous?.id ?? id, bike, type, codes, status: 'requested', requestedDay: day,
      reference, budget: Math.round(reference * (0.78 + random('budget') * 0.55)),
      preference: pick(qualities, random('quality')), tolerance: 1 + Math.floor(random('wait') * 5),
      threshold: random('accept'), loyalty: (previous?.score ?? 0) / 100, revisions: 0,
      warrantySeed: `${dailyKey}:${index}`,
    });
  }
}

export function bookService(job, day, appointment) {
  if (job.status !== 'requested' || !Number.isSafeInteger(appointment) || appointment < day ||
      appointment > Math.min(job.requestedDay + 5, day + 3)) return false;
  Object.assign(job, { status: 'booked', appointment });
  return true;
}

export function checkInService(job, day) {
  if (job.status !== 'booked' || day !== job.appointment) return false;
  job.status = 'checkedIn';
  return true;
}

export function cancelService(job, day) {
  if (!['requested', 'booked', 'checkedIn', 'quoted', 'queued'].includes(job.status)) return false;
  Object.assign(job, { status: 'closed', closedDay: day });
  return true;
}

export function quoteService(job, day, selections = {}, markup = 1, waiting = 0) {
  if (!['checkedIn', 'quoted'].includes(job.status) || job.revisions >= 3 ||
      day > job.appointment + 2 || !Number.isFinite(markup) || !Number.isFinite(waiting) || waiting < 0) return null;
  const lines = job.codes.map(code => {
    const tier = selections[code] ?? 'oem';
    if (!allowedPartTiers(code).includes(tier)) throw new Error('Bu parça kalitesi seçilemiyor.');
    const config = PART_TIERS[tier];
    return { code, tier, cost: repairPartCost(job.bike, code, tier) * 100,
      hours: PARTS[code].hours * config.hoursMult, warranty: config.warrantyDays, risk: config.failureRisk };
  });
  const hours = lines.reduce((total, line) => total + line.hours, 0);
  const cost = lines.reduce((total, line) => total + line.cost, 0);
  const amount = Math.max(cost, Math.round((cost * 1.15 + hours * INTERNAL_LABOR_HOURLY_RATE * 145)
    * clamp(markup, 0.9, 1.2)));
  job.status = 'quoted';
  job.revisions++;
  job.quote = { tariff:1, version: job.revisions, lines, hours, cost, amount, waiting, expires: job.appointment + 2 };
  return job.quote;
}

export function decideService(job, day, version) {
  if (job.status !== 'quoted' || version !== job.quote.version || day > job.quote.expires) return null;
  const { lines, amount, waiting, hours } = job.quote;
  const preference = qualities.indexOf(job.preference);
  const minimum = Math.max(0, preference - 1);
  const fit = 1 - lines.reduce((sum, line) => sum + Math.abs(qualities.indexOf(line.tier) - preference), 0) / lines.length;
  const probability = clamp(0.72 - 0.9 * (amount / job.reference - 1) -
    0.07 * Math.max(0, waiting - job.tolerance) + 0.10 * job.loyalty + 0.08 * fit, 0.05, 0.95);
  const accepted = amount <= job.budget && lines.every(line => qualities.indexOf(line.tier) >= minimum) &&
    job.threshold < probability;
  if (accepted) Object.assign(job, { status: 'queued', queuedDay: day, remaining: jobWork(hours) });
  else if (job.revisions === 3) Object.assign(job, { status: 'closed', closedDay: day });
  else job.status = 'checkedIn';
  return accepted;
}

// Temporary scheduling records never enter the branch stock or the save.
export function planServiceWorkshop(branch, service, day, internalJobs = branch.garage,reserved) {
  const internal = internalJobs.filter(bike => bike.stage === 'internalRepair' && bike.internalJob?.remaining > 0);
  const external = service.jobs.filter(job => ['queued', 'working', 'warrantyQueued', 'warrantyWorking'].includes(job.status));
  const records = [
    ...internal.map(bike => ({ item: bike, kind: 'internal', faults: bike.faults, work: bike.internalJob,
      day: bike.internalJob.queuedDay ?? day, order: bike.internalJob.order, active: Boolean(bike.internalJob.leadWorkerId) })),
    ...external.map(job => ({ item: job, kind: job.status.startsWith('warranty') ? 'warranty' : 'customer',
      faults: job.claim?.codes ?? job.codes, day: job.queuedDay, order: 0, active: job.status.endsWith('Working') || job.status === 'working',
      work: { ...job.assignment, remaining: job.remaining } })),
  ];
  const weight = record => day - record.day + (record.kind === 'warranty' ? 2 : Number(record.kind === service.priority));
  records.sort((a, b) => Number(b.active) - Number(a.active) || weight(b) - weight(a) ||
    a.day - b.day || a.order - b.order || String(a.item.id).localeCompare(String(b.item.id)));
  const garage = records.map((record, order) => ({
    stage: 'internalRepair', faults: record.faults,
    internalJob: { ...(record.active ? record.work : { remaining: record.work.remaining }),
      helperIds: record.active ? [...(record.work.helperIds ?? [])] : [], order },
  }));
  reconcileWorkshopAssignments({ ...branch, garage },reserved);
  return records.map((record, index) => ({
    id: record.item.id, kind: record.kind, bike: record.kind === 'internal' ? record.item : record.item.bike,
    liftNo: garage[index].internalJob.liftNo, leadWorkerId: garage[index].internalJob.leadWorkerId,
    helperIds: garage[index].internalJob.helperIds ?? [], rate: repairTeamRate(branch, garage[index]),
  }));
}

function post(draft, branchId, day, job, category, cents) {
  const id = `${job.id}:${category}`;
  if (job.posted?.includes(id) || draft.ledger.some(row => row.id === id)) return false;
  if (draft.cashCents + cents < 0) return false;
  (job.posted ??= []).push(id);
  draft.cashCents += cents;
  draft.ledger.unshift({ id, jobId: job.id, branchId, day, category, cents });
  return true;
}

// The caller supplies a detached draft and persists it under the career lock.
// Slice elapsed time at work and staffing events and advance internal rows using the returned assignments.
export function advanceCustomerService(draft, branch, elapsed, day, internalJobs = branch.garage, plan) {
  const { service } = draft;
  if (service.branchId !== branch.id) throw new Error('Servis şubesi uyuşmuyor.');
  if (!plan) generateWarrantyClaims(service, day);
  const result = plan ?? planServiceWorkshop(branch, service, day, internalJobs);
  for (const assignment of result) {
    if (assignment.kind === 'internal' || assignment.rate === 0 || elapsed <= 0) continue;
    const job = service.jobs.find(item => item.id === assignment.id);
    const warranty = assignment.kind === 'warranty';
    if (job.status.endsWith('Queued') || job.status === 'queued') {
      if (!post(draft, branch.id, day, job, warranty ? 'service_warranty' : 'service_parts',
        -(warranty ? job.claim.cost : job.quote.cost))) continue;
      if(warranty)job.claim.startedDay=day;
      else job.startedDay=day;
      job.status = warranty ? 'warrantyWorking' : 'working';
    }
    job.assignment = { liftNo: assignment.liftNo, leadWorkerId: assignment.leadWorkerId, helperIds: assignment.helperIds };
    job.remaining = Math.max(0, job.remaining - assignment.rate * elapsed);
    if (job.remaining > 0) continue;
    delete job.assignment;
    job.status = warranty ? 'delivered' : 'ready';
    if (warranty) job.claim.resolvedDay = day;
    else job.readyDay=day;
  }
  return result;
}

export function deliverCustomerService(draft, branchId, day, id) {
  const job = draft.service.jobs.find(item => item.id === id);
  if (draft.service.branchId !== branchId || !job || job.status !== 'ready' || !id.startsWith(`service:${branchId}:`) ||
      job.deliveredDay!==undefined||job.warrantyEnd!==undefined||job.claim||job.closedDay!==undefined||
      draft.service.settled?.[id]!==undefined||job.remaining!==0||!job.posted?.includes(id+':service_parts')||
      (job.quote?.tariff===1&&!(job.startedDay>=job.queuedDay&&job.readyDay>=job.startedDay))||
      (job.readyDay??job.startedDay??job.queuedDay)>day||
      draft.service.customers.some(c=>c.id===job.customerId&&c.day>=job.requestedDay)||
      !post(draft, branchId, day, job, 'service_income', job.quote.amount)) return false;
  const { service } = draft;
  job.status = 'delivered';
  job.deliveredDay = day;
  service.settled={...service.settled,[id]:receipt(job)};
  job.warrantyEnd = day + Math.max(...job.quote.lines.map(line => line.warranty));
  const late = Math.max(0, day - job.appointment - job.quote.waiting);
  const quality = job.quote.lines.reduce((sum, line) => sum + PART_TIERS[line.tier].gainMult, 0) / job.quote.lines.length;
  const score = Math.round(40 * quality + Math.max(0, 30 - 6 * late) + 30);
  service.reputation = 0.9 * service.reputation + 0.1 * score;
  service.customers = [{ id: job.customerId, bike: job.bike, score, day },
    ...service.customers.filter(customer => customer.id !== job.customerId)].slice(0, 250);
  return true;
}

export function chooseWarrantyRepair(job,day){
  if(job?.status!=='warrantyDecision'||!job.claim||job.claim.resolvedDay||day<job.claim.due)return false;
  job.status='warrantyQueued';
  job.repairDecisionDay=day;
  job.queuedDay=day;
  return true;
}

export function refundCustomerService(draft, branchId, day, id) {
  const job = draft.service.jobs.find(item => item.id === id);
  if (draft.service.branchId !== branchId || job?.status !== 'warrantyDecision' || !job.claim) return false;
  if (!post(draft, branchId, day, job, 'service_refund', -job.quote.amount)) return false;
  job.claim.resolvedDay = day;
  job.status = 'delivered';
  return true;
}

export function generateWarrantyClaims(service, day) {
  for (const job of service.jobs) {
    if (job.status === 'delivered' && !job.claim) {
      const failed = job.quote.lines.filter(line => draw(`${job.warrantySeed}:${line.code}:failure`) < line.risk)
        .map(line => ({ ...line, due: job.deliveredDay + 1 +
          Math.floor(draw(`${job.warrantySeed}:${line.code}:due`) * line.warranty) }));
      const due = Math.min(...failed.map(line => line.due));
      if (due <= day) {
        const lines = failed.filter(line => line.due === due);
        job.claim = { due, codes: lines.map(line => line.code), cost: lines.reduce((sum, line) => sum + line.cost, 0) };
        job.status = 'warrantyDecision';
        job.queuedDay = due;
        job.remaining = jobWork(lines.reduce((sum, line) => sum + line.hours, 0));
        service.reputation = 0.9 * service.reputation + 5;
      }
    }
    if ((job.status === 'requested' && day > job.requestedDay + 5) ||
        (job.status === 'booked' && day > job.appointment) ||
        (['checkedIn', 'quoted'].includes(job.status) && day > job.appointment + 2)) {
      Object.assign(job, { status: 'closed', closedDay: day });
    }
  }
}

export function archiveCustomerJobs(service, day) {
  const archived = service.jobs.filter(job =>
    (job.status === 'closed' && job.closedDay < day - ACTIVE_WINDOW_DAYS) ||
    (job.status === 'delivered' && Math.max(job.deliveredDay + ACTIVE_WINDOW_DAYS, job.warrantyEnd, job.claim?.resolvedDay ?? 0) < day));
  const ids = new Set(archived.map(job => job.id));
  if(service.settled&&ids.size){
    service.settled={...service.settled};
    for(const job of archived){
      if(job.deliveredDay&&service.settled[job.id]!==receipt(job))throw Error('Servis kapanışı eksik.');
      delete service.settled[job.id];
    }
  }
  service.jobs = service.jobs.filter(job => !ids.has(job.id));
  return archived;
}

export function customerServiceFinance(rows, { from = 0, to = Infinity, branchId, wages = 0 } = {}) {
  const totals = { income: 0, parts: 0, warranty: 0, refunds: 0, contribution: 0, net: 0 };
  const fields = { service_income: 'income', service_parts: 'parts', service_warranty: 'warranty', service_refund: 'refunds' };
  for (const row of rows) {
    if (row.day < from || row.day > to || (branchId !== undefined && branchId !== row.branchId)) continue;
    const key = fields[row.category];
    if (key) totals[key] += key === 'income' ? row.cents : -row.cents;
  }
  totals.contribution = totals.income - totals.parts - totals.warranty - totals.refunds;
  totals.net = totals.contribution - wages;
  return totals;
}

export function customerServicePeriods(rows, day, { branchId, wages = {} } = {}) {
  const periods = { daily: day, monthly: Math.max(1, day - 29), yearly: Math.max(1, day - 364), all: 1 };
  return Object.fromEntries(Object.entries(periods).map(([period, from]) => [
    period, customerServiceFinance(rows, { from, to: day, branchId, wages: wages[period] ?? 0 }),
  ]));
}
