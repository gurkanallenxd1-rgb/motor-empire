# MOTOR EMPIRE · v0.27 A4.7.1.1 · CHANGELOG

- A4.7.1.1 · 1049b79 geliştirici tercihi ve güncel şube yetkisi. e41bd8b ortak tarayıcı depolama testi. Sites 17 mobil gösterge. Fiziksel 6/6.
- A4.7.1 · c8c4038 ve 8919ea1 üretim yenileme, eski kariyer ve adres kontrolü.
- A4.6 · 0197567 ve 3c394a5 kapora ayrımı, mobil hız, uzun kariyer ve .mec kontrolü.
- A4.5 · 146277c hız, dönem primi, kampanya ve alacaklar.
- A4.4 · 51424ea, 4846156, b0294ed, f34d489 ve 979dace ortak lift, PDI, satış, demo, ikinci el ve garanti.
- A4.3 · 5300b19 ve 7365ba0 kredi, tarife ve kariyer aktarımı.
- A4.2 · da05f12 ve 764b947 fabrika siparişleri ve filtreler.
- A4.1 · 0a45c96 canlı showroom entegrasyonu.

Uygulama `e41bd8b` · `feature/v0.27-a41-integration` · [Proje hafızası](MASTER_PROJECT_MEMORY.md). Main v0.26 olarak korunuyor.

---

## Tarihsel kayıtlar

Aşağıdaki eski sürüm bilgilerini kendi dönemleri için kullan. Güncel durum yukarıdadır.

### MOTOR EMPIRE sürüm geçmişi

## v0.27 · A3.4 bayilik altyapısı — test dalı

Şube, showroom, depo ve atölye ayrı yatırım alanlarıdır. Depo uygunluğu yalnız şubeye bağlıdır. Test tarifesi, 19 marka için manuel sözleşme akışı, tekil yer rezervasyonu, değiştirilemeyen görünüm modeli ve arşiv yatırım denetimi eklendi. Modül anahtarı 0.27-34 oldu. Taban şube ve atölye fiyatları korunuyor.

[Gemini entegrasyon sözleşmesi](docs/a34-dealer-contract.md)

---

Aşağıdaki kayıtlar önceki sürümlere aittir.

## v0.26 · A5.6.2 final

Güncel sürüm **v0.26 · A5.6.2**. Servis, ekspertiz, garanti ve finans düzeltmeleri ana dalda birleşti.

Uygulama, özel araçlar, grafik modülleri ve testlerin önbellek anahtarı 0.26-562 olarak eşitlendi. Ana ekran ve atölye 0.26 · 5.6.2 sürümünü gösteriyor.

A561-F05 kapsamında günlük arşiv satırları ve dönem hesaplarına kaynak olan finans toplamları arşiv hareketleri ve satışlarla karşılaştırılıyor. Güncel kayıtlardaki tutarsız özetler reddediliyor. Eski özetler mevcut arşiv verilerinden taşınıyor. Kasa, ekonomik katsayılar ve grafikler değişmedi.

---

**Geçmiş sürümler** — Aşağıdaki sürüm, test ve kabul bilgileri ilgili döneme aittir.

## v0.26 · 5.6.1 finans güvenliği ve kabul

Tekrar teslimat koruması, arşiv parça özetleri, tarihsel teklif kontrolü ve maaş payı doğrulaması eklendi. Eski kayıtlar doğrulanmış kapanışlardan taşınır. Uygulama ve test modülleri 0.26-561 sürümünde birleşti. Ekonomi ve grafikler değişmedi. [Bulgular ve iPhone listesi](docs/a561-audit.md) · [Test ve performans](docs/a561-tests.md)

## v0.26 · 5.6 test sürümü

- Garanti talebi tamir veya iade kararını bekler. Önceki sürümde otomatik sıraya giren ancak başlamayan işler karar bekler. Çalışan işler ücret ve ilerlemeyi korur.
- Tek mutabakat yordamı yerel defteri, soğuk arşivi ve kariyer içe aktarımını karşılaştırır. İkinci teslimat ve uyumsuz ödeme işaretleri reddedilir.
- Şube önceliği seçilebilir. Kasa beklemesi kaynak sırasından ayrıldı. Servis ziyaretleri satış sayısına eklenmez. Bordro payı mevcut maaş hareketine kaydedilir.
- Mobil ekspertiz ve servis stilleri dikeyde etkin. Modül sorgusu 0.26-560. WebKit dönüşünde eski genişlik kaldığında görünüm alanı yenilenir.
- Ekonomi parametreleri, oyun saati, çizimler ve kayıt sıklığı korunmuştur.

## v0.26 · A5.5 test sürümü

