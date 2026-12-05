import {startBodyReview} from './group19.mjs?v=0.21.1-tr-24';

const cases = [
  {id:'yamaha-mt10',art:2022,years:[2025],archivedYears:[],
    detail:'Standart MT-10. 2022 kasasının çift LED farı, üst konum ışıkları ve kısa ön maskesi 2025 modelinde korunuyor.',
    sources:[
      ['Yamaha 2022 MT-10 broşürü','https://www.yamaha.jo/sites/default/files/2022-05/2022_yamaha_MT-10.pdf'],
      ['Yamaha 2025 MT-10','https://www.yamahamotorsports.com/models/25-mt-10/features'],
    ]},
  {id:'yamaha-r125',art:2023,years:[2025],archivedYears:[],
    detail:'2023 kasasının M biçimli burnu, merkezi LED farı ve iki konum ışığı 2025 modelinde korunuyor. Renk ve grafikler güncellendi.',
    sources:[
      ['Yamaha 2023 R125 teknik föyü','https://cdn2.yamaha-motor.eu/prod/product-assets/2023/YZF-R125/Factsheets/2023-YZF-R125_en.pdf'],
      ['Yamaha 2025 R125 teknik föyü','https://cdn2.yamaha-motor.eu/prod/product-assets/2025/YZF-R125/Factsheets/2025-YZF-R125_en.pdf'],
    ]},
  {id:'honda-cbr600rr',art:2024,years:[2025],archivedYears:[],
    detail:'Avrupa PC69 kasası. 2025 ön grenajı ve sağ kanatçığı, 2024 ile ortak OEM parça numaralarını kullanıyor.',
    sources:[
      ['Honda 2024 CBR600RR basın dosyası','https://hondanews.eu/eu/et/motorcycles/media/pressreleases/452938/24ym-honda-cbr600rr'],
      ['PC69 ön grenaj parça kataloğu','https://motoparts-bochum.com/en/product/honda-cbr600rr-2024-2026-kanzelverkleidung-frontmaske/'],
      ['PC69 sağ kanatçık parça kataloğu','https://motoparts-bochum.com/en/product/honda-cbr600rr-2024-2026-winglet-verkleidung-rechts/'],
    ]},
  {id:'kawasaki-zx10r',art:2021,years:[2022],archivedYears:[],
    detail:'Standart Ninja ZX-10R. Kawasaki, 2022 modelinde 2021 kasasının grenaja entegre kanatçıklarını ve aerodinamik ön yüzünü doğruluyor.',
    sources:[
      ['Kawasaki 2022 ZX-10R basın dosyası','https://content2.kawasaki.com/ContentStorage/KMC/PressReleases/687/4476c510-ff48-4d65-b372-5efb3c9bd586.pdf'],
      ['Kawasaki 2022 ön grenaj şeması','https://www.kawasaki.com/en-us/ownercenter/downloaddiagrampdf/310479?modelcode=ZX1002MNFAL&modelyear=2022'],
    ]},
];

export function startGroup21Review() {
  startBodyReview(cases,{
    group:21,
    title:'Model yılı ve boya karşılaştırması',
    summary:'4 model · 4 model yılı · 640 × 480 px · 468/519 kapsam',
    afterLabel:'Eşleşen kasa çizimi',
    research:'Kuba Bluebird 125 araştırma listesinde. Ténéré 700 2024, TFT ve sinyal ayrıntılarıyla sonraki çizim grubunda.',
  });
}
