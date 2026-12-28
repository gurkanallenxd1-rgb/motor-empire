import {pdiStatus} from './pdi.mjs?v=0.27-45';
import {profile,terms,balance,risk} from './dealer-economy.mjs?v=0.27-45';
import {factoryCatalog,factoryCommand,factoryTime,orders,orderStep,orderStates} from './factory.mjs?v=0.27-471';
import {watchSprite} from './sprite-display.mjs?v=0.27-34';
import {catalog,paintOptions} from './bikes.mjs?v=0.27-34';
import {HOUR_MS,DAY_MS} from './clock.mjs?v=0.27-34';

const money=n=>n.toLocaleString('tr-TR')+' TL';
const date=t=>'Gün '+(1+Math.floor(t/DAY_MS))+' · '+String(Math.floor(t%DAY_MS/HOUR_MS)).padStart(2,'0')+':'+String(Math.floor(t%HOUR_MS*60/HOUR_MS)).padStart(2,'0');
export function factoryView({sheet,tab,add,button,actions,b,contract,data,refresh}){
  const brandId=contract.brandId;
  const state=actions.state();
  const cash=state.cash-(state.depositLiabilities??0);
  const credit=risk(state,brandId);
  const rows=factoryCatalog(state,b,brandId);
  const area=add(sheet,'div','','factory-area');
  const feedback=add(area,'p','','sr-warning');
  feedback.setAttribute('role','status');
  let busy=false;
  async function send(command){
    if(busy)return;
    busy=true;
    try{
      if(await actions.factory(command))refresh();
      else{
        feedback.textContent='İşlem tamamlanamadı. Nakit, stok ve sözleşme durumunu kontrol et.';
        feedback.scrollIntoView({block:'center'});
      }
    }finally{busy=false;}
  }
  const history=orders(b).filter(o=>o.brandId===brandId).reverse();
  if(tab!=='Katalog'){
    const visible=history.filter(o=>tab==='Siparişler'||o.paidAt!=null);
    if(!visible.length)add(area,'p',tab==='Sevkiyat'?'Henüz sevkiyat yok.':'Henüz sipariş yok.');
    add(area,'h3',tab);
    for(const o of visible){
      const box=add(area,'article','','factory-order');
      const step=orderStep(o,factoryTime(state));
      const model=catalog.find(m=>m.id===o.modelId);
      const paint=paintOptions(model,o.year).find(c=>c.hex===o.color);
      const units=b.garage.filter(v=>v.factoryId===o.id);
      const status=o.deliveries?.length===o.qty?'Teslim edildi':units.some(v=>v.pdi)?[...new Set(units.map(pdiStatus))].join(' / '):step<0?'İptal edildi':orderStates[step];
      add(box,'strong',o.id+' · '+status);
      add(box,'p',o.qty+' × '+model.name+' · '+o.year+' · '+paint.name);
      const total=o.qty*o.unit;
      add(box,'b',money(total));
      const v=terms(total,brandId,o.term);
      if(o.term){
        add(box,'p',o.term+' gün · Peşinat '+money(v.down)+' · Anapara '+money(v.principal)+' · Faiz '+money(v.fee));
        if(o.paidAt!=null){
          const debt=balance(o,o.settledDay??state.day);
          add(box,'p','Vade günü '+debt.due+' · '+debt.late+' gün gecikme · Ek faiz '+money(debt.penalty));
          if(o.settledDay)add(box,'p','Borç kapandı · Gün '+o.settledDay);
          else if(tab==='Siparişler'){
            const settle=button(box,'Borcu kapat · '+money(debt.total),()=>send(factoryCommand(b,'settle',{brandId,id:o.id,total:debt.total})));
            settle.disabled=cash<debt.total;
            if(settle.disabled)add(box,'p','Serbest nakit yetersiz.');
          }
        }
      }
      if(step===0){
        add(box,'p','Yer ayrıldı. Ödeme öncesi ücretsiz iptal edebilirsin. Ödemeden sonra iptal kapalı.');
        const valid=contract.status==='active'&&contract.contractId===o.contractId;
        if(valid){
          const pay=button(box,(o.term?'Onayla ve peşinat öde · ':'Onayla ve nakit öde · ')+money(v.down),()=>send(factoryCommand(b,'pay',{brandId,id:o.id,total})));
          pay.className='factory-primary';
          pay.disabled=v.down>cash||!!credit.late||v.principal+v.fee>credit.room;
          if(pay.disabled)add(box,'p','Nakit veya kredi yetersiz ya da gecikmiş borç var.');
        }else add(box,'p','İlk sözleşme aktif olmadığı için ödeme kapalı. Rezervasyonu iptal edebilirsin.');
        button(box,'Rezervasyonu iptal et',()=>send(factoryCommand(b,'cancel',{brandId,id:o.id})));
      }else if(step>0){
        add(box,'p',(o.term?'Peşinat ödendi · ':'Ödendi · ')+date(o.paidAt));
        const progress=add(box,'progress');
        progress.max=6;progress.value=step+1;progress.setAttribute('aria-label',status);
        add(box,'p',(step>=4?'Varış · ':'Beklenen varış · ')+date(o.paidAt+(o.eta??48)*HOUR_MS));
        for(const v of units)add(box,'p','Bölme '+(v.slot+1)+' · '+pdiStatus(v));
        for(const d of o.deliveries??[])add(box,'p',(d.demo?'İkinci el satıldı · ':'Teslim edildi · ')+d.customer+' · '+money(d.price));
        if(units.length)add(box,'p','Kontrol için Garaj, teslimat için Satış bölümünü kullan.','sr-warning');
      }
    }
  }
  if(tab!=='Katalog')return;
  if(contract.status!=='active'){add(area,'p','Katalog için aktif bayilik gerekiyor.');return;}
  add(area,'h3','Fabrika kataloğu');
  if(!rows.length){
    add(area,'p','Bu markada 2025 test listesine alınmış model yok. Eski yıllar siparişe kapalı.');
    return;
  }
  add(area,'p','Oyun içi test fiyatları ve stoklarıdır. Üretici teklifi değildir.','sr-warning');
  add(area,'p','Kullanılabilir kredi '+money(credit.room)+' / '+money(profile(brandId).credit)+' · Şirket tavanı 2.000.000 TL');
  add(area,'p','Vadeli alımda %30 peşinat. Her 30 gün için %'+profile(brandId).bp/100+' basit faiz. Erken kapamada indirim yok. Gecikmede günlük ‰1, en çok 100 gün. İlk gecikmede askı, 31. günde fesih.');
  const filters=add(area,'div','','factory-filters');
  function filter(label,options){
    const el=add(filters,'select');el.setAttribute('aria-label',label);
    el.add(new Option(label,''));
    for(const [value,name] of options)el.add(new Option(name,value));
    el.onchange=show;
    return el;
  }
  const model=filter('Fabrika modeli',rows.map(p=>[p.modelId,p.name]));
  const palette=filter('Renk',[...new Set(rows.flatMap(p=>p.colors.map(c=>c.name)))].map(n=>[n,n]));
  const year=filter('Model yılı',[...new Set(rows.map(p=>p.year))].map(y=>[y,y]));
  const max=add(filters,'input');max.type='number';max.min=0;max.placeholder='En çok ₺';max.setAttribute('aria-label','En yüksek alış fiyatı');max.oninput=show;
  const cards=add(area,'div','','factory-cards');
  function show(){
    cards.replaceChildren();
    for(const p of rows){
      if(model.value&&p.modelId!==model.value||year.value&&p.year!==Number(year.value)||max.value&&p.unit>Number(max.value)||palette.value&&!p.colors.some(c=>c.name===palette.value))continue;
      card(p);
    }
    if(!cards.childElementCount)add(cards,'p','Bu filtrelere uyan motosiklet bulunamadı.');
  }
  function card(p){
    const product=add(cards,'article','','factory-card');
    add(product,'h3',p.name+' · '+p.year);
    const image=add(product,'canvas');
    image.setAttribute('aria-label',p.name);
    const fallback=add(product,'p','Görsel yükleniyor…');
    add(product,'strong',p.cc+' cc · '+p.hp+' HP · Fabrika stoğu '+p.remaining+' / '+p.limit);
    add(product,'p', 'Üretim '+p.cycle+' günde bir · '+(p.expected?'Planlandı':'Tavan dolu')+
      ' · Gün '+p.nextDay+' · Tahmini +'+p.expected+' adet','factory-production');
    const color=add(product,'select');
    color.setAttribute('aria-label','Fabrika rengi');
    for(const c of p.colors)color.add(new Option(c.name,c.hex));
    if(palette.value)color.value=p.colors.find(c=>c.name===palette.value).hex;
    let generation=0;
    function draw(){
      const token=++generation;image.hidden=true;fallback.hidden=false;fallback.textContent='Görsel yükleniyor…';
      const hex=color.value;
      const current=()=>image.isConnected&&color.value===hex&&token===generation;
      watchSprite({name:p.name,year:p.year,color:hex},sprite=>{
        if(!current())return;
        image.hidden=!sprite;
        fallback.hidden=Boolean(sprite);
        if(!sprite){fallback.textContent='Görsel alınamadı.';return;}
        image.width=sprite.image.naturalWidth||sprite.image.width;
        image.height=sprite.image.naturalHeight||sprite.image.height;
        image.getContext('2d').drawImage(sprite.image,0,0);
      },current);
    }
    color.onchange=draw;
    draw();
    add(product,'p','Bayi alış · '+money(p.unit)+' / adet');
    add(product,'p','Tavsiye edilen satış · '+money(p.retail));
    add(product,'p','Serbest nakit · '+money(cash)+' · Boş yer '+data.availableStockSlots);
    const qty=add(product,'select');
    qty.setAttribute('aria-label','Sipariş adedi');
    for(let n=1;n<=p.remaining;n++)qty.add(new Option(n+' adet',n));
    add(product,'p','Brüt marj %'+p.margin+' · 12 saatte çıkış, '+p.eta+' oyun saatinde varış. Teslimattan önce PDI gerekir.');
    const plan=add(product,'select');plan.setAttribute('aria-label','Ödeme planı');
    for(const n of [0,30,60,90])plan.add(new Option(n?n+' gün':'Peşin',n));
    const cost=add(product,'p');
    const total=add(product,'strong');
    const note=add(product,'p','','sr-warning');
    const reserve=button(product,'Stok yeri ayır',()=>send(factoryCommand(b,'create',{brandId,modelId:p.modelId,term:Number(plan.value),color:color.value,qty:Number(qty.value)})));
    reserve.className='factory-primary';
    function update(){
      const n=Number(qty.value);
      total.textContent='Toplam alış · '+money(p.unit*n);
      const v=terms(p.unit*n,brandId,Number(plan.value));
      cost.textContent=v.principal?'Şimdi '+money(v.down)+' · Faiz '+money(v.fee)+' · Vadede '+money(v.principal+v.fee)+' · Toplam '+money(p.unit*n+v.fee):'Peşin';
      const blocked=credit.late||v.principal+v.fee>credit.room;
      note.textContent=!n?'Şu anda siparişe açık stok yok.':n>data.availableStockSlots?'Şube ve depo kapasitesi yetersiz.':blocked?'Limit yetersiz veya gecikme var.':v.down>cash?'Serbest nakit yetersiz.':'Rezervasyonda para çekilmez.';
      reserve.disabled=!n||n>data.availableStockSlots||!!blocked||v.down>cash;
    }
    plan.onchange=qty.onchange=update;update();
  }
  show();
}
