# MOTOR EMPIRE v0.26 · A5.5 kabul ve denetim

## Kaynak zinciri

Ortak taban `ce0ec57c48e40cda0519e7ee70085f5177c8ceea`. A5.2.2 oyun kodu `7719aa0`, fiziksel onay belgesi `2b4f80d`, Gemini `cb3f58e`, Business `a164cb0`. Yerel birleştirmeler `d61f33a` ve `fa98807`. A5.2.2 için kullanıcının bildirdiği 15/15 sonuç yalnız o sürüme aittir.

A5.3 panel ve stilleri servis masasının parça seçimiyle birlikte korundu. İşlem düğmeleri paket kimliğini metin olarak taşıyor. A5.4 kaynak kodunda 15 dışa açık işlev bulunuyor. Ödeme kaydı oluşturan yardımcı modül içinde kalıyor. Kaynak kodda yeni fiyatla ek iş onayı protokolü yok. İlk kabuldeki şikâyetler A5.3 incelemesinin görünür bulgularıyla eşleştiriliyor. Mevcut bulgular dışında parça eklenemiyor. Yeni ücretli müşteri ekspertizi veya ek iş ekonomisi oluşturulmadı. Galeri iç ekspertizi uzman kuyruğuyla yürür. Müşteri kabulünde beyan edilen kodların kontrolü yeni bir süreli uzman işi oluşturmaz.

## Denetlenecek dosyalar

- `game.mjs`, `service-runtime.mjs`, `customer-service.mjs` — ortak plan, geçici kuruş hesabı, şube durumu, olay süresi, nakit bekleyen işler, fiyat ve kapsam doğrulaması. Kasada yazılan tutar TL, servis hesaplarında tam sayı kuruş. Ticari stok ve geçici sahne görünümü ayrı.
- `risk.mjs`, `automation.mjs`, `trade.mjs`, `finance.mjs` — bilinen hasar, personel doğruluğu, görünür fiyat hesapları ve finans ayrımı. Satış sonrası gerçek arıza ve şikâyet kuralları korunur.
- `service-view.mjs`, `service-desk.mjs`, `service-workshop-stage.mjs`, `app.mjs` — müşteri ekranı, lift bilgileri, şube filtresi, CRM, ekspertiz ve araç etiketleri. Kamera geometrisi ve çizimler değiştirilmedi.
- `save-archive.mjs`, `time-store.mjs`, `_private/transfer.mjs` — mevcut kayıt kilidi ve arşiv. Aktif işin ödeme kimlikleri iş üzerinde kalır. Kapanan iş arşive gittikten sonra aynı gün tekrar üretilemez. Manuel aktarımda servis kayıtları ile farklı parçalara dağılmış finans hareketleri mutabık olmalıdır.

## Tekrarlanabilir kontroller

- Node 24 ile `node --test --test-isolation=none`. Temel katalog ve paket kontrolü için `node --test --test-isolation=none tests/release-package.mjs`.
- Ayrı boş dizine `node tools/build-transfer-test.mjs /tmp/a55-test`. Gerçek oyuncu profili kullanılmaz.
- `node tests/service-flow.browser.mjs /tmp/a55-test` ve `node tests/service-desk.browser.mjs /tmp/a55-test`. Kamerayı, servis rezervasyonlarını, teslimatı ve aynı profilde iki sekmeden eşzamanlı tahsilat denemesini sınar.
- `WORKSHOP_JOBS=1 SERVICE_RUNNING=1 node tests/final-career.browser.mjs /tmp/a55-test`. Aktif ve bekleyen işleri karşılaştırmak için ikinci değişkeni kaldır. Eski sürüm geçişinde son argüman olarak eski aktarım paketi dizinini ver.
- `node tests/service-event-stress.mjs` yalnız servis olaylarını hızlandırır. `node tests/integrated-economy.mjs` kontrol ve servisli çiftleri kullanır. Bağımsız referans `node tests/customer-service-economy.mjs`.
- [Ekonomi, performans ve 1.000 günlük kariyer sonuçları](a55-metrics.md). İkinci bir tam kariyer çalıştırmak gerekmiyor. Hızlandırılmış testler tam oyun simülasyonu olarak sayılmaz.

