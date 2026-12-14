# 5.6.1 — test ve performans raporu

[Test oyunu](https://motor-empire-026-561-gka.affablerosemary16.chatgpt.site) bağımsız kökende ve manuel .mec aktarımı açık. Yerel testlerde yayımlanan paketle aynı dosyalar kullanıldı. Fiziksel iPhone denenmedi.

## Kapsam

- Node 24.22.3 son koşu 330/330, 168,75 saniye. İstek gereği iki uzun simülasyon baştan filtrelendi. İlk koşu 328/329 oldu. Eski IndexedDB taklidine parçaları okuyup mutabakat yapan readReceipts eklendi. Beklentiler korunarak save-v10 4/4 geçti. Yeni P3 testi de son koşuya dahil. Public/private paketleme 2/2 ayrıca geçti.
- Chromium ve WebKit, 320×568, 390×844, 844×390. İki sekme Web Locks 6/6, IndexedDB yedek kilidi 6/6, garanti ve mobil kabul 6/6. 390 genişliğinde sahte arşiv reddi de doğrulandı.
- Eski sürümlerin gerçek kodu ve aktarım sayfalarıyla sentetik kariyerler. A5.5 ve A5.6 toplam 16/16 servis aktarımı ve yeniden açılış. Dört durum teslim, karar bekleme, çalışan garanti ve iade. Bunların sekizinde önce bozuk dosya denendi, mevcut yerel kayıt değişmedi. Teslimde 5.000.000 − 15.400 + 23.800 = 5.008.400 TL. A5.6 CRM ziyareti 1 kaldı.
- Önceki iki sürümden doğrudan IndexedDB ve boş profilde .mec kontrolleri 4/4. Güncel aktif işler 4/4. İki arşiv parçası, 400 satış, 399 finans görüntüsü, borç, aktif onarım, ekspertiz, banka havaleleri, kapora ve rezervasyon kontrol edildi. Kişisel kayıt kullanılmadı.
- Katalog 102 model ve 520 model-yılı. Atölyede 37 WebP. Varlık dosyaları değişmedi. Ekonomik deneyler tekrarlanmadı. 1.000 veya 10.000 günlük tam kariyer çalıştırılmadı.

```sh
node --test --test-isolation=none --test-skip-pattern='^(1000-day rival balance|100 and 1000 day economy simulations)'
node --test --test-isolation=none tests/release-package.mjs
node tests/service-event-stress.mjs
```

## Hızlandırılmış 2.000 servis günü

Tam kariyer kapsamı yok. 3.004 teslimat, 29 iade ve 19 garanti tamiri. 4.304 iş arşivlendi. 77 parçanın tamamı ve aktif defter beş kez çözülerek her seferinde 6.058 hareket doğrulandı. Son kasa A5.6 ile aynı, 10.860.461,95 TL.

| Ölçüm | A5.6 | A5.6.1 |
|---|---:|---:|
| Sıkıştırılmış aktif bayt | 92.037 | 101.425 |
| Arşiv kayıtları toplam bayt | 797.844 | 823.588 |
| Atölye açılış medyanı Chromium, ms | 220 | 229 |
| Atölye açılış medyanı WebKit, ms | 288 | 293 |

Parça kanıtlarının ham JSON boyutu 4.306 bayt. İzole Node medyanı, kod çözümü dahil 131,26 ms ve yalnız mutabakat 64,88 ms. Disk okuması hariç. Tüm sentetik sürecin en yüksek RSS değeri 248.140 KiB. Bu değer yalnız doğrulayıcının bellek maliyeti değildir. Eşzamanlı yük altında medyanlar 395,59 ve 216,48 ms oldu.

## Atölye performansı

390×844 emülasyonunda servis sekmesine dokunmadan sahnenin hazır olmasına kadar ölçüldü. Beş seviye iki motorda da geçti. Her seviye için birer örnek. Genel oyun başlangıç süresi olarak yorumlanmamalı.

| Lift | Chromium ms | WebKit ms | Chromium p95 kare ms | WebKit p95 kare ms |
|---:|---:|---:|---:|---:|
| 1 | 220 | 481 | 16,7 | 17 |
| 2 | 229 | 288 | 16,7 | 17 |
| 3 | 196 | 283 | 16,8 | 17 |
| 5 | 231 | 489 | 16,8 | 17 |
| 8 | 288 | 293 | 16,7 | 23 |

Chromium JS heap 9,76–10,88 MB. WebKit eşdeğer heap verisi sağlamadı. Node ile eşzamanlı ölçümde açılış medyanı Chromium 313 ms ve WebKit 512 ms oldu. Tabloda ayrı koşu kullanıldı. Cihaz, önbellek ve sistem yükü farkları nedeniyle kesin hız veya gerileme çıkarımı yapılmadı.
