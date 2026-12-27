import {newGame,synchronize,perform,assets} from '../game.mjs';
import {DAY_MS} from '../clock.mjs';
import {dealerCommand} from '../dealer-core.mjs';
import {factoryCatalog,factoryCommand} from '../factory.mjs';
import {risk,balance} from '../dealer-economy.mjs';
import {financeReport} from '../finance.mjs';
const wall=1800000000000,brandId='RKS';
for(const capital of [200000,750000,2500000])for(const mode of ['used','new','mix']){
 if(process.argv[2]&&process.argv[2]!==mode)continue;
 let s=synchronize({...newGame(),cash:capital},wall).state;
 const b=()=>s.branches[0],act=(a,c)=>s=perform(s,a,undefined,c).state;
 const send=(a,c)=>act('factory',factoryCommand(b(),a,{brandId,...c}));
 for(const role of ['manager','sales','inspector','master'])act('hire-worker',role);
 if(mode!=='used'){
   act('dealer',dealerCommand(b(),'request',{brandId}));
   const p=factoryCatalog(s,b(),brandId)[0],qty=mode==='mix'?1:2;
   send('create',{modelId:p.modelId,color:p.colors[0].hex,qty,term:60});
   send('pay',{id:b().factoryOrders[0].id,total:p.unit*qty});
 }
 if(mode!=='new')act('set-automation',{buy:true,sell:true,inspect:true,repair:true,list:true,negotiate:true,
    maxPrice:115000,budget:160000,minProfit:4500,reserve:45000,minCc:0,maxCc:3000,brand:''});
 let elapsed=0;
 for(const end of [30,60,90,365]){
   while(elapsed<end){
     elapsed=Math.min(end,elapsed+30);s=synchronize(s,wall+elapsed*DAY_MS).state;
   }
   if(end===60){
     const o=b().factoryOrders?.[0];
     if(o&&s.cash>=balance(o,s.day).total)send('settle',{id:o.id,total:balance(o,s.day).total});
     continue;
   }
   const r=risk(s),a=assets(s);
   console.log(JSON.stringify({capital,mode,end,cash:s.cash,bank:s.debt,factory:r.debt,late:r.late,net:a.net,
     profit:financeReport(s,a,0).totals.profit-r.fees,sales:s.sales.length,pdi:b().garage.filter(v=>v.stage==='pdi').length}));
 }
}
