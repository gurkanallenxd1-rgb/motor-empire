import { AUTO_STEPS, stepEnabled, workerAssignment } from './automation.mjs?v=0.26-561';
import { availableStaff, inspectionSchedule, repairSchedule, firstWorkshopJob, workshopRate, workers } from './business.mjs?v=0.26-561';
import { isRisky } from './characters.mjs?v=0.26-561';

const workshop = [
  ['internalInspection','Ekspertiz','inspector',['inspector']],
  ['internalRepair','Tamir','master',['master','technician','apprentice']],
];

export function personnelSummary(branch, referenceTime) {
  const roster = workers(branch);
  const available = availableStaff(branch);
  const roles = new Set(available.map(worker=>worker.role));
  const repairs=repairSchedule({...branch,garage:branch.garage.filter(x=>!x.blocked)});
  const inspections=inspectionSchedule(branch);
  const queues = workshop.map(([kind,label,required,team])=>{
    if (kind==='internalRepair') {
      const jobs=branch.garage.filter(b=>b.stage===kind);
      const first=repairs.keys().next().value;
      const head=jobs.find(b=>b.id===first) ?? firstWorkshopJob(branch,kind);
      const due=repairs.size ? referenceTime+repairs.get(first).time : null;
      return {label,required,team,head,count:jobs.length,due};
    }
    const head = firstWorkshopJob(branch,kind);
    const count = branch.garage.filter(bike=>bike.stage===kind).length;
    const first=inspections.values().next().value;
    const due=first ? referenceTime+first.time : null;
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
      const inspection=Array.from(inspections.values()).find(x=>x.inspectorId===worker.id);
      const job=Array.from(repairs.values()).find(item=>item.team.includes(worker.id));
      const due = worker.travel ?? worker.training ??
        (inspection ? referenceTime+inspection.time : job ? referenceTime+job.time : null);
      return [worker.id,{label:workerAssignment(branch,worker),due}];
    })),
  };
}
