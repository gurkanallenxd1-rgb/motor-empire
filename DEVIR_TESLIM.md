# MOTOR EMPIRE devir teslim

## Dal, yayın ve kapsam

- Depo `gurkanallenxd1-rgb/motor-empire`. Final dalı `feature/motor-empire-v0-21-1-final`, Grup 27 tabanı `04fc996`. Karşılaştırılan main revizyonu `196908c`.
- Kullanıcı 27 grafik grubunu onayladı. Kapsam 101 model, 519 model yılı, 1.068 fabrika rengi ve 18 etiketli temsili yıl. [Grafik envanteri](docs/v0211-grafik-envanteri-519.csv)
- Fiziksel iPhone’da Aşama 1 kayıt kalıcılığı ve v9 dosya kurtarma kullanıcı tarafından doğrulandı. Final adayının cihaz performansı ve fiziksel kota davranışı ayrı doğrulanır. 3D genişletmesi ertelendi. [Ayrı 3D PR’ı](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/42)
- Özel iPhone test sitesi mevcut adresinde ve mevcut erişim kurallarıyla yönetilir. [Tam oyun](https://motor-empire-v0211-iphone.affablerosemary16.chatgpt.site/) · [Genel grafik karşılaştırması](https://motor-empire-v0211-iphone.affablerosemary16.chatgpt.site/visual-audit.html?dev=1)

- Final doğrulama ve açık maddeler [final denetim raporunda](docs/v0211-final-yayin-denetimi.md). Özel Site sürümü 33 ve Site commit’i `03e7598`. [Taslak PR #45](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/45)

## Kayıt ve görsel yükleme

Kayıt biçimi v9 JSON veya gzip + Base64 olarak kalır. v1–v8 anahtarları mevcut taşıma yolundan okunur. `localStorage` kota hatasında mevcut sıkıştırma denemesi başarısız olursa aktif kayıt `motor-empire-clock` IndexedDB veritabanındaki `lock` deposunun `active-save` anahtarına yazılır. Bu giriş varsa sonraki açılışlar ve dışa aktarma onu kullanır. Önceki localStorage değeri korunur. Yazma tamamlanmadan ilerleme kullanıcıya uygulanmaz. IndexedDB erişim hatasında oyun salt okunur kalabilir. İki alan da dolabilir.

Özel iPhone test paketinde Ayarlar’dan kayıt dışa aktarılır. Canlı pakette otomatik kayıt çalışır. İçe aktarma, v1–v9 dosyasını okuyup doğrular ve üzerine yazmadan önce oyun günü, kasa ve şube sayısını gösterir. Onay, içe aktarma anını oyun saatinin duvar saati başlangıcı yapar. Başka cihaz veya Site kökenine geçişte dosyayı taşı. IndexedDB’ye geçmiş bir oyunu eski yapıda açmadan önce güncel yapıdan yedek al.

Görsel çözümleme başarılı varlığı önbellekte tutar. Başarısız veya daha düşük nitelikli geçici sonuçlar yeniden denenebilir. Grup 27’de onaylanan çizimler final denetiminin temelidir.

## Yeniden doğrulama ve yayın

- Node 24 ile `node --test --test-isolation=none`.
- Grafik alt kümesi için `node --test --test-isolation=none graphics.test.mjs sprite.test.mjs`.
- WebKit için README’deki Playwright kurulumunu kullan. `PLAYWRIGHT_MODULE` tanımlıyken `node --test --test-isolation=none tests/live-prices.browser.mjs`. Aşama 1 testi WebKit 27.2 ve Playwright 1.65.2 ile çalıştırıldı.
- Uzun kayıt deneyi için `node tests/save-stress.mjs`. Test gerçek oyun kurallarıyla İstanbul ve Çanakkale şubelerini 365, 1.000 ve 2.000 gün ilerletir. Kota sınırını sentetik olarak zorlar.
- Site kaynak deposunda `.openai/hosting.json` içindeki proje kimliğini ve `dist` yolunu koru. `node tools/build-release.mjs private <boş-dizin>` ile test edilen GitHub revizyonundan özel çıktı üret, Site deposunun `dist` dizinine al, Site kaynak deposuna commit ve push yap. Aynı kaynak commit’inden `.openai/hosting.json` ve `dist` içeren arşivle özel yayını kaydet. Fiziksel cihaz onayından önce dalları birleştirme.
