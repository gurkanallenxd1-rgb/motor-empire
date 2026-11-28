# v0.19 Personel ve Müşteri Sistemi

Karşılaştırma temeli `82c37ef`, v0.18.4 ve PR #39. v0.19, iki yönetim görünümünü mevcut oyun verilerinden oluşturur.

## Kullanım

- **İşletmeler → Personellerim** seçili şubedeki çalışanları görevde, eğitimde veya transferde olarak gösterir. Atölye tahmini, sıradaki işin kalan yükünü görevdeki ekibin hızına böler. Eksik roller, bekleyen işler ve etkin otomasyon adımlarına göre görünür. Transferdeki çalışan hedef şubede gösterilir.
- **Ana Sayfa → Galeri profili → Müşteriler** tüm kayıtlı müşterileri veya tekrar gelenleri listeler. Müşteri ayrıntısı, ziyaret ve alım sayaçlarını, son alımı, memnuniyeti ve satışa bağlı yorum ve şikâyetleri gösterir. Yeni kayıtlardaki satış kimliği ve eski kayıtlardaki yorum bağlantısı kullanılır. Kimliği bağlanamayan kayıtların kapsamı ekranda belirtilir.

## Koruma

`motor-empire.v9`, kayıt biçimi, oyun zamanı, kasa, stok, oyuncu ve rakip kuralları bu sürümde aynı kaldı. Görünümler oyun kaydına yazmaz. Varlık denetimi 98 orijinal katalog dosyasını SHA-256 ile doğruladı. Fiziksel iPhone testi yapılmadı. Fiziksel Safari depolama kotası ve v0.18.4 raporunda izlenen rakip kârlılık farkı açık.

## Mobil WebKit görüntüleri

390 × 844 CSS piksel, iPhone 13 emülasyonu ve örnek kayıt.

- [İstanbul personel durumu ve eğitim](v019-personel-istanbul.png)
- [Çanakkale ve şubeye transfer](v019-personel-canakkale.png)
- [Müşteri ayrıntısı, satış ve şikâyet](v019-musteri-ayrinti.png)

Görüntüleri yeniden almak için Playwright ortamında mevcut bir dizine `MOTOR_MANAGEMENT_SCREENSHOTS` ayarla ve `node --test --test-isolation=none --test-name-pattern='v0.19' tests/live-prices.browser.mjs` çalıştır.
