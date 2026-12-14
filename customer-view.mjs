import { characterFor } from './characters.mjs?v=0.26-562';
import { CUSTOMER_TIERS, computeLoyaltyScore, customerCrmStats, customerTierFor } from './customer-crm.mjs?v=0.26-562';

export function customerDirectory(state) {
  const customers = Object.values(state.trade?.customers ?? {});
  const knownIds = new Set(customers.map(customer => customer.id));
  const reviews = state.trade?.reviews ?? [];
  const reviewBySale = new Map(reviews.filter(review => review.saleId).map(review => [review.saleId, review]));
  const branchNames = new Map((state.branches ?? []).map(branch => [branch.id, branch.name]));
  const purchases = new Map();
  const legacySales = [];
  for (const sale of state.sales ?? []) {
    const candidate = reviewBySale.get(sale.id);
    const customerId = sale.customerId ?? candidate?.customerId;
    const review = !candidate?.customerId || candidate.customerId === customerId ? candidate : undefined;
    const row = { sale, branch: branchNames.get(sale.branchId ?? review?.branchId), review };
    if (!knownIds.has(customerId)) {
      legacySales.push(row);
      continue;
    }
    if (!purchases.has(customerId)) purchases.set(customerId, []);
    purchases.get(customerId).push(row);
  }
  const newestFirst = (a, b) => b.sale.day - a.sale.day;
  const directory = customers.map(customer => {
    const loyaltyScore = Number.isFinite(customer.loyaltyScore) ? customer.loyaltyScore : computeLoyaltyScore(customer);
    const tier = customer.tier ?? customerTierFor(customer);
    return {
      customer,
      name: characterFor(customer.id).name,
      tier,
      loyaltyScore,
      service: state.trade.serviceContacts?.[customer.id],
      purchases: (purchases.get(customer.id) ?? []).sort(newestFirst),
    };
  }).sort((a, b) => (b.customer.lastDay ?? -1) - (a.customer.lastDay ?? -1)
    || b.loyaltyScore - a.loyaltyScore
    || a.name.localeCompare(b.name, 'tr'));
  return { directory, legacySales: legacySales.sort(newestFirst) };
}

