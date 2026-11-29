# v0.21 · Üçüncü beş 2D görsel düzeltmesi

| Model yılı | Çizimde esas alınan özellikler | Kaynak |
| --- | --- | --- |
| Mondial Drift L 2016 | Dönem kasasının açılı farı, havayla soğutulan tek silindiri ve dar depo profili | [2016 Mondial 125 MH Drift tanıtımı](https://www.motorcular.com/tr/modelTanitim/mondial/125-mh-drift/1160) |
| Bajaj Dominar 400 2019 | UG kasanın LED farı, ters ön maşası ve çift çıkışlı susturucusu | [Bajaj yıllık raporu](https://www.bajajauto.com/-/media/images/bajajauto/media-kit/press-release/new-annual-reports/fy2018-19/bal-annual-report-fy2018-19.pdf) · [2019 sağ profil](https://www.autobics.com/2019/04/2019-bajaj-dominar-400-price-engine-features-colours/) |
| RKS Arome 125 2021 | Ön gövdeye yerleştirilmiş açılı far, basamaklı sele, alçak ayak alanı ve küçük jantlar | [RKS bayi model görseli](https://sbkmotor.com.tr/motosiklet-rks-arome-125-85) |
| BMW G310R 2021 | Yenilenen LED far, altın renkli ters maşa, açıkta kalan koyu şasi ve yukarı açılı egzoz | [BMW Motorrad basın kiti](https://www.press.bmwgroup.com/global/article/detail/T0320206EN/bmw-motorrad-presents-the-new-bmw-g-310-r-a-breath-of-fresh-air-for-the-dynamic-roadster) |
| CFMoto 250NK 2022 | Alçak far, mavi kafes şasi, açılı yan kapaklar ve arka tekerlek üzerindeki plakalık | [2022 model tanıtımı](https://arenamotosikal.com/2022/01/cfmoto-250nk-2022-versi-dipertingkatkan-kini-di-pasaran-china-harga-bermula-dari-rm-10469-92/) · [2022 şasi şeması](https://cfmoto.tech/diagram/1946) |

Oyun kataloğu Mondial’i Drift L olarak adlandırıyor. 2016 çiziminde dönem kaynağındaki 125 MH Drift kasası esas alındı. Arome için bayi fotoğrafı kasa referansı olarak kullanıldı. Fotoğrafın üretim yılı ayrıca doğrulanamadı. Görseller temsilî oyun çizimleridir. [Görsel lisansları](../ASSET_LICENSES.md)

[Özel 2D karşılaştırma sitesi](https://motor-empire-v021-2d-inceleme.affablerosemary16.chatgpt.site)

## Doğrulama

- Beş görsel ve renk maskeleri 640 × 480 WebP. Toplam aktarım boyutu 313.068 bayt.
- En büyük görsel ve maske çifti 67.790 bayt. Önceki 206 pilot dosyası ve KTM 1390’ın özgün görseli ile maskesi aynı.
- iPhone 13 WebKit emülasyonunda 320 × 568, 390 × 844 ve 844 × 390 boyutlarında 10 katalog rengi çizildi. Renk değişimi maske dışında RGB değerlerini ve tüm tuvalde alfayı korudu.
- Yerel rota üzerinden bir modelin iki renginin ardışık çizimi 18–101 ms sürdü. Ölçüm emülasyon ve yerel yükleme koşullarını kapsar. Fiziksel cihazda kare hızı ve ağ süresi ölçülmedi.
- Karşılaştırma sitesinin yerel sürümünde 108 seçeneğin her iki dosyası, yeni beş seçeneğin görüntülenmesi ve büyük görünüm düğmesi üç ekran boyutunda doğrulandı.
- 169 Node.js testi ve 2D pilota odaklanan dört WebKit testi geçti.
