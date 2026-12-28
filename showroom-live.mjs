import {balances,periods,campaign,rates} from './incentives.mjs?v=0.27-45';
import {gameTime,projectedOffset} from "./clock.mjs?v=0.27-45";
import {brandResults} from './factory-sales.mjs?v=0.27-4711';
import {salesView,remaining} from './factory-sales-view.mjs?v=0.27-4711';
import {profile,risk} from './dealer-economy.mjs?v=0.27-45';
import {factoryView} from './factory-view.mjs?v=0.27-471';
import {factoryTime,orders,orderStep} from './factory.mjs?v=0.27-471';
import {getShowroomSnapshot,statusNames} from './dealer-core.mjs?v=0.27-45';
import {createShowroomStage} from './showroom-stage.mjs?v=0.27-45';

// A3.4 reserves anonymous wall spaces. Prioritize the selected dealer without
// persisting visual assignments or moving vehicles between business slots.
export function liveSnapshot(branch, preferred){
  const snapshot=getShowroomSnapshot(branch);
  const brands=snapshot.contracts.filter(c=>['active','suspended'].includes(c.status))
    .sort((a,b)=>Number(b.brandId===preferred)-Number(a.brandId===preferred));
  const staff=(branch.workers??[]).filter(w=>!w.travel&&!w.training&&['sales','manager'].includes(w.role))
    .map(({id,name,role})=>({id,name,role}));
  return {...snapshot,staff,brandZones:snapshot.brandZones.map((z,i)=>({...z,brandId:brands[i]?.brandId??null}))};
}


