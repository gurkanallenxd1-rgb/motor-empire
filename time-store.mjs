import {serviceAudit} from './service-audit.mjs?v=0.26-561';
import { needsCleanBackup } from './cleanup-v024.mjs?v=0.26-561';
import { loadGame, perform, saveGame, STORAGE_KEY, synchronize } from './game.mjs?v=0.26-561';
import { decodeArchiveChunk, encodeArchiveChunk, encodeSave, SaveWriteError } from './save-codec.mjs?v=0.26-561';
import { ACTIVE_WINDOW_DAYS, compactState, legacyFinanceReader } from './save-archive.mjs?v=0.26-561';

const DB_NAME = 'motor-empire-clock';
const DB_VERSION = 2;

// On browsers without Web Locks this transaction also serializes tabs.
function idbLock(indexedDB) {
  let database;
  const openDb = () => {
    database ??= new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('lock')) db.createObjectStore('lock');
        if (!db.objectStoreNames.contains('archive_chunks')) db.createObjectStore('archive_chunks', { keyPath: 'id' });
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => { db.close(); database = undefined; };
        resolve(db);
      };
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error('Kayıt kilidi açılamadı.'));
    }).catch(error => { database = undefined; throw error; });
    return database;
  };

  return task => openDb().then(db => new Promise((resolve, reject) => {
    const stores = db.objectStoreNames.contains('archive_chunks') ? ['lock', 'archive_chunks'] : ['lock'];
    const tx = db.transaction(stores, 'readwrite');
    const lockStore = tx.objectStore('lock');
    const chunkStore = stores.includes('archive_chunks') ? tx.objectStore('archive_chunks') : null;
    const reqActive = lockStore.get('active-save');
    const reqBackup = lockStore.get('last-good');
    let activeVal, backupVal;
    let readyCount = 0;
    let result, failure, writeErr;

    let archived, reconciled;
    function readReceipts(ids, reader) {
      archived = [];
      const remaining = [...new Set(ids)];
      // Read newest first, one chunk at a time. Never retain whole careers in RAM.
      function next() {
        if (!remaining.length) {
          if (reader) reconciled=reader.finish();
          return runTask();
        }
        const id = remaining.pop();
        const request = chunkStore.get(id);
        request.onsuccess = () => {
          try {
            const chunk = decodeArchiveChunk(request.result);
            if (chunk.id !== id) throw new Error('Arşiv kimliği uyuşmuyor.');
            reader?.read(chunk);
            for (const row of chunk.ledger) {
              if (row.category?.startsWith('mod_') || row.category==='cleanup_credit') archived.push(row);
            }
            next();
          } catch (error) { failure = error; tx.abort(); }
        };
      }
      next();
    }
    const runTask = () => {
      try {
        result = task({
          readReceipts: chunkStore && readReceipts, archived, reconciled,
          raw: activeVal ?? null,
          backupRaw: backupVal ?? null,
          write: (raw, prevGoodRaw) => {
            try {
              if (prevGoodRaw && prevGoodRaw !== raw) lockStore.put(prevGoodRaw, 'last-good');
              writeErr = lockStore.put(raw, 'active-save');
            } catch (error) { throw new SaveWriteError(error); }
          },
          backupClean: raw => lockStore.put(raw, 'pre-v024'),
          writeMigrationBackup: raw => {
            try {
              if (raw) lockStore.put(raw, 'migration-backup');
            } catch (error) { throw new SaveWriteError(error); }
          },
          writeChunk: chunkRecord => {
            if (!chunkStore) throw new Error('Arşiv deposu kullanılamıyor.');
            try {
              writeErr = chunkStore.put(chunkRecord);
            } catch (error) { throw new SaveWriteError(error); }
          },
        });
      } catch (error) {
        failure = error;
        tx.abort();
      }
    };

    reqActive.onsuccess = () => { activeVal = reqActive.result; if (++readyCount === 2) runTask(); };
    reqBackup.onsuccess = () => { backupVal = reqBackup.result; if (++readyCount === 2) runTask(); };
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(failure ?? (writeErr ? new SaveWriteError(writeErr.error ?? tx.error)
      : tx.error ?? new Error('Kayıt kilidi kaybedildi.')));
  }));
}

