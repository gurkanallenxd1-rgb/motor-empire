import {moveManufacturer} from './manufacturer.mjs?v=0.27-444';
export const allJobs=b=>[...(b.service?.jobs??[]),...(b.oemJobs??[])];
const startCost=j=>(j.claim?.cost??j.quote.cost)+(j.labor??0);
import {historicalQuote} from './service-proof.mjs?v=0.27-34';
import * as api from './customer-service.mjs?v=0.27-441';
import {examine, visibleListing} from './risk.mjs?v=0.27-34';
import {FINANCE_CATEGORIES} from './finance.mjs?v=0.27-444';
import {DAY_MS} from './clock.mjs?v=0.27-34';
import {isWorkerAuthorizedForOp,repairOperation,reconcileInspectionAssignments,reconcileWorkshopAssignments,jobWork,workshopLiftCount,availableStaff} from './business.mjs?v=0.27-444';

export const pending = j=>['queued','working','warrantyQueued','warrantyWorking'].includes(j.status);
export function serviceDay(b,day){
  const s=b.service ??= api.createCustomerService();
  if(s.generatedDay>=day)return;
  api.generateWarrantyClaims(s,day);
  api.generateServiceRequests(s,b,day,b.province??34);
}

function transaction(state,b,fn){
  const draft={cashCents:Math.round(state.cash*100),service:b.service,ledger:[]};
  const result=fn(draft);
  if(draft.ledger.length){
    if(!Number.isSafeInteger(draft.cashCents))throw Error('Servis tutarı geçersiz.');
    state.cash=draft.cashCents/100;
    for(const row of draft.ledger.reverse()){
      state.ledger.unshift({...row,kind:row.cents>0?'income':'expense',amount:Math.abs(row.cents)/100,
        label:FINANCE_CATEGORIES[row.category],model:null});
    }
  }
  return result;
}

// Exclude at least one unaffordable order on each retry. No money moves during planning.
function allocate(b,day,cash,jobs,garage,reserved){
  let candidates=jobs.filter(j=>!['queued','warrantyQueued'].includes(j.status)||startCost(j)<=Math.round(cash*100));
  for(;;){
    const rows=api.planServiceWorkshop(b,{...b.service,jobs:candidates},day,garage,reserved);
    let budget=Math.round(cash*100);
    const blocked=new Set();
    for(const r of rows){
      if(r.kind==='internal'||!r.rate)continue;
      const j=candidates.find(x=>x.id===r.id);
      if(j.status==='working'||j.status==='warrantyWorking')continue;
      const cost=startCost(j);
      if(cost>budget)blocked.add(j.id);
      else budget-=cost;
    }
    if(!blocked.size)return rows;
    candidates=candidates.filter(j=>!blocked.has(j.id));
  }
}

export function schedule(b,day,cash){
  const jobs=allJobs(b).filter(pending);
  const garage=b.garage.filter(x=>x.stage==='internalRepair').map(x=>({...x,faults:visibleListing(x).faults}));
  reconcileInspectionAssignments(b);
  const reserved=new Set(b.garage.filter(x=>x.stage==='internalInspection'&&x.internalJob?.inspectorId).map(x=>x.internalJob.liftNo));
  if(!garage.length&&!jobs.length)return [];
  const plan=jobs.length?allocate(b,day,cash,jobs,garage,reserved):[];
  if(!jobs.length)reconcileWorkshopAssignments({...b,garage},reserved);
  for(const j of jobs){delete j.assignment;delete j.blocked;}
  for(const r of plan){
    const j=r.kind==='internal'?r.bike.internalJob:(jobs.find(x=>x.id===r.id).assignment={});
    for(const k of ['liftNo','leadWorkerId','helperIds']){
      if(r[k]!=null && (k!=='helperIds'||r.leadWorkerId))j[k]=r[k];
      else delete j[k];
    }
  }
  for(const j of jobs)if(!j.assignment)j.blocked=true;
  for(const bike of garage)if(bike.factoryId&&!bike.internalJob.leadWorkerId)delete bike.internalJob.liftNo;
  return plan;
}

