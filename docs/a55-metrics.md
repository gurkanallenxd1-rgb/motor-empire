# MOTOR EMPIRE v0.26 · A5.5 ölçüm raporu

## Ölçüm sınırları

Tüm kayıtlar sentetik. Ölçümler geliştirme sürecinde, ayrı koşularda alındı. Son kayıt doğrulama ve görünür hasar düzeltmelerinden önce alınan uzun koşuları tekrarlamadık. Rakamlar bu koşuların gözlemidir. Test makinesi Linux, Node 24.22.3, Playwright 1.62.1, Chromium 156.0.8078.79 ve WebKit 2336, iki sanal CPU kotası. Fiziksel iPhone ölçümü yapılmadı.

## Servis ve ekonomi

A5.4 çekirdeğinin İstanbul, Ankara ve İzmir tohumlu bağımsız karşılaştırması 5 milyon TL, sekiz saat, bekleme 1, saatlik teslim ve tek günlerde 12 saatlik galeri işiyle yapıldı. Beş seviyenin yıllık net sonuçları sözleşmedeki değerlerle eşleşti. Aşağıda her satır bir atölye seviyesinin 365 günlük ortalamasıdır.

| Seviye | A5.4 net TL | A5.4 doluluk % | Stok hazırlama farkı | A5.5 net TL | Fark TL |
|---|---|---|---|---|---|
| 1 | 144.611 | 13.3 | -2.3 | 254.996,25 | 110.385,25 |
| 2 | 175.287 | 7.9 | -7.0 | 389.273,5 | 213.986,5 |
| 3 | 394.465 | 7.2 | -0.3 | 495.317,19 | 100.852,19 |
| 4 | 551.275 | 7.3 | -0.3 | 754.686,32 | 203.411,32 |
| 5 | 765.495 | 6.5 | -0.3 | 1.024.224,93 | 258.729,93 |

A5.5 çiftlerinde başlangıç 5 milyon TL, İstanbul, 24 saatlik mevcut oyun günü ve gerçek galeri otomasyonu kullanıldı. Her seviyede aynı kadro ve otomasyonla bir kontrol kariyeri servis taleplerini olduğu gibi bıraktı. Diğerinde test sürücüsü gün başında hazır işleri elle teslim etti, yeni talepleri kabul etti, OEM ve 1 katsayısıyla bir teklif sundu, ret durumunda işi kapattı. Gerçek oyunda otomatik teslimat yok. Talep, satış ve gelir farkları bu tek politika için geçerli. Üç tohumun ortalaması yalnız bağımsız A5.4 referansına aittir.

### İş sayısı ve galeri etkisi

Bekleme kabul ile ilk çalışma arasındaki oyun dakikasıdır. Satış farkı servisli galeri eksi kontrol galerisidir. Son gün bitmiş ama teslim edilmemiş iş gelir oluşturmaz.

| Seviye | Gün | Talep | Onay | Onay % | Teslim | Hazır | Bekleme dk | Satış | Kontrol | Fark | Kasa TL | Kontrol TL |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 30 | 21 | 11 | 52,4 | 11 | 0 | 0 | 39 | 39 | 0 | 4.925.983 | 4.933.258 |
| 1 | 90 | 62 | 28 | 45,2 | 28 | 0 | 0 | 141 | 139 | 2 | 6.771.706 | 6.661.520 |
| 1 | 365 | 251 | 103 | 41 | 103 | 0 | 0,4 | 568 | 557 | 11 | 13.835.132,5 | 13.278.374 |
| 2 | 30 | 31 | 16 | 51,6 | 16 | 0 | 30,31 | 36 | 36 | 0 | 4.989.936,5 | 4.937.515 |
| 2 | 90 | 95 | 41 | 43,2 | 41 | 0 | 38,18 | 127 | 130 | -3 | 6.990.883 | 6.927.908 |
| 2 | 365 | 387 | 166 | 42,9 | 166 | 0 | 25,08 | 338 | 335 | 3 | 10.867.227,5 | 10.407.314 |
| 3 | 30 | 40 | 18 | 45 | 18 | 0 | 42,85 | 36 | 36 | 0 | 4.966.945,5 | 4.915.886 |
| 3 | 90 | 121 | 50 | 41,3 | 50 | 0 | 45,46 | 133 | 133 | 0 | 6.959.195 | 6.821.927 |
| 3 | 365 | 496 | 212 | 42,7 | 212 | 0 | 41,32 | 305 | 305 | 0 | 10.233.058,5 | 9.704.684 |
| 4 | 30 | 57 | 24 | 42,1 | 24 | 0 | 0 | 36 | 36 | 0 | 4.939.946,5 | 4.874.541 |
| 4 | 90 | 170 | 69 | 40,6 | 69 | 0 | 2,12 | 128 | 128 | 0 | 6.855.217,5 | 6.664.925 |
| 4 | 365 | 705 | 312 | 44,3 | 312 | 0 | 2,41 | 329 | 329 | 0 | 10.592.781,5 | 9.786.681 |
| 5 | 30 | 79 | 35 | 44,3 | 34 | 1 | 0 | 36 | 36 | 0 | 4.933.680,5 | 4.844.541 |
| 5 | 90 | 234 | 104 | 44,4 | 104 | 0 | 0 | 128 | 128 | 0 | 6.863.329,5 | 6.574.925 |
| 5 | 365 | 958 | 429 | 44,8 | 428 | 1 | 0,44 | 329 | 329 | 0 | 10.518.062,5 | 9.421.681 |

