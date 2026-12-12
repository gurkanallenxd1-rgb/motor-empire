import {BANKS,bankMonthlyRate,calculateCreditPlan,roundPrice,tradeInNetCash} from './trade-finance.mjs?v=0.25.0';

const logos={
  anadolu:['Anadolu','M2 25 16 4l14 21H19l-3-6-4 6z'],
  marmara:['Marmara','M2 9q7-7 14 0t14 0v6q-7 7-14 0T2 15zm0 11q7-7 14 0t14 0v6q-7 7-14 0T2 26z'],
  hizli:['Hızlı','M15 2h13L18 14h10L6 31l7-13H4z']
};

export function createSaleUI({byId:$,element:el,metric,money,modelOf,issueDetails,renderSprite,roadValue}){
  const dialog=$('meeting'), panels=$('sale-panels'), bank=$('credit-bank-select');
  const term=$('credit-term-select'), down=$('credit-down-input'), credit=$('credit-use-check');
  const swap=$('tradein-use-check'), deposit=$('reservation-deposit-input');
  const price=n=>Number.isFinite(n)?money(n):'—';
  let current;
  dialog.addEventListener('close',()=>{
    if(dialog.open) return;
    current=null;
    $('sale-bike-info').replaceChildren();
    $('swap-bikes').replaceChildren();
  });
  function rows(target,entries){
    const list=el('dl','','deal-rows');
    for(const [label,value] of entries){
      const row=el('div','');
      row.append(el('dt',label),el('dd',value));
      list.append(row);
    }
    $(target).replaceChildren(list);
  }
  function image(target,bike){
    const canvas=el('canvas',''),missing=el('p','Görsel yüklenemedi.','spec');
    canvas.setAttribute('aria-label',bike.name);
    target.append(canvas,missing);
    renderSprite(canvas,missing,bike,null,{damage:true});
  }
  function inspect(bike){
    const node=$('sale-bike-info'),brand=modelOf(bike)?.brand;
    node.replaceChildren();
    image(node,bike);
    const info=el('div','');
    info.id='deal-specs';
    node.append(info);
    rows('deal-specs',[
      ['Marka',brand??'—'],['Model',brand?bike.name.replace(brand,'').trim():bike.name],
      ['Yıl',bike.year],['Kilometre',bike.km.toLocaleString('tr-TR')+' km'],
      ['Renk',bike.colorName??bike.color??'Belirtilmedi'],['Kondisyon','%'+bike.condition],
      ['Piyasa değeri',price(roadValue(bike))]
    ]);
    const ti=current.meeting.tradeIn;
    const incoming=ti?.bike===bike;
    node.append(el('h3','Hasar geçmişi'),issueDetails(bike,{active:!incoming}));
    if(incoming){
      node.append(el('p',ti.appraisal?'Ekspertizin bildirdiği arıza sayısı · '+(ti.appraisal.detectedFaults?.length??0):'Henüz ekspertiz yapılmadı.','spec'));
    }
  }
  function reveal(bike){
    current.detail=bike;
    const panel=$('sale-bike');
    if(panel.open) inspect(bike);
    panel.open=true;
    panel.scrollIntoView({block:'start'});
  }
  $('inspect-sale').onclick=()=>reveal(current.bike);
  $('sale-bike').ontoggle=()=>{
    if(current && $('sale-bike').open) inspect(current.detail);
  };
  function cards(){
    const holder=$('swap-bikes');
    holder.replaceChildren();
    const ti=current?.meeting.tradeIn;
    if(!ti || !$('tradein-panel').open) return;
    for(const [title,bike] of [['Galeri · Çıkış',current.bike],['Müşteri · Giriş',ti.bike]]){
      const button=el('button','');
      button.type='button';
      button.append(el('small',title));
      image(button,bike);
      button.append(el('b',bike.name),el('span',bike.year+' · Detaylar'));
      button.onclick=()=>reveal(bike);
      holder.append(button);
    }
  }
  $('tradein-panel').ontoggle=cards;
  for(const b of BANKS){
    bank.add(new Option(b.name,b.id));
    const [name,path]=logos[b.id];
    const mark=el('button','',b.id);
    mark.type='button';
    mark.dataset.bank=b.id;
    mark.setAttribute('aria-label',b.name);
    mark.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="'+path+'"/></svg>';
    mark.append(name);
    mark.onclick=()=>{bank.value=b.id;bank.onchange();};
    $('bank-logos').append(mark);
  }
  function terms(value){
    const b=BANKS.find(item=>item.id===bank.value);
    term.replaceChildren(...b.terms.map(n=>new Option(n+' ay',n)));
    term.value=String(b.terms.includes(Number(value))?value:24);
  }
  bank.onchange=()=>{terms(term.value);preview();};
  term.onchange=down.oninput=credit.onchange=swap.onchange=preview;
  function preview(){
    if(!current) return;
    const {meeting:m,bike,state,active}=current;
    const b=BANKS.find(item=>item.id===bank.value);
    const app=m.creditApplication,base=m.price;
    const min=roundPrice(base*b.minDownRatio),amount=down.valueAsNumber;
    const same=app?.bankId===b.id && app.financedBase===base &&
      app.termMonths===Number(term.value) && app.downPayment===amount;
    const rate=same?app.monthlyRate:bankMonthlyRate(b,state.economy);
    const valid=Number.isFinite(amount) && amount>=min && amount<base;
    const plan=same?app:valid?calculateCreditPlan(base,amount,Number(term.value),rate):null;
    const due=state.day+(same?app.settlementDays:b.settlementDays);
    for(const mark of $('bank-logos').children) mark.setAttribute('aria-pressed',String(mark.dataset.bank===b.id));
    rows('credit-preview',[
      ['Aylık faiz','%'+(rate*100).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})],
      ['Asgari peşinat',price(min)],['Azami kredi · Bu fiyatla',price(base-min)],
      ['Kredi tutarı',price(plan?.principal)],['Aylık taksit',price(plan?.monthlyPayment)],
      ['Toplam kredi ödemesi',price(plan?.totalRepayment)],['Kişisel limit','Bildirilmedi'],
      ['Bugün satış olursa havale vadesi','Gün '+due+(due===state.day?' · Bugün':'')]
    ]);
    $('credit-apply-btn').disabled=!valid || !active;
    credit.disabled=!active || !same || !app.approved;
    if(credit.disabled) credit.checked=false;
    $('credit-result').textContent=!valid?'Peşinatı kontrol et.':same?
      (app.approved?'Kredi onaylandı.':'Kredi reddedildi.'):
      app?'Bu koşullar için yeni başvuru gerekli.':'Henüz başvuru yok.';
    const res=bike.reservation,ti=m.tradeIn;
    rows('sale-terms',[
      ['Motosiklet',bike.name],['Görüşme',m.profile.name],['Satış tutarı',price(res?.agreedPrice??base)],
      ['Mahsup edilecek kapora',price(res?.deposit??0)],
      ['Takas',swap.checked?price(ti.agreedValue??ti.offeredValue):'Seçilmedi'],
      ['Kredi',credit.checked?app.bankName:'Seçilmedi']
    ]);
    $('sale-terms').append(el('p','Satış öncesi özet. Resmî belge oluşturulmaz.','spec'));
    $('deal-mode').textContent=[swap.checked?'Takas':'',credit.checked?app.bankName:'',res?'Kaporalı':''].filter(Boolean).join(' · ');
  }
  function show(view,bike,m,isSale,active,state){
    dialog.classList.toggle('selling',isSale);
    for(const id of ['sale-panels','inspect-sale','sale-ask','deal-mode']) $(id).hidden=!isSale;
    if(!isSale){
      current=null;
      dialog.append($('meeting-evidence'));
      $('meeting-name').after($('meeting-role'),$('meeting-job'));
      return;
    }
    const fresh=current?.view!==view,ti=m.tradeIn,r=bike.reservation;
    current={view,bike,meeting:m,active,state,detail:!fresh && current.detail.id===ti?.bike.id?ti.bike:bike};
    $('sale-ask').querySelector('strong').textContent=price(bike.ask);
    if(fresh){
      for(const panel of panels.querySelectorAll('details')) panel.open=false;
      $('sale-bike-info').replaceChildren();
      $('swap-bikes').replaceChildren();
      $('person-info').append($('meeting-role'),$('meeting-job'),$('meeting-profile-tags'),$('meeting-objections'),$('meeting-questions'));
      $('sale-evidence').append($('meeting-evidence'));
      swap.checked=credit.checked=false;
      const app=m.creditApplication;
      bank.value=app?.bankId??BANKS[0].id;
      terms(app?.termMonths??24);
      down.value=app?.downPayment??roundPrice(m.price*.3);
      deposit.value=Math.round(m.price*.1);
      $('reservation-days-select').value='3';
      $('tradein-offer-input').value=ti?ti.appraisal?.appraisedValue??ti.offeredValue:'';
    }
    if(r){
      $('meeting-negotiate').disabled=true;
      $('meeting-questions').hidden=true;
    }
    $('tradein-panel').hidden=!ti;
    if(ti){
      const value=ti.agreedValue??ti.offeredValue;
      const diff=tradeInNetCash(r?.agreedPrice??m.price,value);
      $('tradein-summary').textContent=ti.status==='rejected'?'Takas reddedildi.':
        ti.status==='agreed'?'Takas kabul edildi.':'Tur '+ti.round+'/'+ti.maxRounds+' · Beklenti '+price(ti.offeredValue);
      $('tradein-appraisal').textContent=ti.appraisal?'Ekspertiz · '+ti.appraisal.staffName+' · '+price(ti.appraisal.appraisedValue)+' (±%'+ti.appraisal.errorMarginPct+')':'Ekspertiz yapılmadı.';
      $('tradein-appraise-btn').disabled=!!ti.appraisal || !active;
      $('tradein-negotiate-btn').disabled=ti.status!=='open'||ti.round>=ti.maxRounds||!active;
      swap.disabled=!active||!['open','agreed'].includes(ti.status)||!!ti.settled;
      if(swap.disabled) swap.checked=false;
      rows('tradein-net-diff',[
        ['Anlaşma fiyatı',price(ti.agreedValue)],
        [diff<0?'Galeri öder':'Müşteri öder',price(Math.abs(diff))],
        ['Takasla stok','−1 +1 · Net 0']
      ]);
      $('tradein-net-diff').append(el('p','Fark, kapora ve kredi öncesidir. Anlaşma yoksa müşteri beklentisi kullanılır.','spec'));
    }
    if($('sale-bike').open && ti && current.detail===ti.bike) inspect(ti.bike);
    $('reservation-panel').hidden=!active;
    $('reservation-create').hidden=!!r;
    $('reservation-cancel-actions').hidden=!r;
    if(r){
      rows('reservation-status',[
        ['Alınan kapora',price(r.deposit)],['Kalan ödeme',price(r.agreedPrice-r.deposit)],
        ['Süre',(r.expiresDay-r.createdDay)+' gün'],['Son gün','Gün '+r.expiresDay],
        ['Müşterinin dönüşü','Tarih bildirilmedi']
      ]);
      for(const btn of $('reservation-cancel-actions').children){
        const reason=btn.dataset.cancelReason;
        btn.textContent=reason==='customer'?'Müşteri iptali · '+price(r.deposit)+' galeride kalır':
          (reason==='bank'?'Banka reddi':'Galeri iptali')+' · '+price(r.deposit)+' iade'+(reason==='gallery'?' · −2 itibar':'');
      }
    } else $('reservation-status').textContent='Kapora, satış tutarından düşülür. Süre bitince rezervasyon kalkar.';
    $('credit-panel').hidden=!active;
    preview();
  }

  function finance(state){
    const pending=(state.pendingPayouts??[]).filter(p=>!p.settled).sort((a,b)=>a.dueDay-b.dueDay);
    const paid=(state.pendingPayouts??[]).filter(p=>p.settled).reverse();
    const held=state.branches.flatMap(b=>b.garage.filter(x=>x.reservation));
    $('sale-balances').replaceChildren(metric('Bekleyen havale',price(pending.reduce((sum,p)=>sum+p.amount,0))),
      metric('Kapora yükümlülüğü',price(state.depositLiabilities??0)));
    function list(id,items,format){
      const box=$(id);
      box.replaceChildren();
      if(!items.length) box.append(el('p','Kayıt yok.','spec'));
      let n=0;
      const more=el('button','Devamını göster');
      more.type='button';
      function page(){
        more.remove();
        for(const item of items.slice(n,n+15)){
          const [title,value]=format(item);
          const row=el('div','','payment-row');
          row.append(el('span',title),el('strong',value));
          box.append(row);
        }
        n+=15;
        if(n<items.length) box.append(more);
      }
      more.onclick=page;
      page();
    }
    const payout=p=>['Gün '+p.dueDay+' · '+p.bankName+' · '+p.bikeName,price(p.amount)];
    list('payout-due',pending,payout);
    const received=new Map(state.ledger.filter(r=>r.payoutId).map(r=>[r.payoutId,r.day]));
    list('payout-paid',paid,p=>{
      const day=received.get(p.id);
      return [(day==null?'Vade '+p.dueDay:'Gün '+day)+' · '+p.bankName+' · '+p.bikeName,price(p.amount)];
    });
    list('held-bikes',held,b=>[b.name+' · '+b.reservation.customerName+' · Son gün '+b.reservation.expiresDay,price(b.reservation.deposit)]);
    list('sale-ledger',state.ledger.filter(row=>['bank_transfer','deposit_liability','deposit_refund'].includes(row.category)),
      row=>['Gün '+row.day+' · '+row.label,(row.kind==='expense'?'−':'+')+price(row.amount)]);
    $('sale-ledger').append(el('p','Etkin defterdeki kapora, iade ve havale işlemleri.','spec'));
  }
  return {show,finance};
}
