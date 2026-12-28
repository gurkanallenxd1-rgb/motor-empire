// A4.3 provisional game calibration. Never an OEM quote.
// tier, base gross margin %, units, hours, credit (thousand TL), monthly volume, fee per 30 days (bp)
const rows={
  Kuba:[1,8,12,24,180,6,230],RKS:[1,8.5,11,26,200,6,220],Mondial:[1,8,10,28,190,5,225],
  TVS:[1,9,9,36,240,5,210],Bajaj:[1,9.5,8,38,300,4,205],CFMoto:[2,10,8,44,470,4,200],
  Benelli:[2,10.5,6,54,400,3,215],Honda:[2,8.5,9,40,620,5,175],Yamaha:[2,9,6,48,600,4,180],
  Suzuki:[2,10,6,56,550,3,190],'Royal Enfield':[2,11,5,62,440,3,205],Vespa:[2,11.5,5,58,480,3,195],
  Kawasaki:[3,10.5,5,60,880,3,185],KTM:[3,11,5,64,850,3,195],Aprilia:[3,12,4,70,800,2,210],
  Triumph:[3,12.5,4,76,980,2,190],BMW:[4,12,4,80,1500,2,160],Ducati:[4,14,3,96,1700,1,180],
  'Harley-Davidson':[4,13.5,3,90,1600,1,175]
};
export function profile(brand){
  const [tier,margin,stock,hours,k,monthly,bp]=rows[brand];
  return {tier,margin,stock,hours,credit:k*1000,monthly,annual:monthly*11,bp,
    capital:[0,75000,300000,750000,1500000][tier],security:k*100,
    reputation:[0,40,50,60,70][tier],service:Math.ceil(tier/2),staff:tier};
}
export function quote(m,cc){
  const p=profile(m.brand),band=cc<=150?-1:cc<=400?0:cc<=800?1:2;
  const margin=p.margin+band*.5,retail=Math.round(m.value*(1+band*.015));
  return {margin,retail,unit:Math.round(retail*(100-margin)/100),legacy:Math.round(m.value*.9),
    limit:p.stock-band,eta:p.hours+band*6};
}
export function terms(total,brand,term=0){
  if(![0,30,60,90].includes(term))throw Error('Vade geçersiz.');
  const principal=term?Math.floor(total*.7):0;
  const fee=Math.round(principal*profile(brand).bp*term/300000);
  return {principal,fee,down:total-principal};
}
export function balance(o,day){
  const t=terms(o.unit*o.qty,o.brandId,o.term);
  const due=o.payDay+o.term;
  const late=Math.max(0,day-due);
  const penalty=Math.round(t.principal*Math.min(late,100)/1000);
  return {...t,due,late,penalty,total:t.principal+t.fee+penalty};
}
export function risk(s,brand){
  let debt=0,used=0,late=0,fees=0;
  for(const b of s.branches)for(const o of b.factoryOrders??[]){
    if(!o.term||o.paidAt==null||o.settledDay!=null)continue;
    const v=balance(o,s.day);
    debt+=v.total;fees+=v.fee+v.penalty;
    late=Math.max(late,v.late);
    if(o.brandId===brand)used+=v.total;
  }
  const room=brand&&!late?Math.max(0,Math.min(profile(brand).credit-used,2000000-s.debt-debt)):0;
  return {debt,fees,used,room,late};
}
export function review(s,b,brand,vm){
  const p=profile(brand),r=risk(s);
  const cash=s.cash-(s.depositLiabilities??0);
  const checks=[['Net nakit',Math.floor(cash-s.debt-r.debt),p.capital],['İtibar',s.trade.reputation,p.reputation],
    ['Showroom',vm.showroomLevel,p.tier],['Servis',vm.workshopLevel,p.service],['Personel',(b.workers??[]).filter(w=>!w.leaveUntil||w.leaveUntil<=s.day).length,p.staff],
    ['Teminat payı',Math.floor(cash-p.capital),p.security]];
  const missing=checks.filter(([,a,n])=>a<n).map(([name])=>name);
  if(r.late)missing.push('Vadesi geçmiş borç');
  return {criteria:checks.map(([name,a,n])=>name+' '+a+'/'+n).join(' · '),
    reason:missing.length?'Eksik koşullar · '+missing.join(', '):''};
}
// Volume and pre-settlement projection. Cash is posted only by settleBrands.
export function performanceFor(brand,day,sales,cleared){
  const p=profile(brand),seen=new Set();
  let month=0,year=0,revenue=0,annualRevenue=0;
  for(const sale of sales){
    if(sale.returnedDay!=null||sale.cancelledAt!=null||sale.brandId!==brand||sale.origin!=='factory'||!sale.factoryId||sale.day>day||
      !cleared.has(sale.vehicleId)||!sale.vehicleId.startsWith(sale.factoryId+':')||seen.has(sale.vehicleId))continue;
    seen.add(sale.vehicleId);
    if(Math.floor((sale.day-1)/30)===Math.floor((day-1)/30)){month++;revenue+=sale.price;}
    if(Math.floor((sale.day-1)/365)===Math.floor((day-1)/365)){year++;annualRevenue+=sale.price;}
  }
  return {month,year,score:Math.round(50*Math.min(1,month/p.monthly)+50*Math.min(1,year/p.annual)),
    bonus:Math.round((month>=p.monthly?revenue*.01:0)+(year>=p.annual?annualRevenue*.005:0)),
    support:month>=p.monthly?Math.round(revenue*.0025):0};
}
