# Aşama 4.4.7 · R25 S-Y3R3-APC

4.4.6 Blender modeli üzerinden ilerlenerek susturucunun çapı ve eksen açısı, ürünün tam ve montajlı görünümleriyle tekrar karşılaştırıldı. Fotoğraflar göreli oran ve bağlantı referansı olarak kullanıldı. Ürün ölçülerinin fiziksel doğrulaması yok. [Akrapovič ürün sayfası](https://www.akrapovic.com/en/moto/product/22346/Yamaha/YZF-R25/2024?brandId=41&modelId=697&yearId=7397)

Karbon için iki üstten iki alttan geçen, bir sıra kaydırılmış dimi deseni ve yay uzunluğuna dayalı UV’ler kullanıldı. İşlenmiş çelik ağız bileziği halka olarak modellendi ve çıkışın içi karanlık bırakıldı. Rozet çıkışa yakın yana taşındı. Kelepçe perçinleri, kaynak halkaları ve gergi yayları belirginleştirildi. Ön manifold için ayrı yumuşak ışık ve bağlantı borusu için daha açık fırçalı çelik kullanıldı.

Özgün katman 2560×1920 çözünürlükte render edildi. Alfa önceden çarpılarak Lanczos ile 640×480’e küçültüldü. Özel `_private/r25-photoreal.html` sayfası 4.4.4, 4.4.6 ve 4.4.7’yi aynı ölçek ve bölgede gösteriyor. 4.4.6 rasteri değiştirilmedi. Onay bekleyen 4.4.7 katmanı oyun içi çizim sistemine bağlı değil.

```sh
blender -b -t 8 -P tools/visual/render-r25-reference.py -- /tmp/r25-447.png
python -c "from PIL import Image; Image.open('/tmp/r25-447.png').convert('RGBa').resize((640,480),Image.Resampling.LANCZOS).convert('RGBA').save('_private/r25-photoreal-kit.webp',lossless=True,method=6)"
```
