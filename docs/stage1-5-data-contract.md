# MOTOR EMPIRE v0.25 — Aşama 1.5-A -> 1.5-B Veri Sözleşmesi (Data Contract)

Bu belge, `feature/v0.25-stage1.5-logic` dalındaki Aşama 1.5-A iş mantığı güncellemelerinin Codex (Aşama 1.5-B UI) tarafından tüketilecek veri yapısını, `perform(...)` aksiyonlarını, payload formatlarını ve hata mesajlarını tanımlar.

## 1. Güncellenen Ortak Dosyalar
- `characters.mjs`
- `customer-crm.mjs`
- `trade-finance.mjs`
- `trade.mjs`
- `game.mjs`
- **Dokunulmayan UI/Medya dosyaları:** `index.html`, `style.css`, `app.mjs`, `customer-view.mjs`, 2D/3D görseller ve egzoz/motor sesleri değiştirilmemiştir.

---

## 2. Müşteri Profili ve Finansman Alanları (`characters.mjs`, `trade.mjs`)

`characterFor(id)` ve `meeting.profile` üzerinde aşağıdaki alanlar bulunur:
- `cashBudget`: `number` — Müşterinin nakit bütçesi (TL)
- `monthlyIncome`: `number` — Aylık gelir (TL)
- `creditEligible`: `boolean` — Kredi uygunluğu
- `creditCapacity`: `number` — Ek kredi kapasitesi (TL; `creditEligible === false` ise `0`, aksi halde en yüksek banka limiti `1.800.000 TL` ve ödeme gücüyle sınırlandırılır)
- `totalBudget`: `number` — `cashBudget + creditCapacity`
- `cooldownDays`: `number` — Satın alma sonrası müşteri tipine göre bekleme süresi (`9–28` gün)

`meeting` nesnesinde (özellikle `kind === 'sale'`):
- `financingProfile`: `{ cashBudget, monthlyIncome, creditEligible, creditCapacity, totalBudget }`
- `creditRequest`: `null | { requestedBy: 'buyer', bankId: string, downPayment: number, financedAmount: number, shortfall: number, termMonths: number, reason: string }` (pazarlık ve takas sonrası `downPayment`, `financedAmount`, `shortfall` ve `reason` dinamik güncellenir)
- `depositOffer`: `null | { requestedBy: 'buyer', deposit: number, remainingBalance: number, days: number, reason: string }` (pazarlık sonrası `remainingBalance` ve `reason` dinamik güncellenir)
- `tradeIn`: `null | TradeInObject`
  - `bike`: `{ id, name, modelId, brand, category, cc, year, km, condition, color, colorName, faults, damageHistory, price, province }`
  - `marketValue`, `customerAsk`, `customerFloor`, `offeredValue`, `agreedValue`, `netCashDifference`
  - `requestedBy`: `'buyer'`
  - `fromPreviousPurchase`: `boolean`
  - `targetAsk`: `number`
  - `status`: `'open' | 'agreed' | 'rejected'`
  - `settled`: `boolean` (satış sonrası `true`)
  - `appraisal`: `null | { appraisedValue, staffName, staffExperience, errorMarginPct, detectedFaults, report, day }`
  - `log`: `Array<{ round, actor, price, text }>`

---

## 3. Pazarlık ve Fiyat Tavanları (`trade.mjs`)
- `negotiate(meeting)` (klasik otomatik pazarlık, ikinci parametre `offer` verilmezse çalışır) ve `negotiate(meeting, offer)` (isteğe bağlı manuel teklif).
- Alıcı teklifleri (`meeting.price`) ve üst limit (`meeting.limit`) artık `bike.ask` (ilan fiyatı) ile sıkı şekilde sınırlandırılmıştır (`price <= bike.ask`, `limit <= bike.ask`).

---

## 4. `perform(state, action, bikeId, payload, branchId)` Aksiyonları (`game.mjs`)

### A. `negotiate` (Satış Görüşmesi Pazarlığı)
- **Payload:** `meetingId` (string) veya `{ meetingId, offer? }`
- `offer` verilmezse klasik otomatik pazarlık turu çalışır.

