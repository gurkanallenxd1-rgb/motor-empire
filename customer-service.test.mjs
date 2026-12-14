import {chooseWarrantyRepair} from './customer-service.mjs?v=0.26-562';
import test from 'node:test';
import assert from 'node:assert/strict';
import { catalog, modelOf } from './bikes.mjs?v=0.26-562';
import { makeEmployee, jobWork } from './business.mjs?v=0.26-562';
import { HOUR_MS } from './clock.mjs?v=0.26-562';
import { atlasFor } from './model-atlas.mjs?v=0.26-562';
import { decodeArchiveChunk, encodeArchiveChunk } from './save-codec.mjs?v=0.26-562';
import {
  createCustomerService, generateServiceRequests, bookService, checkInService, quoteService,
  decideService, planServiceWorkshop, advanceCustomerService, deliverCustomerService,
  refundCustomerService, generateWarrantyClaims, archiveCustomerJobs, customerServiceFinance, customerServicePeriods,
} from './customer-service.mjs?v=0.26-562';

const branch = { id: 1, workshopLevel: 1, garage: [], workers: [makeEmployee('w1', 'master')] };

function setup() {
  const service = createCustomerService();
  for (let day = 1; !service.jobs.length; day++) generateServiceRequests(service, branch, day, 'test');
  const job = service.jobs[0];
  const day = job.requestedDay;
  assert.ok(bookService(job, day, day));
  assert.ok(checkInService(job, day));
  return { job, day, draft: { service, cashCents: 10_000_000, ledger: [] } };
}

test('daily requests survive JSON round trips without reroll and use existing catalog graphics', () => {
  const { draft, job, day } = setup();
  const reload = JSON.parse(JSON.stringify(draft));
  generateServiceRequests(reload.service, branch, day, 'test');
  assert.deepEqual(reload, draft);
  assert.ok(catalog.some(model => model.name === job.bike.name));
  assert.ok(atlasFor(modelOf(job.bike).id));
  assert.equal(branch.garage.length, 0);
  assert.throws(() => generateServiceRequests(reload.service, { ...branch, id: 2 }, day + 1, 'test'));
});

test('obsolete quote and disallowed tier fail, rejection permits only three revisions', () => {
  const { job, day } = setup();
  job.budget = 1;
  assert.throws(() => quoteService(job, day, { [job.codes[0]]: 'invalid' }));
  for (let version = 1; version <= 3; version++) {
    assert.equal(quoteService(job, day).version, version);
    assert.equal(decideService(job, day, version - 1), null);
    assert.equal(decideService(job, day, version), false);
  }
  assert.equal(quoteService(job, day), null);
});

test('mixed queue protects active work and favors warranty or older jobs without mutating stock', () => {
  const { job, draft, day } = setup();
  Object.assign(job, { status: 'warrantyQueued', remaining: jobWork(2), queuedDay: day });
  draft.service.priority = 'internal';
  const bike = { id: 3, faults: ['fren'], stage: 'internalRepair',
    internalJob: { remaining: jobWork(2), order: 1, queuedDay: day - 5, liftNo: 1, leadWorkerId: 'w1' } };
  const garage = [bike];
  const before = structuredClone(garage);
  assert.equal(planServiceWorkshop({ ...branch, garage }, draft.service, day).find(row => row.rate > 0).id, 3);
  assert.deepEqual(garage, before);
  assert.equal(planServiceWorkshop(branch, draft.service, day).find(row => row.rate > 0).kind, 'warranty');
  for (const level of [1, 2, 3, 4, 5]) {
    const workers = Array.from({ length: 10 }, (_, i) => makeEmployee(`w${i}`, i < 8 ? 'master' : 'technician'));
    const many = Array.from({ length: 12 }, (_, id) => ({ ...bike, id }));
    const active = planServiceWorkshop({ ...branch, workshopLevel: level, workers }, draft.service, day, many).filter(row => row.rate > 0);
    assert.equal(active.length, [1, 2, 3, 5, 8][level - 1]);
    const ids = active.flatMap(row => [row.leadWorkerId, ...row.helperIds]);
    assert.equal(new Set(ids).size, ids.length);
  }
});

test('parts, delivery and warranty resolution post once through state reloads', () => {
  const { job, draft, day } = setup();
  Object.assign(job, { threshold: 0, budget: Infinity, preference: 'oem' });
  const offer = quoteService(job, day);
  assert.equal(decideService(job, day, offer.version), true);
  const poor = structuredClone(draft);
  poor.cashCents = 0;
  advanceCustomerService(poor, branch, 72 * HOUR_MS, day);
  assert.equal(poor.service.jobs[0].status, 'queued');
  assert.equal(poor.ledger.length, 0);
  advanceCustomerService(draft, branch, 72 * HOUR_MS, day);
  advanceCustomerService(draft, branch, 72 * HOUR_MS, day);
  assert.equal(draft.ledger.length, 1);
  assert.equal(deliverCustomerService(draft, 2, day, job.id), false);
  assert.equal(deliverCustomerService(draft, 1, day, job.id), true);
  const reload = JSON.parse(JSON.stringify(draft));
  assert.equal(deliverCustomerService(reload, 1, day, job.id), false);
  const restored = reload.service.jobs[0];
  restored.quote.lines[0].risk = 1;
  generateWarrantyClaims(reload.service, day + 180);
  assert.equal(restored.status, 'warrantyDecision');
  assert.deepEqual(archiveCustomerJobs(reload.service, day + 1000), []);
  const refund = structuredClone(reload);
  assert.equal(refundCustomerService(refund, 1, day + 180, job.id), true);
  assert.equal(refundCustomerService(refund, 1, day + 180, job.id), false);
  assert.equal(customerServiceFinance(refund.ledger).refunds, offer.amount);
  assert.ok(chooseWarrantyRepair(restored,day+180));
  advanceCustomerService(reload, branch, 72 * HOUR_MS, day + 180);
  advanceCustomerService(reload, branch, 72 * HOUR_MS, day + 181);
  assert.equal(reload.ledger.length, 3);
  const totals = customerServiceFinance(reload.ledger, { branchId: 1, wages: 5000 });
  assert.equal(totals.income, offer.amount);
  assert.equal(totals.parts, offer.cost);
  assert.equal(totals.net, totals.contribution - 5000);
  assert.equal(reload.cashCents - 10_000_000, totals.contribution);
  const jobs = archiveCustomerJobs(reload.service, day + 181);
  assert.equal(jobs.length, 1);
  const chunk = { id: 'service-test', minDay: day, maxDay: day + 180, jobs };
  assert.deepEqual(decodeArchiveChunk(encodeArchiveChunk(chunk)), chunk);
});

test('finance periods keep service income separate from sales and respect branch scope', () => {
  const rows = [
    { day: 400, branchId: 1, category: 'service_income', cents: 900 },
    { day: 390, branchId: 1, category: 'service_parts', cents: -200 },
    { day: 300, branchId: 1, category: 'service_warranty', cents: -300 },
    { day: 1, branchId: 1, category: 'service_refund', cents: -400 },
    { day: 400, branchId: 1, category: 'sale', cents: 100_000 },
    { day: 400, branchId: 2, category: 'service_income', cents: 1500 },
  ];
  const { daily, monthly, yearly, all } = customerServicePeriods(rows, 400, {
    branchId: 1, wages: { daily: 50 },
  });
  assert.equal(daily.net, 850);
  assert.equal(monthly.contribution, 700);
  assert.equal(yearly.contribution, 400);
  assert.equal(all.contribution, 0);
});
