import {customerServicePeriods} from './customer-service.mjs?v=0.27-441';
import {pending,allJobs} from './service-runtime.mjs?v=0.27-444';
import {PARTS,PART_TIERS,allowedPartTiers} from './damage.mjs?v=0.27-34';
import {visibleListing} from './risk.mjs?v=0.27-34';
import {jobWork} from './business.mjs?v=0.27-444';

export function workshopView(b){
  const garage=b.garage.map(x=>x.factoryId&&x.internalJob?
    {...visibleListing(x),serviceKind:'PDI'}:visibleListing(x));
  for(const j of allJobs(b))if(pending(j)){
    const faults=j.claim?.codes??j.codes;
    const totalWork=jobWork(j.quote.lines.filter(l=>faults.includes(l.code)).reduce((n,l)=>n+l.hours,0));
    garage.push({...j.bike,id:j.id,stage:'internalRepair',serviceKind:j.covered?'Üretici':j.claim?'Garanti':'Müşteri',faults,
      blocked:j.blocked,internalJob:{...j.assignment,totalWork,remaining:j.remaining,order:garage.length+1,
        prepaid:j.status==='working'||j.status==='warrantyWorking',cost:(j.claim?.cost??j.quote.cost)/100}});
  }
  return {...b,garage};
}

const groups=[
  ['Talepler','requested'],['Randevular','booked'],['Teklifler','checkedIn','quoted'],
  ['İş sırası','queued','working'],['Teslimatlar','ready'],['Servis ve işçilik garantisi','warrantyDecision','warrantyQueued','warrantyWorking','delivered']
];
const statuses={requested:'Yeni talep',booked:'Randevu',checkedIn:'Kabul edildi',quoted:'Yanıt bekliyor',
  queued:'Sırada',working:'Tamirde',ready:'Teslime hazır',warrantyDecision:'Karar bekliyor',warrantyQueued:'Garanti sırası',warrantyWorking:'Garanti onarımı',delivered:'Teslim edildi'};
const tl=n=>(n/100).toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
function node(tag,text,cls=''){
  const el=document.createElement(tag);
  el.className=cls;
  el.textContent=text;
  return el;
}
function panel(text,open=false){
  const d=node('details','','risk-panel');
  d.append(node('summary',text));d.open=open;
  return d;
}
function choice(label,items,selected){
  const input=node('select','');
  input.setAttribute('aria-label',label);
  for(const [id,text] of items)input.add(new Option(text,id));
  input.value=selected;
  return input;
}

export function renderOrders(root,b,day,run,cash){
  const expanded=new Set([...root.querySelectorAll('details[open]')].map(d=>d.dataset.key));
  root.replaceChildren(node('h3','Müşteri servisi'));
  const priority=choice('İş önceliği',[['balanced','Dengeli'],['internal','Galeri öncelikli'],['customer','Müşteri öncelikli']],b.service?.priority??'balanced');
  priority.onchange=()=>run('svc-priority',null,{priority:priority.value},b.id);
  root.append(priority);
  for(const [title,...states] of groups){
    const jobs=(b.service?.jobs??[]).filter(j=>states.includes(j.status)&&
      (j.status!=='delivered'||j.warrantyEnd>=day)).sort((a,b)=>Number(!!a.deliveredDay)-Number(!!b.deliveredDay)||b.requestedDay-a.requestedDay);
    if(!jobs.length)continue;
    const section=panel(title+' · '+jobs.length,expanded.has(title));
    section.dataset.key=title;
    root.append(section);
    let rendered=false;
    const fill=()=>{
      if(rendered||!section.open)return;
      rendered=true;
      for(const j of jobs){
        const box=panel(j.bike.name+' · '+statuses[j.status],expanded.has(j.id)||jobs.length===1);
        box.dataset.key=j.id;
        section.append(box);
        const note=text=>box.append(node('p',text,'spec'));
        const button=(text,action,data=()=>({}),disabled=false)=>{
          const el=node('button',text);
          el.type='button';el.disabled=disabled;el.dataset.order=action;
          el.onclick=async()=>{
            if(!el.isConnected||el.disabled)return;
            el.disabled=true;
            try{await run('svc-'+action,j.id,data(),b.id);}finally{el.disabled=false;}
          };
          box.append(el);
        };
        note(j.bike.year+' · '+j.codes.map(c=>PARTS[c].name).join(', ')+' · '+PART_TIERS[j.preference].label+' tercihi');
        if(j.appointment)note('Randevu günü '+j.appointment);
        if(j.status==='requested'){
          const dates=Array.from({length:Math.min(4,j.requestedDay+6-day)},(_,i)=>[day+i,'Gün '+(day+i)]);
          const when=choice('Randevu günü',dates,day);
          box.append(when);button('Randevu ver','book',()=>({day:Number(when.value)}));
        }
        if(j.status==='booked')button('Servise kabul et','check',undefined,day!==j.appointment);
        if(j.quote){
          const q=j.quote;
          note('Teklif '+q.version+' · '+tl(q.amount)+' · Parça '+tl(q.cost)+' · '+q.hours.toFixed(2)+' sa');
          if(j.blocked||(['checkedIn','quoted','queued'].includes(j.status)&&q.cost>Math.round(cash*100)))
            note('Finansman bekleniyor, süre belirsiz.');
          else if(['checkedIn','quoted'].includes(j.status))
            note('Tahmini teknik sıra · '+q.waiting+' gün');
          for(const l of q.lines)note(PARTS[l.code].name+' · '+PART_TIERS[l.tier].label+' · '+l.warranty+' gün garanti');
        }
        if(j.status==='quoted')button('Müşteriye sun','decide',()=>({version:j.quote.version}));
        if(['checkedIn','quoted'].includes(j.status)&&j.revisions<3){
          note('Bütçe '+tl(j.budget)+' · Son teklif günü '+(j.appointment+2));
          const parts={};
          for(const c of j.codes){
            const tiers=allowedPartTiers(c);
            parts[c]=choice(PARTS[c].name,tiers.map(t=>[t,PARTS[c].name+' · '+PART_TIERS[t].label]),j.quote?.lines.find(l=>l.code===c)?.tier??'oem');
            box.append(parts[c]);
          }
          const price=choice('Fiyat katsayısı',[.9,1,1.1,1.2].map(x=>[x,'Fiyat %'+Math.round(x*100)]),j.markup??1);
          box.append(price);
          button(j.revisions?'Teklifi yenile':'Teklif hazırla','quote',()=>({version:j.revisions,markup:Number(price.value),
            parts:Object.fromEntries(j.codes.map(c=>[c,parts[c].value]))}));
        }
        if(j.status==='ready')button('Teslim et · '+tl(j.quote.amount),'deliver');
        if(j.warrantyEnd)note('Garanti son günü '+j.warrantyEnd+(j.claim?.resolvedDay?' · Sonuçlandı':''));
        if(j.status==='warrantyDecision'){
          button('Garanti tamiri · '+tl(j.claim.cost),'repair');
          button('Tam iade · '+tl(j.quote.amount),'refund');
        }
        if(pending(j))note(j.blocked?'Parça için kasa yetersiz':j.assignment?.leadWorkerId?'Lift '+j.assignment.liftNo:j.assignment?.liftNo?'Usta bekleniyor':'Lift bekleniyor');
        if(['requested','booked','checkedIn','quoted','queued'].includes(j.status))button('İptal et','cancel');
      }
    };
    section.ontoggle=fill;fill();
  }
  if(root.children.length===2)root.append(node('p','Henüz açık servis talebi yok.','spec'));
}

