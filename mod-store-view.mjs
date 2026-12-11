import { sampleAudioSourceLabel } from './engine-audio.mjs';
import { catalog } from './bikes.mjs?v=0.16.1';
import { EXHAUST_BRANDS, exhaustById } from './exhaust-catalog.mjs';
import {
  checkExhaustCompatibility,
  ensurePartsState,
  evaluateStreetLegality,
  exhaustInstallQuote,
  filterStoreParts,
  partShippingQuote,
  usedPartValue,
} from './modifications.mjs';
import { renderSprite } from './sprite-display.mjs';
import { drawExhaustThumbnail, supportsDynamicExhaustVisual } from './exhaust-visuals.mjs';

const SYSTEM_LABELS = {
  slip_on: 'Slip-On',
  full_system: 'Full Sistem',
  universal: 'Üniversal',
  original: 'Orijinal Fabrika',
};

const MATERIAL_LABELS = {
  titanium: 'Titanyum',
  carbon: 'Karbon Fiber',
  stainless: 'Paslanmaz Çelik',
  stock: 'Fabrika Çeliği',
};

const SOURCE_LABELS = {
  new: 'Sıfır Parça',
  used_market: 'İkinci El Pazar',
  stock_removed: 'Motosikletten Sökülen Orijinal',
};

const LEGALITY_LABELS = {
  legal: 'TR Yol Onaylı',
  conditional: 'TR Yol: Koşullu (E-onay / dB-killer / Katalizör)',
  race_only: 'Yalnızca Pist Kullanımı',
  unknown: 'TR Yol Durumu Belirsiz',
};

const VERIFICATION_LABELS = {
  verified: 'Üretici Doğrulanmış',
  unverified: 'Katalog Kayıtlı',
  game_balance: 'Oyun Dengesi',
};

function el(tag, props = {}) {
  const node = document.createElement(tag);
  for (const [k, val] of Object.entries(props)) {
    if (k.startsWith('aria-') || k === 'min' || k === 'max' || k === 'step') node.setAttribute(k, String(val));
    else node[k] = val;
  }
  return node;
}

function formatPartTitle(part) {
  if (!part) return 'Egzoz';
  const brand = String(part.brand || '').trim();
  const name = String(part.productName || '').trim();
  const code = String(part.productCode || '').trim();
  const hasBrand = brand && name.toLowerCase().includes(brand.toLowerCase());
  const base = hasBrand ? name : [brand, name].filter(Boolean).join(' ');
  return code && !base.includes(code) ? `${base} (${code})` : base;
}

function trLegalityLabel(part) {
  const status = evaluateStreetLegality(part, { country: 'TR' }).status;
  return LEGALITY_LABELS[status] ?? LEGALITY_LABELS.unknown;
}

