import { stableNumber } from './characters.mjs?v=0.27-34';
import { DAY_MS,HOUR_MS } from './clock.mjs?v=0.27-34';
import { ISTANBUL, provinceOf } from './provinces.mjs?v=0.27-34';

export const BRANCH_TIERS = Object.freeze([
  {name:'Küçük',capacity:2,cost:250000},{name:'Orta',capacity:5,cost:750000},
  {name:'Büyük',capacity:10,cost:1750000},{name:'Premium',capacity:20,cost:4000000},
  {name:'Satış merkezi',capacity:40,cost:10000000},
]);
export const WORKSHOP_LIFTS = Object.freeze([1,2,3,5,8]);
export const WORKSHOP_LEVELS = Object.freeze([
  Object.freeze({ level: 1, lifts: 1, cost: 0, minTier: 0, minMasters: 0, minSupport: 0, minReputation: 0, label: 'Temel Atölye' }),
  Object.freeze({ level: 2, lifts: 2, cost: 350000, minTier: 1, minMasters: 1, minSupport: 0, minReputation: 0, label: 'Gelişmiş Atölye' }),
  Object.freeze({ level: 3, lifts: 3, cost: 850000, minTier: 2, minMasters: 1, minSupport: 1, minReputation: 0, label: 'Profesyonel Atölye' }),
  Object.freeze({ level: 4, lifts: 5, cost: 1950000, minTier: 3, minMasters: 2, minSupport: 0, minReputation: 45, label: 'Bölge Servis Merkezi' }),
  Object.freeze({ level: 5, lifts: 8, cost: 4200000, minTier: 4, minMasters: 3, minSupport: 0, minReputation: 65, label: 'Ana Servis Üssü' }),
]);
export const STAFF_ROLES = Object.freeze({
  apprentice:{name:'Çırak',wage:350},technician:{name:'Teknisyen',wage:600},master:{name:'Usta',wage:1000},
  sales:{name:'Satış danışmanı',wage:500},inspector:{name:'Ekspertiz uzmanı',wage:800},manager:{name:'Müdür',wage:1250},
});
export const TRAINING_COST = 1500;
export const TRAINING_TIME = DAY_MS;
export const branchProvince = branch=>branch?.province ?? ISTANBUL;
export const workers = branch=>branch.workers ?? [];
export const staffCount = branch=>branch.staff+workers(branch).length;
export const availableStaff = branch=>workers(branch).filter(worker=>!worker.travel && !worker.training);
export const hasManager = branch=>availableStaff(branch).some(worker=>worker.role==='manager');

export function workshopLevel(branch) {
  const lvl = Number(branch?.workshopLevel);
  return Number.isInteger(lvl) && lvl >= 1 && lvl <= 5 ? lvl : 1;
}

export const workshopLiftCount = branch => WORKSHOP_LIFTS[workshopLevel(branch) - 1];

export function makeEmployee(id,role) {
  const seed = stableNumber(id);
  const names = ['Deniz','Selin','Bora','Ece','Mert','Aylin','Emir','İpek'];
  return {id,role,name:`${names[seed%names.length]} · ${id.slice(1)}`,experience:seed%9,skill:45+seed%40,
    motivation:65+(seed>>>8)%30,speed:65+(seed>>>12)%35,quality:55+(seed>>>17)%40};
}

export function upgradeOption(branch,legacyCapacity,legacyInvestment) {
  const tier = branch.tier===undefined
    ? BRANCH_TIERS.findIndex(item=>item.capacity>legacyCapacity) : branch.tier+1;
  const next = BRANCH_TIERS[tier];
  if (!next) return null;
  return {...next,tier,increase:next.cost-(branch.tier===undefined ? legacyInvestment : BRANCH_TIERS[branch.tier].cost)};
}

