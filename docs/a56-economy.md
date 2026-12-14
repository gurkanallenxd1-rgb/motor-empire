# MOTOR EMPIRE 0.26 · 5.6 — servis yatırımı ve ekonomi

## Yönetici özeti

Beşinci seviye daha çok servis işi tamamladı. İlave ustanın işe alındığı yıllık OEM karşılaştırmasında şirketin yatırım öncesi kasa akışı 730.437 TL azaldı. Geri dönüşü yalnız servis faaliyet netine göre hesaplamak yanıltıcı olur. Fiziksel stokun gelecekteki satış değeri bu nakit karşılaştırmasına girmiyor.

## Seviye 4 → 5, 365 gün

Önceki denetimdeki 290.281 TL ek katkıdan 365.000 TL tam ücret çıkarıldığında −74.719 TL kalır. Bu hesap kendi varsayımı altında doğru. Burada ilk gün seviyesi, gerçek kadro ve şube koşulları uygulanıyor. Satış ve stok hareketleri de şirket kasasında yer alıyor. Son sütundaki gün sayısı yalnız pozitif ek katkıda, 4.200.000 TL ilave yatırım üzerinden hesaplanır. Diğer fark sütunu, şirket farkından servis katkı farkı çıkarılıp ilave ücret geri eklendiğinde kalan tutardır. Bu fark stok alımlarını da içerir, salt satış kârı sayılamaz.

| Strateji | Δ katkı | Δ tam maaş | Kalan | Δ satış adedi | Diğer fark | Δ kasa | Şirket farkı | Gün |
|---|---|---|---|---|---|---|---|---|
| oem hire | 290.281 | 365.000 | -74.719 | -50 | -655.718 | -4.930.437 | -730.437 | — |
| second hire | 579.521,63 | 365.000 | 214.521,63 | -50 | -655.718 | -4.641.196,37 | -441.196,37 | — |
| second three | 583.898,21 | 0 | 583.898,21 | 0 | 0 | -3.616.101,79 | 583.898,21 | 2.625 |

## Yöntem

- Node 24 ile tests/economy56.mjs varsayılan, --controls ve --oem-annual çalıştırmaları. Birbirinden bağımsız 30, 90 ve en çok 365 günlük koşular. Aynı tohumun iç içe kontrol günleri tekilleştirildi. 2.000 günlük servis olay testi ayrı tutuldu.
- 50 milyon TL başlangıç kasası ve 65 itibar, üst seviye yatırımı yapabilen kontrollü şirket varsayımıdır. Şube seviyesi tier 4, müdür, satış danışmanı, eksper, teknisyen ve belirtilen usta sayısı. Önceki atölye yükseltmeleri gerçek upgrade-workshop işlemleri ile ödendi. Hedef şubede ilk talep nihai kurulumdan sonra üretildi. Bunlar itibarın sıfırdan kazanıldığı kariyerler değildir.
- three ve eight mevcut üç ve sekiz usta. hire bir mevcut ustaya ilaveten gerekenleri hire-worker ile alır. new senaryosunda mevcut merkezin yanına 10 milyon TL bedelle satış merkezi açılır, gereken tüm ekip işe alınır. İkinci şubenin kimliği de talep tohumunu etkiler. Günlük 24 saat, 1/2/3/5/8 lift. Satış otomasyonu tüm etkin şubelerde aynı ayarlarla yürüdü. Teslimat, teklif ve garanti kararlarını test oyuncusu her gün başında verir.
- off servis başvurularını işleme almayan kontrol. oem tek orijinal teklif. discount %90 orijinal. second ilk redden sonra izinli yan sanayi, yasaklıysa OEM. fit müşteri tercihi, yasaklıysa OEM. three teklif stratejisinde sırasıyla OEM, tercih, %90 yan sanayi denenir. refund ikinci teklif stratejisinde tüm garantilere iade seçer. Diğerlerinde ücretsiz tamir seçilir. Bu kararlar yalnız deney politikasıdır.
- Katkı gelirden parça, garanti ve iade giderleri çıkarılarak hesaplanır. Net, katkıdan çalışanların servis işinde geçirdiği süreye orantılı maaş payı çıkarılarak bulunur. Tam maaş zaten şirket kasasında ödendi. Pay kasadan yeniden düşülmedi. Ücret payı tabloda tam TL’ye yuvarlanır. Şirket farkı son kasa eksi borç artı ödenen yatırımın kontrolle farkıdır. Geri dönüş günleri ölçülen farkın sabit kaldığı varsayımıyla yaklaşık değerlerdir. Çizgi yatırım yok, karşılaştırma yok veya fark pozitif değil anlamına gelir.
- Bütçe ve kalite kontrollerinden sonraki retler deterministik tercih eşiği olarak sayıldı. Ret sayısı teklif bazında, kabul müşteri bazında. Kalite dağılımı kabul edilen parça satırlarını sayar. Bekleme sıraya girişten ilk çalışmaya kadar, yalnız başlayan işler için oyun günü cinsinden ölçüldü. Usta, lift ve kasa saatleri bekleyen işlerin toplamıdır. Hiçbir ekibin çalışmadığı kesitler de gözlemciye girer.
- Bölgesel çarpan oyundaki serviceDay çağrısında verilmediğinden 1. Plaka kodu yalnız servis rastgelelik tohumudur. Günlük anahtar plaka, şube kimliği ve günden oluşur. Galeri tarafında normal il, piyasa ve taşıma kuralları yürür. Şehirler tek deterministik örneklerdir. Farklar bölgesel servis çarpanı etkisi olarak yorumlanamaz.

