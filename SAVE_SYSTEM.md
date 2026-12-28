# Kariyer güvenliği
game.mjs güncel localStorage anahtarı motor-empire.v9. Eski v1–v8 okuma yolları korunuyor. Dosya biçimi, depolama anahtarı ve oyun sürümü ayrı kavramlardır. time-store.mjs Web Locks veya IndexedDB işlemiyle yazmayı sıraya alır. motor-empire-clock veritabanı sürümü 2. Taşan veri ve archive_chunks nedeniyle tek localStorage satırını kopyalamak eksik kalabilir. save-archive.mjs etkin pencere 90 gün, arşiv dilimi 250 gün, ECONOMY_MIN_SALES 250. save-codec.mjs sıkıştırma ve çözme işlemlerini içerir.

## iPhone’da şimdi yapılacak
1. Mevcut Safari profilinde [aynı özel kökeni](https://motor-empire-a41-iphone.affablerosemary16.chatgpt.site/transfer.html) aç. Öncesinde oyun gününü, kasa, banka ve fabrika borçlarını, kaporayı, stok ve şubeleri not et. Diğer oyun sekmelerini kapat.
2. Kariyer ve yedekleme → Kariyeri dışa aktar → Mevcut kariyeri indir (.mec). Dosyalar uygulamasında .mec uzantılı dosyanın boyutunu kontrol et. Tarihli iki bağımsız kopyayı iCloud ve PC gibi ayrı yerlerde sakla. Kişisel dosyayı GitHub’a yükleme.
3. Önce boş bir test profilinde aynı sürümün transfer.html sayfasında Kayıt dosyası seç. Özet doğruysa Onayla ve kariyeri yükle. Hedefteki kariyer değişir ve tek güvenlik yedeği eski yedeğin üzerine yazabilir. Canlı profili deneme hedefi yapma.
4. Gün, kasa, borçlar, stok, geçmiş defter ve aktif sözleşmeleri karşılaştır. Zaman geçmişse çevrimdışı ilerlemenin hareketlerini incele. Yenile ve tekrar dışa aktar. Hata varsa içe aktarmayı durdur, orijinali sakla ve _private/transfer.mjs, _private/save-files.mjs doğrulamasına bak.

Tarayıcı verisini temizleme. URL’nin alan adı, protokolü veya portu değişirse depolama alanı ayrılır. Özel siteye erişim kesildikten sonra başka bir yayın eski veriyi doğrudan okuyamaz. Safari gizli sekmesi kalıcı arşiv değildir. Geliştirici seçimi motor_empire_dev ve motor_empire_tab_dev altında tutulur. ?dev=1 açar, ?dev=0 kapatır. Düğmelerin kalıcılığı ile seçilen hızın kalıcılığını karıştırma.
