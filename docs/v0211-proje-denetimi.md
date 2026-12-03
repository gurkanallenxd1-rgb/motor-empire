# MOTOR EMPIRE · v0.21.1 proje denetimi

Denetim tabanı `main@196908c` ve `feature/motor-empire-v0-21-1-graphics@b45e9aa`. GitHub’da erişilebilen 45 dal, 201 commit ve 43 PR tarandı. Grafik dalı main’in 36 commit ilerisindeydi. Grup 17 GitHub’da kayıtlı ve özel iPhone test sitesinin 15. sürümünde yayımlanmıştı. Grup 16 fiziksel iPhone görsel onayı kayıtlı. Grup 17 ve sonraki değişikliklerin fiziksel iPhone onayı ayrı bekleniyor.

## Grafik

101 model ve 519 yıl WebKit’te açıldı. 461 pilot yıl ve özgün KTM 1390 kapsamı 462/519. Geri kalan 44 yıl 320 × 248 atlas, 13 yıl 480 × 400 eski bağımsız çizim kullanıyor. 139 pilot çizim, 21 atlas hücresi, altı eski çizim ve KTM 1390 olmak üzere 167 görünüm karşılaştırıldı. [519 satırlık envanter](v0211-grafik-envanteri-519.csv)

- Yüksek. KTM Duke 250, 125, 790, 890, 990 ve 1290’ın işaretlenen çizimleri üretici görseliyle yeniden karşılaştırılmalı. Bluebird 125 2022 çiziminin referansı 50 cc. Mevcut 462 eşleştirme bu aşamada korunur.
- Yüksek. KTM 1390 maskesine geçici 404 verildiğinde aynı oturumda görsel toparlanmadı. Classic 350 2024 geçici hatada atlası kullandı. Boş ve düşük nitelikli sonuçların önbellekte kalması incelenmeli.
- Orta. Freccia 150, Mondial UAG ve bazı CFMoto kaynaklarının yönü veya profili referansla farklı. NS 200 2024 maske örneğinde birincil renk alanı 1.297 piksel. Genel ekran 519 yılı tek listede göstermiyor ve boş onay kaydından dolayı 0 doğrulanmış kasa bildiriyor.
- Plan. Katalogdan türetilen 519 satır, güncel çizim, önceki yıl, KTM referansı, 1:1 görüntü, maske, kasa kaynağı ve fiili düşüş durumu. Marka, yıl ve görsel yoluna göre filtre, görünür alanda tembel yükleme.

## Oyun sistemleri

Ekonomi, ticaret, pazarlık, ekspertiz, tamir, sigorta, nakliye, personel, otomasyon, reklam, rakipler, şubeler ve finans mevcut. 171 Node testi geçti. İstanbul ve Çanakkale otomasyonlu denemesi 0, 7, 30, 90, 365. günlerde main ile tam kayıt ve rakip karmalarında eşleşti. Tarihsel reklam denemesinde reklamlı işletme 1.000. günde 7,60 milyon TL geride kaldı. PR #42’de atfedilen reklam getirisini açıklayan ayrı arayüz düzeltmesi var.

## Mobil ve kayıt

Linux WebKit 27.2 iPhone 13 profilinde 519 görsel çözümlemesi yerel yönlendirmeyle p95 61 ms, en yüksek 126 ms. 40 bölmeli sentetik sürükleme yaklaşık iki saniyede 25 sahne çizimi ve p95 118 ms kare aralığı üretti. İzole tarayıcı stresinde 40 çizim tutulunca toplam süreç RSS 264 MiB’den 508 MiB’ye çıktı. Bunlar cihaz veya ağ ölçümü değildir.

v1–v8 taşıma, v9 JSON ve gzip, sekme kilidi ve 60 günlük çevrimdışı sınır kapsandı. Kota veya bozuk gzip durumunda son değer korundu. WebKit yapay kota testi yaklaşık 5 MiB, tarihsel 1.000 günlük ağır kayıtlar 6,55–6,71 MB. Denetim tabanında dosyadan içe aktarma yoktu. Fiziksel Safari kota, bellek ve uzun oturum testi açıktı.

## Devir ve yayın engelleri

README eski deneme bağlantısını ve 115 görünümü öne çıkarıyor. PROJECT_STATE güncel 462 kapsamının yanında eski grafik sürümü, temel commit ve görev özetini taşıyor. CHANGELOG ve ROADMAP tarihsel sürüm, main ve özel yayın sınırlarını daha açık ayırmalı. AGENTS çalıştırma kılavuzu tarayıcı sürüm ayrımını ve yayın geri dönüşünü sabitlemiyor. Git etiketi bulunmadı. PR #42 açık taslak ve 3D prototip; grafik dalına dahil değil.

Kritik veri silinmesi veya çekirdek regresyon tekrarlanmadı. Sıra: uzun kayıt ve kurtarma, geçici görsel hatası, kasa doğrulaması, genel karşılaştırma, fiziksel mobil profil ve devir belgeleri. Lisanslı 3D motosikletler, ek 3D garaj seviyeleri, çevrim içi hesaplar ve bulut kayıtları ayrı yol haritasında.