export function serviceAccounts(root,state,load){
  const scope=choice('Servis şubesi',[['','Şirket geneli'],...state.branches.map(b=>[b.id,b.name])],root.querySelector('select')?.value??'');
  const body=node('div','');
  const draw=async()=>{
    if(!root.open)return;
    const id=scope.value;
    body.textContent='Hesaplanıyor…';
    try{
      const old=await load();
      if(scope.value!==id)return;
      const rows=[...state.ledger,...old.ledger];
      const wages={},unknown={};
      for(const [period,span] of Object.entries({daily:1,monthly:30,yearly:365,all:Infinity})){
        const payroll=rows.filter(r=>r.category==='wages'&&(!id||r.branchId===Number(id))&&r.day>state.day-span&&r.day<=state.day);
        wages[period]=payroll.reduce((n,r)=>n+(r.serviceShare??0),0);
        unknown[period]=payroll.some(r=>r.serviceShare==null);
      }
      const totals=customerServicePeriods(rows,state.day,{branchId:id?Number(id):undefined,wages});
      body.replaceChildren();
      for(const [key,label] of [['daily','Bugün'],['monthly','30 gün'],['yearly','365 gün'],['all','Tümü']]){
        const t=totals[key];
        body.append(node('h4',label+' · Maaş öncesi '+tl(t.contribution)),
          node('p',unknown[key]?'Geçmiş maaş dağılımı eksik, net bilinmiyor':'Maaş payı '+tl(wages[key])+' · Maaş sonrası '+tl(t.net),'spec'),
          node('p','Gelir '+tl(t.income)+' · Parça '+tl(t.parts)+' · Garanti '+tl(t.warranty)+' · İade '+tl(t.refunds),'spec'));
      }
    }catch{body.textContent='Arşiv okunamadı. Toplamlar gösterilemiyor.';}
  };
  root.replaceChildren(node('summary','Servis finansı'),scope,body);
  root.ontoggle=scope.onchange=draw;draw();
}

export function serviceCRM(root,state){
  const contacts=state.branches.flatMap(b=>{
    const list=new Map((b.service?.customers??[]).map(c=>[c.id,c]));
    for(const j of b.service?.jobs??[])if(j.deliveredDay&&!list.has(j.customerId)&&
        (j.warrantyEnd>=state.day||j.status.startsWith('warranty')))
      list.set(j.customerId,{id:j.customerId,bike:j.bike,day:j.deliveredDay});
    return [...list.values()].map(c=>({...c,branch:b.name,profile:state.trade.serviceContacts?.[c.id],
      buyer:state.trade.customers?.[c.id]}));
  });
  root.replaceChildren(node('summary','Servis müşterileri · '+contacts.length));
  root.hidden=!contacts.length;
  const draw=()=>{
    if(!root.open||root.children.length>1)return;
    for(const c of contacts)root.append(node('p',c.branch+' · '+c.bike.name+' · Gün '+c.day+
      (c.profile?' · Servis ziyareti '+c.profile.visits:'')+(c.buyer?' · Satın alma '+c.buyer.purchases:'')+
      (c.score==null?' · Garanti kaydı':' · Memnuniyet %'+c.score),'spec'));
  };
  root.ontoggle=draw;draw();
}
