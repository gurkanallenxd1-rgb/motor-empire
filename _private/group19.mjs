import {catalog,paintOptions} from './bikes.mjs?v=0.16.1';
import {renderSprite} from './sprite-display.mjs?v=0.21.1-tr-25';
import {control,node,preview,renderPilot} from './ktm-group18.mjs?v=0.21.1-tr-25';

import {renderSprite as renderLegacy} from './sprite.mjs?v=0.21.1-stage1';

const group19 = [
  {id:'ktm-super-duke1290',art:2020,years:[2020,2021,2022,2023],
    detail:'Üçüncü nesil standart R. Ayrık LED far, LC8 V2, çelik boru kafes, tek taraflı salıncak ve sağ susturucu.',
    sources:[
      ['KTM 2020 lansmanı','https://press.ktm.com/news-ktm-show-off-new-triple-model-threat-at-eicma-2019?id=95883&l=international&menueid=3050'],
      ['KTM 2021 aydınlatma şeması','https://sparepartsfinder.ktm.com/ComponentGroupTemplate/PrintComponentGroupTemplate/55509?culture=en&modelidentifier=1001932193&tenantId=1'],
      ['KTM 2022 R ve EVO','https://press.ktm.com/news-2022-ktm-1290-super-duke-r-and-ktm-1290-super-duke-r-evo-the-beast-evolved?id=145075&l=international&menueid=3050'],
      ['KTM 2023 R parça kataloğu','https://sparepartsfinder.ktm.com/ComponentGroupTemplate/PrintComponentGroupTemplate/53964?culture=en&modelidentifier=1002338193&tenantId=1'],
    ]},
  {id:'kuba-bluebird125',art:2022,years:[2022],open:true,
    detail:'Kuba kılavuzu bu gövdeyi 50 cc olarak belgeliyor. 125 cc fabrika kasası ve model yılı doğrulanamadı.',
    sources:[['Kuba Bluebird kullanım kılavuzu · teknik özellikler','https://adalyamotor.com/wp-content/uploads/2025/08/Kuba-Bluebird-Kullanim-Kilavuzu.pdf#page=42']]},
  {id:'rks-freccia150',art:2022,years:[2022,2024],
    detail:'Yüksek ön cam, yükseltilmiş orta tünel ve basamaklı sele. Üretici 2024 kasasını belgeliyor. 2022 eşleşmesi dönem kaydına dayanıyor.',
    sources:[['RKS Freccia 150','https://www.rksmotor.com.tr/model/freccia-150.html'],
      ['2022 dönem tanıtımı','https://www.youtube.com/watch?v=xwVvSOngdf0']]},
  {id:'mondial-uag125',art:2015,years:[2015],
    detail:'Dikdörtgen far, ayrı depo, düz sele ve telli 18 inç ön jant. Kasa ayrıntıları Mondial parça şemalarına, 2015 yılı fotoğraflı model kaydına dayanıyor.',
    sources:[
      ['Mondial 125 UAG far şeması','https://portal.umaonline.com.tr/patlak-resim/M0062027.jpg'],
      ['Mondial 125 UAG depo şeması','https://portal.umaonline.com.tr/patlak-resim/M0062021.jpg'],
      ['Mondial 125 UAG ön teker şeması','https://portal.umaonline.com.tr/patlak-resim/M0062032.jpg'],
      ['Mondial 125 UAG 2015 fotoğraflı model kaydı','https://www.arabam.com/ilan/sahibinden-satilik-mondial-125-uag/sahibinden-mondial-125-uag/44417440'],
    ]},
  {id:'bajaj-pulsar-ns200',art:2024,years:[2024,2025],
    detail:'Bajaj 2024 güncellemesinde LED aydınlatma ve dijital göstergeyi belgeliyor. Boya maskesi depo, yan kapak ve ön çamurluğu kapsıyor.',
    sources:[['Bajaj 2024 lansmanı','https://www.bajajauto.com/news-media/press-releases/bajaj-auto-unveils-the-2024-editions-of-pulsar-ns-series-with-all-new-digital-consoles-led-headlamps']]},
];

export function startGroup19Review() {
  startBodyReview(group19,{
    group:19,
    title:'Çizim ve boya karşılaştırması',
    summary:'5 model · 640 × 480 px · 462/519 kapsam',
  });
}

export function startBodyReview(cases,{group,title,summary,research,afterLabel='Yeni çizim'}) {
  const root = document.getElementById('audit-grid');
  root.className = 'graphics-review';
  root.setAttribute('aria-label',`Grup ${group} karşılaştırması`);
  document.querySelector('main h1').textContent = `Grup ${group} · ${title}`;
  document.getElementById('audit-summary').textContent = summary;

  const filters = node('div');
  filters.className = 'graphics-filters';
  const model = control(filters,'Model');
  const year = control(filters,'Model yılı');
  const color = control(filters,'Boya rengi');
  const comparison = node('section');
  comparison.className = 'graphics-detail';
  const reference = node('details');
  const referencePreview = preview('KTM 1390 Super Duke R 2024 · kalite referansı');
  reference.append(node('summary','KTM 1390 kalite referansını göster'),referencePreview.figure);
  reference.addEventListener('toggle',()=>{
    if (reference.open && referencePreview.canvas.hidden) {
      renderSprite(referencePreview.canvas,referencePreview.fallback,{name:'KTM 1390 Super Duke R',year:2024});
    }
  });
  root.append(filters,comparison,reference);
  if (research) root.append(node('p',research));
  model.append(...cases.map(entry=>new Option(catalog.find(item=>item.id===entry.id).name,entry.id)));

  function render() {
    const entry = cases.find(item=>item.id===model.value);
    const selected = catalog.find(item=>item.id===entry.id);
    const modelYear = Number(year.value);
    const paint = paintOptions(selected,modelYear)[color.selectedIndex];
    const bike = {name:selected.name,year:modelYear,color:paint?.hex,paintAccent:paint?.accent};
    const stem = entry.id+'-'+(entry.artByYear?.[modelYear] ?? entry.art);
    const before = preview('Eski çizim');
    const cards = node('div');
    cards.className = 'ktm-comparison';
    cards.append(before.figure);
    const pending = entry.unmappedYears?.[modelYear] ?? (entry.open && '125 cc çizimi için üretici kanıtı bekleniyor.');
    const after = pending ? node('p',pending)
      : preview(afterLabel);
    cards.append(after.figure ?? after);
    const sources = node('ul');
    for (const [label,href] of entry.sources) {
      const item = node('li');
      item.append(Object.assign(node('a',label),{href}));
      sources.append(item);
    }
    comparison.replaceChildren(node('h2',selected.name+' · '+modelYear),node('p',entry.detail),sources,cards);
    if (entry.archivedYears && !entry.archivedYears.includes(modelYear)) {
      renderLegacy(before.canvas,before.fallback,bike);
    } else {
      renderPilot(before,`2d-preview/group${group}/${stem}`,bike);
    }
    if (!pending) renderPilot(after,'2d-pilot/'+stem,bike);
  }

  function selectYear() {
    const selected = catalog.find(item=>item.id===model.value);
    color.replaceChildren(...paintOptions(selected,Number(year.value)).map((paint,index)=>new Option(paint.name,index)));
    render();
  }

  function selectModel() {
    year.replaceChildren(...cases.find(entry=>entry.id===model.value).years.map(value=>new Option(value,value)));
    selectYear();
  }
  model.addEventListener('change',selectModel);
  year.addEventListener('change',selectYear);
  color.addEventListener('change',render);
  selectModel();
}
