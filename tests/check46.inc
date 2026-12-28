import {readFileSync} from 'node:fs';
import {balance} from '../dealer-economy.mjs';
import {periods} from '../incentives.mjs';
for(const path of process.argv.slice(2)){
 const file=new Blob([readFileSync(path)]);
 const t=performance.now();
 try{
 const {state:s,records}=await inspect(file);
 const r=periods(s);
 const orders=s.branches.flatMap(b=>b.factoryOrders??[]).filter(o=>o.term&&o.paidAt!=null).map(o=>balance(o,o.settledDay??s.day));
 const ledger=records.flatMap(rec=>decodeSaveFile(rec.payload).ledger).concat(s.ledger);
 const ids=ledger.filter(x=>x.id);
 console.log(JSON.stringify({path,day:s.day,cash:s.cash,branches:s.branches.length,records:records.length,entries:ledger.length,withId:ids.length,mo:r.filter(x=>x.kind==='month'&&x.amount).length,yr:r.filter(x=>x.kind==='year'&&x.amount).length,fee:orders.reduce((a,o)=>a+o.fee,0),penalty:orders.reduce((a,o)=>a+o.penalty,0),ms:Math.round(performance.now()-t)}));
 }catch(e){process.exitCode=1;console.log(JSON.stringify({path,error:e.stack.slice(0,400)}));}
}
