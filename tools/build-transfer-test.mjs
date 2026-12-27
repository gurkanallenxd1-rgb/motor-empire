// Explicit opt-in only. Never called by the normal public or private build.
import {buildRelease} from './build-release.mjs';
import {cp,readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

if (!process.execArgv.includes('--test') && !process.env.NODE_TEST_CONTEXT && process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const out=process.argv[2];
  await buildRelease('public',out);
  await installCareerTransfer(out);
}

export async function installCareerTransfer(out){
  const index=join(out,'index.html');
  const html=await readFile(index,'utf8');
  const anchor='<div id="home-summary" class="metrics"></div>';
  if (!html.includes(anchor)) throw Error('Ana sayfa bulunamadı.');
  await writeFile(index,html.replace(anchor,
    '\n      <a href="./transfer.html" style="display:flex;align-items:center;justify-content:center;min-height:48px;margin:8px 0 14px;background:#ffb569;color:#151718;font-weight:750;border-radius:12px;text-decoration:none">Kariyer ve yedekleme</a>'+anchor));
  for (const name of ['_private/transfer.html','_private/transfer.mjs','_private/save-files.mjs']) {
    await cp(new URL('../'+name,import.meta.url),join(out,name.endsWith('.html')?'transfer.html':name));
  }
}
