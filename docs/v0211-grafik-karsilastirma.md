# v0.21.1 · Genel grafik karşılaştırması

Özel pakette Piyasa ekranındaki görsel denetim bağlantısı 101 motosikletin 519 model yılını açar. Marka, model araması, ilk ve son yıl, çizim yolu ve denetim durumu birlikte filtrelenir. Her model yılı doğrudan bağlantıyla açılabilir. Grup 8–17 ekranları ayrı bağlantılarda çalışır. [Özel test ekranı](https://motor-empire-v0211-iphone.affablerosemary16.chatgpt.site/visual-audit.html?dev=1)

| Planlanan kaynak | Model yılı |
| --- | ---: |
| Yeni pilot | 461 |
| Özgün KTM 1390 | 1 |
| Eski atlas | 44 |
| Eski bağımsız çizim | 13 |
| **Toplam** | **519** |

Karşılaştırma seçili yılın fiilen yüklenen görselini, planlanan kaynağını, önceki katalog yılını ve KTM 1390 2024 referansını aynı zeminde gösterir. Ortak görünüm çözünürlük oranlarını korur. 1:1 görünüm her kartta piksel boyutunu kullanır. Boya A ve B katalog paletlerinden seçilir. Maske, maskesiz alan ve alfa sınırı ayrı incelenir. Planlanan dosya yolu ve boyutu, yüklenen çizimin yolu ve boyutu, maske ölçüsü, geçici hata ve yeniden deneme durumu ayrı gösterilir.

Liste gezinirken görsel isteği oluşturmaz. Seçimden sonra yalnızca görünür karşılaştırma kartları yüklenir. Bir seçimin en fazla dört kartı vardır. Seçim değiştiğinde eski kartlar kaldırılır. Oyunla ortak görsel çözümleyici ve sınırlı varlık önbellekleri kullanılır.

## İnceleme önceliği

- **Yüksek.** Duke 125, 250, 790, 890, 990 ve 1290’ın envanterde işaretli kaynakları kasa şüphesi olarak gösterilir. 125 ve 250’de depo ve gövde hacmi, 990’da far ve gövde, 1290’da model donanımı yeniden karşılaştırılmalıdır. Bluebird 125 2022 çiziminde 50 cc referansı kullanıldığı için uyumsuzluk işaretlidir. [Denetim tabanı](v0211-grafik-envanteri-519.csv) · [Kasa envanteri](v0211-kasa-envanteri.md)
- **Orta.** 57 eski model yılı ile Freccia 150, Mondial 125 UAG ve envanterdeki CFMoto 250NK, 650NK ve 800NK perspektif bulguları işaretlidir. NS 200 2024 kaynak çizimindeki boya kapsamı ayrıca işaretlidir. [Proje denetimi](v0211-proje-denetimi.md)
- Kasa kanıtı ve görsel kalite ayrı alanlardır. Ortak çizim kullanan katalog yılları birbirine bağlanır. Üretici kanıtının bulunduğu satırlarda kasa kaynağı ayrıca açılabilir. 519 yılın baştan sona üretici belgeleriyle görsel doğrulaması ve fiziksel iPhone bellek ölçümü sonraki denetimde yapılacak. [Uygulama planı](v0211-grafik-karsilastirma-plani.md)

## Doğrulama

171 Node testi ile 22 grafik ve paket kontrolü geçti. Paket kontrolü, 519 benzersiz model yılı ve 462/57 dağılımının yanı sıra karşılaştırma dosyalarının özel çıktıya dahil edilmesini denetler. WebKit 27.2’de 320 × 568 ve 390 × 844 görünümünde filtreler, boya değişimi, 1:1 ölçü, görünür alan yüklemesi, seçili yıla doğrudan bağlantı, geçici 404 sonrası toparlanma, hatalı maske ölçüsü ve Grup 17 doğrulandı. Canlı paket simülasyonunda özel adresler HTTP 404 verdi.
