// Only decoded save objects enter this migration. Never mutate live game state.
const pending = new WeakSet();
export const needsCleanBackup = state => pending.has(state);
const paid = value => Number.isSafeInteger(value) && value > 0;
const categories = new Set(['mod_part_purchase','mod_part_sale','mod_labor']);

export function cleanModifications(state,models,archived=[]) {
  if (![9,10].includes(state?.version) || !Array.isArray(state.branches) ||
      !Array.isArray(state.ledger) || !Number.isFinite(state.cash) || state.cash < 0) return;
  const owned = new Map();
  const jobs = [];
  let found = state.partOrders !== undefined;
  function collect(part, order, bike) {
    if (!part?.uid || typeof part.uid !== 'string' || part.systemType === 'original' ||
        !['new','used_market'].includes(part.source) || !paid(part.boughtPrice) ||
        !part.brand || !part.productCode || !part.productName) return;
    const previous = owned.get(part.uid);
    if (previous && JSON.stringify([part.partId,part.boughtPrice,part.productCode]) !==
        JSON.stringify([previous.part.partId,previous.part.boughtPrice,previous.part.productCode])) {
      throw new Error('Çakışan parça kimliği. Eski kayıt korunuyor.');
    }
    owned.set(part.uid,{part:previous?.bike ? previous.part : part,order:order ?? previous?.order,bike:bike ?? previous?.bike});
  }
  for (const order of state.partOrders ?? []) collect(order.partInstance,order);
  delete state.partOrders;
  for (const branch of state.branches) {
    if (branch.partsInventory !== undefined) found = true;
    for (const part of branch.partsInventory ?? []) collect(part);
    delete branch.partsInventory;
    for (const bike of branch.garage) {
      if (!bike.mods && !bike.modJob && bike.stage !== 'modifying') continue;
      found = true;
      collect(bike.mods?.exhaust,null,bike);
      const job = bike.modJob;
      if (bike.stage === 'modifying') {
        bike.stage = job?.returnStage === 'ready' ? 'ready' : 'inspected';
        if (job?.action === 'install') collect(job.pendingPart);
        if (['install','remove'].includes(job?.action) && paid(job.cost)) jobs.push({job,bike,branch});
      }
      delete bike.mods;
      delete bike.modJob;
    }
  }
  if (alignMarket(state.economy,models)) pending.add(state);
  if (!found) return;
  pending.add(state);
  if (state.cleanupV024 || archived.some(r=>r.category==='cleanup_credit') || state.ledger.some(r=>r.category==='cleanup_credit')) return;
  // Ledger is newest first. One sale retires one purchase, even if a stale
  // inventory copy survived. Legacy receipts contain no UID.
  const receipts = [];
  const labor = [];
  for (const row of [...state.ledger,...archived].reverse()) {
    if (!categories.has(row?.category)) continue;
    if (row.category === 'mod_part_purchase' && row.kind === 'expense' && paid(row.amount)) receipts.push(row);
    if (row.category === 'mod_part_sale' && row.kind === 'income') {
      const i = receipts.findIndex(r=>r.model===row.model &&
        r.label===row.label.replace(/ parça satışı$/u,' parça siparişi'));
      if (i>=0) receipts.splice(i,1);
    }
    if (row.category === 'mod_labor' && row.kind === 'expense') labor.push(row);
  }
  let total = 0, items = 0, work = 0;
  // Match outstanding orders first, since they retain freight and branch.
  for (const {part,order,bike} of [...owned.values()].sort((a,b)=>Number(!!b.order)-Number(!!a.order))) {
    const matches = receipts.filter(r=>r.model===part.productName &&
      r.label===part.brand+' '+part.productCode+' parça siparişi' && r.amount>=part.boughtPrice &&
      (!order || (r.branchId===order.branchId && r.day===order.orderedDay &&
       Number.isSafeInteger(order.shippingFee) && order.shippingFee>=0 &&
       r.amount===part.boughtPrice+order.shippingFee)));
    if (!matches.length || matches.some(r=>r.amount!==matches[0].amount)) continue;
    const receipt = matches[0];
    receipts.splice(receipts.indexOf(receipt),1);
    total += receipt.amount; // A single debit includes freight.
    items++;
    if (bike && part.costAddedToBike===part.boughtPrice && bike.spent>=part.boughtPrice)
      bike.spent -= part.boughtPrice;
  }
  for (const {job,bike,branch} of jobs) {
    const label = bike.name+' egzoz '+(job.action==='install'?'montaj':'söküm')+' işçiliği';
    const i = labor.findIndex(r=>r.branchId===branch.id && r.model===bike.name &&
      r.label===label && r.amount===job.cost);
    if (i<0 || !(bike.spent>=job.cost)) continue;
    labor.splice(i,1);
    bike.spent -= job.cost;
    total += job.cost;
    work++;
  }
  if (total) {
    state.cash = Math.round((state.cash+total)*100)/100;
    state.ledger.unshift({day:state.day,branchId:null,kind:'income',category:'cleanup_credit',
      amount:total,label:'v0.24 parça ve işçilik iadesi'});
  }
  state.cleanupV024 = {total,items,work,unverified:owned.size-items+jobs.length-work};
}

// Legacy market arrays are positional. Insert an empty RKS observation
// without assigning the next manufacturer's prices to the new model.
export function alignMarket(market,models) {
  const position = models.findIndex(model=>model.id==='rks-rz125');
  if (position<0 || !market) return false;
  let changed = false;
  for (const [supply,local] of [['supply','localSupply'],['pricingSupply','pricingLocalSupply']]) {
    if (market[supply]?.length!==models.length-1) continue;
    market[supply].splice(position,0,5);
    if (market[local]) market[local]=Object.fromEntries(Object.entries(market[local])
      .map(([key,value])=>[Number(key)>=81*position ? Number(key)+81 : key,value]));
    changed = true;
  }
  for (const row of market.history ?? []) {
    if (row.samples?.length!==models.length-1) continue;
    row.samples.splice(position,0,null);
    row.counts.splice(position,0,0);
    row.index.splice(position,0,null);
    changed = true;
  }
  return changed;
}
