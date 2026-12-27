// A4.2 sandbox terms. An explicit production list, never a rollover of used models.
import {catalog,paintOptions,specsFor} from './bikes.mjs?v=0.27-34';
import {gameTime,HOUR_MS,DAY_MS} from './clock.mjs?v=0.27-34';
const production=new Set(`bajaj-pulsar-ns200 yamaha-delight125 yamaha-mt25 yamaha-r25 yamaha-mt07 yamaha-mt09 honda-pcx125 honda-forza250 bajaj-dominar400 kawasaki-z900 rks-arome125 yamaha-mt125 yamaha-mt03 yamaha-mt10 yamaha-r125 yamaha-r7 honda-cb125r honda-cbr600rr kawasaki-zx6r bmw-r1300gs ducati-diavel ktm-duke990 cfmoto-250nk cfmoto-250sr cfmoto-450nk cfmoto-450sr cfmoto-675srr cfmoto-800nk triumph-street-triple765 rks-freccia150 kuba-bluebird125 royal-enfield-himalayan450`.split(' '));
const year=2025;
const products=catalog.filter(m=>production.has(m.id)&&m.firstYear<=year&&m.lastYear>=year).map(m=>({
  modelId:m.id,brandId:m.brand,name:m.name,year,colors:paintOptions(m,year),
  ...specsFor({name:m.name,year}),unit:Math.round(m.value*.9),retail:m.value,limit:6
})).filter(p=>p.colors.length);
const byId=new Map(products.map(p=>[p.modelId,p]));
export const factoryTime=s=>gameTime(s.day,s.clock?.offset);
export const orderStates=['Sipariş oluşturuldu','Ödeme onaylandı','Fabrikada hazırlanıyor','Sevkiyatta','Şubeye ulaştı','Teslimat öncesi kontrol bekliyor'];
const milestones=[2,12,48,50].map(t=>t*HOUR_MS);
export const orderStep=(o,time)=>o.cancelledAt!=null?-1:o.paidAt==null?0:1+milestones.filter(t=>time>=o.paidAt+t).length;
export const orders=b=>b.factoryOrders??[];
export const held=b=>orders(b).reduce((n,o)=>n+(o.cancelledAt==null&&o.arrivedAt==null?o.qty:0),0);
export const advances=b=>orders(b).reduce((n,o)=>n+(o.paidAt!=null&&o.arrivedAt==null?o.unit*o.qty:0),0);
export function nextFactoryEvent(b,now){
  let due=Infinity;
  for(const o of orders(b))if(o.paidAt!=null){
    const t=milestones.find(t=>o.paidAt+t>now);
    if(t)due=Math.min(due,o.paidAt+t);
  }
  return due;
}
const active=(b,brand)=>b.dealer?.contracts.find(c=>c.brandId===brand&&c.status==='active');
export function remainingStock(state,p){
  let left=p.limit;
  for(const b of state.branches)for(const o of orders(b))if(o.modelId===p.modelId&&o.cancelledAt==null)left-=o.qty;
  return left;
}
export function factoryCatalog(state,b,brand){
  if(!active(b,brand))return [];
  return products.filter(p=>p.brandId===brand).map(p=>({...p,remaining:remainingStock(state,p)}));
}
function check(ok,message='Fabrika sipariş kaydı tutarsız.'){if(!ok)throw Error(message);}
const number=(b,index)=>'F'+b.id+'-'+String(index+1).padStart(4,'0');
const label=o=>'Fabrika alımı · '+o.id;
export function factoryCommand(b,type,fields){
  return {...fields,type,branchId:b.id,revision:b.dealer?.revision,sequence:orders(b).length};
}
export function factoryAction(s,b,c,pay,free){
  check(c&&c.branchId===b.id&&b.dealer&&c.revision===b.dealer.revision&&c.sequence===orders(b).length,'İşlem güncel değil. Siparişleri yenile.');
  const list=orders(b).slice(),time=factoryTime(s);
  const index=list.findIndex(o=>o.id===c.id);
  const old=list[index];
  const creating=c.type==='create';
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
    check(s.cash-(s.depositLiabilities??0)>=p.unit*qty,'Serbest nakit yetersiz.');
    if(creating){
      check(qty<=free,'Şube ve depo kapasitesi yetersiz.');
      check(qty<=remainingStock(s,p),'Fabrika stoğu yetersiz.');
      list.push({id:number(b,list.length),contractId:contract.contractId,brandId:p.brandId,modelId,year,color,qty,unit:p.unit,createdAt:time});
    }else{
      check(old.unit===p.unit&&c.total===old.unit*qty,'Fiyat değişti. Yeniden onayla.');
      pay(old.unit*qty,label(old),b,false,{category:'purchase',model:p.name,factoryId:old.id});
      list[index]={...old,paidAt:time};
    }
  }
  b.factoryOrders=list;
  return {state:s,message:creating?'Stok yeri ayrıldı. Ödeme bekleniyor.':c.type==='pay'?'Nakit ödeme onaylandı.':'Rezervasyon iptal edildi.'};
}
export function receiveFactory(b,time,capacity){
  let count=0;
  if(!orders(b).some(o=>o.paidAt!=null&&o.arrivedAt==null&&time>=o.paidAt+milestones[2]))return 0;
  const taken=new Set(b.garage.map(v=>v.slot));
  b.factoryOrders=orders(b).map(o=>{
    if(o.paidAt==null||o.arrivedAt!=null||time<o.paidAt+milestones[2])return o;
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
    return {...o,arrivedAt:o.paidAt+milestones[2]};
  });
  return count;
}
// Reconcile inventory, reserved quantities and one purchase receipt across active and archived rows.
export function factoryAudit(s){
  const due=new Map(),now=factoryTime(s),stock=new Map();
  for(const b of s.branches){
    const bikes=new Map(b.garage.filter(v=>v.stage==='pdi'||v.factoryId!==undefined||/^F\d+-\d+:/.test(v.id)).map(v=>[v.id,v]));
    check(Array.isArray(orders(b))&&(!orders(b).length||b.dealer));
    for(const [index,o] of orders(b).entries()){
      const p=byId.get(o.modelId);
      check(p&&o.id===number(b,index)&&o.brandId===p.brandId&&o.year===year&&p.colors.some(c=>c.hex===o.color)
        &&Number.isSafeInteger(o.qty)&&o.qty>=1&&o.qty<=p.limit&&o.unit===p.unit);
      const rev=Number(o.contractId?.split(':')[2]);
      check(Number.isSafeInteger(rev)&&rev>=1&&rev+2<=b.dealer.revision&&o.contractId==='dealer:'+b.id+':'+rev
        &&b.dealer.contracts.some(c=>c.brandId===o.brandId&&Number(c.contractId.split(':')[2])>=rev));
      check(Number.isSafeInteger(o.createdAt)&&o.createdAt>=0&&o.createdAt<=now);
      for(const t of [o.paidAt,o.cancelledAt,o.arrivedAt])check(t===undefined||Number.isSafeInteger(t)&&t>=o.createdAt&&t<=now);
      if(o.cancelledAt!=null){check(o.paidAt==null&&o.arrivedAt==null);continue;}
      stock.set(p.modelId,(stock.get(p.modelId)??0)+o.qty);
      check(stock.get(p.modelId)<=p.limit);
      if(o.paidAt==null){check(o.arrivedAt==null);continue;}
      due.set(o.id,{branchId:b.id,day:1+Math.floor(o.paidAt/DAY_MS),model:p.name,amount:o.unit*o.qty,label:label(o)});
      const arrival=o.paidAt+milestones[2];
      check(o.arrivedAt===(now>=arrival?arrival:undefined));
      if(o.arrivedAt!=null)for(let i=0;i<o.qty;i++){
        const v=bikes.get(o.id+':'+i);
        check(v&&v.factoryId===o.id&&v.stage==='pdi'&&v.name===p.name&&v.year===year&&v.color===o.color&&v.km===0&&v.spent===o.unit&&v.price===o.unit);
        bikes.delete(v.id);
      }
    }
    check(!bikes.size);
  }
  return {entry(r){
    if(r.factoryId===undefined&&!r.label?.startsWith('Fabrika alımı · '))return;
    const e=due.get(r.factoryId);
    check(e&&r.category==='purchase'&&r.kind==='expense'&&Object.keys(e).every(k=>e[k]===r[k]));
    due.delete(r.factoryId);
  },finish(){check(!due.size);}};
}
