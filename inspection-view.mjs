import { PARTS } from './damage.mjs?v=0.26-521';
import { availableInspectors, workshopLevel } from './business.mjs?v=0.26-521';
import {
  INSPECTION_STATUS_META,
  PACKAGES,
  SYSTEMS,
  isReportStale,
  systemSeverityStatus,
} from './risk.mjs?v=0.26-521';

function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

function normalizeAreaEntry(area, rawEntry, activeSet, histSet) {
  if (!rawEntry || !rawEntry.checked) {
    return { area, checked: false, codes: [], activeCodes: [], historyCodes: [], status: 'gray' };
  }
  const codes = Array.isArray(rawEntry.codes) ? rawEntry.codes : [];
  const activeCodes = Array.isArray(rawEntry.activeCodes)
    ? rawEntry.activeCodes
    : codes.filter(c => activeSet.has(c));
  const historyCodes = Array.isArray(rawEntry.historyCodes)
    ? rawEntry.historyCodes
    : codes.filter(c => histSet.has(c) && !activeSet.has(c));
  const status = rawEntry.status ?? systemSeverityStatus(true, activeCodes, historyCodes);
  return { area, checked: true, codes, activeCodes, historyCodes, status };
}

export function renderInspectionReportCard(report, bike, { countdownText, money } = {}) {
  const details = el('details', '', 'risk-panel inspection-report-card');
  const pkg = PACKAGES[report.package];
  const baseTitle = report.title ?? `${pkg ? pkg.label : 'Ekspertiz'} ekspertiz`;
  const stale = bike ? isReportStale(bike, report) : Boolean(report.stale);
  const statusSummary = !report.result
    ? 'İnceleniyor'
    : stale
      ? 'Rapor hazır · Güncel değil'
      : 'Rapor hazır';
  details.append(el('summary', `${baseTitle} · ${statusSummary}`));

  if (!report.result) {
    details.open = true;
    const due = el('p', countdownText ? countdownText(report.due) : '', 'spec');
    if (report.due !== undefined) due.dataset.due = report.due;
    details.append(due);
    return details;
  }

  const meta = el('div', '', 'inspection-report-meta');
  const sourceLabel = report.source === 'internal' ? 'Dahili atölye' : 'Harici ekspertiz';
  const staffText = report.inspectorName ? ` · Uzman: ${report.inspectorName}` : '';
  const dayText = Number.isSafeInteger(report.completedDay) ? ` · Gün ${report.completedDay}` : '';
  const pkgText = pkg ? `${pkg.label} paket` : 'Ekspertiz';
  meta.append(el('p', `${pkgText} · ${sourceLabel}${dayText}${staffText}`, 'spec'));
  if (stale) {
    meta.append(el('p', 'Tamir veya yeni hasar sonrası güncelliğini yitirdi.', 'spec inspection-stale-note'));
  }
  details.append(meta);

  const byArea = new Map((report.result ?? []).map(entry => [entry.area, entry]));
  const activeSet = new Set(bike?.faults ?? []);
  const histSet = new Set(bike?.damageHistory ?? []);
  const list = el('ul', '', 'parts inspection-system-list');
  let hasGreen = false;
  const permanentFound = new Set();

  for (const area of Object.keys(SYSTEMS)) {
    const entry = normalizeAreaEntry(area, byArea.get(area), activeSet, histSet);
    const li = el('li', '', `insp-system-row insp-status--${entry.status}`);
    const badge = el('span', SYSTEMS[area], 'insp-system-name');
    let detailText;
    if (!entry.checked) {
      detailText = INSPECTION_STATUS_META.gray.label;
    } else if (!entry.codes.length) {
      hasGreen = true;
      detailText = 'Sorun tespit edilmedi';
    } else {
      const names = entry.codes.map(code => {
        const name = PARTS[code]?.name ?? code;
        if (PARTS[code]?.kind !== 'maintenance') permanentFound.add(name);
        return entry.historyCodes.includes(code) && !entry.activeCodes.includes(code)
          ? `${name} (geçmiş kayıt)`
          : name;
      });
      detailText = names.join(', ');
    }
    const statusLabel = el('span', detailText, 'insp-system-detail');
    li.append(badge, statusLabel);
    list.append(li);
  }
  details.append(list);

  if (permanentFound.size) {
    details.append(el('p', `Kalıcı hasar geçmişi: ${[...permanentFound].join(', ')}`, 'spec inspection-permanent-note'));
  }
  if (hasGreen) {
    details.append(el('p', 'Yeşil işaretli sistemler tespit edilen bulgu olmadığını gösterir; kesin arızasız garantisi değildir.', 'spec inspection-disclaimer'));
  }
  if (money && Number.isFinite(report.cost) && report.cost > 0) {
    details.append(el('p', `Ekspertiz maliyeti: ${money(report.cost)}`, 'spec'));
  }
  return details;
}

