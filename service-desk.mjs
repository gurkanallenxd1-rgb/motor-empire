import {pdiStatus} from './pdi.mjs?v=0.27-4431';
import {workerRate,availableStaff,firstWorkshopJob,workshopLiftCount,jobWork,repairSchedule,repairTeamRate,STAFF_ROLES,workshopRate,workers} from './business.mjs?v=0.27-441';
import {repairQuote} from './damage.mjs?v=0.27-34';
import {HOUR_MS} from './clock.mjs?v=0.27-34';

const roles=['master','technician','apprentice','inspector'];
const stages={unchecked:'Ekspertiz',inspected:'Tamir',internalInspection:'Ekspertiz',internalRepair:'Tamir'};
const label=b=>b.name+' · '+b.year+' · '+(b.serviceKind??('Bölme '+(b.slot+1)));
function duration(ms){
  const minutes=Math.ceil(ms*60/HOUR_MS);
  return Math.floor(minutes/60)+' sa '+minutes%60+' dk';
}

export function createServiceDesk(root,{element,actionButton,repairControls,timedText,money,activeBranch,inspection,elapsed}){
  let selected,office,progress,view;
  const note=text=>element('p',text,'spec');
  function refresh(branch,delta){
    if(view?.id===branch.id)branch=view;
    if(!progress || office!==branch.id)return;
    const bike=branch.garage.find(b=>b.id===selected);
    if(!bike?.internalJob)return;
    const remaining=Math.max(0,bike.internalJob.remaining-Math.max(0,delta)*progress.rate);
    // Only completion events can mark an order complete.
    const pct=Math.max(0,Math.min(99,Math.floor(100*(1-remaining/progress.total))));
    progress.bar.value=pct;
    progress.text.textContent='%'+pct+' · '+timedText(bike);
  }
  function select(id){
    const branch=activeBranch();
    if(!branch.garage.some(b=>b.id===id))return;
    selected=id;
    render(branch);
    root.querySelector('.order-detail')?.scrollIntoView({block:'nearest'});
  }
  function render(branch){
    view=branch;
    const prior=root.querySelector('[data-part-selections]');
    const draft=prior && office===branch.id && prior.dataset.id===selected
      ?JSON.parse(prior.dataset.partSelections):{};
    const expanded=root.querySelector('details')?.open;
    if(office!==branch.id)selected=null;
    office=branch.id;
    progress=null;
    const team=workers(branch).filter(w=>roles.includes(w.role));
    const free=availableStaff(branch);
    const jobs=branch.garage.filter(b=>b.internalJob).sort((a,b)=>a.internalJob.order-b.internalJob.order);
    const eligible=branch.garage.filter(b=>b.stage==='unchecked'||b.stage==='inspected');
    const bike=[...jobs,...eligible].find(b=>b.id===selected)??jobs[0]??eligible[0];
    selected=bike?.id;
    const busy=new Set(), running=[],waiting=[];
    const inspections=workshopRate(branch,'internalInspection');

    const flow=new Map();
    for(const b of jobs){
      const j=b.internalJob,repair=b.stage==='internalRepair';
      const rate=repair?repairTeamRate(branch,b):workerRate(free.find(w=>w.id===j.inspectorId));
      const ids=repair?[j.leadWorkerId,...(j.helperIds??[])]:[j.inspectorId];
      const reason=b.blocked?'Kasa yetersiz':repair?(j.liftNo?'Usta bekliyor':'Lift bekliyor'):inspections?'Sırada':'Uzman bekliyor';
      const status=rate?'Çalışıyor':reason;
      if(rate)for(const id of ids)busy.add(id);
      const names=team.filter(w=>rate && ids.includes(w.id)).map(w=>w.name);
      flow.set(b.id,{rate,status,names});
      const button=element('button',(j.liftNo?'Lift '+j.liftNo:stages[b.stage])+' · '+label(b)+(rate?'':' · '+reason),'ghost');
      button.type='button';
      button.setAttribute('aria-pressed',String(b===bike));
      button.onclick=()=>select(b.id);
      (rate?running:waiting).push(button);
    }
    const picker=element('select');
    picker.id='service-bike';
    picker.setAttribute('aria-label','Motosiklet seç');
    picker.add(new Option('Motosiklet seç',''));
    for(const b of eligible)picker.add(new Option(stages[b.stage]+' · '+label(b),b.id));
    picker.value=eligible.includes(bike)?bike.id:'';
    picker.onchange=()=>{if(picker.value)select(picker.value)};
    root.replaceChildren(element('h3','Yeni işlem'),eligible.length?picker:note('Bu şubede ekspertiz veya tamir bekleyen motosiklet yok.'));
    if(bike){
      const detail=element('div','','order-detail');
      detail.append(element('h3',label(bike)));
      if(bike.internalJob){
        const {rate,status,names}=flow.get(bike.id);
        const j=bike.internalJob;
        const total=j.totalWork??(bike.stage==='internalInspection'?j.remaining:jobWork(repairQuote(bike,j.partSelections).hours));
        const bar=element('progress'),text=note('');
        bar.max=100;
        bar.setAttribute('aria-label','İşlem ilerlemesi');
        detail.append(note([bike.factoryId?pdiStatus(bike):stages[bike.stage],j.liftNo?'Lift '+j.liftNo:'',status,...names].filter(Boolean).join(' · ')),bar,text);
        if(bike.factoryId){
          detail.append(note('Ödenen PDI bedeli · '+money(j.cost)));
        }else if(bike.stage==='internalRepair') {
          detail.append(note((bike.serviceKind&&!j.prepaid?'Bekleyen parça bedeli · ':'Ödenen parça bedeli · ')+money(j.cost)));
          if(!rate&&!bike.blocked){
            const forecast=repairSchedule(branch).get(bike.id);
            if(forecast)detail.append(note('Sıra dahil tahmini süre · '+duration(forecast.time)));
          }
        }
        progress={bar,text,rate,total};
        refresh(branch,elapsed());
      }else if(bike.stage==='unchecked'){
        if(!inspections)detail.append(note('Uygun ekspertiz uzmanı yok. Personel ekranını kontrol edin.'));
        detail.append(inspection(bike));
      }else if(!workshopRate(branch,'internalRepair')){
        detail.append(note('Uygun usta yok. Teknisyen veya çırak tek başına tamir başlatamaz.'));
      }else{
        if(jobs.filter(b=>b.internalJob.liftNo).length>=workshopLiftCount(branch))detail.append(note("Tüm liftler dolu. İşlem lift sırasına alınacak."));
        else if(!free.some(w=>w.role==="master"&&!busy.has(w.id)))detail.append(note("Tüm ustalar çalışıyor. İşlem usta bekleyecek."));
        const estimate=element('div','','repair-comparison');
        const eta=note('');
        const controls=repairControls(bike,estimate,draft,quote=>{
          // Project a prospective order on copies only. The action owns billing and allocation.
          const order={...bike,stage:'internalRepair',internalJob:{
            order:Number.MAX_SAFE_INTEGER,remaining:jobWork(quote.hours)
          }};
          const plan=repairSchedule({...branch,garage:[...jobs,order]}).get(bike.id);
          eta.textContent=plan?'Sıra dahil tahmini süre · '+duration(plan.time):'Onarılacak parça yok.';
        });
        controls.lastElementChild.before(eta);
        detail.append(estimate,controls);
      }
      root.append(detail);
    }
    for(const [title,rows] of [['Aktif',running],['Bekleyen',waiting]]){
      if(rows.length)root.append(element('h3',title+' · '+rows.length),...rows);
    }
    const roster=element('details');
    roster.open=!!expanded;
    roster.append(element('summary','Servis ekibi · '+busy.size+' çalışan · '+team.filter(w=>free.includes(w)&&!busy.has(w.id)).length+' boşta'));
    for(const w of team)roster.append(note(w.name+' · '+STAFF_ROLES[w.role].name+' · '+(w.training?'Eğitimde':w.travel?'Yolda':busy.has(w.id)?'Çalışıyor':'Boşta')));
    if(!team.length)roster.append(note('Bu şubede servis personeli yok.'));
    root.append(roster);
  }
  return {refresh,render,select};
}
