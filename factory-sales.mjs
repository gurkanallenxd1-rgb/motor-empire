import {rates,offer} from './incentives.mjs?v=0.27-45';
import {warrantyFor} from './manufacturer.mjs?v=0.27-45';
import {roadValue} from './damage.mjs?v=0.27-34';
import {createBuyer,negotiate} from './trade.mjs?v=0.27-34';
import {economyQuote} from './economy.mjs?v=0.27-45';
import {modelOf} from './bikes.mjs?v=0.27-34';
import {gameTime,HOUR_MS,DAY_MS} from './clock.mjs?v=0.27-34';
import {performanceFor,profile} from './dealer-economy.mjs?v=0.27-45';

const requireSale=(ok,msg='Satış kaydı güncel değil. Görüşmeyi yenile.')=>{if(!ok)throw Error(msg);};
// Authorize against the owning branch and original factory order. A replacement
// active agreement may sell old inventory, but cannot inherit an old negotiation.
export function salesContract(b,v){
  const order=b.factoryOrders?.find(o=>o.id===v.factoryId);
  const model=modelOf(v);
  const brand=order?.brandId??model?.brand;
  const index=Number(v.id.split(':').at(-1));
  if(!order||!model||model.id!==order.modelId||model.brand!==brand||v.year!==order.year||
    order.arrivedAt==null||order.cancelledAt!=null||!order.id.startsWith('F'+b.id+'-')||
    !Number.isSafeInteger(index)||index<0||index>=order.qty||v.id!==order.id+':'+index)
    return {brand,reason:'Araç, fabrika siparişi ve şube bilgileri eşleşmiyor.'};
  const dealer=b.dealer;
  const agreement=dealer?.contracts.find(c=>c.brandId===brand);
  if(!agreement)return {brand,reason:'Bu şubede bu marka için sözleşme bulunmuyor.'};
  if(dealer.branchId!==b.id||!agreement.contractId.startsWith('dealer:'+b.id+':'))
    return {brand,reason:'Bayilik sözleşmesi bu şubeye ait değil.'};
  return {brand,agreement,contract:agreement.status==='active'?agreement:undefined};
}
export const contractFor=(b,v)=>salesContract(b,v).contract;
export const deliveries=b=>(b.factoryOrders??[]).flatMap(o=>o.deliveries??[]);
export function brandResults(s,id){
  const sales=s.branches.flatMap(deliveries).filter(d=>!d.returnedDay&&!d.cancelledAt&&d.contractId&&d.pdi?.completedAt);
  return performanceFor(id,s.day,sales,new Set(sales.map(r=>r.vehicleId)));
}
export function saleCommand(b,v,type,price){
  return {type,price,rev:v.saleRev??0,branchId:b.id,revision:b.dealer.revision};
}
export const retiredDemo=v=>v.demo?.active===false&&!v.demo.ride&&!v.demo.request&&v.demo.history.length>0&&v.km>0;
export function usedQuote(s,b,v){
  const model=modelOf(v);
  const marketTerms=economyQuote(s.economy,model,v.year,b.province??34);
  const cleanBase=Math.round(model.value*(1+(v.year-model.lastYear)*.009));
  return {marketTerms,value:roadValue({...v,cleanBase,marketTerms})};
}
const usedPrice=n=>Number.isSafeInteger(n)&&n>0&&n<=999999999;
const validPrice=(v,n)=>Number.isSafeInteger(n)&&n>=Math.floor(v.value*.5)&&n<=Math.ceil(v.value*1.5);
export function checkDiscussion(v,day){
  const m=v.newBuyer;
  requireSale(Number.isSafeInteger(v.saleRev??0)&&(v.saleRev??0)>=0);
  if(m===undefined)return;
  const used=retiredDemo(v);
  requireSale(used?m?.used===true&&m.contract===null:!m?.used&&!v.demo);
  requireSale(m&&v.pdi?.completedAt&&v.stage==='pdi'&&m.kind==='sale'&&v.saleRev>0&&
    m.id==='buyer:'+v.id+':'+m.day+':'+m.visit&&Number.isSafeInteger(m.visit)&&m.visit>0&&m.visit<=v.saleRev&&
    Number.isSafeInteger(m.day)&&m.day>=v.pdi.day&&m.day<=day&&(used||typeof m.contract==='string')&&
    ['open','agreed','left'].includes(m.status)&&
    (used?usedPrice(m.anchor)&&usedPrice(m.price):validPrice(v,m.anchor)&&validPrice(v,m.price))&&
    m.price<=m.limit&&m.limit<=m.anchor&&Number.isSafeInteger(m.limit)&&
    typeof m.profile?.name==='string'&&Number.isInteger(m.round)&&m.round>=0&&m.round<=3&&Number.isInteger(m.patience));
}
function buyer(s,b,v,ask,visit,contract,visitor){
  const model=modelOf(v);
  const {demand}=economyQuote(s.economy,model,v.year,b.province??34);
  const m=createBuyer({...v,ask},s.day,visit,s.trade.reputation,v.value,null,s.trade);
  if(visitor)m.profile=visitor;
  // A new unit has a known condition. Keep the buyer's preferences and bargaining skill.
  const fit=m.profile.category===model.category ? .025 : 0;
  const budget=Math.round(v.value*Math.min(1.13,Math.max(.82,
    1+(demand-1)*.16+(s.trade.reputation-50)*.0014+fit+(m.profile.premium-1)*.3)));
  m.limit=Math.min(ask,budget);
  m.price=Math.min(ask,Math.round(budget*(.94-.006*m.profile.skill)));
  m.visit=visit;m.contract=contract;
  m.speech='Bu renk ve model için nakit teklifim var.';
  if(ask>budget*1.22){m.status='left';m.speech='İlan fiyatı bütçemi aşıyor.';}
  return m;
}
export const incomeLabel=v=>(v.demo?'İkinci el demo satışı · ':'Sıfır teslimat · ')+v.id;
export function factorySale(s,b,v,c,record,pay){
  requireSale(v?.factoryId&&v.stage==='pdi'&&v.pdi?.completedAt,'Teslimat öncesi kontroller tamamlanmalı.');
  const order=b.factoryOrders.find(o=>o.id===v.factoryId);
  requireSale(order?.arrivedAt!=null&&!order.deliveries?.some(d=>d.vehicleId===v.id));
  requireSale(c&&c.branchId===b.id&&c.rev===(v.saleRev??0)&&c.revision===b.dealer?.revision);
  const contract=contractFor(b,v);
  if(c.type?.startsWith('demo-'))return demoAction(s,b,v,c,pay,contract);
  const used=retiredDemo(v);
  requireSale(used||!v.demo&&!v.km,'Demo araç sıfır olarak satılamaz.');
  const rev=c.rev+1;
  const old=v.newBuyer;
  if(c.type==='cancel'){
    requireSale(old);
    delete v.newBuyer;v.saleRev=rev;
    return {state:s,message:'Görüşme kapandı. Araç stokta kaldı.'};
  }
  requireSale(used||contract&&contract.brandId===order.brandId,'Bu marka için aktif bayilik gerekli.');
  if(used&&c.type==='used-meet'){
    requireSale(!old&&usedPrice(c.price));
    const {value,marketTerms}=usedQuote(s,b,v);
    const m=createBuyer({...v,marketTerms,ask:c.price},s.day,rev,s.trade.reputation,value,null,s.trade);
    v.newBuyer={...m,used:true,contract:null,visit:rev};
  }else if(!used&&c.type==='meet'){
    requireSale(!old&&validPrice(v,c.price),'Fiyat tavsiyenin %50–150 aralığında olmalı.');
    v.newBuyer=buyer(s,b,v,c.price,rev,contract.contractId);
  }else{
    requireSale(old&&(used?old.used:old.contract===contract.contractId));
    const m=structuredClone(old);
    if(c.type==='deliver'||c.type==='campaign'){
      requireSale(m.status==='agreed'&&c.price===m.price);
      checkDiscussion(v,s.day);
      const promo=c.type==='campaign'&&!used?offer(s,v,m.price):null;
      if(c.type==='campaign')requireSale(promo&&promo.campaign===c.campaign&&promo.price===c.net,'Kampanya koşulları değişti.');
      const day=s.day,price=promo?.price??m.price,spent=v.spent,saleId=(used?'used-demo:':'new:')+v.id;
      const sale={id:saleId,vehicleId:v.id,factoryId:order.id,origin:used?'used-demo':'factory',brandId:order.brandId,
        branchId:b.id,name:v.name,year:v.year,color:v.color,day,handedOverDay:day,price,spent,
        profit:price-spent,totalCollected:price,customer:m.profile.name,meetingId:m.id,contractId:m.contract};
      if(!used)Object.assign(sale,{monthlyBP:contract.monthlyBP??rates.monthlyBP,annualBP:contract.annualBP??rates.annualBP},promo);
      if(used)Object.assign(sale,{km:v.km,condition:v.condition,colorName:v.colorName,rideCount:v.demo.history.length});
      const proof={...sale,...(used?{demo:structuredClone(v.demo)}:{warranty:warrantyFor(sale)}),pdi:{...v.pdi},time:gameTime(day,s.clock?.offset)};
      b.factoryOrders=b.factoryOrders.map(o=>o===order?{...o,deliveries:[...(o.deliveries??[]),proof]}:o);
      b.garage.splice(b.garage.indexOf(v),1);
      s.cash=Math.round((s.cash+price)*100)/100;
      record('income',price,incomeLabel(v),b,{category:'sale',model:v.name,saleId,factoryId:saleId});
      s.sales.unshift(sale);
      return {state:s,message:v.name+' teslim edildi. Tahsilat '+price.toLocaleString('tr-TR')+' TL.'};
    }
    requireSale(m.status==='open');
    if(c.type==='accept'){
      requireSale(c.price===m.price);
      m.status='agreed';
    }else{
      requireSale(c.type==='counter'&&(used?usedPrice(c.price):validPrice(v,c.price))&&c.price>m.price&&c.price<=m.anchor,'Karşı teklif müşteri teklifinden yüksek ve ilan fiyatını aşmayacak şekilde girilmeli.');
      negotiate(m,c.price);
      m.price=Math.min(m.price,m.limit);
    }
    v.newBuyer=m;
  }
  v.saleRev=rev;
  checkDiscussion(v,s.day);
  return {state:s,message:v.newBuyer.status==='agreed'?'Araç rezerve edildi. Teslimatta ödeme alınacak.':'Müşteri görüşmesi güncellendi.'};
}