export function openShowroom(readBranch,preferred,actions){
  if(document.getElementById('live-showroom') || !readBranch())return;
  const root=document.createElement('section');
  root.id='live-showroom';
  root.setAttribute('aria-label','Showroom');
  const add=(parent,tag,text='',cls='')=>{
    const node=document.createElement(tag);
    node.className=cls;
    node.textContent=text;
    parent.append(node);
    return node;
  };
  const button=(p,label,fn)=>{
    const el=add(p,'button',label);
    el.type='button';
    el.onclick=fn;
    return el;
  };
  const previous=document.activeElement;
  const header=add(root,'header');
  const back=button(header,'‹ Geri',close);
  const title=add(header,'strong');
  const full=button(header,'Tam ekran',async()=>{
    if(document.fullscreenElement===root)await document.exitFullscreen();
    else if(root.classList.contains('immersive'))root.classList.remove('immersive');
    else {
      root.classList.add('immersive');
      try{await root.requestFullscreen?.();}catch{/* iOS uses the viewport layout. */}
    }
    syncFull();
  });
  function syncFull(){
    stage.setImmersive(root.classList.contains('immersive'));
    full.textContent=root.classList.contains('immersive')?'Küçült':'Tam ekran';
  }
  root.onfullscreenchange=()=>{
    root.classList.toggle('immersive',document.fullscreenElement===root);
    syncFull();
  };
  const view=add(root,'div','','sr-view');
  const canvas=add(view,'canvas');
  canvas.setAttribute('aria-label','Showroom görünümü');
  const brands=add(view,'div','','sr-brands');
  const display=add(view,'div','','sr-display');
  const controls=add(view,'div','','sr-camera');
  button(controls,'−',()=>stage.zoomBy(-.25)).setAttribute('aria-label','Uzaklaştır');
  const zoom=button(controls,'%100',()=>stage.resetCamera());
  button(controls,'Ortala',()=>stage.centerCamera());
  zoom.setAttribute('aria-label','Yüzde 100 ve ortala');
  button(controls,'+',()=>stage.zoomBy(.25)).setAttribute('aria-label','Yakınlaştır');
  const footer=add(root,'footer');
  const stock=add(footer,'strong');
  const nav=add(footer,'div','','sr-nav');
  if(actions.sale)button(nav,'Satış / Demo',()=>panel('sale'));
  button(nav,'Depo',()=>panel('depot'));
  button(nav,'Servis',()=>go('service'));
  button(nav,'Personel',()=>go('staff'));
  button(nav,'Bayilik',()=>panel('brand',preferred));
  const sheet=add(root,'aside');
  sheet.hidden=true;
  let frame,last,loading=false,nextCheck=0,active=null;
  function dismiss(){sheet.hidden=true;active=null;back.focus();}
  function go(page,brand){close();actions.navigate(page,brand);}
  function panel(kind,brand,tab='Katalog'){
    const b=readBranch();
    if(!b)return close();
    const data=liveSnapshot(b,preferred);
    active={kind,brand:brand??preferred,tab,revision:b.dealer?.revision};
    sheet.hidden=false;
    sheet.replaceChildren();
    const row=add(sheet,'div','','sr-row');
    add(row,'strong',kind==='sale'?'Sıfır satış ve demo':kind==='depot'?'Depo yönetimi':'Bayilik yönetimi');
    const hide=button(row,'Kapat',dismiss);
    if(kind==='sale'){
      salesView({sheet,add,button,b,focus:brand,actions,select:id=>panel('sale',id)});
    }else if(kind==='depot'){
      add(sheet,'h2',b.name+' · D'+data.warehouseLevel);
      add(sheet,'p',data.occupiedStock+' / '+data.totalStockCapacity+' stok · '+data.availableStockSlots+' boş yer');
      add(sheet,'p',data.extraStockCapacity+' ek kapasite · '+data.incomingReservations+' ayrılan yer');
      button(sheet,'Kapasite ve rezervasyonları yönet',()=>go('business'));
      for(const v of data.vehicles.filter(v=>v.location==='warehouse'))
        button(sheet,v.name+' · '+v.modelYear,()=>actions.bike(v.vehicleId));
    }else{
      const contract=data.contracts.find(c=>c.brandId===brand)??data.contracts.find(c=>c.status==='active')??data.contracts[0];
      const select=add(sheet,'select');
      select.setAttribute('aria-label','Marka');
      for(const c of data.contracts)select.add(new Option(c.brandId+' · '+statusNames[c.status],c.brandId));
      select.value=contract.brandId;
      select.onchange=()=>{preferred=select.value;panel('brand',preferred);};
      add(sheet,'h2',contract.brandId+' · '+statusNames[contract.status]);
      const tabs=add(sheet,'nav','','sr-tabs');
      tabs.setAttribute('aria-label','Bayilik bölümleri');
      for(const label of ['Katalog','Siparişler','Sevkiyat','Sözleşme']){
        const item=button(tabs,label,()=>panel('brand',contract.brandId,label));
        item.setAttribute('aria-pressed',String(label===tab));
      }
      if(contract.status==='suspended')add(sheet,'p','Bayilik askıda. Yeni sipariş ve ödeme kapalı.','sr-warning');
      if(tab==='Sözleşme'){
        add(sheet,'p',contract.contractId?'Sözleşme · Şube '+b.id+' / No. '+contract.contractId.split(':').at(-1).padStart(4,'0'):'Henüz sözleşme yok.');
        if(contract.reason)add(sheet,'p',contract.reason);
        if(actions.state){
          const s=actions.state(),id=contract.brandId,p=profile(id),r=risk(s,id);
          const result=brandResults(s,id);
          add(sheet,'h3','Fabrika finansmanı · Deneme');
          add(sheet,'p','Marka borcu '+r.used+' / '+p.credit+' TL · Kullanılabilir '+r.room+' TL · Şirket borcu '+(s.debt+r.debt)+' TL');
          add(sheet,'p','Ödemeler için Siparişler sekmesini kullan.');
          add(sheet,'h3','Satış hedefleri · '+result.score+' / 100');
          add(sheet,'p','Ay '+result.month+'/'+p.monthly+' (%'+Math.round(100*result.month/p.monthly)+') · Yıl '+result.year+'/'+p.annual+' (%'+Math.round(100*result.year/p.annual)+')');
          const due=balances(s,id),window=campaign(s,id),terms=b.dealer?.contracts.find(x=>x.brandId===id)??rates;
          const tl=n=>n.toLocaleString('tr-TR')+' TL';
          add(sheet,'p','Geçici oyun oranları · Ay %'+(terms.monthlyBP??rates.monthlyBP)/100+' · Yıl %'+(terms.annualBP??rates.annualBP)/100+' · Dönem kapanışından 7 gün sonra ödeme');
          add(sheet,'strong','Kazanılan prim '+tl(due.earned)+' · Bekleyen '+tl(due.bonus));
          add(sheet,'p','Bekleyen kampanya desteği '+tl(due.support));
          add(sheet,'h3',window.title+' kampanyası · Gün '+window.start+'–'+window.end);
          const active=contract.status==='active'&&s.day<=window.end&&window.count<window.limit&&window.left>0;
          add(sheet,'p',(active?'Aktif':'Kapalı')+' · '+window.year+' modeller · '+window.count+'/'+window.limit+' kullanım · Kalan '+tl(window.left)+' / '+tl(window.budget));
          add(sheet,'p','Geçici tarife · Bayi %0,5 · Üretici %1'+(['Yamaha','Honda','KTM'].includes(id)?' · '+({Yamaha:'MT-25',Honda:'PCX 125',KTM:'Duke 990'})[id]+' için %2':'')+' · Teslimatta seçilir.');
          const history=add(sheet,'details');
          add(history,'summary','Dönem geçmişi ve ödeme takvimi');
          for(const r of periods(s).filter(r=>r.brand===id).reverse()){
            add(history,'p',(r.kind==='support'?'Kampanya':(r.kind==='month'?'Ay ':'Yıl ')+r.n+' · '+r.count+'/'+r.target)+' · '+tl(r.amount)+(r.amount?' · Gün '+r.due+(r.due<=s.day?' ödendi':' bekliyor'):''));
          }
        }
        button(sheet,'Sözleşmeyi yönet',()=>go('business',contract.brandId));
        button(sheet,'Üretici garantisi',()=>go('service'));
      }else if(actions.state)factoryView({sheet,tab,add,button,actions,b,contract,data,refresh:()=>{active.tab='Siparişler';last=null;nextCheck=0;}});
    }
    sheet.scrollTop=0;
    hide.focus({preventScroll:true});
  }
  const stage=createShowroomStage({canvas,overview:true,
    onSelectSlot:({vehicleId})=>actions.bike(vehicleId),
    onSelectZone:({zoneId,brandId})=>{
      if(zoneId==='service'||zoneId==='staff')go(zoneId);
      else panel(brandId?'brand':'depot',brandId);
    }});
  async function update(){
    const first=last===undefined;
    const b=readBranch();
    if(!b)return close();
    const data=liveSnapshot(b,preferred);
    const now=actions.state?factoryTime(actions.state()):0;
    const key=JSON.stringify([actions.state?.().day,data,b.garage.map(v=>v.saleRev),orders(b).map(o=>[o.id,o.settledDay,orderStep(o,now)])]);
    const timer=sheet.querySelector('[data-return-at]');
    if(timer){
      const state=actions.state();
      timer.textContent='Test sürüşünde · '+remaining(Number(timer.dataset.returnAt),gameTime(state.day,projectedOffset(state.clock,Date.now())));
    }
    if(last===key)return;
    loading=true;
    title.textContent=b.name+' · L'+data.showroomLevel;
    brands.replaceChildren();
    add(brands,'strong','SHOWROOM  /  L'+data.showroomLevel);
    const links=add(brands,'div');
    for(const c of data.contracts.filter(c=>['active','suspended'].includes(c.status))){
      const item=button(links,c.brandId,()=>panel('brand',c.brandId));
      if(c.status==='suspended')item.className='sr-paused';
    }
    if(!links.childElementCount)button(links,'Bayilikleri incele',()=>panel('brand',preferred));
    display.replaceChildren();
    const ids=[...new Set([...data.displaySlots,...data.deliverySlots,...data.vehicles.filter(v=>v.pdiStatus&&v.location!=='riding'&&v.location!=='warehouse').map(v=>v.vehicleId)].filter(id=>id!=null))];
    add(display,'strong','TEŞHİR VE TESLİMAT  /  '+ids.length+' ARAÇ');
    const list=add(display,'div');
    if(!ids.length)add(list,'span','Garajdaki uygun motosikletler burada görünür.');
    for(const id of ids){
      const bike=data.vehicles.find(v=>v.vehicleId===id);
      if(bike)button(list,(bike.pdiStatus?(bike.pdiStatus.startsWith('İkinci el')?'':'Sıfır · ')+bike.pdiStatus+' · ':'')+bike.name+' · '+bike.modelYear+'  ›',()=>actions.bike(id));
    }
    stock.textContent='Stok '+data.occupiedStock+' / '+data.totalStockCapacity;
    try{
      await stage.loadLevel(data);
      if(active&&(!first||active.kind!=='sale'))panel(active.kind,active.brand,active.tab);
      last=key;
    }catch{stock.textContent='Bağlantı bekleniyor…';}
    finally{loading=false;}
  }
  function draw(time){
    if(!root.isConnected)return;
    // Don't wait for scene assets to finish before revoking or restoring sales.
    if(active?.kind==='sale'&&active.revision!==readBranch()?.dealer?.revision){
      panel('sale',active.brand);
    }
    if(!loading && time>=nextCheck){nextCheck=time+1000;void update();}
    if(!sheet.hidden || document.querySelector('dialog[open]')){frame=requestAnimationFrame(draw);return;}
    stage.renderFrame(time);
    const pct='%'+Math.round(stage.getCamera().zoom*100);
    if(zoom.textContent!==pct)zoom.textContent=pct;
    frame=requestAnimationFrame(draw);
  }
  function close(){
    cancelAnimationFrame(frame);
    stage.dispose();
    root.remove();
    document.body.classList.remove('sr-open');
    previous?.focus({preventScroll:true});
  }
  root.onkeydown=e=>{
    if(e.key==='Escape'&&!document.fullscreenElement)active?dismiss():close();
  };
  document.body.classList.add('sr-open');
  document.body.append(root);
  back.focus({preventScroll:true});
  if(actions.saleId)panel('sale',actions.saleId);
  frame=requestAnimationFrame(draw);
}
