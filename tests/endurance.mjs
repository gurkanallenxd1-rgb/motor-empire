import {newGame,perform,synchronize,assets,branchCapacity,loadGame,STORAGE_KEY} from '../game.mjs';
import {DAY_MS} from '../clock.mjs';
import {factoryCatalog,factoryCommand} from '../factory.mjs';
import {dealerCommand,getInvestmentQuote,usedSlots} from '../dealer-core.mjs';
import {balance,risk} from '../dealer-economy.mjs';
import {certificates,incident} from '../manufacturer.mjs';
import {saleCommand} from '../factory-sales.mjs';
import {offer,periods} from '../incentives.mjs';
import {compactState} from '../save-archive.mjs';
import {encodeSave,decodeSave,checksumString} from '../save-codec.mjs';
import {serviceAudit} from '../service-audit.mjs';
import {financeReport} from '../finance.mjs';
import {writeFileSync} from 'node:fs';
const [mode='mix',city='34',seed='17',until='10000',out='']=process.argv.slice(2);
const capital={normal:75000,used:750000,new:2500000,mix:3000000,service:2500000,debt:350000,multi:5000000,premium:12000000,low:75000,large:40000000}[mode];
let rng=+seed;
const random=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296);
const t0=performance.now(),chunks=[],errors={};
let s=newGame();s.cash=capital;s.branches[0].province=+city;
if(mode==='premium')s.trade.reputation=80;
s=synchronize(s,0).state;
const b=()=>s.branches[0],dealer=['new','mix','service','debt','premium','large'].includes(mode);
const brandId=mode==='premium'?'BMW':mode==='service'||mode==='large'?'Yamaha':'RKS';
function act(a,c,id,branch=1){
 try{s=perform(s,a,id,c,branch).state;return true;}
 catch(e){const k=a+' '+e.message;errors[k]=(errors[k]??0)+1;return false;}
}
const cmd=(a,c)=>act('dealer',dealerCommand(b(),a,c));
const invest=k=>cmd('invest',getInvestmentQuote(b(),k));
const factory=(a,c)=>act('factory',factoryCommand(b(),a,{brandId,...c}));
const used=['normal','used','mix','multi','large'].includes(mode);
if(mode==='debt'||mode==='normal'||mode==='low')act('borrow',mode==='low'?25000:150000);
if(mode==='multi')act('open-office',{province:6,tier:1});
for(const branch of s.branches){
 for(const role of mode==='low'?['master']:['manager','sales','inspector','master'])act('hire-worker',role,undefined,branch.id);
}
if(mode==='large'||mode==='premium'||mode==='service'){
 for(let i=0;i<(mode==='large'?4:1);i++)act('upgrade-office');
 act('upgrade-workshop',2);
 for(let i=0;i<(mode==='premium'?3:1);i++)invest('showroom');
 if(mode==='large')for(let i=0;i<5;i++)invest('warehouse');
}
if(dealer)cmd('request',{brandId});
const automate=()=>{for(const branch of s.branches)act('set-automation',{buy:true,sell:true,inspect:true,repair:true,list:true,negotiate:true,maxPrice:115000,budget:160000,minProfit:4000+Math.floor(random()*1200),reserve:45000,minCc:0,maxCc:3000,brand:''},undefined,branch.id)};
if(used&&mode!=='mix')automate();
function decide(day){
 if(mode==='mix'&&day===15)automate();
 if(s.debt&&day%30===0&&mode!=='low'&&s.cash>150000)act('repay',Math.min(s.debt,50000));
 if(day===90&&used&&mode!=='large'&&s.cash>1200000)act('upgrade-office');
 if(!dealer)return;
 for(const o of b().factoryOrders??[])if(o.term&&o.paidAt!=null&&!o.settledDay){
  const v=balance(o,s.day);if(s.day>=v.due&&s.cash>=v.total)factory('settle',{id:o.id,total:v.total});
 }
 const interval=day<365?(mode==='service'?45:mode==='mix'?30:6):120;
 if(day%interval===0&&usedSlots(b())<branchCapacity(b())){
  const list=factoryCatalog(s,b(),brandId).filter(p=>p.remaining&&p.unit<s.cash*.65);
  const p=list[Math.floor(random()*list.length)];
  if(p&&factory('create',{modelId:p.modelId,color:p.colors[0].hex,qty:1,term:mode==='debt'||mode==='mix'?30:0})){
   const o=b().factoryOrders.at(-1);factory('pay',{id:o.id,total:o.unit});
  }
 }
 for(const v of b().garage.filter(v=>v.factoryId)){
  if(!v.pdi){act('start-pdi',undefined,v.id);continue;}
  if(!v.pdi.completedAt)continue;
  const sale=(type,n,extra={})=>act('factory-sale',{...saleCommand(b(),b().garage.find(x=>x.id===v.id),type,n),...extra},v.id);
  if(!v.newBuyer)sale('meet',v.value);
  const buyer=()=>b().garage.find(x=>x.id===v.id)?.newBuyer;
  if(buyer()?.status==='open'&&buyer().price<v.spent&&buyer().price<v.value)sale('counter',v.value);
  if(buyer()?.status==='open')sale('accept',buyer().price);
  if(buyer()?.status==='agreed'){
   const n=buyer().price,p=offer(s,v,n);
   if(p)sale('campaign',n,{campaign:p.campaign,net:p.price});else sale('deliver',n);
  }else if(buyer())sale('cancel');
 }
 if(mode==='service'||mode==='mix'){
  if(day%30===0)for(const c of certificates(b()).slice(-2)){
   const j=incident(b(),c,s.day);if(j)act('oem-submit',null,j.id);
  }
  for(const j of b().oemJobs??[]){
   if(j.status==='rejected')act('oem-offer',null,j.id);
   if(j.status==='quoted')act('oem-send',null,j.id);
   if(j.status==='ready')act('oem-deliver',null,j.id);
  }
  for(const j of b().service.jobs){
   if(j.status==='ready')act('svc-deliver',null,j.id);
   if(j.status==='warrantyDecision')act('svc-repair',null,j.id);
  }
  const j=b().service.jobs.find(j=>j.status==='requested');
  if(j&&(day<365||day%30===0)&&act('svc-book',{day:s.day},j.id)&&act('svc-check',{},j.id)&&act('svc-quote',{version:0},j.id))act('svc-decide',{version:1},j.id);
 }
}
let day=0,prev=t0,last=0;
for(const end of [30,90,365,1000,5000,10000]){
 if(end>+until)break;
 while(day<end){
  decide(day);
  const step=Math.min(end-day,day<365?1:day%30?30-day%30:day%120===0?5:30);
  s=synchronize(s,s.clock.wall+step*DAY_MS).state;day+=step;
  if(day-last>=90||day===end){
   const a=compactState(s);s=a.activeState;chunks.push(...a.chunks);last=day;
  }
 }
 const now=performance.now(),A=assets(s),all=chunks.flatMap(c=>c.ledger).concat(s.ledger);
 const sales=chunks.flatMap(c=>c.sales).concat(s.sales);
 const sum=f=>Math.round(all.reduce((n,r)=>n+f(r),0)*100)/100;
 const total=(...keys)=>sum(r=>keys.includes(r.category)?r.amount:0);
 const cashDiff=Math.round((s.cash-capital-sum(r=>['income','loan'].includes(r.kind)?r.amount:-r.amount))*100)/100;
 const t=performance.now(),encoded=[s,...chunks].map(x=>encodeSave(x,{force:true})),saved=performance.now();
 let check='OK';
 try{const state=loadGame({getItem:k=>k===STORAGE_KEY?encoded[0]:null});
 const a=serviceAudit(state);for(const r of encoded.slice(1))a.read(decodeSave(r));a.finish();
 }catch(e){check=e.message;}
 const loaded=performance.now();
 const mec='ME-CAREER-1\n'+encoded.map(r=>Buffer.byteLength(r).toString(16).padStart(8,'0')+checksumString(r)+r).join('');
 if(out&&day===+until)writeFileSync(out,mec);
 const ids=all.filter(r=>r.id).map(r=>r.id),vehicles=s.branches.flatMap(x=>x.garage);
 const data={mode,city,seed,day,capital,cash:s.cash,free:s.cash-(s.depositLiabilities??0),assets:A.total,net:A.net,bank:s.debt,factory:risk(s).debt,liabilities:A.liabilities,profit:financeReport(s,A,0).totals.profit,sales:sales.length,newSales:sales.filter(r=>r.origin==='factory').length,service:total('service_income','oem_customer','oem_payment'),interest:total('interest'),receivables:A.receivables,bonus:total('brand_bonus'),support:total('brand_support'),oem:total('oem_payment'),stock:vehicles.length,stockCost:vehicles.reduce((a,x)=>a+x.spent,0),capacity:branchCapacity(b()),months:periods(s).filter(p=>p.kind==='month'&&p.amount).length,archived:all.length-s.ledger.length,entries:all.length,duplicates:ids.length-new Set(ids).size,unique:vehicles.length===new Set(vehicles.map(x=>x.id)).size,cashDiff,check,bytes:Buffer.byteLength(mec),active:encoded[0].length,saveMs:Math.round(saved-t),loadMs:Math.round(loaded-saved),rss:Math.round(process.memoryUsage().rss/1048576),peak:Math.round(process.resourceUsage().maxRSS/1024),seconds:Math.round((loaded-t0)/10)/100,msDay:Math.round((now-prev)/(day-(end===30?0:[30,90,365,1000,5000][[90,365,1000,5000,10000].indexOf(end)]))*100)/100,errors};
 console.log(JSON.stringify(data));prev=loaded;
}
