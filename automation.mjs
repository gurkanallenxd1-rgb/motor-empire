import { modelOf } from './bikes.mjs?v=0.26-561';
import { availableInspectors, workerRate, availableStaff, repairTeamRate, firstWorkshopJob, hasManager, workshopRate } from './business.mjs?v=0.26-561';
import { DAY_MS, gameTime } from './clock.mjs?v=0.26-561';
import { normalizePartSelections, repairQuote, roadValue } from './damage.mjs?v=0.26-561';
import { isYusufListing } from './easter-eggs.mjs?v=0.26-561';
import { visibleListing } from './risk.mjs?v=0.26-561';

export const AUTO_STEPS = {
  buy:'Alım',inspect:'Ekspertiz',repair:'Tamir',list:'İlan açma',negotiate:'Müşteri görüşmesi',sell:'Satış',
};

export const stepEnabled = (config,step)=>Boolean(step==='list' ? (config?.list ?? config?.sell) : config?.[step]);
export const staffQuality = worker => (worker.skill+worker.quality+Math.min(100,worker.experience*10))/300;

export function bestStaff(branch,role) {
  return availableStaff(branch).filter(person=>person.role===role).sort((a,b)=>staffQuality(b)-staffQuality(a))[0];
}

export function rankMarket(listings,config,forecast,inspector,manager,preference=()=>0) {
  const candidates = [];
  const rejected = [];
  for (const item of listings) {
    const model = modelOf(item);
    const reject = reason=>rejected.push({id:item.id,name:item.name,reason});
    if (isYusufListing(item)) reject('Özel ilan');
    else if (item.seller || item.inspections?.length) reject('Oyuncunun açık işlemi var');
    else if (!model || config.brand && model.brand!==config.brand || model.cc<config.minCc || model.cc>config.maxCc) reject('Marka veya motor hacmi tercihi');
    else if (item.price>config.maxPrice) reject('Alış fiyatı sınırı');
    else {
      const known = visibleListing(item);
      if ((known.faults.length || known.damageHistory?.length) && !config.repair) {
        reject('Hasarlı stok için otomatik tamir kapalı');
        continue;
      }
      const estimate = forecast(item);
      if (estimate.lowAsk) {
        reject('Beyan edilen kondisyona göre sıra dışı düşük fiyat');
        continue;
      }
      const total = estimate.total-(inspector ? estimate.intakeFee : 0);
      const profit = estimate.profit+(inspector ? estimate.intakeFee : 0);
      if (profit<config.minProfit) {
        reject('Tahmini kâr alt sınırı');
        continue;
      }
      const roi = profit/Math.max(1,total);
      const demand = (model.demand ?? .08)*100+(estimate.demand===undefined ? 0 : (estimate.demand-1)*35);
      const costs = estimate.cost+estimate.delivery.fee;
      const experience = manager ? staffQuality(manager) : .5;
      const exposure = (estimate.risk ?? 0)*total/10000+(estimate.saleDays ?? 0)*.45;
      const score = profit/1000 + roi*(60+40*experience) + demand + known.condition*.15 - costs/2000 - exposure + preference(model,estimate);
      candidates.push({item,total,profit,roi,score});
    }
  }
  candidates.sort((a,b)=>b.score-a.score || b.profit-a.profit || a.item.id.localeCompare(b.item.id));
  return {candidates,rejected};
}

export function shopStatus(branch,state) {
  if (!Object.keys(AUTO_STEPS).some(step=>stepEnabled(branch.automation,step))) return 'Otomasyon kapalı';
  if (!hasManager(branch)) return 'Görevde müdür yok';
  if (state.clock?.paused) return 'Oyun duraklatıldı';
  return branch.autoReport?.status ?? 'İlk otomatik işlem bekleniyor';
}

export function nextOfficeAction(branch,state) {
  if (!hasManager(branch) || state.clock?.paused || !Object.keys(AUTO_STEPS).some(step=>stepEnabled(branch.automation,step))) return null;
  const now = gameTime(state.day,state.clock?.offset);
  const deadlines = [gameTime(state.day+1)];
  for (const bike of branch.garage) if (bike.stage==='shipping' && !bike.autoPaused) deadlines.push(bike.shipping.arrivalMs ?? gameTime(bike.shipping.arrivalDay));
  const inspectorsById = new Map(availableInspectors(branch).map(w => [w.id, w]));
  for (const bike of branch.garage) {
    if (bike.stage !== 'internalInspection' || !bike.internalJob?.remaining) continue;
    const insp = bike.internalJob.inspectorId ? inspectorsById.get(bike.internalJob.inspectorId) : null;
    const speed = insp ? workerRate(insp) : 0;
    if (speed) deadlines.push(now + Math.ceil(bike.internalJob.remaining / speed));
  }
  for (const bike of branch.garage) {
    const speed=repairTeamRate(branch,visibleListing(bike));
    if (speed) deadlines.push(now+Math.ceil(bike.internalJob.remaining/speed));
  }
  return Math.max(0,Math.min(...deadlines)-now);
}

export function workerAssignment(branch,person) {
  if (person.travel || person.training) return person.travel ? 'Transferde' : 'Eğitimde';
  if (person.role==='inspector') {
    const assigned = (branch.garage ?? []).find(item=>item.stage==='internalInspection' && item.internalJob?.inspectorId===person.id);
    if (assigned) return `${assigned.name} · Ekspertiz`;
    const first = firstWorkshopJob(branch,'internalInspection');
    if (first && !first.internalJob?.inspectorId && availableInspectors(branch)[0]?.id===person.id) {
      return `${first.name} · Ekspertiz`;
    }
  } else if (['master','technician','apprentice'].includes(person.role)) {
    const assigned = (branch.garage ?? []).find(item=>item.stage==='internalRepair' && item.internalJob?.liftNo
      && (item.internalJob.leadWorkerId===person.id || (item.internalJob.helperIds ?? []).includes(person.id)));
    if (assigned) {
      const roleTag = assigned.internalJob.leadWorkerId===person.id ? 'Sorumlu' : 'Yardımcı';
      return `${assigned.name} · Lift #${assigned.internalJob.liftNo} (${roleTag})`;
    }
  }
  if (person.role==='manager' && Object.keys(AUTO_STEPS).some(step=>stepEnabled(branch.automation,step))) return 'Otomasyon yönetimi';
  const last = branch.autoReport?.history.find(entry=>entry.worker===person.name);
  return last ? `Son görev: ${AUTO_STEPS[last.step]} · ${last.name}` : 'Görev bekliyor';
}

export function gameDuration(ms) {
  if (ms===null) return '—';
  const hours = Math.ceil(ms/(DAY_MS/24));
  return hours>=24 ? `${Math.floor(hours/24)} gün ${hours%24} sa.` : `${hours} sa.`;
}

export function resolveAutomationPartTier(config, bike, cash = 0, reserve = 0) {
  const pref = config?.partTier ?? 'oem';
  let chosen = pref;
  if (pref === 'balanced') {
    const oemCost = repairQuote(bike, 'oem').cost;
    chosen = (cash - oemCost < reserve * 1.25 || roadValue(bike) < 250000) ? 'aftermarket' : 'oem';
  }
  return normalizePartSelections(bike, chosen);
}
