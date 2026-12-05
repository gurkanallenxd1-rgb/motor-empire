# v0.21.1 · Kalite ve güvenlik, Aşama 1

## Kayıt

Oyun, v9 JSON ve gzip biçimlerini ve v1–v8 taşıma yollarını korur. Normal otomatik kayıt aynı localStorage anahtarında sürer. Sıkıştırma denemesinden sonra yerel kota aşılıyorsa yeni tam kayıt IndexedDB’de bir işlemle yazılır. Oyun sonraki açılışlarda ve dışa aktarmada IndexedDB’deki son kaydı okur. Başarılı geçiş önceki localStorage değerini silmez. İki depolama alanı da yazımı reddederse ilerleme durur ve son sağlam kayıt dışa aktarılabilir.

Ayarlar’da manuel dışa aktarma ve dosyadan içe aktarma var. Dosya boyutu, gzip açılımı, sürüm, mevcut kayıt kuralları ve iç içe geçmiş temel piyasa/rakip alanları doğrulanır. Bozuk veya desteklenmeyen dosyalar yazım aşamasına ulaşmaz. Geçerli dosyada oyun günü, nakit ve şube sayısı gösterilir ve değişiklik için ayrı onay alınır. İçe aktarmada kasa, stok, şubeler, personel ve oyun zamanı korunur. Duvar saati içe aktarma anından başlar.

## Görseller

Başarısız kaynak vaatleri ve boş çözümlemeler önbellekten çıkarılır. Geçici alt kalite görseli gösterilebilir ve başarılı kaynak daha sonra onun yerini alır. Etkin istemciler 350 ms, 1 s ve 2,5 s aralıklarla en fazla üç kez yeniden dener. Garajın ilk yükleme sırası ve eşzamanlı istek sınırı korunur. Görsel dosyaları ve 462 model yılı eşleştirmesi korunur. Grup 18 ve ayrı 3D geliştirme çalışması duraklatılmış durumda.

## Doğrulama

- 171 Node ve 20 grafik testi geçti. Node grafik varlığı ve katalog değişmezliği denetiminde yalnızca bu görevin değiştirdiği çizim yükleyicisi kaynak kodu geçmiş karma karşılaştırmasının dışında bırakıldı. Asset ve katalog karmaları korundu.
- WebKit 27.2 iPhone profiliyle 69 genel test ve 13 katalog partisi geçti. Tüm 519 yıl için oyun ekranları arasında görsel tutarlılık doğrulandı. Yayın paketinde ayrıca sekiz Aşama 1 testi geçti.
- WebKit’te gerçek localStorage kotası dolduruldu ve IndexedDB’ye geçiş doğrulandı. IndexedDB yazma hatası da uygulandığında bir önceki sağlam sürüm aynı baytlarla indirildi. Web Locks kapatılarak iki sekmede yapılan paralel işlemler aynı IndexedDB kaydında sırayla yer aldı.
- Bozuk gzip ve desteklenmeyen dosya sürümü mevcut kaydı değiştirmedi. Geçerli dosya açık onaydan sonra yüklendi. v8 dosyanın geçişi Node testinde doğrulandı.
- Classic 350 maskesine geçici 404 verilerek garaj, ilan, detay, Piyasa Analizi ve bildirimde toparlanma doğrulandı. KTM 1390 maskesinde ilk yükleme başarısız oldu ve aynı oturumdaki yeniden deneme özgün görseli getirdi.

| İlerleme | Kasa | Şube / personel / stok | Satış | Sıkıştırılmış kayıt |
| ---: | ---: | --- | ---: | ---: |
| 365 gün | 17.858.975 TL | 2 / 8 / 7 | 355 | 1.638.725 bayt |
| 1.000 gün | 43.656.014 TL | 2 / 8 / 7 | 1.000 | 2.090.121 bayt |
| 2.000 gün | 87.921.836 TL | 2 / 8 / 7 | 2.084 | 2.777.509 bayt |

İki şubeli stres koşusunda her kontrol noktasında yerel kota hatası sentetik olarak zorlandı. IndexedDB yolundan yeniden açma ve dışa aktarma, önceki yerel değeri korudu. Gerçek kota deneyi ayrı WebKit senaryosunda yapıldı. İçe aktarmanın ek iç içe alan kontrolleriyle yeniden çalıştırılan son sürüm üç kontrol noktasında da aynı çıktıyı verdi.

## Yayın

Özel iPhone test sitesi 17. sürüme güncellendi. Kaynak revizyonu `ca31706`. [Tam oyun](https://motor-empire-v0211-iphone.affablerosemary16.chatgpt.site/?v=0.21.1-tr-15.1) · [Grup 17 karşılaştırması](https://motor-empire-v0211-iphone.affablerosemary16.chatgpt.site/visual-audit.html?dev=1&group=17&v=0.21.1-tr-15.1)

## Fiziksel iPhone kullanıcı testi

Kullanıcı aşağıdaki sonuçları fiziksel bir iPhone üzerinde bildirdi.

- Oyun kapatılıp yeniden açıldığında kayıt korundu.
- Kayıt dosyası başarıyla dışa aktarıldı.
- Dışa aktarılan v9 kayıt dosyası tekrar içe aktarıldı.
- İçe aktarımdan sonra oyun verileri yedekteki duruma döndü.

## Açık riskler

- IndexedDB de işletim sistemi, tarayıcı kotası veya site verisi temizliği nedeniyle kullanılamayabilir. Fiziksel iPhone’da depolama kotası ve IndexedDB’ye geçiş, uzun oturum ve bellek baskısı ölçülmedi.
- IndexedDB’ye geçen kayıt eski web sürümlerinde açılamayabilir. Dağıtım geri alınmadan veya site kökeni değiştirilmeden önce güncel kayıt dosyası alınmalı. Kayıtlar tarayıcı kökenine bağlı.
- Hata tekrarı kalıcı eksik varlıkları onarmaz. Kasa doğruluğu, perspektif, pilot kapsamı ve 519 yıllık genel denetim ekranı [denetim raporunda](v0211-proje-denetimi.md) açık.
