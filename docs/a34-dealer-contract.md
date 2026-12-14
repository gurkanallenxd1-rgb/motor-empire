# MOTOR EMPIRE v0.27 A3.4 · Gemini entegrasyon sözleşmesi

Taban `b1bb4704bc880edec60c65bfbed4e24deef023bf`. Uygulamadaki şema sürümü 1, modül anahtarı `0.27-34`. A1.3 ve Gemini A2.5'in özgün API listeleri teslim edilmedi. Aşağıdaki eşleştirme sohbet kararları ve uygulanan A3.4 isimlerine dayanır. Gemini tarafındaki birebir ad doğrulaması açıktır. Bilinmeyen eski adlar için varsayımsal takma ad eklenmedi.

## A1.3 / A2.5 / A3.3 eşleştirmesi

A1.3 sütununda bilinen kavram, A2.5 sütununda son ortak kararla doğrulanabilen gereksinim yer alır. “—” özgün adın veya davranışın doğrulanamadığını belirtir.

|A1.3 kavramı|A2.5 ortak kapsam|A3.3 çağrısı|A3.4 uygulaması|
|---|---|---|---|
|Teşhir|Salt okunur görünüm|getShowroomSnapshot(branchId)|Denetleyici kimlikle şubeyi bulur, getShowroomSnapshot(branch) sonucunu görsele verir|
|Tek araç|—|getVehiclePresentation|vehicles dizisinde vehicleId ile seçim|
|Marka alanı|1 / 1–2 / 2–3 / 3–4 / 4–6|getBrandZoneSnapshot|brandZoneRange ve brandZones, sözleşmeden bağımsız|
|Yatırım|Bağımsız seviyeler|getInvestmentQuote|Şube ve atölyede mevcut nextBranchTier ve workshopUpgradeOption, diğerlerinde getInvestmentQuote(branch,assetType)|
|Yükseltme|Depo için şube koşulu|requestInvestment|Şube upgrade-office, atölye upgrade-workshop, yeni yatırımlar dealer/invest|
|Yerleşim|Ayrı teslimat alanları|requestVehiclePlacement|Otomatik yerleşim, dealer/reserve, dealer/release ve transfer-bike/consume. Serbest sürükleme yok|
|Sözleşme|19 marka|requestDealershipAction|dealer ve aşağıdaki durum geçişleri|
|Fabrika|—|requestFactoryOrderAction|Kapalı|
|Test sürüşü|—|requestTestDriveAction|Yeni bayi test sürüşü kapalı|
|PDI|—|requestPdiAction|Kapalı|
|Satış|—|requestRetailAction|Yeni sıfır satış kapalı, v0.26 ikinci el akışı korunur|
|İşlem sonucu|—|getOperationStatus|transact sonucu, event ve yenilenmiş görünüm. Geçmiş sorgu uç noktası yok|

## ShowroomViewModel

Görsel katmana yalnızca derin dondurulmuş görünüm verilir. Ham şube, kasa, defter, müşteri, kilit veya mutasyon işlevi aktarılmaz. Geçerli durum her zaman oyun motorundan okunur.

|Alanlar|Sözleşme|
|---|---|
|schemaVersion, branchId, revision|Şema, kalıcı şube, şubeye ait bayilik komut sırası. Genel oyun revizyonu değildir|
|branchTier, showroomLevel, warehouseLevel, workshopLevel|Şube uygunluk kademesi 1–5, S1–5, D0–5, L1–5|
|baseStockCapacity, extraStockCapacity, totalStockCapacity|Gerçek mevcut hak, ek depo, toplam|
|occupiedStock, incomingReservations, availableStockSlots|Şirket stok adedi, boş yer blokajı, kalan kapasite|
|displayCapacity, deliveryCapacity|2/4/6/10/16 ve 0/1/1/2/2|
|displaySlots, deliverySlots|Araç kimliği veya null. Bu aşamada teslimat alanları boş|
|brandZoneRange, brandZones|Alt ve üst sınır, üst sınıra kadar zoneId ve brandId yer tutucuları. Otomatik temsil tahsisi yok|
|vehicles|vehicleId, modelId, brandId, modelYear, name, ownerType, branchId, slotId, stage, location|
|contracts|brandId, contractId, status, allowedActions. Marka kimliği katalogdaki tam yazımdır|
|investmentQuotes|assetType, targetLevel, eligible, amountCents, quoteId. Uygunluk altyapıyı gösterir, nakit ayrıca doğrulanır|
|reservations|Şube içinde yer ayıran işlem kimlikleri|

