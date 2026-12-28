import {auditDemo,incomeLabel,checkDiscussion} from './factory-sales.mjs?v=0.27-45';
import {pdiPlan,pdiLabel} from './pdi.mjs?v=0.27-45';
import {quote,terms,risk,balance,profile} from './dealer-economy.mjs?v=0.27-45';
// A4.2 sandbox terms. An explicit production list, never a rollover of used models.
import {catalog,paintOptions,specsFor} from './bikes.mjs?v=0.27-34';
import {gameTime,HOUR_MS,DAY_MS} from './clock.mjs?v=0.27-34';
const production=new Set(`bajaj-pulsar-ns200 yamaha-delight125 yamaha-mt25 yamaha-r25 yamaha-mt07 yamaha-mt09 honda-pcx125 honda-forza250 bajaj-dominar400 kawasaki-z900 rks-arome125 yamaha-mt125 yamaha-mt03 yamaha-mt10 yamaha-r125 yamaha-r7 honda-cb125r honda-cbr600rr kawasaki-zx6r bmw-r1300gs ducati-diavel ktm-duke990 cfmoto-250nk cfmoto-250sr cfmoto-450nk cfmoto-450sr cfmoto-675srr cfmoto-800nk triumph-street-triple765 rks-freccia150 kuba-bluebird125 royal-enfield-himalayan450`.split(' '));
const year=2025;
const products=catalog.filter(m=>production.has(m.id)&&m.firstYear<=year&&m.lastYear>=year).map(m=>({
  modelId:m.id,brandId:m.brand,name:m.name,year,colors:paintOptions(m,year),
  ...specsFor({name:m.name,year}),...quote(m,specsFor({name:m.name,year}).cc)
})).filter(p=>p.colors.length);
const byId=new Map(products.map(p=>[p.modelId,p]));
export const factoryTime=s=>gameTime(s.day,s.clock?.offset);
export const orderStates=['Sipariş oluşturuldu','Ödeme onaylandı','Fabrikada hazırlanıyor','Sevkiyatta','Şubeye ulaştı','Teslimat öncesi kontrol bekliyor'];
const milestones=({eta=48})=>[2,12,eta,eta+2].map(t=>t*HOUR_MS);
export const orderStep=(o,time)=>o.cancelledAt!=null?-1:o.paidAt==null?0:1+milestones(o).filter(t=>time>=o.paidAt+t).length;
export const orders=b=>b.factoryOrders??[];
export const held=b=>orders(b).reduce((n,o)=>n+(o.cancelledAt==null&&o.arrivedAt==null?o.qty:0),0);
export const advances=b=>orders(b).reduce((n,o)=>n+(o.paidAt!=null&&o.arrivedAt==null?o.unit*o.qty:0),0);
export function nextFactoryEvent(b,now){
  let due=Infinity;
  for(const o of orders(b))if(o.paidAt!=null){
    const t=milestones(o).find(t=>o.paidAt+t>now);
    if(t)due=Math.min(due,o.paidAt+t);
  }
  return due;
}
const active=(b,brand)=>b.dealer?.contracts.find(c=>c.brandId===brand&&c.status==='active');
export function remainingStock(state,p){
  let left=p.limit;
  for(const b of state.branches)for(const o of orders(b))if(o.modelId===p.modelId&&o.cancelledAt==null)left-=o.qty;
  return Math.max(0,left);
}
export function factoryCatalog(state,b,brand){
  if(!active(b,brand))return [];
  return products.filter(p=>p.brandId===brand).map(p=>({...p,remaining:remainingStock(state,p)}));
}
function check(ok,message='Fabrika sipariş kaydı tutarsız.'){if(!ok)throw Error(message);}
const number=(b,index)=>'F'+b.id+'-'+String(index+1).padStart(4,'0');
const label=o=>'Fabrika alımı · '+o.id+(o.term?' · '+o.term+' gün':'');
export function factoryCommand(b,type,fields){
  return {...fields,type,branchId:b.id,revision:b.dealer?.revision,sequence:orders(b).length};
}
export function factoryAction(s,b,c,pay,free){
  check(c&&c.branchId===b.id&&b.dealer&&c.revision===b.dealer.revision&&c.sequence===orders(b).length,'İşlem güncel değil. Siparişleri yenile.');
  const list=orders(b).slice(),time=factoryTime(s);
  const index=list.findIndex(o=>o.id===c.id);
  const old=list[index];
  const creating=c.type==='create';
  if(c.type==='settle'){
    check(old?.term&&old.brandId===c.brandId&&old.paidAt!=null&&old.settledDay==null);
    const v=balance(old,s.day),model=byId.get(old.modelId).name;
    check(c.total===v.total&&s.cash-(s.depositLiabilities??0)>=v.total,'Güncel borcu ve nakdi kontrol et.');
    pay(v.principal,'Fabrika anapara · '+old.id,b,false,{category:'purchase',model,factoryId:old.id+':p'});
    pay(v.fee+v.penalty,'Fabrika faizi · '+old.id,b,false,{category:'interest',model,factoryId:old.id+':i'});
    list[index]={...old,settledDay:s.day};
    b.factoryOrders=list;
    return {state:s,message:'Fabrika borcu kapatıldı.'};
  }
  if(!creating)check(old&&old.paidAt==null&&old.cancelledAt==null&&old.brandId===c.brandId,'Bu sipariş artık değiştirilemez.');
  if(c.type==='cancel'){
    list[index]={...old,cancelledAt:time};
  }else{
    check(creating||c.type==='pay');
    const contract=active(b,c.brandId);
    check(contract&&(creating||contract.contractId===old.contractId),'Aktif sözleşme gerekli.');
    const {modelId,color,qty}=creating?c:old;
    const p=byId.get(modelId);
    check(p?.brandId===c.brandId&&p.colors.some(x=>x.hex===color)&&Number.isSafeInteger(qty)&&qty>0,'Model, renk veya adet geçersiz.');
    const term=creating?(c.term??0):(old.term??0);
    const v=terms((creating?p.unit:old.unit)*qty,p.brandId,term);
    const r=risk(s,p.brandId);
    check(!r.late&&v.principal+v.fee<=r.room,'Vade gecikmesi veya marka ve şirket risk limiti.');
    check(s.cash-(s.depositLiabilities??0)>=v.down,'Serbest nakit yetersiz.');
    if(creating){
      check(qty<=free,'Şube ve depo kapasitesi yetersiz.');
      check(qty<=remainingStock(s,p),'Fabrika stoğu yetersiz.');
      list.push({id:number(b,list.length),contractId:contract.contractId,brandId:p.brandId,modelId,year,color,qty,unit:p.unit,tariff:43,eta:p.eta,term,createdAt:time});
    }else{
      check(old.unit===(old.tariff?p.unit:p.legacy)&&c.total===old.unit*qty,'Fiyat değişti. Yeniden onayla.');
      pay(v.down,label(old),b,false,{category:'purchase',model:p.name,factoryId:old.id});
      list[index]={...old,paidAt:time,...(term?{payDay:s.day}:{})};
    }
  }
  b.factoryOrders=list;
  return {state:s,message:creating?'Stok yeri ayrıldı. Ödeme bekleniyor.':c.type==='pay'?'Sipariş ödemesi onaylandı.':'Rezervasyon iptal edildi.'};
}
export function receiveFactory(b,time,capacity){
  let count=0;
  if(!orders(b).some(o=>o.paidAt!=null&&o.arrivedAt==null&&time>=o.paidAt+milestones(o)[2]))return 0;
  const taken=new Set(b.garage.map(v=>v.slot));
  b.factoryOrders=orders(b).map(o=>{
    if(o.paidAt==null||o.arrivedAt!=null||time<o.paidAt+milestones(o)[2])return o;
    const p=byId.get(o.modelId);
    for(let i=0;i<o.qty;i++){
      let slot=0;while(taken.has(slot))slot++;
      check(slot<capacity);
      taken.add(slot);
      b.garage.push({id:o.id+':'+i,factoryId:o.id,name:p.name,year:o.year,km:0,color:o.color,
        colorName:p.colors.find(c=>c.hex===o.color).name,price:o.unit,spent:o.unit,value:p.retail,
        condition:100,stage:'pdi',slot,faults:[],damageHistory:[]});
      count++;
    }
    return {...o,arrivedAt:o.paidAt+milestones(o)[2]};
  });
  return count;
}
// Reconcile inventory, reserved quantities and one purchase receipt across active and archived rows.
export function factoryAudit(s){
  const sold=new Map(),due=new Map(),now=factoryTime(s),stock=new Map();
  for(const b of s.branches){
    const bikes=new Map(b.garage.filter(v=>v.stage==='pdi'||v.factoryId!==undefined||/^F\d+-\d+:/.test(v.id)).map(v=>[v.id,v]));
    check(Array.isArray(orders(b))&&(!orders(b).length||b.dealer));
    for(const [index,o] of orders(b).entries()){
      const p=byId.get(o.modelId);
      check(p&&o.id===number(b,index)&&o.brandId===p.brandId&&o.year===year&&p.colors.some(c=>c.hex===o.color)
        &&Number.isSafeInteger(o.qty)&&o.qty>=1&&o.qty<=(o.tariff?p.limit:6)&&o.unit===(o.tariff?p.unit:p.legacy));
      check(o.tariff===43?o.eta===p.eta&&[0,30,60,90].includes(o.term):o.tariff===undefined&&o.eta===undefined&&o.term===undefined);
      check(o.term&&o.paidAt!=null?o.payDay===1+Math.floor(o.paidAt/DAY_MS):o.payDay===undefined&&o.settledDay===undefined);
      const rev=Number(o.contractId?.split(':')[2]);
      check(Number.isSafeInteger(rev)&&rev>=1&&rev+2<=b.dealer.revision&&o.contractId==='dealer:'+b.id+':'+rev
        &&b.dealer.contracts.some(c=>c.brandId===o.brandId&&Number(c.contractId.split(':')[2])>=rev));
      check(Number.isSafeInteger(o.createdAt)&&o.createdAt>=0&&o.createdAt<=now);
      for(const t of [o.paidAt,o.cancelledAt,o.arrivedAt])check(t===undefined||Number.isSafeInteger(t)&&t>=o.createdAt&&t<=now);
      check(o.deliveries===undefined||Array.isArray(o.deliveries)&&o.arrivedAt!=null&&o.deliveries.length<=o.qty);
      if(o.cancelledAt!=null){check(o.paidAt==null&&o.arrivedAt==null);continue;}
      stock.set(p.modelId,(stock.get(p.modelId)??0)+o.qty);
      check(stock.get(p.modelId)<=(o.tariff?p.limit:Math.max(6,p.limit)));
      if(o.paidAt==null){check(o.arrivedAt==null);continue;}
      due.set(o.id,{branchId:b.id,day:1+Math.floor(o.paidAt/DAY_MS),model:p.name,amount:terms(o.unit*o.qty,o.brandId,o.term).down,label:label(o)});
      if(o.settledDay!==undefined){
        check(Number.isSafeInteger(o.settledDay)&&o.settledDay>=o.payDay&&o.settledDay<=s.day);
        const v=balance(o,o.settledDay),fields={branchId:b.id,day:o.settledDay,model:p.name};
        due.set(o.id+':p',{...fields,amount:v.principal,label:'Fabrika anapara · '+o.id});
        due.set(o.id+':i',{...fields,amount:v.fee+v.penalty,label:'Fabrika faizi · '+o.id,category:'interest'});
      }
      const arrival=o.paidAt+milestones(o)[2];
      check(o.arrivedAt===(now>=arrival?arrival:undefined));
      for(const d of o.deliveries??[])check(Array.from({length:o.qty},(_,i)=>o.id+':'+i).includes(d.vehicleId));
      if(o.arrivedAt!=null)for(let i=0;i<o.qty;i++){
        const id=o.id+':'+i;
        const receipts=(o.deliveries??[]).filter(d=>d.vehicleId===id);
        check(receipts.length<=1);
        if(receipts.length){
          const d=receipts[0],q=d.pdi,stub={id,name:p.name};
          const cost=pdiPlan(stub).cost;
          const used=d.origin==='used-demo';
          if(used){
            check(d.demo?.active===false&&d.rideCount===d.demo.history.length&&d.km>0&&d.contractId===null);
            Object.assign(stub,{demo:d.demo,km:d.km,condition:d.condition,pdi:q,value:p.retail});
            auditDemo(stub,b,d.time,due);
          }else check(d.origin==='factory'&&!d.demo);
          check(!bikes.has(id)&&d.id===(used?'used-demo:':'new:')+id&&d.branchId===b.id&&d.brandId===p.brandId&&
            d.factoryId===o.id&&d.name===p.name&&d.year===year&&d.color===o.color&&
            Number.isSafeInteger(d.time)&&d.time<=now&&d.day===1+Math.floor(d.time/DAY_MS)&&d.handedOverDay===d.day&&
            Number.isSafeInteger(q?.day)&&q.day>=1+Math.floor(arrival/DAY_MS)&&q.cost===cost&&Number.isSafeInteger(q.completedAt)&&
            q.completedAt>=Math.max(arrival,(q.day-1)*DAY_MS)&&q.completedAt<=d.time&&
            d.spent===o.unit+cost&&Number.isSafeInteger(d.price)&&d.price>0&&d.profit===d.price-d.spent&&d.totalCollected===d.price);
          due.set(id+':pdi',{branchId:b.id,day:q.day,amount:cost,model:p.name,label:pdiLabel(stub),category:'inspection'});
          due.set(d.id,{branchId:b.id,day:d.day,amount:d.price,model:p.name,label:incomeLabel(stub),kind:'income',category:'sale',saleId:d.id});
          if(d.returnedDay!==undefined){
            check(!used&&Number.isInteger(d.returnedDay)&&d.returnedDay>=d.day&&d.returnedDay<=Math.min(d.day+14,s.day));
            due.set('refund:'+id,{branchId:b.id,day:d.returnedDay,amount:d.price,model:p.name,label:'Sıfır satış iadesi · '+id,category:'refund',saleId:d.id});
          }
          sold.set(d.id,d);
          continue;
        }
        const v=bikes.get(id);
        check(v&&v.factoryId===o.id&&v.name===p.name&&v.year===year&&v.color===o.color&&v.price===o.unit);
        if(v.pdi===undefined)check(v.stage==='pdi'&&!v.internalJob&&v.spent===o.unit);
        else{
          const {cost,totalWork}=pdiPlan(v),q=v.pdi,j=v.internalJob;
          check(q&&q.cost===cost&&v.spent===o.unit+cost&&Number.isSafeInteger(q.day)&&q.day>=1+Math.floor(arrival/DAY_MS)&&q.day<=s.day);
          if(q.completedAt===undefined)check(v.stage==='internalRepair'&&j?.cost===cost&&j.prepaid===true&&j.totalWork===totalWork&&
            j.remaining>0&&j.remaining<=totalWork&&j.queuedDay===q.day);
          else check(v.stage==='pdi'&&!j&&Number.isSafeInteger(q.completedAt)&&q.completedAt>=Math.max(arrival,(q.day-1)*DAY_MS)&&q.completedAt<=now);
          due.set(v.id+':pdi',{branchId:b.id,day:q.day,amount:cost,model:v.name,label:pdiLabel(v),category:'inspection'});
        }
        checkDiscussion(v,s.day);
        auditDemo(v,b,now,due);
        bikes.delete(v.id);
      }
    }
    check(!bikes.size);
  }
  for(const brand of new Set(s.branches.flatMap(b=>orders(b).filter(o=>o.term).map(o=>o.brandId)))){
    let exposure=0;
    for(const b of s.branches)for(const o of orders(b))if(o.brandId===brand&&o.term&&o.paidAt!=null&&!o.settledDay){
      const v=terms(o.unit*o.qty,brand,o.term);exposure+=v.principal+v.fee;
    }
    check(exposure<=profile(brand).credit);
  }
  function sales(rows){
    for(const row of rows??[]){
      if(!['factory','used-demo'].includes(row.origin)&&!/^(new|used-demo):/.test(row.id))continue;
      const proof=sold.get(row.id);
      check(proof&&row.returnedDay===proof.returnedDay&&!row.settlementSplit&&Object.keys(proof).every(k=>k==='warranty'||k==='pdi'||k==='demo'||k==='time'||row[k]===proof[k]));
      sold.delete(row.id);
    }
  }
  sales(s.sales);
  return {sales,entry(r){
    if(r.factoryId===undefined&&!String(r.saleId).startsWith('used-demo:')&&!r.label?.startsWith('Sıfır teslimat · ')&&!String(r.saleId).startsWith('new:')&&!r.label?.startsWith('Fabrika ')&&!r.label?.startsWith('PDI · '))return;
    const e=due.get(r.factoryId);
    check(e&&r.category===(e.category??'purchase')&&r.kind===(e.kind??'expense')&&Object.keys(e).every(k=>e[k]===r[k]));
    due.delete(r.factoryId);
  },finish(){check(!due.size&&!sold.size);}};
}
