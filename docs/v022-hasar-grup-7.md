# v0.22 · Hasar sistemi Grup 7 (Final Hasar Kapsamı)

Grup 6 fiziksel iPhone’da görsel olarak onaylandı. Mevcut 80 motosiklet ve 295 model yılı korundu. Grup 7 ile kalan **21 motosiklet** (33 gövde) ve önceki 80 motosikletteki eksik **28 yeni gövde + 2 birebir SHA-256 doğrulamalı kasa** (toplam **224 eksik model yılı**) kapsama alındı. Görsel hasar desteği **101/101 motosiklet ve 519/519 model yılı (%100)** hedefine ulaştı. Doğrulanan toplam kasa düzeni **141**, toplam parça bölgesi **1.186** (+507) ve fabrika rengi **1.068** olarak korundu.

## Eklenen 21 yeni motosiklet ve desteklenen model yılları

| Bölüm | Marka ve Model | Desteklenen model yılları | Gövde sayısı |
| --- | --- | --- | --- |
| 7A · Commuter / Naked / Sport / Scooter | Honda CB 125F | 2016–2020 (2016), 2021–2024 (2021) | 2 |
| 7A · Commuter | Yamaha YBR 125 | 2009 (2009), 2010–2017 (2012) | 2 |
| 7A · Commuter | Suzuki GN 125 | 2005–2018 (2005) | 1 |
| 7A · Naked | TVS Apache RTR 160 | 2016–2019 (2016), 2020–2021 (2020), 2022–2024 (2022) | 3 |
| 7A · Commuter | Mondial Drift L | 2016 (2016, sola bakan), 2017–2023 (2020) | 2 |
| 7A · Sport | Honda CBR 125R | 2011–2017 (2011) | 1 |
| 7A · Scooter | Yamaha Delight 125 | 2018–2020 (2018), 2021–2025 (2021) | 2 |
| 7A · Naked | KTM Duke 390 | 2017–2022 (2017), 2023 (2023) | 2 |
| 7A · Naked | Bajaj Dominar 400 | 2019–2021 (2019), 2022–2025 (2023) | 2 |
| 7B · Scooter | RKS Arome 125 | 2021–2025 (2021) | 1 |
| 7B · Sport | Kawasaki Ninja 250 | 2013–2017 (2013) | 1 |
| 7B · Cruiser | Ducati Diavel | 2023–2025 (2023) | 1 |
| 7B · Sport | KTM RC 125 | 2017–2021 (2017) | 1 |
| 7B · Sport | Suzuki GSX-R125 | 2017–2021 (2017) | 1 |
| 7B · Sport | CFMoto 250SR | 2022 (2022), 2023–2025 (2023) | 2 |
| 7B · Sport | CFMoto 675SR-R | 2025 (2025) | 1 |
| 7B · Cruiser | Harley-Davidson Iron 883 | 2016 (2016), 2017–2022 (2017) | 2 |
| 7B · Cruiser | Harley-Davidson Sportster S | 2021–2024 (2021) | 1 |
| 7B · Commuter | Mondial 125 UAG | 2015–2022 (2015) | 1 |
| 7B · Cruiser | Royal Enfield Classic 350 | 2021–2023 (2021), 2024 (2024) | 2 |
| 7B · Scooter | Vespa Primavera 125 | 2021–2023 (2021), 2024 (2024) | 2 |

## Önceki modellerde tamamlanan eksik model yılları (Bölüm 7C)

