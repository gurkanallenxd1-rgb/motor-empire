# MOTOR EMPIRE v0.21.1 · Grafik entegrasyonu

İncelemedeki `0.21.1-tr-4` devamı beş yeni çizimle 12 model yılını daha kapsar. Eski kapsam 282 yeni çizim + özgün KTM (283 onaylı) iken 294 yeni çizim + KTM (295/519) oldu. Garaj, ilan ve satış akışlarında yeni çizim 294/519; Piyasa Analizi’nde 294/518 model yılına atanır. Önceki eşleştirmeler ve ekonomi/kayıt kuralları korunur. Ayrıntılar, test durumu ve görsel onay bağlantısı [Grup 7 raporunda](v0211-2d-grup-07.md).

v0.21.1, yeni çizimi aynı modelin belgelenmiş kasa aralığında kullanır. Bir yıla ait onaylanmış çizim önceliklidir. Aralıkta birden fazla onaylanmış çizim bulunursa eşleştirme yalnızca tam yıl için geçerlidir. Boya, aracın kendi katalog yılı ve kayıtlı renk değerleriyle uygulanır.

| Ekran | v0.21 yeni çizim | v0.21.1 yeni çizim |
| --- | ---: | ---: |
| Garaj, ilan kartı ve detayı, motosiklet detayı ve görüşme | 114 / 519 (%21,97) | 163 / 519 (%31,41) |
| Piyasa Analizi | 0 / 518 (%0) | 163 / 518 (%31,47) |
| Satış bildirimi ve bildirim geçmişi | 0 / 519 (%0) | 163 / 519 (%31,41) |

KTM 1390 Super Duke R 2024, özgün çizimini koruyan özel etkinlik aracıdır. Piyasa Analizi bu aracı listelemez. Galeri Profili ve Müşteriler sekmesi motosiklet çizimi göstermez. Özgün KTM dahil onaylı görsel kapsaması 115 / 519’dan (%22,16) 164 / 519’a (%31,60) çıktı. [Kalan 355 yılın kasa envanteri](v0211-kasa-envanteri.md)

## Yayın ve önbellek

v0.21.1 HTML’den başlayan grafik modülü zinciri ve pilot WebP istekleri aynı `?v=0.21.1` sürümünü kullanır. Bu adresler, yeni sayfa açıldığında önceki sürümün önbelleğe alınmış grafik modülleriyle karışmasını önler. GitHub Pages kök HTML’sinin HTTP önbellek süresi yayıncı tarafından belirlenir. Açık eski bir sekme kendi sürümünde çalışmayı sürdürür. Yeni kök belge için `?v=0.21.1` adresi de kullanılabilir. Başlık aktif sürümü gösterir.

## Korunan dosyalar

114 onaylı çizim, boya maskeleri ve KTM 1390’ın özgün ikilisi aynı dosyalardır. Değişiklik ekranların çizici seçimi ve grafik eşleştirmeleriyle sınırlıdır. Katalog, kayıt şeması ve ekonomi kuralları önceki revizyonla aynı.

## Test

- Önceki `0.21.1-tr-3` ölçümünde Node.js paketi 170/170, mobil WebKit regresyonu 55/55 geçti. Sonraki grup 7 revizyonunun güncel durumu aşağıdaki raporda kayıtlıdır.
- 519 model yılı mobil WebKit’te garaj ekspertiz kartı, ilan kartı, ilan detayı, motosiklet detayı, satıcı görüşmesi ve satış bildirimi geçmişinde ortak çizicinin çıktısıyla karşılaştırıldı. Piyasa Analizi’nde seçilebilir 518 yıl test edildi. Galeri Profili’nin görsel içermeyen akışı da açıldı. Matris 13 grupta tamamlandı.
- Yayın paketindeki 519 yıl ayrıca ortak çizici ve eski çiziciyle açıldı. 163 yeni eşleştirmenin çıktısı eskisinden ayrıştı. 355 eski görünüm ve KTM’nin özgün görünümü eşleşti.
- 30, 90 ve 365 günlük ekonomi simülasyonlarının JSON çıktıları v0.21 ile bayt düzeyinde eşleşti.
- WebKit’te 600 saniyelik HTTP önbelleğiyle aynı tarayıcı oturumunda v0.21 ve ardından sürümlü v0.21.1 girişini açtım. Piyasa Analizi’nde Yamaha R25 2020 eski atlas yerine 2019 kasa WebP dosyasını yükledi.
- Tam oyun paketi özel bir kökende kendi tarayıcı kaydını kullanır. [iPhone test sitesi](https://motor-empire-v0211-iphone.affablerosemary16.chatgpt.site)
