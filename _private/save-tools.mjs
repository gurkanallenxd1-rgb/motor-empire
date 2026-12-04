import {saveLock} from '../time-store.mjs?v=0.21.1-release-split';
import {decodeSaveFile, exportSave, importSave, MAX_SAVE_FILE, validateSaveFile} from './save-files.mjs';

const byId = id=>document.getElementById(id);
const lock = saveLock(navigator,indexedDB);
const money = value=>new Intl.NumberFormat('tr-TR').format(value)+' TL';
const showStatus = message=>{ byId('save-file-status').textContent = message; };

byId('save-export').addEventListener('click',async()=>{
  try {
    const raw = await exportSave(localStorage,lock);
    if(raw===null)throw new Error('Dışa aktarılabilir kayıt bulunamadı.');
    const url=URL.createObjectURL(new Blob([raw],{type:'text/plain;charset=utf-8'}));
    const link=document.createElement('a');
    link.href=url;
    link.download='motor-empire-kayit.txt';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  } catch(error) { showStatus(error.message); }
});

const saveFile = byId('save-file');
const saveFileStatus = byId('save-file-status');
const confirmSaveImport = byId('save-import-confirm');
let pendingSave;
let selection = 0;
byId('save-import').addEventListener('click',()=>saveFile.click());
saveFile.addEventListener('change',async()=>{
  const current = ++selection;
  const file = saveFile.files[0];
  saveFile.value = '';
  pendingSave = undefined;
  confirmSaveImport.hidden = true;
  saveFileStatus.textContent = '';
  if (!file) return;
  try {
    if (file.size > MAX_SAVE_FILE) throw new Error('Kayıt dosyası çok büyük.');
    const candidate = validateSaveFile(decodeSaveFile(await file.text()));
    if (current !== selection) return;
    pendingSave = candidate;
    saveFileStatus.textContent = `Gün ${candidate.day} · ${money(candidate.cash)} · ${candidate.branches.length} şube. Onaylarsan mevcut oyun değişir.`;
    confirmSaveImport.hidden = false;
  } catch (error) {
    if (current === selection) saveFileStatus.textContent = error.message;
  }
});

confirmSaveImport.addEventListener('click',async()=>{
  if (!pendingSave || confirmSaveImport.disabled) return;
  const candidate = pendingSave;
  const current = selection;
  confirmSaveImport.disabled = true;
  try {
    const result = await importSave(localStorage,lock,candidate);
    if (result.indexed && typeof BroadcastChannel === 'function') {
      const updates = new BroadcastChannel('motor-empire-save');
      updates.postMessage('refresh');
      updates.close();
    }
    location.reload();
  } catch (error) {
    if (current === selection) saveFileStatus.textContent = error.message;
  } finally {
    confirmSaveImport.disabled = false;
  }
});