### Servis sonucu ve geri dönüş

Maaş payı atanan personelin servis süresinin 24 saate oranıyla dağıtıldı. Kasadan ayrıca düşülmedi. Net tutar kuruş hassasiyetinde, tabloda maaş payı en yakın TL. Toplam geri dönüş ilk seviyeden itibaren ödenen tüm yükseltmelerin toplamının net sonuca oranıdır. Marjinal süre yalnız son yükseltme bedelinin önceki seviyeye göre ek net sonuca oranıdır. A5.4 yöntemi son bedeli bütün net sonuca böler. Tümü gün cinsinden doğrusal tahminlerdir. Şube yatırımları, boş kapasite maaşı ve galeri satış etkisi dışarıda. Sonuçlar yatırım garantisi sağlamaz.

| Seviye | Gün | Gelir TL | Parça | Garanti | İade | Maaş payı | Net | A5.4 yöntemi | Toplam | Marjinal |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 30 | 93.356 | 57.790 | 0 | 0 | 2.568 | 32.998,15 | 0 | 0 | — |
| 1 | 90 | 219.649 | 137.160 | 0 | 0 | 5.911 | 76.578,1 | 0 | 0 | — |
| 1 | 365 | 735.158,5 | 460.540 | 0 | 0 | 19.622 | 254.996,25 | 0 | 0 | — |
| 2 | 30 | 125.367,5 | 76.800 | 0 | 0 | 3.537 | 45.030,65 | 233 | 233 | 873 |
| 2 | 90 | 299.492 | 186.730 | 0 | 0 | 8.091 | 104.670,85 | 301 | 301 | 1.121 |
| 2 | 365 | 1.117.062,5 | 697.750 | 0 | 0 | 30.039 | 389.273,5 | 328 | 328 | 951 |
| 3 | 30 | 130.939,5 | 79.880 | 0 | 0 | 3.149 | 47.910,01 | 532 | 751 | 8.856 |
| 3 | 90 | 362.188 | 224.920 | 0 | 0 | 8.525 | 128.742,75 | 594 | 839 | 3.178 |
| 3 | 365 | 1.411.734,5 | 880.730 | 2.630 | 0 | 33.057 | 495.317,19 | 626 | 884 | 2.926 |
| 4 | 30 | 169.875,5 | 104.470 | 0 | 0 | 4.244 | 61.161,27 | 956 | 1.545 | 4.415 |
| 4 | 90 | 508.192,5 | 317.900 | 0 | 0 | 12.018 | 178.274,73 | 984 | 1.590 | 3.543 |
| 4 | 365 | 2.163.950,5 | 1.355.220 | 2.630 | 0 | 51.414 | 754.686,32 | 943 | 1.523 | 2.744 |
| 5 | 30 | 235.919,5 | 146.780 | 0 | 0 | 6.204 | 82.935,4 | 1.519 | 2.659 | 5.787 |
| 5 | 90 | 773.184,5 | 484.780 | 0 | 0 | 19.192 | 269.212,02 | 1.404 | 2.457 | 4.157 |
| 5 | 365 | 2.972.401,5 | 1.871.540 | 4.480 | 0 | 72.157 | 1.024.224,93 | 1.497 | 2.619 | 5.687 |

### Kapasite

