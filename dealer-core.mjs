import {rates} from './incentives.mjs?v=0.27-45';
import {pdiStatus} from './pdi.mjs?v=0.27-45';
import {risk,review} from './dealer-economy.mjs?v=0.27-45';
// A3.4 test tariff, cumulative TL. No factory credit or brand pricing.
import {held} from './factory.mjs?v=0.27-45';
import {catalog,modelOf} from './bikes.mjs?v=0.27-34';
import {BRANCH_TIERS,workshopLevel} from './business.mjs?v=0.27-45';

export const dealerBrands=Object.freeze([...new Set(catalog.map(m=>m.brand))].sort());
const prices={showroom:[null,0,100000,300000,750000,1500000],warehouse:[0,150000,350000,800000,1800000,4000000]};
const storage=[0,5,10,20,40,80], display=[0,2,4,6,10,16], delivery=[0,0,1,1,2,2];
const zones=[null,[1,1],[1,2],[2,3],[3,4],[4,6]];
const transitions={
  eligible:{apply:'submitted'},submitted:{approve:'approved',reject:'rejected'},
  rejected:{apply:'submitted'},approved:{activate:'active',terminate:'terminated'},
  active:{suspend:'suspended',terminate:'terminated',expire:'expired'},
  suspended:{resume:'active',terminate:'terminated',expire:'expired'},
  expired:{apply:'submitted'},terminated:{apply:'submitted'}
};
export const statusNames=Object.freeze({eligible:'Başvurulabilir',submitted:'İncelemede',approved:'Onaylandı',active:'Aktif',
  rejected:'Reddedildi',suspended:'Askıda',terminated:'Feshedildi',expired:'Süresi doldu'});
