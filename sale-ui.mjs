import {BANKS,round2,hasReturned,paymentContext,paymentBlock,reservationRefund,settlementAmounts,bankMonthlyRate,calculateCreditPlan,roundPrice,tradeInNetCash} from './trade-finance.mjs?v=0.26-561';

const logos={
  anadolu:['Anadolu','M2 25 16 4l14 21H19l-3-6-4 6z'],
  marmara:['Marmara','M2 9q7-7 14 0t14 0v6q-7 7-14 0T2 15zm0 11q7-7 14 0t14 0v6q-7 7-14 0T2 26z'],
  hizli:['Hızlı','M15 2h13L18 14h10L6 31l7-13H4z']
};



export function createSaleUI({loadArchive,byId:$,element:el,metric,money,modelOf,issueDetails,renderSprite,roadValue}){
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
    const container=typeof target==='string'?$(target):target;
    let list=container.firstElementChild;
    if (!list?.matches('dl') || list.children.length!==entries.length) {
      list=el('dl','','deal-rows');
      for (const [label,value] of entries) {
        const row=el('div','');
        row.append(el('dt',label),el('dd',value));
        list.append(row);
      }
      container.replaceChildren(list);
      return;
    }
    entries.forEach(([label,value],i)=>{
      const row=list.children[i];
      if (row.firstChild.textContent!==label) row.firstChild.textContent=label;
      if (row.lastChild.textContent!==value) row.lastChild.textContent=value;
    });
  }
  function reservationPreview(){
    if (!current || current.bike.reservation) return;
    const {meeting:m,state,active}=current;
    const days=Number($('reservation-days-select').value);
    const amount=round2(deposit.valueAsNumber);
    const valid=amount>0 && amount<=m.price && amount<=paymentContext(m).budget;
    $('reservation-create-btn').disabled=!active || !valid;
    // Same window as reserve-bike. The actual visit remains undecided.
    const expected=state.day+Math.max(1,Math.min(days,m.depositOffer?.days ?? days-1));
    const entries=m.depositOffer ? [['Teklif edilen kapora (ilk)',price(m.depositOffer.deposit)]] : [];
    rows('reservation-status',[
      ...entries,
      ['Kalan ödeme',valid?price(round2(m.price-amount)):'Kapora tutarını kontrol et'],
      ['Tahmini dönüş','Gün '+expected],['Son gün','Gün '+(state.day+days)]
    ]);
    if (!$('reservation-status').querySelector('p')) {
      const outcome=reason=>reservationRefund({},reason)?'iade':'galeride kalır';
      $('reservation-status').append(el('p','Kapora satıştan düşülür. Müşteri iptalinde '+outcome('customer')+
        ', süre sonunda '+outcome('expired')+', banka reddinde '+outcome('bank')+
        ', galeri iptalinde '+outcome('gallery')+'.','spec'));
    }
  }
  deposit.oninput=reservationPreview;
  $('reservation-days-select').onchange=reservationPreview;
  $('credit-return').onclick=()=>{
    $('sale-estimate').focus({preventScroll:true});
    $('meeting-actions').scrollIntoView({block:'center'});
  };
  for (const id of ['sale-person','sale-docs']) {
    // Native toggle fires asynchronously. Populate before the summary expands.
    $(id).querySelector('summary').addEventListener('click',()=>{
      if (!$(id).open) preview(id);
    });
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
    const ti=current?.meeting.tradeIn;
    // Reuse only for this meeting. Closing the dialog releases both canvases.
    if(!ti || !$('tradein-panel').open || holder.childElementCount) return;
    for(const [title,bike] of [['Galeri · Çıkış',current.bike],['Müşteri · Giriş',ti.bike]]){
      const button=el('button','');
      button.type='button';
      button.append(el('small',title));
      image(button,bike);
      button.append(el('b',bike.name),el('span',bike.year+' · Detaylar'));
      const incoming=bike===ti.bike;
      button.onclick=()=>reveal(incoming?current.meeting.tradeIn.bike:current.bike);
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
  function preview(opening){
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
    if (opening==='sale-person' || $('sale-person').open) {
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
    }
    $('credit-apply-btn').disabled=!valid || !active;
    credit.disabled=!active || !valid || !same || !app.approved;
    if(credit.disabled) credit.checked=false;
    const result=!valid?'Peşinatı kontrol et.':same?
      (app.approved?'Kredi onaylandı.':'Kredi reddedildi.'+(app.rejectionReason?' · '+app.rejectionReason:'')):
      app?'Bu koşullar için yeni başvuru gerekli.':'Henüz başvuru yok.';
    if ($('credit-result').textContent!==result) $('credit-result').textContent=result;
    const res=bike.reservation,ti=m.tradeIn;
    const salePrice=ctx.salePrice;
    const depositUsed=res?res.deposit:0;
    const useTrade=swap.checked && Boolean(ti);
    const tradeInCredit=ctx.trade;
    const useCred=credit.checked && same && Boolean(app?.approved);
    const {immediateCash,bankPayout}=settlementAmounts(salePrice,tradeInCredit,depositUsed,useCred?app:null);
    const blocked=paymentBlock(m,res,state.day,ctx,useCred);
    const confirm=$('meeting-confirm');
    $('credit-return').hidden=!active || credit.disabled;
    confirm.disabled=!active || Boolean(blocked);
    const actionLabel=blocked || (useCred?'Kredili sat':res?'Satışı tamamla':app?.approved===false?'Nakit sat':'Kabul et ve sat')+' · '+price(salePrice);
    if (confirm.textContent!==actionLabel) confirm.textContent=actionLabel;
    let speech=m.speech;
    if(active && res && !hasReturned(res,state.day)){
      speech=res.extensionRequested?'İki gün daha süre verebilir misiniz?':
        'Kapora alındı. Tahmini dönüş günüm '+(res.returnDay??res.expiresDay)+'.';
    } else if(active && ctx.requested && !m.request && !plan){
      speech='Nakit bütçem '+price(ctx.budget)+'. Geçerli bir peşinat belirleyelim.';
    } else if(active && ctx.requested && !m.request && plan){
      speech='Nakit bütçem '+price(ctx.budget)+'. '+(ctx.shortfall?'En az '+price(ctx.shortfall)+' eksiğim var. ':'Nakit de ödeyebilirim. ')+
        (ctx.trade?'Takas '+price(ctx.trade)+'. ':'')+'Peşinat '+price(amount)+(ctx.deposit?' (kapora dahil)':'')+', kredi '+price(plan.principal)+' · '+term.value+' ay.';
    }
    if ($('meeting-speech').textContent!==speech) $('meeting-speech').textContent=speech;
    if (opening==='sale-docs' || $('sale-docs').open) {
      rows('sale-terms',[
        ['Motosiklet',bike.name],['Görüşme',m.profile.name],['Satış tutarı',price(salePrice)],
        ['Mahsup edilecek kapora',price(depositUsed)],
        [useTrade && ti.status!=='agreed'?'Tahmini takas bedeli':'Takas bedeli',useTrade?price(tradeInCredit):'Seçilmedi'],
        ['Kredi peşinatı',bankPayout>0?price(round2(immediateCash+depositUsed)):'—'],
        ['Banka havalesi',bankPayout>0?app.bankName+' · '+price(bankPayout):'Seçilmedi'],
        [immediateCash<0?'Anlık nakit (Galeri öder)':'Anlık nakit tahsilat',price(Math.abs(immediateCash))]
      ]);
      if (!$('sale-terms').querySelector('p')) $('sale-terms').append(el('p','Satış öncesi özet. Satış tamamlanana kadar resmî işlem belgesi oluşturulmaz.','spec'));
    }
    const mode=[useTrade?'Takas':'',bankPayout>0?app.bankName:'',res?'Kaporalı':''].filter(Boolean).join(' · ');
    if ($('deal-mode').textContent!==mode) $('deal-mode').textContent=mode;
  }
  function show(view,bike,m,isSale,active,state){
    dialog.classList.toggle('selling',isSale);
    $('sale-estimate').hidden=!isSale || !active;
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
      $('tradein-appraise-btn').disabled=!!ti.appraisal || !active || !!r;
      $('tradein-negotiate-btn').disabled=ti.status!=='open'||ti.round>=ti.maxRounds||!active||!!r;
      if($('tradein-offer-input')) $('tradein-offer-input').disabled=ti.status!=='open'||ti.round>=ti.maxRounds||!active||!!r;
      swap.disabled=!active||!['open','agreed'].includes(ti.status)||!!ti.settled;
      if(swap.disabled) swap.checked=false;
      const agreed=ti.status==='agreed' && ti.agreedValue!=null;
      rows('tradein-net-diff',[
        ['Piyasa değeri',price(ti.marketValue)],
        ['Ekspertiz değeri',ti.appraisal?price(ti.appraisal.appraisedValue):'Yapılmadı'],
        ['Müşteri beklentisi',price(ti.customerAsk??ti.offeredValue)],
        ...(agreed ? [['Anlaşma fiyatı · Kesinleşti',price(value)]] :
          [['Tahmini takas bedeli',price(value)],['Anlaşma fiyatı','Anlaşma yok']]),
        [(agreed?'Nakit farkı':'Tahmini nakit farkı')+(diff<0?' (galeri)':' (müşteri)'),price(Math.abs(diff))],
        ['Olası stok değişimi','−1 +1 · Net 0']
      ]);
      if (!$('tradein-net-diff').querySelector('p')) $('tradein-net-diff').append(el('p','Fark, kapora ve kredi öncesidir. Anlaşma yoksa müşteri beklentisi kullanılır.','spec'));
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
    } else reservationPreview();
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
    const paidRow=p=>{
      const day=received.get(p.id);
      return [(day==null?'Vade '+p.dueDay:'Gün '+day)+' · '+p.bankName+' · '+p.bikeName,price(p.amount)];
    };
    list('payout-paid',paid,paidRow);
    const paymentPanel=$('payout-paid').closest('details');
    const archived=state.archiveSummary?.settledPayoutsCount ||
      (state.archiveSummary?.chunkIds?.length && paid.some(p=>!received.has(p.id)));
    async function showHistory(){
      if (!paymentPanel.open || !archived || !loadArchive) return;
      try {
        const data=await loadArchive();
        if (paymentPanel.ontoggle!==showHistory) return;
        for (const row of data.ledger) if (row.payoutId) received.set(row.payoutId,row.day);
        const history=new Map([...paid,...(data.settledPayouts??[])].map(p=>[p.id,p]));
        list('payout-paid',[...history.values()].sort((a,b)=>b.dueDay-a.dueDay),paidRow);
      } catch {
        if (paymentPanel.ontoggle===showHistory) $('payout-paid').append(el('p','Arşiv yüklenemedi. Paneli yeniden açın.','negative'));
      }
    }
    paymentPanel.ontoggle=showHistory;
    if (paymentPanel.open) showHistory();
    list('held-bikes',held,b=>{
      const r=b.reservation;
      const visit=r.returnedDay!=null?'Döndü · Gün '+r.returnedDay:
        'Tahmini dönüş · '+(r.returnDay==null?'—':'Gün '+r.returnDay);
      return [[b.name+' · '+r.customerName,visit+' · Son gün '+r.expiresDay,
        'Kalan ödeme · '+price(round2(r.agreedPrice-r.deposit))].join('\n'),'Kapora\n'+price(r.deposit)];
    });
    list('sale-ledger',state.ledger.filter(row=>['bank_transfer','deposit_liability','deposit_refund'].includes(row.category)),
      row=>['Gün '+row.day+' · '+row.label,(row.kind==='expense'?'−':'+')+price(row.amount)]);
    $('sale-ledger').append(el('p','Etkin defterdeki kapora, iade ve havale işlemleri.','spec'));
  }
  return {show,finance};
}