- Şubeye bağlı servis talepleri, randevu, kalite ve teklif sürümü, müşteri kararı, iş sırası, manuel teslimat, garanti ve tam iade bağlandı.
- Lift planı iş bitişlerinde kalan zamanı yeniden dağıtır. Kasa yetersizse uygun diğer işler sürebilir. Ekspertiz uzmanları bağımsız ilerler.
- Görünür hasar kapsamı tamir, teklif, otomasyon ve kullanıcı ekranlarına uygulandı. Bilinmeyen parçalar tamir edilmiş sayılmaz.
- Servis defteri, CRM görünümü, arşiv ve .mec mutabakatı eklendi. Mevcut motor saati ve grafikler korundu.
- [Kabul senaryoları](docs/a55-acceptance.md) ve [ölçümler](docs/a55-metrics.md) eklendi. Bu sürüm bağımsız ve fiziksel denetim bekliyor.

## v0.26 · Aşama 5.2.2 mobil servis

13 Aralık 2026 · Kullanıcı, `7719aa0` sürümünü fiziksel iPhone üzerinde Safari ile test etti ve 15/15 sonuçla onayladı.

Kamera sahne sınırlarında kalıyor. Genel düğmesi tüm sahneyi ortalıyor. Serviste motosiklet seçimi, mevcut iç ekspertiz ve parça kalitesiyle tamir başlatma, lift ayrıntıları ve ekip listesi eklendi. Garaj ve servis aynı parça formunu kullanıyor.

## v0.26 · Aşama 5.4 bağımsız servis çekirdeği

- Deterministik şube talepleri, müşteri tercihleri, üç teklif sınırı, satış stoğundan ayrı servis kayıtları, garanti ve ödeme kuralları.
- Mevcut ekip ve lift kurallarını kullanan karma atölye planı, iş bazında servis maliyeti ve finans toplamları.
- Çekirdek, mobil katalog ve 30/90/365 günlük denge testleri. Kalıcı oyun bağlantıları sonraki aşamada.

## v0.26 · Aşama 5.2.1 güvenlik ve entegrasyon

Beş seviyeli atölye, paralel lift ataması ve parça kalitesi birleştirildi. Personel kimlikleri, süre tahminleri, eğitim ve transfer dönüşü, sigortalı iş maliyeti ve yükseltme ödemeleri düzeltildi. Görsel kaynakların yaşam süresi servis görünümüyle sınırlandı.

## v0.25 · Aşama 1.8 final testi

Mobil satış ve finans ekranları, ödeme kapasitesi, banka değerlendirmesi ve rezervasyon kilitleriyle birleştirildi. Arşivli havale tarihleri ve net servet günleri korundu. Eski bölünmüş satışlarda banka havalesini tekrar gelir sayan özetler kaynak işlemlerinden hesaplanıyor. Manuel aktarım test paketine özel kaldı.

## v0.25 · Aşama 1.7.4 mobil UX

Satıştan önce tahmini net sonuç, tek satış alanına kredi dönüşü ve canlı kapora önizlemesi eklendi. Takas özeti toplam satış bedelini kullanıyor. Finans takvimi öne alındı, grafikler panel açıldığında çiziliyor. Garaj dönüş konumu geçici bellekte tutuluyor.

## v0.25 · Aşama 1.7.1

Rezervasyon sahibi dönmeden satış engellendi. Kapora iptal kararları, ek süre, bütçe ve yeni kredi onayı doğrulandı. Nakit ve kredi tutarları ayrıldı. [Kontrol listesi ve sonuçlar](docs/v025-stage171-iphone.md)

## v0.25 · Aşama 1.7

Kapora tekrarı, takas farkı, kredi onay fiyatı, banka tahsilat tarihi ve müşteri alım sayısı düzeltildi. Kayıt şeması ve grafikler korundu. [Denetim ve testler](docs/v025-stage17-audit.md)

## v0.25 · Aşama 1.5-B

Satışta otomatik pazarlık geri geldi. Araç, müşteri, pazarlık, takas, kapora, banka ve belge bilgileri açılır panellere taşındı. Finans ekranına vadeler, tahsilatlar, rezervasyonlar ve kapora hareketleri eklendi. Ekonomi, kayıt ve motosiklet görselleri korundu.

## v0.25 · Test ortamı

Arşivli kariyerler için isteğe bağlı dosya aktarımı ve onaylı içe aktarma öncesi tek güvenlik yedeği eklendi. Normal oyuna aktarım kodu eklenmedi.

## v0.24 · Fiziksel ön test onaylandı

12 Aralık 2026’da proje sahibi, `814b66e` sürümünü fiziksel iPhone’da Safari ile ön testten geçirdi ve kontrol ettiği tüm özelliklerin sorunsuz çalıştığını bildirdi.

