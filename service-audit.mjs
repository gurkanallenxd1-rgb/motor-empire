import {awardAudit} from './incentives.mjs?v=0.27-45';
import {manufacturerAudit} from './manufacturer.mjs?v=0.27-45';
import {factoryAudit} from './factory.mjs?v=0.27-471';
import {dealerAudit} from './dealer-core.mjs?v=0.27-45';
import {archiveFinanceReader} from './save-archive.mjs?v=0.27-34';
import {validService} from './service-runtime.mjs?v=0.27-45';
import {chunkProof,receipt} from './service-proof.mjs?v=0.27-34';

function check(ok){if(!ok)throw Error('Servis finansı tutarsız. Kayıt korunuyor.');}

// Used on cold open and import. Keep small reconciliation records, not decoded chunks.
export function serviceAudit(state){
  const expected=new Map(),actual=new Map(),jobs=new Set(),visits=new Map();
  const branches=new Set(state.branches.map(b=>b.id));
  const date=d=>Number.isSafeInteger(d)&&d>=1&&d<=state.day;
  const summary=state.archiveSummary,ids=summary?.chunkIds??[],seals=summary?.serviceProofs;
  const awards=awardAudit(state),factory=factoryAudit(state),manufacturer=manufacturerAudit(state);
  const dealer=dealerAudit(state);
  const finance=archiveFinanceReader(summary,state.day);
  const chunks=new Map(),active=new Map();
  check(new Set(ids).size===ids.length);
  if(seals!==undefined)check(Array.isArray(seals)&&seals.length===ids.length);

  function orders(list,branchId){
    check(Array.isArray(list));
    for(const j of list){
      const id=j.id;
      const branch=branchId??Number(id.split(':')[1]);
      check(branches.has(branch)&&id.startsWith('service:'+branch+':'+j.requestedDay+':')&&
        /^service:\d+:\d+:\d+$/.test(id)&&!jobs.has(id));
      jobs.add(id);
      if(branchId==null){
        check(j.status==='closed'||(j.status==='delivered'&&j.warrantyEnd<state.day&&(!j.claim||j.claim.resolvedDay)));
        check(validService({id:branch,garage:[],service:{branchId:branch,customers:[],jobs:[j],
          generatedDay:state.day,priority:'balanced',reputation:70}},state.day));
      }
      const paid=['delivered','warrantyDecision','warrantyQueued','warrantyWorking'].includes(j.status);
      const started=paid||['working','ready'].includes(j.status);
      const flags=new Set(j.posted??[]);
      function entry(category,cents,min,max,exact){
        const key=id+':service_'+category;
        check(flags.delete(key)&&Number.isSafeInteger(cents)&&cents!==0&&date(min)&&date(max)&&min<=max);
        if(exact!==undefined)check(date(exact)&&exact>=min&&exact<=max);
        expected.set(key,{cents,min,max,exact});
      }
      if(started){
        const until=j.deliveredDay??state.day;
        if(j.quote.tariff===1)check(date(j.startedDay)&&(j.status==='working'||date(j.readyDay)));
        if(j.readyDay!==undefined)check(date(j.readyDay)&&j.readyDay<=until&&j.readyDay>=(j.startedDay??j.appointment));
        // Claim creation overwrites queuedDay in older careers.
        entry('parts',-j.quote.cost,j.claim?j.appointment:j.queuedDay,j.readyDay??until,j.startedDay);
      }
      if(paid){
        entry('income',j.quote.amount,j.deliveredDay,j.deliveredDay,j.deliveredDay);
        const v=visits.get(j.customerId)??{count:0,last:0};
        v.last=Math.max(v.last,j.deliveredDay);v.count++;
        visits.set(j.customerId,v);
        if(branchId!=null)active.get(branch)[id]=receipt(j);
      }
      const c=j.claim;
      if(c?.resolvedDay!==undefined)check(j.status==='delivered'&&date(c.resolvedDay)&&c.resolvedDay>=c.due);
      if(j.status==='warrantyWorking'||c?.resolvedDay){
        check(paid&&c);
        if(flags.has(id+':service_refund')){
          check(date(c.resolvedDay)&&c.startedDay===undefined&&j.repairDecisionDay===undefined);
          entry('refund',-j.quote.amount,c.due,c.resolvedDay,c.resolvedDay);
        }else{
          if(j.quote.tariff===1)check(date(c.startedDay));
          entry('warranty',-c.cost,j.repairDecisionDay??c.due,c.resolvedDay??state.day,c.startedDay);
        }
      }else check(c?.startedDay===undefined);
      check(!flags.size&&(j.posted??[]).length===new Set(j.posted??[]).size);
    }
  }
  function entries(rows){
    for(const r of rows){
      dealer.entry(r);factory.entry(r);manufacturer.entry(r);awards.entry(r);
      if(Object.hasOwn(r,'serviceShare')){
        check(r.category==='wages'&&r.kind==='expense'&&branches.has(r.branchId)&&date(r.day)&&
          Number.isSafeInteger(r.serviceShare)&&r.serviceShare>=0&&Number.isFinite(r.amount)&&
          r.serviceShare/100<=r.amount);
      }
      if(!r.category?.startsWith('service_')&&!String(r.id).startsWith('service:')&&!String(r.jobId).startsWith('service:'))continue;
      check(branches.has(r.branchId)&&r.id===r.jobId+':'+r.category&&r.jobId.startsWith('service:'+r.branchId+':')&&!actual.has(r.id)
        &&date(r.day)&&Number.isSafeInteger(r.cents)&&r.amount===Math.abs(r.cents)/100&&r.kind===(r.cents>0?'income':'expense')
        &&(r.category==='service_income')===(r.cents>0));
      actual.set(r.id,{cents:r.cents,day:r.day});
    }
  }
  for(const b of state.branches){
    active.set(b.id,{});
    orders(b.service?.jobs??[],b.id);
  }
  entries(state.ledger);
  return {
    read(chunk){
      if(ids.length||chunk.id!==undefined){
        check(typeof chunk.id==='string'&&!chunks.has(chunk.id));
        chunks.set(chunk.id,chunkProof(chunk));
        finance?.read(chunk);
      }
      orders(chunk.serviceJobs??[]);factory.sales(chunk.sales);entries(chunk.ledger);
    },
    finish(){
      manufacturer.finish();awards.finish();
      check(chunks.size===ids.length&&expected.size===actual.size);
      const proofs=ids.map((id,i)=>{
        const proof=chunks.get(id);
        check(proof&&(seals===undefined||JSON.stringify(proof)===JSON.stringify(seals[i])));
        return proof;
      });
      for(const [id,e] of expected){
        const r=actual.get(id);
        check(r?.cents===e.cents&&r.day>=e.min&&r.day<=e.max&&(e.exact===undefined||e.exact===r.day));
      }
      for(const b of state.branches){
        const s=b.service;
        if(!s)continue;
        const saved=s.settled,verified=active.get(b.id);
        if(saved!==undefined)check(saved&&typeof saved==='object'&&!Array.isArray(saved)&&
          Object.keys(saved).length===Object.keys(verified).length&&Object.keys(verified).every(id=>saved[id]===verified[id]));
        else check(!s.jobs.some(j=>j.deliveredDay&&j.quote.tariff===1));
        for(const c of s.customers)check(visits.get(c.id)?.last===c.day);
      }
      for(const c of Object.values(state.trade?.serviceContacts??{})){
        const v=visits.get(c.id);
        check(v?.last===c.day&&v.count>=c.visits);
      }
      dealer.finish();factory.finish();
      finance?.finish();
      // Upgrade only from both sides of a verified transaction. No money or dates are added.
      for(const b of state.branches)if(b.service&&Object.keys(active.get(b.id)).length)b.service.settled=active.get(b.id);
      if(summary&&ids.length)summary.serviceProofs=proofs;
      return actual.size;
    }
  };
}