export function moveService(state,b,dt,plan){
  const active=plan.filter(r=>r.kind!=='internal'&&r.rate);
  if(!active.length)return [];
  const jobs=active.map(r=>allJobs(b).find(j=>j.id===r.id));
  if(jobs.some(j=>['queued','warrantyQueued'].includes(j.status)))state.clock && (state.clock.revision=(state.clock.revision??0)+1);
  for(const r of active)for(const id of [r.leadWorkerId,...r.helperIds]){
    const worker=b.workers.find(w=>w.id===id);
    worker.serviceMs=Math.min(DAY_MS,(worker.serviceMs??0)+dt);
  }
  for(const r of active){
    const j=b.oemJobs?.find(x=>x.id===r.id);
    if(j)moveManufacturer(state,b,j,dt,r.rate);
  }
  const regular=active.filter(r=>!r.id.startsWith('oem:'));
  if(regular.length)transaction(state,b,d=>api.advanceCustomerService(d,b,dt,state.day,b.garage,regular));
  return jobs.filter(j=>!pending(j));
}

// Replay only current work to estimate time to first available crew.
function waiting(b,state,job){
  const jobs=allJobs(b).filter(pending).map(j=>({...j}));
  const garage=b.garage.filter(x=>x.stage==='internalRepair').map(x=>({...visibleListing(x),internalJob:{...x.internalJob}}));
  jobs.push({...job,status:'queued',remaining:1,queuedDay:state.day,quote:{cost:0}});
  let ms=0;
  for(let n=jobs.length+garage.length;n>0;n--){
    const rows=allocate(b,state.day,state.cash,jobs.filter(j=>j.remaining>0),garage).filter(r=>r.rate);
    if(rows.some(r=>r.id===job.id))return Math.ceil(ms/DAY_MS);
    if(!rows.length)throw Error('Teklif için uygun usta bekleniyor.');
    const work=rows.map(r=>r.kind==='internal'?r.bike.internalJob:jobs.find(j=>j.id===r.id));
    const step=Math.min(...rows.map((r,i)=>Math.ceil(work[i].remaining/r.rate)));
    ms+=step;
    rows.forEach((r,i)=>work[i].remaining-=step*r.rate);
  }
  throw Error('Sıra hesaplanamadı.');
}

export function serviceAction(state,b,action,id,arg={}){
  const day=state.day;
  serviceDay(b,day);
  if(action==='svc-priority'&&['balanced','internal','customer'].includes(arg.priority)){
    b.service.priority=arg.priority;
    return 'Öncelik güncellendi.';
  }
  const j=b.service.jobs.find(x=>x.id===id);
  if(!j)throw Error('Bu şubede servis kaydı yok.');
  let ok;
  switch(action){
    case 'svc-book':ok=api.bookService(j,day,arg.day);break;
    case 'svc-check':
      ok=api.checkInService(j,day);
      // Only declared complaints are supplied. No paid inspection or extra scope.
      if(ok)j.findings=examine({...j.bike,id:j.id,faults:j.codes},'full').flatMap(x=>x.activeCodes);
      break;
    case 'svc-cancel':ok=api.cancelService(j,day);if(ok){delete j.assignment;delete j.blocked;}break;
    case 'svc-quote':
      if(arg.markup!==undefined&&(!Number.isFinite(arg.markup)||arg.markup<.9||arg.markup>1.2))break;
      if(arg.version!==j.revisions||!j.codes.every(c=>j.findings?.includes(c))||
        Object.keys(arg.parts??{}).some(c=>!j.codes.includes(c)))break;
      ok=api.quoteService(j,day,arg.parts,arg.markup,waiting(b,state,j));if(ok)j.markup=arg.markup??1;break;
    case 'svc-decide':{
      const accepted=api.decideService(j,day,arg.version);
      if(accepted!==null)return accepted?'Müşteri onayladı. İş sıraya alındı.':'Müşteri teklifi reddetti.';
      break;
    }
    case 'svc-deliver':{
      if(state.trade.serviceContacts?.[j.customerId]?.day>=j.requestedDay||
        state.ledger.some(r=>r.id===id+':service_income'||(r.jobId===id&&r.category==='service_income')))break;
      ok=transaction(state,b,d=>api.deliverCustomerService(d,b.id,day,id));
      if(ok){
        // Separate namespace: never create a buyer or affect sales recall.
        const contact=b.service.customers.find(c=>c.id===j.customerId);
        const previous=state.trade.serviceContacts?.[j.customerId];
        const entry={id:j.customerId,branchId:b.id,day,visits:(previous?.visits??0)+1};
        contact.crmId=j.customerId;
        state.trade.serviceContacts=Object.fromEntries([[entry.id,entry],
          ...Object.entries(state.trade.serviceContacts??{}).filter(([key])=>key!==entry.id).slice(0,249)]);
      }
      break;
    }
    case 'svc-repair':ok=api.chooseWarrantyRepair(j,day);break;
    case 'svc-refund':ok=transaction(state,b,d=>api.refundCustomerService(d,b.id,day,id));break;
  }
  if(!ok)throw Error('İşlem geçersiz veya bu servis kaydı değişti.');
  return 'Servis kaydı güncellendi.';
}