RKS RZ 125 2024 ve orijinal neon sarı görseli eklendi. Eski deneysel kayıtlar için yedekleme, tek seferlik ödeme mutabakatı, kilitli motosikletleri kurtarma ve model sırasını koruma eklendi. Garaj önbellek sınırları düşürüldü. Egzoz ve ses deneyleri etkinleştirilmedi. [Teknik notlar](docs/v024-clean.md)

## v0.22 · Aşama 3 Grup 7 (Final Hasar Kapsamı)

- Kalan 21 motosiklet (33 gövde) ve önceki 80 motosikletin eksik 224 model yılı (28 yeni gövde + 2 SHA-256 doğrulamalı ortak gövde) eklenerek görsel hasar desteği **101/101 motosiklet ve 519/519 model yılına (%100)** ulaştı. 141 kasa düzeni ve 1.186 parça bölgesi doğrulandı, karşılaştırma ekranı Grup 7’ye güncellendi. [Grup 7](docs/v022-hasar-grup-7.md)

## v0.22 · Aşama 3 Grup 6

- Üç 10’ar motosikletlik bölümde 30 yeni kasa ve 131 ortak model yılıyla görsel hasar desteği 80 motosiklet ve 295/519 model yılına (%56,84) çıktı. 679 toplam parça bölgesi doğrulandı, karşılaştırma ekranı başlığı ve listesi Grup 6’ya güncellendi. [Grup 6](docs/v022-hasar-grup-6.md)

## v0.22 · Aşama 3 Grup 5

- On yeni kasa ve doğrulanmış ortak yıllarla görsel hasar desteği 50 motosiklet ve 164 model yılına çıktı. On yeni gövde için parça sınırları ve 434 toplam parça bölgesi doğrulandı. [Grup 5](docs/v022-hasar-grup-5.md)

## v0.22 · Aşama 3 Grup 4

- On yeni kasa ve ortak yıllarla görsel hasar desteği 40 motosiklet ve 127 model yılına çıktı. Supersport yan ve alt grenajlarında hasar sınırları ayrı tanımlandı. [Grup 4](docs/v022-hasar-grup-4.md)

## v0.22 · Aşama 3 Grup 3

- On yeni kasa ve doğrulanmış ortak yıllarla görsel hasar 30 motosiklet ve 95 model yılını kapsar. Beş KTM çiziminde parça sınırları ayrı tanımlandı. [Grup 3](docs/v022-hasar-grup-3.md)

## v0.22 · Aşama 3 Grup 2

- On yeni kasa ve ortak model yıllarıyla 20 motosiklette 55 katalog yılına görsel hasar desteği sağlandı. Gizli hasar katmanları mevcut ekspertiz bulguları doğrulanınca görünür. [Grup 2](docs/v022-hasar-grup-2.md)

## v0.22 · Aşama 3 Grup 1

- Hasar sistemi beş farklı kasaya genişletildi. Doğrulanmış aynı kasa yıllarıyla kapsam 25 model yılına çıktı. Ayna çatlağı yansıması azaltıldı ve ağır hasarın görünümü belirginleştirildi. [Grup 1](docs/v022-hasar-grup-1.md)

## v0.22 · Aşama 2.1

- Beş pilotta hasar katmanları parça sınırlarına göre yeniden çizildi. Depo ışık yansıması, düzensiz boya kaybı, kırılmış grenaj ve ayna kenarları ile sinyal ve manet kırıkları güncellendi. Özel mobil karşılaştırmada seçim kutuları ayrıldı.

## v0.22 · Aşama 2

- Beş pilot için 2D parça konumları, boya aşınması, ezik, cam kırıkları ve hafif, orta, ağır katmanlar eklendi.
- Özel iPhone paketindeki karşılaştırma, fabrika rengi seçimi, katman düğmeleri, kaydırılabilir yakınlaştırma ve parça tamiri denemesi sunar.

## v0.22 · Görsel hasar prototipi

- KTM 1390 Super Duke R 2024 için depo çizikleri, depo eziği ve kırık ayna aktif arızalardan çiziliyor. Garaj ayrıntısında sağlam referans ve tamir öncesi/sonrası görselleri karşılaştırılabiliyor.

## v0.21.1 · Final yayın adayı

- 27 grafik grubu onaylandı. 519 model yılı 2D çizim kullanıyor ve 1.068 fabrika rengi var. 18 temsili model yılı karşılaştırmada işaretli.
- Otomatik kayıt, eski sürüm uyumluluğu ve depolama kotasında IndexedDB’ye geçiş korunuyor. Özel grafik karşılaştırması ve manuel kayıt aktarımı iPhone test paketinde.
- Ekonomi dengesi ve mevcut oyun kuralları korundu. 3D genişletmesi ertelendi. [Final denetim raporu](docs/v0211-final-yayin-denetimi.md)

## v0.21.1 · Kalite ve güvenlik Aşama 1

