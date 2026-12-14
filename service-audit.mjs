// One pass over active data and, at import/cold load only, each cold chunk.
export function serviceAudit(state) {
  const expected=new Map(), actual=new Map(), jobs=new Set();
  const branches=new Set(state.branches.map(b=>b.id));
  function check(ok){if(!ok)throw Error('Servis finansı tutarsız. Kayıt korunuyor.');}
  function orders(list,branchId){
    check(Array.isArray(list));
    for(const j of list){
      const id=j.id;
      const branch=branchId??Number(id.split(':')[1]);
      check(branches.has(branch)&&id.startsWith('service:'+branch+':')&&!jobs.has(id));
      jobs.add(id);
      if(branchId==null)check(j.status==='closed'||(j.status==='delivered'&&j.warrantyEnd<state.day&&(!j.claim||j.claim.resolvedDay)));
      if(j.status==='closed')check(!j.claim&&!j.deliveredDay);
      if(j.claim?.resolvedDay)check(j.status==='delivered'&&Number.isSafeInteger(j.claim.resolvedDay)&&
        j.claim.resolvedDay>=j.claim.due&&j.claim.resolvedDay<=state.day);
      const paid=['delivered','warrantyDecision','warrantyQueued','warrantyWorking'].includes(j.status);
      const flags=new Set(j.posted??[]);
      function requireEntry(category,cents){
        const key=id+':service_'+category;
        check(flags.delete(key)&&Number.isSafeInteger(cents)&&cents!==0);
        expected.set(key,cents);
      }
      if(paid||['working','ready'].includes(j.status))requireEntry('parts',-j.quote.cost);
      if(paid)requireEntry('income',j.quote.amount);
      if(j.status==='warrantyWorking'||j.claim?.resolvedDay){
        check(paid&&j.claim);
        if(j.claim.resolvedDay&&flags.has(id+':service_refund'))requireEntry('refund',-j.quote.amount);
        else requireEntry('warranty',-j.claim.cost);
      }
      check(!flags.size&&(j.posted??[]).length===new Set(j.posted??[]).size);
    }
  }
  function entries(rows){
    for(const r of rows){
      if(!r.category?.startsWith('service_')&&!String(r.id).startsWith('service:')&&!String(r.jobId).startsWith('service:'))continue;
      check(branches.has(r.branchId)&&r.id===r.jobId+':'+r.category&&r.jobId.startsWith('service:'+r.branchId+':')&&!actual.has(r.id)
        &&Number.isSafeInteger(r.cents)&&r.amount===Math.abs(r.cents)/100&&r.kind===(r.cents>0?'income':'expense')
        &&(r.category==='service_income')===(r.cents>0));
      actual.set(r.id,r.cents);
    }
  }
  for(const b of state.branches)orders(b.service?.jobs??[],b.id);
  entries(state.ledger);
  return {
    read(chunk){orders(chunk.serviceJobs??[]);entries(chunk.ledger);},
    finish(){
      check(expected.size===actual.size);
      for(const [id,cents] of expected)check(actual.get(id)===cents);
    }
  };
}
