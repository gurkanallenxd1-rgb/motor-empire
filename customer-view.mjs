import { characterFor } from './characters.mjs?v=0.18.4';

export function customerDirectory(state) {
  const customers = Object.values(state.trade.customers ?? {});
  const reviews = state.trade.reviews ?? [];
  const reviewBySale = new Map(reviews.map(review=>[review.saleId,review]));
  const branchNames = new Map(state.branches.map(branch=>[branch.id,branch.name]));
  const purchases = new Map();
  for (const sale of state.sales) {
    const review = reviewBySale.get(sale.id);
    const customerId = sale.customerId ?? review?.customerId;
    if (!customerId) continue;
    if (!purchases.has(customerId)) purchases.set(customerId,[]);
    purchases.get(customerId).push({
      sale, branch:branchNames.get(sale.branchId ?? review?.branchId),
      review:!review?.customerId || review.customerId===customerId ? review : undefined,
    });
  }
  return customers.map(customer=>({
    customer,name:characterFor(customer.id).name,
    purchases:(purchases.get(customer.id) ?? []).sort((a,b)=>b.sale.day-a.sale.day),
  })).sort((a,b)=>(b.customer.lastDay ?? -1)-(a.customer.lastDay ?? -1) || a.name.localeCompare(b.name,'tr'));
}

export function createCustomerView({byId,element,getState}) {
  const filter = byId('customer-filter');
  const list = byId('customer-list');
  const detail = byId('customer-detail');
  const more = byId('customer-more');
  const title = byId('customer-title');
  const back = byId('customer-back');
  const number = new Intl.NumberFormat('tr-TR');
  const complaintLabels = {
    repair:'Ücretsiz onarım', compensation:'Kısmi tazminat', refund:'Motosiklet geri alındı', dismiss:'Şikâyet reddedildi',
  };
  let selected = null;
  let limit = 20;

  function render() {
    if (byId('customer-panel').hidden) return;
    const state = getState();
    const directory = customerDirectory(state);
    const entry = directory.find(row=>row.customer.id===selected);
    detail.hidden = !entry;
    back.hidden = !entry;
    list.hidden = byId('customer-filter-label').hidden = Boolean(entry);
    if (entry) {
      more.hidden = true;
      const {customer,name,purchases} = entry;
      title.textContent = name;
      const visits = `${customer.visits ?? 0} ziyaret · ${customer.returningVisits ?? 0} tekrar ziyaret · ${customer.purchases ?? 0} alım`;
      const content = [element('p',visits,'spec')];
      if (customer.lastModel && customer.lastDay!==undefined) {
        content.push(element('p',`Son alım · Gün ${customer.lastDay} · ${customer.lastModel}`));
      }
      content.push(element('p',`Son kayıtlı memnuniyet · ${Number.isFinite(customer.satisfaction) ? customer.satisfaction+'/100' : 'Kayıt yok'}`),
        element('h4','Kayıtlı alışverişler'));
      if ((customer.purchases ?? 0)>purchases.length) {
        content.push(element('p','Bazı eski alışverişlerde müşteri bağlantısı bulunmuyor.','spec'));
      }
      const history = element('ul','','management-list');
      for (const {sale,branch,review} of purchases) {
        const row = element('li','','management-item');
        row.append(element('strong',sale.name),
          element('p',`Gün ${sale.day} · ${branch ?? 'Şube kaydı yok'} · ${number.format(sale.price)} TL`,'spec'));
        if (review) row.append(element('p',`${review.stars}/5 ★ · ${review.text}`));
        const complaint = sale.openComplaint ? 'Açık şikâyet'
          : complaintLabels[sale.complaintResult?.outcome] ?? (sale.complaintDay!==undefined ? 'Şikâyet kaydı' : null);
        if (complaint) row.append(element('p',complaint,'spec'));
        history.append(row);
      }
      if (history.childElementCount) content.push(history);
      else content.push(element('p','Bağlantılı alışveriş kaydı yok.','spec'));
      byId('customer-details-body').replaceChildren(...content);
      return;
    }
    const rows = directory.filter(({customer})=>filter.value!=='returning' || customer.returningVisits>0);
    const cards = rows.slice(0,limit).map(({customer,name})=>{
      const row = element('li','','management-item');
      const button = element('button',name,'customer-entry');
      button.type = 'button';
      button.dataset.customerId = customer.id;
      row.append(button,element('p',`${customer.visits ?? 0} ziyaret · ${customer.purchases ?? 0} alım`,'spec'));
      return row;
    });
    list.replaceChildren(...(cards.length ? cards : [element('li','Bu görünümde müşteri kaydı yok.','spec')]));
    more.hidden = rows.length<=limit;
  }

  filter.addEventListener('change',()=>{limit=20;render();});
  more.addEventListener('click',()=>{limit+=20;render();});
  list.addEventListener('click',event=>{
    const button = event.target.closest('[data-customer-id]');
    if (!button) return;
    selected = button.dataset.customerId;
    render();
    title.focus();
  });
  back.addEventListener('click',()=>{
    const previous = selected;
    selected = null;
    render();
    (Array.from(list.querySelectorAll('[data-customer-id]')).find(button=>button.dataset.customerId===previous) ?? filter).focus();
  });
  return {render};
}
