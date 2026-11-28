# v0.19 Personel ve Müşteri Sistemi

Karşılaştırma temeli `82c37ef`, v0.18.4 ve PR #39. v0.19, iki yönetim görünümünü mevcut oyun verilerinden oluşturur.

## Kullanım

- **İşletmeler → Personellerim** seçili şubedeki çalışanları görevde, eğitimde veya transferde olarak gösterir. Atölye tahmini, sıradaki işin kalan yükünü görevdeki ekibin hızına böler. Eksik roller, bekleyen işler ve etkin otomasyon adımlarına göre görünür. Transferdeki çalışan hedef şubede gösterilir.
- **Ana Sayfa → Galeri profili → Müşteriler** tüm kayıtlı müşterileri veya tekrar gelenleri listeler. Müşteri ayrıntısı, ziyaret ve alım sayaçlarını, son alımı, memnuniyeti ve satışa bağlı yorum ve şikâyetleri gösterir. Yeni kayıtlardaki satış kimliği ve eski kayıtlardaki yorum bağlantısı kullanılır. Kimliği bağlanamayan işlemler **Eski satışlar** bölümünde görünür.

## Koruma

`motor-empire.v9`, kayıt biçimi, oyun zamanı, kasa, stok, oyuncu ve rakip kuralları bu sürümde aynı kaldı. Görünümler oyun kaydına yazmaz. Varlık denetimi 98 orijinal katalog dosyasını SHA-256 ile doğruladı. Fiziksel iPhone testi yapılmadı. Fiziksel Safari depolama kotası ve v0.18.4 raporunda izlenen rakip kârlılık farkı açık.

## Otomatik doğrulama

| Paket | v0.18.4 temel | v0.19 |
| --- | ---: | ---: |
| Node.js 24, depo test paketi | 156 geçti | 160 geçti |
| Playwright WebKit, tam tarayıcı paketi | 43 geçti | 48 geçti |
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


## PR #40 inceleme doğrulamaları

### Eski satışlar

İtibar Merkezi → Müşteriler → Eski satışlar, mevcut satışlardan kimliği güvenle bağlanamayanları okur. Gün, motosiklet, tutar, kayıtlı şube, yorum ve şikâyet bilgisi varsa gösterilir. Satışında bulunan kimlik önceliklidir. Satışta kimlik yoksa işlemin kendi yorumundaki kimlik kullanılabilir. Müşteri hafızası eksikse satış arşiv görünümünde kalır. İsimden veya modelden müşteri üretilmez. Bölüm 20 kayıtla açılır ve ek kayıtlar düğmeyle yüklenir.

Node.js testi doğrudan ve yorumdan bağlanan satışları, çakışan ad ve kimlikleri, eksik müşteri hafızasını ve satış kimliği olmayan eski kayıtları kapsıyor. WebKit testi, boş müşteri dizininde 21 satışın tamamına erişilebildiğini, yorum ve şikâyetin göründüğünü ve ekran geçişlerinin kayda yazmadığını doğruladı.

### Uzun kayıt ve kota

WebKit testi canlı oyun alanından ayrı `https://motor.test/` kökeni, yeni tarayıcı bağlamı ve 60.000 satırlık yapay geçmiş kullanır. Gzip ve Base64 kayıt 223.873 ASCII karakterdi. Tarayıcının kendi `QuotaExceededError` yanıtına ulaşmak için ikinci anahtara 5.018.974 ASCII karakter dolgu yazıldı. Anahtar adları hariç toplam 5.242.847 karakter, bu Linux WebKit bağlamında yaklaşık 5 MiB. Ölçüm sentetik kayıt ve bu tarayıcı ortamı içindir. v0.18.3’ün 6,55–6,71 MB sıkıştırılmış stres örnekleri bu test ortamında gözlenen sınırı aşar. [Önceki stres ölçümleri](v0183-report.md)

