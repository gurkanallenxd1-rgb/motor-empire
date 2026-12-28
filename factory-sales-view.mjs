import {statusNames} from './dealer-core.mjs?v=0.27-45';
import {offer} from './incentives.mjs?v=0.27-45';
import {factoryTime} from './factory.mjs?v=0.27-45';
import {HOUR_MS,DAY_MS} from './clock.mjs?v=0.27-34';
export const remaining=(end,now)=>Math.max(0,Math.ceil((end-now)*60/HOUR_MS))+' oyun dk kaldı';
import {retiredDemo,usedQuote,demoPlan,demoTwin,salesContract,saleCommand,deliveries} from './factory-sales.mjs?v=0.27-4711';
import {watchSprite} from './sprite-display.mjs?v=0.27-34';
import {pdiStatus} from './pdi.mjs?v=0.27-45';
const money=n=>n.toLocaleString('tr-TR')+' TL';
export function salesView({sheet,add,button,b,focus,actions,select}){
  const current=actions.state().branches.find(x=>x.id===b.id);
  if(!current)return;
  b=current;
  const units=b.garage.filter(v=>v.pdi?.completedAt);
  const sold=deliveries(b).sort((a,b)=>b.time-a.time);
  const receipt=sold.find(d=>d.vehicleId===focus);
  if(receipt&&!receipt.returnedDay){
    const note=add(sheet,'article','','factory-order');
    add(note,'strong','Teslimat tamamlandı');
    add(note,'p',receipt.name+' · '+receipt.customer+' · Gün '+receipt.day);
    add(note,'p','Tahsilat '+money(receipt.price)+' · Maliyet '+money(receipt.spent)+' · Brüt kâr '+money(receipt.profit));
  }
  if(!units.length)add(sheet,'p','PDI işlemi tamamlanmış araç yok.');
  else{
    const selected=units.find(x=>x.id===focus);
    if(!selected&&!receipt&&focus?.startsWith('F')&&focus.includes(':')){
      add(sheet,'p','Seçilen araç bu şubede satışa hazır değil. Garajı kontrol et.','sr-warning');
      return;
    }
    const v=selected??units[0];
    const picker=add(sheet,'select');
    picker.setAttribute('aria-label','Satılacak motosiklet');
    for(const x of units)picker.add(new Option((x.demo?pdiStatus(x)+' · ':'')+x.name+' · '+x.colorName+' · '+x.id,x.id));
    picker.value=v.id;picker.onchange=()=>select(picker.value);
    const box=add(sheet,'article','','factory-area retail');
    add(box,'strong',v.year+' · '+pdiStatus(v)+' · PDI 7/7');
    const canvas=add(box,'canvas');
    canvas.setAttribute('aria-label',v.name+' · '+v.colorName);
    watchSprite(v,sprite=>{
      if(!canvas.isConnected||!sprite)return;
      const img=sprite.image;
      canvas.width=img.naturalWidth||img.width;canvas.height=img.naturalHeight||img.height;
      canvas.getContext('2d').drawImage(img,0,0);
    },()=>canvas.isConnected);
    const used=retiredDemo(v);
    const value=used?usedQuote(actions.state(),b,v).value:v.value;
    if(used)add(box,'strong','İkinci el piyasa değeri · '+money(value));
    else add(box,'p','Fabrika tavsiyesi (oyun) · '+money(v.value));
    add(box,'p','Toplam maliyet · '+money(v.spent)+' (PDI dahil)');
    const m=v.newBuyer,{brand,agreement,contract,reason}=salesContract(b,v);
    if(!used){
      const label=agreement?statusNames[agreement.status]:'Yetki yok';
      add(box,'p',brand+' · Şube '+b.id+' · '+label+
        (agreement?' · Sözleşme '+agreement.contractId.split(':').at(-1).padStart(4,'0'):''),'sale-authority');
    }
    const authorized=used||contract&&(!m||contract.contractId===m.contract);
    const status=add(box,'div','','sr-warning');status.setAttribute('role','status');
    let busy=false;
    function control(label,type,price,primary=true){
      const el=button(box,label,async()=>{
        if(busy)return;
        const n=price?.();
        const promo=type==='campaign'?offer(actions.state(),v,n):null;
        if(type==='campaign'&&!promo){status.textContent='Kampanya süresi veya bütçesi doldu.';return;}
        if((type==='deliver'||promo)&&!confirm(v.name+' · '+money(promo?.price??n)+' tahsil edilsin ve araç '+m.profile.name+' adlı müşteriye teslim edilsin mi?'))return;
        busy=true;
        try{
          if(await actions.sale(v.id,{...saleCommand(b,v,type,n),...(promo?{campaign:promo.campaign,net:promo.price}:{})}))select(type==='demo-follow'?n:v.id);
          else status.textContent='İşlem gerçekleşmedi. Fiyatı, rezervasyonu ve bayiliği kontrol et.';
        }finally{busy=false;}
      });
      if(primary)el.className='factory-primary';
      return el;
    }
    function field(title,value,min,max){
      const label=add(box,'label',title);
      const input=add(label,'input');
      Object.assign(input,{type:'number',inputMode:'numeric',min,max,step:1,value});
      const profit=add(box,'p');
      const update=()=>{profit.textContent=input.value&&input.validity.valid?
        'Beklenen brüt kâr · '+money(input.valueAsNumber-v.spent):'Geçerli aralık '+money(min)+' – '+money(max);};
      input.oninput=update;update();
      return ()=>input.valueAsNumber;
    }
    if(!authorized){
      const previous='Önceki sözleşmenin görüşmesini iptal et.';
      const why=reason||agreement?.reason||'Bu şubede aktif marka bayiliği gerekli.';
      add(box,'p',contract?previous:why+' Sıfır satış kapalı. Araç ve borçlar korunuyor.','sr-warning');
    }
    const d=v.demo,q=d?.request;
    if(!m&&!d?.active&&contract)control('Demo aracı olarak ata','demo-on',null,false);
    if(d){
      const p=demoPlan(v);
      add(box,'strong',v.km+' km · Kondisyon %'+v.condition+' · '+d.fuelUsed.toLocaleString('tr-TR')+' L tüketildi');
      add(box,'p',used?'Bu araç yalnızca ikinci el olarak satılabilir.':'İlk sürüşten sonra demodan çıkararak ikinci el satabilirsin.');
      if(q)add(box,'h3',q.name);
      if(d.ride){
        const timer=add(box,'strong');
        timer.dataset.returnAt=d.ride.end;
        timer.textContent='Test sürüşünde · '+remaining(d.ride.end,factoryTime(actions.state()));
        add(box,'p',actions.state().clock?.paused?'Oyun duraklatıldı. Dönüş için saati devam ettir.':'Süre oyun saatine göre ilerler.');
      }else if(d.active){
        const allowed=contract&&(!q||contract.contractId===q.contract);
        if(!q){
          if(allowed)control('Test sürüşü talebi al','demo-request');
          control('Demodan çıkar','demo-off',null,false);
        }else{
          if(!allowed)add(box,'p','Bu talebin sözleşmesi etkin değil.');
          else if(q.status==='pending'){
            add(box,'p','Satın almadan önce test sürüşü yapmak istiyorum.');
            add(box,'p',p.minutes+' oyun dakikası · '+p.km+' km · Yakıt ve kullanım '+money(p.cost));
            if(p.premium)add(box,'p','Bu müşterinin kararında test sürüşü özellikle önemli.');
            control('Kabul et ve sürüşü başlat','demo-start');
            control('Talebi reddet','demo-reject',null,false);
          }else if(q.status==='lead'){
            const x=demoTwin(b,v);
            add(box,'p',x?'Müşteri sıfır araçla ilgileniyor. '+x.colorName+' · '+money(x.value):'Müşteri ilgili. Aynı model ve yılda PDI tamamlanmış boş bir sıfır araç bekleniyor.');
            if(x)control('Sıfır araç için görüş','demo-follow',()=>x.id);
          }else add(box,'p','Müşteri satın almaktan vazgeçti.');
          control('Talebi kapat','demo-close',null,false);
        }
      }
      for(const r of d.history.slice(-5).reverse())add(box,'p','Gün '+(1+Math.floor(r.start/DAY_MS))+' · '+r.name+' · '+p.km+' km');
      if(!used)return;
    }
    if(!m&&used){
      const price=field('İkinci el satış fiyatı (TL)',value,1,999999999);
      control('İkinci el müşteriyle görüş','used-meet',price);
    }else if(!m&&authorized){
      const price=field('Satış fiyatı (TL)',v.value,Math.floor(v.value*.5),Math.ceil(v.value*1.5));
      control('Müşteriyle görüş','meet',price);
    }
    if(m){
      add(box,'h3',m.profile.name);
      add(box,'p','İlan · '+money(m.anchor)+' · '+m.profile.personality);
      if(m.status!=='agreed')add(box,'p',m.speech);
      if(m.status!=='left'){
        add(box,'strong',(m.status==='agreed'?'Anlaşılan bedel':'Müşteri teklifi')+' · '+money(m.price));
        add(box,'p','Beklenen brüt kâr · '+money(m.price-v.spent),m.price<v.spent?'sr-warning':'');
      }
      if(authorized&&m.status==='open'){
        control('Teklifi kabul et ve rezerve et','accept',()=>m.price);
        if(m.price<m.anchor&&m.round<m.maxRounds&&m.patience>0){
          const price=field('Karşı teklif (TL)',m.anchor,m.price+1,m.anchor);
          control('Karşı teklif ver','counter',price,false);
        }
      }
      if(m.status==='agreed'){
        add(box,'p','Ödeme teslimatta alınır. Varsa fabrika borcu devam eder.');
        const promo=authorized&&!used&&offer(actions.state(),v,m.price);
        if(promo){
          add(box,'h3','Sezon kampanyası · İsteğe bağlı');
          add(box,'p','Bayi indirimi '+money(promo.dealerDiscount)+' · Üretici desteği '+money(promo.support)+' (7 gün sonra)');
          add(box,'p','Destek dahil beklenen kâr '+money(promo.price+promo.support-v.spent));
          control('Kampanyalı teslim et · '+money(promo.price),'campaign',()=>m.price,false);
        }
        if(authorized)control('Tahsil et ve teslim et','deliver',()=>m.price);
      }
      control(m.status==='agreed'?'Rezervasyonu iptal et':'Görüşmeyi kapat','cancel',null,false);
    }
  }
  if(sold.length){
    add(sheet,'h3','Teslimat geçmişi');
    for(const d of sold){
      add(sheet,'p',(d.demo?'İkinci el · '+d.km+' km · '+d.rideCount+' sürüş · ':'')+'Gün '+d.day+' · '+d.name+' · '+d.customer+' · '+money(d.price)+' · Brüt kâr '+money(d.profit));
      if(d.support)add(sheet,'p','Bayi indirimi '+money(d.dealerDiscount)+' · Üretici desteği '+money(d.support));
      if(d.returnedDay)add(sheet,'strong','İade edildi · Gün '+d.returnedDay);
      else if(actions.refund&&d.origin==='factory'&&actions.state().day-d.day<=14&&!b.oemJobs?.some(j=>j.vin===d.vehicleId)){
        button(sheet,'İade al · '+d.vehicleId,async()=>{
          if(confirm(d.name+' için '+money(d.price)+' geri ödenecek. Prim ve kampanya hakkı düzeltilecek, araç ikinci el stoka dönecek. Onaylıyor musun?')&&await actions.refund(d))select();
        });
      }
    }
  }
}
