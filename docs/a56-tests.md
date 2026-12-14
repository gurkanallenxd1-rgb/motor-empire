# 0.26 · 5.6 — test ve performans raporu

## Doğrulama kapsamı

| Paket | Geçen | Açıklama |
|---|---:|---|
| Node | 322/322 | 15 A5.6 senaryosu dahil. İki tam uzun kariyer testi isimle hariç tutuldu. |
| Paketleme | 2/2 | Public ve private |
| live-prices Chromium | 128/128 | Tek koşu |
| live-prices WebKit | 128 farklı | Kesinti öncesi 65, sonrasında 62, düzeltilen satış testi 1. İsim kümesi Chromium ile aynı. |
| Satış, finans ve müşteri servisi | 14/14 | stage1-6 ve customer-service tarayıcı paketleri |
| Servis masası | 6/6 + 2/2 | Yön değişimi, gerçek renk ve sütun, kamera, paketler ve personelsiz durum |
| Garanti, finans, CRM | 6/6 | 390 genişlikte iade ve geçerli sağlama toplamlı bozuk arşiv reddi, diğer boyutlarda tamir |
| İki sekmede teslimat | 6/6 + 6/6 | Web Locks ve zorlanmış IndexedDB yedeği, tek parça gideri ve tek gelir |
| Gerçek .mec | 8/8 | Her motorda v0.25, v0.26, karar bekleyen ve çalışan garanti. Her profilde 400 satış, 399 finans noktası, iki arşiv, rezervasyon, bekleyen ve tamamlanan havale |
| Aktarım kurtarma | 1/1 | WebKit kesilmiş dosya, iptal, arşiv, yedek ve geri yükleme |
| Sahne | 6/6 | Kamera, ölçek, boşta çizim ve hızlı şube geçişi |
| Görsel kaynak ömrü | 10/10 | Gecikmiş yükleme, manifest, görsel yeniden deneme, sürüm ve şube geçişi |
| Parça ve yükseltme | 2/2 | Toplu ve tekli seçim, tamir, yükseltme |
| Hızlandırılmış servis olayları | 2.000 gün | 3.004 teslim, 19 garanti onarımı, 29 iade, 6.058 benzersiz finans kaydı, 4.304 arşivlenmiş iş, 77 parça |

Paketler ortak davranışları da kontrol eder. Satırlar toplanarak benzersiz test sayısı türetilmemelidir. 1.000 ve 10.000 günlük tam kariyer simülasyonu çalıştırılmadı. Uzun adımlı oran ve değişmezlik birim testleri tam kariyer değildir. Node komutunda kullanılan filtre aşağıdadır.

```sh
node --test --test-isolation=none --test-skip-pattern='^(1000-day rival balance|100 and 1000 day economy simulations)'
```

## İlk hatalar ve tekrarlar

- WebKit satış testinde boş ekspertiz bulgularıyla hasar gizleme stratejisi deneniyordu. Yalnız bu senaryoda gerçek tam ekspertiz sonucu sağlandı. Satış kuralı ve testin dört çözüm, tek tazminat beklentileri korundu. Tekrar geçti.
- WebKit’te 844 → 390 geçişinde boş HTML sayfasında da düzen genişliği 844 kaldı. Yakınlaştırılmamış görünümde eski genişlik tespit edilirse aynı viewport bildirimi yeniden uygulanıyor. Ek zamanlayıcı yok. Üç boyut ve ters yön tekrarları geçti.
- İlk CRM testi Müşteriler sekmesini açmadan gizli özete dokunmayı deneyerek zaman aşımına uğradı. Gerçek gezinme sırası düzeltildi. Son statik pakette altı hedefli akış geçti.
- WebKit’in katalog çalışması ortam kesintisinde 400 model-yılında durdu. Kalan 120 ve sonraki testler ayrı çalıştı. Bazı geniş tarayıcı koşuları geliştirme sırasında alındı. Son etiket değişikliğinden sonra tüm katalog tekrarlanmadı. Statik modül kontrolü 78 modülü, servis ağı 66 uygulama modülünü kapsadı.
- Ekran görüntülerinde kartların alt menüyle çakışması kontrol edildi. Odak alanlarına kaydırma boşluğu eklendi. Üç paketin dokunma yüksekliği en az 44 CSS piksel. Fiziksel cihaz onayı bekleniyor.

## A5.5 → A5.6 performansı

Aynı makinede sıralı Playwright koşuları, ekran görüntüsü alınmadan, her seviye ve motor için bir açılış ve dört yakınlaştırma hareketi. Açılış servis sahnesinin hazır olma süresidir. Süreler ms. Yığın örneği yalnız Chromium JavaScript belleği, cihaz RAM’i veya tepe bellek değildir. Tekil süreler kalıcı hız değişimini kanıtlamaz.

| Motor | Seviye | Dolu lift | Açılış | Medyan kare | P95 kare | JS yığını, bayt |
|---|---:|---:|---|---|---|---|
| webkit | 1 | 1 | 381 → 281 | 16 → 16 | 17 → 17 | — |
| webkit | 2 | 2 | 327 → 288 | 16 → 16 | 17 → 17 | — |
| webkit | 3 | 3 | 280 → 280 | 16 → 16 | 17 → 17 | — |
| webkit | 4 | 5 | 235 → 308 | 16 → 16 | 17 → 17 | — |
| webkit | 5 | 8 | 335 → 295 | 16 → 16 | 17 → 17 | — |
| chromium | 1 | 1 | 161 → 218 | 16.7 → 16.7 | 16.7 → 16.7 | 11155833 → 11024175 |
| chromium | 2 | 2 | 185 → 215 | 16.7 → 16.7 | 16.7 → 16.7 | 10394905 → 11118981 |
| chromium | 3 | 3 | 173 → 220 | 16.7 → 16.7 | 16.7 → 16.7 | 10940887 → 10594201 |
| chromium | 4 | 5 | 228 → 296 | 16.7 → 16.7 | 16.7 → 16.7 | 10621789 → 9972443 |
| chromium | 5 | 8 | 191 → 254 | 16.7 → 16.7 | 16.8 → 16.8 | 10710861 → 11026031 |
