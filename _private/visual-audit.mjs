import { catalog, paintOptions } from './bikes.mjs?v=0.16.1';
import { atlasFor, legacySprite } from './model-atlas.mjs?v=0.16.1';
import { renderSprite, spriteFor } from './sprite-display.mjs?v=0.21.1-tr-25';
import { renderSprite as renderPreviousSprite } from './sprite.mjs?v=0.21.1-stage1';
import { displayPilotSpriteFor, isRepresentativePilotYear } from './sprite-pilot.mjs?v=0.21.1-tr-25';
import { generationFor } from './generations.mjs?v=0.16.1';

const observations = {
  'honda-cb125f': 'Köşeli ön far seçiliyor. Depo kaplaması, egzoz ve jantın kasa yılı doğrulanamıyor.',
  'bajaj-pulsar-ns200': 'Ayrık yan kapak izlenimi var. Far, egzoz ve şasi birleşimleri doğrulanamıyor.',
  'yamaha-ybr125': 'Uzun sele ve dar gövde seçiliyor. Far, ön siperlik ve jantın üretim yılı doğrulanamıyor.',
  'suzuki-gn125': 'Yuvarlak far ve klasik depo seçiliyor. Egzoz, jant ve arka süspansiyon ayrıntıları doğrulanamıyor.',
  'tvs-apache-rtr160': 'Kompakt ön maske seçiliyor. Yan grenaj, jant ve egzozun hangi RTR kasasına ait olduğu belirsiz.',
  'mondial-drift-l': 'Sele ve arka taşıyıcı seçiliyor. Far, depo, jant ve şasinin modelle eşleştiği kanıtlanamıyor.',
  'honda-cbr125r': 'Orta farlı grenaj görülüyor. Ön yüz, jant, egzoz ve kuyruk için kasa teyidi yok.',
  'yamaha-delight125': 'Yuvarlak scooter gövdesi görülüyor. Far, yan kapak ve jant Arome çizimine yakın.',
  'yamaha-mt25': 'Kısa ön maske ve depo seçiliyor. Radyatör kapakları, egzoz ve jant nesli belirsiz.',
  'yamaha-r25': 'Tam grenaj ve dar ön yüz görülüyor. Far, yan kapak, jant ve egzozun kasa yılı doğrulanamıyor.',
  'yamaha-mt07': 'Depo yanları ve çıplak motor seçiliyor. Far nesli, egzoz ve şasi doğrulanamıyor.',
  'yamaha-mt09': 'Açılı ön gövde seçiliyor. Üç silindir düzeni, far nesli ve jant için tarihli referans eşleşmesi yok.',
  'honda-cb250r': 'Yuvarlak far ve altın renkli maşa seçiliyor. Depo, motor, egzoz ve jant ayrıntıları doğrulanamıyor.',
  'honda-cbr250r': 'Orta farlı tam grenaj görülüyor. Tek silindirli CBR’nin far ve yan grenaj geometrisi teyit edilemiyor.',
  'honda-pcx125': 'V biçimli ön yüz izlenimi var. Far imzası, jant ve yan gövde nesli doğrulanamıyor.',
  'honda-forza250': 'Yüksek cam ve geniş gövde PCX’ten ayrılıyor. Far, jant ve gövde nesli teyit edilemiyor.',
  'ktm-duke250': 'Turuncu kafes şasi görülüyor. Duke 390’dan ayrılan far ve egzoz ayrıntıları doğrulanamıyor.',
  'ktm-duke390': 'Ayrık far ve turuncu kafes şasi seçiliyor. Şasi, jant ve egzozun dönem eşleşmesi belirsiz.',
  'bajaj-dominar400': 'Geniş egzoz ve ön maske görülüyor. Depo, egzoz ve şasinin model yılı doğrulanamıyor.',
  'kawasaki-ninja400': 'Çift farlı spor grenaj izlenimi var. Ön yüz, yan grenaj ve jantın kasa eşleşmesi belirsiz.',
  'kawasaki-z900': 'Çıplak dört silindirli tasarım izlenimi var. Far, depo ve şasinin üretim nesli doğrulanamıyor.',
  'vespa-primavera125': 'Özgün model çizimi. Üretici teknik föyü referans alınmıştır. Kasa ve renk, üretici onayı yerine temsili olarak gösterilir.',
  'rks-arome125': 'Yuvarlak far ve retro gövde görülüyor. Delight’tan ayrılan kaporta, jant ve egzoz ayrıntıları belirsiz.',
};

