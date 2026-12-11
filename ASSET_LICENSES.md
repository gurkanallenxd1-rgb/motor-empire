# Görsel varlık kaynakları ve lisanslar

## 3D altyapı

| Depodaki varlık | Kaynak ve lisans |
| --- | --- |
| `graphics/vendor/three.*.js`, `graphics/vendor/addons.mjs` | [Three.js r180](https://github.com/mrdoob/three.js/tree/r180), MIT. Lisans `graphics/vendor/THREE-LICENSE.txt`. Eklenti paketinde OrbitControls, GLTFLoader, KTX2Loader ve RoomEnvironment bulunur. |
| `graphics/vendor/basis/` | Three.js r180 ile dağıtılan [Basis Universal transcoder](https://github.com/BinomialLLC/basis_universal), Apache-2.0. Lisans ve kaynak notu aynı klasörde. |
| `assets/3d/models/showroom-plinth.glb` | Bu değişiklikte üretilen sergileme platformu. Kaynak `tools/build-display-plinth.py`. Üçüncü taraf model veya doku içermez. |
| Garaj geometrisi, ortam ve yüzey desenleri | `graphics/garage.mjs` içinde üretilir. Harici HDRI veya doku içermez. v0.17.0.1 yuvarlatılmış ekipman, kompresör hattı, tile normal/pürüzlülük, fırçalı metal kanalları ve temas gölgesi kaynakları `graphics/garage.mjs` ve `graphics/surfaces.mjs` içindeki özgün üretimdir. |

Önceki 2D katalog varlıkları özgün dosyalarından okunur. Önceki varlık envanteri grafik bütünlüğü testinde kayıtlıdır.

## Motosiklet adayları · 27 Kasım 2026

Fiyatlar görülen ilan fiyatlarıdır. Vergi, indirim, paket ve para birimi değişebilir. Bu araştırmada satın alma yapılmadı. Yayımlanan GLB tarayıcıdan ayrı bir dosya olarak alınabildiğinden, hem açık Git deposu hem web dağıtımı için modelin yeniden dağıtım hakkı gerekir.

| Hedef ve aday | Görülen fiyat | Ticari kullanım, düzenleme ve dağıtım | Teknik sonuç |
| --- | --- | --- | --- |
| Yamaha MT-25 · Printiby 2021 MT03/MT25 STL | 13,19–13,22 ABD doları | Öğe için açık depo ve web dağıtım izni doğrulanmadı. Ticari oyun ve dijital türev yetkisi belirsiz. | İlan 2021 olarak listeleniyor. 2024 siyah, PBR ve ayrı parçalar doğrulanmadı. [Cults](https://cults3d.com/en/tags/mt25) |
| Yamaha MT-25 · ücretsiz indeks adayları | Ücretsiz olarak indekslenen parçalar var | Listelenen parçaların lisansı varlık bazında değişiyor. Tam 2024 mesh için izin doğrulanmadı. | İndeks parça, STL ve farklı nesil kayıtları içeriyor. Yamaha'nın 2025 sürümü ayrı güncelleme olduğundan güncel üretici fotoğrafları 2024 kasanın kanıtı sayılmadı. [STLFinder](https://www.stlfinder.com/3dmodels/yamaha-mt25/) · [Yamaha](https://www.yamaha-motor.co.id/archives/news/product/2025/01/hadir-dengan-berbagai-upgrade-new-yamaha-mt-25-semakin-tonjolkan-aura-the-master-of-torque-yang-agresif/) |
| Kawasaki Z900 2025 · Rey Studio taban mesh | 3DExport listesinde 27 ABD doları | Basic/Extended ticari son ürün kullanımı koşulludur. Uygun kapsama alınmış kullanım ham dosyanın açık dağıtım iznini vermez. Satıcı veya marka sahibinden ayrı izin doğrulanmadı. | Yıl eşleşiyor. İlanı alınmadan kaporta boyası, PBR ve motor parçası ayrıntısı doğrulanamıyor. [3DExport](https://3dexport.com/3d-model-base-model-kawasaki-z900-2025-561335) · [Kawasaki ölçüleri](https://www.kawasaki.co.uk/en/Motorcycles/Supernaked/Z900_2025.html) |
| Kawasaki Z900 · Pinshape ve Meshy | Pinshape 0,60 ABD doları. Meshy ücretsiz model olarak listeleniyor, indirme hesabı koşulları denenmedi. | Pinshape CC BY-NC-SA ticari kullanımı kapsamıyor. Meshy şartları, toplulukta yayımlanan platform çıktıları için CC0 belirtir. Bu izin üçüncü taraf haklarının sahipliğini ispatlamaz. | Pinshape bir STL siluet. Meshy adayında 2025 kasa, yeşil/siyah boya ve PBR doğrulanmadı. [Pinshape](https://pinshape.com/items/125557-3d-printed-kawasaki-z900) · [Meshy modeli](https://www.meshy.ai/posts/moto-kawazaki-z900-con-textura-01a20450-ab7b-75cb-83f1-d2e2a0126afa) · [Meshy şartları](https://www.meshy.ai/terms-of-use) |
| KTM 1390 Super Duke 2024 · Rey Studio taban mesh | 3DExport listesinde 27 ABD doları. CGTrader kategori verisinde 49 ABD doları liste fiyatı. | 3DExport koşullu kullanım ve yeniden dağıtım sınırı yukarıdaki gibi. CGTrader Royalty Free, varlığın üçüncü tarafça ayrı alınamamasını şart koşar. Ticari son ürün ve düzenleme kapsamı açık dosya dağıtımına izin vermez. | Taban model. Turuncu/siyah R varyantı ve PBR bitişi doğrulanmadı. [3DExport](https://3dexport.com/3d-model-base-model-ktm-1390-super-duke-2024-562075) · [CGTrader](https://www.cgtrader.com/3d-models/vehicle/motorcycle/base-model-ktm-1390-super-duke-2024) · [KTM ölçüleri](https://www.ktm.com/en-ie/models/naked-bike/2024-ktm-1390-superduker/technical-specifications.html?variation=F9903X2) |
| KTM 1390 Super Duke R 2024 · ücretsiz tam mesh | Doğrulanmış ilan bulunamadı | Hak, ücret veya ticari kullanım konusunda çıkarım yapılmadı. | Açık aday bulunana kadar özgün 2D varlık. |
| Üç varyant · siparişle özgün model veya üreticiden lisanslı erişim | Teklif gerekli | Yazılı sözleşmede ticari kullanım, düzenleme, GitHub ve tarayıcıda ham GLB/doku dağıtımı ve varsa logo/marka/kasa hakları ayrı doğrulanmalı. | Teslim kapsamı teknik olarak [mimari belgede](GRAPHICS_ARCHITECTURE.md). Henüz sipariş veya iletişim yok. |

Alternatif satıcı listeleri [Z900 TurboSquid](https://www.turbosquid.com/3d-models/base-model-kawasaki-z900-2025-model-2438653), [KTM TurboSquid](https://www.turbosquid.com/3d-models/3d-base-model-ktm-1390-super-duke-2024-model-2438660) ve [Z900 Cubebrush](https://cubebrush.co/rpalomino/products/lzwjda/base-model-kawasaki-z900-2025) üzerinden incelendi. Fiyat yeniden doğrulanamadı. Kamuya açık, indirilebilir GLB için bu standart lisanslar yeterli kabul edilmedi. [3DExport şartları](https://3dexport.com/basic-license-and-extended-license) · [CGTrader Royalty Free](https://help.cgtrader.com/hc/en-us/articles/360015124437-Royalty-Free-License) · [TurboSquid lisansı](https://blog.turbosquid.com/turbosquid-3d-model-license/) · [Cubebrush lisansı](https://support.cubebrush.co/hc/en-us/articles/115000401708-Licenses-FAQ)

## Test varlığı

`tests/fixtures/checker-basis.glb` bu depoda üretilen özgün iki renkli desen ve basit düzlem içerir. Üçüncü taraf model, görsel veya marka içermez. 32 × 32 UASTC doku ve altı mip seviyesi Basis Universal encoder 1.16.3 ile `tools/build-ktx2-fixture.py` kullanılarak üretildi. [Basis Universal kaynak ve lisansı](https://github.com/BinomialLLC/basis_universal)

## v0.21 · 2D görsel pilotu

`assets/2d-pilot/` altındaki beş temel çizim OpenAI görsel üretimiyle bu proje için üretildi. Depodaki KTM 1390 çizimi yalnızca açı, ışık ve kalite referansı olarak verildi. Boya maskeleri pilot çıktıları üzerinde hazırlandı. Grup 1, aynı üretim yöntemiyle hazırlanmış 16 yeni çizim ve iki yenilenmiş Yamaha çizimi ekler. [Grup 1 kaynakları](docs/v021-2d-grup-01.md). [Grup 2](docs/v021-2d-grup-02.md) 20 ayrı görünümü daha kapsıyor. Üretici kaynakları kasa tanıma ve görsel denetim için kullanıldı. Üretici fotoğrafı, indirilen üçüncü taraf varlık veya marka logosu dosyalara eklenmedi. Çıktı üzerindeki haklar yürürlükteki OpenAI şartlarına ve uygulanabilir hukuka tabidir. Üreticilerden gövde tasarımı veya marka kullanım izni alınmış değildir. [OpenAI kullanım şartları](https://openai.com/policies/terms-of-use/) · [Model kaynakları](docs/v021-2d-pilot.md)

Grup 2–6 çizimleri de bu üretim yöntemiyle hazırlandı. Kabul edilen görseller oyun varlığıdır. Düzeltme bekleyen adaylar kaynak arşivinde durur. [Katalog envanteri](docs/v021-2d-devralma.md)

v0.21.1 Grup 7’deki beş yeni 2D çizim de OpenAI görsel üretimiyle hazırlandı. Üretici sayfaları kasa ve donanım referansı olarak incelendi; üretici fotoğrafları veya logoları dağıtım varlıklarına kopyalanmadı. Beş WebP çizimi ve beş boya maskesi oyun paketine aittir. Kaynaklar ve yıl kapsamı [Grup 7 raporunda](docs/v0211-2d-grup-07.md) listelenir.

v0.21.1 Grup 8 için beş WebP çizimi OpenAI görsel üretimiyle hazırlandı. Dört çizim için boya maskesi eklendi. Üretici görselleri ve logoları dağıtım dosyalarına kopyalanmadı. [Grup 8 kasa kaynakları](docs/v0211-2d-grup-08.md)

v0.21.1 Grup 9 için beş WebP çizimi OpenAI görsel üretimiyle hazırlandı. Her çizime ayrı boya maskesi eklendi. Üretici fotoğrafları dağıtım varlıklarına kopyalanmadı. [Grup 9 kasa kaynakları](docs/v0211-2d-grup-09.md)

v0.21.1 Grup 16 Iron 883 çizimi mevcut proje çiziminden OpenAI görsel üretimiyle uyarlandı. 640 × 480 WebP çizimine boya maskesi eklendi. [Grup 16 kaynakları](docs/v0211-2d-grup-16.md)

v0.21.1 Grup 17 Classic 350 2024 çizimi, mevcut proje çizimi ve üreticiye ait donanım referansları temel alınarak OpenAI ile uyarlandı. Yeni LED optikleri 640 × 480 saydam WebP’ye işlendi ve boyalı yüzeyler için ayrı WebP maske kullanıldı. [Grup 17 kaynakları](docs/v0211-2d-grup-17.md)

v0.21.1 Grup 13 için 250SR, 450SR ve CB125R çizimleri, proje çizimlerinden OpenAI görsel üretimiyle uyarlandı. Üç 640 × 480 WebP çizimin boya maskesi ayrı hazırlandı. [Grup 13 kaynakları](docs/v0211-2d-grup-13.md)

v0.21.1 Grup 12 Fireblade SP çizimi, projenin mevcut CBR1000RR-R çiziminden OpenAI görsel üretimiyle uyarlandı. Yeni 640 × 480 WebP çizimine boya maskesi eklendi. [Grup 12 kaynakları](docs/v0211-2d-grup-12.md)

v0.21.1 Grup 11 çizimleri bu projenin mevcut GSX-R1000 ve Duke 200 çizimlerinden OpenAI görsel üretimi ile uyarlandı. GSX-R1000 için boya maskesi hazırlandı. Duke 200 LED varyantı inceleme ekranında yer alır. [Grup 11 kaynakları](docs/v0211-2d-grup-11.md)

v0.21.1 Grup 10 için beş özgün WebP çizimi OpenAI görsel üretimiyle hazırlandı. Dört oyun çizimi boya maskelidir. Üretici fotoğrafı dağıtım varlıklarına kopyalanmadı. [Grup 10 kaynakları](docs/v0211-2d-grup-10.md)

İlk beş kasa düzeltmesi mevcut temsili 2D çizimlerle aynı üretim ve dağıtım koşullarını izler. Üretici malzemesi kaynak doğrulamasında kullanıldı. [Model yılı kaynakları](docs/v021-2d-duzeltme-01.md)

İkinci beş kasa düzeltmesi aynı temsili çizim ve dağıtım koşullarını izler. [Model yılı kaynakları](docs/v021-2d-duzeltme-02.md)

Üçüncü beş kasa düzeltmesi, dönem fotoğraflarından gövde ve donanım referansı alınarak OpenAI görsel üretimiyle çizildi. Referans fotoğrafları dağıtım dosyalarına eklenmedi. [Model yılı kaynakları](docs/v021-2d-duzeltme-03.md)

Son altı kasa çizimi, model kaynaklarındaki dış gövde ve donanım esas alınarak OpenAI görsel üretimiyle hazırlandı. Referans fotoğrafları dağıtım dosyalarına eklenmedi. [Model kaynakları](docs/v021-2d-sonuc.md)

## v0.21.1 Grup 18 KTM Duke 2D çizimleri

Altı özgün Duke görseli bu proje için OpenAI görsel üretimiyle hazırlandı ve ayrı boya maskeleriyle paketlendi. KTM’nin basın fotoğrafları ve teknik çizimleri görsel denetim kaynağıdır. Paket, bu kaynak fotoğrafları veya marka logolarını içermez. [Üretici referansları ve yıllar](docs/v0211-2d-grup-18.md)

## v0.21.1 · Grup 19

KTM 1290, Freccia ve Mondial için yeni oyun illüstrasyonları ve piksel maskeleri üretildi. Üretici fotoğrafları ve dönem kayıtları model incelemesinde kullanıldı. Yayın paketleri yalnızca oyun çizimlerini ve maskelerini içerir. [Model kaynakları](docs/v0211-2d-grup-19.md)

## v0.21.1 · Grup 20

CFMoto 250NK, 650NK ve 800NK Sport için üç oyun illüstrasyonu OpenAI görsel üretimiyle hazırlandı. Ayrı piksel boya maskeleri çizildi. Üretici fotoğrafları kasa referansı olarak kullanıldı ve yayın dosyalarına eklenmedi. [Model kaynakları](docs/v0211-2d-grup-20.md)

Grup 22’deki Ténéré 700 2024 WebP çizimi, projenin Ténéré 700 2019 çiziminden OpenAI görsel üretimiyle türetildi. Depo ve yan panel için ayrı boya maskesi hazırlandı. Üretici sayfaları donanım doğrulamasında kullanıldı. [Grup 22 kaynakları](docs/v0211-2d-grup-22.md)

## v0.21.1 · Grup 27

Kuba Bluebird 125 için temsili 125 cc çizim OpenAI görsel üretimiyle hazırlandı. Kuba Brilliant 125 ürün görseli kasa ve donanım referansı, depodaki KTM 1390 çizimi açı ve ışık referansı olarak kullanıldı. Üretici fotoğrafı oyuna eklenmedi. Boya maskesi yeni çizime özel hazırlandı. Eski Bluebird 50 referanslı çizim ve maskesi özel karşılaştırma arşivinde tutuluyor. [Grup 27](docs/v0211-2d-grup-27.md) · [Kuba Brilliant 125](https://www.kubamotor.com.tr/model/brilliant-125) · [OpenAI kullanım şartları](https://openai.com/policies/terms-of-use/)

### 4.5 egzoz karşılaştırması

Özgün Blender geometrileri ve raster katmanlar yalnızca pilot inceleme ekranı için oluşturuldu. Üretici fotoğraflarına dış bağlantı veriliyor. Rozet işaretleri ürün tanımlama amacıyla özgün geometri olarak çizildi. RKS fabrika çizimi mevcut proje kaynağından alındı. [Pilot raporu](docs/v024-stage45-pbr.md)
