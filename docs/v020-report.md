# v0.20 reklam ve pazarlama doğrulaması

Temel sürüm v0.19, PR #40 ve `c9b2926` commit’i.

## Kararlar ve katsayılar

- Reklam, gerçek para tahsil edildikten sonra ek müşteri görüşmesi oluşturabilir. Trafik aynı müşteri profili, teklif, pazarlık, rakip seçimi ve müdür kâr eşiğine girer. Kasa veya stok doğrudan reklamdan oluşmaz. Satışta tek reklam kimliği saklanır. İade edilen işlem reklamın satış ve brüt kâr toplamından çıkar. Kazanılan müşteri sayısı kabul edilen ücretli görüşmeleri sayar. Aynı kişinin daha sonra başka bir ilana gelmesi ayrı görüşmedir.
- Alt sınır, 250 TL günlük şube gideri ile 500–1.250 TL satış/müdür maaşı ölçeğindeki 250–900 TL aralığında. Günlük üst sınır 50.000 TL, süre 1–90 gün ve eşzamanlı açık kampanya sınırı 12. Ücret yalnızca aktif günlerde alınır. Finans Merkezi reklamı işletme gideri olarak okur. Oyuncuda tüm şubelerin en az bir günlük işletme gideri ile borç tamponu, rakipte kendi işletme rezervi korunur. Ödeme karşılanamıyorsa kampanya durur.
- Erişim artışı logaritmik. Aynı reklamverenin aynı ile gün içinde ayırdığı bütçeler, logaritmik eğrinin kalan bölümünü kullanır. Bu yüzden bütçeyi parçalara bölmek aynı platformda yeniden başlangıç erişimi vermez. İl nüfus etkisi sınırlı, önceki günün il bazlı rekabet bütçesi ise doygunluk oluşturur. İlan fiyatı/değeri, kategori uyumu, oyun talebi, stok çeşitliliği, itibar, şehirler arası mesafe ve satış personeli ek görüşmeleri etkiler. Şube başına en çok sekiz ek görüşme ve motosiklet başına en çok beş aktif görüşme sınırı vardır.
- Rakip reklam kararı 21 oyun günlük aralıklarla değerlendirilebilir. Rakip en az iki yakın dönem satış ve iki hazır motosiklet arar. Dört günlük teklifin bütçesi 14 günlük kârın %5,5’i ve rezerv üstü nakdin %2,5’i ile sınırlıdır. Günlük üst sınır 2.200 TL. Rakip kârı ve kasası, reklam ücretini içerir.
- Satış indirimleri %1–25 aralığında. Hafta sonu oyunun 6. ve 7. günlerine, sezon sonu her 90 günlük dönemin son yedi gününe, stok eritme en az 14 gündür bekleyen stoka uygulanır. Diğer seçenekler tek motosikleti ve geri dönen müşteriyi hedefler. Uygun yeni görüşmeye en yüksek tek indirim uygulanır. Açık teklifler, Yusuf ve mevcut fiyatlandırma/pazarlık algoritmaları korunur. İlan fiyat aralığı indirimin öncesindeki ilan fiyatına göre değerlendirilir.

| Kanal | Asgari TL/gün | Erişim katsayısı | Görüşme niyeti |
| --- | ---: | ---: | ---: |
| Instagram | 300 | 125 | %0,44 |
| TikTok | 250 | 190 | %0,25 |
| Facebook | 250 | 110 | %0,48 |
| Google | 450 | 80 | %0,75 |
| Yerel billboard | 700 | 155 | %0,32 |
| İlan öne çıkarma | 350 | 65 | %0,90 |
| Influencer iş birliği | 900 | 225 | %0,39 |

Bu katsayılar oyunun ölçeği içindir. Örneğin ilan platformu daha az gösterimden daha yüksek niyetli kitle, TikTok daha geniş erişimden daha düşük niyet üretir. Harici platformlarda reklam satın alınmaz. Tahmin satış garantisi vermez.

## Kayıt ve mobil kontroller

`motor-empire.v9`, eski anahtarların taşıma yolları, gzip, kayıt kilidi ve 60 günlük çevrimdışı sınır kullanılır. Kampanya alanları isteğe bağlıdır. Eski kayıtlar kampanya geçmişi eklenmeden yüklenir. Reklam, mevcut gün kapanışında ödenir. Aynı günün ikinci kez tahsil edilmesi engellenir. 98 orijinal katalog dosyası, mevcut garaj varlıkları ve motorları korunur.

- [390×844 kampanya formu](v020-kampanya.png)
- [390×844 performans ve kampanya görünümü](v020-merkez.png)

Ekranlar ve Safari boyutları Playwright WebKit ile denendi. Fiziksel iPhone testi yapılmadı. Uzun kayıtların fiziksel Safari kotası ve kaynak kısıtlı cihaz performansı açık.

## Dengeli başlangıç karşılaştırması

`node tests/marketing-simulation.mjs ads` ve `node tests/marketing-simulation.mjs control` çalıştır. İki koşu da 5 milyon TL net varlık, İstanbul ve Çanakkale şubeleri, aynı dört personel rolü ve otomasyon eşikleriyle başlar. Reklamlı koşuda iki şube 350 ve 250 TL günlük bütçeli reklamları 30 günde bir yeniler. Rakipler de uygun olduklarında reklam verir. Kontrolde iki tarafın reklamı kapalıdır.

Kampanyanın raporladığı brüt kâr, reklama atfedilen satışların gerçekleşen fiyatından maliyetleri düşer. Atfedilen kâr, reklam sayesinde ek olarak elde edilen kârla aynı ölçüm değildir. İki koşu arasındaki net varlık farkı bu karşılaştırma için daha uygun göstergedir. Sonuçlar tek pazar dizisine aittir ve her oyuncu profili için getiri taahhüdü oluşturmaz.