- **Bajaj Pulsar NS200:** 2015–2016 (2015), 2017–2022 (2017), 2023 (2023)
- **Yamaha MT-25:** 2016–2019 (2016), 2025 (2025)
- **Yamaha R25:** 2015–2018 (2015), 2019–2023 (SHA-256 doğrulamalı `2024` kasası), 2025 (2025)
- **Yamaha MT-07:** 2014–2017 (2014), 2018–2020 (2018), 2021–2024 (2021)
- **Yamaha MT-09:** 2021–2023 (2021)
- **Honda CB 250R:** 2018–2021 (2018)
- **Honda CBR 250R:** 2011–2013 (2011)
- **Honda PCX 125:** 2021–2024 (2021)
- **Honda Forza 250:** 2018–2020 (2018), 2021–2022 (2021)
- **KTM Duke 250:** 2017–2021 (2017)
- **Kawasaki Z900:** 2017–2019 (2017), 2020–2024 (2020)
- **Yamaha MT-03:** 2020–2024 (2020)
- **Yamaha TMAX 560:** 2020–2021 (2020)
- **Yamaha Ténéré 700:** 2019–2023 (2019)
- **Honda CB 125R:** 2021–2023 (2021)
- **Honda CB 650R:** 2019–2020 (2019)
- **Honda CBR 650R:** 2019–2020 (2019)
- **Honda CBR 1000RR-R:** 2020 (2020)
- **BMW R 1300 GS:** 2025 (SHA-256 doğrulamalı `2024` kasası)
- **Suzuki GSX-R1000:** 2017–2018 (2017)
- **CFMoto 450SR:** 2023 (2023)

## Teknik kararlar ve görsel doğrulama

- Scooter sınıfındaki `yamaha-delight125`, `rks-arome125`, `vespa-primavera125`, `honda-pcx125` (2021), `honda-forza250` (2018, 2021) ve `yamaha-tmax560` (2020) çizimlerinde depo gövde altında kaldığı için yapay `tank` bölgesi tanımlanmadı.
- Gövdeye entegre veya dış sapı seçilemeyen ön sinyalli sport/cruiser modellerde (`honda-cbr125r`, `kawasaki-ninja250`, `ducati-diavel`, `ktm-rc125`, `suzuki-gsxr125`, `cfmoto-250sr`, `cfmoto-675srr`, `honda-cbr250r`, `honda-cbr650r`, `honda-cbr1000rr-r`, `suzuki-gsxr1000`, `cfmoto-450sr` ve scooterlar) yapay `signal` bölgesi oluşturulmadı.
- Sola bakan `mondial-drift-l:2016` çiziminde `character[1] = 1` ve poligonlar gerçek sol-ön siluete göre hizalandı.
- Önceki 80 motosikletin hasar düzeni, 519 model yılı, 1.068 fabrika rengi, parça bazlı tamir temizliği, ekspertiz öncesi gizli arıza kuralı, ekonomi, satış, reklam, rakipler, otomasyon ve kayıt sistemleri korundu.
- `_private/damage-preview.html` ve `_private/damage-preview.mjs` Grup 7’ye güncellendi; kapsam sayaçları gerçek eşleştirmelerden dinamik hesaplanıyor.

## Doğrulama özeti

- **Node testleri:** **175/175** tam Node paketi (`node --test *.test.mjs`), **22/22** odaklı görsel hasar/grafik testi ve **2/2** yayın paketi testi (`node tests/release-package.mjs`) geçti.
- **Tarayıcı testleri (Node v22.24.0 + Playwright):** `tests/live-prices.browser.mjs` içindeki **14/14** `v0.22`/2D/WebKit testi (Test `#73` dahil, 519 pilot, 1.186 parça bölgesi, açık/koyu fabrika renkleri, 0 piksel sızıntısı, tamir temizliği, ekspertiz öncesi gizli arıza) geçti.
- **WebKit mobil ekran doğrulaması:** `320×568`, `390×844` ve `844×390` boyutlarında `damage-preview.html` (519 seçenek, 0 taşma, 0 hata) ve ana oyun doğrulandı.
- **Kapsam dışı / zaman aşımı notu:** `tests/live-prices.browser.mjs` paketindeki 58 tarayıcı testinin tamamını tek seferde sırayla çalıştırma denemesi 590 sn komut zaman aşımına takıldı; `v0.22`, 2D pilot, Test `#73` ve WebKit mobil testleri ayrı koşuda %100 geçti.
- Grup 7 fiziksel iPhone görsel onayı bekleniyor.
