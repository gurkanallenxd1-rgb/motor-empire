import {BANKS,hasReturned,paymentContext,paymentBlock,reservationRefund,settlementAmounts,bankMonthlyRate,calculateCreditPlan,roundPrice,tradeInNetCash} from './trade-finance.mjs?v=0.25-171';

const logos={
  anadolu:['Anadolu','M2 25 16 4l14 21H19l-3-6-4 6z'],
  marmara:['Marmara','M2 9q7-7 14 0t14 0v6q-7 7-14 0T2 15zm0 11q7-7 14 0t14 0v6q-7 7-14 0T2 26z'],
  hizli:['Hızlı','M15 2h13L18 14h10L6 31l7-13H4z']
};

const round2=n=>Math.round(n*100)/100;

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
    const container=typeof target==='string'?$(target):target;
    container.replaceChildren(list);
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
    inspect(bike);
    panel.open=true;
    panel.scrollIntoView({block:'start'});
  }
  $('inspect-sale').onclick=()=>reveal(current.bike);
  $('sale-bike').ontoggle=()=>{
    if(!current) return;
    if($('sale-bike').open){
      if(!$('sale-bike-info').hasChildNodes()) inspect(current.detail);
    } else {
      $('sale-bike-info').replaceChildren();
    }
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
    const [name,path]=logos[b.id];
    const mark=el('button','',b.id);
    mark.type='button';
    mark.dataset.bank=b.id;
    mark.setAttribute('role','radio');
    mark.setAttribute('aria-label',b.name);
    mark.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="'+path+'"/></svg>';
    mark.append(name);
    mark.onclick=()=>{bank.value=b.id;terms(term.value);preview();};
    $('bank-logos').append(mark);
  }
  function terms(value){
    const b=BANKS.find(item=>item.id===bank.value)??BANKS[0];
    if(bank.value!==b.id) bank.value=b.id;
    term.replaceChildren(...b.terms.map(n=>new Option(n+' ay',n)));
    term.value=String(b.terms.includes(Number(value))?value:24);
  }
  bank.onchange=()=>{terms(term.value);preview();};
  term.onchange=down.oninput=credit.onchange=swap.onchange=preview;
  function preview(){
    if(!current) return;
    const {meeting:m,bike,state,active}=current;
    const b=BANKS.find(item=>item.id===bank.value)??BANKS[0];
    const ctx=paymentContext(m,bike.reservation,swap.checked);
    const app=m.creditApplication,base=ctx.base;
    $('credit-panel').hidden=!active || !ctx.requested;
    const min=roundPrice(base*b.minDownRatio),amount=down.valueAsNumber;
    const same=app?.bankId===b.id && app.financedBase===base &&
      app.termMonths===Number(term.value) && app.downPayment===amount;
    const rate=same?app.monthlyRate:bankMonthlyRate(b,state.economy);
    const valid=ctx.requested && Number.isFinite(amount) && amount===round2(amount)
      && amount>=Math.max(ctx.deposit,min) && amount<=ctx.budget && amount<base;
    const plan=same?app:valid?calculateCreditPlan(base,amount,Number(term.value),rate):null;
    const due=state.day+(same?app.settlementDays:b.settlementDays);
    for(const mark of $('bank-logos').children){
      const selected=mark.dataset.bank===b.id;
      mark.setAttribute('aria-pressed',String(selected));
      mark.setAttribute('aria-checked',String(selected));
    }
    const fp={...m.financingProfile,...m.profile};
    const creditEligible=fp.creditEligible!==false;
    const creditCap=Number.isFinite(fp.creditCapacity)?fp.creditCapacity:0;
    const cashBudget=Number.isFinite(fp.cashBudget)?fp.cashBudget:null;
    const monthlyIncome=Number.isFinite(fp.monthlyIncome)?fp.monthlyIncome:null;
    const approvalStatus=!ctx.requested?"Kredi talebi yok":same
      ?(app.approved?'Onaylandı':'Reddedildi'+(app.rejectionReason?' · '+app.rejectionReason:''))
      :(!creditEligible?'Krediye uygun değil':'Başvuru bekleniyor');
    rows('credit-preview',[
      ['Ödeme biçimi',ctx.mode],['Nakit açığı',price(ctx.shortfall)],
      ['Aylık gelir',price(monthlyIncome)],
      ['Nakit bütçe',price(cashBudget)],
      ['Kredi kapasitesi',creditEligible?price(creditCap):'Uygun değil (0 TL)'],
      ['Kredi onay durumu',approvalStatus],
      ['Aylık faiz','%'+(rate*100).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})],
      ['Asgari peşinat',price(Math.max(min,ctx.deposit))],['Azami kredi · Bu fiyatla',price(Math.min(b.maxLoan,base-Math.max(min,ctx.deposit)))],
      ['Kredi tutarı',price(plan?.principal)],['Aylık taksit',price(plan?.monthlyPayment)],
      ['Bankaya faiz',price(plan?.totalInterest)],['Bankaya toplam ödeme',price(plan?.totalRepayment)],
      ['Bugün satış olursa havale vadesi','Gün '+due+(due===state.day?' · Bugün':'')]
    ]);
    let personFinance=$('person-finance');
    if(!personFinance){
      personFinance=el('div','');
      personFinance.id='person-finance';
      $('person-info').append(personFinance);
    }
    rows(personFinance,[
      ['Ödeme biçimi',ctx.mode],['Nakit açığı',price(ctx.shortfall)],
      ['Aylık gelir',price(monthlyIncome)],
      ['Nakit bütçe',price(cashBudget)],
      ['Kredi kapasitesi',creditEligible?price(creditCap):'Uygun değil (0 TL)'],
      ['Kredi onay durumu',approvalStatus]
    ]);
    $('credit-apply-btn').disabled=!valid || !active;
    credit.disabled=!active || !valid || !same || !app.approved;
    if(credit.disabled) credit.checked=false;
    $('credit-result').textContent=!valid?'Peşinatı kontrol et.':same?
      (app.approved?'Kredi onaylandı.':'Kredi reddedildi.'+(app.rejectionReason?' · '+app.rejectionReason:'')):
      app?'Bu koşullar için yeni başvuru gerekli.':'Henüz başvuru yok.';
    const res=bike.reservation,ti=m.tradeIn;
    const salePrice=res?.agreedPrice??base;
    const depositUsed=res?res.deposit:0;
    const useTrade=swap.checked && Boolean(ti);
    const tradeInCredit=useTrade?round2(ti.agreedValue??ti.offeredValue):0;
    const useCred=credit.checked && same && Boolean(app?.approved);
    const {immediateCash,bankPayout}=settlementAmounts(salePrice,tradeInCredit,depositUsed,useCred?app:null);
    const blocked=paymentBlock(m,res,state.day,ctx,useCred);
    const confirm=$('meeting-confirm');
    confirm.disabled=!active || Boolean(blocked);
    confirm.textContent=blocked || (useCred?'Kredili sat':res?'Satışı tamamla':app?.approved===false?'Nakit sat':'Kabul et ve sat')+' · '+price(salePrice);
    $('meeting-speech').textContent=m.speech;
    if(active && res && !hasReturned(res,state.day)){
      $('meeting-speech').textContent=res.extensionRequested?'İki gün daha süre verebilir misiniz?':
        'Kapora alındı. Tahmini dönüş günüm '+(res.returnDay??res.expiresDay)+'.';
    } else if(active && ctx.requested && !m.request && !plan){
      $('meeting-speech').textContent='Nakit bütçem '+price(ctx.budget)+'. Geçerli bir peşinat belirleyelim.';
    } else if(active && ctx.requested && !m.request && plan){
      $('meeting-speech').textContent='Nakit bütçem '+price(ctx.budget)+'. '+(ctx.shortfall?'En az '+price(ctx.shortfall)+' eksiğim var. ':'Nakit de ödeyebilirim. ')+
        (ctx.trade?'Takas '+price(ctx.trade)+'. ':'')+'Peşinat '+price(amount)+(ctx.deposit?' (kapora dahil)':'')+', kredi '+price(plan.principal)+' · '+term.value+' ay.';
    }
    rows('sale-terms',[
      ['Motosiklet',bike.name],['Görüşme',m.profile.name],['Satış tutarı',price(salePrice)],
      ['Mahsup edilecek kapora',price(depositUsed)],
      ['Takas bedeli',useTrade?price(tradeInCredit):'Seçilmedi'],
      ['Kredi peşinatı',bankPayout>0?price(round2(immediateCash+depositUsed)):'—'],
      ['Banka havalesi',bankPayout>0?app.bankName+' · '+price(bankPayout):'Seçilmedi'],
      [immediateCash<0?'Anlık nakit (Galeri öder)':'Anlık nakit tahsilat',price(Math.abs(immediateCash))]
    ]);
    $('sale-terms').append(el('p','Satış öncesi özet. Satış tamamlanana kadar resmî işlem belgesi oluşturulmaz.','spec'));
    $('deal-mode').textContent=[useTrade?'Takas':'',bankPayout>0?app.bankName:'',res?'Kaporalı':''].filter(Boolean).join(' · ');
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
    const newApproval=!fresh && m.creditApplication?.approved && !current.meeting.creditApplication?.approved;
    current={view,bike,meeting:m,active,state,detail:!fresh && current.detail.id===ti?.bike.id?ti.bike:bike,autoDown:current?.autoDown};
    $('sale-ask').querySelector('strong').textContent=price(bike.ask);
    const app=m.creditApplication,req=m.creditRequest,depOffer=m.depositOffer;
    if(fresh){
      for(const panel of panels.querySelectorAll('details')) panel.open=false;
      $('sale-bike-info').replaceChildren();
      $('swap-bikes').replaceChildren();
      $('person-info').append($('meeting-role'),$('meeting-job'),$('meeting-profile-tags'),$('meeting-objections'),$('meeting-questions'));
      $('sale-evidence').append($('meeting-evidence'));
      swap.checked=credit.checked=false;
      bank.value=app?.bankId??req?.bankId??BANKS[0].id;
      terms(app?.termMonths??req?.termMonths??24);
      const autoDown=app?.downPayment??req?.downPayment??roundPrice(m.price*.3);
      down.value=autoDown;
      current.autoDown=autoDown;
      deposit.value=depOffer?.deposit??Math.round(m.price*.1);
      const daysSel=$('reservation-days-select');
      const offerDays=String(depOffer?.days ? Math.min(7,depOffer.days+1) : 3);
      if(depOffer?.days && ![...daysSel.options].some(o=>o.value===offerDays)) daysSel.add(new Option(offerDays+' gün',offerDays));
      daysSel.value=offerDays;
      $('tradein-offer-input').value=ti?ti.appraisal?.appraisedValue??ti.offeredValue:'';
    } else if(!app && req && down.valueAsNumber===current.autoDown){
      down.value=req.downPayment;
      current.autoDown=req.downPayment;
    }
    if(r){
      $('meeting-negotiate').disabled=true;
      $('meeting-questions').hidden=true;
    }
    $('tradein-panel').hidden=!ti;
    $('tradein-panel').classList.toggle('panel-requested',Boolean(ti));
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
        ['Piyasa değeri',price(ti.marketValue)],
        ['Ekspertiz değeri',ti.appraisal?price(ti.appraisal.appraisedValue):'Yapılmadı'],
        ['Müşteri beklentisi',price(ti.customerAsk??ti.offeredValue)],
        ['Anlaşma fiyatı',ti.agreedValue!=null?price(ti.agreedValue):'Henüz anlaşılmadı'],
        [diff<0?'Nakit farkı (Galeri öder)':'Nakit farkı (Müşteri öder)',price(Math.abs(diff))],
        ['Takasla stok','−1 +1 · Net 0']
      ]);
      $('tradein-net-diff').append(el('p','Fark, kapora ve kredi öncesidir. Anlaşma yoksa müşteri beklentisi kullanılır.','spec'));
    }
    if($('sale-bike').open && ti && current.detail===ti.bike) inspect(ti.bike);
    $('reservation-panel').hidden=!active;
    $('reservation-panel').classList.toggle('panel-requested',Boolean(depOffer && !r));
    $('reservation-create').hidden=!!r;
    $('reservation-cancel-actions').hidden=!r;
    if(r){
      const result=reason=>reservationRefund(r.terms,reason)?'İade':'Galeride kalır';
      rows('reservation-status',[
        ['Alınan kapora',price(r.deposit)],['Kalan ödeme',price(r.agreedPrice-r.deposit)],
        ['Tahmini dönüş','Gün '+(r.returnDay??r.expiresDay)],['Son gün','Gün '+r.expiresDay],
        ['Durum',hasReturned(r,state.day)?'Müşteri döndü · Gün '+(r.returnedDay??r.expiresDay):r.extensionRequested?'Ek süre istedi':'Bekleniyor'],
        ['Müşteri iptali',result('customer')],['Banka reddi',result('bank')],['Süre dolumu',result('expired')]
      ]);
      $('reservation-extend').hidden=!r.extensionRequested;
      $('reservation-cancel-actions').querySelector('[data-cancel-reason]').textContent=
        'Galeri iptali · '+price(r.deposit)+' · '+result('gallery')+' · −2 itibar';
    } else if(depOffer){
      rows('reservation-status',[
        ['Teklif edilen kapora',price(depOffer.deposit)],
        ['Kalan ödeme',price(depOffer.remainingBalance)],
        ['Öngörülen dönüş',depOffer.days+' gün sonra (Gün '+(state.day+depOffer.days)+')']
      ]);
      $('reservation-status').append(el('p','Kapora, satış tutarından düşülür. Süre bitince rezervasyon kalkar.','spec'));
    } else $('reservation-status').textContent='Kapora, satış tutarından düşülür. Süre bitince rezervasyon kalkar.';
    if(newApproval && req?.preference==='preferred') credit.checked=true;
    $('credit-panel').hidden=!active;
    $('credit-panel').classList.toggle('panel-requested',Boolean(req));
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
