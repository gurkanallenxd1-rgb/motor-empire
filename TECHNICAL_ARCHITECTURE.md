# Teknik mimari
Statik HTML, CSS ve ES modülleri HTTP üzerinden yüklenir. Genel oyun için uygulama sunucusu veya npm derlemesi gerekmez. index.html içindeki modül sürümleriyle alt import URL’lerini birlikte incele. Aynı modülün iki farklı URL ile yüklenmesi iki ayrı bellek durumu oluşturabilir.

|Katman|Dosyalar ve izlenecek işlem|
|---|---|
|Arayüz|index.html, style.css, app.mjs sayfa geçişleri, düğmeler, aktif şube ve tekrar çizim|
|Durum|game.mjs newGame, loadGame, perform, synchronize ve assets. Eylem öncesi güncel kayıt ve oyun zamanı okunur|
|Zaman|clock.mjs oyun günü ve hız, time-store.mjs sekmeler arası kilit ve kalıcılık|
|Pazar|bikes.mjs, catalog-data.mjs, valuation.mjs, commerce.mjs, trade.mjs ve customer-crm.mjs|
|İşletme|business.mjs ve automation.mjs personel, şube ve otomasyon. dealer-core.mjs yatırımlar ve marka sözleşmeleri|
|Fabrika|factory.mjs üretim, kapasite ve teslim. dealer-economy.mjs tarife ve risk. pdi.mjs teslimat öncesi kontrol. factory-sales.mjs satış ve demo|
|Servis|customer-service.mjs, service-audit.mjs, service-proof.mjs müşteri işi ve arşiv kanıtı|
|Rapor|finance.mjs hesaplama, finance-view.mjs dönem ve şube süzgeçleri. save-archive.mjs geçmiş kayıtlar|
|Sahne|showroom-live.mjs işletme durumunu showroom-stage.mjs sahnesine bağlar. service-workshop-stage.mjs servis alanını çizer|

## Hata takibi
Önce aynı dal ve aynı oyun gününü doğrula. Ekrandaki butondan komutu üreten view dosyasına, oradan perform içindeki doğrulamaya ve defter hareketine git. Yenilemeden sonra aynı varlık kimliğiyle tekrar oku. Salt gösterim hatası için kayıt şemasını değiştirme. Gelecekte değişiklik yapılırsa AGENTS.md kısıtlarını, ilgili birim testini ve tarayıcı senaryosunu birlikte kullan. CI hazırlık adımları .github/workflows/showroom-a41.yml ve release-package.yml içinde. CI geçici olarak HTML kopyalar, bunu temiz çalışma kopyasında yap.