Müşteri, garanti, galeri ve toplam sütunları tüm lift saatlerine oranlanmıştır. Usta ve yardımcı kullanım oranları kendi personel sürelerine göredir. Son üç sütun kuyrukta biriken iş saatleridir. Eşzamanlı bekleyen işler ayrı sayılır. Çalışan ekip bulunmayan aralıklarda sayaçlar tüm beklemeyi kapsamayabilir.

| Seviye | Gün | Müşteri % | Garanti % | Galeri % | Toplam % | Usta % | Yardımcı % | Kasa sa | Usta sa | Lift sa |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 30 | 8,559 | 0 | 18,088 | 26,648 | 26,648 | — | 0 | 0 | 0 |
| 1 | 90 | 6,568 | 0 | 14,212 | 20,78 | 20,78 | — | 0 | 0 | 0 |
| 1 | 365 | 5,376 | 0 | 12,464 | 17,84 | 17,84 | — | 0 | 0 | 0,691 |
| 2 | 30 | 5,895 | 0 | 14,43 | 20,325 | 40,65 | — | 0 | 7,94 | 0,144 |
| 2 | 90 | 4,495 | 0 | 12,92 | 17,415 | 34,83 | — | 0 | 23,819 | 2,27 |
| 2 | 365 | 4,115 | 0 | 7,593 | 11,708 | 23,415 | — | 0 | 65,005 | 4,395 |
| 3 | 30 | 2,187 | 0 | 5,82 | 8,007 | 24,022 | 20,792 | 0 | 12,856 | 0 |
| 3 | 90 | 2,135 | 0 | 5,645 | 7,78 | 23,339 | 18,548 | 0 | 37,88 | 0 |
| 3 | 365 | 2,052 | 0,007 | 3,325 | 5,384 | 16,153 | 11,878 | 0 | 145,993 | 0 |
| 4 | 30 | 2,018 | 0 | 3,471 | 5,488 | 13,721 | 20,823 | 0 | 0 | 0 |
| 4 | 90 | 1,893 | 0 | 3,182 | 5,075 | 12,687 | 19,836 | 0 | 2,443 | 0 |
| 4 | 365 | 2,008 | 0,004 | 2,124 | 4,137 | 10,342 | 14,522 | 0 | 12,527 | 0 |
| 5 | 30 | 1,957 | 0 | 2,193 | 4,15 | 11,066 | 22,404 | 0 | 0 | 0 |
| 5 | 90 | 2,074 | 0 | 2,007 | 4,082 | 10,884 | 21,32 | 0 | 0 | 0 |
| 5 | 365 | 1,832 | 0,003 | 1,336 | 3,172 | 8,458 | 16,328 | 0 | 3,142 | 0 |

Talep kapasiteyle doğrusal artmıyor. Tekliflerin yarısından azı kabul edildi. 8 lift ve 3 usta ile tüm liftlerin aynı anda çalışması mümkün değil. Günlük çalışma penceresi büyürken kısa servis işlerinin yoğunluğu düşüyor. Kasa bu örnekte sınırlayıcı olmadı. Personel beklemesi özellikle 3. seviyede belirgin. A5.4 ile net farkının bileşenleri farklı talep örnekleri, ret sonrası kuyruğun serbest kalması, gerçek bekleme tahmini, zaman çözünürlüğü ve maaşın 24 saat üzerinden dağıtılması. Tekil nedenlerin katkısı ayrı ölçülmedi. Katsayı değişikliği yapılmadı.

## Tam kariyer

İstanbul, Çanakkale ve Ankara. Seviyeler 1, 3, 5. Satış otomasyonu açık. Oyuncu servis taleplerini kabul etmediğinden servis CRM’i ve garanti sayısı tüm kontrol noktalarında sıfır. Banka bekleyen ve ödenmiş sayıları sıfır. Bu kayıtta banka tahsilatı sınanmadı. Ayrı aktarım senaryosunda bekleyen ve ödenmiş banka kayıtları sınandı.

| Gün | Kasa TL | Borç | Satış | Satış geliri | Kâr | Stok | Servis kayıtları | Grafik boşluğu |
|---|---|---|---|---|---|---|---|---|
| 30 | 151.349 | 0 | 50 | 7.255.705 | 1.215.131 | 11/10/0 | 12/23/45 | 0 |
| 90 | 3.722.395 | 0 | 391 | 69.003.178 | 14.554.377 | 18/40/24 | 31/68/133 | 0 |
| 100 | 6.181.491 | 0 | 486 | 88.682.269 | 19.137.837 | 19/40/34 | 32/72/142 | 0 |
| 365 | 108.269.607 | 0 | 2.815 | 574.536.393 | 120.379.566 | 16/39/36 | 39/67/142 | 0 |
| 500 | 173.712.163 | 0 | 4.076 | 860.376.682 | 186.822.084 | 18/40/40 | 42/71/145 | 0 |
| 1.000 | 363.415.591 | 0 | 8.096 | 1.736.939.352 | 373.072.718 | 20/40/40 | 32/70/142 | 0 |