- Uzun oyun kayıtları için kota geçişi ve doğrulamalı dosya aktarımı eklendi. Geçici görsel hatalarında yeniden deneme sağlandı. [Aşama 1 raporu](docs/v0211-asama-1.md)

## v0.21.1 · Grafik entegrasyonu

- Grup 27, 17 model yılını 2D kapsama ekledi ve Bluebird 125 2022 çizimini düzeltti. Kapsam 519/519. 18 temsili eşleşme işaretli. Grup 27 görsel onay bekliyor. [Grup 27](docs/v0211-2d-grup-27.md)
- Grup 26, üç RKS model yılını mevcut 640 × 480 çizimlere eşleştirdi. Kapsam 502/519. Dokuz hedef yıl final grafik grubuna bırakıldı. Grup 26 görsel olarak onaylandı. [Grup 26](docs/v0211-2d-grup-26.md)
- Grup 25, sekiz model yılını mevcut 640 × 480 çizimlere eşleştirdi. Kapsam 499/519. Mondial Drift L 2017 ve 2018 için üretici kanıtı bekleniyor. Grup 25 görsel olarak onaylandı. [Grup 25](docs/v0211-2d-grup-25.md)
- Grup 24, 10 Suzuki ve Aprilia model yılını mevcut 640 × 480 çizimlerle eşleştirerek kapsamı 491/519’a çıkardı. Üç KTM model yılı final grafik grubuna bırakıldı. Grup 24 görsel olarak onaylandı. [Grup 24](docs/v0211-2d-grup-24.md)
- Grup 23’te altı KTM model yılı eşleştirildi. Kapsam 481/519’a çıktı. Grup 23 görsel olarak onaylandı. [Grup 23](docs/v0211-2d-grup-23.md)
- Grup 22’de beş modelin yedi katalog yılı güncellendi. Ténéré 700 2024, TFT ve LED sinyalli yeni çizim kullanıyor. Kapsam 475/519. Grup 21 fiziksel iPhone’da onaylandı. Grup 22 fiziksel iPhone’da onaylandı. [Grup 22 ve kalan envanter](docs/v0211-2d-grup-22.md)
- Grup 21’de dört model yılı mevcut 640 × 480 kasa çizimlerine eşleştirildi. Kapsam 468/519’a ulaştı. [Grup 21](docs/v0211-2d-grup-21.md)
- Grup 20, CFMoto 250NK, 650NK ve 800NK Sport çizimlerini ve boya maskelerini yeniler. 650NK’nin 2022 ve 2023 yıllarıyla kapsam 464/519 oldu. [Grup 20](docs/v0211-2d-grup-20.md)

- Grup 19, KTM 1290 Super Duke R, RKS Freccia 150 ve Mondial 125 UAG çizimlerini ve Bajaj Pulsar NS200 boya maskesini günceller. Özel karşılaştırmada Bluebird kasa kanıtı durumu görülebilir. [Grup 19](docs/v0211-2d-grup-19.md)

- Grup 18, 15 KTM Duke model yılına altı yenilenmiş kasa çizimi uygular. Özel pakette 22 yılın eski ve yeni çizimleri karşılaştırılabilir. [Grup 18](docs/v0211-2d-grup-18.md)

- Özel test paketine 519 model yıllık grafik karşılaştırması, KTM 1390 kalite referansı ve görünür alana göre yüklenen maske incelemesi eklendi. [Karşılaştırma raporu](docs/v0211-grafik-karsilastirma.md)

- Grup 17’de beş model yılı eşleştirildi. Classic 350 2024 LED far çizimi ve beş modelli karşılaştırma ekranı eklendi. [Grup 17](docs/v0211-2d-grup-17.md)

