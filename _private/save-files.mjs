import {loadGame, readStoredSave, synchronize, STORAGE_KEY, LEGACY_STORAGE_KEY, BUSINESS_STORAGE_KEY,
  PREVIOUS_STORAGE_KEY, MARKET_STORAGE_KEY, DAMAGE_STORAGE_KEY, TURKEY_STORAGE_KEY, FINANCE_STORAGE_KEY,
  CLOCK_STORAGE_KEY, validBike, validMoney} from '../game.mjs?v=0.21.1-release-split';
import {BRANCH_TIERS} from '../business.mjs?v=0.16.1';
import {persistGame} from '../time-store.mjs?v=0.21.1-release-split';
import {Inflate} from '../vendor/pako/pako.mjs?v=0.21.1-stage1';

export const MAX_SAVE_FILE = 48 * 1024 * 1024;
const MAX_EXPANDED_SAVE = 128 * 1024 * 1024;
const PREFIX = 'motor:gzip:1:';

export function decodeSaveFile(raw) {
  try {
    if (raw.length>MAX_SAVE_FILE) throw new Error('Kayıt dosyası çok büyük.');
    if (!raw.startsWith(PREFIX)) return JSON.parse(raw);
    const bytes = Uint8Array.from(atob(raw.slice(PREFIX.length)),character=>character.charCodeAt(0));
    const decoder = new TextDecoder('utf-8',{fatal:true});
    const inflate = new Inflate();
    let size = 0;
    const chunks = [];
    inflate.onData = chunk=>{
      size += chunk.length;
      if (size>MAX_EXPANDED_SAVE) throw new Error('Kayıt dosyası çok büyük.');
      chunks.push(decoder.decode(chunk,{stream:true}));
    };
    if (!inflate.push(bytes,true) || inflate.err || !inflate.ended) throw new Error('Eksik kayıt.');
    return JSON.parse(chunks.join('')+decoder.decode());
  } catch (cause) {
    throw new Error('Kayıt okunamadı. Mevcut kayıt korunuyor.',{cause});
  }
}

export function validateSaveFile(state,{completeArchive=false}={}) {
  const keys = [null,LEGACY_STORAGE_KEY,BUSINESS_STORAGE_KEY,PREVIOUS_STORAGE_KEY,MARKET_STORAGE_KEY,
    DAMAGE_STORAGE_KEY,TURKEY_STORAGE_KEY,FINANCE_STORAGE_KEY,CLOCK_STORAGE_KEY,STORAGE_KEY];
  const key = completeArchive && state?.version===10
    ? STORAGE_KEY : Number.isInteger(state?.version) && keys[state.version];
  if (!key) throw new Error('Bu kayıt sürümü desteklenmiyor.');
  const migrated = loadGame({getItem:name=>name===key ? JSON.stringify(state) : null});
  const {inbox:box,competition,economy,waitingReturns,inspectionArchive} = migrated;
  if ((waitingReturns !== undefined && (!Array.isArray(waitingReturns) ||
        waitingReturns.some(row=>!row || !validBike(row.bike)))) ||
      (inspectionArchive !== undefined && (!Array.isArray(inspectionArchive) ||
        inspectionArchive.some(row=>!row || (row.listing != null && !validBike(row.listing))))) ||
      (box !== undefined && (!Number.isSafeInteger(box?.sequence) || !Array.isArray(box.items) ||
        !box.muted || typeof box.muted!=='object' || Array.isArray(box.muted) ||
        box.items.some(row=>!Number.isSafeInteger(row?.id) || typeof row.type!=='string' ||
          !Number.isFinite(row.time)))) ||
      (competition !== undefined && (!Array.isArray(competition?.companies) ||
        !Array.isArray(competition.retired) || !Array.isArray(competition.news) ||
        competition.companies.some(company=>!company || !validMoney(company.cash) ||
          !validMoney(company.debt) || !Array.isArray(company.branches) ||
          company.branches.some(branch=>!branch || !BRANCH_TIERS[branch.tier]) ||
          !Array.isArray(company.stock) || company.stock.some(bike=>!validMoney(bike?.value)) ||
          !Array.isArray(company.history) || company.history.some(row=>!Array.isArray(row))))) ||
      (economy !== undefined && (!Number.isSafeInteger(economy?.day) ||
        !Array.isArray(economy.supply) || !economy.supply.every(Number.isFinite) ||
        !Array.isArray(economy.history) || economy.history.some(row=>!Number.isSafeInteger(row?.day) ||
          !['samples','counts','index'].every(key=>Array.isArray(row[key]))) ||
        !['cycle','inflation','exchange','newPrice','growth','parts'].every(key=>Number.isFinite(economy.macro?.[key]))))) {
    throw new Error('Kayıt biçimi geçersiz.');
  }
  return migrated;
}

export function exportSave(storage,lock) {
  return lock(overflow=>overflow?.raw ?? readStoredSave(storage).raw);
}

export function importSave(storage,lock,candidate,wall=Date.now()) {
  return lock(overflow=>{
    let previousRevision = 0;
    try {
      const raw = overflow?.raw;
      previousRevision = loadGame(raw == null ? storage : {getItem:()=>raw}).clock?.revision ?? 0;
    } catch {
      // A valid file can also recover an unreadable current save.
    }
    const input = candidate.clock ? {...candidate,clock:{...candidate.clock,wall}} : candidate;
    const {state} = synchronize(input,wall);
    const restored = {...state,clock:{...state.clock,revision:Math.max(previousRevision,state.clock.revision ?? 0)+1}};
    const saved = persistGame(storage,overflow,restored);
    return {state:restored,indexed:saved.indexed};
  });
}
