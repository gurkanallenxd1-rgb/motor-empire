# MOTOR EMPIRE v0.25 · Aşama 1.7 denetimi

## Kaynak

- Taban `d937561`, arayüz `c2eabfd`, bildirilen Gemini kaynağı `556f73adc74e43a52fab914324aaf6f3287329cc`.
- GitHub'da bildirilen dal ve commit bulunamadı. Teslim edilen düz diff dosyasının SHA-256 değeri `0d7bef377b6d7f550d8f7a1dfb6a292d8a0ad4df1ac23382d1175229cd1f03d9` ile eşleşti. Bu doğrulama dosyaya aittir. Uzak commit kimliği doğrulanamadı.
- `git apply --check` başarılı oldu. Temiz tabana uygulanan 19 dosyanın ağaç kimliği `3b861f9c683f2813b3bb5a1bd7ca0e7dadd45a20`. Bu ağaç, UI commit'ini ebeveyn olarak koruyan `0eeceea` ile kaydedildi.
- 19 dosyanın altısı UI ile aynıydı. Üç proje belgesi, UI sözleşmesi, uygulama bağlantıları ve önceki mobil testler. Diğer 13 dosya müşteri profilleri, CRM, takas, kredi, diyalog, oyun durumu, HTML, stil, satış paneli, veri sözleşmesi ve dört test dosyasını kapsıyor. Grafik dosyaları, boya maskeleri, kayıt biçimi ve kayıt sıklığı değişmedi.

## Bulgular ve zorunlu düzeltmeler

1. Aynı görüşmede müşteri iptalinden sonra yeniden kapora alınabiliyordu. Galeride kalan kapora ve süre sonu artık görüşmeyi kapatıyor. Rezervasyon sırasında fiyatı veya görüşmenin geçerliliğini değiştiren işlemler engelleniyor.
2. 115.000 TL satış, 82.000 TL takas ve 40.000 TL kapora örneğinde kredi seçimi 122.000 TL tahsilat gösteriyordu. Önizleme ve motor artık aynı hesapla galerinin 7.000 TL ödeyeceğini belirliyor. Kasa yetersizse satış gerçekleşmiyor. Eski fiyatın kredisi reddediliyor.
3. Ertesi gün gelen havale ve süre sonu iadesi önceki güne yazılıyordu. Defter tarihleri düzeltildi. Aynı satış için tekrarlanan banka satırı bir kez tahsil ediliyor.
4. Tek satış geçmişte iki satın alma olarak sayılıyordu. CRM artık satın alma ve harcamayı bir kez işliyor. Önceki kariyerlerin tarihsel sayaçları tahminle değiştirilmedi.
5. Tekrar gelen müşterinin finans bilgileri farklı bir profilden gelebiliyordu. İstekler aynı profille oluşturuluyor. Teklif tavanı bütçeyi aşmıyor. Takas anlaşmasında finans ve kapora talepleri yeniden hesaplanıyor. İşlem sırasında kaynak kayıttaki iç içe talep ve görüşme nesneleri değiştirilmiyor.
6. Ödeme önizlemesinde banka sınırı, iptal koşulları ve tahmini dönüş günü ayrıştırıldı. Eski tarayıcı testi ad ile rozeti ayrı doğruluyor. Node'un otomatik test keşfi transfer paketi oluşturmayı tetiklemiyor.

## Bağımsız doğrulama