export function workshopUpgradeOption(branch, reputation = 0) {
  const current = workshopLevel(branch);
  const next = WORKSHOP_LEVELS.find(item => item.level === current + 1);
  if (!next) return null;
  const branchTier = Number.isInteger(branch?.tier) ? branch.tier : 0;
  const staff = availableStaff(branch);
  const masters = staff.filter(w => w.role === 'master').length;
  const support = staff.filter(w => w.role === 'technician' || w.role === 'inspector').length;
  const reasons = [];
  if (branchTier < next.minTier) reasons.push(`En az ${BRANCH_TIERS[next.minTier].name} şube gerekiyor`);
  if (masters < next.minMasters) reasons.push(`En az ${next.minMasters} aktif Usta gerekiyor`);
  if (support < next.minSupport) reasons.push(`En az ${next.minSupport} Teknisyen veya Eksper gerekiyor`);
  if (reputation < next.minReputation) reasons.push(`En az ${next.minReputation} itibar gerekiyor`);
  return { ...next, currentLevel: current, eligible: reasons.length === 0, reasons };
}

export function validAutomation(config) {
  return config && typeof config.buy==='boolean' && typeof config.sell==='boolean'
    && ['inspect','repair','list','negotiate'].every(key=>config[key]===undefined || typeof config[key]==='boolean')
    && (config.partTier===undefined || ['oem','aftermarket','used','balanced'].includes(config.partTier))
    && (config.reserve===undefined || Number.isSafeInteger(config.reserve) && config.reserve>=0 && config.reserve<=100000000)
    && ['maxPrice','minProfit','budget'].every(key=>Number.isSafeInteger(config[key]) && config[key]>=0 && config[key]<=100000000)
    && typeof config.brand==='string' && config.brand.length<=35
    && Number.isInteger(config.minCc) && Number.isInteger(config.maxCc) && config.minCc>=0
    && config.maxCc>=config.minCc && config.maxCc<=3000;
}

export function validWorkerStats(worker) {
  return Number.isSafeInteger(worker.experience) && worker.experience >= 0
    && worker.experience < Number.MAX_SAFE_INTEGER
    && ['skill','motivation','speed','quality'].every(key =>
      Number.isInteger(worker[key]) && worker[key] >= 0 && worker[key] <= 100);
}

export function repairOperation(codes) {
  if (codes.some(c=>['saseIslem','saseDegisim','agir','pert','masa'].includes(c))) return 'chassis';
  if (codes.some(c=>['motor','radyator','sanziman'].includes(c))) return 'engine';
  return 'general';
}

export function isWorkerAuthorizedForOp(worker, op) {
  return worker?.role==='master' || (op!=='chassis' &&
    (worker?.role==='technician' || (op!=='engine' && worker?.role==='apprentice')));
}

const canAssist = (bike,w) => w.role!=='master' && isWorkerAuthorizedForOp(w,repairOperation(bike.faults ?? []));

export function workerRate(worker) {
  if (!worker) return 0;
  if (!validWorkerStats(worker.quality===undefined ? {...worker,quality:0} : worker)) throw new Error('Geçersiz personel verisi.');
  return Math.round((worker.speed+worker.skill+worker.motivation+Math.min(100,65+worker.experience*3))/4*(worker.role==='apprentice' ? .45 : 1));
}

export function workshopRate(branch,kind) {
  const staff = availableStaff(branch);
  const roles = kind==='internalInspection' ? ['inspector'] : ['master','technician','apprentice'];
  if (kind==='internalRepair' && !staff.some(worker=>worker.role==='master')) return 0;
  return staff.filter(worker=>roles.includes(worker.role)).reduce((sum,worker)=>sum+workerRate(worker),0);
}

export function repairTeamRate(branch, bike) {
  if (!bike || bike.stage !== 'internalRepair' || !bike.internalJob?.liftNo || !bike.internalJob?.leadWorkerId) return 0;
  const staffById = new Map(availableStaff(branch).map(w => [w.id, w]));
  const lead = staffById.get(bike.internalJob.leadWorkerId);
  if (!lead || lead.role !== 'master') return 0;
  let rate = workerRate(lead);
  for (const hid of bike.internalJob.helperIds ?? []) {
    const helper = staffById.get(hid);
    if (helper && canAssist(bike,helper)) {
      rate += workerRate(helper);
    }
  }
  return rate;
}

