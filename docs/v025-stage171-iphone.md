# MOTOR EMPIRE v0.25 · Aşama 1.7.1

## Fiziksel testten gelen bulgular

17d23dd üzerinde iPhone açılışı, eski kariyer aktarımı, bakiye, borç, stok, çizimler, pazarlık, Türkçe diyaloglar, banka değerlendirmesi, takas, ekspertiz, tahsilat, sadakat, tekrar ziyaret ve Safari yeniden açılışı başarılı bildirildi. 12 ekran görüntüsü yalnız hata analizi için incelendi. Bu sürümün fiziksel onayı bekleniyor.

| Görüntüler | Kontrol |
| --- | --- |
| 4412–4413 | Honda CBR 125R kaporası 5.050 TL ve 29.550 TL bakiye aynı gün alınmış. Dönüşe kadar kilit gerekli. |
| 4414–4417 | Ducati ve Harley-Davidson rezervasyonları ile hesap hareketleri. Son gün, dönüş ve kapora sonucu ayrı izlenmeli. |
| 4421–4423 | RKS RZ 125 için nakit bütçesi yeterli. Kredi tercihi olmayan müşteride başvuru gizlenmeli. Peşinat ve vadeli ödeme doğru. |
| 4424–4426 | Ducati Multistrada için eksik nakit ile seçilen kredi tutarı karışıyor. Retten sonra yetersiz nakitle satış engellenmeli. |

## Kural ve varsayımlar

- Kredi, müşteri talebiyle açılır. Nakit müşterisi krediye yönlendirilemez. Zorunlu kredi, geçerli takas sonrası kalan nakit açığına bağlıdır. Tercihen kredi isteyen müşteride geçerli yeni onay seçilir. Esnek müşteride seçim oyuncudadır. Bütçe yetiyorsa nakit satış yapılabilir. Kredi talebi ve finansal profil taşımayan çok eski teklifler nakit kabul edilir.
- Toplam peşinata kapora dahildir. Takas bedeli düşüldükten sonra kalan satış fiyatı üzerinden kredi değerlendirilir. Takas seçimi anaparayı değiştirirse yeniden başvuru gerekir. Galeri faiz almaz. Banka vadeleri ve faiz formülleri korunmuştur.
- Rezervasyon son gün dahil geçerlidir. Geri dönmeden ödeme tamamlanamaz. Müşterinin teklif ettiği dönüşten bir gün sonrası varsayılan son gündür. Oyuncu süre seçebilir. Dönüş tarihi bulunmayan eski rezervasyonlar son gün teslim edilebilir.
- Yeni davranış oranları ayar olarak belirlenmediği için ilk dönüşte yaklaşık %10 müşteri iptali, %15 ek süre isteği, kalan durumda geri dönüş kullanılır. Ek süre izni yoksa müşteri geri döner. Karar görüşme kimliği ve başlangıç gününden hesaplanır. Tekrar açmak kararı değiştirmez. Kabul edilen ek süre 2 gündür. Nakit bütçesi yeterli ve krediye uygun yeni müşterilerde yaklaşık %10 esnek ve %10 kredi tercihli davranış kullanılır.
- Banka reddi aktif rezervasyonu sözleşmedeki iade kuralına göre sonlandırır. Müşteri iptali, banka reddi ve süre dolumu oyuncu eylemi değildir. Galeri iptali itibarı 2 düşürür. Rezervasyon ve tahsilat, mevcut gün geçişinde ve çevrimdışı ilerlemede işlenir. Yeni zamanlayıcı veya otomatik yedek yoktur.

## iPhone Safari tekrar kontrolü

Mevcut kariyeri değiştirmeden denemek için ayrı bir Safari profilinde yeni kariyer kullan. Aşağıdakiler karşılaştırma örnekleridir. Piyasa, müşteri ve gün değiştikçe rakamlar değişebilir.