const query = new URLSearchParams(location.search);
const group8Years = new Map([
  ['tvs-apache-rtr160',2022], ['yamaha-delight125',2021],
  ['honda-forza250',2021], ['yamaha-mt03',2025],
]);

const group9Years = new Map([
  ['yamaha-ybr125',[2011,2017,2012]], ['honda-cb250r',[2022,2024,2022]],
  ['honda-cb650r',[2021,2023,2021]], ['honda-cbr650r',[2021,2023,2021]],
  ['ktm-duke250',[2022,2023,2022]],
]);

const group10Years = new Map([
  ['bajaj-pulsar-ns200',[2016,2017,2018,2019,2020,2021,2022]],
  ['mondial-drift-l',[2019,2020,2021,2022,2023]],
  ['bajaj-dominar400',[2020,2021,2023,2024,2025]],
  ['tvs-apache-rtr160',[2020]],
]);

const group11Years = new Map([
  ['kawasaki-z1000',[2015,2016,2017,2018,2019,2020]],
  ['kawasaki-z650',[2021,2022,2023,2024]],
  ['kawasaki-ninja650',[2021,2022,2023,2024]],
  ['ktm-duke200',[2021,2022,2023,2024]],
  ['suzuki-gsxr1000',[2018,2019,2020,2021,2022]],
]);

const group12Years = new Map([
  ['kawasaki-ninja-h2',[2019,2020,2021,2022,2023]],
  ['honda-cbr1000rr-r',[2021,2022,2023]],
  ['yamaha-r3',[2020,2021,2022,2023]],
  ['ktm-super-duke1290',[2021,2022,2023]],
  ['honda-cb125r',[2022,2023,2024,2025]],
]);
const group12ReferenceYears = new Map([
  ['kawasaki-ninja-h2',2024], ['yamaha-r3',2019], ['honda-cb125r',2021],
]);

const group13Years = new Map([
  ['cfmoto-250nk',[2023,2024,2025]],
  ['cfmoto-250sr',[2023,2024,2025]],
  ['cfmoto-450nk',[2024,2025]],
  ['cfmoto-450sr',[2024,2025]],
  ['cfmoto-800nk',[2024,2025]],
  ['yamaha-r3',[2020,2021,2022,2023]],
  ['honda-cb125r',[2022,2023,2024,2025]],
]);
const group13Artwork = new Map([
  ['cfmoto-250sr','2023 kanatçıklı standart gövde'],
  ['cfmoto-450sr','Standart 450SR · kanatçık, çift kollu salıncak ve Brembo ön fren'],
  ['honda-cb125r','2024 TFT ve yeni gidon kumandaları'],
]);

const group14Years = new Map([
  ['suzuki-gn125',Array.from({length:13},(_,index)=>2006+index)],
  ['ktm-duke200',[2021,2022,2023,2024]],
  ['kawasaki-ninja-h2',[2021,2022,2023]],
  ['kawasaki-ninja400',[2020,2021,2022]],
  ['kawasaki-z400',[2020,2021,2022,2023]],
]);
const group14Artwork = new Map([
  ['suzuki-gn125','Standart GN125H · krom çamurluk ve yuvarlak far'],
  ['ktm-duke200','Standart Duke 200 · halojen far'],
  ['kawasaki-ninja-h2','Standart Ninja H2 · Mirror Coated Spark Black'],
  ['kawasaki-ninja400','2018 Ninja 400 · çift LED far ve tam grenaj'],
  ['kawasaki-z400','2019 Z400 · çıplak gövde ve LED far'],
]);