## Yıllık servis ve kontrollü galeri etkisi

Aynı seviye ve üç mevcut usta ile servissiz karşılaştırma. Garanti ve iade tutarları farklı koşulardan gelir. İkinci teklifte yan sanayi kullanılsa da toplamlar ilk OEM kabulünü de içerir.

| Seviye | Talep | Kabul | Teslim | Gelir | Parça | Garanti | İade politikası gideri | Maaş öncesi | Maaş payı | Net | Δ satış | Şirket farkı |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 226 | 203 | 202 | 1.236.004,14 | 726.086 | 22.868 | 44.882,01 | 487.050,14 | 35.653 | 451.396,99 | 0 | 487.050,14 |
| 2 | 350 | 316 | 315 | 2.018.849,97 | 1.193.208 | 34.768 | 67.858,91 | 790.873,97 | 57.165 | 733.708,93 | 0 | 790.873,97 |
| 3 | 458 | 412 | 411 | 2.593.767,75 | 1.531.288 | 36.414 | 70.792,19 | 1.026.065,75 | 74.508 | 951.557,89 | 0 | 1.026.065,75 |
| 4 | 644 | 580 | 579 | 3.746.548,78 | 2.216.320 | 44.048 | 85.615,2 | 1.486.180,78 | 107.733 | 1.378.448,05 | 0 | 1.486.180,78 |
| 5 | 888 | 800 | 798 | 5.247.740,99 | 3.115.982 | 61.680 | 120.323,21 | 2.070.078,99 | 152.935 | 1.917.143,8 | 0 | 2.070.078,99 |

| Seviye | Bekleme gün | Müşteri % | Garanti % | Galeri % | Lift % | Usta % | Usta sa | Lift sa | Kasa sa |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 6,67 | 0,22 | 10,25 | 17,13 | 5,71 | 0 | 6,44 | 0 |
| 2 | 0 | 5,35 | 0,18 | 12,05 | 17,57 | 11,71 | 0 | 6,67 | 0 |
| 3 | 0 | 4,92 | 0,12 | 7,36 | 12,39 | 12,39 | 0 | 0 | 0 |
| 4 | 0 | 4,4 | 0,08 | 4,43 | 8,91 | 14,85 | 1,8 | 0 | 0 |
| 5 | 0 | 4,05 | 0,07 | 2,78 | 6,9 | 18,41 | 52,84 | 0 | 0 |
## Yatırım karşılaştırmaları

