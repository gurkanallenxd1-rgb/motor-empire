# v0.21 · İlk beş 2D görsel düzeltmesi

Düzeltme sırası devralma envanterinden alındı. Bu grup beş model ve yılla sınırlı.

| Model yılı | Görsel denetim odağı | Kaynak |
| --- | --- | --- |
| KTM 1290 Super Duke R 2020 | Sağdaki yükselen susturucu, LC8 V motoru ve tek taraflı salıncak | [KTM parça kataloğu](https://sparepartsfinder.ktm.com/ComponentGroupTemplate/PrintComponentGroupTemplate/54091?culture=en&modelidentifier=1001667321&tenantId=1) |
| KTM RC 125 2017 | Aynı yataydaki iki projektör, ilk nesil grenaj | [KTM onarım kılavuzu](https://www.ktmshop.se/bike-manuals/16_3206262_en_RM.pdf) |
| Suzuki GSX-R600 2011 | Tek far gövdesi, 2011 grenajı ve alçak susturucu | [Suzuki arşivi](https://www.globalsuzuki.com/motorcycle/smgs/digital-archive/2_bike/sports_082.php) |
| Honda CB125R 2021 | Yuvarlak LED far, ters Showa maşa, tek silindirli motor | [Honda basın kiti](https://hondanews.eu/gb/en/motorcycles/media/pressreleases/316376/21ym-honda-cb125r) |
| Honda NC750X 2021 | Köşeli ön grenaj, depolama kapağı, alçak çift silindir | [Honda basın kiti](https://hondanews.eu/gb/en/motorcycles/media/pressreleases/316373/21ym-honda-nc750x) |

Çizimler temsilîdir. Üretici görselleri dağıtım dosyalarına eklenmedi. [Görsel lisansları](../ASSET_LICENSES.md)

[Özel iPhone karşılaştırma sitesi](https://motor-empire-v021-2d-inceleme.affablerosemary16.chatgpt.site)

## Doğrulama

- Beş adet 640 × 480 şeffaf WebP ve ilgili boya maskeleri eklendi. Mevcut 186 pilot dosyasında değişiklik yok.
- Beş mobil WebKit regresyonu geçti. Beş modelin toplam dokuz katalog boya seçeneği çizildi ve çok renkli modellerde boya değişimi alfa kanalını değiştirmedi.
- Özel sitedeki 98 önce/sonra seçeneğinin görsel dosyaları ve büyük görünüm düğmesi doğrulandı. Fiziksel iPhone testi yapılmadı.
- 169 Node.js testi geçti. Katalog, KTM 1390 dosyaları, oyun ekonomisi ve kayıt kodu önceki sürümle aynı.
