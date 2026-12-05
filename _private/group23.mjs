import {startBodyReview} from './group19.mjs?v=0.21.1-tr-22';

const cases = [
  {id:'ktm-duke125',art:2017,years:[2019,2021],archivedYears:[],
    detail:'Avrupa ikinci nesil 125 Duke. Ayrık LED ön yüz, dar depo ve cıvatalı kuyruk. Grup 18’in 2017 çizimi kullanılıyor.',
    sources:[
      ['KTM · 2017 nesil tanıtımı','https://press.ktm.com/news-new-duke-duo-delivers-big?id=48789&l=international&menueid=3050'],
      ['KTM · 2019 F4003S1 aydınlatma','https://sparepartsfinder.ktm.com/ComponentGroupTemplate/Index/49824?modelidentifier=1001547522&isEngine=False'],
      ['KTM · 2021 F4003U1 aydınlatma','https://sparepartsfinder.ktm.com/ComponentGroupTemplate/Index/56401?modelidentifier=1003395727&isEngine=False'],
    ]},
  {id:'ktm-duke790',art:2018,years:[2019,2020],archivedYears:[],
    detail:'İlk 799 cc Scalpel. 2018 çizimindeki ayrık LED far ve dar depo kaplaması devam ediyor. KTM 2020 modelinde renk ve grafik güncellemesini belgeliyor.',
    sources:[
      ['KTM · 2019 F9603S5 ön kaplama','https://sparepartsfinder.ktm.com/ComponentGroupTemplate/Index/49750?modelidentifier=1001524148&isEngine=False'],
      ['KTM · 2020 F9603T6 ön kaplama','https://sparepartsfinder.ktm.com/ComponentGroupTemplate/Index/49750?modelidentifier=1001667287&isEngine=False'],
      ['KTM · 2020 renk ve grafik duyurusu','https://press.ktm.com/news-updated-with-photos-ktm-reveals-2020-triple-ktm-north-america?id=95932&l=north+america&menueid=6521'],
    ]},
  {id:'ktm-duke890',art:2021,years:[2022,2023],archivedYears:[],
    detail:'2022 F9703V2 standart 889 cc model, 2021 çiziminin ayrık LED farını, ön kaplamasını ve yolcu selesini kullanıyor. GP’nin sele kapağı ve turuncu jantları ile R’nin yürüyen aksamı ayrı.',
    unmappedYears:{2023:'2023 standart 890 Duke için fabrika model yılı doğrulanamadı. KTM 2023 için GP ve R’yi belgeliyor. Katalogdaki eski görsel kullanılıyor.'},
    sources:[
      ['KTM · 2022 standart F9703V2 depo ve sele','https://sparepartsfinder.ktm.com/ComponentGroupTemplate/Index/58115?modelidentifier=1002107171&isEngine=False'],
      ['KTM · 2023 GP F9703WD','https://sparepartsfinder.ktm.com/Result?ModelIdentification=1002637506'],
      ['KTM · 2023 R F9703W3','https://sparepartsfinder.ktm.com/Result?ModelIdentification=1002338185'],
    ]},
  {id:'ktm-duke990',art:2024,years:[2025],archivedYears:[],
    detail:'Katalogdaki 123 PS Duke, 2024’te tanıtılan standart 990 kasasını tarif ediyor. KTM, 2025 duyurusunda 130 PS R’yi ayrı model olarak belgeliyor.',
    unmappedYears:{2025:'Standart 990 için 2025 fabrika model yılı doğrulanamadı. KTM’nin Ocak 2025 fiyat duyurusu standart modelin satışını belgeliyor. Katalogdaki eski görsel kullanılıyor.'},
    sources:[
      ['KTM · 2024 standart 990','https://press.ktm.com/news-the-2024-ktm-990-duke-hits-the-bullseye-with-sniper-like-accuracy?id=188325&l=international&menueid=3050'],
      ['KTM · Ocak 2025 standart 990 fiyat duyurusu','https://press.ktm.com/news-ktm-990-duke-nuovo-prezzo-stesso-carattere-ready-to-race?id=211840&l=italy&menueid=5728'],
      ['KTM · 2025 990 Duke R duyurusu','https://www.ktm.com/en-int/2025-ktm-990-duke-r-press-kit.html'],
    ]},
  {id:'ktm-rc125',art:2017,years:[2019,2021],archivedYears:[],
    detail:'İlk nesil RC 125. KTM 2017 ve 2019 için ortak çift projektörlü aydınlatma şemasını belgeliyor. Mevcut 2017 RC çizimi kullanılıyor.',
    unmappedYears:{2021:'KTM kataloğunda 2020 ilk nesil ve 2022 yeni nesil listeleniyor. Hindistan’da ikinci nesil 2021’de satışa çıktı. İlk nesil için 2021 fabrika model yılı doğrulanamadı.'},
    sources:[
      ['KTM · 2019 F5003S1 aydınlatma','https://sparepartsfinder.ktm.com/ComponentGroupTemplate/Index/45079?modelidentifier=1001547538&isEngine=False'],
      ['KTM · 2022 yeni nesil','https://press.ktm.com/news-the-2022-ktm-rc-range-brings-ktm-race-dna-to-the-street?id=138914&l=international&menueid=3050'],
      ['Bajaj Auto · Hindistan 2021 lansmanı','https://www.bajajauto.com/news-media/press-releases/ktm-rc-range-gen-2-launched-racetrack-dna-for-the-street'],
    ]},
];

export function startGroup23Review() {
  startBodyReview(cases,{
    group:23,
    title:'KTM kasa ve model yılı karşılaştırması',
    summary:'5 model · 9 model yılı · 6 eşleştirme · 3 açık yıl · 640 × 480 px · 481/519 kapsam',
    afterLabel:'Eşleşen çizim',
  });
}
