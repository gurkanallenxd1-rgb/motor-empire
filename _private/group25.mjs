import {startBodyReview} from './group19.mjs?v=0.21.1-tr-24';

const cases = [
  {id:'yamaha-ybr125',art:2012,years:[2010],archivedYears:[],
    detail:'Avrupa YBR125ED 51D kasası. Depo yan hava kanalları ve ön kaplama için 2012 çizimi kullanılıyor.',
    sources:[
      ['Yamaha · Orijinal parça kataloğu', 'https://www.yamaha-motor.eu/gb/en/service-support/parts-catalogue/'],
      ['Yamaha · 2010 YBR125ED depo şeması', 'https://www.bike-parts-yam.com/yamaha-motorcycle/125-MOTO/2010/YBR/YBR125ED/FUEL-TANK/2010_53416-53416/21/0/36459'],
      ['Yamaha · 2012 parça kataloğu', 'https://www.recambios-motos.com/yamaha/pdf/YBR125%202012.pdf#page=30'],
    ]},
  {id:'tvs-apache-rtr160',art:2016,years:[2017,2018,2019,2021],archivedYears:[],
    artByYear:{2021:2020},
    detail:'Standart 2V. 2017–2019 için önceki Hyper Edge kasa çizimi kullanılıyor. 2019 modelinde Super Moto ABS güncellemesi var. 2021 BS-VI, 2020 çizimini kullanıyor. TVS, 4V ve 2022 LED far güncellemelerini ayrı duyurdu.',
    sources:[
      ['TVS · Hyper Edge kılavuzu', 'https://www.tvsmotor.com/ci/-/media/Feature/IB/Documents/Common/Owner-Manual/OM_Apache-RTR-160.pdf#page=17'],
      ['TVS · 2018 RTR 160 broşürü', 'https://www.tvsapache.com/assets/pdf/Apache-RTR-160-Leaflet-2018.pdf'],
      ['TVS · 2019 Super Moto ABS duyurusu', 'https://www.tvsmotor.com/media/press-release/tvs-motor-company-updates-tvs-apache-rtr-series-with-abs'],
      ['TVS · Ocak 2021 2V broşürü', 'https://www.tvsmotor.com/tvs-apache/-/media/Brand-Pages/Apache/Brochure/Apache-RTR-160.pdf'],
      ['TVS · 2022 kasa güncellemesi', 'https://www.tvsmotor.com/media/press-release/tvs-motor-company-launches-the-all-new-2022-tvs-apache-rtr-160-and-2022-tvs-apache-rtr-180'],
    ]},
  {id:'mondial-drift-l',years:[2017,2018],archivedYears:[],
    unmappedYears:{
      2017:'2017 Drift L fabrika model yılı doğrulanamadı.',
      2018:'2018 Drift L fabrika model yılı doğrulanamadı.',
    },
    detail:'Dönem kılavuzunda 125 MH Drift geçiyor. Drift L, 2019 Motobike fuarında Euro 4 donanımıyla belgelenmiş. İki katalog yılı eski çizimi kullanıyor.',
    sources:[
      ['Mondial · 125 MH Drift üretici kataloğu', 'https://www.uma.com.tr/images/kataloglar/mondial_katalog.pdf#page=12'],
      ['Mondial · 125 MH Drift kullanım kılavuzu', 'https://www.mondimotor.com/kullanma-kilavuzlari/urunler/motosikletler/touring/mondial/mondial-125-mh-drift-kullanma-kilavuzu.pdf'],
      ['Oto Ajanda · 2019 Motobike fuarı', 'https://www.otoajanda.com/2019-motobike-istanbul-cok-satan-mondial-nepale-ulasan-cf-moto-modelleri/'],
    ]},
  {id:'yamaha-delight125',art:2018,years:[2019,2020],archivedYears:[],
    detail:'2019 ve 2020 LTS125-C, gidondaki farı ve ön kaplamadaki sinyalleriyle 2018 çizimine eşleşiyor. 2021 Euro 5 çizimi ayrı.',
    sources:[
      ['Yamaha · 2019 D’elight kılavuzu', 'https://tr-yamaha-motor.com/user_manual/2019/DELIGHT-KULLANICI-EL-KITABI-%282019%29.pdf'],
      ['Yamaha · 2020 D’elight kılavuzu', 'https://tr-yamaha-motor.com/user_manual/2020/DELIGHT-125-KULLANICI-EL-KITABI-%282020%29.pdf'],
      ['Yamaha · 2021 Euro 5 teknik föyü', 'https://cdn2.yamaha-motor.eu/prod/product-assets/2021/LTS125/Factsheets/2021-LTS125_en.pdf'],
    ]},
  {id:'bajaj-dominar400',art:2023,years:[2022],archivedYears:[],
    detail:'2021 sonbaharında duyurulan fabrika tur donanımı. Yüksek cam, elcik korumaları, motor alt koruması ve arka taşıyıcı için 2023 çizimi kullanılıyor.',
    sources:[
      ['Bajaj · Fabrika tur donanımı duyurusu', 'https://www.bajajauto.com/news-media/press-releases/bajaj-auto-launches-the-new-dominar-400-with-factoryfitted-touring-accessories-at-217-lacs'],
      ['Bajaj · 2021–22 yıllık raporu', 'https://investors.bajajauto.com/ar22/management-discussion-analysis-22/'],
    ]},
];

export function startGroup25Review() {
  startBodyReview(cases,{
    group:25,
    title:'Model yılı ve kasa karşılaştırması',
    summary:'10 model yılı · 8 eşleşme · 2 bekleyen · 499/519 kapsam',
    afterLabel:'Eşleşen çizim',
  });
}
