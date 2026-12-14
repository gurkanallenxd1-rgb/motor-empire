# MOTOR EMPIRE 0.26 · 5.6 — bağımsız denetim ve cihaz kabulü

Taban `435b03c188e9786fea7cfc89e5ace129477dc7e2`. Aday dal `feature/v0.26-stage5.6`. Bu sürümde değiştirilmeyen alanlar arasında satış, talep, fiyatlandırma, kabul, maaş, garanti olasılıkları, bölgesel çarpanlar, 24 saatlik saat modeli ve görsel varlıklar bulunuyor.

## Bulgu eşlemesi

Denetimlerin tam metni bu istekte yer almıyor. Aşağıdaki 17 satır istek metnindeki konuların çalışma eşlemesidir. B1–B4 dışında verilen kısa kodlar bu tabloya aittir. Rapor sahiplerinin özgün kimlikleriyle bire bir eşleme bağımsız kontrolde teyit edilmeli. P0 bildirilmedi.

| Öncelik ve konu | Uygulama | Doğrulama |
|---|---|---|
| P1 B1 · Business P1-01 | Garanti kararında iş, ekip ve gider yok. Onayla sıraya girer. Eski çalışan tamir korunur. | stage5-6.test.mjs, 1/1.000/30.000 ms ve 5 gün, eski kayıt, acceptance56.browser.mjs |
| P1 B2 · Business P1-02 | Durumdan beklenen hareketleri üretip defterle karşılaştırma. 23.800 TL yeniden tahsilat reddi. | Yerel, soğuk arşiv ve sağlama toplamı doğru bozuk .mec |
| P1 B3 · Business P1-03 | Faaliyet neti ve tüm şirketin yatırım hariç kasa farkı ayrı. Tam ilave maaş ikinci kez düşülmüyor. | economy56.mjs, ücret payı ve bölünmüş saat testi |
| P1 B4 · Business P1-04 | Önkoşullar, gerçek işe alım ve ardışık yükseltme ödemeleri. Negatif marja geri dönüş yazılmaz. | Yatırım tablosu ve yıllık 4→5 karşılaştırması |
| P1 G1 · Gemini | Landscape bloğu kapatıldı. Yön değişiminde eski düzen genişliği kalırsa aynı viewport bildirimi yeniden uygulanıyor. | service-desk.browser.mjs, renk, sütun, boyut ve kamera testleri |
| P2 G2 · Gemini finans | B2 ile ortak service-audit.mjs. İş, şube, kategori, yön, kuruş, TL, ödeme işareti ve birbirini dışlayan giderler. | stage5-6.test.mjs, final-career.browser.mjs |
| P2 G3 · Gemini modüller | Uygulama ve tembel yüklenen modüller aynı 0.26-560 sorgusuyla açılır. | Statik grafik ve mobil ağ günlüğü |
| P2 B5 · finansman | Kasa engeli teknik sıradan ayrı gösterilir. Karşılanamayan iş diğerlerini kilitlemez. | stage5-5.test.mjs, servis masası |
| P2 B6 · teknik kaynak | Lift, usta, uzman ve sıra ayrımı. Çalışan ekip yokken de bekleme zamanı ölçülür. | economy56.mjs ve service-desk.browser.mjs |
| P2 B7 · öncelik | Dengeli, galeri ve müşteri seçenekleri şubeye kaydedilir. İş ağırlıkları aynı kalır. | stage5-6.test.mjs, acceptance56.browser.mjs |
| P2 B8 · şirket CRM | G4 CRM görünümüyle ortak kimlik çalışması. trade.serviceContacts satış listesinden ayrı tutulur. Satıcı profili yalnız aynı kayıt anahtarı varsa gösterilir. | Satın alma oluşturmama ve 250 kişi sınırı testleri |
| P2 B9 · yatırım tabanı | Sentetik lift kapasitesi ile nitelikli şube, ek usta ve yeni şube senaryoları ayrıldı. | stage5-5.test.mjs ve economy56.mjs |
| P3 G4 · Gemini CRM | B8 ile ortak çözüm. Ham kimlik yerine şube, model, gün, memnuniyet ve mevcut ziyaret sayısı. | acceptance56.browser.mjs |
| P3 B10 · ilk gün | İlk talep, hedef seviye ve kadro kurulduktan sonra testte yeniden üretilir. | economy56.mjs, serviceDay(target,1) |
| P3 B11 · bölgesel ölçüm | Plaka tohumu ve etkin olmayan bölgesel çarpan ayrıldı. | Dört il karşılaştırması |
| P3 B12 · teklif stratejisi | Retler ve kabul edilen parça sınıfları ayrıldı. Garanti tamiri ve tam iade ayrı politika koşuları. | 30/90/365 gün tabloları |
| P3 B13 · finans görünümü | Mevcut bordro satırında süreye göre pay. Dağılımı olmayan eski maaşlarda net bilinmiyor. | Bordro regresyonu ve mobil finans paneli |