1. Kapora alan bir araçta hemen satışı dene. Buton kilitli olmalı. Garajdan tekrar gir, Safari’yi kapatıp aç. Müşteri geri döndüğünde bildirim ve satış düğmesini kontrol et. 34.600 TL bedel ve 5.050 TL kapora için sadece 29.550 TL kalır.
2. Başka bir rezervasyonda galeri iptalini onayla. Tek iade ve sıfırlanan ilgili yükümlülüğü kontrol et. Müşteri iptali ve banka reddi düğmeleri bulunmamalı. Süre dolumu için son günün geçmesini bekle. Satılmayan araç stokta ve ilanda olmalı.
3. Ek süre bildirimi gelirse kabul et. Kapora ikinci kez alınmamalı. Yeni dönüşten önce satış engellenmeli.
4. Kredi istemeyen müşterinin banka panelini kontrol et. Kredi isteyen ve nakdi yeterli müşteride nakit seçimi mümkün olmalı.
5. Ducati örneğinde 719.000 TL bedel ve 361.716 TL bütçe 357.284 TL açık bırakır. Seçilen 251.650 TL peşinatla kredi 467.350 TL olur. 153. gün Hızlı Banka, 12 ay ve 85.650 TL gelirle taksit 57.026,75 TL olduğu için reddeder. Satış kilitli kalmalı. Yeni banka ayrı karar vermeli.
6. RKS örneğinde 151. gün Marmara, 24 ay, 100.650 TL satış ve 24.700 TL peşinatla galeriye ertesi gün 75.950 TL gelir. Bankanın 134.585,76 TL geri ödemesi içindeki 58.635,76 TL faiz kasaya eklenmemeli.
7. Birleşik örnekte 100.000 TL fiyat, 25.000 TL takas, 10.000 TL kapora ve 30.000 TL toplam peşinat seç. Kalan nakit 20.000 TL ve banka anaparası 45.000 TL olmalı. Satılan araç çıkıp takas aracı girmeli. Vade öncesi ve sonrası tekrar açmak ikinci ödeme oluşturmamalı.
8. Dikey ve yatay görünümde düğmeleri, panel seçimlerini ve bildirimleri kontrol et. Kasa karşılaştırmasında günlük giderleri ayrı değerlendir.

## Doğrulama

- Node tam taraması 244/244. Yeni dosyada 20 regresyon bulunuyor. Ek paketleme kontrolleri 2/2.
- 320×568, 390×844, 844×390 ekranlarında birleşik ödeme. WebKit 15 hedefli regresyon ve 5 entegrasyon kontrolü, Chromium 15 hedefli regresyon ve 6 entegrasyon kontrolü. Ek olarak WebKit 1.7 paketinden 1.7.1 paketine arşivli .mec aktarımı, iptal, kesik dosya reddi ve geri yükleme geçti.
- İlk Ducati tarayıcı testi 1. günün düşük faiziyle ret beklediği için iki tarayıcıda zaman aşımına uğradı. 153. günün gerçek ekonomi verisi ile tekrarlandığında 57.026,75 TL taksit ve ret doğrulandı. 151. gün RKS para akışı ayrıca sınandı.
- Ekonomi, CRM ve banka stresleri 100, 1.000, 10.000 günlük kontrol noktalarında geçti. Rakip dengesi 1.000 gün çalıştırıldı. Önceki sentetik 10.000 günlük kayıtta 333 arşiv parçası, 101.022 arşiv satışı ve toplam 101.903 satış doğrulandı. Bu sürümde sıfırdan arşivlemesiz 10.000 günlük tam kariyer tekrarlanmadı.
- Değişen oyun paketinde yalnızca HTML ve altı JavaScript modülü var. time-store.mjs dosyasında sadece oyun modülünün önbellek sürümü yenilendi. Manuel aktarım sayfası, kayıt anahtarları, görseller ve diğer test adresleri değişmedi.
- Girdi ZIP SHA-256 `470a84f25e76514c63799b20f85b22e87ec88be126e7d750e0887d4c9c91c79f`
- Yayın TAR SHA-256 `038136185b1cf69196bcf4ddfb62a341d28881720b5bad97288ee43da381c9aa`
