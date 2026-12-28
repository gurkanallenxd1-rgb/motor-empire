import {contractFor,saleCommand,deliveries} from './factory-sales.mjs';
import {watchSprite} from './sprite-display.mjs?v=0.27-34';
import {pdiStatus} from './pdi.mjs?v=0.27-442';
const money=n=>n.toLocaleString('tr-TR')+' TL';
export function salesView({sheet,add,button,b,focus,actions,select}){
  const units=b.garage.filter(v=>v.pdi?.completedAt);
  const sold=deliveries(b).sort((a,b)=>b.time-a.time);
  const receipt=sold.find(d=>d.vehicleId===focus);
  if(receipt){
    const note=add(sheet,'article','','factory-order');
    add(note,'strong','Teslimat tamamlandı');
    add(note,'p',receipt.name+' · '+receipt.customer+' · Gün '+receipt.day);
    add(note,'p','Tahsilat '+money(receipt.price)+' · Maliyet '+money(receipt.spent)+' · Brüt kâr '+money(receipt.profit));
  }
  if(!units.length)add(sheet,'p','PDI işlemi tamamlanmış araç yok.');
  else{
    const v=units.find(x=>x.id===focus)??units[0];
    const picker=add(sheet,'select');
    picker.setAttribute('aria-label','Satılacak motosiklet');
    for(const x of units)picker.add(new Option(x.name+' · '+x.colorName+' · '+x.id,x.id));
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
    add(box,'p','Fabrika tavsiyesi (oyun) · '+money(v.value));
    add(box,'p','Toplam maliyet · '+money(v.spent)+' (PDI dahil)');
    const m=v.newBuyer,contract=contractFor(b,v);
    const authorized=contract&&(!m||contract.contractId===m.contract);
    const status=add(box,'div','','sr-warning');status.setAttribute('role','status');
    let busy=false;
    function control(label,type,price,primary=true){
      const el=button(box,label,async()=>{
        if(busy)return;
        const n=price?.();
        if(type==='deliver'&&!confirm(v.name+' · '+money(n)+' tahsil edilsin ve araç '+m.profile.name+' adlı müşteriye teslim edilsin mi?'))return;
        busy=true;
        try{
          if(await actions.sale(v.id,saleCommand(b,v,type,n)))select(v.id);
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
    if(!authorized)add(box,'p',contract?'Önceki sözleşmenin görüşmesini iptal et.':'Aktif marka bayiliği gerekli. Araç ve borçlar korunuyor.','sr-warning');
    if(!m&&authorized){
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
        if(authorized)control('Tahsil et ve teslim et','deliver',()=>m.price);
      }
      control(m.status==='agreed'?'Rezervasyonu iptal et':'Görüşmeyi kapat','cancel',null,false);
    }
  }
  if(sold.length){
    add(sheet,'h3','Teslimat geçmişi');
    for(const d of sold)add(sheet,'p','Gün '+d.day+' · '+d.name+' · '+d.customer+' · '+money(d.price)+' · Brüt kâr '+money(d.profit));
  }
}
