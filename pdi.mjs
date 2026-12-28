import {modelOf} from './bikes.mjs?v=0.27-34';
import {HOUR_MS} from './clock.mjs?v=0.27-34';

// Provisional game hours at 100 work units per tick, and TL. No manufacturer pricing.
const rates={scooter:[1,450],commuter:[1,450],naked:[1.5,650],sport:[2,850],
  adventure:[2.5,1050],touring:[2.5,1050],cruiser:[2,850]};
export function pdiPlan(bike){
  const m=modelOf(bike);
  const [hours,cost]=rates[m.category];
  const drive=m.category==='scooter'?'CVT ve kayış kontrolü':
    m.id==='bmw-r1300gs'?'Şaft ve son aktarma kontrolü':
    m.id==='ducati-diavel'?'Zincir ve tek kollu aktarma kontrolü':'Zincir ve aktarma kontrolü';
  return {cost,hours,totalWork:100*hours*HOUR_MS,checks:[
    'Motor yağı ve sıvılar','Lastik basınçları','Fren sistemi','Akü ve elektrik sistemi',
    drive,'Bağlantı ve montaj kontrolleri','Genel teslimat kontrolü']};
}
export function pdiStatus(bike){
  if(!bike.factoryId)return '';
  if(bike.demo)return bike.demo.ride?'Test sürüşünde':bike.demo.active?'Demo':(bike.newBuyer?.status==='agreed'?'İkinci el · Rezerve':'İkinci el · Eski demo');
  if(bike.newBuyer?.status==='agreed')return 'Rezerve';
  if(!bike.pdi)return 'PDI bekliyor';
  if(bike.pdi.completedAt!=null)return 'Satışa hazır';
  return bike.internalJob?.leadWorkerId&&bike.internalJob.liftNo?'PDI yapılıyor':'PDI sırasında';
}
export const pdiLabel=bike=>'PDI · '+bike.id;
export function startPdi(state,b,bike,pay){
  if(!bike?.factoryId||bike.stage!=='pdi'||bike.pdi||bike.internalJob||
    !b.factoryOrders?.some(o=>o.id===bike.factoryId&&o.arrivedAt!=null))throw Error('PDI başlatılamıyor.');
  const {cost,totalWork}=pdiPlan(bike);
  if(state.cash-(state.depositLiabilities??0)<cost)throw Error('PDI için serbest nakit yetersiz.');
  pay(cost,pdiLabel(bike),b,false,{model:bike.name,category:'inspection',factoryId:bike.id+':pdi'});
  state.repairOrder=(state.repairOrder??0)+1;
  bike.spent+=cost;
  bike.pdi={day:state.day,cost};
  bike.stage='internalRepair';
  bike.internalJob={queuedDay:state.day,order:state.repairOrder,cost,totalWork,remaining:totalWork,prepaid:true};
  return {state,message:'PDI servis sırasına alındı. '+cost+' TL ödendi.'};
}
