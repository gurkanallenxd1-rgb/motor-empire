import {paintOptions} from './bikes.mjs?v=0.16.1';
import {watchSprite} from './sprite-display.mjs?v=0.21.1-tr-25';
import {loadWebP} from './sprite.mjs?v=0.21.1-stage1';
import {inventory,sourceLabels} from './graphics-inventory.mjs?v=0.21.1-audit-final';

const element = (tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
const option = (value,label=value)=>new Option(label,value);
const size = (width,height)=>`${width} × ${height} px`;
const imageSize = image=>size(image.naturalWidth ?? image.width,image.naturalHeight ?? image.height);

function field(parent,label,options,kind='select') {
  const wrapper = element('label',label);
  const input = element(kind);
  input.setAttribute("aria-label",label);
  if (options) input.append(...options);
  wrapper.append(input);
  parent.append(wrapper);
  return input;
}

function link(label,href) {
  return Object.assign(element('a',label),{href});
}

function selectionURL(row) {
  return `?dev=1&model=${row.model.id}&year=${row.year}#comparison`;
}

function sourceLine(source,year) {
  const type = sourceLabels[source.kind];
  const drawingYear = year || source.firstYear || /-(\d{4})\.webp$/.exec(source.base)?.[1];
  return `${type} · kaynak yılı ${drawingYear || 'belirtilmemiş'} · ${source.base}`;
}

export async function startComparison(query) {
  const summary = document.getElementById('audit-summary');
  const root = document.getElementById('audit-grid');
  root.className = 'graphics-review';
  root.setAttribute('aria-label','Model yılı karşılaştırması');
  const heading = document.querySelector('main h1');
  heading.textContent = 'Grafik karşılaştırması';
  summary.textContent = 'Katalog yükleniyor…';
  let rows;
  try {
    const response = await fetch('./graphics-inventory.csv?v=0.21.1-audit-final');
    if (!response.ok) throw new Error('Envanter yüklenemedi.');
    rows = inventory(await response.text());
  } catch {
    summary.textContent = 'Grafik envanteri yüklenemedi. Yeniden denemek için sayfayı yenileyin.';
    return;
  }

  heading.textContent = `${rows.length} model yılı · Grafik karşılaştırması`;
  const byKey = new Map(rows.map(row=>[row.key,row]));
  const reference = byKey.get('ktm-super-duke1390:2024');
  const total = kind=>rows.filter(row=>row.source.kind===kind).length;
  const oldCount = rows.filter(row=>row.old).length;
  const representativeCount = rows.filter(row=>row.representative).length;
  summary.textContent = `${new Set(rows.map(row=>row.model.id)).size} model · ${rows.length} model yılı · ${rows.length-oldCount}/${rows.length} eşleştirme · ${oldCount}/${rows.length} eski yol. ${rows.length-oldCount-representativeCount} önceki eşleşme · ${representativeCount} temsili eşleşme.`;

  const filters = element('div');
  filters.className = 'graphics-filters';
  const start = option('','Tümü');
  const brands = [...new Set(rows.map(row=>row.model.brand))].sort((a,b)=>a.localeCompare(b,'tr'));
  const years = [...new Set(rows.map(row=>row.year))].sort((a,b)=>a-b);
  const brand = field(filters,'Marka',[start,...brands.map(brand=>option(brand))]);
  const search = field(filters,'Model ara',null,'input');
  search.type = 'search';
  const from = field(filters,'İlk yıl',[option('','Tümü'),...years.map(year=>option(year))]);
  const to = field(filters,'Son yıl',[option('','Tümü'),...years.map(year=>option(year))]);
  const kind = field(filters,'Görsel yolu',[option('','Tümü'),...Object.entries(sourceLabels)
    .filter(([kind])=>total(kind)).map(([kind,label])=>option(kind,label))]);
  const status = field(filters,'Denetim durumu',[option('','Tümü'),
    ...['Temsili eşleşme','Kasa şüphesi','Perspektif farkı','Maske kapsamı incelemesi','Kasa belgelendi','Kanıt eksik'].map(status=>option(status))]);
  const count = element('p');
  count.setAttribute('role','status');
  const list = element('div');
  list.className = 'graphics-list';
  const detail = element('section');
  detail.className = 'graphics-detail';
  detail.id = 'comparison';
  detail.tabIndex = -1;
  root.append(filters,count,list,detail);

  let selected = byKey.get(`${query.get('model')}:${query.get('year')}`);
  let observer;
  const sortRows = (a,b)=>a.model.name.localeCompare(b.model.name,'tr') || a.year-b.year;
  function updateList() {
    const term = search.value.trim().toLocaleLowerCase('tr');
    const matches = rows.filter(row=>
      (!brand.value || row.model.brand===brand.value)
      && (!term || `${row.model.name} ${row.model.id}`.toLocaleLowerCase('tr').includes(term))
      && (!from.value || row.year>=Number(from.value))
      && (!to.value || row.year<=Number(to.value))
      && (!kind.value || row.source.kind===kind.value)
      && (!status.value || row.status===status.value || row.quality===status.value
        || (status.value==='Kasa şüphesi' && row.suspect))).sort(sortRows);
    count.textContent = `${matches.length} model yılı listeleniyor`;
    list.replaceChildren();
    for (const [old,label] of [[false,'Yeni ve özgün çizimler'],[true,'Eski çizimler']]) {
      const subset = matches.filter(row=>row.old===old);
      if (!subset.length) continue;
      const items = element('ul');
      for (const row of subset) {
        const item = element('li');
        const anchor = link(`${row.model.name} · ${row.year}`,selectionURL(row));
        anchor.dataset.modelYear = row.key;
        if (row===selected) anchor.setAttribute('aria-current','true');
        const mark = row.suspect ? 'Kasa şüphesi' : row.representative ? row.status : row.quality;
        const information = element('small',`${sourceLabels[row.source.kind]}${row.priority || row.representative ? ' · '+mark : ''}`);
        if (row.priority && !row.old) information.className = 'graphics-priority';
        anchor.append(information);
        item.append(anchor);
        items.append(item);
      }
      list.append(element('h2',`${label} · ${subset.length}`),items);
    }
  }

  function updateSelection() {
    observer?.disconnect();
    detail.replaceChildren();
    if (!selected) {
      detail.append(element('p','Karşılaştırmayı açmak için bir model yılı seçin.'));
      return;
    }
    const row = selected;
    const modelHeading = element('h2',`${row.model.name} · ${row.year}`);
    const finding = element('p',`Kasa durumu · ${row.status}${row.suspect ? ' (kasa şüphesi)' : ''} / Çizim kalitesi · ${row.quality}${row.priority ? ' / Öncelik · '+row.priority : ''}`);
    const note = element('p',row.note);
    const sources = element('p');
    sources.append(link('Denetim envanteri (CSV)','./graphics-inventory.csv'));
    const evidence = row.evidence || row.generation?.source;
    if (evidence) sources.append(' · ',link('Kasa için üretici kaynağı',evidence));
    const tools = element('div');
    tools.className = 'graphics-tools';
    const palette = paintOptions(row.model,row.year);
    const paints = palette.map(({name},index)=>option(String(index),name));
    const paintA = field(tools,'Boya A',paints);
    const paintB = field(tools,'Boya B',paints.map(paint=>paint.cloneNode(true)));
    paintB.selectedIndex = Math.min(1,palette.length-1);
    const mode = field(tools,'Görünüm',[
      option('a','Boya A'), option('b','Boya B'), option('mask','Boya maskesi'),
      option('mechanical','Maskesiz alanlar'), option('alpha','Alfa sınırı'),
    ]);
    const scale = field(tools,'Ölçek',[option('fit','Ortak ölçek'),option('native','1:1 piksel')]);
    const retry = element('button','Yeniden dene');
    tools.append(retry);
    const cards = element('div');
    cards.className = 'graphics-cards';
    detail.append(modelHeading,finding);
    if (row.note) detail.append(note);
    detail.append(sources);
    const siblings = rows.filter(other=>other.model===row.model && other!==row && other.source.base===row.source.base);
    if (siblings.length) {
      const sameSource = element('p','Aynı çizimi kullanan yıllar · ');
      siblings.forEach((other,index)=>{
        if (index) sameSource.append(', ');
        sameSource.append(link(other.year,selectionURL(other)));
      });
      detail.append(sameSource);
    }
    detail.append(tools,cards);

    function renderCards() {
      observer?.disconnect();
      cards.replaceChildren();
      const jobs = new Map();
      const previous = byKey.get(`${row.model.id}:${row.year-1}`);
      const specs = [
        ['Seçili yıl · oyunda yüklenen',row,'runtime'],
        ['Seçili yıl · planlanan kaynak',row,'planned'],
        ['Önceki katalog yılı',previous,'runtime'],
        ['Kalite referansı · KTM 1390',reference,'runtime'],
      ];
      for (const [title,target,role] of specs) {
        const card = element('article');
        card.className = 'graphics-card';
        card.dataset.role = role;
        card.append(element('h3',title));
        cards.append(card);
        if (!target) {
          card.append(element('p','Önceki katalog yılı yok.'));
          continue;
        }
        const expected = element('p',`${target.model.name} · ${target.year} · ${sourceLine(target.source,target.sourceYear)}`);
        const dimensions = element('p',target.dimensions ? `Envanter boyutu · ${size(...target.dimensions)}` : '');
        const stage = element('div');
        stage.className = 'graphics-stage';
        const info = element('p','Görünür alana geldiğinde yüklenir.');
        info.className = 'graphics-meta';
        info.setAttribute('role','status');
        expected.className = dimensions.className = 'graphics-meta';
        stage.toggleAttribute('data-native',scale.value==='native');
        card.append(expected,dimensions,stage,info);
        const index = target===row ? (mode.value==='b' ? paintB.selectedIndex : paintA.selectedIndex) : 0;
        const paint = paintOptions(target.model,target.year)[index];
        const bike = {...target.bike,color:paint?.hex,paintAccent:paint?.accent};
        jobs.set(stage,()=>renderCard({stage,info,target,bike,role,mode:mode.value}));
      }
      observer = new IntersectionObserver((entries,visible)=>{
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          visible.unobserve(entry.target);
          jobs.get(entry.target)();
          jobs.delete(entry.target);
        }
      });
      for (const stage of jobs.keys()) observer.observe(stage);
    }

    tools.addEventListener('change',event=>{
      if (event.target===scale) {
        for (const stage of cards.querySelectorAll('.graphics-stage')) {
          stage.toggleAttribute('data-native',scale.value==='native');
        }
      } else renderCards();
    });
    retry.addEventListener('click',renderCards);
    renderCards();
  }

  filters.addEventListener('input',updateList);
  list.addEventListener('click',event=>{
    const anchor = event.target.closest('a[data-model-year]');
    if (!anchor || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    selected = byKey.get(anchor.dataset.modelYear);
    history.pushState(null,'',anchor.href);
    list.querySelector('[aria-current]')?.removeAttribute('aria-current');
    anchor.setAttribute('aria-current','true');
    updateSelection();
    detail.focus();
  });
  window.addEventListener('popstate',()=>{
    const current = new URLSearchParams(location.search);
    selected = byKey.get(`${current.get('model')}:${current.get('year')}`);
    updateList();
    updateSelection();
  });
  updateList();
  updateSelection();
  if (selected && location.hash==='#comparison') detail.scrollIntoView();
}

function draw(stage,image,rect) {
  const canvas = element('canvas');
  canvas.width = rect?.[2] ?? image.naturalWidth ?? image.width;
  canvas.height = rect?.[3] ?? image.naturalHeight ?? image.height;
  canvas.style.setProperty('--native-width',canvas.width);
  canvas.style.setProperty('--native-px',`${canvas.width}px`);
  const ctx = canvas.getContext('2d',{willReadFrequently:true});
  if (rect) ctx.drawImage(image,...rect,0,0,canvas.width,canvas.height);
  else ctx.drawImage(image,0,0);
  stage.replaceChildren(canvas);
  return ctx;
}

async function inspect(stage,source,mode) {
  const version = source.kind==='pilot' ? '0.21.1-tr-25' : '0.16.1';
  const [base,mask] = await Promise.all([
    loadWebP(source.base,version).catch(()=>null),
    source.mask ? loadWebP(source.mask,version).catch(()=>null) : null,
  ]);
  if (!stage.isConnected) return '';
  if (!base) return 'Kaynak çizim yüklenemedi.';
  const ctx = draw(stage,base,source.rect);
  const nativeSize = `Görsel · ${imageSize(base)}`;
  if (!mask) return `${nativeSize} · Boya maskesi eksik veya yüklenemedi.`;
  const maskInfo = `${nativeSize} · Maske · ${imageSize(mask)} · ${source.mask}`;
  const isPilot = source.kind==='pilot';
  if (base.naturalWidth!==mask.naturalWidth || base.naturalHeight!==mask.naturalHeight
      || (isPilot && (mask.naturalWidth!==640 || mask.naturalHeight!==480))) {
    return `${maskInfo} · Maske ölçüsü geçersiz.`;
  }
  if (mode==='mask') draw(stage,mask,source.rect);
  if (mode==='alpha' || mode==='mechanical') {
    const {width,height} = ctx.canvas;
    const pixels = ctx.getImageData(0,0,width,height);
    const overlay = draw(stage,mask,source.rect);
    const coverage = overlay.getImageData(0,0,width,height).data;
    for (let i=0;i<pixels.data.length;i+=4) {
      if (mode==='mechanical') {
        const paint = isPilot ? Math.max(coverage[i],coverage[i+1],coverage[i+2]) :
          source.kind==='original' ? Math.max(coverage[i],coverage[i+1]) : coverage[i+3];
        pixels.data[i+3] *= 1-paint/255;
      } else {
        const alpha = pixels.data[i+3];
        const x = (i/4)%width;
        const edge = x===0 || x===width-1 || i<width*4 || i>=width*(height-1)*4;
        const interior = !edge && [i-4,i+4,i-width*4,i+width*4].every(offset=>pixels.data[offset+3]===255);
        coverage[i] = coverage[i+1] = coverage[i+2] = 255;
        coverage[i+3] = interior && alpha===255 ? 0 : alpha;
      }
    }
    overlay.putImageData(mode==='alpha' ? new ImageData(coverage,width,height) : pixels,0,0);
  }
  return maskInfo;
}

async function renderCard({stage,info,target,bike,role,mode}) {
  if (!stage.isConnected) return;
  if (role==='planned') {
    info.textContent = 'Kaynak ve maske yükleniyor…';
    info.textContent = await inspect(stage,target.source,mode);
    return;
  }

  let latest;
  let interrupted = false;
  let inspection = Promise.resolve();
  await watchSprite(bike,sprite=>{
    latest = sprite;
    if (!sprite) {
      interrupted = true;
      info.textContent = 'Görsel yüklenemedi · yeniden deneniyor.';
      return;
    }
    draw(stage,sprite.image);
    const state = sprite.retry ? 'Geri dönüş · yeniden deneniyor' : interrupted ? 'Özgün kaynağa toparlandı' : 'Planlanan kaynak yüklendi';
    interrupted ||= Boolean(sprite.retry);
    const result = `${state} · ${sourceLine(sprite.source)} · ${imageSize(sprite.image)}`;
    info.textContent = result;
    if (!['a','b'].includes(mode)) {
      inspection = inspection.then(async()=>{
        if (latest!==sprite || !stage.isConnected) return;
        const findings = await inspect(stage,sprite.source,mode);
        if (latest===sprite && stage.isConnected) info.textContent = `${result} · ${findings}`;
      });
    }
  },()=>stage.isConnected,attempt=>{
    if (attempt>1) info.textContent = `${info.textContent.split(' · Deneme ')[0]} · Deneme ${attempt}/4`;
    else info.textContent = 'Oyun görseli yükleniyor…';
  });
  await inspection;
  if (!stage.isConnected) return;
  if (!latest) info.textContent = 'Görsel yüklenemedi · tekrar denemek için düğmeyi kullanın.';
  else if (latest.retry) info.textContent = `Geri dönüş sürüyor · ${sourceLine(latest.source)} · ${imageSize(latest.image)}`;
}