| Gün | Aktif bayt | Gzip bayt | Arşiv bayt | IDB tahmini bayt | Parça | Heap MB | RSS MB | Kayıt ms | Yükleme ms |
|---|---|---|---|---|---|---|---|---|---|
| 30 | 1.311.065 | 381.009 | 0 | 762.018 | 0 | 54,2 | 163,9 | 138,31 | 45,66 |
| 90 | 3.393.958 | 887.045 | 0 | 1.774.090 | 0 | 154,1 | 332,8 | 188,48 | 102,32 |
| 100 | 3.785.260 | 978.117 | 7.917 | 1.964.151 | 1 | 184,9 | 388 | 181,02 | 61,96 |
| 365 | 6.654.619 | 1.907.585 | 665.242 | 4.480.412 | 10 | 203,8 | 606,3 | 227,81 | 86,28 |
| 500 | 8.181.685 | 2.349.457 | 1.034.191 | 5.733.105 | 15 | 175,4 | 643,3 | 436,32 | 108,72 |
| 1.000 | 9.890.496 | 2.850.333 | 2.344.720 | 8.045.386 | 32 | 122,8 | 694,8 | 1.133,94 | 497,03 |

1.000 günlük koşu bir kez tamamlandı. İlk yarım denemede yardımcısız ekibin boş yardımcı listesi eksikti. Sorun düzeltildi. Safari’nin kullanılabilir kotası cihaz ve depolama baskısına bağlıdır. Büyük kariyerlerde IndexedDB, boş alan ve manuel .mec yedeği önemlidir.

## Hızlandırılmış servis testi

2.000 günlük servis olayı, 3.004 teslim, 29 tam iade, 19 garanti tamiri, 6.058 benzersiz finans hareketi. Son kasa 10.860.461,95 TL. 4.304 iş, 77 arşiv parçası, 797.844 arşiv baytı, 86.365 aktif bayt. 250 servis müşterisi. Nakit kuruş bazında defterle eşleşti. Bu testte piyasa ve rakip motoru çalıştırılmadı.

## Mobil performans

Gerçek WebKit ve Chromium motorlarında emülasyon. Ekran görüntüleri ayrı koşuda alındı. Süreler ms. Chromium heap tek anlık örnek, cihaz RAM’i veya tepe bellek değildir. Aynı makinede eşzamanlı test yükü olduğundan sonuçlar cihaz hedefi olarak alınmamalı.

| Motor | Seviye | Çalışan lift | Açılış | Kare medyan | Kare p95 | Varlık | Sprite | JS heap bayt |
|---|---|---|---|---|---|---|---|---|
| webkit | 1 | 1 | 1.309 | 39 | 74 | 13 | 1 | — |
| webkit | 2 | 2 | 714 | 31 | 69 | 14 | 2 | — |
| webkit | 3 | 3 | 714 | 56 | 93 | 14 | 3 | — |
| webkit | 4 | 5 | 794 | 60 | 114 | 14 | 5 | — |
| webkit | 5 | 8 | 878 | 48 | 74 | 15 | 8 | — |
| chromium | 1 | 1 | 905 | 16,7 | 33,4 | 13 | 1 | 11.068.707 |
| chromium | 2 | 2 | 815 | 16,7 | 50 | 14 | 2 | 11.016.405 |
| chromium | 3 | 3 | 628 | 16,7 | 33,4 | 14 | 3 | 9.622.449 |
| chromium | 4 | 5 | 775 | 16,7 | 50,1 | 14 | 5 | 9.650.395 |
| chromium | 5 | 8 | 574 | 16,7 | 33,4 | 15 | 8 | 11.281.491 |

Her iki motorda gecikmiş yükleme, manifest ve görsel yeniden deneme, modül önbelleği ve hızlı şube geçişi sınandı. Kamera ve sahne testlerinde boşta çizim durması ve sahneden çıkışta kaynak temizliği kontrol edildi. A5.2.2 fiziksel cihaz onayı bu sürüme taşınmadı.