// Demo history stays on the original factory unit, including after retirement.
export function demoPlan(v){
  const {brand,cc}=modelOf(v);
  const premium=profile(brand).tier>=3||v.value>=300000;
  const minutes=premium?60:30,km=premium?24:12;
  const fuel=Math.ceil(km*Math.min(8,2+cc*.005))/100;
  return {minutes,km,fuel,premium,cost:Math.ceil(fuel*50+km*1.5)};
}
export const demoTwin=(b,v)=>b.garage.find(x=>x!==v&&x.name===v.name&&x.year===v.year&&
  x.pdi?.completedAt&&!x.demo&&!x.newBuyer&&!x.km);
const demoLabel=v=>'Test sürüşü · '+v.id;
const wear=km=>100-Math.min(75,Math.ceil(km/500));
function interest(request,rode,premium){
  let n=17;
  for(const ch of request.id+request.name)n=(Math.imul(n,31)+ch.charCodeAt(0))>>>0;
  return n%100<(rode?(premium?85:74):(premium?12:43))?'lead':'left';
}
function demoAction(s,b,v,c,pay,contract){
  const d=v.demo?{...v.demo}:{active:false,history:[],fuelUsed:0};
  const r=d.request,plan=demoPlan(v);
  requireSale(!v.newBuyer&&!d.ride);
  if(c.type==='demo-off'){
    requireSale(d.active&&!r);
    d.active=false;
  }else if(c.type==='demo-close'){
    requireSale(r);
    delete d.request;
  }else{
    requireSale(contract,'Aktif bayilik gerekli.');
    if(c.type==='demo-on'){
      requireSale(!d.active);
      d.active=true;
    }else{
      requireSale(d.active);
      if(c.type==='demo-request'){
        requireSale(!r);
        const m=buyer(s,b,v,v.value,c.rev+1,contract.contractId);
        d.request={id:m.id,name:m.profile.name,contract:m.contract,status:'pending',profile:m.profile};
      }else{
        requireSale(r&&r.contract===contract.contractId);
        if(c.type==='demo-follow'){
          const x=demoTwin(b,v);
          requireSale(r.status==='lead'&&x&&x.id===c.price);
          x.saleRev=(x.saleRev??0)+1;
          x.newBuyer=buyer(s,b,x,x.value,x.saleRev,r.contract,r.profile);
          checkDiscussion(x,s.day);
          delete d.request;
        }else{
          requireSale(r.status==='pending');
          if(c.type==='demo-reject')d.request={...r,status:interest(r,false,plan.premium)};
          else{
            requireSale(c.type==='demo-start');
            const start=gameTime(s.day,s.clock?.offset);
            requireSale(s.cash-(s.depositLiabilities??0)>=plan.cost,"Yetersiz serbest nakit.");
            const id=v.id+':demo:'+d.history.length;
            pay(plan.cost,demoLabel(v),b,false,{category:'demo',factoryId:id,model:v.name});
            d.ride={start,end:start+plan.minutes*HOUR_MS/60,name:r.name,id:r.id};
          }
        }
      }
    }
  }
  v.saleRev=c.rev+1;
  if(!d.active&&!d.history.length)delete v.demo;
  else v.demo=d;
  return {state:s,message:d.ride?'Test sürüşü başladı.':'Demo kaydı güncellendi.'};
}
export function returnDemos(s,now){
  let count=0;
  for(const b of s.branches)for(const v of b.garage){
    const d=v.demo,r=d?.ride;
    if(!r||now<r.end)continue;
    const plan=demoPlan(v);
    v.km+=plan.km;
    count++;
    v.condition=wear(v.km);
    v.demo={active:true,history:[...d.history,r],fuelUsed:Math.round((d.fuelUsed+plan.fuel)*100)/100,
      request:{...d.request,status:interest(d.request,true,plan.premium)}};
    v.saleRev++;
  }
  return count;
}
export function auditDemo(v,b,now,due){
  const d=v.demo;
  if(d===undefined)return requireSale(v.km===0);
  requireSale(v.pdi?.completedAt&&(!v.newBuyer||retiredDemo(v)&&v.newBuyer.used)&&typeof d?.active==='boolean'&&Array.isArray(d.history)&&
    (d.active||d.history.length&&!d.request&&!d.ride));
  const p=demoPlan(v),q=d.request;
  requireSale(v.km===d.history.length*p.km&&v.condition===wear(v.km)&&
    d.fuelUsed===Math.round(d.history.length*p.fuel*100)/100);
  if(q)requireSale(['pending','left','lead'].includes(q.status)&&typeof q.name==='string'&&q.profile?.name===q.name&&
    typeof q.contract==='string'&&typeof q.id==='string');
  if(d.ride)requireSale(q?.status==='pending'&&q.id===d.ride.id&&q.name===d.ride.name&&d.ride.end>now);
  let last=v.pdi.completedAt;
  const ids=new Set();
  for(const [i,r] of [...d.history,...(d.ride?[d.ride]:[])].entries()){
    requireSale(Number.isSafeInteger(r.start)&&r.start>=last&&r.start<=now&&r.end===r.start+p.minutes*HOUR_MS/60&&
      (r===d.ride||r.end<=now)&&typeof r.name==='string'&&!ids.has(r.id));
    ids.add(r.id);last=r.end;
    due.set(v.id+':demo:'+i,{branchId:b.id,day:1+Math.floor(r.start/DAY_MS),amount:p.cost,model:v.name,label:demoLabel(v),category:'demo'});
  }
}