export function reconcileWorkshopAssignments(branch,reserved=new Set()) {
  if (!branch || !Array.isArray(branch.garage)) return;
  const repairs = branch.garage
    .filter(item => item?.stage === 'internalRepair' && item.internalJob && item.internalJob.remaining > 0);
  if (!repairs.length) return;
  repairs.sort((a, b) => (a.internalJob.order ?? 0) - (b.internalJob.order ?? 0));
  const liftCount = workshopLiftCount(branch);
  const staff = availableStaff(branch);
  const staffById = new Map(staff.map(w => [w.id, w]));

  const occupiedLifts = new Map();
  const needsLift = [];

  for (const bike of repairs) {
    const ln = bike.internalJob.liftNo;
    if (Number.isInteger(ln) && ln >= 1 && ln <= liftCount && !reserved.has(ln) && !occupiedLifts.has(ln)) {
      occupiedLifts.set(ln, bike);
    } else {
      delete bike.internalJob.liftNo;
      needsLift.push(bike);
    }
  }

  for (const bike of needsLift) {
    let assigned = 0;
    for (let ln = 1; ln <= liftCount; ln++) {
      if (!reserved.has(ln) && !occupiedLifts.has(ln)) {
        assigned = ln;
        break;
      }
    }
    if (assigned > 0) {
      bike.internalJob.liftNo = assigned;
      occupiedLifts.set(assigned, bike);
    } else {
      delete bike.internalJob.liftNo;
      delete bike.internalJob.leadWorkerId;
      delete bike.internalJob.helperIds;
    }
  }

  const liftBikes = [...occupiedLifts.values()].sort((a, b) => a.internalJob.order - b.internalJob.order);
  const usedWorkers = new Set();

  for (const bike of liftBikes) {
    const lid = bike.internalJob.leadWorkerId;
    const lead = lid ? staffById.get(lid) : null;
    if (lead && lead.role === 'master' && !usedWorkers.has(lead.id)) {
      usedWorkers.add(lead.id);
    } else {
      delete bike.internalJob.leadWorkerId;
      delete bike.internalJob.helperIds;
    }
  }

  for (const bike of liftBikes) {
    if (bike.internalJob.leadWorkerId) continue;
    const master = staff.find(w => w.role === 'master' && !usedWorkers.has(w.id));
    if (master) {
      bike.internalJob.leadWorkerId = master.id;
      usedWorkers.add(master.id);
    } else {
      delete bike.internalJob.helperIds;
    }
  }

  const activeLeadBikes = liftBikes.filter(b => Boolean(b.internalJob.leadWorkerId));
  for (const bike of activeLeadBikes) {
    const kept = [];
    for (const hid of bike.internalJob.helperIds ?? []) {
      const helper = staffById.get(hid);
      if (helper && canAssist(bike,helper) && !usedWorkers.has(helper.id)) {
        kept.push(helper.id);
        usedWorkers.add(helper.id);
      }
    }
    bike.internalJob.helperIds = kept;
  }

  if (activeLeadBikes.length > 0) {
    const freeHelpers = staff.filter(w => (w.role === 'technician' || w.role === 'apprentice') && !usedWorkers.has(w.id));
    freeHelpers.sort((a, b) => (a.role === 'technician' ? 0 : 1) - (b.role === 'technician' ? 0 : 1));
    for (const helper of freeHelpers) {
      if (usedWorkers.has(helper.id)) continue;
      const eligible = activeLeadBikes.filter(bike=>canAssist(bike,helper));
      if (!eligible.length) continue;
      eligible.sort((a, b) =>
        (a.internalJob.helperIds.length - b.internalJob.helperIds.length) || (a.internalJob.order - b.internalJob.order)
      );
      const target = eligible[0];
      target.internalJob.helperIds.push(helper.id);
      usedWorkers.add(helper.id);
    }
  }
}

export function createOffice(id,province,tier) {
  return {id,name:`${provinceOf(province).name} Şubesi ${id}`,province,tier,level:1,workshopLevel:1,staff:0,workers:[],garage:[]};
}

export function firstWorkshopJob(branch,kind) {
  return branch.garage.filter(item=>item.stage===kind).sort((a,b)=>a.internalJob.order-b.internalJob.order)[0];
}

export const jobWork = hours=>hours*HOUR_MS*100;