export function createCustomerView({ byId, element, getState }) {
  const filter = byId('customer-filter');
  const branchFilter = byId('customer-branch-filter');
  const searchInput = byId('customer-search');
  const statsBox = byId('customer-crm-stats');
  const controlsBox = byId('customer-controls');
  const list = byId('customer-list');
  const detail = byId('customer-detail');
  const more = byId('customer-more');
  const title = byId('customer-title');
  const legacy = byId('customer-legacy');
  const legacyMore = byId('customer-legacy-more');
  const back = byId('customer-back');
  const number = new Intl.NumberFormat('tr-TR');
  const complaintLabels = {
    repair: 'Ücretsiz onarım', compensation: 'Kısmi tazminat', refund: 'Motosiklet geri alındı', dismiss: 'Şikâyet reddedildi',
  };
  const expLabels = {
    honest: 'Şeffaf satış',
    documented: 'Belgeli satış',
    bargain: 'Pazarlıklı satış',
    tradein: 'Takaslı satış',
    credit: 'Kredili satış',
    complaint_resolved: 'Şikâyet çözüldü',
    complaint_open: 'Açık şikâyet',
  };
  let selected = null;
  let limit = 20;
  let legacyLimit = 20;

  function statCard(label, value) {
    const box = element('div', '', 'crm-stat-card');
    box.append(element('strong', value), element('span', label));
    return box;
  }

  function tierBadge(tier) {
    return element('span', CUSTOMER_TIERS[tier] ?? 'Yeni', `crm-tier-badge crm-tier-${tier ?? 'new'}`);
  }

  function syncBranchOptions(branches) {
    if (!branchFilter) return;
    const prev = branchFilter.value;
    const opts = [element('option', 'Tüm şubeler')];
    opts[0].value = '';
    for (const branch of branches ?? []) {
      const opt = element('option', branch.name);
      opt.value = String(branch.id);
      opts.push(opt);
    }
    branchFilter.replaceChildren(...opts);
    branchFilter.value = (branches ?? []).some(b => String(b.id) === prev) ? prev : '';
  }

  function saleRow({ sale, branch, review }) {
    const row = element('li', '', 'management-item');
    row.append(
      element('strong', sale.name),
      element('p', `Gün ${sale.day} · ${branch ?? 'Şube kaydı yok'} · ${number.format(sale.price)} TL`, 'spec')
    );
    if (review) row.append(element('p', `${review.stars}/5 ★ · ${review.text}`));
    const complaint = sale.openComplaint ? 'Açık şikâyet'
      : complaintLabels[sale.complaintResult?.outcome] ?? (sale.complaintDay !== undefined ? 'Şikâyet kaydı' : null);
    if (complaint) row.append(element('p', complaint, 'spec'));
    return row;
  }

  function renderStats(state) {
    if (!statsBox) return;
    const stats = customerCrmStats(state);
    const cards = [
      statCard('Satış müşterileri', number.format(stats.totalCustomers)),
      statCard('VIP / Düzenli', `${number.format(stats.vipCount)} / ${number.format(stats.regularCount)}`),
      statCard('Ort. memnuniyet', stats.avgSatisfaction !== null ? `${stats.avgSatisfaction}/100` : '—'),
      statCard('Tekrar alım oranı', stats.repeatPurchaseRate !== null ? `%${stats.repeatPurchaseRate}` : '—'),
      statCard('Tavsiye kazanımı', `${number.format(stats.referredCustomers)} kişi`),
      statCard('Müşteri cirosu', `${number.format(Math.round(stats.totalCustomerSpend))} TL`),
    ];
    statsBox.replaceChildren(...cards);
  }

  function render() {
    if (byId('customer-panel').hidden) return;
    const state = getState();
    syncBranchOptions(state.branches);
    const { directory, legacySales } = customerDirectory(state);
    const entry = directory.find(row => row.customer.id === selected);
    detail.hidden = !entry;
    back.hidden = !entry;
    list.hidden = Boolean(entry);
    if (controlsBox) controlsBox.hidden = Boolean(entry);
    if (statsBox) statsBox.hidden = Boolean(entry);
    const filterLabel = byId('customer-filter-label');
    if (filterLabel) filterLabel.hidden = Boolean(entry);
    legacy.hidden = Boolean(entry) || !legacySales.length;
    if (!legacy.hidden && legacy.open) {
      byId('customer-legacy-list').replaceChildren(...legacySales.slice(0, legacyLimit).map(saleRow));
      legacyMore.hidden = legacySales.length <= legacyLimit;
    }
    byId('customer-legacy-title').textContent = `Eski satışlar · ${number.format(legacySales.length)}`;

    if (entry) {
      more.hidden = true;
      const { customer, name, tier, loyaltyScore, purchases } = entry;
      const branchNames = new Map((state.branches ?? []).map(b => [String(b.id), b.name]));
      title.replaceChildren(document.createTextNode(name), tierBadge(tier));
      const visits = `${customer.visits ?? 0} ziyaret · ${customer.returningVisits ?? 0} tekrar ziyaret · ${customer.purchases ?? 0} alım · Sadakat ${loyaltyScore}/100`;
      const content = [element('p', visits, 'spec')];
      if (entry.service) {
        const {visits,day,branchId}=entry.service;
        content.push(element('p', 'Servis · '+visits+' ziyaret · Son işlem gün '+day+' · '+branchNames.get(String(branchId)), 'spec'));
      }
      if ((customer.totalSpent ?? 0) > 0) {
        content.push(element('p', `Toplam harcama · ${number.format(Math.round(customer.totalSpent))} TL`));
      }
      if (customer.lastModel && customer.lastDay !== undefined) {
        const expText = expLabels[customer.lastExperience] ? ` · ${expLabels[customer.lastExperience]}` : '';
        content.push(element('p', `Son alım · Gün ${customer.lastDay} · ${customer.lastModel}${expText}`));
      }
      content.push(element('p', `Son kayıtlı memnuniyet · ${Number.isFinite(customer.satisfaction) ? `${customer.satisfaction}/100` : 'Kayıt yok'}`));
      if (customer.brandPrefs?.length) {
        content.push(element('p', `Marka tercihleri · ${customer.brandPrefs.join(', ')}`, 'spec'));
      }
      if (customer.referredBy) {
        const refName = characterFor(customer.referredBy).name;
        content.push(element('p', `Tavsiye eden · ${refName}`, 'spec'));
      }
      if ((customer.referralsCount ?? 0) > 0) {
        content.push(element('p', `Yönlendirdiği müşteri · ${customer.referralsCount} kişi`, 'spec'));
      }
      const branchEntries = Object.entries(customer.branchScores ?? {});
      if (branchEntries.length) {
        const branchSummary = branchEntries
          .map(([bId, bStats]) => `${branchNames.get(bId) ?? `Şube ${bId}`}: ${bStats.purchases ?? 0} alım (${bStats.visits ?? 0} ziyaret)`)
          .join(' · ');
        content.push(element('p', `Şube ilişkileri · ${branchSummary}`, 'spec'));
      }

      content.push(element('h4', 'Kayıtlı alışverişler'));
      if (purchases.length) {
        const history = element('ul', '', 'management-list');
        history.append(...purchases.map(saleRow));
        content.push(history);
      } else if (customer.purchaseHistory?.length) {
        const history = element('ul', '', 'management-list');
        for (const item of customer.purchaseHistory) {
          const row = element('li', '', 'management-item');
          row.append(
            element('strong', item.model),
            element('p', `Gün ${item.day} · ${branchNames.get(String(item.branchId)) ?? 'Şube'} · ${number.format(item.price)} TL · Memnuniyet ${item.satisfaction ?? '—'}/100`, 'spec')
          );
          history.append(row);
        }
        content.push(history);
      } else {
        content.push(element('p', 'Bağlantılı alışveriş kaydı yok.', 'spec'));
      }
      byId('customer-details-body').replaceChildren(...content);
      return;
    }

    renderStats(state);
    const branchId = branchFilter?.value ?? '';
    const query = (searchInput?.value ?? '').trim().toLowerCase('tr');
    const rows = directory.filter(({ customer, name, tier }) => {
      if (filter.value === 'vip' && tier !== 'vip') return false;
      if (filter.value === 'regular' && tier !== 'regular') return false;
      if (filter.value === 'returning' && !((customer.returningVisits ?? 0) > 0 || (customer.purchases ?? 0) >= 2)) return false;
      if (filter.value === 'referred' && !customer.referredBy) return false;
      if (branchId) {
        const b = customer.branchScores?.[branchId];
        if (!b || ((b.visits ?? 0) === 0 && (b.purchases ?? 0) === 0)) return false;
      }
      if (query) {
        const hay = `${name} ${customer.lastModel ?? ''} ${(customer.brandPrefs ?? []).join(' ')}`.toLowerCase('tr');
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    const cards = rows.slice(0, limit).map(({ customer, name, tier, loyaltyScore }) => {
      const row = element('li', '', 'management-item');
      const button = element('button', name, 'customer-entry');
      button.type = 'button';
      button.dataset.customerId = customer.id;
      button.append(tierBadge(tier));
      const satText = Number.isFinite(customer.satisfaction) ? ` · Memnuniyet ${customer.satisfaction}/100` : '';
      const brandText = customer.brandPrefs?.length ? ` · ${customer.brandPrefs[0]}` : '';
      row.append(
        button,
        element('p', `${customer.visits ?? 0} ziyaret · ${customer.purchases ?? 0} alım · Sadakat ${loyaltyScore}/100${satText}${brandText}`, 'spec')
      );
      return row;
    });
    list.replaceChildren(...(cards.length ? cards : [element('li', 'Bu görünümde satış müşterisi yok.', 'spec')]));
    more.hidden = rows.length <= limit;
  }

  filter.addEventListener('change', () => { limit = 20; render(); });
  branchFilter?.addEventListener('change', () => { limit = 20; render(); });
  searchInput?.addEventListener('input', () => { limit = 20; render(); });
  more.addEventListener('click', () => { limit += 20; render(); });
  legacy.addEventListener('toggle', () => { if (legacy.open) render(); });
  legacyMore.addEventListener('click', () => { legacyLimit += 20; render(); if (legacyMore.hidden) byId('customer-legacy-title').focus(); });
  list.addEventListener('click', event => {
    const button = event.target.closest('[data-customer-id]');
    if (!button) return;
    selected = button.dataset.customerId;
    render();
    title.focus();
  });
  back.addEventListener('click', () => {
    const previous = selected;
    selected = null;
    render();
    (Array.from(list.querySelectorAll('[data-customer-id]')).find(button => button.dataset.customerId === previous) ?? filter).focus();
  });
  return { render };
}