export function saveLock(navigator, indexedDB) {
  const transaction = indexedDB ? idbLock(indexedDB) : null;
  if (navigator.locks?.request) return task => navigator.locks.request('motor-empire-game',
    () => transaction ? transaction(task) : task());
  return transaction ?? (() => Promise.reject(new Error('Kayıt kilidi açılamadı.')));
}

export function readArchiveChunks(indexedDB, chunkIds) {
  if (!indexedDB || !chunkIds?.length) return Promise.resolve([]);
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('lock')) db.createObjectStore('lock');
      if (!db.objectStoreNames.contains('archive_chunks')) db.createObjectStore('archive_chunks', { keyPath: 'id' });
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('archive_chunks')) { db.close(); resolve([]); return; }
      const tx = db.transaction('archive_chunks', 'readonly');
      const store = tx.objectStore('archive_chunks');
      const results = [];
      let pending = chunkIds.length;
      for (const id of chunkIds) {
        const getReq = store.get(id);
        getReq.onsuccess = () => {
          try {
            if (getReq.result) results.push(decodeArchiveChunk(getReq.result));
          } catch (err) {
            reject(err);
            return;
          }
          if (--pending === 0) resolve(results);
        };
        getReq.onerror = () => reject(getReq.error);
      }
      tx.oncomplete = () => db.close();
    };
  });
}

// Called inside the same storage lock for every committed game update.
export function persistGame(storage, overflow, state, { prevRaw = null, forceCompact = false } = {}) {
  let targetState = state;
  let wroteChunks = 0;

  // Compact into cold archive chunks when IDB chunk store is available and active window exceeded.
  if (overflow?.writeChunk && (forceCompact || state.day > ACTIVE_WINDOW_DAYS + 30 || state.version === 10)) {
    const { activeState, chunks, changed } = compactState(state);
    if (changed) {
      targetState = { ...activeState, version: 10 };
      for (const chunk of chunks) {
        overflow.writeChunk(encodeArchiveChunk(chunk));
        wroteChunks++;
      }
    }
  }

  const hasArchive = Boolean(targetState.archiveSummary?.chunkIds?.length || targetState.version === 10);
  if (!hasArchive && overflow?.raw == null) {
    try {
      saveGame(storage, targetState);
      return { raw: storage.getItem(STORAGE_KEY), indexed: false, state: targetState, wroteChunks };
    } catch (failure) {
      if (!overflow || failure.cause?.name !== 'QuotaExceededError') throw failure;
    }
  }

  if (overflow?.raw == null && overflow?.writeMigrationBackup) {
    const legacyRaw = storage?.getItem?.(STORAGE_KEY);
    if (legacyRaw) overflow.writeMigrationBackup(legacyRaw);
  }

  const raw = encodeSave(targetState, { force: true });
  overflow.write(raw, prevRaw);
  return { raw, indexed: true, state: targetState, wroteChunks };
}

function loadWithFallback(storage, overflow) {
  if (overflow?.raw == null) {
    return { state: loadGame(storage), raw: storage.getItem(STORAGE_KEY), recoveredFromBackup: false };
  }
  try {
    return { state: loadGame({ getItem: () => overflow.raw }), raw: overflow.raw, recoveredFromBackup: false };
  } catch (primaryError) {
    if (overflow.backupRaw) {
      const recovered = loadGame({ getItem: () => overflow.backupRaw });
      return { state: recovered, raw: overflow.backupRaw, recoveredFromBackup: true, primaryError };
    }
    throw primaryError;
  }
}

