# MOTOR EMPIRE · v0.27 A4.7.1.1 · PROJECT_STATE

**Tamamlanan** — Canlı showroom, fabrika siparişi, PDI, satış, demo, garanti, dönem primleri ve geliştirici modu uygulandı. Sahip Safari 6/6, kalıcılık ve borçların korunmasını doğruladı.

**Kısmi** — 19 markadan 12’sinde 32 fabrika modeli mevcut. Ekonomi kabulü ve uzun kariyer mobil performansı açık.

**Teyitsiz** — MT-09 fiziksel alt senaryoları ve finans ekranındaki açık bildirimlerin adımları. [Kanıtlar](TEST_HISTORY.md) ve [açık işler](KNOWN_ISSUES.md).

**Planlanan** — A4.7.2 ve sonraki aşamalar için yeni onay bekleniyor.

Uygulama `e41bd8b` · `feature/v0.27-a41-integration` · [Proje hafızası](MASTER_PROJECT_MEMORY.md). Main v0.26 olarak korunuyor.

---

## Tarihsel kayıtlar

Aşağıdaki eski sürüm bilgilerini kendi dönemleri için kullan. Güncel durum yukarıdadır.

### MOTOR EMPIRE proje durumu

## v0.27 · A3.4 bayilik altyapısı — test dalı

Taban `b1bb4704bc880edec60c65bfbed4e24deef023bf`. A3.4 test dalında 104 hedefli Node testi geçti. Chromium ve WebKit üzerinde normal ve yalnız IndexedDB kilidiyle çift sekme, v0.26’dan sekiz aktarım ve sağlam/bozuk finans arşivi denetlendi. 120 şirket motosikleti seri kayıt ve yeniden yükleme testinden geçti. Fiziksel iPhone ve Gemini sahnesi kabulü yapılmadı. A1.3 ve A2.5 özgün API listeleri bekleniyor.

[Gemini entegrasyon sözleşmesi](docs/a34-dealer-contract.md)

---

Aşağıdaki kayıtlar önceki sürümlere aittir.

## v0.26 · A5.6.2 final

Gemini teknik kabulü ve kullanıcı tarafından yapılan fiziksel iPhone testi tamamlandı. Onaylanan kaynak `146a7e5858c521ae6c138d330206127c41e46870`, önceki main `e8276e18377ac968a0da05d6a693d1447b540ed4`. Katalogda 102 model ve 520 model-yılı, atölyede 37 görsel korunuyor.

A561-F05 için günlük arşiv özeti ve toplamlar, soğuk açılışta ve manuel aktarımda aynı sıralı okuma boyunca doğrulanıyor. Oyun ve manuel .mec aktarımı aynı A5.6.2 adresinde çalışır. Kayıt anahtarı ve IndexedDB adı korunur. Tüm modüller 0.26-562 önbellek anahtarını kullanıyor.

Chromium ve WebKit aktarımında 5.008.400 TL kasa, 8.400 TL gerçekleşen kâr ve tek CRM ziyareti doğrulandı. Geliri 23.800 TL artırılan dosya reddedildi ve sağlam kayıt değişmedi. A5.5, A5.6 ve A5.6.1 için satış, bekleyen garanti, devam eden onarım ve iade dosyaları iki tarayıcıda geçti.

2.000 günlük hızlandırılmış servis testinde her iki sürümde 6.058 hareket, 10.860.461,95 TL kasa, 101.425 bayt aktif kayıt ve 823.588 bayt arşiv ölçüldü. Beş okumanın medyanında A5.6.1 → A5.6.2 mutabakat süresi 75,11 → 78,43 ms, çözümleme dahil açılış 169,66 → 155,21 ms oldu. Süreler ortama bağlıdır.

---

**Geçmiş sürümler** — Aşağıdaki sürüm, test ve kabul bilgileri ilgili döneme aittir.

## v0.26 · 5.6.1 finans güvenliği ve kabul

A5.6 tabanında servis kapanışı, tarihsel tarife, maaş payı ve olay günleri aktif defter ve arşivle mutabık tutuluyor. Bağımsız Business ve Gemini denetimi ile fiziksel iPhone kabulü bekleniyor. Main için onay verilmedi. [Bulgular ve iPhone listesi](docs/a561-audit.md) · [Test ve performans](docs/a561-tests.md)

## v0.26 · 5.6 kabul adayı

Kaynak 435b03c, dal feature/v0.26-stage5.6. Ayrı test paketi manuel kariyer aktarımını içerir. Önceki test sitelerinin depolama alanını paylaşmaz. 322 Node testi, 2 paketleme testi, iki kilit yolu, 8 gerçek aktarım ve iki mobil tarayıcıda hedefli garanti kontrolleri geçti. Yeni 1.000 veya 10.000 günlük tam kariyer koşusu yapılmadı.

[Bulgu eşlemesi ve iPhone listesi](docs/a56-acceptance.md) · [Ekonomi](docs/a56-economy.md) · [Testler ve performans](docs/a56-tests.md)

Business ve Gemini bağımsız denetimleriyle fiziksel iPhone onayı bekleniyor. Ana dal ve v0.27 beklemede.

## v0.26 · A5.5 entegrasyon adayı

A5.2.2 kamera ve servis masası, A5.3 ekspertiz paketleri ve A5.4 müşteri servisi `feature/v0.26-stage5.5` dalında birleşti. Şubeler kendi servis kaydını, şirket tek TL kasasını kullanır. Galeri, müşteri ve garanti onarımları ortak lift ve çalışan planında yürür. İç ekspertiz ayrı uzman kapasitesini kullanır. Teslimat ve teklif oyuncu işlemidir. Yeni bir ek iş fiyatlandırması veya otomatik teslimat yoktur.

Test paketi manuel .mec aktarımını içerir. Gerçek dışa ve içe aktarımda eski v0.25 ve v0.26 kayıtları, aktif ve bekleyen müşteri/garanti işleri, galeri tamiri, uzman sırası, rezervasyon ve banka geçmişi iki tarayıcı motorunda kontrol edildi. Kayıt kilidi, ayrı arşiv ve mevcut yedekleme politikası korunur.