- Gönderilen entegrasyon paketi 7/7 tarayıcı kontrolünden geçti. Bu testler farklı müşterilerin taleplerini birleştiriyor ve kredi onayını önceden tanımlıyor. Ek regresyonda doğal tek müşteri, gerçek banka kararı, birleşik satış, yeniden yükleme ve vade tahsilatı kontrol edildi.
- Son Node taraması `node --test --test-isolation=none` ile 224/224. 1.000 günlük rakip dengesi ve 100, 1.000, 10.000 günlük faiz, kredi, iki şubeli CRM ve ekonomi stresleri dahil.
- WebKit tam taramada 125 testin 122'si geçti. Üç boyutta görülen müşteri geçmişi hatası giderildi. Düzeltme sonrasındaki WebKit tekrarı 79/79 geçti. 520 model-yılının her fabrika rengi ve beş ekranda görsel tutarlılığı sınandı. Katalogda 102 ayrı model doğrulandı.
- Chromium'da 10 hedefli regresyon geçti. Son birleşik pakette `tests/stage1-6.browser.mjs` 7/7 geçti. WebKit aktarım testi dışa aktarma, kesik dosyanın reddi, vazgeçme, içe aktarma, arşiv, yedek ve geri dönüşü doğruladı.
- Mevcut sentetik 10.000 gün kaydı salt okunur yüklendi. 3.477.077 bayt aktif kayıt, 333 parçada 32.121.885 bayt arşiv. 881 aktif ve 101.022 arşivlenmiş satış. Nakit, borç, stok, şubeler ve satışlar doğrulandı. Node yükleme 681 ms, kodlama 863 ms. Arşivin tamamını doğrulayan Node süreci en çok 433 MiB RSS kullandı.

| Boyut | WebKit açılış | Chromium açılış | Chromium JS belleği |
| --- | ---: | ---: | ---: |
| 320×568 | 2.056 ms | 2.269 ms | 18,7 MiB |
| 390×844 | 2.135 ms | 2.223 ms | 19,1 MiB |
| 844×390 | 1.095 ms | 1.206 ms | 18,3 MiB |

Tarayıcı ölçümleri eşzamanlı test yükü altında yerel sayfa yönlendirmesinden garaj sekmesinin görünmesine kadar tek örnektir. JS belleği toplam cihaz RAM'i değildir. WebKit cihaz belleğini bildirmedi.

## Sıfırdan başlatılan iki şubeli stres

Gönderilen 1.6 ağacında, düzeltmelerden önce başlayan ek koşu. `tests/save-stress.mjs` senaryosunun 100, 1.000 ve 10.000 gün kontrol noktalarıyla geçici kopyası kullanıldı. İki şube, sekiz çalışan, otomatik ticaret ve 30 günlük adımlar. Arşive ayırmadan tüm satışlar bellekte tutuldu. Yerel depolama kotası hatası simüle edildi. Üç aşamada da IndexedDB taklidiyle içe aktarma, dışa aktarma ve yeniden açma doğrulandı.

| Geçen gün | Satış | Kayıt (bayt) | Çözme (ms) |
| ---: | ---: | ---: | ---: |
| 100 | 101 | 732.973 | 215 |
| 1.000 | 645 | 2.398.301 | 835 |
| 10.000 | 2.312 | 6.654.677 | 1.228 |

Son kontrol öncesi Node süreci tepe RSS değeri 1.306.888 KiB. Normal arşivli oyunla aynı bellek profili beklenmez. Son düzeltmelerden sonra ekonomi ve CRM stresleri 10.000 gün için tekrar geçti. Tam arşivsiz kariyer koşusu ikinci kez tamamlanmadı. Mevcut gerçek kullanıcı kayıtları kullanılmadı.

## Fiziksel iPhone kabulü

- Önce ayrı sitede boş kariyerle açılışı, dikey ve yatay kaydırmayı, panel dönüşünü ve klavyeyi dene.
- Eski siteden manuel .mec kopyasını dışa aktar. Yalnız yeni sitede içe aktar. Gün, kasa, borç, şubeler, stok ve arşiv satışlarını karşılaştır.
- Sarı RKS RZ 125, boya ve hasarı incele. Otomatik pazarlıkta teklif, kalan hak ve Türkçe diyaloğu kontrol et.
- Takas, ekspertiz, kapora ve krediyle satış yap. Fazla takas bedelinde galerinin ödeme yönünü, stok değişimini ve müşteri alım sayısını kontrol et.
- Vadeden önce ve sonra sayfayı yenile. Banka tahsilatının bir kez ve doğru günde geldiğini doğrula. İptal ve iadeyi ayrı bir satışta kontrol et.
- Safari'yi arka plana alıp aç. Uzun kariyerde takılma, sekmenin yeniden yüklenmesi veya kayıt kaybı olup olmadığını kontrol et.
