import assert from 'node:assert/strict';
import {mkdtemp, readFile, rm, stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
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
  assert.doesNotMatch(index+app,/save-(?:export|import|settings)|visual-audit|URLSearchParams/);
  assert.match(app,/saveLock\(navigator,window\.indexedDB\)/);
  for (const route of ['visual-audit.html','visual-audit.mjs','_private','assets/2d-preview']) {
    await assert.rejects(stat(join(live,route)),{code:'ENOENT'});
    assert.ok(await stat(join(internal,route)));
  }
  const privateIndex = await readFile(join(internal,'index.html'),'utf8');
  assert.match(privateIndex,/_private\/save-tools\.mjs/);
  assert.match(privateIndex,/id="save-import-confirm"/);
  const pagesConfig = await readFile(new URL('../_config.yml',import.meta.url),'utf8');
  assert.match(pagesConfig,/^  - _private$/m);
  await assert.rejects(stat(new URL('../.nojekyll',import.meta.url)),{code:'ENOENT'});
});