[A5.5 teknik not ve fiziksel kabul listesi](docs/a55-acceptance.md) · [Ekonomi ve performans](docs/a55-metrics.md). 1.000. gün çok şubeli koşuda 8.096 satış, 363.415.591 TL kasa, sıfır borç. 2.000 günlük hızlandırılmış servis testinde 6.058 benzersiz ödeme ve gider. Fiziksel iPhone ve bağımsız denetim bekleniyor. Eski bölüm başlıkları kendi sürümlerinin durumunu kaydeder.

## v0.26 · Aşama 5.2.2 mobil servis

**13 Aralık 2026 · Fiziksel iPhone Safari onayı — 15/15**

Kullanıcı, `7719aa0f03921bf7df171e48d6b77b04f3093391` commit’inden yayımlanan [A5.2.2 test sitesini](https://motor-empire-026-522-gka.affablerosemary16.chatgpt.site) fiziksel cihazda doğruladı ve aşamayı onayladı.

- Kariyer aktarımı ve Safari yeniden açıldığında kariyerin korunması doğrulandı.
- Kamera sürükleme ve yakınlaştırma, siyah boşlukların giderilmesi, Genel düğmesiyle ortalama, yatay görünüm ve görsel ölçekler doğrulandı.
- Doğrudan tamir ve ekspertiz, parça seçimi, lift detayları, ilerleme yüzdesi, kalan süre, personel durumları ve tamamlanma bildirimi doğrulandı.

Taban ce0ec57. Değişiklikler arayüzle sınırlı. Yerel koşularda 288 motor ve regresyon, 2 paketleme, tarayıcı başına 128 genel kontrol ve 13 ticaret testi geçti. WebKit ve Chromium 320×568, 390×844, 844×390 ekranlarında servis akışını ve kamera sınırlarını geçti. İki ek personelsiz şube kontrolü, 6 atölye matrisi, 10 kaynak ömrü testi ve aktif işlerle iki .mec aktarımı başarılı. Genel paketler geliştirme sırasında, hedefli servis matrisi son arayüz üzerinden çalıştı. 10.000 günlük tam simülasyon tekrarlanmadı.

### A5.3 ve A5.4 entegrasyonu

- app.mjs içindeki repairControls hem garaj hem servis için ortak. internal-inspect ve internal-repair komutları document tıklama işleyicisi üzerinden mevcut runAction yolunu kullanıyor. Tamamlama için mevcut inspection ve repair bildirimleri yeterli.
- service-desk.mjs seçimi geçici tutar. A5.3 farklı süreler getirirse mevcut dört saatlik ekspertiz iş miktarı ve önizlemesi yeni paket verisine bağlanmalı. Tamir yüzdesi mevcut repairQuote süresi, internalJob.remaining ve ekip hızından çıkarılır. Eski işlerin ilk süresi farklıysa yüzde yaklaşık olabilir. İş bittiğinde kararı motor verir.
- A5.4 entegrasyonunda şube garajına dayalı iş listesi ve service-workshop-stage.mjs içindeki viewModel.lifts[].bikeId eşlemesi gözden geçirilmeli. Dış siparişleri garaj stoku olarak saymayın. Kamera ve dokunma dönüşümünü koruyun.
- index.html, app.mjs, style.css, service-workshop-stage.mjs ve belgeler ortak değişiklik noktalarıdır. Değişen giriş ve servis dosyaları 0.26-522 anahtarı kullanır. Değişmeyen motor modülleri 0.26-521 anahtarında kaldı. Birleşimde aynı modül için farklı URL oluşturmadan sürümleri eşitleyin.

## v0.26 · Aşama 5.4 bağımsız servis çekirdeği

Servis talepleri, teklif kararları, müşteri ve garanti kayıtları ile karma atölye planı `customer-service.mjs` içinde. Plan, mevcut lift ve personel kurallarını geçici iş kayıtlarında çalıştırıyor. Müşteri motosikletleri stok dizisine eklenmiyor. 520 model-yılı grafiği ile 37 atölye görseline dokunulmadı.

Taban commit’te 288 Node regresyonu geçti. Beş yeni çekirdek testi ve üç Chromium mobil görünüm kontrolü geçti. WebKit ortamında sistem kütüphaneleri eksik. Mobil test, servis çekirdeği ile katalog görselini yerel test sayfasında doğruladı. Gerçek atölye ekranı entegrasyon aşamasında test edilecek.

Üç tohumun 365 günlük ortalamasıyla 1–5. seviyelerin yıllık net servisi sırasıyla ₺144.611, ₺175.287, ₺394.465, ₺551.275 ve ₺765.495. İşçilik mevcut maaş üzerinden çalışma payı olarak dağıtıldı. Simülasyon sekiz saatlik mesai ve seviyeye göre asgari kadroyu kullandı. Stok hazırlığı farkı sırasıyla −2,3, −7,0, −0,3, −0,3 ve −0,3 araç. Gerçek satış etkisi ve ek şube yatırımı bu ölçüme dahil değildir. A5.2.1 karşılaştırmasındaki satış −%9,55 ve kasa −%11,10 değerleri korunuyor.

Entegrasyonda atölye planı mevcut işlem kilidi içinde her iki iş türünü aynı zaman diliminde ilerletmeli. Olay zamanı, iç işlerin kuyruğa giriş günü ve çalışan değişiklikleri mevcut oyun saatinden alınmalı. Çekirdek defter hareketleri mevcut defter kategorilerine bağlanmalı, arşive uygun servis işleri mevcut kariyer arşivi içinde atomik olarak taşınmalı ve CRM kimlikleri eşleştirilmeli. Bağımsız modül arşive uygun kayıtları seçiyor ve arşiv kodlayıcısı ile gidiş dönüş testi var. Oyunun gerçek kariyer aktarımı henüz bu kayıtları kapsamıyor.

## v0.26 · Aşama 5.2.1 güvenlik ve entegrasyon

053ba4e tabanındaki geliştirme dalında 288 motor ve regresyon, 2 paketleme ve her tarayıcıda 128 arayüz testi geçti. Üç şubenin 1/3/5 atölye seviyeleri doğrulanarak tam motorda 10.000 gün ve 36.931 satış işlendi. WebKit ve Chromium boş profillerine 338 arşiv parçalı .mec aktarıldı. Önceki denetimde 1/3/5 olarak bildirilen 5.1 koşusunun kayıtları 1/1/1 çıktı. Kontrol bu dağılımla tekrarlandı.

## v0.25 · Aşama 1.8 final testi

df244a8 tabanında 71b7c71 mobil arayüzüne, bildirilen 9c98486 revizyonunun birleşik yaması uygulandı. SHA-256 `6763cc18b831dead1350010db2cd7ef94a05b1399181c53161bcac3c01ca7222`. Finans ekranında arşiv okuma ve panel açılışında çizim birlikte korundu.

İlk 255 Node testi ve ek mükerrer ödeme testi geçti. Son turda dört uzun kapsamı tekrar etmeden 252 test, ayrıca iki paket kontrolü geçti. WebKit ve Chromium’da 128’er regresyon, toplam 13 mobil entegrasyon senaryosu geçti. tests/final-career.browser.mjs ile 400 günlük iki parçalı eski ve yeni .mec dosyaları temiz profillere aktarıldı. 399 geçmiş gün, dönem toplamları, banka geçmişi ve rezervasyon doğrulandı.

Tek üç şubeli nakit simülasyonunda 100, 1.000 ve 10.000 gün sonunda 559, 7.776 ve 38.635 satış gerçekleşti. Son kayıtta 333 parça ve 9.999 geçmiş gün yeniden okundu. Aktif kayıt 5.910.973 bayt, arşiv 9.615.337 bayt. Uzun kariyerde IndexedDB kotası ve eski arşivin ilk açılış maliyeti cihazda kontrol edilmeli. Chromium emülasyonunda açılış ve JS bellek ölçümleri yükseldi. Fiziksel iPhone testi ve son birleştirme onayı bekleniyor.

## v0.25 · Aşama 1.7.4 mobil UX

Taban df244a8. Hedefli 51 Node ve 27 tarayıcı testi geçti. WebKit ve Chromium mobil emülasyonunda 320×568, 390×844, 844×390 kontrol edildi. Ek WebKit .mec arşiv ve geri yükleme senaryosu geçti. Fiziksel iPhone doğrulaması yapılmadı. Kayıt, oyun kuralları ve yayın değişmedi.

## v0.25 · Aşama 1.7.1

Taban 17d23dd. Kayıt ve mobil regresyonlar geçti. Mevcut final adresinde fiziksel iPhone tekrar testi bekleniyor. [Kontrol listesi ve sonuçlar](docs/v025-stage171-iphone.md)

## v0.25 · Aşama 1.7

Ayrı final dalı `feature/v0.25-stage1.7-final-test`. 224 Node testi, satış entegrasyonu ve manuel .mec kontrolleri geçti. Mevcut siteler korunuyor. Fiziksel iPhone onayı bekleniyor. [Denetim ve testler](docs/v025-stage17-audit.md)

## v0.25 · Aşama 1.5-B

Taban `d937561`, dal `feature/v0.25-stage1.5-ui`. [Ayrı test sitesi](https://motor-empire-025-ui15b-gka.affablerosemary16.chatgpt.site) manuel kariyer aktarımını içerir. Önceki site kendi kaydını korur. 73 odaklı Node testi, WebKit ve Chromium üzerinde 10’ar tarayıcı senaryosu ve WebKit aktarım kontrolü geçti. Satış paneli 320×568, 390×844 ve 844×390 boyutlarında sınandı. Fiziksel cihaz testi bekleniyor. Uzun simülasyonlar tekrarlanmadı.

## v0.25 · Test sitesinde manuel kariyer aktarımı

Ana sayfadaki Kariyer aktarımı bağlantısı ayrı bir sayfa açar. `.mec` dosyası etkin kaydı ve bağlı arşivleri içerir. Yükleme onaylandığında önceki kariyer için bir yedek saklanır. Yedeği aynı sayfadan indirip yeniden seçmek mümkündür. Yeni içe aktarma önceki güvenlik yedeğinin yerini alır. Eski tek dosyalı kayıtta arşiv eksikse aktarım reddedilir.

Yalnızca test sitesini hazırlamak için `node tools/build-transfer-test.mjs /tmp/motor-test` ve ardından `node tests/transfer.browser.mjs /tmp/motor-test` kullanılır. Çıktı klasörü başlangıçta boş olmalıdır. Standart yayın paketi değişmedi. Mobil WebKit üzerinde dışa aktarma, eksik dosyayı reddetme, iptal, arşiv yükleme ve geri dönüş doğrulandı.

## v0.24 · Fiziksel iPhone Safari ön testi onaylandı

12 Aralık 2026’da proje sahibi, `814b66e` sürümünü fiziksel iPhone’da Safari ile ön testten geçirdi ve kontrol ettiği tüm özelliklerin sorunsuz çalıştığını bildirdi. Gemini’nin v0.25 Aşama 1.4 entegrasyon sonucu bekleniyor.

`feature/v0.24-clean` üzerinde 102 model, 520 model yılı ve 142 hasar düzeni var. RKS RZ 125 2024, orijinal sarı WebP ve boya maskesiyle aktarıldı. Önceki grafiklerin dosya içerikleri değişmedi. Aktif oyunda egzoz mağazası, modifiye ve motor sesi bulunmuyor.

- `archive/v0.24-stage4.5-exhaust` → `3cd586fe`
- `archive/v0.24-stage5.7-audio` → `c0e31741`
- 5.8 kaynak commit’i kullanıcı beyanına göre `e3c5a47`. Patch mevcut olmadığı için arşivleme ertelendi ve tamamlanmadı.

[Özel cihaz testi](https://motor-empire-024-test-gka.affablerosemary16.chatgpt.site) kendi tarayıcı depolama alanını kullanır. [Geçiş, testler ve Gemini ile ortak dosyalar](docs/v024-clean.md). Ana dala birleştirme için ayrıca nihai onay gerekiyor.

## v0.22 · Aşama 3 Grup 7 (Final Hasar Kapsamı)

Grup 6 fiziksel iPhone’da görsel olarak onaylandı. Grup 7 ile kalan **21 motosiklet** ve önceki 80 motosikletteki **224 eksik model yılı** (61 yeni kasa düzeni + 2 SHA-256 doğrulamalı birebir kasa) kapsama alındı. Görsel hasar desteği **101/101 motosiklet ve 519/519 model yılına (%100)** ulaştı. 141 kasa düzeni, 1.186 parça bölgesi, 1.068 fabrika rengi ve `_private/damage-preview.html` Grup 7 güncellemesi doğrulandı. Grup 7 fiziksel iPhone görsel onayı bekleniyor. [Pilotlar ve doğrulama](docs/v022-hasar-grup-7.md)

## v0.22 · Aşama 3 Grup 6

Grup 5 fiziksel iPhone’da görsel olarak onaylandı. Grup 6 ile üç 10’arlı bölümde 30 yeni motosiklet eklendi ve görsel hasar desteği **80 motosiklet ve 295 model yılına** çıktı. 224 model yılı açık, kapsam **%56,84**. 679 parça bölgesi, 1.068 fabrika rengi ve `_private/damage-preview.html` Grup 6 güncellemesi doğrulandı. Grup 6 fiziksel iPhone görsel onayı bekleniyor. [Pilotlar ve doğrulama](docs/v022-hasar-grup-6.md)

## v0.22 · Aşama 3 Grup 5

Grup 4 fiziksel iPhone’da görsel olarak onaylandı. Grup 5 ile 50 motosiklet ve 164 model yılı desteklenir. 355 model yılı açık, kapsam %31,60. Grup 5 fiziksel iPhone’da görsel olarak onaylandı. [Pilotlar ve doğrulama](docs/v022-hasar-grup-5.md)

## v0.22 · Aşama 3 Grup 4

Grup 3 fiziksel iPhone’da görsel olarak onaylandı. Grup 4 ile 40 motosiklet ve 127 model yılı desteklenir. 392 model yılı açık, kapsam %24,47. Grup 4 fiziksel iPhone’da görsel olarak onaylandı. [Pilotlar ve doğrulama](docs/v022-hasar-grup-4.md)

## v0.22 · Aşama 3 Grup 3

Grup 2 fiziksel iPhone’da görsel olarak onaylandı. Grup 3 ile 30 motosiklet ve 95 model yılı desteklenir. 424 model yılı açık, kapsam %18,30. Grup 3 fiziksel iPhone’da görsel olarak onaylandı. [Pilotlar ve doğrulama](docs/v022-hasar-grup-3.md)

## v0.22 · Aşama 3 Grup 2

Grup 1 fiziksel iPhone’da görsel olarak onaylandı. Grup 2 ile 20 motosiklet ve 55 model yılı desteklenir. 464 model yılı açık, kapsam %10,60. Grup 2 fiziksel iPhone’da görsel olarak onaylandı. [Pilotlar, kasa eşleştirmeleri ve doğrulama](docs/v022-hasar-grup-2.md)

## v0.22 · Aşama 3 Grup 1

Aşama 2.1 görsel kalite onayı fiziksel iPhone’da verildi. Grup 1 ile görsel hasar 10 motosiklette 25 model yılına ulaştı. CBR650R için katalogdaki 2023, TRK 502X için adventure sınıfındaki Suzuki V-Strom 650 2024 kullanıldı. Grup 1 fiziksel iPhone’da görsel olarak onaylandı. [Pilotlar ve kasa kaynakları](docs/v022-hasar-grup-1.md)

## v0.22 · Aşama 2.1

Aşama 2 altyapısı beş pilotta fiziksel iPhone’da doğrulandı. Aşama 2.1 aynı beş çizimi kullanır. Efektler kaynak çizimdeki parça sınırlarına kırpılır. Kasa bazında sürtünme yönü ve kıvrım değişir. Ağır ayna katmanı kırık gövdeyi, ağır grenaj katmanı kırık kenarı ve açığa çıkan yüzeyi gösterir. Dar mobil ekranda motosiklet seçimi ayrı satıra yerleşir. 33 odaklı Node testi, üç Chromium ve üç WebKit denetimi geçti. 43 parça bölgesinde koyu fabrika renkleri, hasar şiddeti ve sınır kırpması ölçüldü. Aşama 2.1 görsel kaliteyi kullanıcı fiziksel iPhone’da onayladı.

## v0.22 · Aşama 2

Pilotlar KTM 1390 Super Duke R 2024, Yamaha R25 2024, Yamaha MT-07 2025, Honda PCX 125 2025 ve BMW R 1300 GS 2024. R 1250 GS katalogda bulunmadığı için adventure denetiminde mevcut R 1300 GS kullanıldı. PCX’in deposu gövdenin altında kaldığı için depo katmanları bu kasada görünmez.

Aktif `grenaj`, `depo`, `ayna`, `sinyal` ve `manet` arızaları 2D garaj katmanlarını belirler. Görsel şiddet mevcut parça sınıfını ve aynı arızaya ait olay kodlarını okur. Far ve egzoz efektleri bağımsız arıza kodları bulunmadığı için özel karşılaştırmada denenir. Parça tamiri denemesi geçici önizleme durumunu kullanır. Tam oyunun servis akışı ve kayıt biçimi korunur.

519 model yılı ve 1.068 fabrika rengi korundu. 33 odaklı Node testi ve Chromium ile WebKit’te ikişer tarayıcı testi geçti. Karşılaştırma 320×568, 390×844 ve 844×390 boyutlarında doğrulandı. Aşama 2 fiziksel iPhone görsel onayı bekleniyor. [Özel iPhone karşılaştırması](https://motor-empire-v0211-iphone.affablerosemary16.chatgpt.site/damage-preview.html)

## v0.22 · Görsel hasar prototipi

KTM 1390 Super Duke R 2024 çiziminde `grenaj` depo çiziklerini, `depo` eziği ve `ayna` kırık aynayı gösterir. Katmanlar aktif arızalardan gelir. Tamir karşılaştırması son onarım raporunu kullanır. 519 model yılı eşleştirmesi korunur. Özel pakette `damage-preview.html` tek dokunuşla tamir ve sıfırlama sağlar. 23 odaklı Node testi ve 320×568, 390×844, 844×390 Chromium dokunma denetimi geçti. WebKit çalıştırmak için ortamda sistem kitaplıkları eksik. Kullanıcı fiziksel iPhone’da hasar ve tamir karşılaştırmasını doğruladı.

## v0.21.1 · Final yayın adayı

Kullanıcı 27 grafik grubunu onayladı. Final adayının taslak PR’ı incelemeye açık. Özel iPhone sitesi 33. sürümde. [Final denetimi](docs/v0211-final-yayin-denetimi.md) · [PR #45](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/45)

## Grup 27

Grup 27, 17 model yılını 2D kapsama ekledi ve Bluebird 125 2022 çizimini düzeltti. Kapsam 519/519. 18 temsili eşleşme işaretli. Grup 27 dahil 27 grafik grubu kullanıcı tarafından görsel olarak onaylandı. [Grup 27](docs/v0211-2d-grup-27.md)

Grup 26, üç RKS model yılını mevcut 640 × 480 çizimlere eşleştirdi. Kapsam 502/519. Dokuz hedef yıl final grafik grubuna bırakıldı. Grup 26 görsel olarak onaylandı. [Grup 26](docs/v0211-2d-grup-26.md)

Grup 25, sekiz model yılını mevcut 640 × 480 çizimlere eşleştirdi. Kapsam 499/519. Mondial Drift L 2017 ve 2018 için üretici kanıtı bekleniyor. Grup 25 görsel olarak onaylandı. [Grup 25](docs/v0211-2d-grup-25.md)

Grup 24, 10 Suzuki ve Aprilia model yılını mevcut 640 × 480 çizimlerle eşleştirerek kapsamı 491/519’a çıkardı. Üç KTM model yılı final grafik grubuna bırakıldı. Grup 24 görsel olarak onaylandı. [Grup 24](docs/v0211-2d-grup-24.md)

Grup 23’te altı KTM model yılı eşleştirildi. Kapsam 481/519’a çıktı. Grup 23 görsel olarak onaylandı. [Grup 23](docs/v0211-2d-grup-23.md)

Grup 22’de beş modelin yedi katalog yılı güncellendi. Ténéré 700 2024, TFT ve LED sinyalli yeni çizim kullanıyor. Kapsam 475/519. Grup 21 fiziksel iPhone’da onaylandı. Grup 22 fiziksel iPhone’da onaylandı. [Grup 22 ve kalan envanter](docs/v0211-2d-grup-22.md)

## v0.21.1 · Grup 20

CFMoto 250NK, 650NK ve 800NK Sport için 640 × 480 çizimler ve boya maskeleri hazır. 650NK’nin 2022 ve 2023 yıllarıyla kapsam 464/519. Kuba Bluebird 125 araştırma listesinde. Grup 25 görsel olarak onaylandı. [Grup 20](docs/v0211-2d-grup-20.md)

## v0.21.1 · Grup 19

KTM 1290, Freccia ve Mondial çizimleriyle NS200 boya maskesi karşılaştırmaya eklendi. Bluebird 125 fabrika kasası açık. Kapsam 462/519. Dört güncelleme fiziksel iPhone’da görsel olarak onaylandı. [Grup 19](docs/v0211-2d-grup-19.md)

## v0.21.1 · Grup 18 KTM Duke

Beş Duke modelinde altı kaynak çizim ve maske yenilendi. 15 düzeltme ve yedi önizleme yılı özel pakette karşılaştırılabilir. Kapsam 462/519. Fiziksel iPhone görsel onayı kullanıcı tarafından verildi. [Grup 18](docs/v0211-2d-grup-18.md)

## v0.21.1 · Yayın ayrımı

Canlı paket otomatik kayıt ve IndexedDB korumasını içerir. Manuel kayıt ve geliştirici görsel denetimi özel test paketindedir. Bu ayrım geliştirme dalında doğrulandı. Özel iPhone test sitesi 18. sürüme güncellendi. GitHub Pages hâlâ main dalındaki önceki paketi yayımlıyor. [Yayın ayrımı ve veri riskleri](docs/v0211-yayin-ayrimi.md)

## v0.21.1 · Kalite ve güvenlik Aşama 1

Grup 18 duraklatıldı. Kayıt kotasında IndexedDB’ye güvenli geçiş, Ayarlar’da manuel kayıt aktarımı ve geçici görsel hatalarına yeniden deneme eklendi. Kapsam 462/519. Özel iPhone test sitesinin 17. sürümü yayında. Kayıt kalıcılığı, dışa aktarma ve v9 yedekten geri yükleme fiziksel iPhone’da kullanıcı tarafından doğrulandı. [Aşama 1](docs/v0211-asama-1.md) · [Devir teslim](DEVIR_TESLIM.md)

## Sıradaki çalışma

519 model yıllık karşılaştırma ekranı özel pakete eklendi. Kasa kanıtlarının yıl bazında yeniden incelenmesi ve fiziksel iPhone bellek ölçümü açık. [Karşılaştırma ekranı ve bulgular](docs/v0211-grafik-karsilastirma.md)

## v0.21.1 · Grafik entegrasyonu

Grup 17’de 20 model yılı incelendi, beş yıl eşleştirildi. Grafik kapsamı 462/519 ve grafik URL sürümü `0.21.1-tr-14`. Classic 350 2024 için LED far çizimi ve boya maskesi eklendi. 15 yıl açık. Özel iPhone test sitesi 15. sürüme güncellendi. Node, grafik ve mobil WebKit doğrulaması tamamlandı. [Grup 17](docs/v0211-2d-grup-17.md)

Grup 16’da 22 model yılı eklendi. Grafik kapsamı 457/519 ve grafik URL sürümü `0.21.1-tr-13`. Siyah egzozlu Iron 883 çizimi altı yıla uygulanır. Grup 16, kullanıcı tarafından fiziksel iPhone üzerinde görsel olarak onaylandı. Kaynaklar, test ve devralma bilgileri GitHub’daki mevcut geliştirme dalıyla birlikte sürümlenir. [Grup 16 ve devralma](docs/v0211-2d-grup-16.md)

Grup 15’te beş mevcut çizime 19 model yılı eklendi. Grafik kapsamı 435/519 ve grafik URL sürümü `0.21.1-tr-12`. [Grup 15](docs/v0211-2d-grup-15.md)

Grup 14’te mevcut çizimlere 27 model yılı eklendi. Grafik kapsamı 416/519 ve grafik URL sürümü `0.21.1-tr-11`. [Grup 14](docs/v0211-2d-grup-14.md)

Grup 13’te grafik kapsamı 389/519 oldu. Üreticinin uluslararası kaynakları doğrulama için yeterli. Önceden açık Yamaha R3 ve Honda CB125R yılları artık kapsama dahil. Grafik URL sürümü `0.21.1-tr-10`. [Grup 13](docs/v0211-2d-grup-13.md)

Grup 12’de grafik kapsamı 369/519 oldu. Standart Ninja H2 için üç, Yamaha R3 ve Honda CB125R için dörder Türkiye model yılı açık. Grafik URL sürümü `0.21.1-tr-9`. [Grup 12](docs/v0211-2d-grup-12.md)

Grup 11’de grafik kapsamı 361/519 oldu. Duke 200 için dört Türkiye model yılı açık. Grafik URL sürümü `0.21.1-tr-8`. [Grup 11](docs/v0211-2d-grup-11.md)

Grup 10’da dört yeni oyun çizimi ve bir GN125F ihracat önizlemesi var. Toplam 341 yeni 2D eşleştirme ve özgün KTM 1390 ile kapsam 342/519. Önceki 324 eşleştirme ve TMAX 560 önizlemesi korundu. Grafik URL sürümü `0.21.1-tr-7`. [Grup 10](docs/v0211-2d-grup-10.md)

Grup 9 test dalında beş yeni kasa 18 model yılına uygulandı. Toplam 323 yeni 2D eşleştirme ve özgün KTM 1390 ile kapsam 324/519. Grup 8’in 306 eşleştirmesi ve TMAX 560 2025 önizlemesi korundu. Grafik URL sürümü `0.21.1-tr-6`. [Grup 9](docs/v0211-2d-grup-09.md)

101 modelin 519 yılı içinde 305 yıl yeni 2D çizime, KTM 1390 2024 özgün çizime bağlanır. Grup 8, denetimdeki beş yeni çizimden dördünü oyun içindeki 11 model yılına uyguladı. Onaylı kapsam 306/519. [Grup 8](docs/v0211-2d-grup-08.md) · [Grup 7](docs/v0211-2d-grup-07.md)

[BMW, Kawasaki ve KTM](docs/v0211-bmw-kawasaki-ktm.md) · [Türkiye katalog denetimi](docs/v0211-turkiye-2d.md) · [Grafik entegrasyonu](docs/v0211-grafik-entegrasyonu.md) · [Kasa envanteri](docs/v0211-kasa-envanteri.md)

Yeni grafik modülleri `0.21.1-tr-5` URL sürümünü kullanır. TMAX 560 2025 yalnızca görsel denetimde yer alır. Grup 25 görsel olarak onaylandı. [Grup 8](docs/v0211-2d-grup-08.md)

## v0.21 · 2D güncellemesi

[Son oyun testi](docs/v021-2d-regresyon.md) · [Özel iPhone tam oyun sitesi](https://motor-empire-v021-2d-iphone.affablerosemary16.chatgpt.site)

114 yeni model/yıl çizimi ve özgün KTM 1390 ile 115 kasa görünümü tamamlandı. [Sonuç raporu](docs/v021-2d-sonuc.md) · [Tam durum listesi](docs/v021-2d-devralma.md)

Grup 5’te 14 yeni görünüm hazırlandı. Bu aşamada altı aday için önceki çizimler korundu. [Grup 5](docs/v021-2d-grup-05.md)

Grup 4’te incelenen 20 adaydan 15’i hazırlandı. Bu aşamada beş model için önceki çizimler korundu. [Grup 4](docs/v021-2d-grup-04.md)

Kurtarılan Grup 3 adaylarından 17 görünüm hazırlandı. Bu aşamada üç mekanik uyumsuzluk nedeniyle önceki çizimler korundu. [Grup 3](docs/v021-2d-grup-03.md) · [115 görünümün devralma envanteri](docs/v021-2d-devralma.md)

v0.20 temelindeki inceleme dalında beş model/yıl için yerel WebP pilotu hazırlandı. KTM 1390 Super Duke R 2024 ve katalog dosyaları korunuyor. 3D motosiklet çalışması PR #42’de ayrı tutuluyor. Kullanıcı ilk pilotu fiziksel iPhone’da onayladı. Grup 1 dört düzeltme ve 16 yeni model/yıl içerir. Bu güncellemenin fiziksel iPhone testi henüz yapılmadı. [Grup 1](docs/v021-2d-grup-01.md). [Grup 2](docs/v021-2d-grup-02.md) 20 ayrı görünümü daha kapsıyor. [Pilot raporu](docs/v021-2d-pilot.md)

## v0.21 döneminde çalışan sistemler

Bu bölüm **v0.21 2D Görsel Güncellemesi** dönemini belgeler. Temel sürüm [v0.20, PR #41](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/41), main `6f4d189`. Varsayılan 2D korunur. Oyuncu 10 bölmeli şubede WebGL 2 prototipini seçebilir.

| Sistem | Mevcut davranış |
| --- | --- |
| Garaj | 2, 5, 10, 20 ve 40 bölmeli tek izometrik sahne, dokunmatik kamera, şube yükseltmesi ve nakliye rezervasyonu |
| Ticaret | 81 il pazarı, en fazla üç pazarlık turu, ekspertiz, hasar ve tamir, kiralama, sigorta, müşteri itibar ve şikâyetleri |
| İşletme | Ortak kasa, şube bazında gider, personel, görev süreleri, eksik roller, eğitim ve transfer takibi |
| Pazarlama | Şube ve şehir hedefli reklam, satış indirimi, ücretli müşteri görüşmesi, 7/30/90 günlük performans |
| Finans ve bildirim | İşlem defteri, satış kâr ve zararı, nakit ve borç, finans grafikleri, filtrelenebilir son 200 bildirim |
| Rekabet | Türkiye’de 50 kurgusal rakip, günlük işlem simülasyonu, müşteri seçimi, bölgesel sıralama, şirket devralma ve tasfiye |
| Kayıt | `motor-empire.v9` ve önceki anahtarların taşıma yolları, tarayıcı kökenine özel depolama, büyük kayıtlarda kayıpsız gzip, eşzamanlı sekme kilidi |

## Ekonomi ve otomasyon

Yeni oyuncu 75.000 TL nakitle başlar. Bir oyun saati 2,5 saniye, bir gün 60 saniyedir. Çevrimdışı ilerleme 60 oyun günüyle sınırlıdır. Oyun saati gün değişimini, satış ve servis kuyruklarını yönlendirir.

Piyasa günlük deterministik yenilenir. Model, yıl, hacim, il, arz, talep, mevsim ve ekonomik dönem tahminleri etkiler. Ortalama ilan noktaları gerçek oyun ilan örnekleridir ve en fazla 90 gün saklanır. Oyuncunun satış süresi kayıtlı satışlar üzerinden hesaplanır. Yeni değerler, ödenmiş maliyetleri ve açık teklif tutarlarını korur.

Otomasyon varsayılan olarak kapalıdır ve şube bazında etkinleştirilir. Gerekli personel, kapasite, günlük alım bütçesi, nakit rezervi ve asgari satış kârı kontrol edilir. Müdür, beklenen satış süresi ve risk dahil mevcut tahminleri kullanır. Otomatik alım isteğe bağlı kredi çekmez ve riskli açıklamasız satış yapmaz.

## Yusuf Belge

Yusuf Belge kurgusal bir satıcıdır. İstanbul'da 120 oyun günlük her blokta bir gün karşımıza çıkar. Açık bir Yusuf ilanı varken ikinci örnek oluşturulmaz. KTM 1390 Super Duke R **2024 modeldir**. Fiyat **1.350.000 TL**. Ekspertiz raporu, manuel teklif ve otomatik pazarlık fiyatı değiştirmez. Müdür otomatik alımda bu ilanı atlar.

## Teknik kararlar, limitler ve sıradaki iş

- Statik, hesapsız kullanım ve GitHub Pages yayını korunur. Kayıtlar tarayıcıya özeldir. Oyuncu hesapları ve bulut kayıt yol haritasındadır.
- Model çizimleri yerel WebP ve boya maskeleri kullanır. Bütün model ve kasa varyantları üretici düzeyinde doğrulanmış değildir. Görsel denetim sayfası temsilî varlıkları işaretler. Fiziksel iPhone kare hızı ölçümü bu sürümde yapılmadı.
- Fiyat grafiği Türkiye genelinde tüm model yıllarını kapsar. Şehir karşılaştırması seçilen yılın temiz motosiklet referansıdır ve işlem garantisi içermez.
- v0.18’in 184 senaryosu korundu. v0.18.1 doğrulaması 143 Node.js, 41 mobil WebKit ve 7 Chromium grafik testi. Sonuçlar [düzeltme raporunda](docs/v0181-hotfix.md). Kullanıcı fiziksel iPhone’da v0.17.0.1 kamera ve iOS metin seçimi düzeltmesini doğruladı. Kullanıcı v0.18’de fiziksel iPhone’da Kıvıltaş Seri Moto devralmasını ve Çanakkale şubesi, stok, çalışan, kasa ve otomatik alım aktarımını doğruladı. Aktif sayaçta görülen belirsizlik v0.18.1’de ayrı toplamlarla giderildi.
- Grafik geliştirmeleri ertelendi. Lisanslı 3D motosikletler, tüm garaj seviyelerinin 3D dönüşümü ve görsel hasar açık.

## Son görev ve devam noktası

- **Son görev** v0.20’de ortak reklam ekonomisi, Pazarlama Merkezi ve gerçek satış bağlantısı. Eski kayıtlar kampanya verisi bulunmadan açılır. [v0.20 denge ve doğrulama](docs/v020-report.md)
- **Ticaret ve zaman** yeni galeri bir şube ve altıdan az satış kaydı varken müşteri kaybına karşı korunur. Açık pazarlıklar etkilenmez. Rakip çalışması mevcut kayıt kilidini ve 60 günlük çevrimdışı sınırı kullanır.
- **Kayıt ve ekonomi** `motor-empire.v9` anahtarında ek `competition` alanı. Eski kayıt ilk eşitlemede rakipleri oluşturur. İlk oluşum oyuncu kasasını, stoklarını, şubelerini, otomasyon veya borç bilgilerini değiştirmez. Rakip tarihçesi 365 gün, yerel performans 30 gün, şirket başına işlem 12, haber 45 ve arşiv 80 ile sınırlı.
- **Değişiklik sınırları** 98 katalog ve 2D dosyası, garaj motorları, Yusuf'un kuralları ve v0.16 fiyat formülleri.
- **Açık işler ve sıradaki görev** v0.19 fiziksel iPhone doğrulaması, uzun kayıt kotası ve rakip kârlılık farkının izlenmesi. Yol haritasındaki sıradaki geliştirme marka bayilikleri ve sıfır motosiklet satışı. Rakip emanetleri, şirketler arası satış pazarı ve tasfiye ihaleleri ayrı mekanikler olarak ele alınabilir. Lisanslı 3D motosiklet, bütün 3D garaj seviyeleri ve görsel hasar ertelendi.
- **Kanıtlar** [v0.18.1 testleri ve karşılaştırmaları](docs/v0181-hotfix.md) · [Önceki garaj karşılaştırması](docs/v01701-comparison.md)

- **Teknik not** [Rakip ekonomisi ve kimlik migrasyonu](docs/rival-economy.md) · [v0.18.2 ölçümleri, testler ve açık noktalar](docs/v0182-report.md).

- **v0.18.2 doğrulaması** 148 Node.js, 42 mobil WebKit ve 7 Chromium grafik testi geçti. 30/90/365/1.000 günlük dört profil, v0.18.1 ile birlikte karşılaştırıldı. 1.000 gün dört şube koşusunda tam kayıt 9,69 MB olduğundan fiziksel Safari kayıt kotası ayrıca doğrulanmalı.

- **Fiziksel cihaz bildirimi** Kullanıcı v0.18.2’de şirket kimliğini, grafikleri, İstanbul ve Çanakkale otomasyonunu, kayıt kalıcılığını ve performansı doğruladı. 384. gün civarında rakip büyümesi, otomatik alım sıklığı ve park sayacıyla ilgili sorun bildirdi. v0.18.3 için kayıt ve cihaz ölçümleri [denge raporunda](docs/v0183-report.md).

- **v0.18.3 doğrulaması** 154 Node.js, 43 WebKit ve 7 Chromium grafik senaryosu. Üç sürüm için toplam 90 ölçüm noktasında kasa mutabakatı sağlandı. 384 günlük altı şube kayıtları yaklaşık %83 küçüldü. 1.000 günlük iki uç kayıt sıkıştırılmış halde 6,55–6,71 MB, fiziksel cihaz kotası açık.

- **v0.18.4** Yeni rakip alımları oyuncuyla aynı ilan, değerleme ve sıralamayı; satışlar aynı alıcı, pazarlık ve memnuniyet kurallarını kullanır. Kullanıcı v0.18.3 fiziksel iPhone’da sayaç ve alım düzeltmelerini doğruladı. [Test verileri ve açık farklar](docs/v0184-report.md)

- **v0.18.4 doğrulaması** 156 Node.js, 43 WebKit ve 7 Chromium grafik testi. İki eşit ilan koşusunda 1.000 günde rakipler oyuncu satış adedinin %98,4–98,8'ine, net kârının %86,4–87,0'ına ulaştı. İflas stresli tam pazar koşusunda lider satış payı %9,78. [PR #39](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/39)

- **v0.19 doğrulaması** 160 Node.js, 48 WebKit ve 7 Chromium grafik testi geçti. İstanbul ve Çanakkale senaryosunun 90 güne kadar beş kontrol noktasında tam kayıt v0.18.4 ile eşleşti. Ayrıca 365 günlük tam pazar ve iki 1.000 günlük eşit ilan koşusu v0.18.4 ile eşleşti. İzole WebKit kökeninde kota hatası son sağlam kaydı korudu. Fiziksel iPhone testi yapılmadı. [Test sonuçları ve mobil görüntüler](docs/v019-report.md)

- **v0.20 doğrulaması** 165 Node.js, 51 WebKit ve yeniden çalıştırılan senaryoyla 7 Chromium grafik testi geçti. İstanbul ve Çanakkale’nin 1.000 günlük reklam deneyinde reklamlı işletme kontrolün 7,60 milyon TL gerisinde kaldı. Yeni kampanya kaydı ve görüntüler [v0.20 raporunda](docs/v020-report.md). Fiziksel iPhone testi açık.

- **v0.23 doğrulaması ve açık teknik borçlar** 7 garaj kapasitesi (`2, 4, 5, 6, 10, 20, 40`), `101` model / `519` model-yılı, `180/180` Node.js regresyon testi (v0.16.1 SHA-256 baseline dahil), Chromium/WebKit mobil matrisi (`320×568`, `390×844`, `844×390`) ve `34ef7b0` ↔ `5ea21c5` 150 günlük deterministik ekonomi SHA-256 eşleşmesi doğrulandı. Canlı varsayılan görünüm `2d`; `20` kapasiteli 3D public sürümden donduruldu ve 3D geliştirmesi duraklatıldı.
- **v0.23 açık teknik borçlar:** (1) **Uzun vadeli kayıt büyümesi:** 3×40 tam otomasyonda `1.000.` günde 33,5 MB JSON / 5,72 MB gzip ile `localStorage` kotası aşılarak `IndexedDB` yedeğine düşülmekte, `5.000` günlük tam koşu zaman aşımına takılmaktadır; eski kayıt arşivleme/özetleme gerektirir. (2) **WebKit ilk yükleme takılması:** 40 farklı modelin ilk WebP çözme/boyama aşamasında geçici ~1,1 FPS (`~944 ms`) düşüşü görülmekte, yerleşim sonrası pan/zoom `17,08 ms` ortalamayla 60 FPS’e dönmektedir. (3) **Mobil önbellek bellek maliyeti:** Sınırlı LRU önbellekleri (`bgCache: 4`, `sprite-display: 48`, `sprite.mjs: 36/48`) Chromium JS Heap’te `26,3–40,1 MB` düzeyinde kalsa da teorik canvas/GPU backing maliyeti ~160–220 MB’a ulaşabileceği için düşük RAM’li cihazlarda izlenmelidir.

- **v0.23.1 doğrulaması ve yayın (PR #49):** `v10` katmanlı kayıt mimarisi, `archiveSummary.oldestSatisfactions` memnuniyet penceresi, `finance-view.mjs` arşiv yükleme yardımcıları (`hasUnloadedArchive`, `ensureArchiveLoaded`), yapısal paylaşım (`perform`/`synchronize`) ve gerçek IndexedDB koruması eklendi. `184/184` Node.js regresyon testi, `24/24` paket izolasyon testi, Chromium/WebKit gerçek tarayıcı testleri (0 sayfa hatası), `100–10.000` gün `v9/v10` ekonomi eşitliği (`allEqual: true`, aktif gzip `3,13 MB` vs `v9` `13,42 MB`) ve fiziksel iPhone kullanıcı testi geçti. Uzun vadeli kayıt büyümesi teknik borcu kapatıldı; WebKit ilk yükleme takılması ve mobil görsel önbellek bellek maliyeti açık, 3D dondurulmuş durumda ve `v0.24` başlatılmadı.