## Fiziksel iPhone Safari kabul listesi

1. Eski test adresinde manuel .mec dışa aktar. Dosyayı sakla. Yeni adreste boş kariyeri doğrula ve aktarılan dosyanın özetini denetle. Eski adresteki kariyeri silme.
2. Kasa, borç, stok, önceki satışlar, finans grafiği, bekleyen kredi havalesi ve kaporalı motosikletleri karşılaştır. Bir kez kapatıp aç.
3. Dikey ve yatay konumda kamerayı dört sınıra sürükle. Yakınlaştır, uzaklaştır, Genel ile ortala. Siyah alanı ve lift dokunma hedefini kontrol et.
4. Aynı şubede iki uzmanla iki ekspertiz başlat. Temel, detaylı ve kapsamlı seçeneklerde ücret, seviye ve süreyi kontrol et. Yeşil raporun gizli arızasızlık garantisi olmadığını doğrula.
5. Servis talebine bugün için randevu ver, kabul et, kalite seç, teklif oluştur ve müşteriye sun. Retten sonra yeni sürümü kontrol et. Onaylı işe ek ücret eklenememeli.
6. Tek ustayla galeri ve müşteri işlerini sıraya al. Lift etiketi, usta adı, yüzde, süre ve bekleme nedeni doğru olmalı. Ustayı eğitime gönder, geri geldiğinde kalan işten devam et.
7. Parça gideri işe başlarken bir defa düşmeli. Hazır iş elle teslim edilene kadar gelir oluşmamalı. Teslimden sonra servis gelirini, müşteri kaydını ve satış adedini kontrol et.
8. Garanti talebi varsa başlamadan tam iade veya ücretsiz tamir akışından birini seç. İkinci ödeme ya da iade olmamalı.
9. İstanbul ve Çanakkale arasında hızla geçiş yap. Müşteri aracının satış, kiralama, transfer ve stok değerinde görünmediğini kontrol et. Uygulamadan çıkıp dönünce olayların tekrarlanmadığını doğrula.
10. Aktif işler varken tekrar .mec dışa aktar. Mümkünse ayrı Safari profilinde geri yükleyip iş süreleri, garanti, arşiv ve servis finansını karşılaştır.

Fiziksel test, Gemini ve Business bağımsız denetimleri bekleniyor. A5.6, ana dal birleştirmesi ve canlı yayın için onay verilmedi.

## Doğrulama sonucu

- Node son tur 307/307. Önceki turdaki iki uzun ekonomi regresyonu dahil 309 farklı başarılı senaryo. Bu iki test son düzenlemelerden sonra tekrarlanmadı. Paketleme 2/2.
- Kesintiden sonra kalan ve düzeltilen senaryoların ayrı koşuları dahil live-prices Chromium 128, WebKit 128 farklı başarılı test. İlk koşularda otomasyonun eksik personel içe aktarımları ve sentetik şubeye taşınan servis kimliği hataları giderildi.
- Sahne 6/6, servis masası 6/6, kaynak ömrü 10/10, performans 10/10, servis akışı 6/6. İki sekmede eşzamanlı teslimat aynı iş için tek gelir oluşturdu.
- Temiz profilde gerçek .mec 8/8. İki tarayıcıda v0.25, v0.26, bekleyen ve çalışan işler. Her birinde 400 satış, 399 finans anlık görüntüsü ve iki arşiv parçası kontrol edildi. İlk testte brüt gelir ile net sonuç karıştırıldığı için gelir ve gider ayrı doğrulandı.
- [Ekonomi ve performans ölçümleri](a55-metrics.md) geliştirme sırasında alındı. Son görünürlük ve doğrulama düzenlemelerinden sonra uzun ölçümler tekrarlanmadı.