- Grup 16’da 22 model yılı eşleştirildi. Iron 883 için siyah fabrika egzozlu çizim eklendi. [Grup 16](docs/v0211-2d-grup-16.md)
- Grup 15’te üreticilerin uluslararası belgeleriyle 19 model yılı mevcut çizimlere bağlandı. [Grup 15](docs/v0211-2d-grup-15.md)
- Grup 14’te üreticilerin uluslararası kayıtlarıyla 27 model yılı mevcut çizimlere bağlandı. [Grup 14](docs/v0211-2d-grup-14.md)
- Grup 13’te üreticinin uluslararası kaynaklarıyla 20 model yılı eşleştirildi. 250SR, 450SR ve CB125R için üç yeni çizim eklendi. [Grup 13](docs/v0211-2d-grup-13.md)
- Grup 12’de sekiz model yılı eşleştirildi. Türkiye Fireblade SP çizimi ve Grup 12 karşılaştırma ekranı eklendi. [Grup 12](docs/v0211-2d-grup-12.md)
- Grup 11’de 19 model yılı eşleştirildi. GSX-R1000 siyah egzoz çizimi ve KTM Duke 200 LED far önizlemesi eklendi. [Grup 11](docs/v0211-2d-grup-11.md)
- Grup 10’da 15 model yılı yeni 2D çizimlere ve üç yıl mevcut çizimlere bağlandı. Suzuki GN125F ayrı önizleme olarak eklendi. [Grup 10](docs/v0211-2d-grup-10.md)
- Grup 9’da beş yeni kasa çizimi 18 model yılına eklendi. Önceki 306 eşleştirme ve TMAX 560 2025 önizlemesi korundu. [Grup 9](docs/v0211-2d-grup-09.md)
- Grup 8’de 11 model yılı dört yeni 2D çizimle eşleştirildi. TMAX 560 2025 ayrı görsel önizleme olarak eklendi. Önceki 295 eşleştirme korundu. [Grup 8](docs/v0211-2d-grup-08.md)
- İnceleme için ilk yeni kasa çizim grubu eklendi: Honda CBR250R 2014, Bajaj Pulsar NS200 2023/2024, Honda Forza 250 2023 ve Yamaha TMAX 560 2022. Üretici kasa kaynaklarının doğruladığı ortak yıllarla 12 yıla eşlendi. Önceki 283 onaylı eşleşme korunur; kapsam 294 yeni 2D + özgün KTM olarak 295/519 olur. [Grup 7](docs/v0211-2d-grup-07.md)
- Grafik modülü ve varlık önbelleği `0.21.1-tr-4` sürümüne alındı. 171 Node testi ve 30/90/365 günlük ekonomi simülasyonu geçti. Mobil WebKit, ortamda eksik sistem kütüphaneleri nedeniyle başlatılamadı; fiziksel iPhone görsel onayı kullanıcıdan beklenecek. [Test ve inceleme durumu](docs/v0211-2d-grup-07.md)

- Aprilia, Ducati, Honda, Suzuki, Triumph ve Yamaha’da 45 model yılı doğrulandı ve mevcut çizimlere bağlandı. Aynı gövde adaylarında 43 yıl için yerel kanıt açık. [Kasa denetimi](docs/v0211-diger-markalar-2d.md)

- BMW, Kawasaki ve KTM’de Türkiye ve Avrupa kaynaklarıyla doğrulanan 22 ek yıl mevcut çizimlere bağlandı. [Kasa denetimi](docs/v0211-bmw-kawasaki-ktm.md)

- Türkiye katalog uyumu doğrulanan 52 model yılı mevcut çizimlere bağlandı. Grafik modülü URL’leri güncellendi. [Yerel eşleştirmeler](docs/v0211-turkiye-2d.md)

- Belgelenmiş kasa aralıklarında mevcut 2D dosyaları 49 model yılına daha bağlandı. Piyasa Analizi ve satış bildirimleri ortak 2D çiziciyi kullanıyor.
- Yeni grafik modülü adresleri v0.21.1 olarak sürümlendi. [Kapsama ve test raporu](docs/v0211-grafik-entegrasyonu.md)

## v0.21 · 2D görseller (incelemede)

