// Run independently under Node 24. Collect exact event durations without a production timer.
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import {WORKSHOP_LEVELS,STAFF_ROLES,makeEmployee} from '../business.mjs?v=0.26-562';
import {DAY_MS} from '../clock.mjs?v=0.26-562';
import {compactState,totalSalesRecords} from '../save-archive.mjs?v=0.26-562';
import {customerServiceFinance} from '../customer-service.mjs?v=0.26-562';

import {allowedPartTiers} from '../damage.mjs?v=0.26-562';
import {serviceDay} from '../service-runtime.mjs?v=0.26-562';
let stats;
registerHooks({load(url,ctx,next){
  const result=next(url,ctx);
  if(!new URL(url).pathname.endsWith('/game.mjs'))return result;
  const source=String(result.source).replace('    left -= dt;', '    left -= dt;globalThis.observeBay(branch,active,customers,dt,day,left,state.clock.offset);');
  const instrumented=source.replace('if (!active.length && !customers.length) break;', 'if (!active.length && !customers.length) {globalThis.observeBay(branch,[],[],left,day,0,state.clock.offset);break;}');
  assert.notEqual(instrumented,source);
  assert.ok(source.includes('globalThis.observeBay'));
  return {...result,source:instrumented};
}});
const {synchronize,perform,newGame}=await import('../game.mjs?v=0.26-562');
globalThis.observeBay=(b,active,customers,dt,day,left,offset)=>{
  if(b.id!==stats.id)return;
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
function run(level,policy,scenario,days,city=34){
  const {lifts,minMasters}=WORKSHOP_LEVELS[level-1];
  const masters=scenario==='eight'?8:scenario==='three'?3:Math.max(1,minMasters);
  const fresh=scenario==='new', id=fresh?2:1;
  let s={...newGame(),cash:50000000};
  s.trade.reputation=65; // qualified starting cohort, identical in controls
  const act=(...args)=>{s=perform(s,args[0],args[1],args[2],id).state;};
  if(fresh)s=perform(s,'open-office',null,{province:city,tier:4}).state;
  const b=s.branches[id-1];
  if(!fresh){b.tier=4;b.province=city;}
  const roles=['manager','sales','inspector','technician',...Array(masters).fill('master')];
  const existing=fresh?0:scenario==='hire'?5:roles.length;
  b.workers=roles.slice(0,existing).map((role,i)=>makeEmployee('P'+(i+1),role));
  s.employeeSequence=existing;
  for(const role of roles.slice(existing))act('hire-worker',null,role);
  for(let i=2;i<=level;i++)act('upgrade-workshop',null,i);
  const investment=50000000-s.cash;
  const target=s.branches[id-1];
  assert.equal(target.workshopLevel,level);
  delete target.service;serviceDay(target,1);
  s=synchronize(s,0).state;
  const extra=roles.slice(existing).reduce((n,r)=>n+STAFF_ROLES[r].wage,0);
  const reasons={budget:0,quality:0,preference:0},quality={};
  let quotes=0;
  act('set-automation',null,{buy:true,sell:true,inspect:true,repair:true,list:true,negotiate:true,maxPrice:115000,budget:160000,minProfit:4500,reserve:45000,minCc:0,maxCc:3000,brand:''});
  stats={id,customer:0,warranty:0,gallery:0,wages:0,helper:0,wait:0,started:new Set(),staffWait:0,cashWait:0,liftWait:0};
  const rows=[],out=[];
  let demand=0,approved=0,done=0;
  for(let d=1;d<=days;d++){
    const service=()=>s.branches[id-1].service;
    const requests=service().jobs.filter(j=>j.requestedDay===d);
    demand+=requests.length;
    if(policy!=='off'){
      for(const j of service().jobs.filter(j=>j.status==='warrantyDecision'))act(policy==='refund'?'svc-refund':'svc-repair',j.id);
      for(const j of service().jobs.filter(j=>j.status==='ready')){act('svc-deliver',j.id);done++;}
      for(const j of service().jobs.filter(j=>j.status==='requested')){
        act('svc-book',j.id,{day:d});act('svc-check',j.id);
        const tiers=policy==='three'?['oem',j.preference,'aftermarket']:
          ['second','refund'].includes(policy)?['oem','aftermarket']:[policy==='fit'?j.preference:'oem'];
        const current=()=>service().jobs.find(x=>x.id===j.id);
        for(const [version,tier] of tiers.entries()){
          const parts=Object.fromEntries(j.codes.map(c=>[c,allowedPartTiers(c).includes(tier)?tier:'oem']));
          const markup=policy==='discount'||(policy==='three'&&version===2)?.9:1;
          act('svc-quote',j.id,{version,parts,markup});quotes++;
          act('svc-decide',j.id,{version:version+1});
          const x=current();
          if(x.status==='queued'){
            approved++;
            for(const l of x.quote.lines)quality[l.tier]=(quality[l.tier]??0)+1;
            break;
          }
          if(x.quote.amount>j.budget)reasons.budget++;
          else if(j.preference==='oem'&&x.quote.lines.some(l=>l.tier==='used'))reasons.quality++;
          else reasons.preference++;
        }
        if(current().status==='checkedIn')act('svc-cancel',j.id);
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
      out.push({level,d,city,policy,scenario,masterCount:masters,investment,extra:extra*d,quotes,reasons:{...reasons},quality:{...quality},demand,approved,accept:demand?+(100*approved/demand).toFixed(1):0,done,
        ready:service().jobs.filter(j=>j.status==='ready').length,waitDays:stats.wait/(stats.started.size||1),
        sales:totalSalesRecords(s),cash:s.cash,debt:s.debt,wages:Math.round(stats.wages),income:f.income/100,parts:f.parts/100,
        warrantyCost:f.warranty/100,refund:f.refunds/100,net:f.net/100,customer:pct(stats.customer),warranty:pct(stats.warranty),
        gallery:pct(stats.gallery),all:pct(total),masters:pct(total,masters),helper:level>=3?pct(stats.helper,1):null,
        cashHours:stats.cashWait*24/DAY_MS,staffHours:stats.staffWait*24/DAY_MS,liftHours:stats.liftWait*24/DAY_MS});
    }
  }
  for(const item of out)console.log(JSON.stringify(item));
}

if(process.argv.includes('--oem-annual')){
  run(1,'off','hire',365);
  for(const level of [4,5])run(level,'oem','hire',365);
}else if(process.argv.includes('--controls')){
  // No new office. The same company receives no service or sales actions.
  let base=synchronize({...newGame(),cash:50000000},0).state;
  for(let d=1;d<=30;d++)base=synchronize(base,d*DAY_MS).state;
  console.log(JSON.stringify({scenario:'noOffice',cash:base.cash,debt:base.debt,d:30}));
  run(1,'off','hire',30);
  run(1,'off','eight',30);
  for(const level of [4,5])run(level,'second','hire',365);
  for(const level of [1,2,3,4,5])run(level,'off','three',365);
}else for(const level of [1,2,3,4,5]){
  for(const policy of ['off','oem','discount','second','fit','three','refund'])
    run(level,policy,'three',['second','refund'].includes(policy)?365:policy==='oem'||policy==='off'?90:30);
  for(const scenario of ['eight','hire','new'])run(level,'oem',scenario,30);
  for(const city of [6,35,17])run(level,'oem','three',30,city);
}
