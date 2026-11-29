# v0.21 · Gerçekçi 2D görsel pilotu

Temel revizyon v0.20 `main`, `6f4d189` (PR #41). 3D motosiklet çalışması ayrı dalda ve PR #42’de duruyor. Kullanıcı 3D’nin fiziksel iPhone’da çalıştığını, görsel kalitenin beklentisini karşılamadığını bildirdi. Pilotun kalite referansı, dosyası ve boya maskesi korunan KTM 1390 Super Duke R 2024.

[Beş modelin oyun içi önce/sonra karşılaştırması](v021-2d-karsilastirma.webp)

| Pilot modeli | Yıl | Kasa referansı |
| --- | --- | --- |
| Yamaha MT-07 | 2025 | [Yamaha · 2025 MT-07](https://www.yamaha-motor.eu/al/en/news/2024/mt-07-2025/) |
| Yamaha MT-09 | 2024 | [Yamaha · 2024 MT-09](https://www.yamaha-motor.eu/gb/en/news/2023/2024-mt-09/) |
| BMW S1000RR | 2024 | [BMW · 2023’te başlayan kasa](https://www.press.bmwgroup.com/global/article/detail/T0403947EN/the-new-bmw-s-1000-rr?language=en) |
| Suzuki Hayabusa | 2024 | [Suzuki · 2024 Hayabusa](https://www.globalsuzuki.com/motorcycle/smgs/products/2024hayabusa/) |
| Kawasaki Ninja H2 | 2024 | [Kawasaki · 2024 Ninja H2 ABS](https://www.kawasaki.com/en-us/products/ProductSpecSheetPDF/2024-ninja-h2-abs) |

Aktif oyunda 101 model kaydı ve bunlar arasında 115 ayrı model/kasa görsel sunumu var. 98 sayısı değişmez kaynak envanterindeki dosya adedidir. Denetim, her model ve ayrı kasa için mevcut kaynak görseli aynı fonda gösterdi. Ayrı WebP kullanan KTM daha okunur malzeme ve parça ayrımına sahip. Birçok eski atlas hücresinde fren, motor, far ve kaporta sınırları koyu tonlar ve düşük hücre çözünürlüğü nedeniyle küçük ekranda zayıf kalıyor. Özellikle farklı yıllara ayrı çizim atanmış olsa da dış hatları birbirine yakın duran MT ailesinde ve büyük grenajlı spor motosikletlerde kasa farkını küçük ölçekte okumak güç. PCX ve Primavera gibi nesillere göre değişen modeller, daha sonraki bir partide yıl doğrulaması için ayrı ele alınabilir.

Pilot dosyaları 640 × 480 şeffaf WebP. Beş görsel ve beş maske toplam 399.238 bayt. Sağ önü gösteren üç çeyrek açı ve KTM’nin görünür alanı ölçek için referans alındı. Model ve yıl tam eşleşince ortak çizici pilotu kullanır. Ağ veya çözümleme hatasında mevcut nesil, atlas veya özgün çizim zinciri devreye girer. Katalog renkleri kaynak alınır ve el ile işaretlenen kaporta bölgelerine uygulanır. Kaynak çizimler yapay zekâ destekli ve temsilîdir. Özellikle far düzeni, grenaj bağlantıları, egzoz şekli ve bir rengin üreticiye özgü bitişi birebir doğrulanmış sayılmaz. Lisans ve kaynak sınırları [ASSET_LICENSES.md](../ASSET_LICENSES.md) dosyasındadır.

Katalog, KTM ve önceki görsel dosyalarının SHA-256 doğrulaması sürer. Oyun ekonomisi, stok, kayıt biçimi ve 3D geometri değişmedi. Bu partide fiziksel iPhone testi veya cihaz üstünde FPS/bellek ölçümü yapılmadı. Diğer modeller için yeni dosya oluşturulması görsel onaydan sonra ele alınacak.

## Doğrulama

- Grafik ve katalog testleri 15/15 geçti. Koruma envanterindeki 98 dosyanın her biri SHA-256 ile doğrulandı.
- Linux Playwright WebKit hedefli koşusu 5/5 geçti. 320 × 568, 390 × 844 ve 844 × 390 görünümlerinde ilan ve ilan detayı, tüm pilot maskeleri, sayfa genişliği, 390 × 844 garaj ve motosiklet detayı, eski Primavera nesilleri kontrol edildi.
- Karşılaştırma, aynı katalog rengiyle iki ayrı tarayıcı sayfasında üretildi. Önceki görünüm için pilot isteği başarısız kılındı ve mevcut çizim zinciri kullanıldı.
