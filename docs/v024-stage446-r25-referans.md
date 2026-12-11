# Aşama 4.4.6 · R25 S-Y3R3-APC

4.4.4 ve A/B/C görsel onay almadı. R25 2024 için yeni egzoz, malzeme yansımalarını ve boru perspektifini aynı kamerada çözmek için 3B geometri olarak yeniden modellendi. Elliptik karbon kesit, metal ağız bileziği, içte karartılmış çıkış, uç bantları, perçinler, kaynak bilezikleri ve bağlantı yayları ayrı yüzeyler. Karbon doku UV koordinatlarında oluşturuldu ve rozet gövdenin çıkışa yakın görünen yüzüne yerleştirildi.

[Akrapovič’in R25 2024 ürün sayfası](https://www.akrapovic.com/en/moto/product/22346/Yamaha/YZF-R25/2024?brandId=41&modelId=697&yearId=7397) tam ürün ile takılı yan ve arka üç çeyrek görünümleri sağlıyor. Montaj fotoğrafında motosiklet R3 logolu. R25 yerleşimi, fotoğraftaki göreli oranlar ve kaynak sprite bağlantı noktalarıyla eşleştirildi. Ürün fotoğrafları üreticinin CDN’inden yükleniyor. Ölçüler görsel oranları ifade ediyor. Fiziksel ölçü veya CAD dosyası kullanılmadı.

Şeffaf katman 1280×960 çözünürlükte üretildi ve karşılaştırma sırasında 640×480 kaynak koordinatlarına indirilir. Geçişler ayaklık ile grenaj maskelerinin arkasında, iki ön boru grenaj açıklığının içinde. Çalışma ekranı kaynak motosiklet, önceki üretim çizimi ve yeni katmanı koruyor. Oyun kodu yeni katmana bağlı değil.

Render komutu

```sh
blender -b -t 8 -P tools/visual/render-r25-reference.py -- /tmp/r25-reference.png
python -c "from PIL import Image; Image.open('/tmp/r25-reference.png').save('_private/r25-reference-kit.webp', lossless=True, method=6)"
```

Özel paket yolu `_private/r25-reference.html`. Chromium ve WebKit’te 375×812, 390×844 ve 1440×900 görünümlerinde eş ölçekte dört kırpma doğrulandı. Paket ve grafik kontrolleri 35/35 geçti. Fiziksel iPhone görsel değerlendirmesi açık.