30 gün OEM. Toplam fark aynı başlangıç kadrosuyla servissiz seviye 1 kontrolüne göredir. Yeni şube kontrolünde ikinci şube açılmaz. Marjinal fark aynı senaryonun bir önceki seviyesine göredir. Son beş satır 365 gün ikinci teklif ve mevcut üç ustayı gösterir.

| Kadro | Gün | S | Yatırım | Ek maaş | Katkı | Δ satış | Δ kasa | Toplam fark | Geri dönüş | Marjinal fark | Marjinal gün |
|---|---|---|---|---|---|---|---|---|---|---|---|
| three | 30 | 1 | 0 | 0 | 35.566 | 0 | 35.566 | 35.566 | — | — | — |
| three | 30 | 2 | 350.000 | 0 | 48.567,5 | -2 | -637.501,5 | -287.501,5 | — | -323.067,5 | — |
| three | 30 | 3 | 1.200.000 | 0 | 51.059,5 | -5 | -1.655.613,5 | -455.613,5 | — | -168.112 | — |
| three | 30 | 4 | 3.150.000 | 0 | 65.405,5 | -5 | -3.591.267,5 | -441.267,5 | — | 14.346 | 4.078 |
| three | 30 | 5 | 7.350.000 | 0 | 89.139,5 | -5 | -7.767.533,5 | -417.533,5 | — | 23.734 | 5.309 |
| hire | 30 | 1 | 0 | 0 | 35.566 | 0 | 35.566 | 35.566 | — | — | — |
| hire | 30 | 2 | 350.000 | 0 | 48.567,5 | -2 | -642.955,5 | -292.955,5 | — | -328.521,5 | — |
| hire | 30 | 3 | 1.200.000 | 0 | 51.059,5 | -5 | -1.656.121,5 | -456.121,5 | — | -163.166 | — |
| hire | 30 | 4 | 3.150.000 | 30.000 | 65.405,5 | -5 | -3.621.267,5 | -471.267,5 | — | -15.146 | — |
| hire | 30 | 5 | 7.350.000 | 60.000 | 89.139,5 | -5 | -7.827.533,5 | -477.533,5 | — | -6.266 | — |
| new | 30 | 1 | 10.000.000 | 124.500 | 16.682 | 67 | -9.279.163 | 720.837 | 416 | — | — |
| new | 30 | 2 | 10.350.000 | 124.500 | 24.876,5 | 65 | -9.968.373,5 | 381.626,5 | 814 | -339.210,5 | — |
| new | 30 | 3 | 11.200.000 | 124.500 | 35.321 | 62 | -10.997.857 | 202.143 | 1.662 | -179.483,5 | — |
| new | 30 | 4 | 13.150.000 | 154.500 | 54.005,5 | 62 | -12.958.014,5 | 191.985,5 | 2.055 | -10.157,5 | — |
| new | 30 | 5 | 17.350.000 | 184.500 | 102.776,5 | 62 | -17.139.243,5 | 210.756,5 | 2.470 | 18.771 | 6.712 |
| eight | 30 | 1 | 0 | 0 | 35.566 | 0 | 35.566 | 35.566 | — | — | — |
| eight | 30 | 2 | 350.000 | 0 | 48.567,5 | -2 | -632.027,5 | -282.027,5 | — | -317.593,5 | — |
| eight | 30 | 3 | 1.200.000 | 0 | 51.059,5 | -5 | -1.670.167,5 | -470.167,5 | — | -188.140 | — |
| eight | 30 | 4 | 3.150.000 | 0 | 65.405,5 | -5 | -3.605.821,5 | -455.821,5 | — | 14.346 | 4.078 |
| eight | 30 | 5 | 7.350.000 | 0 | 89.139,5 | -5 | -7.782.087,5 | -432.087,5 | — | 23.734 | 5.309 |
| three | 365 | 1 | 0 | 0 | 487.050,14 | 0 | 487.050,14 | 487.050,14 | — | — | — |
| three | 365 | 2 | 350.000 | 0 | 790.873,97 | -123 | -4.079.538,03 | -3.729.538,03 | — | -4.216.588,17 | — |
| three | 365 | 3 | 1.200.000 | 0 | 1.026.065,75 | -289 | -7.812.114,25 | -6.612.114,25 | — | -2.882.576,22 | — |
| three | 365 | 4 | 3.150.000 | 0 | 1.486.180,78 | -289 | -9.301.999,22 | -6.151.999,22 | — | 460.115,03 | 1.547 |
| three | 365 | 5 | 7.350.000 | 0 | 2.070.078,99 | -289 | -12.918.101,01 | -5.568.101,01 | — | 583.898,21 | 2.625 |
## İller, 30 günlük tek OEM teklifi

