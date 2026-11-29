# v0.21 · 2D görsel sonuç raporu

`cab9fd3` üzerine altı 2D kasa çizimi ve boya maskesi eklendi. 115 model/yıl eşleştirmesi 114 pilot çizimi ve özgün KTM 1390 Super Duke R 2024 çiziminden oluşuyor. Önceki 108 görünümün 216 dosyası ile KTM’nin özgün çizimi ve maskesi SHA-256 karşılaştırmasında aynı çıktı. [115 kasa görünümü](v021-2d-devralma.md)

| Model yılı | Çizimde esas alınan dış gövde ve donanım | Kaynak |
| --- | --- | --- |
| CFMoto 650NK 2021 | Açılı far ve depo yanlıkları, geleneksel ön maşa, yuvarlak motor kapağı ve altta toplanan egzoz | [CFMoto 2021 broşürü](https://www.cfmoto.com/content/dam/cfmoto/site/global/product/motorcycle/nk---naked/650nk-/documentation/2021_650NK%20brochure.pdf) · [2021 sağ profil](https://imotor.md/ru-cfmoto-6650nk-abs) |
| CFMoto 800NK 2023 | Sivri far, belirgin yan gövde hattı, ters ön maşa ve yüksek egzoz | [CFMoto 2023 model sayfası](https://www.cfmoto.ro/motociclete/cfmoto-800nk-advanced-23) |
| RKS Freccia 150 2022 | Yüksek ön cam, açılı ön kaporta, yükseltilmiş orta tünel, basamaklı sele ve arka yay | [RKS model sayfası](https://www.rksmotor.com.tr/model/freccia-150.html) · [2022 model kaydı](https://sensat.com/ilan/rks-freccia-150-202607656589392) · [2022 dönem tanıtımı](https://www.youtube.com/watch?v=xwVvSOngdf0) |
| Mondial 125 UAG 2015 | Ayrı depo, uzun düz sele, telli jant, açıkta kalan tek silindir, çift arka amortisör ve uzun krom egzoz | [2015 model kaydı](https://www.arabam.com/ikinci-el/motosiklet/mondial-125-uag-duz) · [125 UAG kasa fotoğrafı](https://www.motosiklet.net/forum/konu/adanada-tek-mondial-125-uag-01-bj-763.164507/) |
| Kuba Bluebird 125 2022 | Kompakt scooter gövdesi, alçak düz ayak alanı, gidona yerleşik far ve küçük jantlar | [2022 Bluebird 50 cc kaydı](https://www.trendyol.com/kuba/bluebird-50-cc-scooter-p-353517703) · [Bluebird kasa fotoğrafı](https://www.motosikletalsat.com/kuba-bluebird-sifir-fiyat-2023-1740) |
| Benelli TNT 125 2018 | Kısa mini motosiklet oranları, 12 inç jant, kafes şasi ve üst üste iki susturucu | [2018 model fotoğrafı](https://www.motoren-toerisme.be/motoren/benelli-tnt-125-2018) · [2018 parça kataloğu](https://www.bike-parts-benelli.com/benelli-motorcycle/moto_125/2018) |

Çizimler model kaynaklarına dayanan temsilî oyun varlıklarıdır. Mondial için 2015 model kaydı ile aynı modelin daha eski kasa fotoğrafı, Freccia için 2022 model kaydı ile üreticinin daha yeni kasa fotoğrafı kullanıldı. Kuba’nın katalogdaki 125 cc kaydı korundu. Çizim, 2022’de 50 cc olarak belgelenen Bluebird dış gövdesini gösteriyor.

## Doğrulama

- 115 görünümün tamamı oyun çizicisiyle 390 × 844 WebKit emülasyonunda yüklendi. 114 pilot eşleştirmesinin görseli ve maskesi yerel dosyalardan geldi. KTM 1390 özgün çizim yolunu kullandı.
- Altı yeni modelin 12 katalog rengi, 320 × 568, 390 × 844 ve 844 × 390 WebKit emülasyonunda çizildi. Renk değişimi yalnızca boya maskesinin içindeki RGB değerlerini etkiledi. Tuval alfası aynı kaldı.
- 12 yeni dosya 640 × 480 WebP biçiminde ve toplam 420.156 bayt. Görsel ve maske çiftleri 46.058–93.832 bayt. Yerel HTTP üzerinden model başına iki ardışık renk çizimi, WebKit 26.0 iPhone 13 emülasyonunda ve eşzamanlı test yükü altında 49–401 ms sürdü. Fiziksel iPhone kare hızı ve ağ süresi ölçülmedi.

- 169 Node.js testi ve 55 WebKit regresyon testi geçti. WebKit serisi üç ekran boyutundaki renk testlerini ve oyun içi garaj akışını içeriyor.
- Karşılaştırma sitesindeki 115 seçeneğin model/yıl etiketleri oyun envanteriyle eşleşti. 229 WebP dosyası açıldı. Özel site yayını doğrulandı.

[2D karşılaştırma ve test sitesi](https://motor-empire-v021-2d-inceleme.affablerosemary16.chatgpt.site)