const requireValid=(ok,reason='Bayilik kaydı tutarsız.')=>{if(!ok)throw Error(reason);};
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
// Legacy saves are projected lazily. Reading a branch never charges or rewrites it.
function data(b){
  return b.dealer??{schema:1,branchId:b.id,revision:0,showroom:1,warehouse:0,contracts:[],reservations:[],investments:[]};
}
export const baseStock=b=>b.tier===undefined?[0,2,4,6,10][b.level]:BRANCH_TIERS[b.tier].capacity;
const branchLevel=b=>b.tier===undefined?BRANCH_TIERS.filter(t=>t.capacity<=baseStock(b)).length:b.tier+1;
export const stockCapacity=b=>baseStock(b)+storage[data(b).warehouse];
export const usedSlots=b=>b.garage.length+data(b).reservations.length+held(b);
export const dealerInvestment=b=>prices.showroom[data(b).showroom]+prices.warehouse[data(b).warehouse];
const opId=(b,n)=>'dealer:'+b.id+':'+n;
export function getInvestmentQuote(b,assetType){
  requireValid(['showroom','warehouse'].includes(assetType));
  const d=data(b),targetLevel=d[assetType]+1;
  if(targetLevel>5)return null;
  return Object.freeze({assetType,targetLevel,eligible:assetType==='showroom'||targetLevel<=branchLevel(b),
    amountCents:(prices[assetType][targetLevel]-prices[assetType][targetLevel-1])*100,
    quoteId:[opId(b,d.revision+1),assetType,targetLevel,'test1'].join(':')});
}
function freeze(x){
  if(x&&typeof x==='object'){for(const v of Object.values(x))freeze(v);Object.freeze(x);}
  return x;
}
export function getShowroomSnapshot(b){
  const d=data(b),s=d.showroom;
  const vehicles=b.garage.map(v=>({vehicleId:v.id,modelId:modelOf(v)?.id??null,brandId:modelOf(v)?.brand??null,modelYear:v.year,color:v.color,name:v.name,
    ownerType:'company',branchId:b.id,slotId:v.slot,stage:v.stage,pdiStatus:pdiStatus(v),location:v.demo?.ride?'riding':v.stage==='pdi'&&!v.pdi?.completedAt?'delivery':v.stage==='shipping'?'shipping':
      v.stage==='rented'?'rented':v.stage==='riding'?'riding':['internalRepair','internalInspection'].includes(v.stage)?'workshop':v.slot>=baseStock(b)?'warehouse':'garage'}));
  const show=vehicles.filter(v=>v.location==='garage').sort((a,b)=>a.slotId-b.slotId);
  return freeze({schemaVersion:1,branchId:b.id,revision:d.revision,branchTier:branchLevel(b),
    brandZones:Array.from({length:zones[s][1]},(_,i)=>({zoneId:b.id+':zone:'+i,brandId:null})),
    investmentQuotes:['showroom','warehouse'].map(key=>getInvestmentQuote(b,key)).filter(Boolean),
    showroomLevel:s,warehouseLevel:d.warehouse,workshopLevel:workshopLevel(b),
    baseStockCapacity:baseStock(b),extraStockCapacity:storage[d.warehouse],totalStockCapacity:stockCapacity(b),
    occupiedStock:b.garage.length,incomingReservations:d.reservations.length+held(b),availableStockSlots:stockCapacity(b)-usedSlots(b),
    displayCapacity:display[s],deliveryCapacity:delivery[s],brandZoneRange:[...zones[s]],vehicles,
    displaySlots:Array.from({length:display[s]},(_,i)=>show[i]?.vehicleId??null),
    deliverySlots:Array.from({length:delivery[s]},(_,i)=>vehicles.filter(v=>v.location==='delivery')[i]?.vehicleId??null),reservations:[...d.reservations],
    contracts:dealerBrands.map(brandId=>{
      const c=d.contracts.find(x=>x.brandId===brandId);
      const status=c?.status??'eligible';
      return {brandId,reason:c?.reason,contractId:c?.contractId??null,status,allowedActions:Object.keys(transitions[status])};
    })});
}
export function dealerCommand(b,action,fields={}){
  const expectedRevision=data(b).revision;
  return Object.freeze({...fields,branchId:b.id,action,expectedRevision,commandId:opId(b,expectedRevision+1)});
}
const manual=Symbol.for('motor-empire.fixture');
export const testDealerCommand=(...args)=>({...dealerCommand(...args),[manual]:true});
export function careerDealer(s,b,c,pay){
  if(c[manual]||['invest','reserve','release'].includes(c.action))return applyDealer(s,b,c,pay);
  const {action,brandId}=c;
  requireValid(dealerBrands.includes(brandId)&&['request','restore','terminate','evaluate','accept'].includes(action));
  const {reason}=review(s,b,brandId,getShowroomSnapshot(b));
  const run=a=>applyDealer(s,b,dealerCommand(b,a,{brandId}),pay);
  let event;
  if(action==='terminate')event=applyDealer(s,b,c,pay);
  else if(action==='restore'||action==='accept'){
    requireValid(!reason,reason);
    event=applyDealer(s,b,{...c,action:action==='restore'?'resume':'activate'},pay);
  }else{
    if(action==='request')applyDealer(s,b,{...c,action:'apply'},pay);
    else requireValid(c.expectedRevision===data(b).revision&&c.commandId===opId(b,data(b).revision+1)&&c.branchId===b.id);
    event=run(reason?'reject':'approve');
    if(!reason)event=run('activate');
  }
  b.dealer.contracts.at(-1).reason=action==='terminate'?'Bayi talebiyle feshedildi.':reason||'Tüm başvuru koşulları sağlandı.';
  return event;
}
export function monitorDealer(s){
  if(!risk(s).late)return;
  for(const b of s.branches)for(const c of data(b).contracts){
    const late=Math.max(0,...(b.factoryOrders??[]).filter(o=>o.brandId===c.brandId&&o.term&&o.paidAt!=null&&!o.settledDay).map(o=>s.day-o.payDay-o.term));
    if(!late||!['active','suspended'].includes(c.status)||c.status==='suspended'&&late<31)continue;
    applyDealer(s,b,dealerCommand(b,late>=31?'terminate':'suspend',{brandId:c.brandId}));
    b.dealer.contracts.at(-1).reason=late>=31?'Fabrika borcu 30 günden fazla gecikti.':'Fabrika borcunun vadesi geçti.';
  }
}
export function applyDealer(state,b,c,pay){
  const old=data(b);
  requireValid(Number.isSafeInteger(old.revision+1)&&typeof c?.action==='string');
  requireValid(c&&c.branchId===b.id&&c.expectedRevision===old.revision&&c.commandId===opId(b,old.revision+1),
    'İşlem daha önce işlendi veya şube değişti.');
  const d={...old,revision:old.revision+1},operationId=c.commandId;
  const event={operationId,branchId:b.id,revision:d.revision,day:state.day};
  if(c.action==='invest'){
    const q=getInvestmentQuote(b,c.assetType);
    requireValid(q?.eligible&&q.quoteId===c.quoteId&&q.targetLevel===c.targetLevel,'Yatırım teklifi geçersiz veya şube yetersiz.');
    const cost=q.amountCents/100;
    requireValid(Math.round((state.cash-(state.depositLiabilities??0))*100)>=q.amountCents,'Yeterli serbest nakit yok.');
    const label=c.assetType==='showroom'?'Showroom':'Depo';
    pay(cost,label+' yatırımı '+q.targetLevel,b,false,{category:'investment',dealerOp:operationId});
    d[c.assetType]=q.targetLevel;
    d.investments=[...old.investments,{revision:d.revision,day:state.day,assetType:q.assetType,targetLevel:q.targetLevel}];
    event.type=c.assetType==='showroom'?'SHOWROOM_UPGRADED':'WAREHOUSE_UPDATED';
    event.amountCents=q.amountCents;
  }else if(c.action==='reserve'){
    requireValid(usedSlots(b)<stockCapacity(b),'Stok kapasitesi dolu.');
    d.reservations=[...old.reservations,operationId];
    event.type='CAPACITY_RESERVED';event.reservationId=operationId;
  }else if(c.action==='release'||c.action==='consume'){
    requireValid(old.reservations.includes(c.reservationId),'Rezervasyon bulunamadı.');
    d.reservations=old.reservations.filter(id=>id!==c.reservationId);
    event.type=c.action==='release'?'CAPACITY_RELEASED':'CAPACITY_CONSUMED';
    event.reservationId=c.reservationId;
  }else{
    requireValid(dealerBrands.includes(c.brandId),'Geçersiz marka.');
    const prev=old.contracts.find(x=>x.brandId===c.brandId);
    const allowed=transitions[prev?.status??'eligible'];
    requireValid(Object.hasOwn(allowed,c.action),'Geçersiz sözleşme geçişi.');
    const status=allowed[c.action],contractId=c.action==='apply'?operationId:prev.contractId;
    const contract={brandId:c.brandId,contractId,status,day:state.day,lastRevision:d.revision,...rates};
    d.contracts=[...old.contracts.filter(x=>x!==prev),contract];
    Object.assign(event,{brandId:c.brandId,contractId,status,type:['expired','terminated'].includes(status)
      ?'DEALERSHIP_ENDED':'DEALERSHIP_STATUS_CHANGED'});
  }
  b.dealer=d;
  validateDealer(b,state.day);
  return freeze({...event,eventId:operationId+':0',schemaVersion:1});
}
export function validateDealer(b,day){
  if(b.dealer===undefined)return;
  const d=b.dealer;
  requireValid(d?.schema===1&&d.branchId===b.id&&integer(d.revision,1,Number.MAX_SAFE_INTEGER)&&integer(d.showroom,1,5)
    &&integer(d.warehouse,0,branchLevel(b))&&Array.isArray(d.reservations)&&Array.isArray(d.contracts)
    &&Array.isArray(d.investments)&&usedSlots(b)<=stockCapacity(b));
  const ids=new Set(),brands=new Set();
  function claim(id){
    const n=Number(String(id).split(':')[2]);
    requireValid(integer(n,1,d.revision)&&id===opId(b,n)&&!ids.has(id));ids.add(id);
  }
  for(const id of d.reservations)claim(id);
  for(const c of d.contracts){
    requireValid(c.monthlyBP===undefined&&c.annualBP===undefined||c.monthlyBP===rates.monthlyBP&&c.annualBP===rates.annualBP);
    claim(c.contractId);
    const start=Number(c.contractId.split(':')[2]);
    const minSteps={submitted:0,rejected:1,approved:1,active:2,suspended:3,terminated:2,expired:3};
    requireValid(Object.hasOwn(minSteps,c.status)&&integer(c.lastRevision,start+minSteps[c.status],d.revision));
    if(c.status==='submitted')requireValid(start===c.lastRevision);
    else claim(opId(b,c.lastRevision));
    requireValid(typeof c.status==='string'&&dealerBrands.includes(c.brandId)&&!brands.has(c.brandId)&&integer(c.day,1,day)
      &&Object.hasOwn(transitions,c.status)&&c.status!=='eligible');
    brands.add(c.brandId);
  }
  const levels={showroom:1,warehouse:0};
  let prev=0,lastDay=1;
  for(const i of d.investments){
    requireValid(Object.hasOwn(levels,i.assetType)&&++levels[i.assetType]===i.targetLevel
      &&integer(i.day,lastDay,day)&&integer(i.revision,prev+1,d.revision));
    claim(opId(b,i.revision));prev=i.revision;lastDay=i.day;
  }
  requireValid(levels.showroom===d.showroom&&levels.warehouse===d.warehouse);
}
export function dealerAudit(state){
  const due=new Map();
  for(const b of state.branches){
    validateDealer(b,state.day);
    for(const i of b.dealer?.investments??[]){
      const p=prices[i.assetType];
      const label=(i.assetType==='showroom'?'Showroom':'Depo')+' yatırımı '+i.targetLevel;
      due.set(opId(b,i.revision),{branchId:b.id,day:i.day,label,amount:p[i.targetLevel]-p[i.targetLevel-1]});
    }
  }
  return {
    entry(r){
      if(r.dealerOp===undefined&&!/^(Showroom|Depo) yatırımı /.test(r.label))return;
      const exp=due.get(r.dealerOp);
      requireValid(exp&&r.kind==='expense'&&r.category==='investment'&&r.branchId===exp.branchId
        &&r.label===exp.label&&r.day===exp.day&&r.amount===exp.amount,'Bayilik yatırım hareketi tutarsız.');
      due.delete(r.dealerOp);
    },
    finish(){requireValid(!due.size,'Bayilik yatırım hareketi eksik.');}
  };
}