Aynı üç usta, tier 4 ve şube kimliği 1.

| İl | Tohum | S | Talep | Kabul | Teslim | Garanti | Net | Satış |
|---|---|---|---|---|---|---|---|---|
| İstanbul | 34 | 1 | 21 | 11 | 11 | 0 | 33.398,19 | 67 |
| İstanbul | 34 | 2 | 31 | 16 | 16 | 0 | 45.581,63 | 65 |
| İstanbul | 34 | 3 | 40 | 18 | 18 | 0 | 47.748,97 | 62 |
| İstanbul | 34 | 4 | 57 | 24 | 24 | 0 | 61.052,52 | 62 |
| İstanbul | 34 | 5 | 79 | 35 | 34 | 0 | 82.870,99 | 62 |
| Ankara | 6 | 1 | 25 | 9 | 9 | 0 | 23.453,99 | 68 |
| Ankara | 6 | 2 | 31 | 12 | 12 | 0 | 28.795,77 | 64 |
| Ankara | 6 | 3 | 45 | 20 | 20 | 0 | 43.308,04 | 60 |
| Ankara | 6 | 4 | 60 | 24 | 23 | 0 | 54.308,09 | 60 |
| Ankara | 6 | 5 | 85 | 33 | 32 | 0 | 72.017,96 | 60 |
| İzmir | 35 | 1 | 20 | 7 | 7 | 0 | 11.569,11 | 67 |
| İzmir | 35 | 2 | 29 | 9 | 9 | 0 | 14.495,84 | 61 |
| İzmir | 35 | 3 | 39 | 16 | 15 | 0 | 29.062,7 | 62 |
| İzmir | 35 | 4 | 57 | 23 | 22 | 0 | 44.615,9 | 62 |
| İzmir | 35 | 5 | 75 | 29 | 28 | 0 | 62.875,91 | 62 |
| Çanakkale | 17 | 1 | 17 | 6 | 6 | 0 | 20.662,83 | 61 |
| Çanakkale | 17 | 2 | 28 | 10 | 10 | 0 | 31.580,94 | 54 |
| Çanakkale | 17 | 3 | 36 | 15 | 14 | 0 | 46.963,99 | 53 |
| Çanakkale | 17 | 4 | 54 | 22 | 21 | 0 | 66.297,23 | 53 |
| Çanakkale | 17 | 5 | 73 | 32 | 30 | 0 | 73.694,6 | 53 |
## Teklif politikaları

Mevcut üç usta, İstanbul. Retler bütçe, kalite, tercih sırasıyla, parça adetleri OEM, yan sanayi, çıkma sırasıyla verilmiştir. Arşivlenmiş işlemler toplamlara dahil.