export function createTimeStore(storage, lock, now = Date.now) {
  let lastRaw;
  let lastState;
  return (action, id, amount, branchId) => lock(overflow => {
    const loaded = (overflow?.raw ?? storage.getItem(STORAGE_KEY)) === lastRaw && lastRaw
      ? { cached: true, state: lastState, raw: lastRaw, recoveredFromBackup: false }
      : loadWithFallback(storage, overflow);
    const raw = loaded.raw;
    let source = loaded.state;

    // Reuse the locked, sequential archive reader. No extra save or backup.
    if (!loaded.cached && source.archiveSummary?.chunkIds?.length && !overflow?.readReceipts && !overflow?.reconciled)
      throw Error("Servis finansı için arşiv okunamadı.");
    if (!loaded.cached && overflow?.readReceipts && !overflow.reconciled) {
      const reader=legacyFinanceReader(source.archiveSummary);
      const ids=source.archiveSummary?.chunkIds??[];
      if(ids.length){
        if(new Set(ids).size!==ids.length)throw Error('Yinelenen arşiv.');
        const audit=serviceAudit(source);
        return overflow.readReceipts(ids,{
          read(chunk){audit.read(chunk);reader?.read(chunk);},
          finish(){
            audit.finish();
            return {summary:reader?.finish()??source.archiveSummary,branches:source.branches};
          }
        });
      }
    }
    if (overflow?.reconciled) source={...source,branches:overflow.reconciled.branches,archiveSummary:overflow.reconciled.summary};
    const cleaning = !loaded.cached && needsCleanBackup(source);
    if (cleaning) {
      if (!raw) throw new Error('Eski kayıt okunamadı.');
      if (source.cleanupV024 && source.archiveSummary?.chunkIds?.length && overflow?.readReceipts) {
        if (!overflow.archived) return overflow.readReceipts(source.archiveSummary.chunkIds);
        source = loadGame({getItem:()=>raw},overflow.archived);
      }
      if (overflow?.backupClean) {
        // Keep both writes in the same transaction, even for localStorage imports.
        overflow.backupClean(raw);
        overflow = {...overflow, raw};
      } else {
        if (overflow?.raw != null) throw new Error('Kayıt yedeklenemedi.');
        storage.setItem(STORAGE_KEY+'.pre-v024',raw);
      }
    }
    if (action === 'refresh') {
      lastRaw = cleaning ? persistGame(storage,overflow,source,{prevRaw:raw}).raw : raw;
      lastState = source;
      return { state: source, recoveredFromBackup: loaded.recoveredFromBackup };
    }

    const wall = now();
    let { state, summary } = synchronize(source, wall);
    let message, error;
    if (action === 'toggle-clock') {
      state = { ...state, clock: { ...state.clock, wall: Math.max(state.clock.wall, wall), paused: !state.clock.paused } };
    } else if (action) {
      try {
        const result = perform(state, action, id, amount, branchId);
        state = result.state;
        message = result.message;
      } catch (failure) { error = failure; }
    }
    if ((action && action !== 'hold-buyer' && !error) || summary?.days || summary?.completed || summary?.delivered || summary?.inspected || summary?.approved || summary?.rides || summary?.complaints || summary?.staffEvents) {
      state = { ...state, clock: { ...state.clock, revision: (state.clock.revision ?? 0) + 1 } };
    }
    const needsV10Migration = Boolean(overflow?.writeChunk && state.version < 10 && state.day > ACTIVE_WINDOW_DAYS + 30);
    const shouldWrite = cleaning || !raw || state !== source || loaded.recoveredFromBackup || needsV10Migration;
    const saved = shouldWrite
      ? persistGame(storage, overflow, state, { prevRaw: loaded.recoveredFromBackup ? null : raw })
      : { raw, state };
    const finalState = saved.state ?? state;
    lastRaw = saved.raw;
    lastState = finalState;
    return {
      state: finalState,
      summary,
      message,
      error,
      indexedWrite: saved.indexed === true,
      recoveredFromBackup: loaded.recoveredFromBackup,
    };
  });
}
