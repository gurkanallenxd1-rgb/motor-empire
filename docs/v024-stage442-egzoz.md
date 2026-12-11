# v0.24 Aşama 4.4.2 · Egzoz yerleşimi

Aşama 4.4.1’de stok susturucu alanı art arda yansıtılan jant örnekleriyle dolduruluyordu. Sonraki örnekler, daha önce tamamlanan kenarların üstüne yazabiliyordu. Full System aynı bağlantı borusunu kısa bir eğriyle uzatıyordu. Garaj önbelleğinde sistem türü ve malzeme çizim anahtarına dahil değildi.

Jant örnekleri artık kasa maskesi içinde ayrı ve sabit bir bileşim olarak hazırlanıyor. İlk geçerli doku öncelikli. Askı noktaları ve 2011 CBR250R’nin öndeki ayaklık sınırı kaynak çizimden izlendi. Kaynak sprite’ın egzoz tarafından örtülen pikselleri görünür doku örneklerinden tamamlanıyor. Bu örtülü pikseller için bağımsız bir fabrika katmanı bulunmuyor.

Full System kasa bazında görünür manifold ve toplayıcı güzergâhını çiziyor. Grenajın örttüğü kısımlar kapalı kalıyor. Karbon örgü, titanyum mat soğuk ton, paslanmaz çelik fırçalı parlaklık kullanıyor. Altı kasa için susturucu ve kelepçe, çıkış ucu ve bağlantı borusu ile manifold yakın planları fabrika ve modifiye görünümünde aynı kaynak koordinatlarını kullanıyor.

WebKit ve Chromium’da sekizer odaklı test geçti. 375×812 ve 390×844 mobil görünümü, tablet ve masaüstünde taşma, altı kasanın üç yakın planı, Full System maskesi, malzeme farkları ve fabrika görünümüne dönüş doğrulandı. Garaj, detay ve atölye 320×568, 390×844 ve 844×390 boyutlarında piksel olarak eşleşti. 35 Node.js denetimi geçti. Önce/sonra görüntüleri d191030 ve bu dalın WebKit çıktılarından alındı. Fiziksel iPhone ekran görüntüleri bu oturumda görünmedi. Fiziksel Safari görsel onayı açık.
