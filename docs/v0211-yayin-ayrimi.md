# v0.21.1 · Canlı ve özel test paketi ayrımı

## Yayın yolları

GitHub Pages API’sinde mevcut canlı yayın `main` dalının kökü ve Jekyll tabanlı dal yayını olarak doğrulandı. Bu değişiklik geliştirme dalındadır. Denetim sırasında mevcut main yayını `visual-audit.html?dev=1` için HTTP 200 döndürdü. Canlı URL yeni pakete geçtiğinde bu uç noktanın 404 verdiği tekrar doğrulanmalı.

- Canlı paket kaynak kökünde manuel kayıt denetimleri veya `?dev=1` anahtarı içermez. Özel kaynaklar `_private` altında ve Jekyll dışlama listesinde. `tools/build-release.mjs public` ayrıca bağımsız, dağıtılabilir canlı paket üretir.
- `tools/build-release.mjs private` manuel v9 kayıt aktarımını ve mevcut görsel denetim bağlantılarını ekler. Özel test sitesinin yayın erişimi kullanılır. URL parametresi bir erişim anahtarı olarak kullanılmaz.
- Otomatik kayıt, v1–v9 uyumluluğu, IndexedDB kota geçişi, sekme sıralaması ve son sağlam kaydın korunması her iki pakette ortak. 462/519 eşleştirme korunur. Test Sites kökenindeki kullanıcı kayıtları aynı adreste kalır.

## Tarayıcıya ulaşan ekonomi bilgileri

Gizli müşteri ödeme tavanı ve satıcı alt sınırı, tarayıcıdaki oyun durumundaki görüşme alanlarında bulunabilir. Ekranda yalnızca gösterilen teklifi sunmak, istemci durumunu gizlemez. Gün, piyasa üretim mantığı ve verilere erişim, oyuncunun ilerideki fiyat veya ilanları tahmin etmesine ya da belirli senaryoları yeniden hesaplamasına imkan verir. Bu durum gerçek sunucu fiyat sızıntısı değildir. Ekonomi ve kayıt bu sürümde istemci tarafından yürütülür. Manuel dosya düğmelerini ve geliştirici ekranını ayırmak bu mimari sınırı çözmez.

Ayrıca yerel kayıt oyuncunun cihazındadır. Doğrulanmış dosya şekli, dosyanın oyunun kendi işlemlerinden geldiğini kanıtlamaz. İstemciye sunulan modüller ve tarayıcı depolaması sır saklamak veya sahteciliği önlemek için kullanılamaz. Özel test sitesinin erişim denetimi, barındırılan araçların dağıtım sınırıdır. Açık GitHub reposundaki kaynaklar herkese okunabilir. Bir kullanıcı kendi tarayıcı verisini değiştirebilir veya kaynaklardan bağımsız bir kopya üretebilir. [Sunucu otoriteli ekonomi ve güvenli kayıt](../ROADMAP.md#sunucu-otoriteli-ekonomi-ve-güvenli-kayıt)

## Doğrulama

GitHub Actions yayın paketi ayrımı denetimi geçti. Mobil WebKit’te canlı paket GitHub Pages alt yolu `/motor-empire/` ve `?dev=1&group=17&debug=1` ile açıldı. Manuel kayıt araçları ve görsel denetim bağlantısı görünmedi. Eski denetim adresi ve dört özel dosya adresi 404 verdi. Aynı test yerel kota hatası oluşturdu ve oyun gününün IndexedDB’den yeniden açıldığını doğruladı. Özel pakette v9 içe aktarma, kota yedeğinin indirilmesi ve Grup 17 denetim ekranı çalıştı.

Özel Sites projesinin 18. sürümü mevcut erişim ayarlarıyla yayımlandı. Oyun ve manuel kayıt modülü anonim HTTPS isteğine HTTP 401 döndürdü. Site kaynak commit’i `2f73a72` ve GitHub uygulama commit’i `83aa134`. [Özel test oyunu](https://motor-empire-v0211-iphone.affablerosemary16.chatgpt.site/?v=0.21.1-release-split) · [GitHub Actions ayırma kontrolü](https://github.com/gurkanallenxd1-rgb/motor-empire/actions/runs/47340444867)

Tam Node koşusunda 172 test geçti. WebKit 27.2’de 70 genel senaryo ve 519 model yılını kapsayan 13 katalog partisi doğrulandı. İlk geniş koşuda personel ekranındaki düğme metni arayüz güncellenmeden okunuyordu ve KTX2 deneme dosyası paket dışında kalmıştı. Test, görünür düğme durumunu bekleyecek ve deneme dosyasını yalnızca test ortamından sunacak şekilde düzeltildi. İki senaryo da yeniden çalıştırmada geçti.
