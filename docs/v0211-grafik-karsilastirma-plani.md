# v0.21.1 · 519 model yıllık grafik karşılaştırma ve kasa denetimi planı

## 1. Envanter ve sayaç

Mevcut `visual-audit.html?dev=1` sayfasına genel model yılı görünümü ekle. Oyun kataloğundan 101 modelin 519 yılını model kimliği ve yıl ile üret. Etkinlik aracı KTM 1390 da listede yer alır. Oyunla aynı grafik çözümleyicisini kullan. Beklenen kaynak çeşidi, kaynak çizim yılı, yol, boyut ve çalışma sırasında yüklenen varlık ayrı alanlar olsun. [Denetim tabanı](v0211-grafik-envanteri-519.csv)

Başlangıç sayacı 461 pilot, bir özgün KTM, 44 eski atlas ve 13 eski bağımsız çizim gösterir. Eşleştirme kapsamı 462/519, eski yol 57/519. Üretici kaynağıyla kasa doğrulaması ve görsel kalite kararı ayrı izlenir. Eski ve yeni sayaçlar model seçimine göre değişen bir örneklemden hesaplanmaz.

## 2. Karşılaştırma ekranı

- Marka, model, yıl aralığı, görsel yolu ve denetim durumuna göre filtrele. Seçili yılın bağlantısı yeniden açılabilsin.
- Seçili yılın planlanan ve yüklenen çizimi, önceki katalog yılı ve sabit KTM 1390 referansı aynı zemin ve ölçekle görülebilsin. İlk katalog yılı için önceki yıl alanı boş bırakılır.
- Gerçek boyutta yakınlaştırma ve iki katalog rengiyle maske incelemesi sun. Boya, mekanik parçalar ve alfa sınırı ayrı gözlemlenebilsin.
- Geçici hata, geri dönüş varlığı, yeniden deneme ve toparlanma durumlarını görünür kıl. 519 tuvali aynı anda belleğe alma. Liste satırları görsel indirmeden gezinilebilir olsun, yalnızca seçilen ve görünür karşılaştırmalar yüklensin.

## 3. Kasa doğruluğu denetimi

Önce 57 eski yılı ve denetimde işaretlenen Duke kaynaklarını, Bluebird 125 2022’yi ve perspektif farkı görülen çizimleri incele. Ardından kalan pilotları kaynak çizim bazında grupla. Ortak çizimleri tek görsel üzerinden incele ve her model yılına uygulanabilirliği ayrı doğrula.

Grup 13 politikasını kullan. Üreticinin uluslararası model yılı, kasa ve donanım belgeleri yeterlidir. Motor hacmi, pazar varyantı veya yıl içi donanım geçişi görünümü değiştiriyorsa bu farkı açıkça kaydet. Kaynak yetersizse eşleştirmeyi doğrulanmış sayma. Far, grenaj, şasi, motor, egzoz, jant, perspektif ve boya maskesi için kaynak bağlantısını ve gözlenen farkı yaz. Her yıl için kasa durumu ve çizim kalitesi ayrı kaydedilir. Kasa durumları doğrulandı, uyumsuzluk bulundu veya kanıt eksik olabilir.

## 4. Kabul ve teslim

- 519 benzersiz satır, 101 model, 462/57 dağılımı ve Grup 17 dahil mevcut ekran bağlantılarının korunması otomatik testle doğrulanır.
- Geçici 404, eski görsele düşme ve özgün çizime toparlanma aynı satırda doğru görünür. Yanlış boyutlu veya eksik maske ayrı bulgu üretir.
- Mobil WebKit’te arama, yıl seçimi, karşılaştırma, renk değişimi ve görünür alan yükleme test edilir. Fiziksel iPhone’da kaydırma ve karşılaştırma bellek davranışı ayrıca kontrol edilir.
- 519 yıllık sonuç listesi, kaynak bağlantıları ve düzeltme adaylarının önceliği teslim edilir. Yeniden çizim ve eşleştirme değişiklikleri denetim kararından sonra ayrı onaya sunulur.
