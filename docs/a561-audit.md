# MOTOR EMPIRE v0.26 · 5.6.1 — finans ve kabul

Taban 27a9012396798196b882199af8a947912d87b411. Bu sürüm bağımsız yeniden denetim ve fiziksel iPhone kabulü bekliyor. Birleştirme onayı yok.

## Business bulguları

| Bulgu | Kök neden | Dosya ve işlev | Regresyon | Beklenen | Gözlenen | Sınır |
|---|---|---|---|---|---|---|
| A56-F01 P1 | Durum, ödeme bayrağı ve gelir birlikte geri alınabiliyordu | customer-service.mjs deliverCustomerService ve archiveCustomerJobs, service-runtime.mjs serviceAction ve validService, service-audit.mjs serviceAudit, time-store.mjs createTimeStore | stage5-6-1.test.mjs F01, tests/service-migration561.browser.mjs sold, stage5-6.test.mjs cold load | İkinci tahsilat ve ziyaret yok | Eski sürümde 5.032.200 TL ve 2 ziyaret tekrarlandı. Yeni sürüm bozuk dosyayı reddetti. Geçerli A5.6 açılış ve yeniden açılışında 5.008.400 TL ve 1 ziyaret | Tüm tanıkların silinip dosyanın tutarlı olarak yeniden üretilmesine karşı imza yok |
| A56-F02 P1 | Eşleşen sahte teklif ve defter tutarı yeterli sayılabiliyordu | service-proof.mjs historicalQuote ve chunkProof, service-audit.mjs orders/read/finish, save-archive.mjs compactState | F02, migration561 refund, service-event-stress | Birlikte değiştirilmiş satırlar ve eksik parça reddi | Eski tarifede de sahte toplam, parça, saat, risk, tür, şube ve tarih reddedildi. 77 parça beş okumada eşleşti | İlk mühürden önce bütünüyle kaybolmuş ve hiçbir yerde iz bırakmamış veri geri kurulamaz |
| A56-F03 P2 | Maaş payı için tür, işaret ve üst sınır eksikti | service-audit.mjs entries | F03 payroll | Yalnız ücret giderinde 0 ile maaş arası güvenli tam kuruş | Aktif ve soğuk defterde yedişer bozuk örnek reddedildi. Alansız eski ücret değişmedi | Payı bilinmeyen eski ücretin servis oranı hesaplanmaz |
| A56-F04 P2 | İşlem günü olay tarihinden kopabiliyordu | customer-service.mjs advanceCustomerService ve deliverCustomerService, service-runtime.mjs validService, service-audit.mjs entry/finish | F04 event dates | Parça ve garanti fiili başlangıca, gelir teslimata, iade çözüme eşit | Dört kategoride yanlış günler reddedildi, geçerli kasa korundu | Eski kayıtta fiili başlangıç yoksa yalnız kanıtlanabilen zaman aralığı denetlenir |
| A56-E01 P2 | Kadro, kapasite ve yatırım farkları aynı deneye yüklenmişti | Bu raporun ekonomi bölümü, A5.6 tests/economy56.mjs çıktı karşılaştırması | 365 gün eşleşmiş eski koşuların aritmetiği | Maaş bir kez, yatırım ayrıca | −74.719 TL ve −730.437 TL doğrulandı | Tek deterministik kariyer, yeni yıllık koşu yok |

## Gemini bulgusu

| Bulgu | Kök neden | Dosya ve işlev | Regresyon | Beklenen | Gözlenen | Sınır |
|---|---|---|---|---|---|---|
| P3 | Eski veya etiketsiz modül URL'leri ayrı örnek açıyordu | stage1-3-crm.test.mjs ve stage1-5-logic.test.mjs dahil uygulama ve test içe aktarımları, tools/build-release.mjs buildRelease | stage5-6.test.mjs modül grafiği, stage5-6-1.test.mjs P3 | Tek 0.26-561 anahtarı | 79 uygulama modülü ve test girişleri geçti | Haricî bağımlılıklar ve eski sürümün ayrı test ortamı hariç |

## Güven sınırı

Aktif kapanış kanıtı iş kimliğini müşteri, teslim günü ve kuruşa bağlar. İş arşivlenince ilgili parçanın kimliği, iş ve hareket sayısı, dört kategorinin işaretli kuruş toplamları ve içerik sağlama değeri saklanır. Bu değer kriptografik imza değildir. Parçalar sırayla okunur. Oyun adımında komple tarama yapılmaz. Yeni kayıt döngüsü yoktur. Eski kapanışlar ancak iş, hareket, tarihler ve eldeki CRM izleri mutabık olduğunda üretilir. Yeni para veya yapay ziyaret oluşturulmaz. Yeni tarifeler ileride ayrı revizyon gerektirir.

## E01 — İstanbul, 365 gün, A5.6 kayıtlı deneyleri

| Sabit tutulanlar | Değişen koşul | Gözlem |
|---|---|---|
| Üç mevcut usta, servis kapalı | L4 → L5 | Her iki koşuda 639 satış. İlave 4.200.000 TL yatırım ayrılınca kasa farkı 0 TL. İlk ret sonrası izinli yan sanayi politikası iki seviyede de açıkken katkı farkı 583.898,21 TL. Basit süre 4.200.000 × 365 / 583.898,21 = 2.625,46 gün |
| L4 ve aynı ikinci teklif politikası | İki ustalı işe alım koşusu ile üç mevcut usta | 689 → 639 satış. Personel düzeni ve işe alım geçmişi farklı. Bu gözlem tek başına nedensellik göstermez |
| Üç mevcut usta, aynı seviye | Servis kapalı → ikinci teklif politikası | L4 kasa farkı +1.486.180,78 TL, L5 +2.070.078,99 TL. İki seviyede de satış sayısı 639 → 639 |
| OEM stratejisi, gerçek yükseltme ve gerekli işe alımlar | L4 iki usta → L5 üç usta | +290.281 TL katkı −365.000 TL maaş = −74.719 TL. Galeri nakit farkı −655.718 TL. Yatırım hariç şirket farkı −730.437 TL, yatırımla −4.930.437 TL. Pozitif geri dönüş yok |

−50 satışı müşteri servisinin lift kullanımına bağlayacak kanıt yok. Paylaştırılan ücret muhasebe göstergesidir, ikinci defa düşülmez. Talep, kabul, ücret, fiyat ve çalışma süreleri değişmedi. Finansman beklemesi teklif kabulünde ayrıca modellenmiyor. Bölgesel servis çarpanı devre dışı. Doğal satış müşterisinin servise dönüşü ileride v0.27 CRM kapsamına adaydır. İsim eşleşmesinden bağlantı veya eski ziyaret türetilmez.

## Fiziksel iPhone kabulü

1. Ayrı test adresinde eski kariyerin kopyasını aktar. Kasa, stok, borç, kapora, bekleyen banka havalesi ve arşiv raporlarını karşılaştır.
2. Bekleyen garantiyi karar vermeden kapatıp aç. Çalışan garantinin ilerlemesini ve tek giderini kontrol et.
3. Aynı işi iki sekmede teslim etmeyi dene. Kasa ve servis ziyareti yalnız bir kez artmalı.
4. Geçersiz dosyayı seç. Mevcut kariyer korunmalı. Ardından geçerli dosyayı dışa aktar ve boş profilde tekrar aç.
5. Dikey ve yatay ekranda servis, finans, CRM ve kamera geçişlerini dene. Safari yeniden açıldığında finans geçmişini kontrol et.
