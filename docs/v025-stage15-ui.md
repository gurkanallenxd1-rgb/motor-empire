# v0.25 Aşama 1.5-B · Gemini entegrasyon sözleşmesi

Taban `d937561`. Arayüz `app.mjs` içinden `createSaleUI` çağırır. `show(view,bike,meeting,isSale,active,state)` görüşmeyi, `finance(state)` tüm şubeleri gösterir. Aynı görüşmede panel kapatmak taslakları silmez. Taslaklar kayda yazılmaz. Şube ve motosiklet kimliği mevcut `meetingAction` yolundan gelir. Para TL, günler oyun günüdür.

| Panel | Kaynak ve eylem |
| --- | --- |
| Satış | İlan fiyatı `bike.ask`, teklif `meeting.price`, piyasa `roadValue(bike)`. Otomatik `negotiate(meetingId)`, `reject(meetingId)`. Satış `sell({meetingId,useTradeIn,useCredit,bankId})`. Alış fiyat editörü bağımsızdır. |
| Müşteri ve pazarlık | `profile`, mevcut soru ve itirazlar, `negotiationLog`, `patience`, `round`, `maxRounds`. Kaporalı fiyat yeniden pazarlığa açılmaz. |
| Araç ve takas | `meeting.tradeIn` yoksa panel gizlenir. `bike`, `offeredValue`, `agreedValue`, `status`, `settled`, `appraisal` kullanılır. `appraise-trade-in(meetingId)` ve `negotiate-trade-in({meetingId,offer})`. Fark kapora ve kredi öncesidir. Açık teklifte müşteri beklentisi esas alınır. Galeriden bir araç çıkar ve biri girer. |
| Banka | `BANKS`, `bankMonthlyRate`, `calculateCreditPlan`. `apply-credit({meetingId,bankId,downPayment,termMonths})`. Yalnız aynı banka, tutar, vade ve peşinat için onaylı `creditApplication` kullanılabilir. Gün hesabı bugünkü satış varsayımıyla `day + settlementDays`. Kredi planı ile takas ve kapora sonrası gerçek havale tutarı farklı olabilir. |
| Rezervasyon | `reserve-bike({meetingId,deposit,days})`. `bike.reservation` içinde `agreedPrice`, `deposit`, `createdDay`, `expiresDay`. `cancel-reservation({reason})` için customer kaporayı bırakır, gallery iade ve 2 itibar kaybı, bank iade üretir. |
| Belgeler | Mevcut ekspertiz ve hasar bulguları ile satış öncesi özet. Resmî belge düzenlenmez. |
| Finans | `pendingPayouts` içindeki `settled` ve `dueDay`, tahsilatta `ledger.payoutId` ile eşleşen gün, yoksa vade. `depositLiabilities`, tüm şubelerdeki rezervasyonlar ve etkin defterdeki bank_transfer, deposit_liability, deposit_refund. Her listede 15 satırlık sayfalama. Arşiv arka planda okunmaz. |

## Gemini'den beklenen veriler

- Kişisel limit için başvuruya bağlı isteğe bağlı `creditLimit` (TL), müşterinin kesin dönüşü için rezervasyona bağlı `returnDay` (oyun günü) sağlanmalı. Eksik bilgi bilinmiyor olarak kalır. Asgari peşinattan hesaplanan üst sınır ve son rezervasyon günü ayrı kavramlardır.
- Birleşik işlemin kesin tutarları istenirse motorun satışla aynı kuralları kullanan salt okunur dökümü gerekir. Gerçekleşen havale kaynağı `pendingPayouts` olarak kalır. Resmî belge için satış kimliğiyle eşleşen gerçek belge kaydı gerekir.
- Yeni banka kimlikleri için logo ve renk eşlemesi eklenmeli. Ortak değişiklik noktaları `app.mjs` görüşme ve finans çağrıları, `index.html` panel kimlikleri, `style.css`, tarayıcı testleri ve proje belgeleri. Mantık, kayıt şeması ve aktarım modülleri bu dalda değişmedi.
