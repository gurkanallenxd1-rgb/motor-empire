# v0.24 Aşama 4.4 · Egzoz görsel gerçekçiliği

CBR250R 2011 üzerindeki H.194.DE, GPR’nin motosiklet üzerindeki montaj fotoğrafına ve yakın plan ürün fotoğrafına göre çizildi. Silindirin ekseni ile konik uçlar arka tekerin perspektifine, kavisli bağlantı borusu ise grenaj altındaki birleşim noktasına göre yerleştirildi. Çıkış ağzı, kaynak halkaları, askı kelepçesi ve bağlantı yayı ayrı çiziliyor. Paslanmaz çelikte fırça çizgileri, karbonda örgü deseni, titanyumda mat ton ve ısı renkleri kullanılıyor. [Montaj fotoğrafı](https://s3-eu-west-1.amazonaws.com/media.gpr.it/app/CBR250DE.1.jpg) · [Ürün fotoğrafı](https://www.gpr.it/images/deeptone_low.jpg)

MT-25 2024, R25 2024, KTM 1390 Super Duke R 2024, Z900 2020 kasası (2024 dahil) ve CBR250R 2011/2014 için altı ayrı montaj geometrisi ve stok susturucu maskesi var. Maske altında kalan jant ve lastik dokusu aynı görselin açıkta kalan piksellerinden, salıncak ise kasa bazında çizilen silüetten tamamlanıyor. Garaj, detay ve Modifiye Atölyesi 640×480 kaynak koordinatlarında aynı çizim işlevini kullanıyor. Egzoz çıkarıldığında fabrika sprite’ı geri geliyor.

Özel oyun paketindeki `_private/mod-preview.html` sayfası fabrika ve modifiye görünümünü yan yana gösteriyor. Sayfanın altındaki yakın planlar aynı parçaları `ff40a75` (4.3) ve 4.4 sürümlerinde karşılaştırıyor. Son fiziksel iPhone ekran görüntüleri oturumda mevcut değildi. Başlangıç görseli olarak `ff40a75` sürümünün tarayıcı çıktısı kullanıldı. Fiziksel iPhone görsel onayı açık.

## Doğrulama

- Node.js regresyonunda 195 test ve paket denetiminde 2 test geçti. 30, 90 ve 365 günlük ekonomi simülasyonu `ff40a75` ile aynı çıktıyı üretti.
- Odaklı WebKit ve Chromium testleri 320×568, 390×844 ve 844×390 boyutlarında garaj, detay ve atölyenin aynı sprite’ı kullandığını piksel düzeyinde doğruladı. Dar görünümde altı kasa modifiye edildi ve egzoz söküldüğünde fabrika pikselleri geri geldi.
- 40 bölmeli garajın WebKit testinde aynı `3 !== 2` sonucu hem temel commit’te hem bu dalda alındı.
