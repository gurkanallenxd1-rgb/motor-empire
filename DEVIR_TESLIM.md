# MOTOR EMPIRE devir teslim

## Dal, yayın ve kapsam

- Depo `gurkanallenxd1-rgb/motor-empire`. Çalışma dalı `feature/motor-empire-v0-21-1-graphics`, denetim tabanı `b45e9aa`. Main’deki v0.21 2D temel sürümü `196908c`.
- Grafik kapsamı 101 model ve 519 yıl. 461 pilot yıl ve özgün KTM 1390 ile 462 yıl kapsama dahil. 57 yıl eski görsel yolunu kullanıyor. [Grafik envanteri](docs/v0211-grafik-envanteri-519.csv) · [Proje denetimi](docs/v0211-proje-denetimi.md)
- Grup 16’nın fiziksel iPhone görsel onayı kayıtlı. Aşama 1’de kayıt kalıcılığı, dışa aktarma ve v9 yedekten geri yükleme fiziksel iPhone’da kullanıcı tarafından doğrulandı. Grup 17’nin fiziksel görsel onayı ve fiziksel cihazda kota ölçümü açık. Grup 18 duraklatıldı. Ayrı 3D çalışma alanı [PR #42](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/42).
- Özel iPhone test sitesi aynı kökende güncellenir. Aşama 1 kaynak revizyonu `ca31706`, Site 17 kaynak commit’i `cb1cd8d`. Canlı ve özel paket ayrımı uygulama revizyonu `83aa134`, özel Site 18 kaynak commit’i `2f73a72`. Site yönetimi, Sites projesine sahibi veya düzenleyicisi olarak erişmeyi gerektirir. GitHub deposuna erişim tek başına Site yetkisi vermez. [Tam oyun](https://motor-empire-v0211-iphone.affablerosemary16.chatgpt.site/?v=0.21.1-release-split) · [Grup 17 karşılaştırması](https://motor-empire-v0211-iphone.affablerosemary16.chatgpt.site/visual-audit.html?dev=1&group=17&v=0.21.1-release-split)

## Kayıt ve görsel yükleme

Kayıt biçimi v9 JSON veya gzip + Base64 olarak kalır. v1–v8 anahtarları mevcut taşıma yolundan okunur. `localStorage` kota hatasında mevcut sıkıştırma denemesi başarısız olursa aktif kayıt `motor-empire-clock` IndexedDB veritabanındaki `lock` deposunun `active-save` anahtarına yazılır. Bu giriş varsa sonraki açılışlar ve dışa aktarma onu kullanır. Önceki localStorage değeri korunur. Yazma tamamlanmadan ilerleme kullanıcıya uygulanmaz. IndexedDB erişim hatasında oyun salt okunur kalabilir. İki alan da dolabilir.

Özel iPhone test paketinde Ayarlar’dan kayıt dışa aktarılır. Canlı pakette otomatik kayıt çalışır. İçe aktarma, v1–v9 dosyasını okuyup doğrular ve üzerine yazmadan önce oyun günü, kasa ve şube sayısını gösterir. Onay, içe aktarma anını oyun saatinin duvar saati başlangıcı yapar. Başka cihaz veya Site kökenine geçişte dosyayı taşı. IndexedDB’ye geçmiş bir oyunu eski yapıda açmadan önce güncel yapıdan yedek al.

Görsel çözümleme başarılı varlığı önbellekte tutar. Başarısız veya daha düşük nitelikli geçici sonuçlar yeniden denenebilir. 2D çizimler ve eşleştirme değerleri Aşama 1’de değiştirilmedi.

## Yeniden doğrulama ve yayın

- Node 24 ile `node --test --test-isolation=none`.
- Grafik alt kümesi için `node --test --test-isolation=none graphics.test.mjs sprite.test.mjs`.
- WebKit için README’deki Playwright kurulumunu kullan. `PLAYWRIGHT_MODULE` tanımlıyken `node --test --test-isolation=none tests/live-prices.browser.mjs`. Aşama 1 testi WebKit 27.2 ve Playwright 1.65.2 ile çalıştırıldı.
- Uzun kayıt deneyi için `node tests/save-stress.mjs`. Test gerçek oyun kurallarıyla İstanbul ve Çanakkale şubelerini 365, 1.000 ve 2.000 gün ilerletir. Kota sınırını sentetik olarak zorlar.
- Site kaynak deposunda `.openai/hosting.json` içindeki proje kimliğini ve `dist` yolunu koru. `node tools/build-release.mjs private <boş-dizin>` ile test edilen GitHub revizyonundan özel çıktı üret, Site deposunun `dist` dizinine al, Site kaynak deposuna commit ve push yap. Aynı kaynak commit’inden `.openai/hosting.json` ve `dist` içeren arşivle özel yayını kaydet. Fiziksel cihaz onayından önce dalları birleştirme.
