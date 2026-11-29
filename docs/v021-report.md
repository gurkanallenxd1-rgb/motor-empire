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

## Son doğrulama

| Paket | Sonuç |
| --- | --- |
| Node.js depo paketi | 166 geçti |
| Linux WebKit mobil emülasyonu | 53 ayrı senaryo geçti. Önceki 2D beklentisini taşıyan galeri senaryosu güncellendikten sonra yeniden geçti. |
| Chromium SwiftShader grafik paketi | 9 ayrı senaryo geçti. Güncellenen galeri ve yeni tamir senaryosu ayrı tekrar çalıştırıldı. |
| Özel küçültülmüş web paketi | Tarayıcıda oluşturulan 10 motosikletlik örnek stok ve KTM incelemesi açıldı. |

Küçültülmüş paket üzerinde 61 saniyelik Linux WebKit oturumunda Düşük profil ile KTM altı kez açıldı. Dikey ve yatay boyutlar değiştirildi, kamera döndürüldü ve her kapanışta WebGL bağlamının bırakıldığı doğrulandı. Hareket ölçümleri 11–36 FPS, düğmeden modele ilk açılış 2.957 ms, tekrar açılışlar 536–1.292 ms. Örnek karelerde 6.102 üçgen, 19 geometri ve iki GPU dokusu görüldü. Kamera hareketi, gölge profili ve yazılımsal grafik ortamı sonuçları etkiler. Bu kısa oturum fiziksel Safari’nin uzun süreli bellek ve ısınma testinin yerine geçmez.

Farklı performans ortamlarına ek olarak tamir tamamlanırken açık olan KTM detayında çizik ve ayna görünümü güncellendi. Pazarlama Merkezi başlığı 320 × 568, 390 × 844 ve 844 × 390 boyutlarında sabit zaman çubuğunun altında doğrulandı. Grafik ve 2D varlık doğrulaması v0.16.1 SHA-256 envanterini kullandı. Geometri ve varyant modüllerinin tek gzip akışı 4.972 bayt. Bu değer model kaynak boyutu ölçümüdür.

## Fiziksel iPhone testi

Özel test alanında **Örnek kaydı aç → Garaj → KTM Motosiklet detayı → 3D İncele** yolunu izle. Önce Düşük profilde döndürme ve iki parmak yakınlaştırmayı, sonra yatay görünümü, tam ekranı ve sıfırlamayı dene. Çiziği ve eksik parçaları kontrol et. Garaja dönüp tamiri başlat ve aktif arıza kalkınca detayın düzeldiğini gör. Orta ve Yüksek profilde 10 bölmeli garajı aç ve dönüş akıcılığını kontrol et. Safari’yi arka plana alıp geri dön, birkaç kez detay açıp kapat. Cihaz modeli, iOS sürümü, profil ve takılma veya yeniden yükleme durumunu not et.
