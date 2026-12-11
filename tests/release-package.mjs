import assert from 'node:assert/strict';
import {mkdtemp, readFile, rm, stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {test} from 'node:test';
import {buildRelease} from '../tools/build-release.mjs';

test('public package ships autosave and excludes private code and URLs',async t=>{
  const dir = await mkdtemp(join(tmpdir(),'motor-package-check-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const live = join(dir,'public');
  const internal = join(dir,'private');
  await Promise.all([buildRelease('public',live),buildRelease('private',internal)]);

  const index = await readFile(join(live,'index.html'),'utf8');
  const app = await readFile(join(live,'app.mjs'),'utf8');
  assert.doesNotMatch(index+app,/save-(?:export|import|settings)|visual-audit|damage-preview|garage-preview|URLSearchParams/);
  assert.match(app,/saveLock\(navigator,window\.indexedDB\)/);
  for (const route of ['damage-preview.html','damage-preview.mjs','damage-preview.css','garage-preview.html','garage-preview.mjs','garage-preview.css','visual-audit.html','visual-audit.mjs','graphics-comparison.mjs','graphics-comparison.css',
    'graphics-inventory.csv','graphics-inventory.mjs','ktm-group18.mjs','group19.mjs','group20.mjs','group21.mjs','group22.mjs','group23.mjs','group24.mjs','group25.mjs','group26.mjs','group27.mjs','_private','assets/2d-preview']) {
    await assert.rejects(stat(join(live,route)),{code:'ENOENT'});
    assert.ok(await stat(join(internal,route)));
  }
  const privateIndex = await readFile(join(internal,'index.html'),'utf8');
  assert.match(privateIndex,/_private\/save-tools\.mjs/);
  assert.match(privateIndex,/id="save-import-confirm"/);
  assert.match(privateIndex,/href="\.\/damage-preview\.html"/);
  assert.match(privateIndex,/href="\.\/garage-preview\.html"/);
  assert.match(privateIndex,/href="\.\/_private\/mod-preview\.html"/);
  assert.ok((await stat(join(internal,'_private','exhaust-comparison.webp'))).isFile());
  assert.match(privateIndex,/href="\.\/_private\/r25-study\.html"/);
  for (const file of ['r25-study.html','r25-study.css','r25-study.mjs','r25-study-render.mjs','r25-reference.html','r25-reference.mjs','r25-reference-kit.webp','r25-photoreal.html','r25-photoreal.mjs','r25-comparison.mjs','r25-photoreal-kit.webp']) {
    assert.ok((await stat(join(internal,'_private',file))).isFile());
  }


  for (const name of ['ktm-duke125-2017','ktm-duke250-2017','ktm-duke250-2022',
    'ktm-duke790-2018','ktm-duke890-2021','ktm-duke990-2024']) {
    for (const file of [name+'.webp',name+'-mask.webp']) {
      const archived = await readFile(join(internal,'assets','2d-preview','group18',file));
      const updated = await readFile(join(internal,'assets','2d-pilot',file));
      assert.equal(archived.equals(updated),false,file);
      assert.deepEqual(await readFile(join(live,'assets','2d-pilot',file)),updated);
    }
  }
  for (const name of ['cfmoto-250nk-2022','cfmoto-650nk-2021','cfmoto-800nk-2023']) {
    for (const suffix of ['.webp','-mask.webp']) {
      const file = name+suffix;
      const archived = await readFile(join(internal,'assets','2d-preview','group20',file));
      const updated = await readFile(join(internal,'assets','2d-pilot',file));
      assert.equal(archived.equals(updated),false,file);
      assert.deepEqual(await readFile(join(live,'assets','2d-pilot',file)),updated);
    }
  }
  const pagesConfig = await readFile(new URL('../_config.yml',import.meta.url),'utf8');
  assert.match(pagesConfig,/^  - _private$/m);
  await assert.rejects(stat(new URL('../.nojekyll',import.meta.url)),{code:'ENOENT'});
});


test('private comparison lists unique catalogue years and preserves the graphics baseline',async t=>{
  const dir = await mkdtemp(join(tmpdir(),'motor-inventory-check-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  await buildRelease('private',dir);
  const {inventory} = await import(pathToFileURL(join(dir,'graphics-inventory.mjs')));
  const csv = await readFile(join(dir,'graphics-inventory.csv'),'utf8');
  const rows = inventory(csv);
  assert.equal(rows.length,519);
  assert.equal(new Set(rows.map(row=>row.key)).size,519);
  assert.equal(new Set(rows.map(row=>row.model.id)).size,101);
  assert.deepEqual(Object.fromEntries(['pilot','original','atlas','legacy'].map(kind=>
    [kind,rows.filter(row=>row.source.kind===kind).length])),{pilot:518,original:1,atlas:0,legacy:0});
  assert.equal(rows.find(row=>row.key==='cfmoto-650nk:2023').quality,'Fiziksel iPhone’da onaylandı');
  assert.equal(rows.find(row=>row.key==='yamaha-mt10:2025').quality,'Fiziksel iPhone’da onaylandı');
  assert.equal(rows.filter(row=>row.note.startsWith('Grup 22 ·') && row.quality==='Fiziksel iPhone’da onaylandı').length,7);
  assert.equal(rows.filter(row=>row.note.startsWith('Grup 23 ·') && row.quality==='Görsel onaylandı').length,6);
  assert.equal(rows.filter(row=>row.note.startsWith('Grup 24 ·') && row.quality==='Görsel onaylandı').length,10);
  assert.equal(rows.filter(row=>row.note.startsWith('Grup 25 ·') && row.quality==='Görsel onaylandı').length,8);
  assert.equal(rows.filter(row=>row.note.startsWith('Grup 26 ·') && row.quality==='Görsel onaylandı').length,3);
  assert.equal(rows.filter(row=>row.representative && row.status==='Temsili eşleşme' &&
    row.quality==='Görsel onaylandı').length,18);
  assert.equal(rows.find(row=>row.key==='honda-cb125f:2016').quality,'Görsel onaylandı');
  assert.equal(rows.filter(row=>!row.representative).length,501);
  assert.ok(rows.every(row=>row.dimensions?.every(value=>value>0)));
  assert.equal(rows.find(row=>row.key==='kuba-bluebird125:2022').status,'Temsili eşleşme');
  assert.equal(rows.find(row=>row.key==='rks-freccia150:2024').quality,'Fiziksel iPhone’da onaylandı');
  assert.equal(rows.find(row=>row.key==='ktm-super-duke1290:2023').suspect,false);
});