const group15Years = new Map([
  ['kawasaki-z125',[2020,2021,2022,2023,2024]],
  ['kawasaki-ninja250',[2014,2015,2016,2017]],
  ['bmw-g310r',[2022,2023,2024]],
  ['bmw-g310gs',[2022,2023,2024]],
  ['suzuki-gsxs750',[2018,2019,2020,2021]],
]);
const group15Artwork = new Map([
  ['kawasaki-z125','2019 Avrupa Z125 · 17 inç jantlı tam boy kasa'],
  ['kawasaki-ninja250','2013 Ninja 250 · çift silindirli EX250 grenajı'],
  ['bmw-g310r','2021 G 310 R · LED farlı roadster'],
  ['bmw-g310gs','2021 G 310 GS · LED farlı GS kasası'],
  ['suzuki-gsxs750','2017 GSX-S750 · standart kasa ve egzoz'],
]);

const group17Years = new Map([
  ['mondial-uag125',[2016,2017,2018,2019,2020,2021,2022]],
  ['rks-arome125',[2022,2023,2024,2025]],
  ['rks-freccia150',[2023,2024,2025]],
  ['kuba-bluebird125',[2023,2024,2025]],
  ['royal-enfield-classic350',[2022,2023,2024]],
]);
const group17OpenArtwork = new Map([
  ['mondial-uag125','Açık · Model yılına ait kasa doğrulaması eksik'],
  ['rks-arome125','Açık · Model yılına ait Arome 125 kasa doğrulaması eksik'],
  ['rks-freccia150','Açık · Model yılına ait Freccia 150 kasa doğrulaması eksik'],
  ['kuba-bluebird125','Açık · 125 cc varyantına ait kasa doğrulaması eksik'],
]);

const group16Years = new Map([
  ['harley-iron883',[2017,2018,2019,2020,2021,2022]],
  ['harley-sportster-s',[2022,2023,2024]],
  ['benelli-tnt125',[2019,2020,2021,2022,2023,2024]],
  ['ktm-duke250',[2018,2019,2020,2021]],
  ['suzuki-gsxr125',[2019,2020,2021]],
]);
const group16Artwork = new Map([
  ['harley-iron883','Yeni Iron 883 çizimi · siyah fabrika egzozu'],
  ['harley-sportster-s','2021 Sportster S · yüksek çift çıkışlı egzoz'],
  ['benelli-tnt125','2018 Tornado Naked T 125 · 12 inç jantlar ve çift egzoz çıkışı'],
  ['ktm-duke250','2017 Duke 250 · halojen farlı ikinci nesil'],
  ['suzuki-gsxr125','2017 GSX-R125 · dikey LED farlı grenaj'],
]);

for (const group of ['',...Array.from({length:20},(_,index)=>index+8)]) {
  const link = document.createElement('a');
  link.href = `?dev=1${group ? `&group=${group}` : ''}`;
  link.textContent = group ? `Grup ${group}` : 'Tüm model yılları';
  if (String(group) === (query.get('group') ?? '')) link.setAttribute('aria-current','page');
  document.getElementById('audit-nav').append(link);
}

if (query.get('dev') !== '1') location.replace('./');
else if (query.get('group') === '18') import('./ktm-group18.mjs?v=0.21.1-tr-25').then(({startKtmReview})=>startKtmReview());
else if (query.get('group') === '19') import('./group19.mjs?v=0.21.1-tr-25').then(({startGroup19Review})=>startGroup19Review());
else if (query.get('group') === '27') import('./group27.mjs?v=0.21.1-tr-25').then(({startGroup27Review})=>startGroup27Review());
else if (query.get('group') === '26') import('./group26.mjs?v=0.21.1-tr-25').then(({startGroup26Review})=>startGroup26Review());
else if (query.get('group') === '25') import('./group25.mjs?v=0.21.1-tr-25').then(({startGroup25Review})=>startGroup25Review());
else if (query.get('group') === '24') import('./group24.mjs?v=0.21.1-tr-25').then(({startGroup24Review})=>startGroup24Review());
else if (query.get('group') === '23') import('./group23.mjs?v=0.21.1-tr-25').then(({startGroup23Review})=>startGroup23Review());
else if (query.get('group') === '22') import('./group22.mjs?v=0.21.1-tr-25').then(({startGroup22Review})=>startGroup22Review());
else if (query.get('group') === '21') import('./group21.mjs?v=0.21.1-tr-25').then(({startGroup21Review})=>startGroup21Review());
else if (query.get('group') === '20') import('./group20.mjs?v=0.21.1-tr-25').then(({startGroup20Review})=>startGroup20Review());
else if (/^(?:[89]|1[0-7])$/.test(query.get('group'))) startAudit();
else import('./graphics-comparison.mjs?v=0.21.1-audit-final').then(({startComparison})=>startComparison(query));

