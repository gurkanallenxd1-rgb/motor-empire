# Ekonomi ve finans
Aşağıdaki değerler uygulama anlık görüntüsüdür. Denge için kesin kabul verilmedi.

- dealer-core.mjs içinde showroom seviye 1–5 sergi kapasiteleri 2/4/6/10/16, depo seviye 0–5 kapasitesi 0/5/10/20/40/80. Siparişte yoldaki adetleri held ile hesaba kat. Avans ve fiziksel stok aynı anda iki varlık olarak yazılmamalı.
- Başvuru, onay ve aktivasyon ayrı aşamalar. Askıya alınma ve fesihte güncel şubeyi yeniden denetle. factory.mjs 2025 üretim çizelgesini katalog yılı ve renklerle süzer. MT-09 için döngü 28 gün ve parti 1. Başlangıç limiti ve parti boyu ayrı değerler. Şubeler aynı üretim havuzunu kullanır.
- Sipariş → ödeme → hazırlık → sevk → varış → PDI → satışa uygunluk. Ortak liftleri ekspertiz ve müşteri işi de kullanır. Demo dönüşündeki kilometreyi ve ikinci el geçmişini koru. Garanti teslimden başlar.
- finance-view.mjs özetinde serbest nakit = kasa − kapora yükümlülüğü. Toplam borç = banka + fabrika. Toplam yükümlülük = borç + kapora. Net servet = toplam varlık − yükümlülük. Prim, kampanya ve garanti alacakları tahsil edilene kadar nakit değildir. Anapara ve faizi ayrı izle.
- Örnek mutabakat için kasa 100, kapora 15, banka 20 ve fabrika 30 ise serbest nakit 85, borç 50, yükümlülük 65 olmalı. Bunlar örnek birimlerdir. Net servet için stok, diğer varlık ve alacakları ayrıca hesapla.
- İzlenecek ölçüler marka başına stokta gün, kaçan sipariş, müşteri dönüşümü, PDI bekleme süresi, birim brüt marj, faiz sonrası sonuç ve gecikme. Arz testinden satış tahmini çıkarma. tests/audit46.mjs ve docs/backup içindeki üretim serileri başlangıç kanıtıdır.
