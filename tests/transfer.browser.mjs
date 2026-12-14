import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {newGame,STORAGE_KEY} from '../game.mjs?v=0.26-561';
import {createEmptyArchiveSummary} from '../save-archive.mjs?v=0.26-561';
import {encodeArchiveChunk,decodeSave} from '../save-codec.mjs?v=0.26-561';

let root=process.argv[3]??process.argv[2];
const {webkit,devices}=createRequire(import.meta.url)('playwright');
const browser=await webkit.launch();
try {
  const page=await browser.newPage({...devices['iPhone 13'],acceptDownloads:true});
  page.setDefaultTimeout(8000);
  page.on('pageerror',e=>console.error(e));
  await page.route('https://motor.test/**',async route=>{
    const path=new URL(route.request().url()).pathname;
    const body=await readFile(root+(path==='/'?'/index.html':path)).catch(()=>null);
    await route.fulfill({status:body?200:404,body:body??'',contentType:path.endsWith('.mjs')?'text/javascript':path.endsWith('.css')?'text/css':'text/html'});
  });
  const visit=()=>page.goto('https://motor.test/transfer.html');
  await visit();
  const s=newGame();
  s.version=10;
  s.archiveSummary={...createEmptyArchiveSummary(),salesRecords:1,chunkIds:['chunk:1']};
  const record=encodeArchiveChunk({id:'chunk:1',minDay:1,maxDay:1,sales:[{id:'sale-1'}],ledger:[],reviews:[],tradeHistory:[]});
  await page.evaluate(async({s,record,key})=>{
    localStorage.setItem(key,JSON.stringify(s));
    await new Promise((resolve,reject)=>{
      const r=indexedDB.open('motor-empire-clock',2);
      r.onupgradeneeded=()=>{
        r.result.createObjectStore('lock');
        r.result.createObjectStore('archive_chunks',{keyPath:'id'}).put(record);
      };
      r.onsuccess=()=>{r.result.close();resolve();};
      r.onerror=()=>reject(r.error);
    });
  },{s,record,key:STORAGE_KEY});
  async function download(id){
    const [d]=await Promise.all([page.waitForEvent('download'),page.click('#'+id)]);
    return readFile(await d.path());
  }
  const data=await download('export');
  if(process.argv[3]) { root=process.argv[2]; await visit(); }
  // Remove the fixture archive so a restore cannot pass by reusing the source DB.
  await page.evaluate(()=>new Promise((resolve,reject)=>{
    const r=indexedDB.deleteDatabase('motor-empire-clock');
    r.onsuccess=()=>resolve();
    r.onerror=()=>reject(r.error);
  }));
  const other={...newGame(),cash:123456};
  await page.evaluate(({key,other})=>localStorage.setItem(key,JSON.stringify(other)),{key:STORAGE_KEY,other});
  const select=buffer=>page.setInputFiles('#file',{name:'test.mec',mimeType:'application/octet-stream',buffer});
  await select(data.subarray(0,data.length-1));
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('korunuyor'));
  assert.ok(await page.isHidden('#confirm'));
  await select(data);
  await page.click('#cancel');
  assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).cash,STORAGE_KEY),other.cash);
  await select(data);
  await page.click('#confirm');
  await page.waitForURL('https://motor.test/').catch(async e=>{console.error(await page.textContent('#status'));throw e;});
  await page.waitForFunction(()=>document.querySelector('#save')?.textContent.includes('açık'));
  await visit();
  const restored=await download('export');
  assert.ok(restored.includes(record.payload));
  const backup=await download('backup');
  assert.ok(backup.includes(JSON.stringify(other)));
  await select(backup);
  await page.click('#confirm');
  await page.waitForURL('https://motor.test/').catch(async e=>{console.error(await page.textContent('#status'));throw e;});
  const raw=await page.evaluate(()=>new Promise(resolve=>{
    const r=indexedDB.open('motor-empire-clock',2);
    r.onsuccess=()=>{const g=r.result.transaction('lock').objectStore('lock').get('active-save');g.onsuccess=()=>resolve(g.result);};
  }));
  assert.equal(decodeSave(raw).cash,other.cash);
  await visit();
  assert.ok((await download('backup')).includes(record.payload));
  console.log('WebKit: export, truncated file rejection, cancel, import, archived sale, backup and rollback passed');
} finally {await browser.close();}