| Gün | S | Politika | Talep | Teklif | Kabul | % | Ret | Teslim | Parça | Garanti | İade | Net |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 30 | 1 | off | 12 | 0 | 0 | 0 | 0,0,0 | 0 | 0,0,0 | 0 | 0 | 0 |
| 30 | 1 | oem | 21 | 21 | 11 | 52,4 | 6,0,4 | 11 | 13,0,0 | 0 | 0 | 33.398,19 |
| 30 | 1 | discount | 20 | 20 | 16 | 80 | 3,0,1 | 16 | 19,0,0 | 0 | 0 | 32.171,2 |
| 30 | 1 | second | 20 | 29 | 18 | 90 | 6,0,5 | 18 | 13,8,0 | 0 | 0 | 45.213,02 |
| 30 | 1 | fit | 21 | 21 | 15 | 71,4 | 3,0,3 | 15 | 7,8,2 | 0 | 0 | 41.438,41 |
| 30 | 1 | three | 20 | 35 | 19 | 95 | 8,0,8 | 18 | 13,8,2 | 0 | 0 | 42.295,92 |
| 30 | 1 | refund | 20 | 29 | 18 | 90 | 6,0,5 | 18 | 13,8,0 | 0 | 0 | 45.213,02 |
| 30 | 2 | off | 19 | 0 | 0 | 0 | 0,0,0 | 0 | 0,0,0 | 0 | 0 | 0 |
| 30 | 2 | oem | 31 | 31 | 16 | 51,6 | 9,0,6 | 16 | 19,0,0 | 0 | 0 | 45.581,63 |
| 30 | 2 | discount | 29 | 29 | 20 | 69 | 6,0,3 | 20 | 24,0,0 | 0 | 0 | 36.603,01 |
| 30 | 2 | second | 28 | 41 | 24 | 85,7 | 10,0,7 | 24 | 18,10,0 | 0 | 0 | 58.781,34 |
| 30 | 2 | fit | 30 | 30 | 21 | 70 | 5,0,4 | 21 | 10,11,3 | 0 | 0 | 60.947,36 |
| 30 | 2 | three | 27 | 49 | 25 | 92,6 | 13,0,11 | 24 | 17,11,2 | 0 | 0 | 53.653,3 |
| 30 | 2 | refund | 28 | 41 | 24 | 85,7 | 10,0,7 | 24 | 18,10,0 | 0 | 0 | 58.781,34 |
| 30 | 3 | off | 23 | 0 | 0 | 0 | 0,0,0 | 0 | 0,0,0 | 0 | 0 | 0 |
| 30 | 3 | oem | 40 | 40 | 18 | 45 | 15,0,7 | 18 | 21,0,0 | 0 | 0 | 47.748,97 |
| 30 | 3 | discount | 38 | 38 | 25 | 65,8 | 8,0,5 | 25 | 29,0,0 | 0 | 0 | 45.040,15 |
| 30 | 3 | second | 37 | 56 | 33 | 89,2 | 14,0,9 | 32 | 21,16,0 | 0 | 0 | 80.949,85 |
| 30 | 3 | fit | 39 | 39 | 24 | 61,5 | 10,0,5 | 24 | 12,13,3 | 0 | 0 | 65.342,62 |
| 30 | 3 | three | 37 | 70 | 35 | 94,6 | 21,0,14 | 33 | 21,16,3 | 0 | 0 | 75.586,63 |
| 30 | 3 | refund | 37 | 56 | 33 | 89,2 | 14,0,9 | 32 | 21,16,0 | 0 | 0 | 80.949,85 |
| 30 | 4 | off | 33 | 0 | 0 | 0 | 0,0,0 | 0 | 0,0,0 | 0 | 0 | 0 |
| 30 | 4 | oem | 57 | 57 | 24 | 42,1 | 24,0,9 | 24 | 29,0,0 | 0 | 0 | 61.052,52 |
| 30 | 4 | discount | 53 | 53 | 31 | 58,5 | 14,0,8 | 31 | 37,0,0 | 0 | 0 | 55.285,75 |
| 30 | 4 | second | 52 | 82 | 47 | 90,4 | 24,0,11 | 46 | 27,28,0 | 0 | 0 | 110.284,05 |
| 30 | 4 | fit | 55 | 55 | 34 | 61,8 | 16,0,5 | 34 | 17,20,4 | 0 | 0 | 87.746,81 |
| 30 | 4 | three | 52 | 101 | 49 | 94,2 | 35,0,17 | 47 | 27,27,4 | 0 | 0 | 102.930,74 |
| 30 | 4 | refund | 52 | 82 | 47 | 90,4 | 24,0,11 | 46 | 27,28,0 | 0 | 0 | 110.284,05 |
| 30 | 5 | off | 48 | 0 | 0 | 0 | 0,0,0 | 0 | 0,0,0 | 0 | 0 | 0 |
| 30 | 5 | oem | 79 | 79 | 35 | 44,3 | 32,0,12 | 34 | 41,0,0 | 0 | 0 | 82.870,99 |
| 30 | 5 | discount | 77 | 77 | 48 | 62,3 | 19,0,10 | 47 | 55,0,0 | 0 | 0 | 83.751,64 |
| 30 | 5 | second | 72 | 111 | 64 | 88,9 | 34,0,13 | 62 | 39,34,0 | 0 | 0 | 156.163,23 |
| 30 | 5 | fit | 74 | 74 | 47 | 63,5 | 21,0,6 | 46 | 22,27,5 | 0 | 0 | 123.116,86 |
| 30 | 5 | three | 71 | 137 | 68 | 95,8 | 50,0,19 | 65 | 38,37,4 | 1.428 | 0 | 146.960,21 |
| 30 | 5 | refund | 72 | 111 | 64 | 88,9 | 34,0,13 | 62 | 39,34,0 | 0 | 0 | 156.163,23 |
| 90 | 1 | off | 31 | 0 | 0 | 0 | 0,0,0 | 0 | 0,0,0 | 0 | 0 | 0 |
| 90 | 1 | oem | 62 | 62 | 28 | 45,2 | 21,0,13 | 28 | 33,0,0 | 0 | 0 | 77.287,51 |
| 90 | 1 | second | 58 | 88 | 51 | 87,9 | 21,0,16 | 50 | 33,26,0 | 0 | 0 | 142.385,55 |
| 90 | 1 | refund | 58 | 88 | 51 | 87,9 | 21,0,16 | 50 | 33,26,0 | 0 | 0 | 142.385,55 |
| 90 | 2 | off | 50 | 0 | 0 | 0 | 0,0,0 | 0 | 0,0,0 | 0 | 0 | 0 |
| 90 | 2 | oem | 95 | 95 | 41 | 43,2 | 36,0,18 | 41 | 48,0,0 | 0 | 0 | 105.705,53 |
| 90 | 2 | second | 87 | 137 | 76 | 87,4 | 39,0,22 | 75 | 44,42,0 | 0 | 0 | 206.067,1 |
| 90 | 2 | refund | 87 | 137 | 76 | 87,4 | 39,0,22 | 75 | 44,42,0 | 0 | 0 | 206.067,1 |
| 90 | 3 | off | 67 | 0 | 0 | 0 | 0,0,0 | 0 | 0,0,0 | 0 | 0 | 0 |
| 90 | 3 | oem | 121 | 121 | 50 | 41,3 | 47,0,24 | 50 | 58,0,0 | 0 | 0 | 128.300,82 |
| 90 | 3 | second | 111 | 175 | 98 | 88,3 | 46,0,31 | 97 | 54,54,0 | 0 | 0 | 267.605,67 |
| 90 | 3 | refund | 111 | 175 | 98 | 88,3 | 46,0,31 | 97 | 54,54,0 | 0 | 0 | 267.605,67 |
| 90 | 4 | off | 93 | 0 | 0 | 0 | 0,0,0 | 0 | 0,0,0 | 0 | 0 | 0 |
| 90 | 4 | oem | 170 | 170 | 69 | 40,6 | 71,0,30 | 69 | 81,0,0 | 0 | 0 | 177.881,35 |
| 90 | 4 | second | 156 | 245 | 140 | 89,7 | 67,0,38 | 138 | 79,78,0 | 0 | 0 | 368.352,19 |
| 90 | 4 | refund | 156 | 245 | 140 | 89,7 | 67,0,38 | 138 | 79,78,0 | 0 | 0 | 368.352,19 |
| 90 | 5 | off | 136 | 0 | 0 | 0 | 0,0,0 | 0 | 0,0,0 | 0 | 0 | 0 |
| 90 | 5 | oem | 234 | 234 | 104 | 44,4 | 91,0,39 | 104 | 118,0,0 | 0 | 0 | 268.904,8 |
| 90 | 5 | second | 219 | 342 | 195 | 89 | 95,0,52 | 193 | 110,105,0 | 0 | 0 | 533.197,5 |
| 90 | 5 | refund | 219 | 342 | 195 | 89 | 95,0,52 | 193 | 110,105,0 | 0 | 0 | 533.197,5 |
| 365 | 1 | off | 135 | 0 | 0 | 0 | 0,0,0 | 0 | 0,0,0 | 0 | 0 | 0 |
| 365 | 1 | second | 226 | 359 | 203 | 89,8 | 106,0,50 | 202 | 107,119,0 | 22.868 | 0 | 451.396,99 |
| 365 | 1 | refund | 226 | 359 | 203 | 89,8 | 106,0,50 | 202 | 107,119,0 | 0 | 44.882,01 | 430.671,43 |
| 365 | 2 | off | 207 | 0 | 0 | 0 | 0,0,0 | 0 | 0,0,0 | 0 | 0 | 0 |
| 365 | 2 | second | 350 | 550 | 316 | 90,3 | 160,0,74 | 315 | 173,178,0 | 34.768 | 0 | 733.708,93 |
| 365 | 2 | refund | 350 | 550 | 316 | 90,3 | 160,0,74 | 315 | 173,178,0 | 0 | 67.858,91 | 702.657,59 |
| 365 | 3 | off | 269 | 0 | 0 | 0 | 0,0,0 | 0 | 0,0,0 | 0 | 0 | 0 |
| 365 | 3 | second | 458 | 720 | 412 | 90 | 195,0,113 | 411 | 222,229,0 | 36.414 | 0 | 951.557,89 |
| 365 | 3 | refund | 458 | 720 | 412 | 90 | 195,0,113 | 411 | 222,229,0 | 0 | 70.792,19 | 919.324,36 |
| 365 | 4 | off | 377 | 0 | 0 | 0 | 0,0,0 | 0 | 0,0,0 | 0 | 0 | 0 |
| 365 | 4 | second | 644 | 1.003 | 580 | 90,1 | 271,0,152 | 579 | 329,315,0 | 44.048 | 0 | 1.378.448,05 |
| 365 | 4 | refund | 644 | 1.003 | 580 | 90,1 | 271,0,152 | 579 | 329,315,0 | 0 | 85.615,2 | 1.339.511,9 |
| 365 | 5 | off | 549 | 0 | 0 | 0 | 0,0,0 | 0 | 0,0,0 | 0 | 0 | 0 |
| 365 | 5 | second | 888 | 1.379 | 800 | 90,1 | 379,0,200 | 798 | 452,436,0 | 61.680 | 0 | 1.917.143,8 |
| 365 | 5 | refund | 888 | 1.379 | 800 | 90,1 | 379,0,200 | 798 | 452,436,0 | 0 | 120.323,21 | 1.862.235,98 |
