import {checksumString} from './save-codec.mjs?v=0.26-562';

// Frozen A5.5–A5.6.1 service tariff. Older untagged quotes used this exact
// revision. Future price changes must add a revision rather than edit this one.
const rates={yag:[980,1],fren:[2100,3],zincir:[1650,2],lastik:[5800,3],
  akü:[1850,1],sinyal:[900,1],masa:[9800,8],motor:[15400,12],sanziman:[11200,10]};
const tiers={oem:[1,1,180,.015],aftermarket:[.68,1.05,90,.065],used:[.42,1.2,30,.14]};
export function historicalQuote(j){
  const q=j.quote;
  if(q.tariff!==undefined&&q.tariff!==1)return false;
  let total=0,hours=0;
  for(const l of q.lines){
    if(!Object.hasOwn(rates,l.code)||!Object.hasOwn(tiers,l.tier))return false;
    if(l.tier==='used'&&!['motor','sanziman','sinyal'].includes(l.code))return false;
    const [cost,time]=rates[l.code],[price,work,warranty,risk]=tiers[l.tier];
    if(l.cost!==Math.round(cost*price)*100||l.hours!==time*work||l.warranty!==warranty||l.risk!==risk)return false;
    total+=l.cost;hours+=l.hours;
  }
  return total===q.cost&&hours===q.hours&&q.amount===Math.max(total,Math.round((total*1.15+hours*350*145)*(j.markup??1)));
}

// The order ID is the key. Bind the independent receipt to the beneficiary,
// delivery day and amount. This detects inconsistency, not a forged whole file.
export const receipt=j=>[j.customerId,j.deliveredDay,j.quote.amount].join('|');
export function chunkProof(chunk){
  const jobs=chunk.serviceJobs??[];
  const rows=chunk.ledger.filter(r=>r.category?.startsWith('service_')||r.category==='wages');
  const totals=[0,0,0,0];
  const categories=['service_parts','service_income','service_warranty','service_refund'];
  let count=0;
  for(const row of rows){
    const i=categories.indexOf(row.category);
    if(i>=0){count++;totals[i]+=row.cents;}
  }
  return [chunk.id,jobs.length,count,...totals,checksumString(JSON.stringify([jobs,rows]))];
}