[Son oyun testi](docs/v021-2d-regresyon.md) · [Özel iPhone tam oyun sitesi](https://motor-empire-v021-2d-iphone.affablerosemary16.chatgpt.site)

114 yeni model/yıl çizimi ve özgün KTM 1390 ile 115 kasa görünümü tamamlandı. [Sonuç raporu](docs/v021-2d-sonuc.md) · [Tam durum listesi](docs/v021-2d-devralma.md)

Grup 5’te 14 yeni görünüm hazırlandı. Bu aşamada altı aday için önceki çizimler korundu. [Grup 5](docs/v021-2d-grup-05.md)

Grup 4’te incelenen 20 adaydan 15’i hazırlandı. Bu aşamada beş model için önceki çizimler korundu. [Grup 4](docs/v021-2d-grup-04.md)

Kurtarılan Grup 3 adaylarından 17 görünüm hazırlandı. Bu aşamada üç mekanik uyumsuzluk nedeniyle önceki çizimler korundu. [Grup 3](docs/v021-2d-grup-03.md) · [115 görünümün devralma envanteri](docs/v021-2d-devralma.md)

- Grup 1, 16 yeni model yılı ve ilk pilot için dört düzeltme içerir. MT-07 ile MT-09’un far, depo ve motor görünümleri ayrışır. BMW kırmızı ve Ninja H2 ayna siyahı, parlama sınırlarıyla korunur. [Grup 1 raporu](docs/v021-2d-grup-01.md). [Grup 2](docs/v021-2d-grup-02.md) 20 ayrı görünümü daha kapsıyor.

- Beş model/yıl için yerel WebP ve kaporta boya maskesi eklendi. Mevcut katalog dosyaları özgün halleriyle korunuyor. [Önce/sonra karşılaştırması](docs/v021-2d-karsilastirma.webp)

## v0.20

- Pazarlama Merkezi yedi reklam kanalı, beş satış indirimi, hedefleme, bütçe tahmini, kampanya denetimi ve 7/30/90 günlük grafik sunar.
- Reklamlar müşteri görüşmesi oluşturur ve kapanan satışın reklam atfını saklar. Harcamalar Finans Merkezi’nde ayrı kategoridedir. Oyuncu ve rakip reklamları aynı erişim ve doygunluk hesaplarını kullanır.
- Kayıt aynı anahtarı ve sıkıştırmayı kullanır. Fiziksel iPhone testi yapılmadı. [Ekonomi deneyi ve mobil ekranlar](docs/v020-report.md)

## v0.19

- Personel ekranı şubedeki görev durumlarını, atölye işlerinin tahmini kalan süresini, eğitim ve transfer sürelerini ve bekleyen işe göre eksik rolleri gösteriyor.
- İtibar Merkezi’nde müşteri listesi, tekrar gelenler filtresi, ziyaret ve alım özetleri, bağlantılı satışlar, yorumlar ve şikâyet sonuçları eklendi.
- Var olan müşteri ve satış kimlikleri kullanılır. Kimliği eşleştirilemeyen işlemler ayrı Eski satışlar bölümünde görünür. Kayıt taşınamazsa indirme düğmesi önceki kaydı da kurtarabilir. Kayıt biçimi ve ekonomi kuralları korunur. [Doğrulama ve mobil görünümler](docs/v019-report.md)

## v0.18.4

- Oyuncu müdürü ve yeni rakip stoğu ortak ilan, değerleme, kâr, talep ve pazarlık çekirdeğini kullanıyor.
- Rakip uzmanlığı yumuşak tercih, şube ve garaj yatırımı beklenen getiriye bağlı. Şirket detayına operasyon özeti eklendi.
- [Kâr farkı ve eşit koşul raporu](docs/v0184-report.md)

## v0.18.3

- Rakiplerin bölgesel talep, tedarik, hazırlık, nakit rezervi ve yatırım koşulları güncellendi. Devralma geçmişi rakip ve oyuncu işlemlerine göre filtrelenebiliyor.
- Manuel satış sonrası ilgili şubenin müdürü kalan alım bütçesiyle yeniden ilan tarıyor. 2D ve 3D sahne aynı fiziksel stok özetini kullanıyor.
- 154 Node.js ve 43 mobil WebKit senaryosu geçti. Yedi Chromium grafik senaryosu, bir yalıtılmış tekrar dahil, doğrulandı.
- Büyük kayıtlar kayıpsız gzip biçiminde saklanıyor. Kota hatasında son kayıt korunuyor ve mevcut dosya indirilebiliyor. [Karşılaştırmalı doğrulama](docs/v0183-report.md)

## v0.18.2

- Rakiplerde günlük çoklu alım ve satış, kadro ve nakit temelli iş planı, şube yatırımı, stok transferi ve rakipler arası devralma.
- Kalıcı şirket kimliği, tek seferlik aktif şirket adı migrasyonu, CSS logoları ve dört dönemli, yedi göstergeli performans karşılaştırması.
- 148 Node.js, 42 mobil WebKit ve 7 Chromium grafik testi geçti. Fiziksel iPhone testi bu sürümde yapılmadı.
- [Ekonomi sonuçları ve mobil ekran görüntüleri](docs/v0182-report.md)

## v0.18.1

- Kronolojik, kaydırılabilir kompakt satış tepsisi. Tümünü kapatma, mevcut bildirim geçmişini korur.
- Gerçek kondisyon, fiyat, ekspertiz, açıklama, personel, pazarlık ve müşteri profiliyle yeni satış puanı. 84 kanıta bağlı yorum ve satış sonrası güncellemeler.
- İtibar Merkezi, yıldız ve şube filtreleri. Rakip özet paneli, aktif/toplam ayrımı, kalıcı devralma kaydı ve ayrı şirket yatırımı kategorisi.
- [Önce/sonra görüntüleri, denge ve doğrulama](docs/v0181-hotfix.md)

## v0.18

- Türkiye genelinde 50 kurgusal şirket, 10 strateji, bölgesel sıralamalar, işlem tabanlı finans ve sürdürülemeyen borçta tasfiye.
- İşletmeler üzerinden Rekabet Merkezi, üç dönemli şirket değer grafiği, rekabet haberleri ve kullanıcı onaylı atomik şirket devralma.
- Eski kayıtların ilk eşitlemede korunması, yeni galeri müşteri koruması, kayıt boyutu sınırları ve değişmeyen 2D/3D varlıkları. [Test, ölçüm ve ekran görüntüleri](docs/v018-competition.md)

## v0.17.0.1

- 3D garajda göz yüksekliği ve yakınlaştırma sınırları, fiziksel hedef alanı ve görüşe göre duvar kesiti. Sürükleme, çoklu dokunma ve uzun basma seçimden ayrıldı.
- Cam/metal cephe, yuvarlatılmış servis ekipmanı, hidrolik kollar, kompresör hattı, ofis ve showroom ayrıntıları. Yüksek ve Ultra’da normal/pürüzlülük/metal dokuları. Etkin profil ayarları panelde gösteriliyor.
- **130 Node.js, 36 mobil Playwright WebKit ve 7 Chromium grafik testi geçti.** Kullanıcı fiziksel iPhone’da kamera ve metin seçimi düzeltmesini daha sonra doğruladı.
- Yumuşak temas gölgesi ve ölçek ayarı mevcut 2D motosikletleri kullanır. Ekonomi ve kayıt şeması korunur. [Görsel karşılaştırma ve ölçümler](docs/v01701-comparison.md)

## v0.17 · Deneysel

- Varsayılan 2D garaja ek olarak 10 bölmeli, isteğe bağlı Three.js garajı, kamera ve grafik ayarları eklendi. Grafik seçimi ayrı kaydedilir.
- GLB yükleyici sergileme platformuyla çalışır. Grafik altyapısında PBR, yerel ortam yansımaları, KTX2 desteği ve WebGL hatasında 2D geri dönüşü bulunur.
- Üç hedef motosiklet için uygun yeniden dağıtım hakkı ile görsel doğruluk birlikte doğrulanamadı. Stok ve ayrıntılar özgün 2D varlıkları kullanır. [Varlık araştırması](ASSET_LICENSES.md)

- PR #33 devamında KTX2 UASTC GLB iki tarayıcıda render edildi. Referans sayımı, GPU kaynak bırakımı ve bekleyen yük iptali test edildi. Dört profil, iki parmakla yakınlaştırma ve 2D geri dönüşü kontrol edildi.
- Platform ve cephe dikmeleri görsel geometri korunarak instancing ile gruplandı. Yazılımsal WebGL ölçümü ve lisans adayları belgelendi.
- **127 Node.js ve 35 mobil Playwright WebKit testi geçti.** Önceki 160 test dahil. Altı grafik senaryosu SwiftShader Chromium’da da geçti. Fiziksel iPhone ölçümü yapılmadı. [Gereksinim denetimi](docs/v017-audit.md)

## v0.16.1 · [PR #32](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/32)

- Piyasa Analizi, dört sekmeli tam sayfa Piyasa Merkezi oldu. Özet güncel ilan ortalamasını son kayıtlı model gözleminden ayırıyor. Grafik oyun günü ve TL eksenlerine sahip.
- Fırsatlar maliyetleri, tahmini kapanış fiyatını, net kârı ve yatırım getirisini gösteriyor. Şehirler seçili yılın referans fiyatını ve nakliyeli tahmini karşılaştırıyor. Ekonomi, mevcut göstergeleri ve bildirim geçmişini okuyor.
- Kayıt şeması, ekonomi, otomasyon, garaj, personel ve bildirim üretimi korunuyor. Proje hafızası ve [dört mobil görünümün bağlantıları](README.md#yayınlama-ve-proje-hafızası) depoya eklendi.
- **122 Node.js ve 29 mobil Playwright WebKit testi geçti.** Fiziksel iPhone testi yapılmadı. Güncel görsel ve performans sınırları [PROJECT_STATE.md](PROJECT_STATE.md) dosyasında.

## Birleştirilmiş sürümler

Sayılar kaynak Pull Request'lerin kaydettiği doğrulamalardır. Sayı belirtilmeyen satırlarda kaynak PR'da test sayısı bulunmuyor. Teknik ayrıntıların eski anlatımı [v0.16 README arşivinde](https://github.com/gurkanallenxd1-rgb/motor-empire/blob/8438554212bc50eb487f3ce12f3cb23761c00135/README.md) ve ilgili commit'lerde duruyor.

| Sürüm | Özellik ve düzeltmeler | Kaydedilen doğrulama | Kaynak |
| --- | --- | --- | --- |
| v0.16 | Mevsim, makroekonomi, deterministik piyasa, fiyat geçmişi ve ekonomi haberleri | 122 Node, 27 WebKit, 30/90/365 günlük ekonomi simülasyonu | [#31](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/31) |
| v0.15.4 | Gerçekçi garaj mimarisi, yeni lift ve ekipman katmanları | 116 Node, 25 WebKit, %100–500 görsel inceleme | [#30](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/30) |
| v0.15.3 | Bölmeli sayfalama yerine tek sahne, kamera ve yükseltme önizlemesi | 115 Node, 25 WebKit | [#29](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/29) |
| v0.15.2 | Kalıcı bildirim merkezi, satış kartları ve çevrimdışı geçmiş | 111 Node, 18 WebKit | [#28](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/28) |
| v0.15.1 | Atlas kayması, kasa çizimleri ve personel destekli işlem aşamaları | 105 Node, 14 WebKit | [#27](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/27) |
| v0.15 | 81 ilde şube, personel, eğitim, transfer, müdür otomasyonu ve Yusuf'un model yılı düzeltmesi | 98 Node, 12 WebKit | [#26](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/26) |
| v0.14 | Kurgusal Yusuf Belge, nadir ilan ve 1.350.000 TL sabit fiyat | 92 Node | [#25](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/25) |
| v0.13.1 | Kayda alınan müşteri cevapları ve canlı teklifler | 90 Node, 11 WebKit | [#24](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/24) |
| v0.13 | Kalıcı karakterler, riskli açıklamalar, müşteri yorumları, şikâyet ve itibar | 86 Node, 10 WebKit | [#23](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/23) |
| v0.12.7 | Tek tuşla otomatik alış pazarlığı | 77 Node, 8 WebKit | [#22](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/22) |
| v0.12.6 | Teklif kontrolleri isteğe bağlı açılıyor | 77 Node, 6 WebKit | [#21](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/21) |
| v0.12.5 | Senkron teklif kontrolleri, son fiyat önizlemesi ve portre eşleşmesi | 77 Node, 6 WebKit | [#20](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/20) |
| v0.12.4 | Mobil görüşme özeti ve indirim kısayolları | 77 Node, 5 WebKit | [#19](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/19) |
| v0.12.3 | Canlı teklif önizlemesi, ayrı indirimler ve kalıcı başlangıç tutarı | 77 otomatik, 3 WebKit DOM | [#18](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/18) |
| v0.12.2 | Ekspertiz değer kaybı ve toplam alış teklifi analizi | 74 otomatik, WebKit mobil doğrulaması | [#17](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/17) |
| v0.12.1 | Arşivden görüşme, kalıcı şikâyet ve gece yarısı rapor düzeltmesi | 68 otomatik, WebKit mobil doğrulaması | [#16](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/16) |
| v0.12 | Saatli ön ekspertiz, sigorta ve hasar geçmişi | 63 otomatik, WebKit mobil doğrulaması | [#15](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/15) |
| v0.11 | Oyun saati, kalıcı otomatik ilerleme ve çevrimdışı sınır | 53 otomatik | [#14](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/14) |
| v0.10 | Finans merkezi, günlük kazanç ve geçmiş grafikler | 44 otomatik | [#13](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/13) |
| v0.9 | Türkiye pazarı, uzaklık ve şehirler arası nakliye | 39 otomatik | [#12](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/12) |
| v0.8 | Hasar kategorileri, tamir maliyetleri ve değerleme | 33 otomatik | [#11](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/11) |
| v0.7.1 | İlan satırları, filtreler ve kasa yılına göre çizimler | — | [#10](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/10) |
| v0.7 | 100 model, 30 ilan, otomatik alış ve satış pazarlığı | 20 Node, mobil WebKit ve masaüstü Chromium | [#9](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/9) |
| v0.6 | Yeni görseller, müşteri görüşmesi ve pazarlık | 17 Node | [#8](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/8) |
| v0.5.1 | Görsel denetim ve boya maskesi altyapısı | 12 Node | [#7](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/7) |
| v0.5 | Modele özel görseller ve genişletilmiş filtreli ilan pazarı | 10 Node | [#6](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/6) |
| v0.4.1 | Önbellek sürümleri ve mobil menü düzeltmesi | 8 motor testi, mobil Chromium | [#5](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/5) |
| v0.4 | Şube ve işletme sistemleri | — | [#4](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/4) |
| v0.3 | Premium garaj, Retina kamera ve yakınlaştırma | Mobil Chromium dokunmatik emülasyonu | [#3](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/3) |
| v0.2 | Garaj grafikleri, giriş ve çıkış animasyonları | Chromium görsel kontrolleri ve çizim ölçümü | [#2](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/2) |
| v0.1 | İlk oynanabilir alım, ekspertiz, tamir, satış ve kayıt döngüsü | Masaüstü Chromium ve mobil Chromium emülasyonu | [#1](https://github.com/gurkanallenxd1-rgb/motor-empire/pull/1) |

## Belgelenmiş sınırlar

Model çizimleri ve renk aileleri temsilîdir. Kaynak PR'lar tüm ülke, kasa ve donanımları kapsayan üretici doğrulaması bildirmiyor. [v0.15.4 garaj görüntüleri](docs/v0154-garaj-seviyeleri.webp) ve [yakınlaştırma denetimi](docs/v0154-yakinlastirma.webp) mobil WebKit çıktılarını içeriyor. Piyasa değerleri oyun simülasyonudur. Canlı satış verisi ve bulut kayıt, bu sürümün dışında kalır.