export function renderInspectionHistoryPanel(bike, helpers = {}) {
  const history = Array.isArray(bike?.inspectionHistory) ? bike.inspectionHistory : [];
  const archive = Array.isArray(bike?.verifiedFindingsArchive) ? bike.verifiedFindingsArchive : [];
  if (history.length <= 1 && !archive.length) return null;

  const panel = el('details', '', 'risk-panel inspection-history-panel');
  panel.append(el('summary', `Ekspertiz geçmişi (${history.length}) · Arşiv (${archive.length})`));

  if (history.length) {
    const older = history.slice(0, -1).reverse();
    for (const rep of older) {
      panel.append(renderInspectionReportCard(rep, bike, helpers));
    }
  }

  if (archive.length) {
    const archTitle = el('h3', 'Doğrulanmış bulgu arşivi');
    const ul = el('ul', '', 'parts inspection-archive-list');
    for (const item of [...archive].reverse()) {
      const partName = PARTS[item.code]?.name ?? item.code;
      const pkgLabel = PACKAGES[item.package]?.label ?? item.package;
      const statusText = item.repaired
        ? `Tamir edildi (Gün ${item.repairedDay ?? item.detectedDay})`
        : 'Aktif';
      const permText = item.permanent ? ' · Kalıcı hasar kaydı' : '';
      ul.append(el('li', `${partName} · Gün ${item.detectedDay} (${pkgLabel}) · ${statusText}${permText}`));
    }
    panel.append(archTitle, ul);
  }

  return panel;
}

export function renderGarageInspectionControls(bike, branch, cash, { actionButton, money } = {}) {
  if (!bike || !['unchecked', 'inspected', 'ready'].includes(bike.stage)) return null;
  const wrap = el('details', '', 'risk-panel inspection-controls');
  const stale = bike.garageInspection ? isReportStale(bike, bike.garageInspection) : false;
  wrap.open = bike.stage === 'unchecked' || stale;
  const heading = bike.stage === 'unchecked'
    ? 'Ekspertiz seçenekleri'
    : 'Tekrar ekspertiz ve paket yükseltme';
  wrap.append(el('summary', heading));

  const lvl = workshopLevel(branch);
  const inspectors = availableInspectors(branch);

  const extGroup = el('div', '', 'inspection-package-group');
  extGroup.append(el('h3', 'Harici ekspertiz'));
  for (const [id, plan] of Object.entries(PACKAGES)) {
    const btn = actionButton(
      `${plan.label} · ${money(plan.cost)}`,
      'inspect',
      bike.id,
      cash < plan.cost,
      id,
    );
    btn.classList.add('inspection-action-btn');
    const desc = el('p', `${plan.areas.length}/9 sistem · Harici uzman`, 'spec');
    extGroup.append(btn, desc);
  }
  wrap.append(extGroup);

  const intGroup = el('div', '', 'inspection-package-group');
  intGroup.append(el('h3', 'Şirket içi ekspertiz'));
  if (!inspectors.length) {
    intGroup.append(el('p', 'Dahili ekspertiz için şubede uygun ekspertiz uzmanı gerekiyor.', 'spec'));
  }
  for (const [id, plan] of Object.entries(PACKAGES)) {
    const levelOk = lvl >= plan.minWorkshopLevel;
    const cashOk = cash >= (plan.internalCost ?? 0);
    const disabled = !inspectors.length || !levelOk || !cashOk;
    const costText = plan.internalCost ? money(plan.internalCost) : 'Sarf 0 TL';
    const btn = actionButton(
      `${plan.label} · ${costText} · ${plan.hours} sa`,
      'internal-inspect',
      bike.id,
      disabled,
      id,
    );
    btn.classList.add('inspection-action-btn');
    const reqNote = !levelOk
      ? `En az Seviye ${plan.minWorkshopLevel} atölye gerekiyor`
      : `${plan.areas.length}/9 sistem · Seviye ${plan.minWorkshopLevel}+`;
    intGroup.append(btn, el('p', reqNote, 'spec'));
  }
  wrap.append(intGroup);

  return wrap;
}
