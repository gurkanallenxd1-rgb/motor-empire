import {startBodyReview} from './group19.mjs?v=0.21.1-tr-22';

const cases = [
  {id:'yamaha-tenere700',art:2024,years:[2024],archivedYears:[],
    detail:'Standart Ténéré 700. Dar ralli kasası ve dört LED far korunuyor. Beş inç dikey renkli TFT ve ince LED sinyaller 2024 çizimine işlendi.',
    sources:[
      ['Yamaha · 2024 Ténéré 700','https://yamahamotorsports.com/models/24-tenere-700/features'],
      ['Yamaha · 2024 model güncellemesi','https://www.yamaha-motor.com.tw/news/news_202401_Tenere700'],
    ]},
  {id:'bmw-s1000r',art:2021,years:[2022],archivedYears:[],
    detail:'Standart S 1000 R. 2021 neslinin tek LED farı, açık dört silindirli gövdesi, Flex Frame şasisi ve 6,5 inç TFT paketi.',
    sources:[
      ['BMW · S 1000 R K63 kılavuzu','https://www.bmw-motorrad.com.tr/tr/servisler/kullanim-kilavuzlari.html'],
      ['BMW · 2022 S 1000 R donanım kaydı','https://www.bmw-motorrad.de/content/dam/bmwmotorradnsc/marketDE_DEALER/www_bachfrieder-piding_bmw-motorrad_de/pdf/Vorfuehrmotorrad-Angebote.pdf'],
    ]},
  {id:'ducati-multistrada',art:2021,years:[2022,2023,2024],archivedYears:[],
    detail:'1.158 cc standart Multistrada V4. İlk neslin rüzgârlığı, LED ön yüzü, 19 inç ön jantı ve çift taraflı salıncağı korunuyor.',
    sources:[
      ['Ducati · 2022 V4 ailesi','https://www.ducati.com/gb/en/news/ducati-multistrada-v4-a-new-colour-electronic-updates-and-new-accessories-available-for-2022'],
      ['Ducati · 2023 V4 S donanım güncellemesi','https://www.ducati.com/au/en/news/the-easy-lift-function-now-available-also-on-the-ducati-multistrada-v4-s'],
      ['Ducati · 2024 standart V4','https://www.ducati.com/us/en/bikes/multistrada/multistrada-v4-my24/vehicle'],
    ]},
  {id:'suzuki-hayabusa',art:2024,years:[2021],archivedYears:[],
    detail:'Üçüncü nesil, 1.340 cc Hayabusa. 2021 küresel lansman modeli ABD’de 2022 model yılı adıyla satıldı. Aerodinamik grenaj ve entegre LED aydınlatma 2024 çizimiyle eşleşiyor.',
    sources:[
      ['Suzuki · 2021 küresel lansman','https://www.globalsuzuki.com/globalnews/2021/0205a.html'],
      ['Suzuki ABD · 2022 model yılı','https://suzukicycles.com/news/2020/11/introducing-the-all-new-2022-suzuki-hayabusa'],
      ['Suzuki ABD · 2024 Hayabusa','https://suzukicycles.com/news/2023/06/suzuki-unveils-next-wave-of-motorcycles-adding-to-a-strong-2024-lineup'],
    ]},
  {id:'royal-enfield-himalayan450',art:2024,years:[2025],archivedYears:[],
    detail:'Standart Himalayan 450. 452 cc Sherpa motor, yuvarlak LED far ve Tripper TFT, 21 inç telli ön jant ve dış depo koruma demirleri aynı nesilde.',
    sources:[
      ['Royal Enfield · 2025 ABD model seçimi','https://www.royalenfield.com/us/en/motorcycles/himalayan-450/'],
      ['Royal Enfield · teknik föy','https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/himalayan/royal-enfield-new-himalayan-450-technical-specifications.pdf'],
    ]},
];

export function startGroup22Review() {
  startBodyReview(cases,{
    group:22,
    title:'Model yılı ve boya karşılaştırması',
    summary:'5 model · 7 model yılı · 640 × 480 px · 475/519 kapsam',
    afterLabel:'Grup 22 çizimi',
    research:'Kuba Bluebird 125 araştırma listesinde.',
  });
}
