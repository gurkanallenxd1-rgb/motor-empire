import {startBodyReview} from './group19.mjs?v=0.21.1-tr-19';

const cases = [
  {id:'cfmoto-250nk',art:2022,years:[2022,2023,2024,2025],
    detail:'Standart ABS dış kasası. Dar tek silindir, açık boru kafes, ters maşa, tek ön disk ve motor altı kısa susturucu.',
    sources:[
      ['CFMoto Türkiye · 250NK','https://www.cfmoto.com.tr/urunler/250-nk'],
      ['2022 yan panel şeması','https://cfmoto.tech/diagram/1948'],
      ['CFMoto 2023 teknik föyü','https://www.cfmoto.com.py/manuales/250NK%20FICHA%20TECNICA.pdf'],
      ['2024 standart kasa kataloğu','https://cfmoto.tech/model/37'],
      ['2025 yan panel şeması','https://cfmoto.tech/diagram/507'],
    ]},
  {id:'cfmoto-650nk',art:2021,years:[2021,2022,2023],archivedYears:[2021],
    detail:'2021 Euro 5 kasası. Geniş depo, konvansiyonel KYB maşa, çift ön disk ve alçak sağ susturucu. 2022 ve 2023 için eski atlas çizimi karşılaştırmada gösterilir.',
    sources:[
      ['CFMoto 2021 broşürü','https://www.cfmoto.com/content/dam/cfmoto/site/global/product/motorcycle/nk---naked/650nk-/documentation/2021_650NK%20brochure.pdf'],
      ['CFMoto 2022 model güncellemesi','https://www.cfmoto.com.au/news/2022-cfmoto-650nk-and-650mt'],
      ['CFMoto Kanada 2023 teknik föyü','https://cfmoto.ca/media/wysiwyg/new-specs-sheet/spec-sheet-moto/Moto_650_NK_ANG.pdf'],
      ['2023 KYB ön süspansiyon şeması','https://cfmoto.tech/diagram/1413'],
    ]},
  {id:'cfmoto-800nk',art:2023,years:[2023,2024,2025],
    detail:'2023’te çıkan Sport kasası. Ok biçimli LED imzası, yüksek sağ susturucu, ters maşa, çift ön disk ve 5 inç gösterge.',
    sources:[
      ['CFMoto 2023 Sport ve Advanced lansmanı','https://www.cfmoto.com.au/news/800nk-range-arriving-in-september'],
      ['CFMoto Kanada 2024','https://cfmoto.ca/en/800nk-2024'],
      ['CFMoto Kanada 2025','https://cfmoto.ca/en/motorcycles/800nk-2025'],
    ]},
];

export function startGroup20Review() {
  startBodyReview(cases,{
    group:20,
    title:'CFMoto kasa ve boya karşılaştırması',
    summary:'3 model · 10 model yılı · 640 × 480 px · 464/519 kapsam',
    research:'Araştırma listesi · Kuba Bluebird 125 için fabrika kasası ve model yılı kanıtı bekleniyor.',
  });
}
