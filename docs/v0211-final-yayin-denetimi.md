# MOTOR EMPIRE v0.21.1 final yayın denetimi

Kullanıcı, Grup 27 dahil 27 grafik grubunu onayladı. Final dalı `feature/motor-empire-v0-21-1-final`, Grup 27 ucu `04fc996` üzerinden açıldı. Karşılaştırma tabanı `main` / `196908c`. Grup 27 tabanı main’in 87 commit ilerisinde ve main’e özgü ek commit yok. Grup 1–6’nın 2D çalışmaları main geçmişinde, Grup 7–27 entegrasyonları ve Grup 19–27 dal uçları final dalının geçmişinde. [Taslak PR #45](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/45)

## Grafikler

- 101 modelin 519 model yılı birincil 2D kaynağa bağlı. 518 pilot ve 1 özgün KTM kaynağı var. Bu yollardan 141 ayrı çizim ve maske çifti açıldı, ölçüleri ve çizim alfası kontrol edildi. 141 çizim perspektif ve kadraj açısından görsel olarak tarandı. Benelli TNT 125’in 2018–2024 çiziminde ve Mondial Drift L 2016 çiziminde ön teker solda. Bu onaylı bakış yönleri korundu.
- 18 temsili yıl [Grup 27 raporunda](v0211-2d-grup-27.md) ve [katalog envanterinde](v0211-grafik-envanteri-519.csv) aynı sınıfta. Genel karşılaştırmada **Temsili eşleşme** ile **Görsel onaylandı** ayrı gösterilir. 18 yılın fabrika kasa kanıtı durumu korunur.
- 99 maskenin renk kanallarında taban çizimin tam şeffaf bölgesine taşan ham değerler var. Uygulama bu pikselleri atlıyor ve taban alfa kanalını koruyor. Bluebird 125 maskesinde bu değerler sıfır. Bluebird 125’in maskesi geçici olarak yüklenemediğinde, aynı 125 cc çizim boyasız gösterilir ve maske yeniden istenir.
- İki tarayıcı da 519 yılın 1.068 renk seçeneğini birincil çizim ve maskeden yükledi. 519 yıl garaj ekspertiz kartı, motosiklet detayı, ilan kartı, ilan detayı, satıcı görüşmesi ve satış bildirimi detayı üzerinden tarandı. Piyasa analizi, etkinliğe özel KTM 1390 hariç 518 yılı gösterdi. Satış geçmişinin listelenmesi ve kalıcılığı ayrıca doğrulandı. Final değişiklikleri çizim, maske, katalog ve 3D varlıklarının dosya içeriğine dokunmadı.

## Kayıt güvenliği

`196908c` oyun koduyla iki şubeli ve personelli bir test kaydı oluşturuldu. v9 JSON ve gzip kayıtları final sürümde açıldı. Kasa, gün, borç, şubeler, personel, satış alanı ve defter karşılaştırıldı. Saat ayarı yazılıp yeniden yüklenebildi. v1–v8 sentetik eski anahtarları v9’a taşındı ve eski kayıt baytları korundu.

Bozuk v9 kaydı yazmayı durdurdu. Bozuk kayıt ve mevcut eski anahtar aynı kaldı. Özel pakette dosya doğrulama ve elle geri yükleme, canlı pakette otomatik kayıt ve IndexedDB taşma yolu denendi. Örnekler oyun koduyla üretilen ve sentetik test kayıtlarıdır. Oyuncu cihaz kayıtlarına erişilmedi.

## Yayın ayrımı

GitHub Pages ayarı API üzerinden doğrulandı. Canlı adres main dalının kökünü Jekyll ile yayımlıyor. Final denetimi sırasında main’de yayın işlemi yapılmadı. Yerel canlı paket `/motor-empire/` alt yoluyla açıldı. `dev`, `group` ve `debug` URL parametreleri özel ekranları açmadı. Yedi özel dosya adresi 404 döndürdü. Canlı pakette kota sonrası IndexedDB’den yeniden açılış çalıştı. Yeniden üretilen final canlı paketi, Grup 27 paketinin dosyalarıyla bayt düzeyinde eşleşti.

Özel site 33. sürüme güncellendi. Uygulama kaynağı `8b1cfa6`, Sites kaynağı `03e7598`. Site kökeni ve erişim politikası korundu. Anonim oyun, karşılaştırma ve manuel kayıt modülü istekleri 401 döndürdü. 2D ana grafik sistemi, 3D genişletmesi ertelenmiş durumda. [Tam oyun](https://motor-empire-v0211-iphone.affablerosemary16.chatgpt.site/) · [Genel grafik karşılaştırması](https://motor-empire-v0211-iphone.affablerosemary16.chatgpt.site/visual-audit.html?dev=1) · [Grup 27](https://motor-empire-v0211-iphone.affablerosemary16.chatgpt.site/visual-audit.html?dev=1&group=27)

## Oynanış ve ekonomi

Node regresyonu alım, satış, müşteri görüşmeleri, şube ve personel yönetimi, eğitim ve transfer, hasar, tamir ve ekspertiz, reklam ve pazarlama kurallarını kapsadı. Final dalında Grup 26’dan sonra ekonomi ve kayıt kuralları dosya düzeyinde aynı.

| Dönem | Senaryo | Sonuç |
| --- | --- | --- |
| 30 gün | Standart ticaret | Kasa 834.978 TL, mutabakat farkı 0 TL |
| 90 gün | Standart ticaret | Kasa 1.276.010 TL, mutabakat farkı 0 TL |
| 365 gün | Standart ticaret | Kasa 2.939.637 TL, mutabakat farkı 0 TL |
| 1.000 gün | Rakip ekonomi | 62 aktif şirket, 147.538 satış. Şirket kasası, stok kapasitesi ve pazar payı sınırları doğrulandı. |

Standart ticaretin üç JSON çıktısı, Grup 26 `fdc4ff3` çıktısıyla bayt düzeyinde aynı. Uzun senaryoda iki şube, sekiz personel ve otomasyon, ticaret ve kayıt yükünü birlikte ilerletti. Her kontrol noktasında sıkıştırılmış kayıt doğrulandı. Sentetik LocalStorage kota hatası sonrası IndexedDB yedeğinin açılışında kasa, şubeler, stok ve satışlar eşleşti.

| Uzun senaryo | Kasa | Satış adedi | Sıkıştırılmış kayıt |
| --- | ---: | ---: | ---: |
| 365 gün | 17.858.975 TL | 355 | 1.638.725 bayt |
| 1.000 gün | 43.656.014 TL | 1.000 | 2.090.121 bayt |
| 2.000 gün | 87.921.836 TL | 2.084 | 2.777.509 bayt |

Reklamlı ve reklamsız ek simülasyonlar 1.000 güne ulaştı. Reklamlı koşuda 600.000 TL harcama ve kampanyalara atfedilen 570 satış kaydedildi. Reklamsız kontrolde reklam harcaması ve kampanya atfı sıfırdı. İki koşuda da gider kaydı, satış atfı ve rakip kasa mutabakatı kontrolleri geçti. İlk parametresiz çalıştırma kullanım hatası verdi. Belgelenen `ads` ve `control` komutlarıyla tekrarlandı.

## Test sonuçları

| Koşu | Ortam | Sonuç |
| --- | --- | --- |
| Tam Node | Node.js 24.22.3 | 171/171 |
| Grafik ve yayın paketi | Node.js 24.22.3 | 22/22 |
| İlk tam Chromium | Chromium 156.0.8078.79 | 116 kayıt. 101 geçti, 13 başarısız, 2 iptal. |
| İlk tam WebKit | WebKit 27.2 | 116 kayıt. 108 geçti, 6 başarısız, 2 iptal. |
| 519 yıllık ekran taraması, düzeltilen koşular | Chromium 156 ve WebKit 27.2 | Her tarayıcıda 14/14. 13 katalog partisi ve üst test. |
| 3D stok ve otomatik satış, düzeltilen koşu | Chromium 156 ve WebKit 27.2 | Her iki tarayıcıda geçti. |
| Final özel etiketleri ve canlı paket | WebKit 27.2 | 4/4. Grup 17 geçmiş etiketi dahil. |
| 519 yıl ve 1.068 fabrika rengi | Chromium 156 ve WebKit 27.2 | İki tarayıcıda da geçti. |


İlk tam tarayıcı koşularında 519 yıllık ekran taraması 15 dakikalık üst sınıra ulaştı. İlk WebKit koşusundaki sekiz geçmeyen kayıt, bu taramanın süre aşımı ve başlayamayan alt testleriydi. İlk Chromium koşusunda 3D stok testini sabit alt menünün kapattığı dokunma hedefi durdurdu. Test menüyü klavyeyle açacak şekilde düzeltildi, Chromium ve WebKit tekrarları geçti.

Chromium, kaynak ve sunum tuvalini küçültürken farklı örnekleme kullandı. Örnek Honda CB 125F 2016 çiziminin doğal çözünürlükte alfası aynıydı ve üç renk kanalının toplam mutlak farkı 140’tı. Küçültülmüş ilk kontrolde fark 49.736 görünüyordu. Yeni test doğal çözünürlükten düzenli piksel örneği alıyor, doğrulamaları ekranlara göre sıralıyor ve katalog koşusuna daha uzun süre tanıyor. Oyun çizim yolu aynı. Her tarayıcının ilk tam koşusunda geçen testler ve düzeltilen tekrarlar, 116 testin kapsamını tamamladı.

WebKit ilk açılış denemelerinde eksik Linux kitaplıklarını bildirdi. Kitaplıklar geçici test dizininde tamamlandı ve WebKit 27.2 ile sayfa açılışı doğrulanarak koşu başlatıldı. Grup 17 etiket düzeltmesi tam WebKit koşusunda ve final özel paketinin odaklı tekrarında geçti.

## Mobil performans

Linux’ta Playwright 1.65.2 ve WebKit 27.2 ile iPhone 13 profili kullanıldı. Görünüm alanı 390 × 664, sunulan dosyalar canlı paketten ve sahne varsayılan 2D. İki şubeye beşer motosiklet kondu. 120 gezinme döngüsü 9 dakika 42 saniye sürdü. Ölçüm, eylemden sonraki ikinci animasyon karesine kadar geçen süreyi kapsıyor. Aynı çalışma alanında regresyon ve simülasyon süreçleri de çalışıyordu.

| Geçiş | İlk ölçüm | p50 | p95 |
| --- | ---: | ---: | ---: |
| Garaj | 15.208 ms | 570 ms | 1.009 ms |
| İlan pazarı | 2.503 ms | 1.304 ms | 2.300 ms |
| Müşteriler | 669 ms | 211 ms | 476 ms |
| Aktif şube değişimi | 1.031 ms | 849 ms | 1.420 ms |

MiniBrowser ve web içerik süreçlerinin toplam RSS’i ilk döngüde 616 MiB, 120. döngüde 797 MiB ve iki saniye bekledikten sonra 777 MiB idi. Artış bu koşuda sürdü. Yük altında ölçülen bu örnek, kalıcı bellek sızıntısını tek başına belirlemeye yetmez. 71 WebP kaynak zamanlamasının 41’inde ağ aktarımı kaydedildi. Uygulamada kaynak önbelleği 12, renklendirilmiş pilot önbelleği 6 ve özgün çizim önbelleği 18 girdilik sınırlara sahip. Oturum sonunda sayfa hatası veya başarısız varlık isteği görülmedi, iki şubeli kayıt yeniden açıldı.

**Fiziksel iPhone.** Kullanıcının 27 grup için görsel onayı ve Aşama 1’deki fiziksel kayıt doğrulaması kayıtlı. Final adayının gerçek iPhone Safari gecikmesi, bellek ve kota ölçümleri açık.
