// Simulation only. Keep existing tariff versions stable when adding later policies.
import {quoteService,decideService} from './customer-service.mjs?v=0.27-441';
import {jobWork} from './business.mjs?v=0.27-45';
import {INTERNAL_LABOR_HOURLY_RATE} from './damage.mjs?v=0.27-34';
const termsV1={Yamaha:[730,30000],Honda:[730,40000],BMW:[1095,50000],KTM:[730,25000]};
const faults=[['Üretim hatası','akü'],['Aşınma','fren'],['Bakım','yag'],['Kullanıcı hatası','sinyal']];
const ensure=ok=>{if(!ok)throw Error('Üretici servis kaydı geçersiz veya işlem zaten tamamlandı.');};
export const authorized=(b,brand)=>b.dealer?.contracts?.some(c=>c.brandId===brand&&c.status==='active');
export function warrantyFor(d){
  const [days,limit]=termsV1[d.brandId]??[730,30000];
  return {tariff:1,vin:d.vehicleId,brand:d.brandId,customer:d.customer,start:d.handedOverDay,
    end:d.handedOverDay+days-1,limit,bike:{name:d.name,year:d.year,color:d.color,condition:100}};
}
const receipts=b=>(b.factoryOrders??[]).flatMap(o=>o.deliveries??[]);
export function restoreWarranties(b){
  for(const d of receipts(b))if(d.origin==='factory'&&d.warranty===undefined)d.warranty=warrantyFor(d);
}
export function certificates(b){
  return receipts(b).filter(d=>d.origin==='factory'&&!d.returnedDay).map(d=>d.warranty??warrantyFor(d));
}
export function verdict(c,day,km,cause){
  if(day<c.start||day>c.end)return 'Garanti süresi dışında';
  if(km>=c.limit)return 'Kilometre sınırı doldu';
  return cause===0?'Onaylandı':faults[cause][0]+' kapsam dışı';
}
const visits=(b,c)=>(b.oemJobs??[]).filter(j=>j.vin===c.vin);
export function incident(b,c,day){
  const past=visits(b,c),last=past.at(-1);
  if(last&&!['paid','declined'].includes(last.status))return;
  const due=last?last.closedDay+90:c.start+3;
  if(day<due)return;
  const cause=(past.length+Number(c.vin.split(":").at(-1)))%faults.length;
  const km=(day-c.start)*(32+c.vin.charCodeAt(c.vin.length-1)%30);
  return {id:'oem:'+c.vin+':'+past.length,vin:c.vin,cause,reason:faults[cause][0],km,
    bike:{...c.bike,km},codes:[faults[cause][1]],requestedDay:day,status:'pendingReview'};
}
const labels={oem_parts:'Yetkili servis · Parça',oem_labor:'Yetkili servis · İşçilik',oem_payment:'Üretici garanti ödemesi',oem_customer:'Ücretli servis tahsilatı'};
function post(s,b,j,category,cents){
  const id=j.id+':'+category;
  ensure(!s.ledger.some(r=>r.id===id)&&Math.round(s.cash*100)+cents>=0);
  s.cash=(Math.round(s.cash*100)+cents)/100;
  s.ledger.unshift({id,category,kind:cents>0?'income':'expense',amount:Math.abs(cents)/100,
    label:labels[category],model:j.bike.name,day:s.day,branchId:b.id});
}
function pricing(j,day){
  const draft={...j,status:'checkedIn',appointment:day,revisions:0};
  const quote=quoteService(draft,day);
  return {quote,labor:Math.round(quote.hours*INTERNAL_LABOR_HOURLY_RATE*100)};
}
export function manufacturerAction(s,b,action,id){
  const day=s.day;
  if(action==='oem-submit'){
    for(const c of certificates(b)){
      const j=incident(b,c,day);
      if(j?.id!==id)continue;
      if(!authorized(b,c.brand))throw Error('Yeni talep için aktif bayilik gerekli.');
      (b.oemJobs??=[]).push(j);
      return 'Talep gönderildi. Üretici yarın yanıt verecek.';
    }
    ensure(false);
  }
  const j=b.oemJobs?.find(x=>x.id===id);
  ensure(j);
  if(action==='oem-offer'){
    ensure(j.status==='rejected');
    Object.assign(j,pricing(j,day),{status:'quoted',appointment:day});
    return 'Ücretli servis teklifi hazır.';
  }
  if(action==='oem-send'){
    ensure(j.status==='quoted');
    if(day>j.quote.expires)Object.assign(j,pricing(j,day),{appointment:day});
    const price=j.quote.amount;
    Object.assign(j,{reference:price,budget:price,preference:'oem',loyalty:0,tolerance:2,
      threshold:((j.km*31+j.requestedDay)%100)/100,revisions:1});
    if(decideService(j,day,1))return 'Müşteri teklifi onayladı.';
    j.status='declined';j.closedDay=day;
    return 'Müşteri teklifi reddetti. Tahsilat yapılmadı.';
  }
  if(action==='oem-deliver'){
    ensure(j.status==='ready'&&!j.covered);
    post(s,b,j,'oem_customer',j.quote.amount);
    j.closedDay=day;j.status='paid';
    return 'Ücretli onarım teslim edildi.';
  }
  ensure(false);
}
export function manufacturerDay(s,b){
  const day=s.day;
  for(const j of b.oemJobs??[]){
    if(j.status==='pendingReview'&&day>j.requestedDay){
      const c=certificates(b).find(x=>x.vin===j.vin);
      j.decision=verdict(c,j.requestedDay,j.km,j.cause);
      j.covered=j.decision==='Onaylandı';
      Object.assign(j,pricing(j,day));
      j.status=j.covered?'queued':'rejected';
      if(j.covered){j.queuedDay=day;j.remaining=jobWork(j.quote.hours);}
    }
    if(j.status==='receivable'&&day>=j.dueDay){
      post(s,b,j,'oem_payment',j.quote.amount);
      j.status='paid';j.closedDay=day;
    }
  }
}
export function moveManufacturer(s,b,j,dt,rate){
  if(j.status==='queued'){
    post(s,b,j,'oem_parts',-j.quote.cost);
    post(s,b,j,'oem_labor',-j.labor);
    j.status='working';j.startedDay=s.day;
  }
  j.remaining=Math.max(0,j.remaining-dt*rate);
  if(j.remaining)return;
  delete j.assignment;
  j.readyDay=s.day;
  j.status=j.covered?'receivable':'ready';
  if(j.covered)j.dueDay=s.day+7;
}
export function manufacturerAudit(s){
  const expected=new Map();
  for(const b of s.branches){
    for(const d of receipts(b)){
      if(d.origin!=='factory')ensure(!d.warranty);
      else if(d.warranty!==undefined)ensure(JSON.stringify(d.warranty)===JSON.stringify(warrantyFor(d)));
    }
    const certs=certificates(b),prior={oemJobs:[]};
    for(const j of b.oemJobs??[]){
      const c=certs.find(x=>x.vin===j.vin);
      ensure(c&&Number.isSafeInteger(j.requestedDay)&&j.requestedDay<=s.day);
      const seed=incident(prior,c,j.requestedDay);
      ensure(seed&&['id','km','cause','reason'].every(k=>j[k]===seed[k])&&j.codes.length===1&&j.codes[0]===seed.codes[0]&&
        Object.keys(seed.bike).every(k=>j.bike[k]===seed.bike[k])&&!j.claim);
      prior.oemJobs.push(j);
      const status=j.status;
      if(status==='pendingReview'){ensure(j.requestedDay===s.day&&!j.startedDay&&!j.assignment);continue;}
      const decision=verdict(c,j.requestedDay,j.km,j.cause);
      ensure(s.day>j.requestedDay&&j.decision===decision&&j.covered===(decision==='Onaylandı'));
      const {quote,labor}=pricing(j,j.requestedDay+1);
      ensure(j.labor===labor&&j.quote.amount===quote.amount&&j.quote.cost===quote.cost&&j.quote.hours===quote.hours&&
        JSON.stringify(j.quote.lines)===JSON.stringify(quote.lines));
      ensure(['queued','working','paid',...(j.covered?['receivable']:['quoted','declined','rejected','ready'])].includes(status));
      const date=(n,min)=>Number.isSafeInteger(n)&&n>=min&&n<=s.day;
      if(status==='declined'||status==='paid')ensure(date(j.closedDay,j.requestedDay+1));
      if(['declined','quoted','rejected'].includes(status)){ensure(!j.startedDay&&!j.assignment);continue;}
      ensure(date(j.queuedDay,j.requestedDay+1));
      if(status==='queued'||status==='working')ensure(j.remaining>0&&j.remaining<=jobWork(quote.hours));
      else ensure(!j.assignment&&j.remaining===0&&date(j.readyDay,j.startedDay));
      if(status==='queued'){ensure(!j.startedDay&&j.remaining===jobWork(quote.hours));continue;}
      ensure(date(j.startedDay,j.queuedDay));
      const expect=(category,cents,day)=>expected.set(j.id+':'+category,{category,cents,day,branchId:b.id});
      expect('oem_parts',-quote.cost,j.startedDay);
      expect('oem_labor',-labor,j.startedDay);
      if(status==='receivable')ensure(j.dueDay===j.readyDay+7&&j.dueDay>s.day);
      if(status==='paid'){
        ensure(j.closedDay>=j.readyDay&&(!j.covered||j.closedDay===j.readyDay+7));
        expect(j.covered?'oem_payment':'oem_customer',quote.amount,j.closedDay);
      }
    }
  }
  return {entry(r){
    if(!String(r.category).startsWith('oem_')&&!String(r.id).startsWith('oem:'))return;
    const e=expected.get(r.id);
    ensure(e&&e.category===r.category&&e.day===r.day&&e.branchId===r.branchId&&r.amount===Math.abs(e.cents)/100&&r.kind===(e.cents>0?'income':'expense'));
    expected.delete(r.id);
  },finish(){ensure(!expected.size);}};
}
