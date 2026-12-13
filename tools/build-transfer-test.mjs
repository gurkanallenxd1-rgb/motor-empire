// Explicit opt-in only. Never called by the normal public or private build.
import {buildRelease} from './build-release.mjs';
import {cp,readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

if (!process.execArgv.includes('--test') && !process.env.NODE_TEST_CONTEXT && process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const out=process.argv[2];
  await buildRelease('public',out);
  const index=join(out,'index.html');
  const html=await readFile(index,'utf8');
  const anchor='<div id="home-summary" class="metrics"></div>';
  if (!html.includes(anchor)) throw Error('Ana sayfa bulunamadı.');
  await writeFile(index,html.replace(anchor,anchor+
    '\n      <a href="./transfer.html" style="display:inline-block;padding:14px 0;color:#ffbd70">Kariyer aktarımı</a>'));
  for (const name of ['_private/transfer.html','_private/transfer.mjs','_private/save-files.mjs']) {
    await cp(new URL('../'+name,import.meta.url),join(out,name.endsWith('.html')?'transfer.html':name));
  }
}
