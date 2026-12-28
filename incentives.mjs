import {profile} from './dealer-economy.mjs?v=0.27-45';
import {modelOf} from './bikes.mjs?v=0.27-34';

export const rates={monthlyBP:100,annualBP:50};
const receipts=s=>s.branches.flatMap(b=>(b.factoryOrders??[]).flatMap(o=>o.deliveries??[]));
const ensure=ok=>{if(!ok)throw Error('Marka ödemesi veya kampanya kaydı tutarsız.');};
export function season(day,brand){
  const base=Math.floor((day-1)/365)*365;
  const i=Math.min(3,Math.floor((day-base-1)/91));
  const start=base+i*91+1;
  return {key:brand+':'+start,start,end:start+44,title:['Kış','İlkbahar','Yaz','Sonbahar'][i],
    year:2025,budget:15000,limit:3};
}
export function campaign(s,brand){
  const p=season(s.day,brand);
  const used=receipts(s).filter(d=>d.campaign===p.key&&!d.returnedDay);
  return {...p,count:used.length,left:p.budget-used.reduce((n,d)=>n+d.support,0)};
}
export function offer(s,v,price){
  const model=modelOf(v);
  if(!model||v.demo||!v.factoryId||!v.pdi?.completedAt)return;
  const p=campaign(s,model.brand);
  if(s.day>p.end||p.count>=p.limit||v.year!==p.year)return;
  const special=['yamaha-mt25','honda-pcx125','ktm-duke990'].includes(model.id);
  const support=Math.round(price*(special?.02:.01)),dealerDiscount=Math.round(price*.005);
  if(support>p.left||support<=0)return;
  return {campaign:p.key,agreed:price,support,dealerDiscount,price:price-support-dealerDiscount};
}
export function periods(s){
  const groups=new Map(),items=[];
  for(const d of receipts(s)){
    if(d.origin!=='factory'||!d.contractId||!d.pdi?.completedAt||d.day>s.day||d.cancelledAt!=null)continue;
    const brand=d.brandId,p=profile(brand);
    for(const [kind,length,target,rate] of [['month',30,p.monthly,d.monthlyBP],['year',365,p.annual,d.annualBP]]){
      const n=Math.ceil(d.day/length),key=kind+':'+brand+':'+n;
      if(!groups.has(key))groups.set(key,{key,brand,n,kind,target,count:0,total:0,due:n*length+7});
      const row=groups.get(key);
      if(!d.returnedDay){row.count++;row.total+=d.price*(rate??0);}
    }
    if(d.campaign)items.push({key:'support:'+d.id,brand,kind:'support',due:d.day+7,amount:d.returnedDay?0:d.support});
  }
  for(const r of groups.values())items.push({...r,amount:r.count>=r.target?Math.round(r.total/10000):0});
  return items;
}
const category=r=>r.kind==='support'?'brand_support':'brand_bonus';
export function balances(s,brand){
  const rows=periods(s).filter(r=>!brand||r.brand===brand);
  const sums={bonus:0,support:0,earned:0,warranty:0};
  for(const r of rows){
    const paid=s.brandPaid?.[r.key]?.net??0;
    sums[r.kind==='support'?'support':'bonus']+=r.amount-paid;
    if(r.kind!=='support')sums.earned+=r.amount;
  }
  if(!brand)for(const b of s.branches)for(const j of b.oemJobs??[])if(j.status==='receivable')sums.warranty+=j.quote.amount/100;
  return sums;
}
export function settleBrands(s){
  for(const r of periods(s)){
    if(s.day<r.due)continue;
    const old=s.brandPaid?.[r.key],delta=r.amount-(old?.net??0);
    if(!delta)continue;
    ensure(s.cash+delta>=0);
    const day=s.day,id='award:'+r.key+':'+(old?.rows.length??0);
    const entry={day,id,amount:Math.abs(delta),kind:delta>0?'income':'expense',category:category(r),
      label:r.brand+' · '+(r.kind==='support'?'Kampanya desteği':r.kind==='year'?'Yıllık prim':'Aylık prim')+(delta<0?' düzeltmesi':''),branchId:null,model:null};
    s.cash=Math.round((s.cash+delta)*100)/100;
    s.ledger.unshift(entry);
    s.brandPaid={...s.brandPaid,[r.key]:{net:r.amount,rows:[...(old?.rows??[]),entry]}};
  }
}
export function awardAudit(s){
  const expected=new Map(),keys=new Set(),usage=new Map();
  for(const d of receipts(s)){
    if(d.monthlyBP!=null||d.annualBP!=null)ensure(d.origin==='factory'&&d.monthlyBP===rates.monthlyBP&&d.annualBP===rates.annualBP&&d.contractId);
    if(!d.campaign){ensure(d.support===undefined);continue;}
    const p=season(d.day,d.brandId),special=['yamaha-mt25','honda-pcx125','ktm-duke990'].includes(modelOf(d)?.id);
    ensure(d.origin==='factory'&&d.campaign===p.key&&d.year===p.year&&d.day<=p.end&&d.monthlyBP&&
      d.support===Math.round(d.agreed*(special?.02:.01))&&d.dealerDiscount===Math.round(d.agreed*.005)&&d.price===d.agreed-d.support-d.dealerDiscount);
    const u=usage.get(p.key)??{n:0,total:0};
    if(!d.returnedDay){u.n++;u.total+=d.support;}
    ensure(u.n<=p.limit&&u.total<=p.budget);usage.set(p.key,u);
  }
  for(const r of periods(s)){
    const paid=s.brandPaid?.[r.key];
    if(!paid){ensure(r.due>s.day||!r.amount);continue;}
    keys.add(r.key);
    let net=0;
    for(const [i,e] of paid.rows.entries()){
      ensure(e.id==='award:'+r.key+':'+i&&e.category===category(r)&&e.day>=r.due&&e.day<=s.day&&e.amount>0&&e.kind===(i?'expense':'income'));
      expected.set(e.id,e);net+=i?-e.amount:e.amount;
    }
    ensure(paid.net===net&&net===r.amount);
  }
  ensure(keys.size===Object.keys(s.brandPaid??{}).length);
  return {entry(e){
    if(!String(e.id).startsWith('award:')&&!['brand_support','brand_bonus'].includes(e.category))return;
    const x=expected.get(e.id);
    ensure(x&&['kind','category','amount','day'].every(k=>x[k]===e[k]));
    expected.delete(e.id);
  },finish(){ensure(!expected.size);}};
}
