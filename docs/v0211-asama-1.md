# v0.21.1 · Kalite ve güvenlik, Aşama 1

## Kayıt

Oyun, v9 JSON ve gzip biçimlerini ve v1–v8 taşıma yollarını korur. Normal otomatik kayıt aynı localStorage anahtarında sürer. Sıkıştırma denemesinden sonra yerel kota aşılıyorsa yeni tam kayıt IndexedDB’de bir işlemle yazılır. Oyun sonraki açılışlarda ve dışa aktarmada IndexedDB’deki son kaydı okur. Başarılı geçiş önceki localStorage değerini silmez. İki depolama alanı da yazımı reddederse ilerleme durur ve son sağlam kayıt dışa aktarılabilir.

Ayarlar’da manuel dışa aktarma ve dosyadan içe aktarma var. Dosya boyutu, gzip açılımı, sürüm, mevcut kayıt kuralları ve iç içe geçmiş temel piyasa/rakip alanları doğrulanır. Bozuk veya desteklenmeyen dosyalar yazım aşamasına ulaşmaz. Geçerli dosyada oyun günü, nakit ve şube sayısı gösterilir ve değişiklik için ayrı onay alınır. İçe aktarmada kasa, stok, şubeler, personel ve oyun zamanı korunur. Duvar saati içe aktarma anından başlar.

## Görseller

Başarısız kaynak vaatleri ve boş çözümlemeler önbellekten çıkarılır. Geçici alt kalite görseli gösterilebilir ve başarılı kaynak daha sonra onun yerini alır. Etkin istemciler 350 ms, 1 s ve 2,5 s aralıklarla en fazla üç kez yeniden dener. Garajın ilk yükleme sırası ve eşzamanlı istek sınırı korunur. Görsel dosyaları ve 462 model yılı eşleştirmesi korunur. Grup 18 ve ayrı 3D geliştirme çalışması duraklatılmış durumda.

## Yayın

Özel iPhone test sitesi 17. sürüme güncellendi. Kaynak revizyonu `ca31706`. [Tam oyun](https://motor-empire-v0211-iphone.affablerosemary16.chatgpt.site/?v=0.21.1-tr-15.1) · [Grup 17 karşılaştırması](https://motor-empire-v0211-iphone.affablerosemary16.chatgpt.site/visual-audit.html?dev=1&group=17&v=0.21.1-tr-15.1)

## Açık riskler

- IndexedDB de işletim sistemi, tarayıcı kotası veya site verisi temizliği nedeniyle kullanılamayabilir. Fiziksel iPhone Safari'de dosya seçimi, indirme, kota, uzun oturum ve bellek baskısı bu aşamada ölçülmedi.
- IndexedDB’ye geçen kayıt eski web sürümlerinde açılamayabilir. Dağıtım geri alınmadan veya site kökeni değiştirilmeden önce güncel kayıt dosyası alınmalı. Kayıtlar tarayıcı kökenine bağlı.
- Hata tekrarı kalıcı eksik varlıkları onarmaz. Kasa doğruluğu, perspektif, pilot kapsamı ve 519 yıllık genel denetim ekranı [denetim raporunda](v0211-proje-denetimi.md) açık.
