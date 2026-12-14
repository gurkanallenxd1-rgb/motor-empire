# MOTOR EMPIRE v0.24 cihaz testi

Temel sürüm `e8276e1`. RKS için `ca4d0c9` değişikliğinin yalnızca katalog, görsel, hasar ve ilgili test parçaları aktarıldı. Önceki 519 model yılının varlıkları sabit kaldı. Sarı RKS için fabrika WebP'si doğrudan gösterilir. Diğer boyalarda maske kullanılır.

## Kayıt geçişi

1. Kayıt kilidi altında eski veriyi çöz. Model dizilerindeki eski fiyat, arz, bölge ve geçmiş sırasını koru. RKS için önceki günlere fiyat uydurma.
2. Sipariş, stok, takılı parça ve devam eden işi UID üzerinden birleştir. İade için ürün kodu, ad ve ödenen tutarı denetle. Bekleyen siparişte şube, gün ve kargoyu da eşleştir. Satışlar önceki alım kanıtlarını tüketir. Ücretsiz stok, satılmış ürün ve kanıtsız harcamalar kredi oluşturmaz.
3. Eski defterde sipariş kalemi ürün ve kargonun tek toplamıdır. Bu tutarı bir kez öde. İptal edilen işin doğrulanmış işçiliğini bir kez öde. Geçmişte tamamlanmış işçilik geri ödenmez. İade tutarını ciroya ekleme. Kanıtlanan maliyetleri motosikletin harcamasından düş. Devam eden işten önceki aşamaya dön.
4. IndexedDB kullanıldığında eski ham kayıt `motor-empire-clock/lock/pre-v024` ve yeni kayıt aynı işlemde yazılır. Arşivli ödemeler için parçalar tek tek doğrulanır. Yalnızca localStorage varsa önce `motor-empire.v9.pre-v024` yazılır. Kota veya arşiv hatasında kayıt üzerine yazılmaz.
5. Yeni kayıttaki `cleanupV024` toplamı, ürün ve işçilik adetlerini, doğrulanamayan kalem sayısını tutar. Mükerrer işlem kontrolü için ikinci açılışta bakiye ve kredi sayısını karşılaştır.

Eski defter satırlarında parça UID'si yoktur. Aynı ürün için farklı tutarlı birden çok olası fiş kalırsa otomatik ödeme yapılmaz. İlk yedek ve ham defter korunur. Gerçek oyuncu kayıtlarına uzaktan erişilmedi. Test sitesi farklı bir origin kullandığı için ana oyunun yerel kaydını görmez.

## Garaj ve mobil

Aynı anda en fazla iki arka plan tuvali tutulur. Beş milyon piksellik RGBA tuval varsayımıyla üst sınır yaklaşık 80 MB'tan 40 MB'a iner. Bu, toplam cihaz RAM ölçümü değildir. Atölye ve platform resimleri için sınırlar iki ve dört dosyadır. Eski zemine ait geç yükleme geçerli tuvale uygulanmaz. Başlangıçta kritik ES modülleri erken istenir. Mobil WebKit emülasyonu fiziksel Safari takılmasının giderildiğini tek başına kanıtlamaz.

## Gemini v0.25 ile entegrasyon

Müşteri, teklif ve ticaret kuralları değiştirilmedi. Özellikle `game.mjs` içindeki içe aktarımlar ve kayıt doğrulama öncesi geçişi koru. `finance.mjs` ve `save-archive.mjs` iade sınıflandırmasını birlikte kullanır. `economy.mjs` eski gözlemi olmayan RKS'yi fiyat hareketlerinden çıkarır. `time-store.mjs` aynı kayıt kilidinde yedekleme yapar. `index.html`, katalog, testler ve proje belgelerinde satır çakışmaları olabilir. Gemini dalıyla gerçek birleşim denenmedi.

## Doğrulama

- Ana dalın gerçek `newGame()` kaydıyla karşılaştırmada piyasa dizileri dışında tüm alanlar aynı kaldı. Eski fiyatlar model kimliğine göre eşleşti. 519 model yılı için kaynak listeleri ve 1.068 renk tanımı aynı kaldı. Mevcut WebP dosyalarına yazılmadı.
- `node tests/economy-v024.mjs` 100, 1.000 ve 10.000 günde 510 benzersiz ilan, pozitif fiyatlar ve sıkıştırma sonrası aynı piyasa durumunu doğruladı. Bu test fabrika, şube veya oyuncu satışları üretmez.
- `node tests/economy-simulation.mjs` 30, 90 ve 365 günde sırasıyla 9, 32 ve 127 satış üretti. Üç noktada da kasa mutabakat farkı sıfırdı.
- Yayın paketiyle 390×844 boyutunda orijinal sarı görsel, IndexedDB yedeği ve ikinci açılışta tek ödeme hem WebKit hem Chromium üzerinde geçti. Yüklü çalışma ortamında örnek açılış süreleri 2.475 ms ve 2.047 ms oldu. Karşılaştırmalı hızlanma veya fiziksel cihaz sonucu çıkarılamaz.
- 40 araçlık garajda ilk ölçüm resimler gelmeden başladı. Test artık yükleme kuyruğunun boşalmasını bekliyor. 3D seçim testi sabit eski kamera konumu yerine kullanılan kamera ayarlarını okuyor. Her ikisi de iki tarayıcıda tekrar geçti.

### Son test sonuçları

`node --test --test-isolation=none` ile 193/193 test geçti. Yayın paketi 2/2 geçti. İlk tam tarayıcı koşusunda 107 senaryodan WebKit'te 100, Chromium'da 101 tanesi geçti. Katalog ve bölge sayıları, garajın yüklenme anı ve kamera konumu düzeltildikten sonra başarısız senaryoların tamamı iki tarayıcıda hedefli olarak yeniden çalıştırıldı ve geçti. 520 model yılı ve 1.071 renk seçeneği yüklendi. 1.528 model-parça eşleşmesinde hasar sınırı ve şiddeti kontrol edildi. İlk koşuya sonradan eklenen cihaz kayıt testi de iki tarayıcıda geçti. Nihai paketin dosyaları özel test sitesiyle birebir eşleşti.

`node tests/save-v10-benchmark.mjs 0 10000` ile üç şube otomatik yönetildi. Test RKS eklenmiş temel sürümde başlatıldı. Nihai kodla 10.000 günlük disk kaydı ve 333 arşiv parçası tekrar okundu. 101.903 satış kimliği ve 86 stok motosikleti benzersizdi. Depolama tahmini aktif sıkıştırılmış kayıt, son sağlam kopya ve arşiv toplamıdır. Tarayıcı ek yükü ve varsa geçiş yedeği ayrıca yer kaplar.

| Gün | Satış | Etkin kayıt (bayt) | Tahmini toplam (bayt) |
|---|---:|---:|---:|
| 100 | 773 | 888405 | 1782123 |
| 1.000 | 10585 | 2111733 | 7156518 |
| 5.000 | 51827 | 2778033 | 21547216 |
| 10.000 | 101903 | 3477077 | 39076039 |

## Fiziksel iPhone Safari ön testi

12 Aralık 2026’da proje sahibi, `814b66e` sürümünü fiziksel iPhone’da Safari ile ön testten geçirdi ve kontrol ettiği tüm özelliklerin sorunsuz çalıştığını bildirdi. Onay, kontrol edilen özelliklerle sınırlıdır. Ana dala birleştirme için nihai onay bekleniyor.
