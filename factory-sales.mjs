import {createBuyer,negotiate} from './trade.mjs?v=0.27-34';
import {economyQuote} from './economy.mjs?v=0.27-442';
import {modelOf} from './bikes.mjs?v=0.27-34';
import {gameTime} from './clock.mjs?v=0.27-34';
import {performanceFor} from './dealer-economy.mjs';

const requireSale=(ok,msg='Satış kaydı güncel değil. Görüşmeyi yenile.')=>{if(!ok)throw Error(msg);};
export const contractFor=(b,v)=>b.dealer?.contracts.find(c=>c.brandId===modelOf(v)?.brand&&c.status==='active');
export const deliveries=b=>(b.factoryOrders??[]).flatMap(o=>o.deliveries??[]);
export function brandResults(s,id){
  const sales=s.branches.flatMap(deliveries);
  return performanceFor(id,s.day,sales,new Set(sales.map(r=>r.vehicleId)));
}
export function saleCommand(b,v,type,price){
  return {type,price,rev:v.saleRev??0,branchId:b.id,revision:b.dealer.revision};
}
const validPrice=(v,n)=>Number.isSafeInteger(n)&&n>=Math.floor(v.value*.5)&&n<=Math.ceil(v.value*1.5);
export function checkDiscussion(v,day){
  const m=v.newBuyer;
  requireSale(Number.isSafeInteger(v.saleRev??0)&&(v.saleRev??0)>=0);
  if(m===undefined)return;
  requireSale(m&&v.pdi?.completedAt&&v.stage==='pdi'&&m.kind==='sale'&&v.saleRev>0&&
    m.id==='buyer:'+v.id+':'+m.day+':'+m.visit&&Number.isSafeInteger(m.visit)&&m.visit>0&&m.visit<=v.saleRev&&
    Number.isSafeInteger(m.day)&&m.day>=v.pdi.day&&m.day<=day&&typeof m.contract==='string'&&
    ['open','agreed','left'].includes(m.status)&&validPrice(v,m.anchor)&&validPrice(v,m.price)&&
    m.price<=m.limit&&m.limit<=m.anchor&&Number.isSafeInteger(m.limit)&&
    typeof m.profile?.name==='string'&&Number.isInteger(m.round)&&m.round>=0&&m.round<=3&&Number.isInteger(m.patience));
}
function buyer(s,b,v,ask,visit,contract){
  const model=modelOf(v);
  const {demand}=economyQuote(s.economy,model,v.year,b.province??34);
  const m=createBuyer({...v,ask},s.day,visit,s.trade.reputation,v.value,null,s.trade);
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
export const incomeLabel=v=>'Sıfır teslimat · '+v.id;
export function factorySale(s,b,v,c,record){
  requireSale(v?.factoryId&&v.stage==='pdi'&&v.pdi?.completedAt,'Teslimat öncesi kontroller tamamlanmalı.');
  const order=b.factoryOrders.find(o=>o.id===v.factoryId);
  requireSale(order?.arrivedAt!=null&&!order.deliveries?.some(d=>d.vehicleId===v.id));
  requireSale(c&&c.branchId===b.id&&c.rev===(v.saleRev??0)&&c.revision===b.dealer?.revision);
  const contract=contractFor(b,v);
  const rev=c.rev+1;
  const old=v.newBuyer;
  if(c.type==='cancel'){
    requireSale(old);
    delete v.newBuyer;v.saleRev=rev;
    return {state:s,message:'Görüşme kapandı. Araç stokta kaldı.'};
  }
  requireSale(contract&&contract.brandId===order.brandId,'Bu marka için aktif bayilik gerekli.');
  if(c.type==='meet'){
    requireSale(!old&&validPrice(v,c.price),'Fiyat tavsiyenin %50–150 aralığında olmalı.');
    v.newBuyer=buyer(s,b,v,c.price,rev,contract.contractId);
  }else{
    requireSale(old&&old.contract===contract.contractId);
    const m=structuredClone(old);
    if(c.type==='deliver'){
      requireSale(m.status==='agreed'&&c.price===m.price);
      checkDiscussion(v,s.day);
      const day=s.day,price=m.price,spent=v.spent,saleId='new:'+v.id;
      const sale={id:saleId,vehicleId:v.id,factoryId:order.id,origin:'factory',brandId:order.brandId,
        branchId:b.id,name:v.name,year:v.year,color:v.color,day,handedOverDay:day,price,spent,
        profit:price-spent,totalCollected:price,customer:m.profile.name,meetingId:m.id,contractId:m.contract};
      const proof={...sale,pdi:{...v.pdi},time:gameTime(day,s.clock?.offset)};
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
      requireSale(c.type==='counter'&&validPrice(v,c.price)&&c.price>m.price&&c.price<=m.anchor,'Karşı teklif müşteri teklifinden yüksek ve ilan fiyatını aşmayacak şekilde girilmeli.');
      negotiate(m,c.price);
      m.price=Math.min(m.price,m.limit);
    }
    v.newBuyer=m;
  }
  v.saleRev=rev;
  checkDiscussion(v,s.day);
  return {state:s,message:v.newBuyer.status==='agreed'?'Araç rezerve edildi. Teslimatta ödeme alınacak.':'Müşteri görüşmesi güncellendi.'};
}
