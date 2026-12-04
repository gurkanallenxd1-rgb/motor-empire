# v0.21.1 · Canlı ve özel test paketi ayrımı

## Yayın yolları

GitHub Pages API’sinde mevcut canlı yayın `main` dalının kökü ve Jekyll tabanlı dal yayını olarak doğrulandı. Bu değişiklik geliştirme dalındadır. Denetim sırasında mevcut main yayını `visual-audit.html?dev=1` için HTTP 200 döndürdü. Canlı URL yeni pakete geçtiğinde bu uç noktanın 404 verdiği tekrar doğrulanmalı.

- Canlı paket kaynak kökünde manuel kayıt denetimleri veya `?dev=1` anahtarı içermez. Özel kaynaklar `_private` altında ve Jekyll dışlama listesinde. `tools/build-release.mjs public` ayrıca bağımsız, dağıtılabilir canlı paket üretir.
- `tools/build-release.mjs private` manuel v9 kayıt aktarımını ve mevcut görsel denetim bağlantılarını ekler. Özel test sitesinin yayın erişimi kullanılır. URL parametresi bir erişim anahtarı olarak kullanılmaz.
- Otomatik kayıt, v1–v9 uyumluluğu, IndexedDB kota geçişi, sekme sıralaması ve son sağlam kaydın korunması her iki pakette ortak. 462/519 eşleştirme korunur. Test Sites kökenindeki kullanıcı kayıtları aynı adreste kalır.

## Tarayıcıya ulaşan ekonomi bilgileri

Gizli müşteri ödeme tavanı ve satıcı alt sınırı, tarayıcıdaki oyun durumundaki görüşme alanlarında bulunabilir. Ekranda yalnızca gösterilen teklifi sunmak, istemci durumunu gizlemez. Gün, piyasa üretim mantığı ve verilere erişim, oyuncunun ilerideki fiyat veya ilanları tahmin etmesine ya da belirli senaryoları yeniden hesaplamasına imkan verir. Bu durum gerçek sunucu fiyat sızıntısı değildir. Ekonomi ve kayıt bu sürümde istemci tarafından yürütülür. Manuel dosya düğmelerini ve geliştirici ekranını ayırmak bu mimari sınırı çözmez.

Ayrıca yerel kayıt oyuncunun cihazındadır. Doğrulanmış dosya şekli, dosyanın oyunun kendi işlemlerinden geldiğini kanıtlamaz. İstemciye sunulan modüller ve tarayıcı depolaması sır saklamak veya sahteciliği önlemek için kullanılamaz. Özel test sitesinin erişim denetimi, araçların dağıtım sınırıdır. [Sunucu otoriteli ekonomi ve güvenli kayıt](../ROADMAP.md#sunucu-otoriteli-ekonomi-ve-güvenli-kayıt)
