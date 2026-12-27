import {factoryCatalog,factoryCommand,factoryTime,orders,orderStep,orderStates} from './factory.mjs?v=0.27-42';
import {watchSprite} from './sprite-display.mjs?v=0.27-34';
import {catalog,paintOptions} from './bikes.mjs?v=0.27-34';
import {HOUR_MS,DAY_MS} from './clock.mjs?v=0.27-34';

const money=n=>n.toLocaleString('tr-TR')+' TL';
const date=t=>'Gün '+(1+Math.floor(t/DAY_MS))+' · '+String(Math.floor(t%DAY_MS/HOUR_MS)).padStart(2,'0')+':'+String(Math.floor(t%HOUR_MS*60/HOUR_MS)).padStart(2,'0');
export function factoryView({sheet,add,button,actions,b,contract,data,refresh}){
  const brandId=contract.brandId;
  const state=actions.state();
  const cash=state.cash-(state.depositLiabilities??0);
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
  if(history.length){
    add(area,'h3','Siparişler ve sevkiyat');
    for(const o of history){
      const box=add(area,'article','','factory-order');
      const step=orderStep(o,factoryTime(state));
      const model=catalog.find(m=>m.id===o.modelId);
      const paint=paintOptions(model,o.year).find(c=>c.hex===o.color);
      add(box,'strong',o.id+' · '+(step<0?'İptal edildi':orderStates[step]));
      add(box,'p',o.qty+' × '+model.name+' · '+o.year+' · '+paint.name);
      const total=o.qty*o.unit;
      add(box,'b',money(total));
      if(step===0){
        add(box,'p','Yer ayrıldı. Ödeme öncesi ücretsiz iptal edebilirsin. Ödemeden sonra iptal kapalı.');
        const valid=contract.status==='active'&&contract.contractId===o.contractId;
        if(valid){
          const pay=button(box,'Onayla ve nakit öde · '+money(total),()=>send(factoryCommand(b,'pay',{brandId,id:o.id,total})));
          pay.className='factory-primary';
          pay.disabled=total>cash;
          if(pay.disabled)add(box,'p','Serbest nakit yetersiz.');
        }else add(box,'p','İlk sözleşme aktif olmadığı için ödeme kapalı. Rezervasyonu iptal edebilirsin.');
        button(box,'Rezervasyonu iptal et',()=>send(factoryCommand(b,'cancel',{brandId,id:o.id})));
      }else if(step>0){
        add(box,'p','Ödendi · '+date(o.paidAt));
        const progress=add(box,'progress');
        progress.max=6;progress.value=step+1;progress.setAttribute('aria-label',orderStates[step]);
        add(box,'p',(step>=4?'Varış · ':'Beklenen varış · ')+date(o.paidAt+48*HOUR_MS));
        if(step>=4)add(box,'p','PDI tamamlanana kadar satış kapalı.','sr-warning');
      }
    }
  }
  if(contract.status!=='active')return;
  add(area,'h3','Fabrika kataloğu');
  if(!rows.length){
    add(area,'p','Bu markada 2025 test listesine alınmış model yok. Eski yıllar siparişe kapalı.');
    return;
  }
  add(area,'p','Oyun içi test fiyatları ve stoklarıdır. Üretici teklifi değildir.','sr-warning');
  const model=add(area,'select');
  model.setAttribute('aria-label','Fabrika modeli');
  for(const p of rows)model.add(new Option(p.name+' · '+p.year,p.modelId));
  const product=add(area,'div');
  function show(){
    product.replaceChildren();
    const p=rows.find(x=>x.modelId===model.value);
    const image=add(product,'canvas');
    image.setAttribute('aria-label',p.name);
    const fallback=add(product,'p','Görsel yükleniyor…');
    add(product,'strong',p.cc+' cc · '+p.hp+' HP · Fabrika stoğu '+p.remaining);
    const color=add(product,'select');
    color.setAttribute('aria-label','Fabrika rengi');
    for(const c of p.colors)color.add(new Option(c.name,c.hex));
    function draw(){
      const hex=color.value;
      const current=()=>image.isConnected&&color.value===hex;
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
    add(product,'p','Nakit onayından sonra 12 oyun saatinde çıkış, 48 saatte varış. PDI bekleyen araç satılamaz.');
    const total=add(product,'strong');
    const note=add(product,'p','','sr-warning');
    const reserve=button(product,'Stok yeri ayır',()=>send(factoryCommand(b,'create',{brandId,modelId:p.modelId,color:color.value,qty:Number(qty.value)})));
    reserve.className='factory-primary';
    function update(){
      const n=Number(qty.value);
      total.textContent='Toplam alış · '+money(p.unit*n);
      note.textContent=!n?'Fabrika stoğu tükendi.':n>data.availableStockSlots?'Şube ve depo kapasitesi yetersiz.':p.unit*n>cash?'Serbest nakit yetersiz.':'Rezervasyonda para çekilmez.';
      reserve.disabled=!n||n>data.availableStockSlots||n*p.unit>cash;
    }
    qty.onchange=update;update();
  }
  model.onchange=show;show();
}
