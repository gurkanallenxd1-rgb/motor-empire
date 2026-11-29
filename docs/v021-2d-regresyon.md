# MOTOR EMPIRE v0.21 2D son oyun testi

Karşılaştırma v0.20 `6f4d189` ile v0.21 2D `274d085` arasında yapıldı. 2D görseller `5940bc4` revizyonundaki halleriyle kullanıldı. Son oyun değişikliği başlıktaki sürüm etiketini 0.21 olarak düzeltti. Ortak Node.js ve WebKit senaryolarında işlevsel gerileme görülmedi.

[Özel iPhone tam oyun sitesi](https://motor-empire-v021-2d-iphone.affablerosemary16.chatgpt.site) · [Taslak PR #43](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/43)

## Oyun akışları

| Alan | Doğrulama |
| --- | --- |
| Garaj ve galeri | 2, 5, 10, 20 ve 40 bölmeli garaj, dokunarak seçim, model detayı, Galeri Profili ve Müşteriler sekmesi iki sürümde çalıştı. |
| Alım ve satım | Teklif, pazarlık hakkı, otomatik alım, müşteri görüşmesi, manuel satış ve satış defteri denetlendi. |
| İlan görselleri | Pazar kartları ve ilan detayı çizildi. Yayımlanan statik pakette 114 yeni model/yıl çizimi oyun çizicisiyle açıldı, 228 WebP isteği doğrulandı. KTM 1390 özgün çizim ve maskesini kullanıyor. |
| Renkler | Katalog seçenekleri iki sürümde aynı. 115 kasa için 231 kasa/renk birleşimi çizildi ve her kasada alfa korundu. Boya maskesi ve iki tonlu KTM boyası ayrıca denetlendi. |
| Hasar ve tamir | Aynı hasarlı stokla mobilde aktif lastik sorununu ve tamir tahminini açtım. Özel servis, tamir durumu, satışa hazır durumu ve tamir sonucu iki sürümde doğrulandı. Kondisyon 47’den 53’e çıktı. Model detayındaki kasa görseli servis sonrasında aynı kaldı. Garajda mevcut turuncu tamir göstergesi kullanılıyor. |
| Eski kayıtlar | Mevcut v9 JSON ve gzip, eski sürüm taşıma yolları, stok ve finans geçmişi, kayıt kotası ve çevrimdışı işlemler kapsandı. Test sitesi ayrı bir tarayıcı kökeninde kendi yerel kaydını açar. |
| Ekonomi | Alım, ekspertiz, onarım, satış, otomasyon, rakipler ve pazarlama senaryoları kapsandı. |

## Ekonomi karşılaştırması

Her iki sürümün 30, 90 ve 365 günlük simülasyon JSON çıktıları bayt düzeyinde eşleşti. Fiyat, stok ve defter kalemlerini içeren çıktıda üç dönemin de kasa mutabakat farkı 0 TL. Ek olarak her iki Node.js serisinde 1.000 günlük rakip dengesi senaryosu geçti.

| Simülasyon günü | Kasa | Alım | Satış | Satış cirosu |
| --- | ---: | ---: | ---: | ---: |
| 30 | 834.978 TL | 11 | 9 | 1.054.358 TL |
| 90 | 1.276.010 TL | 32 | 30 | 3.835.431 TL |
| 365 | 2.939.637 TL | 124 | 122 | 14.258.517 TL |

## Mobil performans

Linux x86-64, AMD EPYC 9V74, Playwright WebKit 26.5, iPhone 13 profili ve 390 × 844 görünüm. Her sürüm için üç yeni tarayıcı bağlamında aynı iki stok motosikleti ve 20 ilanla çalıştım. Test, yerel dosyalara yönlendirilen isteklerle ve eşzamanlı test yükü altında yapıldı. Süre, Pazar sekmesi açıldığında ilk üç ilan tuvalinin çizimine kadar ölçüldü. Baytlar garaj, motosiklet detayı, pazar ve ilk ilan detayında istenen benzersiz WebP dosyalarının toplamı.

| Ölçüm | v0.20 | v0.21 2D |
| --- | ---: | ---: |
| İlk üç ilan tuvali, medyan | 1.155 ms | 983 ms |
| Ölçülen aralık | 1.126–1.404 ms | 895–1.286 ms |
| WebP dosyaları | 9 | 11 |
| WebP dosya baytları | 678.726 | 733.380 |

Bu akışta görsel yük 54.654 bayt (%8,1) arttı. Süre aralıkları kesişiyor. Fiziksel iPhone’da FPS, bellek, uzun oturum ve mobil ağ performansı ölçülmedi.

## Test komutları

- `node --test --test-isolation=none` · v0.20 165/165, v0.21 169/169.
- `node tests/economy-simulation.mjs` · İki sürümün çıktısı `cmp` ile eşleşti.
- `PLAYWRIGHT_MODULE=… node --test --test-isolation=none tests/live-prices.browser.mjs` · v0.20 51/51, v0.21 55/55. 51 ortak senaryo ve dört yeni 2D testi. 320 × 568, 390 × 844 ve 844 × 390 ekran boyutları.
- İki ayrı WebKit tamir/galeri koşusu ve üçer tekrar içeren yerel pazar ölçümü tamamlandı.

## Yayın

Sites özel yayını başarılı. Yayımlanan paket WebKit’te boş depolamayla açıldı. Ana Sayfa, Garaj, Pazar, İşletme ve Finans sekmeleri dolaşıldı. Test sitesi kendi kökenine kayıt yazar. Test edilen paket `274d085` revizyonuyla bayt düzeyinde eşleşen 390 çalışma zamanı dosyası içerir. Yayının erişimi site sahibiyle sınırlıdır.