export function createModStoreView({ byId, money, runAction, engineAudio }) {
  const viewState = {
    brand: '',
    modelId: '',
    year: '',
    maxPrice: '',
    bikeId: '',
    showAllParts: false,
    previewPart: null, // { partId, systemType, material, damage, title }
    tab: 'catalog', // 'catalog' | 'used' | 'inventory' | 'orders'
  };

  function openForBike(bikeId) {
    viewState.bikeId = bikeId || '';
    viewState.previewPart = null;
    viewState.showAllParts = false;
    viewState.tab = 'catalog';
  }

  function render(state, activeBranch) {
    const container = byId('mod-store-content');
    if (!container || !state || !activeBranch) return;
    ensurePartsState(state);

    const garageBikes = activeBranch.garage ?? [];
    if (!viewState.bikeId || !garageBikes.some(b => b.id === viewState.bikeId)) {
      const preferred = garageBikes.find(b => ['ready', 'inspected', 'modifying'].includes(b.stage)) ?? garageBikes[0];
      viewState.bikeId = preferred?.id ?? '';
    }
    const selectedBike = garageBikes.find(b => b.id === viewState.bikeId) ?? null;

    // 1. Workshop Hero (Selected Bike + Big 640x480 Visual + Live Preview + Progress + Return to Stock)
    const hero = el('section', { className: 'card mod-workshop-hero' });
    const heroControls = el('div', { className: 'mod-hero-top' });
    const bikeLabel = el('label', { className: 'mod-bike-picker' });
    bikeLabel.append(el('span', { textContent: 'Modifiye Edilecek Motosiklet' }));
    const bikePicker = el('select', { 'aria-label': 'Modifiye edilecek motosiklet' });
    if (!garageBikes.length) {
      bikePicker.append(new Option('Garajda motosiklet yok', ''));
    } else {
      for (const b of garageBikes) {
        const modTag = b.mods?.exhaust && b.mods.exhaust.systemType !== 'original' ? ' · Modifiyeli' : '';
        const jobTag = b.stage === 'modifying' ? ' · İşlemde' : '';
        bikePicker.append(new Option(`${b.name} (${b.year})${modTag}${jobTag}`, b.id));
      }
      bikePicker.value = viewState.bikeId;
    }
    bikePicker.addEventListener('change', () => {
      viewState.bikeId = bikePicker.value;
      viewState.previewPart = null;
      render(state, activeBranch);
    });
    bikeLabel.append(bikePicker);
    heroControls.append(bikeLabel);
    hero.append(heroControls);

    if (selectedBike) {
      const displayBike = viewState.previewPart
        ? {
          ...selectedBike,
          mods: {
            ...(selectedBike.mods ?? {}),
            exhaust: {
              partId: viewState.previewPart.partId,
              systemType: viewState.previewPart.systemType,
              material: viewState.previewPart.material,
              damage: viewState.previewPart.damage ?? 0,
            },
          },
        }
        : selectedBike;

      const stageWrap = el('div', { className: 'mod-hero-stage' });
      const canvas = el('canvas', { className: 'mod-hero-canvas' });
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', `${selectedBike.name} modifiye önizleme görseli`);
      const missing = el('p', { className: 'muted', textContent: 'Görsel yüklenemedi.' });
      stageWrap.append(canvas, missing);
      renderSprite(canvas, missing, displayBike, undefined, { damage: true });
      hero.append(stageWrap);

      if (engineAudio) {
        const audioBar = el('div', { className: 'audio-controls' });
        const startStopBtn = el('button', { type: 'button', className: 'secondary' });
        const blipLightBtn = el('button', { type: 'button', className: 'secondary', textContent: 'Hafif Gaz' });
        const blipBtn = el('button', { type: 'button', className: 'secondary', textContent: 'Gaz Ver' });
        const muteBtn = el('button', { type: 'button', className: 'secondary' });
        const statusSpan = el('span', { className: 'audio-status-pill' });

        let rpmTimer = null;
        const syncAudioBar = () => {
          if (!audioBar.isConnected && rpmTimer) {
            clearInterval(rpmTimer);
            rpmTimer = null;
            return;
          }
          const st = engineAudio.getStatus();
          const running = st.state === 'starting' || st.state === 'running';
          startStopBtn.textContent = running ? 'Motoru Durdur' : 'Motoru Çalıştır';
          blipLightBtn.disabled = !running;
          blipBtn.disabled = !running;
          muteBtn.textContent = st.muted ? 'Sesi Aç' : 'Sessiz';
          const source = running ? sampleAudioSourceLabel(st.profile) : '';
          const status = running ? `Çalışıyor · ${st.rpm.toLocaleString('tr-TR')} d/d` : 'Motor Kapalı';
          statusSpan.textContent = source ? `${status} · ${source}` : status;
          if (running && !rpmTimer) {
            rpmTimer = setInterval(syncAudioBar, 90);
          } else if (!running && rpmTimer) {
            clearInterval(rpmTimer);
            rpmTimer = null;
          }
        };
        syncAudioBar();

        startStopBtn.addEventListener('click', () => {
          const st = engineAudio.getStatus();
          if (st.state === 'starting' || st.state === 'running') engineAudio.stop();
          else engineAudio.start(displayBike);
          syncAudioBar();
        });
        blipLightBtn.addEventListener('click', () => {
          engineAudio.blipLight(displayBike);
          syncAudioBar();
        });
        blipBtn.addEventListener('click', () => {
          engineAudio.blipFull(displayBike);
          syncAudioBar();
        });
        muteBtn.addEventListener('click', () => {
          engineAudio.setMuted(!engineAudio.getStatus().muted);
          syncAudioBar();
        });
        audioBar.append(startStopBtn, blipLightBtn, blipBtn, muteBtn, statusSpan);
        hero.append(audioBar);
      }

      if (viewState.previewPart) {
        const previewBar = el('div', { className: 'mod-preview-banner' });
        previewBar.append(
          el('span', { textContent: `Önizleme: ${viewState.previewPart.title}` }),
          (() => {
            const closeBtn = el('button', { type: 'button', className: 'secondary', textContent: 'Önizlemeyi Kapat' });
            closeBtn.addEventListener('click', () => {
              viewState.previewPart = null;
              render(state, activeBranch);
            });
            return closeBtn;
          })()
        );
        hero.append(previewBar);
      }

      if (!supportsDynamicExhaustVisual(selectedBike)) {
        hero.append(el('p', {
          className: 'mod-scope-note',
          textContent: `${selectedBike.name} (${selectedBike.year}) model yılı için dinamik 2D egzoz görseli henüz pilot kapsamı dışındadır; parça montajı, performans ve satış değeri etkileri tam olarak uygulanır.`,
        }));
      }

      if (selectedBike.stage === 'modifying' && selectedBike.modJob) {
        const job = selectedBike.modJob;
        const total = Math.max(1, job.totalMin || job.remainingMin);
        const done = Math.max(0, total - job.remainingMin);
        const pct = Math.min(100, Math.round((done / total) * 100));
        const progBox = el('div', { className: 'mod-progress-box' });
        progBox.append(
          el('p', {
            textContent: `${job.action === 'remove' ? 'Orijinale dönüş' : 'Egzoz montajı'} sürüyor · Kalan: ${Math.ceil(job.remainingMin)} dk · Usta: ${job.workerName}`,
          }),
          (() => {
            const track = el('div', { className: 'mod-progress-track' });
            const fill = el('div', { className: 'mod-progress-fill' });
            fill.style.width = `${pct}%`;
            track.append(fill);
            return track;
          })()
        );
        hero.append(progBox);
      }

      const currentEx = selectedBike.mods?.exhaust;
      const heroMeta = el('div', { className: 'mod-hero-meta' });
      if (currentEx && currentEx.systemType !== 'original') {
        heroMeta.append(el('p', {
          textContent: `Takılı Egzoz: ${formatPartTitle(currentEx)} · Kondisyon: %${currentEx.condition} · Hasar: %${currentEx.damage}`,
        }));
        if (['ready', 'inspected'].includes(selectedBike.stage)) {
          const revertBtn = el('button', {
            type: 'button',
            className: 'secondary mod-action-btn',
            textContent: 'Orijinale Dön (Egzozu Sök)',
          });
          revertBtn.addEventListener('click', () => {
            if (revertBtn.disabled) return;
            revertBtn.disabled = true;
            viewState.previewPart = null;
            runAction('startRemoveExhaust', selectedBike.id, null, activeBranch.id);
          });
          heroMeta.append(revertBtn);
        }
      } else {
        heroMeta.append(el('p', { className: 'muted', textContent: 'Takılı Egzoz: Orijinal Fabrika Egzozu' }));
      }
      hero.append(heroMeta);
    }

    // 2. 4 Separate Tabs
    const tabBar = el('div', { className: 'mod-tabs' });
    const tabs = [
      ['catalog', 'Parça Mağazası'],
      ['used', 'İkinci El Pazarı'],
      ['inventory', `Parça Stoğu (${activeBranch.partsInventory.length})`],
      ['orders', `Siparişler (${state.partOrders.length})`],
    ];
    for (const [key, label] of tabs) {
      const btn = el('button', {
        type: 'button',
        className: viewState.tab === key ? 'primary mod-tab-btn' : 'secondary mod-tab-btn',
        textContent: label,
      });
      btn.addEventListener('click', () => {
        viewState.tab = key;
        render(state, activeBranch);
      });
      tabBar.append(btn);
    }

    // 3. Filter Bar (for catalog & used)
    const filterBar = el('div', { className: 'mod-filters' });
    if (viewState.tab === 'catalog' || viewState.tab === 'used') {
      const brandSel = el('select', { 'aria-label': 'Marka filtresi' });
      brandSel.append(new Option('Tüm Markalar', ''));
      for (const b of EXHAUST_BRANDS) brandSel.append(new Option(b, b));
      brandSel.value = viewState.brand;
      brandSel.addEventListener('change', () => { viewState.brand = brandSel.value; render(state, activeBranch); });

      const priceInput = el('input', {
        type: 'number',
        placeholder: 'Maks. Fiyat (TL)',
        value: viewState.maxPrice,
        min: 0,
        step: 500,
        'aria-label': 'Maksimum fiyat filtresi',
      });
      priceInput.addEventListener('change', () => { viewState.maxPrice = priceInput.value; render(state, activeBranch); });

      const showAllLabel = el('label', { className: 'mod-toggle-all' });
      const showAllCheck = el('input', { type: 'checkbox', checked: viewState.showAllParts });
      showAllCheck.addEventListener('change', () => { viewState.showAllParts = showAllCheck.checked; render(state, activeBranch); });
      showAllLabel.append(showAllCheck, el('span', { textContent: 'Tüm kataloğu göster (uyumsuzlar dahil)' }));

      filterBar.append(brandSel, priceInput, showAllLabel);

      if (viewState.showAllParts) {
        const modelSel = el('select', { 'aria-label': 'Model filtresi' });
        modelSel.append(new Option('Tüm Modeller', ''));
        for (const m of catalog) modelSel.append(new Option(m.name, m.id));
        modelSel.value = viewState.modelId;
        modelSel.addEventListener('change', () => { viewState.modelId = modelSel.value; render(state, activeBranch); });

        const yearInput = el('input', {
          type: 'number',
          placeholder: 'Yıl (ör. 2024)',
          value: viewState.year,
          min: 2005,
          max: 2026,
          'aria-label': 'Model yılı filtresi',
        });
        yearInput.addEventListener('change', () => { viewState.year = yearInput.value; render(state, activeBranch); });
        filterBar.append(modelSel, yearInput);
      }
    }

    // 4. Tab Content
    const list = el('div', { className: 'mod-list' });

    if (viewState.tab === 'catalog' || viewState.tab === 'used') {
      const items = filterStoreParts({
        brand: viewState.brand,
        modelId: viewState.showAllParts ? viewState.modelId : '',
        year: viewState.showAllParts && viewState.year ? Number(viewState.year) : null,
        maxPrice: viewState.maxPrice ? Number(viewState.maxPrice) : null,
        onlyCompatibleBike: !viewState.showAllParts ? selectedBike : null,
        includeUsed: viewState.tab === 'used',
        day: state.day,
      }).filter(item => (viewState.tab === 'used' ? item.isUsed : !item.isUsed));

      if (!items.length) {
        list.append(el('p', {
          className: 'muted',
          textContent: selectedBike && !viewState.showAllParts
            ? `${selectedBike.name} (${selectedBike.year}) ile uyumlu egzoz bulunamadı.`
            : 'Seçilen filtrelere uygun egzoz bulunamadı.',
        }));
      }

      for (const item of items) {
        const p = item.part;
        const ship = partShippingQuote(p, activeBranch, { isUsed: item.isUsed });
        const fit = selectedBike ? checkExhaustCompatibility(selectedBike, p, { ignoreStage: true }) : { compatible: false, reason: 'Motosiklet seçilmedi.' };
        const card = el('article', { className: 'card mod-card' });

        const thumb = el('canvas', { className: 'mod-part-thumb', width: 140, height: 84 });
        drawExhaustThumbnail(thumb, { ...p, damage: item.damage ?? 0 });

        const body = el('div', { className: 'mod-card-body' });
        const title = el('h3', { textContent: formatPartTitle(p) });
        const sysLabel = SYSTEM_LABELS[p.systemType] ?? p.systemType;
        const matLabel = MATERIAL_LABELS[p.material] ?? p.material;
        const verifLabel = VERIFICATION_LABELS[p.verificationStatus] ?? 'Katalog Kayıtlı';
        const meta = el('p', {
          className: 'muted',
          textContent: `${sysLabel} · ${matLabel} · ${verifLabel} · ${trLegalityLabel(p)}`,
        });
        const condLine = item.isUsed
          ? el('p', { textContent: `Kondisyon: %${item.condition} · Hasar: %${item.damage} · ${item.sellerNote}` })
          : el('p', { textContent: `Sıfır · Montaj: ~${p.installMinutes} dk · Performans: +${p.performanceEffect.hpDelta} PS` });
        const totalCost = item.price + ship.shippingFee;
        const priceLine = el('p', {
          className: 'mod-price',
          textContent: `Fiyat: ${money(item.price)} + Kargo: ${money(ship.shippingFee)} (${ship.deliveryDays} gün) · Toplam: ${money(totalCost)}`,
        });

        const actions = el('div', { className: 'mod-card-actions' });
        if (selectedBike && fit.compatible) {
          const previewBtn = el('button', {
            type: 'button',
            className: 'secondary mod-action-btn',
            textContent: 'Üzerinde Önizle',
          });
          previewBtn.addEventListener('click', () => {
            viewState.previewPart = {
              partId: p.id,
              systemType: p.systemType,
              material: p.material,
              damage: item.damage ?? 0,
              title: formatPartTitle(p),
            };
            render(state, activeBranch);
            hero.scrollIntoView({ behavior: 'smooth', block: 'start' });
          });
          actions.append(previewBtn);
        } else if (selectedBike && !fit.compatible) {
          body.append(el('p', { className: 'mod-incompatible-reason', textContent: `Uyumsuz: ${fit.reason}` }));
        }

        const buyBtn = el('button', {
          type: 'button',
          className: 'primary mod-action-btn',
          textContent: `Satın Al (${money(totalCost)})`,
          disabled: state.cash < totalCost,
        });
        if (state.cash < totalCost) buyBtn.title = 'Yeterli nakit yok.';
        buyBtn.addEventListener('click', () => {
          if (buyBtn.disabled) return;
          buyBtn.disabled = true;
          runAction('buyPart', p.id, {
            isUsed: item.isUsed,
            condition: item.condition,
            damage: item.damage,
            price: item.price,
          }, activeBranch.id);
        });
        actions.append(buyBtn);

        body.append(title, meta, condLine, priceLine, actions);
        card.append(thumb, body);
        list.append(card);
      }
    } else if (viewState.tab === 'orders') {
      if (!state.partOrders.length) {
        list.append(el('p', { className: 'muted', textContent: 'Bekleyen parça siparişi bulunmuyor.' }));
      }
      for (const ord of state.partOrders) {
        const p = ord.partInstance;
        const bName = state.branches.find(b => b.id === ord.branchId)?.name ?? `Şube ${ord.branchId}`;
        const card = el('article', { className: 'card mod-card' });
        const thumb = el('canvas', { className: 'mod-part-thumb', width: 140, height: 84 });
        drawExhaustThumbnail(thumb, p);
        const body = el('div', { className: 'mod-card-body' });
        body.append(
          el('h4', { textContent: formatPartTitle(p) }),
          el('p', { className: 'muted', textContent: `${SOURCE_LABELS[p.source] ?? 'Sipariş'} · Hedef: ${bName}` }),
          el('p', { textContent: `Tahmini Teslimat: Gün ${ord.etaDay}` })
        );
        card.append(thumb, body);
        list.append(card);
      }
    } else {
      // Parça Stoğu
      if (!activeBranch.partsInventory.length) {
        list.append(el('p', { className: 'muted', textContent: `${activeBranch.name} parça stoğu boş.` }));
      }
      for (const inv of activeBranch.partsInventory) {
        const card = el('article', { className: 'card mod-card' });
        const thumb = el('canvas', { className: 'mod-part-thumb', width: 140, height: 84 });
        drawExhaustThumbnail(thumb, inv);

        const body = el('div', { className: 'mod-card-body' });
        const sellVal = usedPartValue(inv.partId, inv.condition, inv.damage);
        const sysLabel = SYSTEM_LABELS[inv.systemType] ?? inv.systemType;
        const srcLabel = SOURCE_LABELS[inv.source] ?? 'Stok Parçası';

        body.append(
          el('h4', { textContent: formatPartTitle(inv) }),
          el('p', { className: 'muted', textContent: `${sysLabel} · ${srcLabel} · Kondisyon: %${inv.condition} · Hasar: %${inv.damage}` })
        );

        const controls = el('div', { className: 'mod-card-actions' });
        if (selectedBike) {
          const tpl = inv.systemType === 'original' ? inv : (exhaustById(inv.partId) ?? inv);
          const fit = checkExhaustCompatibility(selectedBike, tpl);
          const quote = fit.compatible ? exhaustInstallQuote(selectedBike, tpl, activeBranch) : null;

          if (fit.compatible && inv.systemType !== 'original') {
            const previewBtn = el('button', {
              type: 'button',
              className: 'secondary mod-action-btn',
              textContent: 'Üzerinde Önizle',
            });
            previewBtn.addEventListener('click', () => {
              viewState.previewPart = {
                partId: inv.partId,
                systemType: inv.systemType,
                material: inv.material,
                damage: inv.damage ?? 0,
                title: formatPartTitle(inv),
              };
              render(state, activeBranch);
              hero.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
            controls.append(previewBtn);
          }

          const installBtn = el('button', {
            type: 'button',
            className: 'primary mod-action-btn',
            disabled: !fit.compatible,
            textContent: fit.compatible
              ? `Motosiklete Tak (${money(quote.laborCost)} · ~${quote.durationMin} dk)`
              : 'Montaj Uyumsuz',
          });
          installBtn.addEventListener('click', () => {
            if (installBtn.disabled || !fit.compatible) return;
            installBtn.disabled = true;
            viewState.previewPart = null;
            runAction('startInstallExhaust', selectedBike.id, { partUid: inv.uid, retainStock: true }, activeBranch.id);
          });
          controls.append(installBtn);

          if (!fit.compatible) {
            body.append(el('p', { className: 'mod-incompatible-reason', textContent: fit.reason }));
          }
        }

        const otherBranches = state.branches.filter(b => b.id !== activeBranch.id);
        if (otherBranches.length) {
          const brSel = el('select', { 'aria-label': 'Transfer edilecek şube' });
          for (const br of otherBranches) brSel.append(new Option(br.name, br.id));
          const trBtn = el('button', {
            type: 'button',
            className: 'secondary mod-action-btn',
            textContent: 'Şubeye Transfer (150 TL)',
          });
          trBtn.addEventListener('click', () => {
            if (trBtn.disabled) return;
            trBtn.disabled = true;
            runAction('transferPart', inv.uid, Number(brSel.value), activeBranch.id);
          });
          controls.append(brSel, trBtn);
        }

        const sellBtn = el('button', {
          type: 'button',
          className: 'secondary mod-action-btn',
          textContent: `Sat (${money(sellVal)})`,
        });
        sellBtn.addEventListener('click', () => {
          if (sellBtn.disabled) return;
          sellBtn.disabled = true;
          runAction('sellPart', inv.uid, null, activeBranch.id);
        });
        controls.append(sellBtn);

        body.append(controls);
        card.append(thumb, body);
        list.append(card);
      }
    }

    container.replaceChildren(hero, tabBar, filterBar, list);
  }

  return { render, openForBike };
}
