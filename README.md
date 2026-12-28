# MOTOR EMPIRE · v0.27 A4.7.1.1 · README

Statik motosiklet işletme oyunu. Windows için Git, Python 3 ve kısa testler için Node.js 22 önerilir. Oyun kökünde `py -m http.server 8080 --bind 127.0.0.1` çalıştırıp http://127.0.0.1:8080/ aç. [Kurulum, bundle ve iPhone](RESUME_PROMPT.md) · [Kariyer aktarımı](SAVE_SYSTEM.md) · [Mimari](TECHNICAL_ARCHITECTURE.md).

Uygulama `e41bd8b` · `feature/v0.27-a41-integration` · [Proje hafızası](MASTER_PROJECT_MEMORY.md). Main v0.26 olarak korunuyor.

---

## Tarihsel kayıtlar

Aşağıdaki eski sürüm bilgilerini kendi dönemleri için kullan. Güncel durum yukarıdadır.

### MOTOR EMPIRE v0.21.1

[Final yayın denetimi](docs/v0211-final-yayin-denetimi.md) · [Taslak PR #45](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/45)

MOTOR EMPIRE, iPhone Safari ve masaüstü tarayıcılar için Türkçe bir motosiklet işletme oyunudur. HTML, CSS, JavaScript ES modülleri ve Canvas 2D kullanır. Oyun yerelde çalışırken hesap, sunucu API'si veya derleme gerektirmez.

27 grafik grubu kullanıcı tarafından onaylandı. Katalogda 519 model yılı, 1.068 fabrika rengi ve kanıt düzeyi açıkça belirtilen 18 temsili yıl bulunur. Final adayının temel revizyonu `04fc996`.

[Grafik envanteri](docs/v0211-grafik-envanteri-519.csv) · [Özel iPhone oyunu](https://motor-empire-v0211-iphone.affablerosemary16.chatgpt.site/) · [Genel grafik karşılaştırması](https://motor-empire-v0211-iphone.affablerosemary16.chatgpt.site/visual-audit.html?dev=1)

v0.21 2D incelemesi için [önce/sonra test sitesi](https://motor-empire-v021-2d-inceleme.affablerosemary16.chatgpt.site) ve [Grup 1](docs/v021-2d-grup-01.md) ve [Grup 2](docs/v021-2d-grup-02.md) kaynakları kullanılabilir.

114 yeni model/yıl çizimi ve özgün KTM 1390 ile 115 kasa görünümü tamamlandı. [Sonuç raporu](docs/v021-2d-sonuc.md) · [Tam durum listesi](docs/v021-2d-devralma.md)

Grup 5’te 14 yeni görünüm hazırlandı. Bu aşamada altı aday için önceki çizimler korundu. [Grup 5](docs/v021-2d-grup-05.md)

Grup 4’te incelenen 20 adaydan 15’i hazırlandı. Bu aşamada beş model için önceki çizimler korundu. [Grup 4](docs/v021-2d-grup-04.md)

Kurtarılan Grup 3 adaylarından 17 görünüm hazırlandı. Bu aşamada üç mekanik uyumsuzluk nedeniyle önceki çizimler korundu. [Grup 3](docs/v021-2d-grup-03.md) · [115 görünümün devralma envanteri](docs/v021-2d-devralma.md)

## Yerelde çalıştırma

Git ve Python 3 ile proje kökünden bir HTTP sunucusu başlat.

```sh
git clone https://github.com/gurkanallenxd1-rgb/motor-empire.git
cd motor-empire
python3 -m http.server 8000
```

Tarayıcıda [localhost:8000](http://localhost:8000/) adresini aç. Aynı kaydı kullanmak için aynı URL ve portta çalış. Bir telefonda yerel test yapmak için bilgisayarın yerel ağ adresine bağlan. Tarayıcı depolama ve kilit izinlerini de kontrol et.

## Deneysel 3D garaj

Garaj ekranında **Garaj grafik ayarları → Deneysel 3D Garaj** yolunu kullan. Prototip 10 bölmeli şubelerde çalışır. Diğer şubeler ve WebGL 2 desteklemeyen cihazlar 2D garajı kullanır. Grafik ayarları oyun kaydından bağımsızdır. Mevcut motosiklet görselleri üç hedef varyant dahil stokta gösterilir. Lisanslı 3D motosiklet modelleri henüz pakette bulunmuyor.

Sahne içinde tek parmakla döndür, iki parmakla yakınlaştır veya kaydır. Yakın duvarlar gerektiğinde görüşten çıkar. **Kamerayı sıfırla** başlangıç açısını getirir. Grafik ayarları etkin profilin çözünürlük, doku, gölge, yansıma ve FPS sınırını gösterir.

Yerel Three.js ve Basis dosyaları statik olarak sunulur. Testte kullanılan özgün UASTC doku ve aday varlık lisansları belgelenmiştir. [Grafik mimarisi](GRAPHICS_ARCHITECTURE.md) · [Lisanslar](ASSET_LICENSES.md) · [Gereksinim denetimi](docs/v017-audit.md)

## Oynama

1. **İlanlar** bölümünde motosiklet seç. Ekspertiz yaptırabilir, pazarlık edebilir ve satın alabilirsin.
2. **Garaj** bölümünde nakliyeyi, servis işlerini ve stoku takip et. Sürükleme ve iki parmakla yakınlaştırma desteklenir.
3. **İşletmeler** üzerinden şube ve personel yönet. Uygun kadro kurulduğunda müdür otomasyonunu açabilirsin.
4. **Finans** bölümünde nakit, masraflar ve satış sonuçlarını incele. Üst menü zili bildirimleri açar.
5. **İlanlar → Piyasa Analizi** yoluyla fiyat geçmişi, alım fırsatları, il karşılaştırması ve ekonomi haberlerine ulaş.

Oyun tarayıcıda `motor-empire.v9` anahtarını kullanarak kaydeder. Büyük kayıtlar kayıpsız gzip olarak saklanır. Kota veya okuma hatasında kayıt durur ve mevcut dosya indirilebilir. Önceki sürüm anahtarları saklanır. Test amacıyla canlı sitenin yerel kayıtlarını silmek yerine ayrı bir tarayıcı profili veya yerel adres kullan.

## Rekabet Merkezi

**İşletmeler → Rekabet Merkezi** yoluyla rakipleri, bölgesel ve Türkiye sıralamalarını, haberleri ve devralmaya açık şirketleri incele. Bir teklifi incelerken devralınacak şube, motosiklet, çalışan, kasa ve borç gösterilir. İşlem ayrıca onaylanır.

Rakipler oyun günüyle ilerler. Yeni galerinin müşteri koruması ilk şubede ve altı satış kaydına kadar etkindir. Rakip tedariki oyuncunun mevcut ilanlarına dokunmaz. [Denge sonuçları ve ekran görüntüleri](docs/v018-competition.md)

Rekabetin işlem sırası, şirket kimliği ve geçmiş veri kuralları belgelenmiştir. [Rakip ekonomisi](docs/rival-economy.md) · [v0.18.2 raporu ve mobil ekranlar](docs/v0182-report.md)

[v0.18.3 denge ve kayıt doğrulaması](docs/v0183-report.md)

[Ortak ekonomik çekirdek, operasyon özeti ve eşit koşul ölçümleri](docs/v0184-report.md)

## Personel ve müşteri takibi

**İşletmeler → Personellerim** bölümünde seçili şubenin görev durumunu, eksik rolleri ve atölye tahminlerini gör. Eğitim bitişi ve transfer varışı oyun saatiyle ilerler. Transferdeki çalışan, hedef şubenin kadrosunda görünür.

**Ana Sayfa → Galeri profili → Müşteriler** yoluyla alışveriş geçmişini ve tekrar gelenleri incele. Müşteri ayrıntısında satışa bağlı yorum ve şikâyetler bulunur. Kimliği ilişkilendirilemeyen alışverişler **Eski satışlar** bölümünde görünür. Kayıt dışa aktarılırken, güncel anahtar henüz yazılamadıysa mevcut eski kayıt indirilir. [v0.19 raporu ve ekran görüntüleri](docs/v019-report.md)

## Bildirimler ve itibar

Satış tepsisi ekran yüksekliğine göre kaydırılır. **Tümünü kapat** canlı kartları kapatır. Bildirim zili kayıtlı satış raporunu açar. **Ana Sayfa → Galeri profili** yıldız dağılımı, itibar grafiği, şikâyetler ve filtrelenebilir yorumları gösterir. Şirket devralmaları finans merkezinde **Şirket yatırımı** olarak filtrelenebilir. [Düzeltme raporu](docs/v0181-hotfix.md)

## Pazarlama Merkezi

**İşletmeler → Pazarlama Merkezi** yoluyla reklam veya satış indirimi oluştur. Hedef şube, il, motosiklet kategorisi ve fiyat aralığını seç. Reklam ücretleri ertesi oyun gününden başlayarak kasadan düşer. Finans Merkezi’nde **Reklam gideri** altında görünür. [Denge ve test raporu](docs/v020-report.md)

## Test ve görsel denetim

Node.js 24 ve npm ile aşağıdaki komutlar kullanılabilir. Playwright yalnızca test için gerekir.

```sh
node --test --test-isolation=none
node tests/economy-simulation.mjs
node tests/rival-simulation.mjs
node tests/competition-profiles.mjs
node tests/competition-v0182.mjs
node tests/competition-v0183.mjs
node tests/competition-v0184.mjs
node tests/competition-parity-v0183.mjs

test_deps="$(mktemp -d)"
npm install --prefix "$test_deps" playwright
"$test_deps/node_modules/.bin/playwright" install webkit
PLAYWRIGHT_MODULE="$test_deps/node_modules/playwright" node --test --test-isolation=none tests/live-prices.browser.mjs
GRAPHICS_CHROMIUM=1 PLAYWRIGHT_MODULE="$test_deps/node_modules/playwright" node --test --test-isolation=none tests/live-prices.browser.mjs
```

Playwright WebKit, çalıştırıldığı işletim sisteminin tarayıcı bağımlılıklarını gerektirir. Chromium koşusu `/usr/bin/chromium` kullanır. Görsel denetim `visual-audit.html?dev=1` özel pakette kullanılabilir. Piyasa ekranı görsellerini yeniden üretmek için WebKit çalıştırmadan önce `MARKET_SCREENSHOTS` değişkenini var olan bir çıktı klasörüne ayarla.

## Yayınlama ve proje hafızası

GitHub Pages `main` dalının kökünü Jekyll ile yayımlar. `_config.yml` özel araçları ve geliştirme dosyalarını dışarıda bırakır. Kökten yayın yaparken Jekyll’i devre dışı bırakma. Bağıl varlık yolları proje alt adresinde çalışır. Tarayıcı önbelleği için HTML ve modül adreslerindeki `?v=` sürümü birlikte güncellenir.

- [AGENTS.md](AGENTS.md) geliştirme kuralları ve modül haritası
- [PROJECT_STATE.md](PROJECT_STATE.md) güncel durum, kurallar, sınırlar ve testler
- [CHANGELOG.md](CHANGELOG.md) sürümler, doğrulamalar ve geçmiş PR'lar
- [ROADMAP.md](ROADMAP.md) sonraki sürümler
- Mobil WebKit görüntüleri · [Özet](docs/v0161-piyasa-ozet.webp) · [Fırsatlar](docs/v0161-piyasa-firsatlar.webp) · [Şehirler](docs/v0161-piyasa-sehirler.webp) · [Ekonomi](docs/v0161-piyasa-ekonomi.webp)

## v0.17 prototip ekran görüntüleri

- 390×844 mobil ekran emülasyonu, yazılımsal WebGL · [Garaj, varsayılan açı](docs/v017-garage-angle-1.webp) · [Garaj, çevrilmiş açı](docs/v017-garage-angle-2.webp)
- Mevcut 2D varlıklarla açılan ayrıntılar · [Yamaha MT-25](docs/v017-graphics-yamaha-mt25.webp) · [Kawasaki Z900](docs/v017-graphics-kawasaki-z900.webp) · [KTM 1390 Super Duke R](docs/v017-graphics-ktm-super-duke1390.webp)

## v0.17.0.1 karşılaştırması

Aynı stok ve kamera konumuyla [garaj karşılaştırmaları](docs/v01701-comparison.md). Ölçümler yazılımsal WebGL ve mobil tarayıcı emülasyonundan alınmıştır.

### Yayın paketi ayrımı

```sh
node tools/build-release.mjs public /tmp/motor-empire-public
node tools/build-release.mjs private /tmp/motor-empire-private
```

Çıktı dizinleri boş olmalı. Canlı paket otomatik kayıt ve kota korumasını içerir. Manuel kayıt araçları ve görsel denetim yalnızca `private` çıktısına eklenir. Bu çıktıyı yalnızca erişim kontrollü test sitesine gönder. [Yayın ayrımı ve veri riskleri](docs/v0211-yayin-ayrimi.md)
