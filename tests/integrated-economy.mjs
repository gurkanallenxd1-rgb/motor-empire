// Run independently under Node 24. Collect exact event durations without a production timer.
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import {WORKSHOP_LEVELS,STAFF_ROLES,makeEmployee} from '../business.mjs?v=0.26-561';
import {DAY_MS} from '../clock.mjs?v=0.26-561';
import {compactState,totalSalesRecords} from '../save-archive.mjs?v=0.26-561';
import {customerServiceFinance} from '../customer-service.mjs?v=0.26-561';

let stats;
registerHooks({load(url,ctx,next){
  const result=next(url,ctx);
  if(!new URL(url).pathname.endsWith('/game.mjs'))return result;
  const source=String(result.source).replace('    left -= dt;', '    left -= dt;globalThis.observeBay(branch,active,customers,dt,day,left,state.clock.offset);');
  assert.ok(source.includes('globalThis.observeBay'));
  return {...result,source};
}});
const {synchronize,perform,newGame}=await import('../game.mjs?v=0.26-561');
globalThis.observeBay=(b,active,customers,dt,day,left,offset)=>{
  const staff=new Set(),slots=new Set();
  for(const row of [...active.map(a=>({...a.item.internalJob,kind:'gallery'})),...customers]){
    assert.ok(!slots.has(row.liftNo));slots.add(row.liftNo);
    stats[row.kind]+=dt;
    if(row.kind==='customer'&&!stats.started.has(row.id)){
      stats.started.add(row.id);
      const j=b.service.jobs.find(j=>j.id===row.id);
      stats.wait+=day-j.queuedDay+(offset-dt-left)/DAY_MS;
    }
    for(const id of [row.leadWorkerId,...row.helperIds]){
      assert.ok(!staff.has(id));staff.add(id);
      const role=b.workers.find(w=>w.id===id).role;
      if(role!=='master')stats.helper+=dt;
      if(row.kind!=='gallery')stats.wages+=STAFF_ROLES[role].wage*dt/DAY_MS;
    }
  }
  for(const j of b.service.jobs)if(j.status==='queued'||j.status==='warrantyQueued'){
    if(j.blocked)stats.cashWait+=dt;
    else if(!j.assignment?.leadWorkerId)stats[j.assignment?.liftNo?'staffWait':'liftWait']+=dt;
  }
};
function run(level,enabled){
  const {lifts,minMasters}=WORKSHOP_LEVELS[level-1],masters=Math.max(1,minMasters);
  const base={...newGame(),cash:5000000};
  const b=base.branches[0];
  b.workshopLevel=level;b.level=4;
  b.workers=['manager','sales','inspector',...Array(masters).fill('master'),...(level>=3?['technician']:[])].map((r,i)=>makeEmployee('P'+(i+1),r));
  base.employeeSequence=b.workers.length;
  let s=synchronize(base,0).state;
  const act=(...args)=>{s=perform(s,...args).state;};
  act('set-automation',null,{buy:true,sell:true,inspect:true,repair:true,list:true,negotiate:true,maxPrice:115000,budget:160000,minProfit:4500,reserve:45000,minCc:0,maxCc:3000,brand:''});
  stats={customer:0,warranty:0,gallery:0,wages:0,helper:0,wait:0,started:new Set(),staffWait:0,cashWait:0,liftWait:0};
  const rows=[],out=[];
  let demand=0,approved=0,done=0;
  for(let d=1;d<=365;d++){
    const service=()=>s.branches[0].service;
    if(enabled){
      for(const j of service().jobs.filter(j=>j.status==='ready')){act('svc-deliver',j.id);done++;}
      for(const j of service().jobs.filter(j=>j.status==='requested')){
        demand++;
        act('svc-book',j.id,{day:d});act('svc-check',j.id);
        act('svc-quote',j.id,{version:0});act('svc-decide',j.id,{version:1});
        if(service().jobs.find(x=>x.id===j.id).status==='queued')approved++;
        else act('svc-cancel',j.id);
      }
    }
    s=synchronize(s,d*DAY_MS).state;
    if(d%30===0){
      const compact=compactState(s);s=compact.activeState;
      for(const c of compact.chunks)rows.push(...c.ledger.filter(l=>l.category?.startsWith('service_')));
    }
    if([30,90,365].includes(d)){
      const f=customerServiceFinance([...rows,...s.ledger],{wages:Math.round(stats.wages*100)});
      const time=d*DAY_MS,pct=(n,m=lifts)=>+(100*n/time/m).toFixed(3);
      const total=stats.customer+stats.warranty+stats.gallery;
      out.push({level,d,enabled,demand,approved,accept:demand?+(100*approved/demand).toFixed(1):0,done,
        ready:service().jobs.filter(j=>j.status==='ready').length,waitDays:stats.wait/(stats.started.size||1),
        sales:totalSalesRecords(s),cash:s.cash,wages:Math.round(stats.wages),income:f.income/100,parts:f.parts/100,
        warrantyCost:f.warranty/100,refund:f.refunds/100,net:f.net/100,customer:pct(stats.customer),warranty:pct(stats.warranty),
        gallery:pct(stats.gallery),all:pct(total),masters:pct(total,masters),helper:level>=3?pct(stats.helper,1):null,
        cashHours:stats.cashWait*24/DAY_MS,staffHours:stats.staffWait*24/DAY_MS,liftHours:stats.liftWait*24/DAY_MS});
    }
  }
  return out;
}
let prev;
for(let level=1;level<=5;level++){
  const control=run(level,false),active=run(level,true);
  active.forEach((r,i)=>{
    r.controlSales=control[i].sales;r.salesDelta=r.sales-r.controlSales;r.controlCash=control[i].cash;
    const cost=WORKSHOP_LEVELS[level-1].cost,delta=r.net-(prev?.[i].net??0);
    const cumulative=WORKSHOP_LEVELS.slice(0,level).reduce((n,l)=>n+l.cost,0);
    r.lastUpgrade=r.net>0?Math.round(cost*r.d/r.net):null;
    r.payback=r.net>0?Math.round(cumulative*r.d/r.net):null;
    r.marginal=prev&&delta>0?Math.round(cost*r.d/delta):null;
    console.log(JSON.stringify(r));
  });
  prev=active;
}
