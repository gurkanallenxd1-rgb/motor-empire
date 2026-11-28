# v0.19 Personel ve Müşteri Sistemi

Karşılaştırma temeli `82c37ef`, v0.18.4 ve PR #39. v0.19, iki yönetim görünümünü mevcut oyun verilerinden oluşturur.

## Kullanım

- **İşletmeler → Personellerim** seçili şubedeki çalışanları görevde, eğitimde veya transferde olarak gösterir. Atölye tahmini, sıradaki işin kalan yükünü görevdeki ekibin hızına böler. Eksik roller, bekleyen işler ve etkin otomasyon adımlarına göre görünür. Transferdeki çalışan hedef şubede gösterilir.
- **Ana Sayfa → Galeri profili → Müşteriler** tüm kayıtlı müşterileri veya tekrar gelenleri listeler. Müşteri ayrıntısı, ziyaret ve alım sayaçlarını, son alımı, memnuniyeti ve satışa bağlı yorum ve şikâyetleri gösterir. Yeni kayıtlardaki satış kimliği ve eski kayıtlardaki yorum bağlantısı kullanılır. Kimliği bağlanamayan kayıtların kapsamı ekranda belirtilir.

## Koruma

`motor-empire.v9`, kayıt biçimi, oyun zamanı, kasa, stok, oyuncu ve rakip kuralları bu sürümde aynı kaldı. Görünümler oyun kaydına yazmaz. Varlık denetimi 98 orijinal katalog dosyasını SHA-256 ile doğruladı. Fiziksel iPhone testi yapılmadı. Fiziksel Safari depolama kotası ve v0.18.4 raporunda izlenen rakip kârlılık farkı açık.

## Otomatik doğrulama

| Paket | v0.18.4 temel | v0.19 |
| --- | ---: | ---: |
| Node.js 24, depo test paketi | 156 geçti | 159 geçti |
| Playwright WebKit, tam tarayıcı paketi | 43 geçti | 46 geçti |
| Chromium ve SwiftShader, grafik paketi | 7 geçti | 7 geçti |

Başlangıç kodu ayrı çalışma ağacında doğrulandı. Yeni Node.js senaryoları iki şubenin eğitimi, transferi ve otomatik alımı, eksik usta durumunu ve kimlik bazlı müşteri geçmişini kapsıyor. Mevcut paketlerde aynı gün kalan bütçeyle yeniden alım, 1.000 günlük rakip stres testi, çok sekmeli 60 günlük çevrimdışı sınır, eski kayıtlar ve gzip kayıtlar geçti. `node tests/economy-simulation.mjs` iki sürümde aynı çıktıyı verdi.

Yeni WebKit akışları 320 × 568, 390 × 844 ve 844 × 390 boyutlarında dokunmayı, yatay taşmayı, İstanbul ve Çanakkale arasında geçişi, eğitimi, transferi, müşteri filtresini ve ayrıntıyı doğruladı. Filtre ve sayfa geçişlerinden sonra kayıt içeriği aynı kaldı. İlk tarayıcı denemelerinde çalışma ortamında eksik WebKit kütüphaneleri vardı. Geçici kütüphanelerle iki sürümün paketleri yeniden çalıştırıldı ve geçti.

## İstanbul ve Çanakkale karşılaştırması

İki sürümde de aynı başlangıç, kadro, müdür ayarları ve oyun saati kullanıldı. İstanbul müdürü eğitime alındı, İstanbul ekspertiz uzmanı Çanakkale’ye gönderildi. 1, 7, 14, 30 ve 90 günlük ilerlemede tam oyun kayıtlarının SHA-256 karmaları eşleşti. Bu karşılaştırma kasa ve borçla birlikte stok kimliklerini, defteri, müşteri hafızasını ve rakip durumunu kapsar.

| Geçen gün | Kasa | Borç | Satış | İstanbul / Çanakkale stoku | Aktif rakip |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 7 | 3.744.726 TL | 0 TL | 2 | 2 / 5 | 49 |
| 30 | 3.517.291 TL | 0 TL | 18 | 2 / 5 | 50 |
| 90 | 5.124.532 TL | 0 TL | 69 | 2 / 5 | 52 |

`MOTOR_MATCH_ONLY_REAL=1 node tests/competition-v0184.mjs` ile iki sürümde 385–399. gün değerlerinden oluşturulan 14 günlük senaryonun çıktısı aynıydı. Son durumda oyuncunun kasası 60.848.329 TL, stok adedi 30, satış adedi 46, borcu 0 TL. İzlenen üç rakibin sonuçları da eşleşti. Senaryo özgün oyuncu kaydını kullanmaz.

## Mobil WebKit görüntüleri

390 × 844 CSS piksel, iPhone 13 emülasyonu ve örnek kayıt.

- [İstanbul personel durumu ve eğitim](v019-personel-istanbul.png)
- [Çanakkale ve şubeye transfer](v019-personel-canakkale.png)
- [Müşteri ayrıntısı, satış ve şikâyet](v019-musteri-ayrinti.png)

Görüntüleri yeniden almak için Playwright ortamında mevcut bir dizine `MOTOR_MANAGEMENT_SCREENSHOTS` ayarla ve `node --test --test-isolation=none --test-name-pattern='v0.19' tests/live-prices.browser.mjs` çalıştır.