### B. `appraise-trade-in` (Takas Ekspertizi)
- **Payload:** `meetingId` (string) veya `{ meetingId }`
- **Çıktı:** `meeting.tradeIn.appraisal` nesnesini doldurur (`appraisedValue`, `staffName`, `staffExperience`, `errorMarginPct`, `detectedFaults`, `report`).

### C. `negotiate-trade-in` (Takas Pazarlığı)
- **Payload:** `{ meetingId, offer }`
- **Çıktı:** `meeting.tradeIn.offeredValue`, `agreedValue`, `status`, `netCashDifference` ve `log` güncellenir.

### D. `apply-credit` (Banka Kredi Başvurusu)
- **Payload:** `{ meetingId, bankId, downPayment, termMonths }`
- **Bankalar (`BANKS`):**
  - `anadolu` — Anadolu Taşıt Bankası (`maxLoan: 900_000`, `maxInstallmentRatio: 0.40`, `settlementDays: 1`, `terms: [12, 24, 36]`, `riskPolicy: 'Muhafazakâr'`)
  - `marmara` — Marmara Finans (`maxLoan: 1_400_000`, `maxInstallmentRatio: 0.48`, `settlementDays: 1`, `terms: [12, 24, 36]`, `riskPolicy: 'Dengeli'`)
  - `hizli` — Hızlı Motor Kredi (`maxLoan: 1_800_000`, `maxInstallmentRatio: 0.56`, `settlementDays: 0`, `terms: [12, 18, 24, 36]`, `riskPolicy: 'Esnek'`)
- **Çıktı (`meeting.creditApplication`):**
  `{ bankId, bankName, approved, rejectionReason, downPayment, principal, termMonths, monthlyRate, monthlyPayment, totalRepayment, totalInterest, settlementDays, settlementDay, installmentRatio, sealKey, appliedDay }`

### E. `reserve-bike` (Kapora ve Rezervasyon)
- **Payload:** `{ meetingId, deposit, days?, terms? }` (`days` varsayılan `3`, `1–7` arası)
- **`terms` varsayılanı (`DEFAULT_RESERVATION_TERMS`):**
  `{ forfeitOnCustomerCancel: true, refundOnGalleryCancel: true, refundOnBankReject: true, refundOnExpiry: false, maxExtensions: 1 }`
- **Çıktı (`bike.reservation`):**
  `{ meetingId, customerId, customerName, deposit, agreedPrice, remainingBalance, createdDay, expiresDay, extensionCount, terms }`
- `state.depositLiabilities`, kapora tutarı kadar artırılır (yükümlülük olarak izlenir).

### F. `extend-reservation` (Rezervasyon Uzatma)
- **Payload:** `{ days? }` (`1–3` gün, varsayılan `2`)
- **Kural:** `extensionCount < terms.maxExtensions` değilse hata fırlatır (`'Bu rezervasyon daha fazla uzatılamaz.'`).

### G. `cancel-reservation` (Rezervasyon İptali)
- **Payload:** `reason` veya `{ reason }` (`'customer' | 'gallery' | 'bank' | 'expired'`)
- **Davranış:** `bike.reservation.terms` kurallarına göre iade veya kaporayı galeride tutma uygular, `state.depositLiabilities` bakiyesini düşürür, `bike.stage = 'listed'` yapar. Süre dolduğunda `advance` / `synchronize` içinde `'expired'` otomatik tetiklenir.

### H. `sell` (Satış Tamamlama)
- **Payload:** `meetingId` veya `{ meetingId, useTradeIn?: boolean, useCredit?: boolean, bankId?: string }`
- **Satış Kaydı (`state.sales[0]`):**
  - `price`: Toplam satış bedeli
  - `totalCollected`: Tahsil edilecek toplam (`immediateCash + depositUsed + bankPayout + tradeInCredit`)
  - `depositUsed`: Rezervasyondan mahsup edilen kapora
  - `downPayment`: Kredili satışta peşinat (`immediateCash + depositUsed`)
  - `creditBank`, `bankPayout`, `creditDueDay`: Kredili satışta banka havalesi ve vade günü (`state.pendingPayouts` içinde takip edilir; vade gününde kasaya tek seferde geçer)
  - `tradeInBikeId`, `tradeInCredit`: Takas varsa yeni stok ID'si ve takas bedeli
