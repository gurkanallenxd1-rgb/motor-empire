# v0.22 · Hasar sistemi Grup 6

Grup 5 fiziksel iPhone’da görsel olarak onaylandı. Mevcut 50 motosiklet ve 164 model yılı korundu. Grup 6, üç 10’ar motosikletlik bölüm (6A, 6B, 6C) halinde toplam **30 motosiklet ve 131 model yılı** ekler. Görsel hasar toplam **80/101 motosiklet ve 295/519 model yılını** kapsar. **224 model yılı** açık, tamamlanma **%56,84**. Doğrulanan parça bölgesi sayısı 434’ten **679’a** (+245) çıktı.

## Eklenen 30 motosiklet ve desteklenen model yılları

| Bölüm | Grup 6 pilotu | Desteklenen model yılları | Yıl sayısı |
| --- | --- | --- | --- |
| 6A · Sport | Yamaha R6 2020 | 2017–2020 | 4 |
| 6A · Sport | Yamaha R7 2025 | 2022–2025 | 4 |
| 6A · Sport | Kawasaki Ninja 400 2023 | 2018–2023 | 6 |
| 6A · Sport | Kawasaki ZX-6R 2025 | 2024–2025 | 2 |
| 6A · Sport | BMW M 1000 RR 2024 | 2023–2024 | 2 |
| 6A · Sport | Ducati Panigale V2 2024 | 2020–2024 | 5 |
| 6A · Sport | Ducati Panigale V4 2024 | 2022–2024 | 3 |
| 6A · Sport | Aprilia RS 660 2024 | 2021–2024 | 4 |
| 6A · Sport | Suzuki GSX-R600 2017 | 2011–2017 | 7 |
| 6A · Sport | Suzuki GSX-R750 2017 | 2011–2017 | 7 |
| 6B · Naked | Yamaha MT-125 2025 | 2020–2025 | 6 |
| 6B · Naked | Kawasaki Z125 2024 | 2019–2024 | 6 |
| 6B · Naked | Kawasaki Z400 2023 | 2019–2023 | 5 |
| 6B · Naked | BMW F 900 R 2024 | 2020–2024 | 5 |
| 6B · Naked | Ducati Monster 2024 | 2021–2024 | 4 |
| 6B · Naked | Ducati Streetfighter V4 2022 | 2020–2022 | 3 |
| 6B · Naked | KTM 200 Duke 2024 | 2020–2024 | 5 |
| 6B · Naked | Aprilia Tuono 660 2024 | 2021–2024 | 4 |
| 6B · Naked | Triumph Trident 660 2024 | 2021–2024 | 4 |
| 6B · Naked | Triumph Street Triple 765 2025 | 2023–2025 | 3 |
| 6C · Touring / Adventure / Scooter / Sport | Yamaha Tracer 9 2024 | 2021–2024 | 4 |
| 6C · Touring / Adventure / Scooter / Sport | Honda Africa Twin 2023 | 2020–2023 | 4 |
| 6C · Touring / Adventure / Scooter / Sport | Honda NC750X 2024 | 2021–2024 | 4 |
| 6C · Touring / Adventure / Scooter / Sport | Honda ADV 350 2024 | 2022–2024 | 3 |
| 6C · Touring / Adventure / Scooter / Sport | Yamaha XMAX 250 2022 | 2018–2022 | 5 |
| 6C · Touring / Adventure / Scooter / Sport | RKS Freccia 150 2025 | 2022–2025 | 4 |
| 6C · Touring / Adventure / Scooter / Sport | Kuba Bluebird 125 2025 | 2022–2025 | 4 |
| 6C · Touring / Adventure / Scooter / Sport | KTM RC 390 2024 | 2022–2024 | 3 |
| 6C · Touring / Adventure / Scooter / Sport | Aprilia RS 125 2024 | 2021–2024 | 4 |
| 6C · Touring / Adventure / Scooter / Sport | Benelli TNT 125 2024 | 2018–2024 | 7 |

## Teknik kararlar ve görsel doğrulama

- Yıllar onaylı envanter (`v0211-grafik-envanteri-519.csv`) ve çalışma anında yüklenen kaynaklarla doğrulandı; her bölümün (6A: +44 yıl, 6B: +45 yıl, 6C: +42 yıl) ardından regresyon kontrolü yapıldı.
- Scooter sınıfındaki `honda-adv350`, `yamaha-xmax250`, `rks-freccia150` ve `kuba-bluebird125` çizimlerinde depo gövde altında kaldığı için yapay `tank` bölgesi eklenmedi.
- Gövdeye gömülü veya ayrı dış saplı ön sinyali seçilemeyen supersport modellerde (6A’nın 10 modeli ile `ktm-rc390` ve `aprilia-rs125`) ve `ducati-streetfighter-v4`, `aprilia-tuono660`, `honda-adv350`, `yamaha-xmax250`, `rks-freccia150` çizimlerinde yapay `signal` bölgesi tanımlanmadı.
- Sola bakan `benelli-tnt125:2024` çiziminde parça poligonları ve ayna/sinyal/manet konumları gerçek sol-ön siluete göre hizalandı.
- Önceki 50 motosikletin hasar düzeni, 519 model yılı, 1.068 fabrika rengi, parça bazlı tamir temizliği, ekspertiz öncesi gizli arıza kuralı, ekonomi, kayıt ve arıza kuralları korundu.
- `_private/damage-preview.html` üzerindeki eski `Grup 1` başlığı `Grup 6` olarak güncellendi ve 30 yeni model karşılaştırma ekranına eklendi.

## Doğrulama özeti

- **Node testleri:** 175/175 tam Node paketi (`node --test *.test.mjs`) ve 52/52 odaklı hasar/grafik/oyun testi geçti.
- **Tarayıcı testleri (`v0.22` kapsamı):** 4/4 Chromium ve 4/4 WebKit testi geçti; 80 pilotta 679 parça bölgesi, açık ve koyu fabrika renkleri, 0 piksel sızıntısı, `320×568`, `390×844`, `844×390` mobil görünümleri, parça bazlı tamir ve ekspertiz öncesi gizli hasar kuralı doğrulandı.
- **Ortam notu:** Test ortamında Node `v18.20.4` yüklü olduğu ve Node 22+ bulunmadığı için `tests/live-prices.browser.mjs` içindeki `Promise.withResolvers()` kullanan Test `#73` çalıştırılamadı/Node 18 uyumsuzluğu nedeniyle hariç tutuldu.
- Grup 6 fiziksel iPhone görsel onayı bekleniyor.