Eski 2/4/6/10 hakları değişmez. Depo uygunluğu gerçek taban kapasitesini aşmayan en yüksek şube kademesidir. Şube fiyatları ve atölye koşulları v0.26'da kalır. S1–5 birikimli test TL bedelleri 0 / 100.000 / 300.000 / 750.000 / 1.500.000. D0–5 ek adetleri 0 / 5 / 10 / 20 / 40 / 80, birikimli bedeller 0 / 150.000 / 350.000 / 800.000 / 1.800.000 / 4.000.000. Yeni yatırımlar bir adım ilerler, yalnız fark tahsil edilir. D5 için B5 yeterli, S1 geçerlidir.

Şirket stoğundaki araç tek bir garage kaydıdır. Sevkiyat hedef garajda bir kez sayılır. Hedefte ayrılan yer transferle aynı atomik işlemde tüketilir. Ayrılmış boş yer motosiklet değildir. Müşteri servisi ve teşhir listeleri sahiplik üretmez. Mevcut v0.26 garaj sahnesi taban kapasitesini kullanır. Bu sahne gelecekteki Gemini showroom çizimi değildir.

## Komut, olay ve güvenlik

Denetleyici dealerCommand(branch,action,fields) ile commandId, branchId, expectedRevision içeren talebi oluşturur. Kimlik etkin kariyer kapsamında dealer:şube:sıra biçimindedir. Şube sırası, kariyer değiştirilince yeniden okunur. Teklif için invest alanları assetType, targetLevel, quoteId. İstemcinin tutarı kullanılmaz. reserve yeni yer ayırır, release reservationId ister. consume yalnız transfer-bike hedef komutunda kullanılabilir. Normal yürütme transact('dealer',undefined,command,branchId) üzerinden kilit altında yapılır. Tekrar ve eski sıra reddedilir. Görsel nesneler işlem başlatmaz.

Marka komutları brandId taşır. eligible → apply → submitted. approve ile approved, reject ile rejected olur. approved → activate → active. active → suspend → suspended, resume ile yeniden active. terminate onaylı, aktif veya askıdaki sözleşmeyi terminated yapar. expire aktif veya askıdaki sözleşmeyi expired yapar. Yeniden başvuru yeni contractId üretir. Test yönetiminde kararlar manueldir. Otomatik süre, teminat, prim, hedef ve kredi tanımlı değildir.

Başarılı kayıt sonrası tarayıcıdaki motor:dealer olayının detail alanı schemaVersion, eventId, operationId, branchId, revision, day, type taşır. Olay kimliği işlem kimliğine :0 eklenerek üretilir. Aynı olay ikinci kez finans hareketi oluşturamaz. Şube değişiminde, başka sekme güncellemesinde, açılışta ve sıra boşluğunda görünümü yeniden al. Olaylar kalıcı geçmiş defteri değildir.

|A3.3 olayları|A3.4 karşılığı|
|---|---|
|SHOWROOM_UPGRADED, WAREHOUSE_UPDATED|Aynı adlar ve amountCents|
|DEALERSHIP_STATUS_CHANGED|Aynı ad, brandId, contractId ve status|
|Sona erme|DEALERSHIP_ENDED tek olay. status=terminated fesih, status=expired süre sonu. Askıda üretilmez. Tabela temsilini kaldır, stoğu silme|
|Yeni yer olayları|CAPACITY_RESERVED, CAPACITY_RELEASED, CAPACITY_CONSUMED ve reservationId|
|BRANCH_UPDATED, VEHICLE_PLACED, VEHICLE_REMOVED, BRAND_ZONE_CHANGED|Mevcut oyun yenilemesinde görünüm tekrar okunur. Ayrı olay yok|
|FINANCE_COMMITTED|Yeni yatırımlarda aynı yatırım olayı ve dealerOp defter kanıtı. Ek tahsilat yok|
|FACTORY_ORDER_CHANGED, FACTORY_DELIVERY_RECEIVED, CUSTOMER_MEETING_CHANGED, TEST_DRIVE_STARTED, TEST_DRIVE_RETURNED, PDI_STATUS_CHANGED, VEHICLE_HANDOVER_COMPLETED, WARRANTY_STATUS_CHANGED|Yeni bayilik olayları beklemede. Mevcut müşteri, servis ve garanti yolları korunur|

Eski kayıtta dealer bulunmuyorsa S1, D0, sıfır komut, boş sözleşme ve rezervasyonlar yalnızca okunurken türetilir. İlk işlemde şema yazılır. Yatırımlar aktif ve arşiv defterinde şube, tarih, etiket, işlem kimliği, tür, kategori ve tarife farkıyla mevcut sıralı denetimde karşılaştırılır. Yeni kayıtlar için eski sürüme geri aktarım desteklenmez. Test için eski kariyerin bir kopyasını kullan.
