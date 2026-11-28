import { AUTO_STEPS, stepEnabled, workerAssignment } from './automation.mjs?v=0.16.1';
import { availableStaff, firstWorkshopJob, workshopRate, workers } from './business.mjs?v=0.16.1';
import { isRisky } from './characters.mjs?v=0.18.4';

const workshop = [
  ['internalInspection','Ekspertiz','inspector',['inspector']],
  ['internalRepair','Tamir','master',['master','technician','apprentice']],
];

export function personnelSummary(branch, referenceTime) {
  const roster = workers(branch);
  const available = availableStaff(branch);
  const roles = new Set(available.map(worker=>worker.role));
  const queues = workshop.map(([kind,label,required,team])=>{
    const head = firstWorkshopJob(branch,kind);
    const count = branch.garage.filter(bike=>bike.stage===kind).length;
    const rate = workshopRate(branch,kind);
    const due = head && rate ? referenceTime+Math.ceil(head.internalJob.remaining/rate) : null;
    return {label,required,team,head,count,due};
  });
  const missing = new Map();
  function requireRole(role, work) {
    if (!roles.has(role)) {
      if (!missing.has(role)) missing.set(role,[]);
      missing.get(role).push(work);
    }
  }
  const config = branch.automation;
  const enabled = step=>stepEnabled(config,step);
  if (Object.keys(AUTO_STEPS).some(enabled)) requireRole('manager','Otomasyon');
  const stock = branch.garage.filter(bike=>!bike.autoPaused);
  if (enabled('inspect') && stock.some(bike=>bike.stage==='unchecked')) requireRole('inspector','Otomatik ekspertiz');
  if (enabled('repair') && stock.some(bike=>bike.stage==='inspected' && bike.faults.length)) requireRole('master','Otomatik tamir');
  if (enabled('list') && stock.some(bike=>bike.stage==='ready' && !bike.faults.length)) requireRole('sales','İlan açma');
  if ((enabled('negotiate') || enabled('sell')) && stock.some(bike=>bike.stage==='listed' && !bike.faults.length
    && bike.disclosureMode==='disclose' && !isRisky(bike.tradeStrategy))) requireRole('sales','Müşteri görüşmesi ve satış');
  for (const queue of queues) if (queue.count) requireRole(queue.required,queue.label);

  return {
    onDuty: available.length+(branch.staff ?? 0),
    inTraining: roster.filter(worker=>worker.training).length,
    inTransit: roster.filter(worker=>worker.travel).length,
    queues: queues.filter(queue=>queue.count),
    missing,
    assignments: new Map(roster.map(worker=>{
      const queue = queues.find(job=>job.due!==null && job.team.includes(worker.role));
      const due = worker.travel ?? worker.training ?? queue?.due ?? null;
      return [worker.id,{label:workerAssignment(branch,worker),due}];
    })),
  };
}
