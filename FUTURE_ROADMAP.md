# Gelecek yol haritası
Bu sıra planlama taslağıdır. Sürüm temaları sahibin talebinden gelir. Alt işlerin sırası, tasarımlar, eşikler ve sonraki fikirler onay bekler. Hiçbiri bu devirle başlatılmaz.

## A4.7.2 adayı · finans ve yetki
Amaç oyuncunun gördüğü para ve satış yetkisini doğrulamak. Önkoşul ayrı test kariyeri, gün ve şube sabitlenmiş ekran kaydı. Finans özetini defter satırlarına kadar izle, kapora iadesi ve gecikmiş fabrika taksidini ayrı dene. MT-09 matrisini KNOWN_ISSUES üzerinden tamamla. Risk eski tarife veya yanlış şubenin sonucu gizlemesi. Kabul sırasında her kuruş farkını açıkla, yetkisiz işlemde stok ve nakdin değişmediğini, yenilemede aynı sonucu göster.

## v0.27 · yedi marka
Amaç bayilik ve üretim kapsamını eşlemek. Önkoşul model yılı, teknik veri, renk, fiyat kaynağı ve görsel hakkı. Aprilia, Benelli, Harley-Davidson, Mondial, Suzuki, TVS ve Vespa için ayrı kart çıkar. Her kartta model kimliği, 2025 uygunluğu, renk, parça/PDI eşleşmesi ve önerilen kotayı kaydet. Risk ikinci el yılını yanlışlıkla üretim yılına taşımak. Kabul her onaylı marka için sipariş, teslim, kontrol, satış, iptal ve eski kayıt yükleme. Kapsam dışı marka için kullanıcı kararı gerekir.

## v0.27 · üretim ve stok
Amaç kıtlık ve sınırsız arz uçlarını ölçmek. Girdi ürün çizelgesi ve A4.7.1 tablosu. Başlangıç limiti, parti ve döngüyü düşük/normal/yüksek talepte ayrı izle. İki şube aynı son ürünü istesin. Risk iptal veya çevrimdışı eşitlemede çift artış. Kabul negatif stok yok, iptal tek iade, model yılı ayrımı, 1/2/4× ve yeniden yükleme eşitliği. Yeni uzun koşu yalnız izinle.

## v0.27 · bayilik, müşteri ve ekonomi
Amaç gerçek satış hızını finansman ve servis yüküyle karşılaştırmak. Önkoşul tutarlı finans raporu ve arz. Şehir, sermaye ve marka dilimlerinde ziyaret → teklif → kapora → teslim → garanti maliyeti akışını ölç. Prim ve kampanya olmadan sonuçları da karşılaştır. Risk stok devrinin yapay kâr veya sürekli borç üretmesi. Kabul aynı tohumda yeniden üretilebilir rapor, sıfır kasa farkı, ayrı faiz ve destek tutarları. Sayısal denge sınırlarını sahibi belirlemeden katsayı değiştirme.

## v0.27 · uzun kariyer
Amaç kayıt ve arayüz gecikmesini azaltmak. Önkoşul A4.6 ölçüleri ve güvenli örnek veri. Ayrıştırma, arşiv okuma, sprite önbelleği ve defter çizimini ayrı ölç. Önce kısa profiller kullan. Risk geçmiş doğrulamasını kaybetmek. Kabul aynı kayıtta defter, borç ve net servet eşitliği, bozuk arşivin reddi, tepe bellek ve sürelerin önce/sonra raporu. 10.000 gün tekrarı için ayrıca izin al.

## v0.27 · showroom ve grafik
Amaç dokunmatik kullanım ve sahne sürekliliği. Girdi onaylı görseller ve lisanslar. Dikey/yatay ekran, vitrin, teslim alanı, garaj ve lift temasını karşılaştır. Risk yüksek çözünürlükte bellek baskısı. Kabul 320 ve 390 piksel genişlikte erişilebilir kontroller, 120 araçlık örnekte yakınlaştırma sonrası kaybolmayan araçlar ve fiziksel Safari kontrolü.

## v0.27 · nihai kabul
Önkoşul açık risklerin kapanması veya yazılı kabulü. Sürüm adayını sabitle, kayıt yükseltme ve .mec turu, paket izolasyonu, özel cihaz testi ve geri dönüş provasını belgeleyip GitHub/Sites SHA’larını kaydet. Risk özel araçların genele çıkması. Kabul genel pakette kariyer araçları yok, eski kayıt sağlam, cihaz matrisi imzalı. Ana dal ve yayın için ayrıca izin gerekir.

## v0.28 · kariyer ve eğitim
Amaç ilk şubeden bağımsız yönetime kadar öğrenmeyi kolaylaştırmak. Önkoşul v0.27 kararlı kayıt sözleşmesi. İsteğe bağlı öğretici, hedef takibi ve atlama akışını tasarla. Risk eski oyuncuya zorunlu görev ve çift ödül. Kabul yeni/eskide atlama, devam, yeniden açma ve ödül tekilliği.

## v0.29 · dinamik etkinlikler
Amaç zamanla değişen talep ve servis koşulları. Girdi oyun saati ve onaylı ekonomi. Etkinlik kimliği, başlangıç/bitiş, etki sınırı ve çakışma kuralları tasarla. Risk çevrimdışı tekrarlı ödeme. Kabul sabit tohumda geçişlerin eşitliği ve bitişte etkinin kalkması.

## v0.30 · çevrimiçi altyapı
Amaç yerel kariyeri koruyarak isteğe bağlı hesap ve eşitlemeyi değerlendirmek. Girdi gizlilik, maliyet ve veri sahipliği kararı. Sunucu yetkisi, sürümleme, çakışma, dışa aktarma ve silme sözleşmelerini belirle. Risk veri kaybı ve yetkisiz erişim. Kabul çevrimdışı açılış, iki cihaz çakışmasında geri dönüş, kullanıcılar arası veri izolasyonu.

## v0.31 · oyuncular arası pazar
Amaç tekil araç mülkiyetiyle güvenli takas. Önkoşul doğrulanmış hesap ve sunucu defteri. İlan, rezervasyon, ödeme, devir, iptal ve şikâyet akışlarını tasarla. Risk çift satış ve fiyat manipülasyonu. Kabul eşzamanlı iki alıcıdan biri kazanır, kesilen işlemde para ve araç toplamı korunur.

## v0.32 · açık artırma
Amaç süreli adil teklif. Girdi pazar mutabakatı ve sunucu saati. Minimum artış, eşit teklif, bloke, kapanış ve iade politikasını onaya sun. Risk son saniye yarışı ve süresiz bloke. Kabul kopma ve tekrar gönderimde tek kazanan, tek tahsilat, tüm kaybedenlere eksiksiz iade.

## Daha sonrası · karar verilmemiş fikirler
Mevcut ses, egzoz ve deneysel 3B çalışmalarını değerlendirme. Amaç görsel/işitsel çeşitlilik. Önkoşul lisans, cihaz bütçesi ve ayrı ürün kararı. Pilotları izole karşılaştır, erişilebilir kapatma ve 2D geri dönüşü tasarla. Risk mobil ısınma ve sürüm çatışması. Kabul eski kariyerde kayıp olmaması ve desteklenmeyen cihazda güvenli geri dönüş. Sürüm numarası atanmadı.
