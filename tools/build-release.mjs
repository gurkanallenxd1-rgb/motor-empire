import {cp, mkdir, readdir, readFile, writeFile} from 'node:fs/promises';
import {resolve,join,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../',import.meta.url));

export async function buildRelease(target,destination) {
  if (!['public','private'].includes(target) || !destination) {
    throw new Error('Usage: node tools/build-release.mjs public|private EMPTY_OUTPUT_DIRECTORY');
  }
  const out = resolve(destination);
  const insideSource = relative(root,out);
  if (!insideSource || (!insideSource.startsWith('..'+sep) && insideSource!=='..' &&
      !insideSource.startsWith('dist'+sep) && insideSource!=='dist')) {
    throw new Error('Use dist/ or a directory outside the source tree.');
  }
  await mkdir(out,{recursive:true});
  if ((await readdir(out)).length) throw new Error('Release output must be empty.');

  const entries = await readdir(root,{withFileTypes:true});
  const runtime = entries.filter(entry=>entry.isFile() && (
    entry.name==='style.css' || (entry.name.endsWith('.mjs') && !entry.name.endsWith('.test.mjs'))));
  await Promise.all([
    ...runtime.map(entry=>cp(join(root,entry.name),join(out,entry.name))),
    ...['assets','graphics','vendor'].map(name=>cp(join(root,name),join(out,name),{
      recursive:true,filter:source=>target==='private' || relative(root,source)!==join('assets','2d-preview'),
    })),
  ]);

  let index = await readFile(join(root,'index.html'),'utf8');
  if (target==='private') {
    const source = join(root,'_private');
    const panel = await readFile(join(source,'save-panel.html'),'utf8');
    const notice = '    <details id="complaint-notices"';
    const market = '        <p class="muted market-foot">İlanlar her oyun günü yenilenir.</p>';
    if (!index.includes(notice) || !index.includes(market) || !index.includes('</head>')) {
      throw new Error('Private release injection anchors are missing.');
    }
    index = index.replace(notice,panel+notice).replace('</head>',
      '  <script type="module" src="./_private/save-tools.mjs?v=0.21.1-release-split"></script>\n</head>');
    index = index.replace(market,market+'\n        <p class="market-foot"><a class="jump" href="./visual-audit.html?dev=1">Geliştirici · Görsel denetimi</a></p>\n        <p class="market-foot"><a class="jump" href="./damage-preview.html">2D hasar karşılaştırması</a></p>\n        <p class="market-foot"><a class="jump" href="./garage-preview.html">Garaj test merkezi</a></p>\n        <p class="market-foot"><a class="jump" href="./_private/mod-preview.html">Egzoz görsel karşılaştırması</a></p>\n        <p class="market-foot"><a class="jump" href="./_private/r25-study.html">R25 egzoz alternatifleri</a></p>\n        <p class="market-foot"><a class="jump" href="./_private/r25-reference.html">R25 üretici referanslı egzoz</a></p>\n        <p class="market-foot"><a class="jump" href="./_private/r25-photoreal.html">R25 4.4.7 render karşılaştırması</a></p>\n        <p class="market-foot"><a class="jump" href="./_private/pbr45/index.html">4.5 egzoz pilotları</a></p>');
    await mkdir(join(out,'_private'));
    await Promise.all([
      ...['save-tools.mjs','save-files.mjs','mod-preview.html','mod-preview.mjs','mod-preview.css','exhaust-comparison.webp','r25-study.html','r25-study.css','r25-study.mjs','r25-study-render.mjs','r25-reference.html','r25-reference.mjs','r25-reference-kit.webp','r25-photoreal.html','r25-photoreal.mjs','r25-comparison.mjs','r25-photoreal-kit.webp'].map(name=>cp(join(source,name),join(out,'_private',name))),
      cp(join(source,'pbr45'),join(out,'_private','pbr45'),{recursive:true}),
      cp(join(root,'docs','v0211-grafik-envanteri-519.csv'),join(out,'graphics-inventory.csv')),
      ...['damage-preview.html','damage-preview.mjs','damage-preview.css','garage-preview.html','garage-preview.mjs','garage-preview.css','visual-audit.html','visual-audit.mjs','graphics-comparison.mjs','graphics-comparison.css','graphics-inventory.mjs','ktm-group18.mjs','group19.mjs','group20.mjs','group21.mjs','group22.mjs','group23.mjs','group24.mjs','group25.mjs','group26.mjs','group27.mjs'].map(name=>cp(join(source,name),join(out,name))),
    ]);
  }
  await writeFile(join(out,'index.html'),index);
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  await buildRelease(process.argv[2],process.argv[3]);
}