// Project only existing orders, without changing saved jobs or assuming future hires.
export function repairSchedule(branch) {
  const garage=branch.garage.filter(b=>b.stage==='internalRepair').map(b=>({
    ...b,internalJob:{...b.internalJob}
  }));
  const result=new Map();
  const projected={...branch,garage};
  let time=0;
  while (garage.length) {
    reconcileWorkshopAssignments(projected);
    const speeds=garage.map(b=>repairTeamRate(projected,b));
    const step=Math.min(...garage.map((b,i)=>speeds[i] ? Math.ceil(b.internalJob.remaining/speeds[i]) : Infinity));
    if (!Number.isFinite(step)) break;
    time+=step;
    for (let i=garage.length-1;i>=0;i--) {
      const job=garage[i].internalJob;
      job.remaining-=step*speeds[i];
      if (job.remaining>0) continue;
      result.set(garage[i].id,{time,team:[job.leadWorkerId,...job.helperIds]});
      garage.splice(i,1);
    }
  }
  return result;
}

export function availableInspectors(branch) {
  return availableStaff(branch).filter(w => w.role === 'inspector');
}

export function reconcileInspectionAssignments(branch) {
  if (!branch || !Array.isArray(branch.garage)) return;
  const jobs = branch.garage
    .filter(item => item?.stage === 'internalInspection' && item.internalJob && item.internalJob.remaining > 0);
  if (!jobs.length) return;
  jobs.sort((a, b) => (a.internalJob.order ?? 0) - (b.internalJob.order ?? 0));

  const inUse=new Set();
  for(const bike of branch.garage)if(bike.stage==='internalRepair'&&bike.internalJob?.leadWorkerId)inUse.add(bike.internalJob.liftNo);
  for(const j of [...(branch.service?.jobs??[]),...(branch.oemJobs??[])])if(j.assignment?.leadWorkerId)inUse.add(j.assignment.liftNo);
  const free=Array.from({length:workshopLiftCount(branch)},(_,i)=>i+1).filter(n=>!inUse.has(n));
  const inspectors = availableInspectors(branch).slice(0,free.length);
  const byId = new Map(inspectors.map(w => [w.id, w]));
  const used = new Set();

  for (const bike of jobs) {
    const iid = bike.internalJob.inspectorId;
    if (iid && byId.has(iid) && !used.has(iid)) {
      used.add(iid);
    } else {
      delete bike.internalJob.inspectorId;
    }
  }

  for (const bike of jobs) {
    if (bike.internalJob.inspectorId) continue;
    const free = inspectors.find(w => !used.has(w.id));
    if (free) {
      bike.internalJob.inspectorId = free.id;
      used.add(free.id);
    }
  }
  for(const {internalJob:j} of jobs){
    if(j.inspectorId)j.liftNo=free.shift();
    else delete j.liftNo;
  }
}

export function inspectionSchedule(branch) {
  const garage = (branch?.garage ?? [])
    .filter(b => b.stage === 'internalInspection' && b.internalJob && b.internalJob.remaining > 0)
    .map(b => ({ ...b, internalJob: { ...b.internalJob } }));
  const result = new Map();
  if (!garage.length) return result;
  const projected = { ...branch, garage };
  const inspectorsById = new Map(availableInspectors(branch).map(w => [w.id, w]));
  let time = 0;
  while (garage.length) {
    reconcileInspectionAssignments(projected);
    const speeds = garage.map(b => {
      const w = b.internalJob.inspectorId ? inspectorsById.get(b.internalJob.inspectorId) : null;
      return w ? workerRate(w) : 0;
    });
    const step = Math.min(...garage.map((b, i) => speeds[i] ? Math.ceil(b.internalJob.remaining / speeds[i]) : Infinity));
    if (!Number.isFinite(step)) break;
    time += step;
    for (let i = garage.length - 1; i >= 0; i--) {
      const job = garage[i].internalJob;
      job.remaining -= step * speeds[i];
      if (job.remaining > 0) continue;
      result.set(garage[i].id, { time, inspectorId: job.inspectorId ?? null });
      garage.splice(i, 1);
    }
  }
  return result;
}