İlerleme yazımı kota nedeniyle başarısız olduğunda oyun otomatik kaydı durdurdu, kota ve son sağlam kayıt uyarısını gösterdi. Önceki değer aynı kaldı ve indirilen dosya onunla byte düzeyinde eşleşti. Dolgu kaldırıldıktan sonra yeniden yükleme sekiz park edilmiş motosikleti geri getirdi. Kesik gzip okunurken hata gösterildi ve veri korunarak bırakıldı. v9 oluşturulamadan kota dolarsa dışa aktarma, yükleyicinin bulduğu eski anahtardaki ham kaydı indirir. Node.js testi başarısız v8 taşımasında bu kaydın hâlâ okunabildiğini doğruluyor.

Fiziksel iPhone Safari testi yapılmadı. Cihaz kotası, boş disk etkisi, Safari sürümleri ve gerçek uzun oturum gecikmesi açık. Fiziksel test için canlı oyun kaynağını açmadan önce ayrı bir HTTPS test kökeni ve yalnızca yapay kayıt kullan. Kota hatası, dışa aktarma ve yeniden açmayı bu kökende doğrula.

### Rakip şirket davranışı

`MOTOR_BASE_ROOT=/yol/v0184 node tests/competition-v019.mjs` aynı İstanbul ve Çanakkale senaryosunu v0.18.4 ile bu dalda çalıştırır. 0, 7, 30, 90 ve 365 günlük kontrol noktalarında şirketlerin açılış kasası, nakit akışı, borç, alım, satış, kâr, net varlık, şubeleri ve devralmaları eşleşti. Her şirkette kasa ve bilanço mutabakatı denetlendi. Tam oyun kaydı ve rekabet durumunun SHA-256 değerleri her noktada aynıydı.

| Geçen gün | Aktif şirketlerin alımı | Satışı | Birikimli kâr | Net varlık | Şube |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 30 | 795 | 571 | 18.643.209 TL | 125.287.005 TL | 73 |
| 90 | 4.114 | 3.602 | 151.967.052 TL | 275.210.990 TL | 133 |
| 365 | 35.843 | 34.093 | 1.766.482.143 TL | 1.963.008.131 TL | 339 |

365. gün iki sürümde de 55 aktif şirket, 706.181.634 TL rakip kasası, 0 TL rakip borcu ve beş rakip devralması ölçüldü. Tablodaki toplamlar o gün aktif olan şirketlerden gelir. Senaryonun başında oyuncu kasasını 5 milyon TL’ye çekmek açılış rekabet durumunu değiştirmedi. Rekabet motoru veya finansman kuralları değiştirilmedi.

`node tests/competition-v0184.mjs` iki dalda yeniden çalıştırıldı. 1 ve 193 tohumlarının 7, 14, 30, 90, 365 ve 1.000 günlük eşit ilan sonuçları ile 385–399. gün değerlerinden kurulan 14 günlük senaryo byte düzeyinde aynı çıktı verdi.

| Eşit ilan tohumu, 1.000 gün | Oyuncu net kârı | Rakip net kârı | Fark |
| ---: | ---: | ---: | ---: |
| 1 | 23.922.573 TL | 20.659.536 TL | 3.263.037 TL |
| 193 | 23.187.614 TL | 20.170.326 TL | 3.017.288 TL |

Bu eşit ilan deneyinde rakip, oyuncunun net kârının %86,4–87,0’ına ulaştı. Ortalama satış bedeli daha düşüktü. Çalışma ve görüşme takvimi, teklif ve müşteri hafızası ile alıcı kimlikleri iki tarafta farklı sonuç üretebilir. Bunların kâr farkına tek tek katkısı ölçülmedi. v0.19 testlerinde sürümler arasında regresyon görülmedi. Önceki kâr farkı ve farklı oyuncu profillerindeki etkisi izlenmeye devam ediyor. [Önceki eşit ilan raporu](v0184-report.md)
