# v0.22 · Hasar sistemi Grup 5

Grup 4 fiziksel iPhone’da görsel olarak onaylandı. Mevcut 40 motosiklet ve 127 model yılı korundu. Grup 5, on motosiklet ve 37 model yılı ekler. Görsel hasar toplam **50 motosiklet ve 164/519 model yılını** kapsar. **355 model yılı** açık, tamamlanma **%31,60**.

| Grup 5 pilotu | Desteklenen model yılları | Kaynak çizim yılı |
| --- | --- | --- |
| Yamaha Ténéré 700 2024 | 2024 | 2024 |
| BMW G310 GS 2021 | 2021–2024 | 2021 |
| BMW G310 R 2021 | 2021–2024 | 2021 |
| Ducati Multistrada V4 2024 | 2021–2024 | 2021 |
| Royal Enfield Himalayan 450 2024 | 2024–2025 | 2024 |
| Kawasaki Z1000 2014 | 2014–2020 | 2014 |
| Kawasaki ZX-10R 2021 | 2021–2024 | 2021 |
| Suzuki GSX-S750 2017 | 2017–2021 | 2017 |
| CFMoto 450NK 2024 | 2023–2025 | 2023 |
| CFMoto 650NK 2021 | 2021–2023 | 2021 |

Yıllar onaylı envanter ve çalışma anında yüklenen kaynakla doğrulandı. Yamaha Ténéré 700’de 2019–2023 yılları farklı çizim (`yamaha-tenere700-2019.webp`) kullandığı için 2024 pilotu yalnızca 2024 yılını kapsar. Ducati Multistrada V4 2024 katalogdaki `ducati-multistrada` (`2d-pilot/ducati-multistrada-2021.webp`) çizimini, CFMoto 450NK 2024 ise `2d-pilot/cfmoto-450nk-2023.webp` çizimini kullanır. [519 model yılı envanteri](v0211-grafik-envanteri-519.csv) · [Onaylı kasa eşleştirmeleri](v0211-approved-2d-map.json)

BMW G310 R, Ducati Multistrada ve CFMoto 650NK çizimlerinde ayrı dış ön sinyal lensi seçilemediği için `signal` bölgesi tanımlanmadı. Kawasaki ZX-10R’de sürtünme izleri yan grenajda, çatlak ve kenar kaybı alt grenajda ayrı poligonlara kırpılır. Önceki hasar çizicisi ve ekspertiz görünürlük filtresi kullanılır. 519 model yılı, 1.068 fabrika rengi, ekonomi, kayıt ve arıza kuralları korunur.

52 odaklı Node testi (`visual-damage`, `damage`, `graphics`, `sprite`, `game`, `hotfix`; tam paket 175/175), 4 Chromium ve 4 WebKit tarayıcı testi geçti (434 parça bölgesinde sınırlar, sızıntı ve şiddet farkı, yeni pilotların açık ve koyu fabrika renkleriyle kontrol edildi; Kawasaki Z1000 2020 garaj tamirinde ekspertizden önce gizli hasar görünmedi ve tamir sonrası çizim sağlam referansla piksel düzeyinde eşleşti). Grup 5 fiziksel iPhone görsel onayı bekleniyor.
