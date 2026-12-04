import { loadGame, perform, saveGame, STORAGE_KEY, synchronize } from './game.mjs?v=0.21.1-release-split';
import { encodeSave, SaveWriteError } from './save-codec.mjs?v=0.21.1-stage1';

// On browsers without Web Locks this transaction also serializes tabs.
function idbLock(indexedDB) {
  let database;
  return task => {
    database ??= new Promise((resolve,reject)=>{
      const request = indexedDB.open('motor-empire-clock',1);
      request.onupgradeneeded = ()=>request.result.createObjectStore('lock');
      request.onsuccess = ()=>{
        const db = request.result;
        db.onversionchange = ()=>{ db.close(); database = undefined; };
        resolve(db);
      };
      request.onerror = ()=>reject(request.error);
      request.onblocked = ()=>reject(new Error('Kayıt kilidi açılamadı.'));
    }).catch(error=>{ database = undefined; throw error; });
    return database.then(db=>new Promise((resolve,reject)=>{
      const tx = db.transaction('lock','readwrite');
      const store = tx.objectStore('lock');
      const request = store.get('active-save');
      let result, failure, write;
      request.onsuccess = ()=>{
        try {
          result = task({raw:request.result ?? null, write:raw=>{
            try { write = store.put(raw,'active-save'); }
            catch (error) { throw new SaveWriteError(error); }
          }});
        } catch (error) {
          failure = error;
          tx.abort();
        }
      };
      tx.oncomplete = ()=>resolve(result);
      tx.onabort = ()=>reject(failure ?? (write ? new SaveWriteError(write.error ?? tx.error)
        : tx.error ?? new Error('Kayıt kilidi kaybedildi.')));
    }));
  };
}

export function saveLock(navigator, indexedDB) {
  const transaction = indexedDB ? idbLock(indexedDB) : null;
  if (navigator.locks?.request) return task=>navigator.locks.request('motor-empire-game',
    ()=>transaction ? transaction(task) : task());
  return transaction ?? (()=>Promise.reject(new Error('Kayıt kilidi açılamadı.')));
}

// Called inside the same storage lock for every committed game update.
export function persistGame(storage,overflow,state) {
  if (overflow?.raw == null) {
    try {
      saveGame(storage,state);
      return {raw:storage.getItem(STORAGE_KEY),indexed:false};
    } catch (failure) {
      if (!overflow || failure.cause?.name !== 'QuotaExceededError') throw failure;
    }
  }
  const raw = encodeSave(state);
  overflow.write(raw);
  return {raw,indexed:true};
}

export function createTimeStore(storage, lock, now = Date.now) {
  let lastRaw;
  let lastState;
  return (action,id,amount,branchId)=>lock(overflow=>{
    const read = () => overflow?.raw ?? storage.getItem(STORAGE_KEY);
    const raw = read();
    const source = raw && raw === lastRaw ? lastState
      : loadGame(overflow?.raw == null ? storage : {getItem:()=>raw});
    if (action === 'refresh') {
      lastRaw = raw;
      lastState = source;
      return {state:source};
    }
    const wall = now();
    let {state,summary} = synchronize(source,wall);
    let message, error;
    if (action === 'toggle-clock') {
      state = {...state,clock:{...state.clock,wall:Math.max(state.clock.wall,wall),paused:!state.clock.paused}};
    } else if (action) {
      try {
        const result = perform(state,action,id,amount,branchId);
        state = result.state;
        message = result.message;
      } catch (failure) { error = failure; }
    }
    if ((action && action !== 'hold-buyer' && !error) || summary?.days || summary?.completed || summary?.delivered || summary?.inspected || summary?.approved || summary?.rides || summary?.complaints || summary?.staffEvents) {
      state = {...state,clock:{...state.clock,revision:(state.clock.revision ?? 0)+1}};
    }
    const saved = !raw || state !== source ? persistGame(storage,overflow,state) : {raw};
    lastRaw = saved.raw;
    lastState = state;
    return {state,summary,message,error,indexedWrite:saved.indexed === true};
  });
}
