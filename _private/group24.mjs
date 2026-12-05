import {startBodyReview} from './group19.mjs?v=0.21.1-tr-22';

const cases = [
  {id:'suzuki-vstrom650',art:2017,years:[2018,2019,2023,2024],archivedYears:[],
    detail:'Standart V-Strom 650. 2017 kasasının gagalı ön grenajı, dikey farı ve döküm jantları kullanılıyor. XT’nin tel jantları ve elcik korumaları ayrı donanım.',
    sources:[
      ['Suzuki · 2018 V-Strom 650 ve XT', 'https://www.globalsuzuki.com/motorcycle/smgs/products/2021v-strom650_xt/'],
      ['Suzuki · 2017–2025 model yılı listesi', 'https://store.suzukicycles.com/p/drive-chain-kit-v-strom-650'],
      ['Suzuki · 2023 model gamı', 'https://suzukicycles.com/news/2022/09/14/22/15/suzuki-launches-returning-2023-v-strom-650-adventure-tourers-and-burgman-400-scooter'],
      ['Suzuki · 2024 model gamı', 'https://suzukicycles.com/news/2023/06/suzuki-unveils-next-wave-of-motorcycles-adding-to-a-strong-2024-lineup'],
    ]},
  {id:'aprilia-rs125',art:2021,years:[2022,2023,2024],archivedYears:[],
    detail:'Standart Euro 5 RS 125. Üçlü LED ön yüz ve tam grenaj için 2021 çizimi kullanılıyor. GP Replica ayrı grafik ve donanım paketi. Kasım 2024’te duyurulan Euro 5+ güncellemesi sonraki ürün gamına ait.',
    sources:[
      ['Piaggio · 2022 standart RS 125 ve GP Replica', 'https://wide.piaggiogroup.com/en/articles/products/new-2022-aprilia-products-finally-land-at-dealerships/index.html'],
      ['Aprilia · 2023 ürün gamı', 'https://wlassets.aprilia.com/wlassets/aprilia/de/brochure/2022/DE-DIGITAL-Aprilia-Range_2023-11-2022/original/DE-DIGITAL-Aprilia-Range_2023-11-2022.pdf#page=21'],
      ['Aprilia · MY24 model listesi', 'https://www.aprilia.com/wlassets/aprilia/pl/price-list/Cennik_MY24_Aprilia_Q2/original/Cennik_MY24_Aprilia_Q2.pdf'],
      ['Piaggio · Euro 5+ duyurusu', 'https://press.piaggiogroup.com/en_EN/post/show/309127/new-aprilia-rs-125-and-tuono-1.html'],
    ]},
  {id:'aprilia-tuono660',art:2021,years:[2022,2023,2024],archivedYears:[],
    detail:'Standart 95 PS Tuono 660. 2021 çizimindeki kısa ön grenaj ve yolcu selesi kullanılıyor. 100 PS Factory, ayarlanabilir süspansiyon, hızlı vites değiştirici ve farklı kaplamalarla ayrı donanım.',
    sources:[
      ['Piaggio · 2022 Tuono 660 Factory duyurusu', 'https://wide.piaggiogroup.com/en/articles/products/new-2022-aprilia-products-finally-land-at-dealerships/index.html'],
      ['Aprilia · 2023 standart ve Factory teknik verileri', 'https://wlassets.aprilia.com/wlassets/aprilia/de/brochure/2022/DE-DIGITAL-Aprilia-Range_2023-11-2022/original/DE-DIGITAL-Aprilia-Range_2023-11-2022.pdf#page=20'],
      ['Aprilia · Ocak 2024 standart ve Factory', 'https://wlassets.aprilia.com/wlassets/aprilia/de/pricelist/Preisliste_Aprilia-Motorrad_01-2024_v1/original/Preisliste_Aprilia-Motorrad_01-2024_v1.pdf#page=5'],
    ]},
];

export function startGroup24Review() {
  startBodyReview(cases,{
    group:24,
    title:'Suzuki ve Aprilia kasa karşılaştırması',
    summary:'3 model · 10 model yılı · 640 × 480 px · 491/519 kapsam',
    afterLabel:'Eşleşen çizim',
  });
}
