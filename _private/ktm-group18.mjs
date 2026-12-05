import {catalog,paintOptions} from './bikes.mjs?v=0.16.1';
import {pilotSpriteFor} from './sprite-pilot.mjs?v=0.21.1-tr-24';
import {paintPilot,renderSprite} from './sprite-display.mjs?v=0.21.1-tr-24';
import {renderSprite as renderLegacy} from './sprite.mjs?v=0.21.1-stage1';

const cases = {
  'ktm-duke125': [
    {last:2023,art:2017,detail:'İkinci nesil · bölünmüş LED far, ince 125 cc tek silindir, boru kafes ve cıvatalı kuyruk.',
      evidence:'https://press.ktm.com/news-new-duke-duo-delivers-big?id=48789&l=international&menueid=3050'},
  ],
  'ktm-duke250': [
    {last:2021,art:2017,detail:'İkinci nesil · tek parça halojen reflektör, 249 cc tek silindir ve sağ yanda siyah susturucu.',
      evidence:'https://sparepartsfinder.ktm.com/ComponentGroupTemplate/Index/19143?isEngine=False&modelidentifier=1001933442'},
    {last:2022,art:2022,detail:'İkinci nesil · bölünmüş LED farlı pazar varyantı. KTM Çin aynı yılda halojen varyantını da belgeliyor.',
      evidence:'https://www.ktmindia.com/-/media/Images/ktm/brochure/KTM-DUKE-Range-E-Brochure-2022.ashx'},
    {last:2023,art:2022,detail:'İkinci nesil · bölünmüş LED farlı pazar varyantı. Halojen far aynı dönemde bazı pazarlarda devam etti.',
      evidence:'https://sparepartsfinder.ktm.com/ComponentGroupTemplate/PrintComponentGroupTemplate/60037?culture=en&modelidentifier=1002339631&tenantId=1'},
  ],
  'ktm-duke790': [
    {last:2020,art:2018,detail:'İlk Scalpel · 799 cc paralel çift, uzun ince depo kaplaması, döküm arka taşıyıcı ve yüksek sağ susturucu.',
      evidence:'https://press.ktm.com/news-ktm-790-duke-the-scalpel-is-in-dealers-now?id=63722&l=international&menueid=3050'},
  ],
  'ktm-duke890': [
    {last:2021,art:2021,detail:'Standart 890 · 889 cc LC8c paralel çift, açık yolcu selesi ve yüksek sağ susturucu.',
      evidence:'https://press.ktm.com/news-fresh-from-the-grindstone-the-new-ktm-890-duke-sharpens-the-scalpel-and-the-2021-ktm-street-range?id=123446&l=north+america&menueid=6521'},
    {last:2022,art:2021,detail:'2021 standart kasa karşılaştırma adayı. GP’nin yolcu selesi kapağı ve R tipi jantları farklıdır.',
      evidence:'https://press.ktm.com/news-2022-ktm-890-duke-gp-a-new-duke-steps-into-the-ring?id=150333&l=international&menueid=3050'},
    {last:2023,art:2021,detail:'2021 standart kasa karşılaştırma adayı. Üretici 2023 GP donanımını ayrı belgeliyor.',
      evidence:'https://www.ktm.com/ja-jp/ktm-world/news/MY2023-streetmodel.html'},
  ],
  'ktm-duke990': [
    {last:2024,art:2024,detail:'İlk 990 Sniper · ortada dikey optikler, açık yan aydınlatma, 947 cc paralel çift ve yukarı açılı sağ susturucu.',
      evidence:'https://press.ktm.com/news-the-2024-ktm-990-duke-hits-the-bullseye-with-sniper-like-accuracy?id=188325&l=international&menueid=3050'},
    {last:2025,art:2024,detail:'2024 standart kasa karşılaştırma adayı. KTM’nin 2025 R donanımı ayrı. Standart 2025 için eşleşme açık.',
      evidence:'https://press.ktm.com/news-punish-the-competition-with-the-tougher-new-2025-ktm-990-duke-r?id=207098&l=international&menueid=3050'},
  ],
};

// Preserve the game coverage that the Group 18 review originally compared.
const previewYears = new Set([
  'ktm-duke125:2019','ktm-duke125:2021','ktm-duke790:2019','ktm-duke790:2020',
  'ktm-duke890:2022','ktm-duke890:2023','ktm-duke990:2025',
]);

export function ktmEvidenceFor(id,year) {
  return cases[id]?.find(entry=>year<=entry.last);
}

export const node = (tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});

export function control(parent,label) {
  const wrapper = node('label',label);
  const select = node('select');
  select.setAttribute('aria-label',label);
  wrapper.append(select);
  parent.append(wrapper);
  return select;
}

