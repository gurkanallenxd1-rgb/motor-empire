import assert from 'node:assert/strict';
import { makeEmployee, jobWork, STAFF_ROLES, WORKSHOP_LEVELS } from '../business.mjs?v=0.26-561';
import { HOUR_MS } from '../clock.mjs?v=0.26-561';
import {
  createCustomerService, generateServiceRequests, bookService, checkInService, quoteService,
  decideService, advanceCustomerService, deliverCustomerService, archiveCustomerJobs, customerServiceFinance,
} from '../customer-service.mjs?v=0.26-561';

function simulate(level, limit, enabled, seed) {
  const { lifts, cost, minMasters } = WORKSHOP_LEVELS[level - 1];
  const branch = { id: 1, workshopLevel: level, garage: [], workers: [
    ...Array.from({ length: Math.max(1, minMasters) }, (_, i) => makeEmployee(`w${i}`, 'master')),
    ...(level >= 3 ? [makeEmployee('tech', 'technician')] : []),
  ] };
  const start = 500_000_000;
  const draft = { cashCents: start, ledger: [], service: createCustomerService() };
  let occupiedHours = 0;
  let serviceWages = 0;
  let stockReady = 0;
  let delivered = 0;
  for (let day = 1; day <= limit; day++) {
    if (day % 2 === 1) branch.garage.push({ id: day, stage: 'internalRepair', faults: ['motor'],
      internalJob: { order: day, remaining: jobWork(12), queuedDay: day } });
    generateServiceRequests(draft.service, branch, day, seed, enabled ? 1 : 0.85);
    for (const job of draft.service.jobs) {
      if (!enabled || job.status !== 'requested') continue;
      bookService(job, day, day);
      checkInService(job, day);
      const offer = quoteService(job, day, {}, 1, 1);
      decideService(job, day, offer.version);
    }
    for (let hour = 0; hour < 8; hour++) {
      const assignments = advanceCustomerService(draft, branch, HOUR_MS, day);
      for (const row of assignments.filter(row => row.rate > 0)) {
        if (row.kind === 'internal') {
          const bike = row.bike;
          bike.internalJob.remaining = Math.max(0, bike.internalJob.remaining - row.rate * HOUR_MS);
          Object.assign(bike.internalJob, { liftNo: row.liftNo, leadWorkerId: row.leadWorkerId, helperIds: row.helperIds });
          if (bike.internalJob.remaining === 0) stockReady++;
          continue;
        }
        occupiedHours++;
        const assigned = [row.leadWorkerId, ...row.helperIds];
        serviceWages += branch.workers.filter(worker => assigned.includes(worker.id))
          .reduce((sum, worker) => sum + STAFF_ROLES[worker.role].wage * 100 / 8, 0);
      }
      branch.garage = branch.garage.filter(bike => bike.internalJob.remaining > 0);
      for (const job of draft.service.jobs) delivered += Number(deliverCustomerService(draft, 1, day, job.id));
    }
    archiveCustomerJobs(draft.service, day);
  }
  const finance = customerServiceFinance(draft.ledger, { wages: serviceWages });
  assert.equal(draft.cashCents - start, finance.contribution);
  return { finance, delivered, stockReady, occupancy: occupiedHours / (limit * 8 * lifts),
    payback: finance.net > 0 ? Math.ceil(cost * 100 * limit / finance.net) : null };
}

const seeds = ['İstanbul', 'Ankara', 'İzmir'];
for (const days of [30, 90, 365]) {
  const rows = [];
  for (const level of [1, 2, 3, 4, 5]) {
    const services = seeds.map(seed => simulate(level, days, true, seed));
    const controls = seeds.map(seed => simulate(level, days, false, seed));
    const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
    const tl = field => Math.round(mean(services.map(row => row.finance[field])) / 100);
    const net = tl('net');
    const investment = WORKSHOP_LEVELS[level - 1].cost;
    rows.push({ level, delivered: mean(services.map(row => row.delivered)).toFixed(1),
      income: tl('income'), parts: tl('parts'), warranty: tl('warranty'), net,
      occupancyPct: (100 * mean(services.map(row => row.occupancy))).toFixed(1),
      paybackDays: net > 0 ? Math.ceil(investment * days / net) : null,
      stockReadyDelta: mean(services.map((row, index) => row.stockReady - controls[index].stockReady)).toFixed(1) });
  }
  console.log(JSON.stringify({ days, rows }));
}