## Kayıt ve davranış sınırları

- Kayıt açılışında etkin kayıt, arşiv varsa kilit içindeki sıralı parça okuyucusuyla mutabık olmalı. Son okunan ham kayıt değişmediyse aynı mağazada sıcak yol tekrar arşiv okumaz. Ayrı sekmeden yeni bir kayıt geldiğinde tekrar denetim yapılabilir. Eksik ödeme için yeni para hareketi yazılmaz.
- Talebin teknik bekleme tahmini mevcut kabul hesabına aittir. Kasa yetersizken ekranda kesin süre verilmez. Oyuncu garanti kararı vermediği sürece açık iş kalır. Gönderilen tamir kararından sonra ikinci iade yoktur.
- Şirket servis dizini son 250 kişiyi tutar. Garanti borcu müşteri dizininde değil, iş kaydındadır. Aktif işlerden eksik kişi özeti türetilebilir. Eski veride farklı kimlikleri aynı isim veya modele bakarak bağlamak güvenli değildir. Ortak anahtarı olmayan geçmişler ayrı kalır. Ziyaret sayısı yeni dizinde izlenen ziyaretlerle sınırlıdır.
- Faaliyet neti kaydedilmiş bordro payını kullanır. Henüz gün sonu gelmediyse o günün maaşı deftere yansımamış olabilir. Tahminî şirket yatırım getirisi ayrı rapordadır.
- Önceki fiziksel cihaz onayı A5.2.2 içindi. A5.6 için fiziksel onay verilmedi.

## Fiziksel iPhone kabul listesi

1. Önceki test adresindeki kariyeri manuel dışa aktar. Yeni adreste ayrı depolama alanını kontrol et. Kopyayı içe aktar ve kasa, borç, itibar, stok, kredi, rezervasyon ile banka tarihlerini karşılaştır.
2. Servis ekranı açıkken dikeyden yataya ve geri dön. Kamerayı iki sınıra sürükle, yakınlaştır ve Genel ile ortala. Siyah kenar veya kırpılan kontrol olmamalı.
3. Temel, detaylı, kapsamlı paketlerin süre ve fiyatlarını, tek sütun görünümünü ve sistem renklerini incele. Gizli kusur kontrol edilmeden görünmemeli.
4. Önceliği değiştir. Aynı anda galeri, müşteri, garanti ve ekspertiz işi aç. Usta eğitimi ve dönüşünde kalan işin korunduğunu kontrol et.
5. Yetersiz kasayla pahalı ve ucuz iş sırala. Uygun iş devam etmeli. Pahalı iş kesin süre vermemeli.
6. Garanti talebinde karar vermeden Safari’yi kapatıp aç. Kasa, lift ve usta boş kalmalı. Karar beklerken .mec aktarımını dene.
7. Ayrı taleplerde tamir ve iade seç. İki sekmede teslimata bas. Her ödeme tek görünmeli. İadeden sonra tamir başlamamalı.
8. Finans panelinde günlük ve tüm zamanlar servis gelirini, maaş payını, iade ve garantiyi karşılaştır. Galeri profili → Müşteriler bölümünde ziyaretin satış adedini yükseltmediğini doğrula.
9. Şube değiştir, geri dön ve arşivli kariyeri yeni bir Safari profiline aktar. Aktif işlerle geçmiş kayıtları karşılaştır.
10. Aynı commit üzerinde Business ve Gemini denetimini tamamla. Ana dala geçiş için ayrıca kullanıcı onayı gerekir.
