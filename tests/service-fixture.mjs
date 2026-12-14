import {perform,newGame,synchronize} from '../game.mjs?v=0.26-562';
import {makeEmployee} from '../business.mjs?v=0.26-562';
import {generateWarrantyClaims} from '../customer-service.mjs?v=0.26-562';
export const jobOf=(s,i=0)=>s.branches[0].service.jobs[i];
export const run=(s,cmd,i=0,arg)=>perform(s,'svc-'+cmd,jobOf(s,i).id,arg).state;
export function sample(n=1){
  const s=synchronize({...newGame(),cash:5000000},0).state;
  const b=s.branches[0];
  b.workers=[makeEmployee('P1','master')];
  s.employeeSequence=1;
  const root=jobOf(s);
  root.threshold=0;
  for(let i=1;i<n;i++){
    const id='service:1:1:'+i;
    b.service.jobs.push({...structuredClone(root),id,customerId:id,codes:['yag'],type:'maintenance'});
  }
  return s;
}
export function accept(s,i=0){
  s=run(s,'book',i,{day:1});
  s=run(s,'check',i);
  s=run(s,'quote',i,{version:0});
  return run(s,'decide',i,{version:1});
}
export function warranty(){
  let s=sample();
  const j=jobOf(s);
  // Select an actual deterministic failure, never override a line risk.
  s=synchronize(accept(s),55000).state;
  s=run(s,'deliver');
  for(let i=0;i<5000;i++){
    const service=structuredClone(s.branches[0].service);
    service.jobs[0].warrantySeed='failure-'+i;
    generateWarrantyClaims(service,181);
    if(service.jobs[0].claim){
      s.branches[0].service=service;
      s.day=service.jobs[0].claim.due;
      service.generatedDay=s.day;
      return s;
    }
  }
  throw Error(j.id);
}
