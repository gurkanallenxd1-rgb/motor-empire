import { catalog } from './bikes.mjs?v=0.16.1';
import { EXHAUST_BRANDS } from './exhaust-catalog.mjs';
import {
  checkExhaustCompatibility,
  ensurePartsState,
  evaluateStreetLegality,
  exhaustInstallQuote,
  filterStoreParts,
  partShippingQuote,
  usedPartValue,
} from './modifications.mjs';

function el(tag, props = {}) {
  const node = document.createElement(tag);
  for (const [k, val] of Object.entries(props)) {
    if (k.startsWith('aria-') || k === 'min' || k === 'max' || k === 'step') node.setAttribute(k, String(val));
    else node[k] = val;
  }
  return node;
}

export function createModStoreView({ byId, money, runAction }) {
  const filters = {
    brand: '',
    modelId: '',
    year: '',
    maxPrice: '',
    systemType: '',
    bikeId: '',
    tab: 'catalog', // 'catalog' | 'used' | 'inventory'
  };

  function render(state, activeBranch) {
    const container = byId('mod-store-content');
    if (!container || !state || !activeBranch) return;
    ensurePartsState(state);

    const readyBikes = (activeBranch.garage ?? []).filter(b => ['ready', 'inspected'].includes(b.stage));
    const selectedBike = readyBikes.find(b => b.id === filters.bikeId) ?? null;

    // 1. Sub-tabs
    const tabBar = el('div', { className: 'mod-tabs' });
    const tabs = [
      ['catalog', 'Parça Mağazası'],
      ['used', 'İkinci El Pazarı'],
      ['inventory', `Şube Stoğu (${activeBranch.partsInventory.length}) & Siparişler (${state.partOrders.length})`],
    ];
    for (const [key, label] of tabs) {
      const btn = el('button', {
        type: 'button',
        className: filters.tab === key ? 'primary mod-tab-btn' : 'secondary mod-tab-btn',
        textContent: label,
      });
      btn.addEventListener('click', () => {
        filters.tab = key;
        render(state, activeBranch);
      });
      tabBar.append(btn);
    }

    // 2. Filter Bar (for catalog / used)
    const filterBar = el('div', { className: 'mod-filters' });
    if (filters.tab !== 'inventory') {
      const brandSel = el('select', { 'aria-label': 'Marka filtresi' });
      brandSel.append(new Option('Tüm Markalar', ''));
      for (const b of EXHAUST_BRANDS) brandSel.append(new Option(b, b));
      brandSel.value = filters.brand;
      brandSel.addEventListener('change', () => { filters.brand = brandSel.value; render(state, activeBranch); });

      const modelSel = el('select', { 'aria-label': 'Model filtresi' });
      modelSel.append(new Option('Tüm Modeller', ''));
      for (const m of catalog) modelSel.append(new Option(m.name, m.id));
      modelSel.value = filters.modelId;
      modelSel.addEventListener('change', () => { filters.modelId = modelSel.value; render(state, activeBranch); });

      const yearInput = el('input', {
        type: 'number',
        placeholder: 'Yıl (ör. 2024)',
        value: filters.year,
        min: 2005,
        max: 2026,
        'aria-label': 'Model yılı filtresi',
      });
      yearInput.addEventListener('change', () => { filters.year = yearInput.value; render(state, activeBranch); });

      const priceInput = el('input', {
        type: 'number',
        placeholder: 'Maks. Fiyat (TL)',
        value: filters.maxPrice,
        min: 0,
        step: 500,
        'aria-label': 'Maksimum fiyat filtresi',
      });
      priceInput.addEventListener('change', () => { filters.maxPrice = priceInput.value; render(state, activeBranch); });

      const bikeSel = el('select', { 'aria-label': 'Garaj motosikleti uyumluluğu' });
      bikeSel.append(new Option('Garajdan Motosiklet Seç (Uyumluluk)', ''));
      for (const b of readyBikes) bikeSel.append(new Option(`${b.name} (${b.year})`, b.id));
      bikeSel.value = filters.bikeId;
      bikeSel.addEventListener('change', () => { filters.bikeId = bikeSel.value; render(state, activeBranch); });

      filterBar.append(brandSel, modelSel, yearInput, priceInput, bikeSel);
    }

    // 3. Content list
    const list = el('div', { className: 'mod-list' });

    if (filters.tab === 'catalog' || filters.tab === 'used') {
      const items = filterStoreParts({
        brand: filters.brand,
        modelId: filters.modelId,
        year: filters.year ? Number(filters.year) : null,
        maxPrice: filters.maxPrice ? Number(filters.maxPrice) : null,
        onlyCompatibleBike: selectedBike,
        includeUsed: filters.tab === 'used',
        day: state.day,
      }).filter(item => (filters.tab === 'used' ? item.isUsed : !item.isUsed));

      if (!items.length) {
        list.append(el('p', { className: 'muted', textContent: 'Seçilen filtrelere uygun egzoz bulunamadı.' }));
      }

      for (const item of items) {
        const p = item.part;
        const ship = partShippingQuote(p, activeBranch, { isUsed: item.isUsed });
        const card = el('article', { className: 'card mod-card' });
        const title = el('h3', { textContent: `${p.brand} ${p.productName} (${p.productCode})` });
        const trLegality = evaluateStreetLegality(p, { country: 'TR' }).status;
        const trLabel = { legal: 'TR Yol Onaylı', conditional: 'TR Yol: Koşullu (E-onay/dB/Katalizör)', race_only: 'Yalnızca Pist', unknown: 'TR Yol: Bilinmiyor' }[trLegality] ?? trLegality;
        const meta = el('p', {
          className: 'muted',
          textContent: `${p.systemType.toUpperCase()} · ${p.material} · ${p.verificationStatus === 'verified' ? 'Üretici Doğrulanmış' : p.verificationStatus === 'unverified' ? 'Mağaza Kayıtlı (Doğrulanmadı)' : 'Oyun Dengesi'} · ${trLabel}`,
        });
        const condLine = item.isUsed
          ? el('p', { textContent: `Kondisyon: %${item.condition} · Hasar: %${item.damage} · ${item.sellerNote}` })
          : el('p', { textContent: `Sıfır · Montaj: ~${p.installMinutes} dk · Performans: +${p.performanceEffect.hpDelta} PS` });
        const priceLine = el('p', {
          className: 'mod-price',
          textContent: `Fiyat: ${money(item.price)} + Kargo: ${money(ship.shippingFee)} (${ship.deliveryDays} gün)`,
        });
        const buyBtn = el('button', {
          type: 'button',
          className: 'primary mod-action-btn',
          textContent: `Sipariş Ver (${money(item.price + ship.shippingFee)})`,
        });
        buyBtn.addEventListener('click', () => {
          runAction('buyPart', p.id, {
            isUsed: item.isUsed,
            condition: item.condition,
            damage: item.damage,
            price: item.price,
          }, activeBranch.id);
        });
        card.append(title, meta, condLine, priceLine, buyBtn);
        list.append(card);
      }
    } else {
      // Inventory & Orders
      if (state.partOrders.length) {
        list.append(el('h3', { textContent: 'Bekleyen Parça Siparişleri' }));
        for (const ord of state.partOrders) {
          const p = ord.partInstance;
          const bName = state.branches.find(b => b.id === ord.branchId)?.name ?? `Şube ${ord.branchId}`;
          list.append(el('div', {
            className: 'card mod-card',
            textContent: `${p.brand} ${p.productCode} (${p.source === 'used_market' ? '2. El' : 'Sıfır'}) -> ${bName} · Teslimat: Gün ${ord.etaDay}`,
          }));
        }
      }

      list.append(el('h3', { textContent: `${activeBranch.name} Parça Stoğu` }));
      if (!activeBranch.partsInventory.length) {
        list.append(el('p', { className: 'muted', textContent: 'Bu şubenin parça stoğu boş.' }));
      }
      for (const inv of activeBranch.partsInventory) {
        const card = el('article', { className: 'card mod-card' });
        const sellVal = usedPartValue(inv.partId, inv.condition, inv.damage);
        card.append(
          el('h4', { textContent: `${inv.brand} ${inv.productName} (${inv.productCode})` }),
          el('p', { className: 'muted', textContent: `UID: ${inv.uid.slice(0, 12)} · Kondisyon: %${inv.condition} · Hasar: %${inv.damage} · Kaynak: ${inv.source}` })
        );

        const controls = el('div', { className: 'mod-inv-controls' });

        // Install onto compatible ready bike in this branch
        if (readyBikes.length) {
          const bikeSel = el('select', { 'aria-label': 'Montaj yapılacak motosiklet' });
          for (const b of readyBikes) {
            const fit = checkExhaustCompatibility(b, inv.systemType === 'original' ? inv : inv.partId);
            const opt = new Option(`${b.name} (${b.year})${fit.compatible ? '' : ' [Uyumsuz]'}`, b.id);
            opt.disabled = !fit.compatible;
            bikeSel.append(opt);
          }
          const installBtn = el('button', {
            type: 'button',
            className: 'primary mod-action-btn',
            textContent: 'Motosiklete Tak',
          });
          installBtn.addEventListener('click', () => {
            const targetBike = readyBikes.find(b => b.id === bikeSel.value);
            if (!targetBike) return;
            const quote = exhaustInstallQuote(targetBike, inv, activeBranch);
            runAction('startInstallExhaust', targetBike.id, { partUid: inv.uid, retainStock: true }, activeBranch.id);
          });
          controls.append(bikeSel, installBtn);
        }

        // Transfer to another branch
        const otherBranches = state.branches.filter(b => b.id !== activeBranch.id);
        if (otherBranches.length) {
          const brSel = el('select', { 'aria-label': 'Transfer edilecek şube' });
          for (const br of otherBranches) brSel.append(new Option(br.name, br.id));
          const trBtn = el('button', {
            type: 'button',
            className: 'secondary mod-action-btn',
            textContent: 'Transfer Et (150 TL)',
          });
          trBtn.addEventListener('click', () => {
            runAction('transferPart', inv.uid, Number(brSel.value), activeBranch.id);
          });
          controls.append(brSel, trBtn);
        }

        // Sell part
        const sellBtn = el('button', {
          type: 'button',
          className: 'secondary mod-action-btn',
          textContent: `Sat (${money(sellVal)})`,
        });
        sellBtn.addEventListener('click', () => {
          runAction('sellPart', inv.uid, null, activeBranch.id);
        });
        controls.append(sellBtn);

        card.append(controls);
        list.append(card);
      }

      // Remove mounted aftermarket exhausts from ready bikes
      const moddedBikes = readyBikes.filter(b => b.mods?.exhaust && b.mods.exhaust.systemType !== 'original');
      if (moddedBikes.length) {
        list.append(el('h3', { textContent: 'Modifiyeli Garaj Motosikletleri' }));
        for (const b of moddedBikes) {
          const ex = b.mods.exhaust;
          const card = el('article', { className: 'card mod-card' });
          card.append(
            el('h4', { textContent: `${b.name} (${b.year}) — ${ex.brand} ${ex.productCode}` }),
            el('p', { className: 'muted', textContent: `Kondisyon: %${ex.condition} · Hasar: %${ex.damage} · Yol: ${ex.legalityStatus}` })
          );
          const rmBtn = el('button', {
            type: 'button',
            className: 'secondary mod-action-btn',
            textContent: 'Egzozu Sök (Stoğa Al)',
          });
          rmBtn.addEventListener('click', () => runAction('startRemoveExhaust', b.id, null, activeBranch.id));
          card.append(rmBtn);
          list.append(card);
        }
      }
    }

    container.replaceChildren(tabBar, filterBar, list);
  }

  return { render };
}