export function validService(b,day){
  const s=b.service;
  if(s===undefined)return true;
  const nat=n=>Number.isSafeInteger(n)&&n>=0;
  const date=n=>nat(n)&&n>0&&n<=day;
  const unit=n=>Number.isFinite(n)&&n>=0&&n<=1;
  if(!s||s.branchId!==b.id||!date(s.generatedDay)||!unit(s.reputation/100)||!['internal','customer','balanced'].includes(s.priority)
    ||!Array.isArray(s.customers)||s.customers.length>250||!Array.isArray(s.jobs))return false;
  const prefix='service:'+b.id+':';
  const ids=new Set(),lifts=new Set(),staff=new Set();
  const take=(set,v)=>!set.has(v)&&!!set.add(v);
  const bike=x=>typeof x?.name==='string'&&nat(x.year);
  if(!s.customers.every(c=>(c?.crmId===undefined||c.crmId===c.id)&&c?.id?.startsWith(prefix)&&bike(c.bike)&&unit(c.score/100)&&date(c.day)&&take(ids,c.id)))return false;
  ids.clear();
  for(const x of b.garage)if(x.internalJob){
    const a=x.internalJob;
    if(a.liftNo)lifts.add(a.liftNo);
    for(const id of [a.leadWorkerId,...(a.helperIds??[])])if(id)staff.add(id);
  }
  return s.jobs.every(j=>{
    if(!j?.id?.startsWith(prefix+j.requestedDay+':')||!take(ids,j.id)||!j.customerId?.startsWith(prefix)||!bike(j.bike)
      ||!date(j.requestedDay)||j.requestedDay>s.generatedDay||!nat(j.reference)||!j.reference||!nat(j.budget)||!unit(j.threshold)||!unit(j.loyalty)
      ||!nat(j.tolerance)||!nat(j.revisions)||j.revisions>3||typeof j.warrantySeed!=='string'||!['oem','aftermarket','used'].includes(j.preference)
      ||!Array.isArray(j.codes)||!j.codes.length||new Set(j.codes).size!==j.codes.length||!j.codes.every(c=>['yag','fren','lastik','zincir','akü','sinyal','masa','motor','sanziman'].includes(c))
      ||!['requested','booked','checkedIn','quoted','queued','working','ready','delivered','warrantyDecision','warrantyQueued','warrantyWorking','closed'].includes(j.status))return false;
    if(!['maintenance','fault'].includes(j.type)||!Number.isFinite(j.loyalty)||!Number.isFinite(j.threshold)
      ||j.tolerance<1||j.tolerance>5||!Number.isFinite(j.markup??1)||(j.markup??1)<.9||(j.markup??1)>1.2)return false;
    if(!['requested','booked','closed'].includes(j.status)&&(!Array.isArray(j.findings)||j.findings.length!==j.codes.length||!j.codes.every(c=>j.findings.includes(c))))return false;
    if(!['requested','closed'].includes(j.status)&&(!nat(j.appointment)||j.appointment<j.requestedDay||j.appointment>j.requestedDay+5))return false;
    if(j.status==='closed'&&!date(j.closedDay))return false;
    const paid=['delivered','warrantyDecision','warrantyQueued','warrantyWorking'].includes(j.status);
    const started=paid||['working','ready'].includes(j.status);
    if(!paid&&(j.deliveredDay!==undefined||j.warrantyEnd!==undefined||j.claim!==undefined||j.repairDecisionDay!==undefined))return false;
    if(j.status!=='closed'&&j.closedDay!==undefined)return false;
    if(j.status==='closed'&&j.closedDay<j.requestedDay)return false;
    if(!started&&(j.startedDay!==undefined||j.readyDay!==undefined))return false;
    if((j.status==='ready'||(j.status==='delivered'&&!j.claim))&&j.remaining!==0)return false;
    if(j.status==='working'&&j.readyDay!==undefined)return false;
    const q=j.quote;
    if((started||j.status==='queued'||j.status==='quoted'||j.revisions)&&!q)return false;
    if(q&&(!j.revisions||!date(j.appointment)||!nat(q.cost)||!nat(q.amount)||q.amount<q.cost||q.version!==j.revisions||!nat(q.waiting)||q.expires!==j.appointment+2||
      !Array.isArray(q.lines)||q.lines.length!==j.codes.length||!q.lines.every((l,i)=>l.code===j.codes[i]) ))return false;
    if(q){
      const copy={...j,status:'quoted'};
      if(!historicalQuote(j))return false;
      if((started||j.status==='queued')&&!api.decideService(copy,j.appointment,q.version))return false;
    }
    if(started&&(!date(j.queuedDay)||j.queuedDay<j.appointment))return false;
    if(paid&&(!date(j.deliveredDay)||j.warrantyEnd!==j.deliveredDay+Math.max(...q.lines.map(l=>l.warranty))))return false;
    if((pending(j)||j.status==='warrantyDecision')&&(!date(j.queuedDay)||!Number.isFinite(j.remaining)||j.remaining<=0||j.remaining>jobWork(q.hours)))return false;
    if(j.status.startsWith('warranty')&&!j.claim)return false;
    if(j.repairDecisionDay!==undefined&&(!j.claim||!date(j.repairDecisionDay)||j.repairDecisionDay<j.claim.due||
      j.status==='warrantyDecision'||j.posted?.includes(j.id+':service_refund')))return false;
    if(j.claim){
      const c=j.claim;
      if(!paid||!date(c.due)||c.due<=j.deliveredDay||c.due>j.warrantyEnd||!Array.isArray(c.codes)||!c.codes.length||
        !c.codes.every(code=>j.codes.includes(code))||c.cost!==q.lines.filter(l=>c.codes.includes(l.code)).reduce((n,l)=>n+l.cost,0)
        ||(j.status==='delivered'?!date(c.resolvedDay):c.resolvedDay!==undefined))return false;
    }
    const posted=j.posted??[];
    if(!Array.isArray(posted)||!posted.every(id=>['service_income','service_parts','service_refund','service_warranty'].some(k=>id===j.id+':'+k))||
      (j.status==='warrantyWorking'&&!posted.includes(j.id+':service_warranty'))||new Set(posted).size!==posted.length||
      started!==posted.includes(j.id+':service_parts')||paid!==posted.includes(j.id+':service_income')||
      posted.length!==Number(started)+Number(paid)+Number(j.status==='warrantyWorking'||!!j.claim?.resolvedDay))return false;
    const a=j.assignment;
    if(a){
      if(!pending(j)||a.liftNo!=null&&(!nat(a.liftNo)||!a.liftNo||a.liftNo>workshopLiftCount(b)||!take(lifts,a.liftNo)))return false;
      const team=availableStaff(b);
      if(a.leadWorkerId&&(!a.liftNo||!team.some(w=>w.id===a.leadWorkerId&&w.role==='master')||!take(staff,a.leadWorkerId)))return false;
      if(a.helperIds&&(!a.leadWorkerId||!Array.isArray(a.helperIds)||!a.helperIds.every(id=>take(staff,id)&&team.some(w=>w.id===id&&['technician','apprentice'].includes(w.role)&&isWorkerAuthorizedForOp(w,repairOperation(j.claim?.codes??j.codes))))))return false;
    }
    return true;
  });
}
