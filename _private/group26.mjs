import {startBodyReview} from './group19.mjs?v=0.21.1-tr-25';

const cases = [
  {id:'rks-arome125',art:2021,years:[2022,2024,2025],archivedYears:[],
    unmappedYears:{
      2022:'2022 Arome 125 fabrika model yılı ve kasası birlikte doğrulanamadı.',
      2025:'2025 Arome 125 fabrika model yılı ve kasası birlikte doğrulanamadı.',
    },
    detail:'2024 model kaydındaki çift köşeli far ve ön grenaj, RKS görseliyle eşleşiyor. 2022 ve 2025 için aynı kasayı model yılıyla birlikte gösteren kanıt aranıyor.',
    sources:[
      ['RKS · Arome 125 fabrika far görseli','https://www.rksmotor.com.tr/upload/urunler/arome-125-20230403-113219-1.png'],
      ['RKS · Arome 125 fabrika gövde görseli','https://www.rksmotor.com.tr/upload/urunler/arome-125-20230703-084619-3.png'],
      ['Arome 125 · EİDS doğrulamalı 2024 kaydı','https://www.arabam.com/ilan/sahibinden-satilik-rks-arome-125/sahibinden-rks-arome-125/44003812'],
    ]},
  {id:'rks-freccia150',art:2022,years:[2023,2025],archivedYears:[],
    detail:'150 cc kasanın yüksek ön camı, katmanlı yan grenajı ve depolu çift arka amortisörleri mevcut çizimle uyumlu. 2023 dönem tanıtımı ve 2025 bayi fotoğrafları üretici kasasını destekliyor.',
    sources:[
      ['RKS · Freccia 150 üretici föyü','https://www.rksmotor.com.tr/pdf/freccia-150.pdf'],
      ['RKS · Freccia 150 kasa fotoğrafı','https://www.rksmotor.com.tr/upload/urunler/freccia-150-euro5--20241008-132000-1.png'],
      ['Uçar Motor · Ocak 2023 tanıtımı','https://www.youtube.com/watch?v=Nh-Y3ni5mBE'],
      ['Freccia 150 · 2023 model tanıtımı','https://www.youtube.com/watch?v=mVcqINTAoB0'],
      ['Freccia 150 · 2025 bayi fotoğrafları','https://www.arabam.com/ilan/galeriden-satilik-rks-freccia-150/rks-freccia-150-cc-maxi-scooter/37318372'],
    ]},
  {id:'mondial-uag125',years:[2016,2017,2018,2019,2020,2021,2022],archivedYears:[],
    open:true,
    detail:'Mondial parça şemaları 125 UAG gövdesini gösteriyor. 2016–2022 model yılları bu gövdeyle doğrulanamadı. Dönem kayıtlarında görülen 100 UAG ve 100 UAG i ayrı modeller.',
    sources:[
      ['Mondial · 125 UAG far şeması','https://portal.umaonline.com.tr/patlak-resim/M0062027.jpg'],
      ['Mondial · 125 UAG depo şeması','https://portal.umaonline.com.tr/patlak-resim/M0062021.jpg'],
      ['Mondial · 125 UAG ön teker şeması','https://portal.umaonline.com.tr/patlak-resim/M0062032.jpg'],
      ['Mondial · dönem fiyat listesi arşivi','https://motosikletsitesi.com/mondial-motosiklet-fiyatlari'],
    ]},
];

export function startGroup26Review() {
  startBodyReview(cases,{
    group:26,
    title:'Model yılı ve kasa karşılaştırması',
    summary:'12 model yılı · 3 eşleşme · 9 bekleyen · 502/519 kapsam',
    afterLabel:'Eşleşen çizim',
  });
}
