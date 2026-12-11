# MOTOR EMPIRE · Aşama 4.5 egzoz pilotları

Altı model ailesi, yedi kasa görünümü. İnceleme ekranı oyunun kullandığı 640×480 kaynak çizimi ve eski egzoz kompozitini yeni Blender katmanıyla aynı ölçekte gösterir. Oyun içi görsel seçimi pilot ekranından bağımsızdır.

| Kasa | Ürün | Görsel kanıt ve sınır |
| --- | --- | --- |
| Yamaha R25 2024 | Akrapovič S-Y3R3-APC, komple sistem | Üretici R25 2024 uyumunu listeliyor, montaj fotoğrafı R3 logolu. Çelik uç, karbon kılıf, ayrı primerler ve grenaj arkasındaki birleşim modellendi. |
| Yamaha MT-25 2024 | GPR E5.Y.211.1.GPAN.TO, slip-on | GPR 2021–2024 uyumunu ve çıkış/bağlantı yönlerini gösteriyor. Bu kasa üzerinde doğrulanmış üretici montaj fotoğrafı eksik. |
| KTM 1390 Super Duke R 2024 | SC-Project KTM21A-41T, slip-on | Üreticinin yan ve arka üç çeyrek montaj görselleri kısa konik titanyum gövdeyi ve karbon çıkışı gösteriyor. |
| Kawasaki Z900 2024 | Akrapovič S-K9SO7-ASZT, slip-on | 2024 ürün ve montaj görselleri var. Arkaya doğru genişleyen kılıf ve karbon uç ayrı geometri kullanıyor. |
| Honda CBR250R 2011 ve 2014 | GPR H.194.DE, slip-on | GPR 2010–2014 uyumunu listeliyor. 2011 montaj fotoğrafı var. 2014 için ayrı fiziksel montaj kanıtı eksik. Aynı gerçek SKU iki farklı kasa pozunda kullanılıyor. |
| RKS RZ 125 2024 | GPR GPE4.Z.4.CAT.ALBE4, deneysel aday | Satıcı seramik Albus Evo4 kodunu Zontes 125 G1/U/U1/Z2 2020–2024 için listeliyor. RKS uyumu, montaj açısı ve fotoğrafı doğrulanmadı. Önceki görünüm fabrika egzozu. |

Fotoğraflar ve ürün sayfaları [pilot manifestinde](../_private/pbr45/pilots.mjs) bağlantı olarak tutuluyor. Fotoğraf pikselleri renderlara ve dağıtılan dosyalara gömülmedi. Boru dış çapı, susturucu boyu/genişliği ve üç boyutlu montaj koordinatları için doğrulanmış ölçü yok. Profil konumları ve derinlikleri görsel tahmin. [Katalog envanteri](v024-stage45-exhaust-inventory.csv) 26 mevcut kaydın kodunu, kayıtlı yıl aralığını, bağlantısını ve açık araştırma durumunu gösteriyor. Pilot dışı satırlarda katalogdaki kaynak durumu yeniden doğrulama anlamına gelmiyor.

Eski katmanlar kasa başına 2D şekiller ve temizleme maskeleri kullanıyor. Çözünürlüğü artırmak metal yansıması, doku ölçeği veya ışığın boru etrafında değişmesi gibi eksikleri kendi başına çözmüyor. Yeni katmanların profil kesitleri, boru kıvrımları, kapak ağzı, perçinler, yaylar ve kelepçeleri Blender geometrisi. Principled BSDF, ayrı karbon, titanyum, çelik ve seramik yüzeyler, ısı rengi ve yumuşak yansıtıcı ışıklar kullanılıyor. dB killer derinliği görünür açıklık ve reses olarak hesaplandı. İç ölçüleri ve bağlantı donanımı sökülerek incelenmiş değil.

RKS fabrika kaynağı a1ff71021f394c1ae47f7610dc520daf825b58ab RKS geliştirme dalından yalnızca karşılaştırma paketine kopyalandı. RKS’nin oyun verisi, uyumluluk mantığı ve ses dosyaları alınmadı. Diğer pilotlar önceki temizleme işleminden ve kendi orijinal motosiklet sprite’larından yararlanıyor.

Renderları 2560×1920 çözünürlükte yeniden üretmek için Blender kaynakları:

```sh
blender -b -t 8 -P tools/visual/render-exhaust-pilots.py -- r25 /tmp/r25.png /tmp/r25.blend
```

Kasa parametresi r25, mt25, ktm, z900, cbr11, cbr14 veya rks. Karşılaştırma için önceden çarpılmış alfa ile Lanczos küçültme kullanılıyor. Ayrıntı çözünürlük deneyi R25’te sadece yeni egzoz katmanını ve karşılaştırma canvas’ını büyütüyor, mevcut motosiklet kaynağı 640×480. Katalog genişletme ve oyun içi uygulama için fiziksel iPhone görsel onayı açık.

## R25 çözünürlük ölçümü

Linux ortamında iPhone 13 profili ve 390×844 viewport ile Playwright WebKit. Her çözünürlük yerel WebP yanıtından beş kez çözüldü. Süre sütunu medyan. RGBA alanı tek bir açılmış yüzey için kuramsal alt sınır, sayfanın toplam belleği değil.

| Boyut | WebP | Tek RGBA yüzeyi | Çözme |
| --- | ---: | ---: | ---: |
| 640×480 | 10.176 B | 1,17 MiB | 9 ms |
| 1280×960 | 24.862 B | 4,69 MiB | 23 ms |
| 2560×1920 | 49.886 B | 18,75 MiB | 15 ms |

Süre sırası örnekte monoton değil ve tek çizim WebKit zamanlayıcı çözünürlüğünün altında kaldı. Telefonda kare hızı çıkarımı yapılmadı. İki karşılaştırma canvas’ı ve iki ara yüzey için 2560 seçeneğinin bellek maliyeti daha yüksek. WebP detayı yakın planda korunurken 640 varsayılan kalıyor.

R25 karşılaştırmasının sol sütunu 4.4.7 rasterini aynı yeni kompozit içinde gösterir. Yedi düzenlenebilir Blender sahnesi ve iki üretim betiği [kaynak arşivinde](../assets-src/egzoz-pilotlari-4.5-blender.zip) korunuyor.