export function preview(label) {
  const figure = node('figure');
  const title = node('figcaption',label);
  const stage = node('div');
  stage.className = 'graphics-stage ktm-stage';
  const canvas = node('canvas');
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',label);
  const fallback = node('span','Yükleniyor…');
  canvas.hidden = true;
  stage.append(canvas,fallback);
  figure.append(title,stage);
  return {figure,canvas,fallback};
}

export async function renderPilot(preview,stem,bike) {
  const {canvas,fallback} = preview;
  try {
    const {image} = await paintPilot(stem+'.webp',stem+'-mask.webp',bike);
    if (!canvas.isConnected) return;
    canvas.width = image.width;
    canvas.height = image.height;
    canvas.getContext('2d').drawImage(image,0,0);
    canvas.hidden = false;
    fallback.hidden = true;
  } catch {
    if (canvas.isConnected) fallback.textContent = 'Görsel yüklenemedi.';
  }
}

export function startKtmReview() {
  const root = document.getElementById('audit-grid');
  root.className = 'graphics-review';
  root.setAttribute('aria-label','Grup 18 KTM kasa karşılaştırması');
  document.querySelector('main h1').textContent = 'Grup 18 · KTM Duke kasa karşılaştırması';

  const models = catalog.filter(model=>cases[model.id]).sort((a,b)=>a.cc-b.cc);
  const years = models.flatMap(model=>Array.from({length:model.lastYear-model.firstYear+1},
    (_,offset)=>[model.id,model.firstYear+offset]));
  const covered = years.filter(([id,year])=>!previewYears.has(id+':'+year)).length;
  document.getElementById('audit-summary').textContent =
    `${models.length} model · ${years.length} model yılı · ${covered} oyun eşleştirmesi · ${years.length-covered} önizleme yılı · 462/519 kapsam`;

  const filters = node('div');
  filters.className = 'graphics-filters';
  const model = control(filters,'Model');
  const year = control(filters,'Model yılı');
  const color = control(filters,'Boya rengi');
  model.append(...models.map(item=>new Option(item.name,item.id)));
  const comparison = node('section');
  comparison.className = 'graphics-detail';
  const reference = node('details');
  const refPreview = preview('KTM 1390 Super Duke R 2024 · kalite ve perspektif referansı');
  reference.append(node('summary','KTM 1390 kalite referansını göster'),refPreview.figure);
  reference.addEventListener('toggle',()=>{
    if (reference.open && refPreview.canvas.hidden) {
      renderSprite(refPreview.canvas,refPreview.fallback,{name:'KTM 1390 Super Duke R',year:2024});
    }
  });
  root.append(filters,comparison,reference);

  function render() {
    const selected = models.find(item=>item.id===model.value);
    const modelYear = Number(year.value);
    const {art,detail,evidence} = ktmEvidenceFor(selected.id,modelYear);
    const paint = paintOptions(selected,modelYear)[color.selectedIndex];
    const bike = {name:selected.name,year:modelYear,color:paint?.hex,paintAccent:paint?.accent};
    const matched = previewYears.has(selected.id+':'+modelYear) ? null : pilotSpriteFor(selected.id,art);
    const before = preview('Eski çizim');
    const after = preview(matched ? 'Yeni çizim' : 'Yeni çizim adayı');
    const cards = node('div');
    cards.className = 'ktm-comparison';
    cards.append(before.figure,after.figure);
    const source = Object.assign(node('a','KTM üretici kaynağı'),{href:evidence});
    comparison.replaceChildren(
      node('h2',`${bike.name} · ${modelYear}`),
      node('p',detail),
      node('p',matched ? 'Oyundaki çizim · 640 × 480 px · Fiziksel iPhone’da onaylandı'
        : `Oyundaki eski çizim korunuyor · ${art} kasa önizlemesi · 640 × 480 px`),
      source,cards,
    );

    if (matched) renderPilot(before,matched.base.replace('2d-pilot/','2d-preview/group18/').replace(/\.webp$/,''),bike);
    else renderLegacy(before.canvas,before.fallback,bike);
    renderPilot(after,`2d-pilot/${selected.id}-${art}`,bike);
  }

  function selectYear() {
    const selected = models.find(item=>item.id===model.value);
    color.replaceChildren(...paintOptions(selected,Number(year.value)).map((paint,index)=>new Option(paint.name,index)));
    render();
  }

  function selectModel() {
    year.replaceChildren(...years.filter(([id])=>id===model.value).map(([,value])=>new Option(value,value)));
    selectYear();
  }

  model.addEventListener('change',selectModel);
  year.addEventListener('change',selectYear);
  color.addEventListener('change',render);
  selectModel();
}
