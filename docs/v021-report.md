# v0.21 3D Motosiklet ve Grafik Güncellemesi

Temel v0.20, `6f4d189` ve PR #41. Fabrika mesh’i için açık Git deposu ve web üzerinden ham dosya dağıtım hakkı doğrulanmadı. Bu nedenle KTM 1390 prototipi için özgün geometri üretildi. İlk ölçümde 5.814 üçgen, 19 geometri ve üç GPU dokusu gözlendi. Yazılımsal WebGL’de ilk modelin yüklenmesi 1.272 ms ve dokunma hareketinde 2 FPS olarak ölçüldü. Bu FPS fiziksel cihaz performansını temsil etmez. İlk görüntü ve kaynak bütçesi temel alınarak diğer dokuz temsili varyant eklendi. [Lisans ve kaynaklar](../ASSET_LICENSES.md)

| Model | Geometri yılı |
| --- | ---: |
| KTM 1390 Super Duke R | 2024 |
| Yamaha R1 | 2024 |
| Yamaha MT-07 | 2025 |
| Yamaha MT-09 | 2024 |
| Kawasaki Ninja H2 | 2024 |
| Kawasaki Z900 | 2025 |
| BMW S1000RR | 2024 |
| Honda CBR1000RR-R | 2023 |
| Honda PCX 125 | 2025 |
| Suzuki Hayabusa | 2024 |

## Tasarım ve sınırlar

- Geometriler proje içinde üretildi. Katalog dışı yıllar, üretici doğruluğu ve gerçek CAD ölçüleri kapsam dışında. 98 özgün katalog dosyası korunur.
- Detay inceleme 3D garajdan bağımsız açılabilir. Ön, yan, arka ve sıfırlama kontrolleri var. Tam ekran bir Safari uyumlu uygulama içi görünüm. Garaj 3D prototipi mevcut 10 bölmeyle sınırlı.
- Ağda ayrı motosiklet mesh dosyası veya bitmap doku taşınmaz. Yerel geometri modülü gerektiğinde açılır, parça grupları indeksli tamponlara birleştirilir, aynı motosikletin eş geometri ve malzemeleri referans sayımıyla paylaşılır. Uzak mesafede mevcut 2D görsel kullanılır. WebGL sorunu 2D görsele döner.
- Çizik veya depo hasarı, ayna, sinyal ve manet kaydı yüzey veya parça görünümünü değiştirir. Tamirle aktif arıza kalkınca görünüm düzelir. Far için parça eşleme altyapısı var. v0.20 kayıt şemasında ayrı bir far arızası kodu bulunmadığından kırık far üretmek için başka bir hasar kullanmadık. İlanlarda yalnızca görünür veya ekspertizle doğrulanmış arıza bilgisi çizilir.
- Pazarlama Merkezi sabit saat çubuğunun gerçek yüksekliğini kaydırma payına ekler. Reklam oranı atfedilen getiri diye gösterilir. Reklamın neden olduğu ek kâr, karşılaştırma deneyi olmadan hesaplanmaz. Mevcut reklam ve ekonomi kodları korunur. [v0.20 karşılaştırması](v020-report.md)

Fiziksel iPhone testi yapılmadı. Gerçek cihazda uzun süreli bellek kullanımı, ısınma ve FPS doğrulaması açık.

## Ölçüm ve görüntüler

- [KTM 1390 ön çapraz](v021-ktm-ilk.png)
- [KTM 1390 yan açı](v021-ktm-yan.png)

Son Chromium iPhone boyutu örneğinde KTM görünür çizimi 5.898 üçgen, 19 geometri ve üç GPU dokusuydu. Açılış ölçümü dokunmadan modelin eklenmesine 3.114 ms sürdü. Tam ekran dokunma ölçümünde 1 FPS görüldü. Bu koşu SwiftShader yazılımsal WebGL ve paralel test yükü altındaydı. Akıcı fiziksel iPhone performansı bu ölçümden çıkarılamaz.

On varyantın indeks, konum ve normal tamponları model başına 165.720–208.632 bayt ve 5.544–6.676 üçgen. Bunlar CPU geometri tamponlarıdır. Tarayıcının toplam bellek veya GPU belleği ölçümü değildir. Referans sayımı testi aynı model ve boyadaki iki örneğin kaynakları paylaştığını ve son örnek kapandığında kaynakların bırakıldığını doğruladı.

## Reklam ölçümünün yorumu

Önceki 1.000 günlük örnekte 600.000 TL reklam gideri ve yaklaşık 26,90 milyon TL atfedilen net katkı vardı. Bu iki değerin oranı yüksek görünür. Reklamlı oyunun net varlığı eşit başlangıçlı reklamsız oyundan 7,60 milyon TL daha düşüktü. 3D sürümde hesap motoru korunuyor. Arayüz oranı atfedilen getiri olarak adlandırıyor ve gerçek ek kârı ölçülmedi olarak gösteriyor.