function startAudit() {
  document.getElementById('group-audit-controls').hidden = false;
  const grid = document.getElementById('audit-grid');
  const color = document.getElementById('audit-color');
  const baseline = document.getElementById('audit-baseline');
  const summary = document.getElementById('audit-summary');
  color.append(...[1,2,3].map(number=>new Option('Fabrika seçeneği '+number,String(number-1))));

  function element(tag,text = '') {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  }

  const group8 = query.get('group') === '8';
  const group9 = query.get('group') === '9';
  const group10 = query.get('group') === '10';
  const group11 = query.get('group') === '11';
  const group12 = query.get('group') === '12';
  const group13 = query.get('group') === '13';
  const group14 = query.get('group') === '14';
  const group15 = query.get('group') === '15';
  const group16 = query.get('group') === '16';
  const group17 = query.get('group') === '17';
  const comparison = group9 || group10 || group11 || group12 || group13 || group14 || group15 || group16 || group17;
  const groupModels = group17 ? group17Years : group16 ? group16Years : group15 ? group15Years : group14 ? group14Years : group13 ? group13Years : group12 ? group12Years : group11 ? group11Years : group10 ? group10Years : group9 ? group9Years : group8 ? group8Years : null;
  const group9Count = [...group9Years.values()].reduce((total,[first,last])=>total+last-first+1,0);
  const group10Count = [...group10Years.values()].reduce((total,years)=>total+years.length,0);
  const models = groupModels ? catalog.filter(model=>groupModels.has(model.id)) : catalog;
  if (comparison) {
    const group = group17 ? 17 : group16 ? 16 : group15 ? 15 : group14 ? 14 : group13 ? 13 : group12 ? 12 : group11 ? 11 : group10 ? 10 : 9;
    baseline.closest('label').hidden = true;
    document.querySelector('main h1').textContent = `Grup ${group} görsel karşılaştırması`;
    grid.setAttribute('aria-label',`Grup ${group} kasa karşılaştırmaları`);
  }
  const cards = models.map(model => {
    const card = element('article');
    card.className = 'card audit-card';
    const title = element('h2',model.name);
    const year = element('select');
    year.setAttribute('aria-label',model.name + ' kasa yılı');
    const [first,last,initial] = group9 ? group9Years.get(model.id) :
      [model.firstYear,model.lastYear,group8 ? group8Years.get(model.id) : model.lastYear];
    const explicitYears = group10 || group11 || group12 || group13 || group14 || group15 || group16 || group17;
    const availableYears = explicitYears ? [...groupModels.get(model.id)].reverse() :
      Array.from({length:last-first+1},(_,index)=>last-index);
    for (const value of availableYears) year.add(new Option(value,value));
    year.value = explicitYears ? availableYears[0] : initial;
    const note = element('p',observations[model.id] ?? 'Yıl ve üretici ayrıntısı doğrulanmamış model çizimi.');
    note.className = 'muted';
    const reference = element('figure');
    const previousCanvas = comparison ? element('canvas') : null;
    const previousFallback = comparison ? element('p','Görsel yüklenemedi') : null;
    if (comparison) {
      previousCanvas.setAttribute('role','img');
      previousCanvas.setAttribute('aria-label',model.name + ' önceki oyun çizimi');
      previousCanvas.hidden = true;
      previousFallback.hidden = true;
      const referenceCaption = group17 && model.id === 'royal-enfield-classic350' ?
        '2021 J platformu · Halojen far' : 'Önceki oyun çizimi';
      reference.append(previousCanvas,previousFallback,element('figcaption',referenceCaption));
    } else {
      const old = element('img');
      if (legacySprite(model.id)) old.src = `./assets/models/${model.id}.webp?v=0.16.1`;
      old.loading = 'lazy';
      old.alt = model.name + ' için v0.5 inceleme çizimi';
      reference.append(old,element('figcaption','v0.5 çizimi · Kasa doğrulaması yok'));
    }

    const candidate = element('figure');
    const canvas = element('canvas');
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label',model.name + ' kasa görseli');
    const placeholder = element('p','Görsel yüklenemedi');
    placeholder.className = 'missing-image';
    const caption = element('figcaption');
    const swatch = element('p');
    swatch.className = 'spec';
    const label = element('span','Temsili görsel');
    label.className = 'representative-label';
    candidate.append(canvas,placeholder,label,swatch,caption);
    card.append(title,year);
    if (!groupModels) card.append(note);
    card.append(reference,candidate);
    grid.append(card);
    year.addEventListener('change',refresh);
    return { card,model,year,reference,previousCanvas,previousFallback,canvas,placeholder,caption,label,swatch };
  });

  if (group8) {
    const card = element('article');
    card.className = 'card audit-card';
    const preview = element('img');
    preview.src = './assets/2d-preview/yamaha-tmax560-2025.webp?v=0.21.1-tr-5';
    preview.width = 640;
    preview.height = 480;
    preview.alt = 'Yamaha TMAX 560 2025 kasa çizimi';
    const figure = element('figure');
    figure.append(preview,element('figcaption','2025 kasa önizlemesi · Oyun kataloğu 2024’te biter.'));
    card.append(element('h2','Yamaha TMAX 560 2025'),figure);
    grid.append(card);
  }

  if (group10) {
    const card = element('article');
    card.className = 'card audit-card';
    const previous = element('figure');
    const previousCanvas = element('canvas');
    const previousFallback = element('p','Görsel yüklenemedi');
    previousCanvas.setAttribute('role','img');
    previousCanvas.setAttribute('aria-label','Suzuki GN 125 2005 çizimi');
    previous.append(previousCanvas,previousFallback,element('figcaption','2005 oyun çizimi'));
    const candidate = element('figure');
    const preview = element('img');
    preview.src = './assets/2d-preview/suzuki-gn125f-export.webp?v=0.21.1-tr-7';
    preview.width = 640;
    preview.height = 480;
    preview.alt = 'Suzuki GN125F ihracat kasası çizimi';
    candidate.append(preview,element('figcaption','İhracat kasası önizlemesi · Türkiye model yılı doğrulaması açık.'));
    card.append(element('h2','Suzuki GN125F'),previous,candidate);
    grid.append(card);
    renderSprite(previousCanvas,previousFallback,{name:'Suzuki GN 125',year:2005,color:'#2960aa'});
  }

  if (group11) {
    const card = element('article');
    card.className = 'card audit-card';
    const preview = element('img');
    preview.src = './assets/2d-preview/ktm-duke200-led-export.webp?v=0.21.1-tr-8';
    preview.width = 640;
    preview.height = 480;
    preview.alt = 'KTM 200 Duke ayrık LED farlı ihracat çizimi';
    const figure = element('figure');
    figure.append(preview,element('figcaption','Hindistan LED far varyantı · Türkiye model yılı doğrulaması açık.'));
    card.append(element('h2','KTM 200 Duke · LED far'),figure);
    grid.append(card);
  }

  const visible = new Set();
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      visible.add(entry.target);
      observer.unobserve(entry.target);
      renderCard(cards.find(item=>item.card === entry.target));
    }
  },{rootMargin:'150px'}) : null;

  function renderCard({model,year,canvas,placeholder,caption,label,swatch,previousCanvas,previousFallback}) {
    const selectedYear = Number(year.value);
    const options = paintOptions(model,selectedYear);
    const paint = options[Number(color.value)] ?? options[0];
    swatch.textContent = paint?.name ?? 'Renk belirtilmedi';
    const bike = {name:model.name,year:selectedYear,color:paint?.hex,paintAccent:paint?.accent};
    const entry = spriteFor(bike);
    caption.replaceChildren();
    if (entry) {
      const source = element('a',entry.author + ' · Kaynak');
      source.href = entry.source;
      const license = element('a',entry.license);
      license.href = entry.licenseUrl;
      caption.append(source,' · ',license);
    } else {
      const variant = generationFor(model.id,selectedYear);
      if (variant) {
        const reference = element('a',variant.label + ' · Üretici referansı');
        reference.href = variant.source;
        caption.append(reference);
      }
    }
    let candidateBike = bike;
    let renderCandidate = renderSprite;
    if (comparison) {
      if (group17) {
        if (isRepresentativePilotYear(model.id,selectedYear) || !displayPilotSpriteFor(model.id,selectedYear)) {
          caption.textContent = group17OpenArtwork.get(model.id);
          renderCandidate = renderPreviousSprite;
        } else if (model.id === 'royal-enfield-classic350') {
          caption.textContent = selectedYear === 2024 ? '2024 LED far ve pilot lambaları' : 'J platformu · Halojen farlı çizim';
        } else {
          caption.textContent = 'Üretici görselleriyle doğrulanan mevcut çizim';
        }
      } else if (group16) {
        caption.textContent = group16Artwork.get(model.id);
      } else if (group14 || group15) {
        caption.textContent = (group15 ? group15Artwork : group14Artwork).get(model.id);
      } else if (group13) {
        const revised = model.id !== 'honda-cb125r' || selectedYear >= 2024;
        caption.textContent = (revised && group13Artwork.get(model.id)) || 'Üretici kaynaklarıyla doğrulanan mevcut çizim';
      } else if (group12) {
        const referenceYear = group12ReferenceYears.get(model.id);
        if (referenceYear && (model.id !== 'kawasaki-ninja-h2' || selectedYear >= 2021)) {
          candidateBike = {...bike,year:referenceYear};
          caption.textContent = `${referenceYear} kasa referansı · Türkiye model yılı açık`;
        } else {
          caption.textContent = model.id === 'honda-cbr1000rr-r' ? 'Yeni Türkiye Fireblade SP çizimi' : 'Mevcut onaylı kasa çizimi';
        }
      } else if (group11) {
        if (model.id === 'ktm-duke200') renderCandidate = renderPreviousSprite;
        caption.textContent = model.id === 'ktm-duke200' ? 'Türkiye donanımı doğrulama bekliyor' :
          model.id === 'suzuki-gsxr1000' && selectedYear >= 2019 ? '2019 siyah egzoz çizimi' : 'Onaylı kasa çizimi';
      } else caption.textContent = group10 ? 'Grup 10 eşleştirmesi' : 'Grup 9 çizimi';
      if (group17 && model.id === 'royal-enfield-classic350') {
        renderSprite(previousCanvas,previousFallback,{...bike,year:2021});
      } else {
        renderPreviousSprite(previousCanvas,previousFallback,bike);
      }
    }
    renderCandidate(canvas,placeholder,candidateBike,label);
  }

  function refresh() {
    let covered = 0;
    let modelArt = 0;
    for (const item of cards) {
      const {card,model,year,reference} = item;
      reference.hidden = !comparison && (!baseline.checked || !legacySprite(model.id));
      if (spriteFor({name:model.name,year:Number(year.value)})) covered += 1;
      if (generationFor(model.id,Number(year.value)) || legacySprite(model.id) || atlasFor(model.id)) modelArt += 1;
      if (!observer || visible.has(card)) renderCard(item);
    }
    summary.textContent = group17 ? '20 model yılı · 5 eşleştirme · 15 açık yıl · 1 yeni çizim' : group16 ? '22 model yılı · 22 eşleştirme · 1 yeni çizim' : group15 ? '19 model yılı · 19 mevcut çizim eşleştirmesi' : group14 ? '27 model yılı · 27 mevcut çizim eşleştirmesi' : group13 ? '20 model yılı · 20 eşleştirme · 3 yeni çizim' : group12 ? '19 model yılı · 8 eşleştirme · 11 açık yıl · 1 yeni çizim' : group11 ? '23 model yılı · 19 eşleştirme · 4 açık yıl · 1 ihracat önizlemesi' : group10 ? `${cards.length} oyun içi kasa çizimi · ${group10Count} model yılı · 1 ihracat önizlemesi` : group9 ? `${cards.length} kasa · ${group9Count} model yılı` : group8 ? 'Grup 8 · 4 oyun içi kasa ve 1 katalog dışı önizleme' : `${cards.length} model · ${modelArt} modele özel çizim · ${covered} doğrulanmış kasa`;
  }

  for (const {card} of cards) observer?.observe(card);
  color.addEventListener('change',refresh);
  baseline.addEventListener('change',refresh);
  refresh();
}
