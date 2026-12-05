import {startBodyReview} from './group19.mjs?v=0.21.1-tr-25';

const cases = [
  {id:'rks-arome125',art:2021,years:[2022,2025],archivedYears:[],
    detail:'Standart RKS Arome 125. Çift köşeli far, ön grenaj ve alçak arka gövde en yakın belgelenmiş kasadan geliyor. 2022 ve 2025 için fabrika model yılına bağlı kasa kanıtı açık.',
    sources:[
      ['RKS · Arome 125 ön gövde','https://www.rksmotor.com.tr/upload/urunler/arome-125-20230403-113219-1.png'],
      ['RKS · Arome 125 gövde','https://www.rksmotor.com.tr/upload/urunler/arome-125-20230703-084619-3.png'],
    ]},
  {id:'mondial-uag125',art:2015,years:[2016,2017,2018,2019,2020,2021,2022],archivedYears:[],
    detail:'125 UAG parça şemalarına dayanan 2015 çizimi. Dikdörtgen far, ayrı depo, düz sele ve telli ön jant kullanılıyor. Yıl bazında 125 UAG kasa kaydı açık.',
    sources:[
      ['Mondial · 125 UAG far şeması','https://portal.umaonline.com.tr/patlak-resim/M0062027.jpg'],
      ['Mondial · 125 UAG depo şeması','https://portal.umaonline.com.tr/patlak-resim/M0062021.jpg'],
      ['Mondial · 125 UAG ön teker şeması','https://portal.umaonline.com.tr/patlak-resim/M0062032.jpg'],
    ]},
  {id:'mondial-drift-l',art:2020,years:[2017,2018],archivedYears:[],
    detail:'2019 döneminde belgelenen Drift L ailesine en yakın mevcut 125 cc çizim. 2017 ve 2018 Drift L fabrika yılları açık. Dönem 125 MH Drift modeli ayrı değerlendirildi.',
    sources:[
      ['Mondial · 125 Drift L','https://mondialmotor.com.tr/model/125-drift-l'],
      ['Mondial · 125 MH Drift dönem kataloğu','https://www.uma.com.tr/images/kataloglar/mondial_katalog.pdf#page=12'],
      ['2019 Motobike · Drift L','https://www.otoajanda.com/2019-motobike-istanbul-cok-satan-mondial-nepale-ulasan-cf-moto-modelleri/'],
    ]},
  {id:'kuba-bluebird125',art:2022,years:[2022,2023,2024,2025],archivedYears:[2022],
    detail:'Kuba Brilliant 125 referansıyla hazırlanan 125 cc CVT retro scooter çizimi. Kaynak model 8,05 HP ve ön disk frenli. Bluebird 50 referanslı eski 2022 çizimi arşivde. Bluebird 125 fabrika kasası açık.',
    sources:[
      ['Kuba · Brilliant 125 teknik özellikleri','https://www.kubamotor.com.tr/model/brilliant-125'],
      ['Kuba · Eski Bluebird kılavuzu','https://adalyamotor.com/wp-content/uploads/2025/08/Kuba-Bluebird-Kullanim-Kilavuzu.pdf#page=42'],
    ]},
  {id:'ktm-duke890',art:2021,years:[2023],archivedYears:[],
    detail:'Standart 889 cc 890 Duke çizimi. 2023 gamındaki GP ve R donanımları ayrı. Standart model yılı açık.',
    sources:[
      ['KTM · Standart 890 Duke parça kaydı','https://sparepartsfinder.ktm.com/ComponentGroupTemplate/Index/53828?modelidentifier=1002107171&isEngine=False'],
      ['KTM · 2023 ürün gamı','https://press.ktm.com/news-ktm-updates-its-2023-street-range-with-fresh-new-colorways?id=168537&l=international&menueid=3050'],
    ]},
  {id:'ktm-duke990',art:2024,years:[2025],archivedYears:[],
    detail:'947 cc, 123 PS standart 990 Duke. Ocak 2025 satış duyurusundaki modelin en yakın çizimi 2024 standart kasa. 130 PS R ayrı donanım.',
    sources:[
      ['KTM · Standart 990 Duke teknik verileri','https://www.ktm.com/en-au/models/naked-bike/2024-ktm-990-duke/technical-specifications.html'],
      ['KTM · Ocak 2025 standart model duyurusu','https://press.ktm.com/news-ktm-990-duke-nuovo-prezzo-stesso-carattere-ready-to-race?id=211840&l=italy&menueid=5728'],
    ]},
  {id:'ktm-rc125',art:2017,years:[2021],archivedYears:[],
    detail:'Avrupa 2020’ye kadar belgelenen çift projektörlü ilk nesil 125 cc kasa. Hindistan’da 2021 sonundaki ikinci nesil lansmanı KTM’nin 2022 ürün ailesine ait. Avrupa 2021 fabrika kasası açık.',
    sources:[
      ['KTM · 2020 RC 125 parça kaydı','https://sparepartsfinder.ktm.com/Result?ModelIdentification=1001679865'],
      ['KTM · 2022 RC ailesi duyurusu','https://press.ktm.com/news-the-2022-ktm-rc-range-brings-ktm-race-dna-to-the-street?id=138914&l=international&menueid=3050'],
      ['Bajaj · Hindistan ikinci nesil lansmanı','https://www.bajajauto.com/news-media/press-releases/ktm-rc-range-gen-2-launched-racetrack-dna-for-the-street'],
    ]},
];

export function startGroup27Review() {
  startBodyReview(cases,{
    group:27,
    title:'Final grafik karşılaştırması',
    summary:'519/519 kapsam · 501 önceki eşleşme · 18 temsili eşleşme',
    afterLabel:'Temsili çizim',
  });
}
