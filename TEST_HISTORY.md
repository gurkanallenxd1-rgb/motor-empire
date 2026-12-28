# Kanıtlı test geçmişi
Kaynaklar geçmiş GitHub Actions iş günlükleri ve sahibin cihaz beyanıdır. Yedekleme sırasında yeni simülasyon çalıştırılmadı. [Çalıştırma listesi](docs/backup/runs.tsv) önceki başarısız denemeleri de saklar.

## A4.6 · 3c394a5
[52367814103, endurance işi 161975918568](https://github.com/gurkanallenxd1-rgb/motor-empire/actions/runs/52367814103/job/161975918568) başarılı. Şehir 34, tohum 17. [Ham JSON ölçümleri](docs/backup/A46.json) iki koşunun 30, 90, 365, 1.000, 5.000 ve 10.000 günlerini ve iki geri yükleme sonucunu içerir.

|10.000. gün|multi|large|
|---|---:|---:|
|Başlangıç TL|5.000.000|40.000.000|
|Kasa TL|337.978.313|114.470.324|
|Net varlık TL|340.602.004|132.428.292|
|Defter satırı|155.533|79.799|
|Arşivlenen|153.893|79.013|
|Nakit farkı / mükerrer|0 / 0|0 / 0|
|MEC bayt|11.105.138|12.783.626|
|Kaydet / yükle ms|1546 / 1208|1772 / 1106|
|Tepe RSS MiB|1284|1417|
|Ayrı MEC kontrolü ms|2956|3277|

Her iki kontrol OK. _private/check46.mjs çıktısı 10.001. gün, sırasıyla iki ve bir şube, aynı kasa ve defter sayıları. Bu ölçüler CI makinesine ait. Tek şehir ve tohum tüm ekonomiyi veya iPhone bellek sınırını doğrulamaz.

## A4.7.1 · 8919ea1
[52396538956](https://github.com/gurkanallenxd1-rgb/motor-empire/actions/runs/52396538956) ve [marka tablosu](docs/backup/52396538956.txt). tests/production471.mjs 12 marka, 32 model, 30/90/365/730 gün için arzı kontrol etti. Yamaha başlangıç 57, kümülatif 69/93/213/369. Ürünlü markalarda 30 gün, birinci ve ikinci yıl hedeflerine yetecek arz denetlendi. Rezervasyon, iptal, şubeler arası limit, aşırı sipariş, yeniden yükleme, çevrimdışı ve 1/2/4× eşitliği geçti. Test kontrollü arz tüketiyor. Müşteri satışı ve kârlılık ölçmüyor.

## A4.7.1.1 · 1049b79 → e41bd8b
1049b79 tarayıcı çalıştırması 52399276583 başarısız. e41bd8b yeniden açılan sekmelerin test bağlamını paylaşmasını sağladı. [52399669760](https://github.com/gurkanallenxd1-rgb/motor-empire/actions/runs/52399669760) hedefli Node 42/42 ve grafik 11/11, Chromium ve WebKit hız seçimi, parametresiz açma ve yeni sekme geçti. Paket izolasyonu 52399669754 başarılı. Uzun koşu bu commit’te atlandı. [Günlük alıntıları](docs/backup/52399669760.txt).

|Senaryo|Otomatik|Fiziksel iPhone|
|---|---|---|
|Geliştirici modunun yenilemede kalması|İki motor geçti|Sahip doğruladı|
|Mevcut kariyer ve borçlar|Gerçek cihaz verisi CI’da yok|Sahip korunduğunu bildirdi|
|Yamaha MT-09 F1-0009:0 aktif, askı, yeniden aktivasyon, gecikme|Chromium ve WebKit geçti|Tekil cihaz sonucu bildirilmedi|
|Şube, model, gecikme ve fesih|factory-sales.test.mjs geçti|Tekil cihaz sonucu bildirilmedi|

Son cihaz turu toplam 6/6 başarılı. Altı maddenin tam dökümü yok. MT-09 için fiziksel olarak hangi yetki durumunun denendiği belirlenemiyor. Ayrı bir cihaz kanıtı olmadan bu satırları onaylama. Actions ZIP’lerine doğrudan indirme isteği reddedildi. Buradaki sonuçlar iş günlüklerinden alınmıştır. CI ekran görüntüleri veya test .mec dosyaları dahil değildir.
