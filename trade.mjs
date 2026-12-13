import { evaluateSale } from './reviews.mjs?v=0.18.4';
import { isYusufListing, yusufMeeting, yusufReply, YUSUF_ID, YUSUF_PRICE } from './easter-eggs.mjs?v=0.16.1';
import { ANSWERS, CUSTOMER_ARCHETYPES, QUESTIONS, characterFor, chance, clamp, hasDocuments, isRisky,
  recallCustomer, setReputation, stableNumber } from './characters.mjs?v=0.18.4';
export { stableNumber } from './characters.mjs?v=0.18.4';
import { modelOf } from './bikes.mjs?v=0.16.1';
import { shippingQuote } from './provinces.mjs?v=0.16.1';
import { BANKS, createTradeInForMeeting } from './trade-finance.mjs?v=0.25.0';
import { pickReferralCandidate, updateCustomerOnVisit } from './customer-crm.mjs?v=0.25.0';

export const MAX_ROUNDS = 3;
export const createTrade = () => ({ reputation:50, history:[] });
const roundPrice = price => Math.max(50,Math.round(price / 50) * 50);

const firstNames = ['Deniz','Ece','Mert','Selin','Kerem','İpek','Bora','Derya','Emir','Aylin','Can','Elif','Ozan','Zeynep','Kaan','Melis'];
const lastNames = ['Kaya','Demir','Aksoy','Şahin','Kurt','Aydın','Arslan','Yıldız','Koç','Çelik','Öztürk','Tan','Yılmaz','Kılıç'];
const avatars = ['🧑','👩','👨','👩🏻','👨🏽','🧑🏾','👩🏽','👨🏻'];

const feminineNames = new Set(['Ece','Selin','İpek','Aylin','Elif','Zeynep','Melis']);
const masculineNames = new Set(['Mert','Kerem','Bora','Emir','Can','Ozan','Kaan']);

export function avatarForName(name) {
  const first = name?.trim().split(/\s+/,1)[0];
  if (feminineNames.has(first)) return '👩';
  if (masculineNames.has(first)) return '👨';
  return '🧑';
}

function profileFor(key) {
  const seed = stableNumber(key);
  const { id: archetypeId, ...role } = CUSTOMER_ARCHETYPES[(seed >>> 5) % CUSTOMER_ARCHETYPES.length];
  const age = archetypeId === 'student' ? 19 + (seed % 8) : 21 + (seed % 46);
  return {
    ...role, archetypeId, age,
    name: `${firstNames[seed % firstNames.length]} ${lastNames[(seed >>> 9) % lastNames.length]}`,
    avatar: avatars[(seed >>> 16) % avatars.length],
  };
}

function buildBuyerObjections(bike, value, rivalBenchmark) {
  const objections = [];
  if (bike.km > 35000) objections.push(`Yüksek kilometre (${bike.km.toLocaleString('tr-TR')} km)`);
  if (bike.condition < 86 || bike.faults?.length) objections.push('Kondisyon / hasar düşüşü');
  if (!hasDocuments(bike)) objections.push('Ekspertiz / bakım belgesi eksik');
  if (value && bike.ask > value * 1.12) objections.push('Piyasa değerinin üzerinde ilan');
  if (rivalBenchmark && rivalBenchmark.totalPrice < bike.ask) {
    objections.push(`${rivalBenchmark.company} daha uygun (${Math.round(rivalBenchmark.totalPrice).toLocaleString('tr-TR')} TL)`);
  }
  return objections;
}

const ARCHETYPE_OPENERS = Object.freeze({
  student: ['Öğrenci bütçesiyle bakıyorum,', 'Okul ve şehir içi ulaşım için düşünüyorum,', 'Bütçemi zorlamadan bir motor arıyorum,'],
  courier: ['Kurye olarak günde saatlerce bineceğim,', 'Teslimatta kullanacağım için maliyet önemli,', 'İş motoru olarak değerlendiriyorum,'],
  new_rider: ['İlk motosikletim olacak,', 'Yeni başlayacağım için temiz ve güvenli bir motor istiyorum,', 'Acemiliği atacağım bir model arıyorum,'],
  daily_commuter: ['İşe gidip gelirken kullanacağım,', 'Her gün trafikte bineceğim için sorunsuz olması şart,', 'Günlük kullanım için mantıklı bir seçenek arıyorum,'],
  performance: ['Hafta sonu sürüşleri için performans arıyorum,', 'Gaz tepkisi ve kondisyonu benim için kritik,', 'Bu sınıfta diri bir makine bakıyorum,'],
  tourer: ['Uzun yolda yormayacak bir motor istiyorum,', 'Şehirler arası turlar için güvenilirlik önceliğim,', 'Uzun yol kondisyonu sağlam bir model arıyorum,'],
  collector: ['Koleksiyonluk temizlikte bir örnek arıyorum,', 'Orijinalliği ve kondisyonu benim için belirleyici,', 'Özel bir model olduğu için detaylara dikkat ediyorum,'],
  investor: ['Değerini koruyacak temiz bir motor bakıyorum,', 'Piyasa karşılığı ve hasar kaydı benim için önemli,', 'Alım-satım değerini gözeterek teklif veriyorum,'],
  trader: ['Piyasa gerçeklerine göre hesap yapıyorum,', 'Ticari olarak kurtaracak rakamdan almak durumundayım,', 'Emsallerine göre net bir rakam konuşalım,'],
  premium: ['Üst segment konfor ve kusursuz kondisyon bekliyorum,', 'Bakımlı ve eksiksiz bir motosiklet tercihim,', 'Kalite ve kondisyon uyuşuyorsa hızlı karar veririm,'],
});

const tl = n => Math.round(n).toLocaleString('tr-TR');

function formatCreditClause(meeting, seed) {
  const req = meeting?.creditRequest;
  if (!req) return '';
  const cash = Math.round(meeting.profile?.cashBudget ?? meeting.profile?.budget ?? 0);
  const price = Math.round(meeting.price ?? 0);
  const shortfall = Math.max(0, price - cash);
  const financed = Math.round(req.financedAmount ?? Math.max(0, price - (req.downPayment ?? 0)));
  const term = req.termMonths;
  const templates = shortfall > 0
    ? [
        `Şu an ${tl(cash)} TL nakdim var; eksik kalan ${tl(shortfall)} TL için ${term} ay vadeyle ${tl(financed)} TL kredi kullanmak istiyorum.`,
        `Elimde ${tl(cash)} TL nakit bulunuyor, aradaki ${tl(shortfall)} TL farkı ${tl(financed)} TL tutarında ${term} ay vadeli krediyle tamamlamayı planlıyorum.`,
        `Nakit olarak ${tl(cash)} TL çıkarabiliyorum; kalan ${tl(shortfall)} TL için ${term} ay vadede ${tl(financed)} TL kredi çekmem gerekecek.`,
      ]
    : [
        `Şu an ${tl(cash)} TL nakdim var ancak bütçemi rahat tutmak için ${term} ay vadeyle ${tl(financed)} TL kredi kullanmak istiyorum.`,
        `Elimde ${tl(cash)} TL nakit bulunuyor; nakitimi korumak adına ${tl(financed)} TL tutarında ${term} ay vadeli krediyle ilerlemek isterim.`,
      ];
  const line = templates[(seed + (meeting.round ?? 0)) % templates.length];
  req.shortfall = shortfall;
  req.reason = line;
  return line;
}

function formatTradeInClause(meeting, seed) {
  const ti = meeting?.tradeIn;
  if (!ti?.bike) return '';
  const b = ti.bike;
  const brand = b.brand ?? b.name?.split(' ')[0] ?? 'Motosiklet';
  const model = b.name ?? brand;
  const year = b.year ?? '';
  const ask = Math.round(ti.agreedValue ?? ti.offeredValue ?? ti.customerAsk ?? 0);
  const label = model.toLowerCase().startsWith(brand.toLowerCase()) ? model : `${brand} ${model}`;
  const templates = [
    `Elimde ${year} model ${label} var, takasta ${tl(ask)} TL bekliyorum.`,
    `Takas için ${year} ${label} motorumu getirdim; beklentim ${tl(ask)} TL.`,
    `${year} model ${label} motosikletimi ${tl(ask)} TL değerle takasa saydırmak istiyorum.`,
  ];
  return templates[(seed + (meeting.round ?? 0)) % templates.length];
}

function formatDepositClause(meeting, seed) {
  const dep = meeting?.depositOffer;
  if (!dep) return '';
  const deposit = Math.round(dep.deposit ?? 0);
  const remaining = Math.round(dep.remainingBalance ?? Math.max(0, (meeting.price ?? 0) - deposit));
  const days = dep.days ?? 3;
  const templates = [
    `Şimdi ${tl(deposit)} TL kapora bırakıp kalan ${tl(remaining)} TL ödemeyi ${days} gün sonra tamamlayabilirim.`,
    `Bugün ${tl(deposit)} TL kapora verebilirim; kalan ${tl(remaining)} TL için ${days} gün içinde geri döneceğim.`,
    `Motosikleti ayırmak için ${tl(deposit)} TL kapora bırakayım, kalan ${tl(remaining)} TL bakiyeyi ${days} gün sonra getiririm.`,
  ];
  const line = templates[(seed + (meeting.round ?? 0)) % templates.length];
  dep.remainingBalance = remaining;
  dep.reason = line;
  return line;
}

function formatConditionFactor(bikeMeta, seed) {
  if (!bikeMeta) return '';
  const factors = [];
  if (bikeMeta.km > 35000) factors.push(`${tl(bikeMeta.km)} km olması`);
  else if (bikeMeta.km > 0 && bikeMeta.km <= 10000) factors.push(`${tl(bikeMeta.km)} km gibi düşük kilometresi`);
  if (bikeMeta.hasDamage) factors.push('hasar geçmişi');
  else if (bikeMeta.condition < 86) factors.push(`%${bikeMeta.condition} kondisyonu`);
  else if (bikeMeta.condition >= 92) factors.push(`%${bikeMeta.condition} temiz kondisyonu`);
  if (!factors.length) return '';
  const joined = factors.join(' ve ');
  const variants = [
    `${joined} teklifimi doğrudan etkiliyor.`,
    `${joined} nedeniyle bütçemi buna göre ayarladım.`,
  ];
  return variants[seed % variants.length];
}

function buyerSpeech(bike, profile, category, seed, objections) {
  const openers = ARCHETYPE_OPENERS[profile.archetypeId] ?? ['İlanı inceledim,'];
  const opener = openers[seed % openers.length];
  const meta = {
    km: bike.km ?? 0,
    condition: bike.condition ?? 90,
    hasDamage: Boolean(bike.faults?.length || bike.damageHistory?.length),
  };
  const factor = formatConditionFactor(meta, seed);
  if (objections?.length && seed % 2 === 0) {
    return `${opener} ${objections[0]} nedeniyle fiyat konusunda temkinliyim.`;
  }
  if (factor) return `${opener} ${factor}`;
  if (profile.category === category) {
    const lines = [
      `${opener} aradığım sınıfta bir model, fiyatta anlaşabiliriz.`,
      `${opener} tam istediğim tarzda bir motosiklet.`,
    ];
    return lines[seed % lines.length];
  }
  const lines = [
    `${opener} son fiyatınızı duymak isterim.`,
    `${opener} bugün ciddi bir teklif vermek istiyorum.`,
  ];
  return lines[seed % lines.length];
}

export function findRivalBenchmark(world, bike, province = 34) {
  if (!world?.companies?.length || !bike) return null;
  const targetModel = modelOf(bike);
  if (!targetModel) return null;
  let best = null;
  for (const company of world.companies) {
    for (const item of company.stock ?? []) {
      if (item.state !== 'ready' || !Number.isFinite(item.ask)) continue;
      const rivalModel = modelOf({ name: item.model });
      if (!rivalModel || rivalModel.category !== targetModel.category) continue;
      const branch = company.branches?.find(b => b.id === item.branch);
      const freight = branch && branch.province !== province ? shippingQuote(branch.province, province).fee : 0;
      const totalPrice = item.ask + freight;
      if (!best || totalPrice < best.totalPrice) {
        best = { company: company.name, modelName: rivalModel.name, price: item.ask, freight, totalPrice, condition: item.condition ?? 85 };
      }
    }
  }
  return best;
}

export function createBuyer(bike,day,index,reputation,value,legacy,trade,context = null) {
  const id = `buyer:${bike.id}:${day}:${index}`;
  const seed = stableNumber(id);
  const memory = context?.followProfile ? trade?.customers?.[context.followProfile.id] : bike.tradeStrategy ? recallCustomer(trade,bike,day,index) : null;
  const enhanced = bike.tradeStrategy && !legacy;
  const model = modelOf(bike);
  const category = model?.category;
  const profileContext = enhanced && context ? { ...context, category, cc: model?.cc } : null;
  const profile = context?.followProfile ?? (enhanced ? characterFor(memory?.id ?? `buyer-${stableNumber(id)%12000}`, profileContext) : profileFor(id));
  if (legacy) profile.name = legacy.name;
  const fit = (profile.category === category ? .07 : -.035)
    +(profile.model===model?.id && profile.id ? .06 : profile.brand===model?.brand && profile.id ? .025 : 0);
  const condition = (bike.condition - 90) * .0018;
  const mileage = Math.min(.11,bike.km / 650000);
  const docBonus = hasDocuments(bike) ? .022 : -.012;
  const maintenanceBonus = bike.lastRepair ? .012 : 0;
  const referral = !memory && enhanced && context?.referral !== false
    ? (context?.referral ?? pickReferralCandidate(trade, bike, day, index))
    : null;
  const rememberedProof = memory?.lastAnswers?.some(answer=>answer.choice==='disclose' || answer.choice==='document');
  const requestChance = enhanced ? clamp(.34-(rememberedProof ? .07 : 0)+(profile.experience<3 ? .11 : 0)+(profile.skepticism-profile.trust)*.002+(60-reputation)*.003,.16,.82) : 0;
  const topics = Object.keys(QUESTIONS);
  const request = enhanced ? (chance(id,'ask') < requestChance ? topics[seed%topics.length] : null) : bike.disclosureMode && seed%3!==0 ? (seed%2 ? 'history' : 'inspection') : null;
  const trust = bike.disclosureMode==='disclose' && bike.damageHistory?.length ? .018 : request && bike.disclosureMode==='conceal' ? -.025 : 0;
  const damagePenalty = Math.min(.18, (bike.damageHistory?.length ?? 0) * .04 + (bike.faults?.length ?? 0) * .035);
  const riskyPremium = enhanced && isRisky(bike.tradeStrategy)
    ? (1-(profile.knowledge+profile.mechanical)/200)*(bike.cosmeticPresentation ? .06 : .03) : 0;
  const rivalBenchmark = enhanced && context?.competition ? findRivalBenchmark(context.competition, bike, context.province) : null;
  const rivalDrag = rivalBenchmark && rivalBenchmark.totalPrice < bike.ask
    ? clamp((bike.ask - rivalBenchmark.totalPrice) / Math.max(1, bike.ask) * .35, 0, .08) : 0;
  const rawMultiplier = (enhanced ? .88+profile.wealth*.002 : profile.premium) + fit + condition - mileage + docBonus + maintenanceBonus + trust + riskyPremium - rivalDrag - damagePenalty + (reputation - 50) * .0014;
  const valuationMultiplier = clamp(rawMultiplier, .72, 1.12);
  const calculatedBudget = roundPrice(value * (bike.marketTerms?.budget ?? 1) * valuationMultiplier);
  const profileMaxBudget = profile.creditEligible ? (profile.totalBudget ?? profile.budget) : (profile.cashBudget ?? profile.budget);
  const profileCap = enhanced ? Math.min(profileMaxBudget,roundPrice(profileMaxBudget*(bike.marketTerms?.budget ?? 1))) : Infinity;
  const budget = Math.min(profileCap,calculatedBudget);
  const price = legacy?.price ?? Math.min(bike.ask > 0 ? bike.ask : Infinity, budget, roundPrice(budget * (.76 + (seed % 14) / 100)));
  const limitCapByAsk = bike.ask > 0 ? Math.min(bike.ask, Math.max(price, budget)) : Math.max(price, budget);
  const maxRounds = enhanced ? (profile.maxRounds ?? MAX_ROUNDS) : MAX_ROUNDS;
  const objections = enhanced ? buildBuyerObjections(bike, value, rivalBenchmark) : [];

  let speech;
  if (memory) {
    const tierPrefix = memory.tier === 'vip' ? 'VIP müşteriniz olarak ' : memory.tier === 'regular' ? 'Düzenli müşteriniz olarak ' : '';
    const branchFamiliar = context?.branchId && (memory.branchScores?.[String(context.branchId)]?.purchases ?? 0) > 0;
    const expText = memory.lastExperience === 'complaint_resolved'
      ? 'Önceki sorunumu hızlıca çözmeniz güven verdi. '
      : memory.lastExperience === 'complaint_open'
      ? 'Önceki sorun hâlâ aklımda, bu sefer daha temkinliyim. '
      : memory.lastExperience === 'tradein'
      ? 'Önceki takas işleminden memnun kalmıştım. '
      : memory.lastExperience === 'credit'
      ? 'Önceki kredi sürecimiz sorunsuz geçmişti. '
      : rememberedProof
      ? 'O zaman aracın durumunu açıkça anlatmıştınız. '
      : '';
    const branchText = branchFamiliar ? 'Bu şubenizi zaten tanıyorum. ' : '';
    speech = `${tierPrefix}geçen alışverişimde ${memory.lastModel} almıştım. ${expText}${branchText}${request ? QUESTIONS[request] : 'Yine uğramak istedim.'}`;
  } else if (referral) {
    const baseLine = enhanced && request ? QUESTIONS[request] : buyerSpeech(bike,profile,category,seed,objections);
    speech = `${referral.referrerName} sizin galeriyi tavsiye etti. ${baseLine}`;
  } else {
    speech = enhanced && request ? QUESTIONS[request] : request==='history' ? 'Hasar geçmişini görebilir miyim?'
      : request==='inspection' ? 'Ekspertiz ve servis bilgilerini paylaşır mısınız?' : buyerSpeech(bike,profile,category,seed,objections);
  }

  const rawMemoryTrust = memory
    ? Math.round((memory.satisfaction-50)*.16) + (rememberedProof ? 4 : 0) + (memory.tier === 'vip' ? 4 : memory.tier === 'regular' ? 2 : 0)
    : referral ? 8 : undefined;
  const memoryTrust = rawMemoryTrust !== undefined ? clamp(rawMemoryTrust, -10, 10) : undefined;

  let creditRequest = null;
  let depositOffer = null;
  if (enhanced && profile.creditEligible && bike.ask > (profile.cashBudget ?? profile.budget) && profileMaxBudget >= bike.ask * 0.85) {
    const reqBank = BANKS[seed % BANKS.length];
    const minDown = roundPrice(bike.ask * reqBank.minDownRatio);
    const initDown = Math.max(minDown, Math.min(roundPrice((profile.cashBudget ?? profile.budget) * 0.85), roundPrice(bike.ask * 0.35)));
    creditRequest = {
      requestedBy: 'buyer',
      bankId: reqBank.id,
      downPayment: initDown,
      financedAmount: Math.max(0, roundPrice(price - initDown)),
      termMonths: reqBank.terms[0],
      reason: 'Nakit bütçem tamamına yetmiyor, banka kredisiyle tamamlamak istiyorum.',
    };
  } else if (enhanced && !memory && chance(id, 'deposit-offer') < 0.20) {
    const depAmount = Math.max(1000, roundPrice(Math.min((profile.cashBudget ?? profile.budget) * 0.25, price * 0.15)));
    depositOffer = {
      requestedBy: 'buyer',
      deposit: depAmount,
      remainingBalance: Math.max(0, roundPrice(price - depAmount)),
      days: 2 + (seed % 3),
      reason: '',
    };
  }

  const resultMeeting = { id, kind:'sale', profile, day, price, anchor:bike.ask, limit:limitCapByAsk, round:0, maxRounds,
    patience:profile.patience, status:'open', ...(request ? {request} : {}),
    ...(objections.length ? {objections} : {}),
    ...(rivalBenchmark ? {rivalBenchmark} : {}),
    ...(memory?.tier ? {tier:memory.tier} : {}),
    ...(referral ? {referredBy:referral.referrerId, referrerName:referral.referrerName} : {}),
    ...(creditRequest ? {creditRequest} : {}),
    ...(depositOffer ? {depositOffer} : {}),
    ...(enhanced ? {
      financingProfile: {
        cashBudget: profile.cashBudget ?? profile.budget,
        monthlyIncome: profile.monthlyIncome ?? 0,
        creditCapacity: profile.creditCapacity ?? 0,
        totalBudget: profileMaxBudget,
        creditEligible: Boolean(profile.creditEligible),
      },
      budgetCap: Math.min(bike.ask > 0 ? bike.ask : Infinity,profileCap),
      bikeMeta: { km: bike.km ?? 0, condition: bike.condition ?? 90, hasDamage: Boolean(bike.faults?.length || bike.damageHistory?.length) },
      dialogue:{answers:[],suspicion:0, ...(memoryTrust !== undefined ? {memoryTrust} : {})},
      returning:Boolean(memory), negotiationLog:[{round:0, actor:'buyer', price, text:speech}]
    } : {}),
    speech };
  if (enhanced) {
    const tradeIn = createTradeInForMeeting({ id, kind: 'sale', profile }, bike, day, memory);
    if (tradeIn) resultMeeting.tradeIn = tradeIn;
  }
  syncCreditRequest(resultMeeting);
  syncDepositOffer(resultMeeting);
  if (enhanced && !request) {
    const clauses = [
      formatTradeInClause(resultMeeting, seed),
      formatCreditClause(resultMeeting, seed),
      formatDepositClause(resultMeeting, seed),
    ].filter(Boolean);
    if (clauses.length) {
      resultMeeting.speech = `${resultMeeting.speech} ${clauses.join(' ')}`.trim();
      if (resultMeeting.negotiationLog?.[0]) resultMeeting.negotiationLog[0].text = resultMeeting.speech;
    }
  } else if (enhanced) {
    formatCreditClause(resultMeeting, seed);
    formatDepositClause(resultMeeting, seed);
  }
  return resultMeeting;
}

export function createSeller(bike,day,marketValue) {
  if (isYusufListing(bike)) return yusufMeeting(bike,day);
  const id = 'seller:' + bike.id;
  const profile = bike.characterSeed ? characterFor(`seller-${stableNumber(bike.characterSeed)%1800}`) : profileFor(id);
  const seed = stableNumber(id);
  const speech = profile.id && profile.knowledge>=70
    ? ['Ben de emsallerine baktım. Fiyatı ona göre konuşalım.','Rapor ve piyasa değerini karşılaştırabiliriz.']
    : ['İlandaki fiyatı gördünüz. Siz ne teklif ediyorsunuz?','Motoru görmek isteyenler var, ama teklifinizi dinleyebilirim.','Ciddi bir teklif verirseniz fiyatta biraz esneyebilirim.'];
  const floor = roundPrice(bike.price * (.78 + (seed % 15) / 100));
  const informed = profile.id && profile.knowledge>=65 && Number.isFinite(marketValue)
    ? roundPrice(marketValue*(bike.urgency==='urgent' ? .73 : .85)) : floor;
  return { id, kind:'purchase', profile, day, price:bike.price, anchor:bike.price,
    limit:Math.min(bike.price,Math.max(floor,informed)), round:0, maxRounds:MAX_ROUNDS, patience:profile.patience,
    ...((bike.urgency || profile.urgency) ? {urgency:bike.urgency ?? profile.urgency} : {}),
    status:'open', speech:speech[seed % speech.length] };
}

export const isActive = meeting => meeting && ['open','agreed'].includes(meeting.status);

export function arrive(bike,day,reputation,value,trade,accept,prepare,context = null) {
  let arrived = 0;
  const freeSlots = Math.max(0, 5 - bike.meetings.filter(isActive).length);

  // Vadesi gelmiş geri dönüşleri normal ziyaret kotasından ve nextVisit kilidinden bağımsız işle (kapasite sınırını koruyarak)
  if (trade?.followUps?.length) {
    // Erteleme/bekleme penceresi (ilk dönüş gününden itibaren 7 gün) aşılırsa bayat geri dönüşleri temizle
    trade.followUps = trade.followUps.filter(item => day - (item.originalReturnDay ?? item.returnDay) <= 7);
    const isDueForBike = item => item.bikeId === bike.id
      && (!item.branchId || !context?.branchId || item.branchId === context.branchId)
      && item.returnDay <= day
      && !bike.meetings.some(m => isActive(m) && m.profile?.id === item.customerId);
    if (freeSlots === 0) {
      // 5 aktif görüşme doluyken vadesi gelen geri dönüşleri sessizce silme; kapasite açılana kadar ertesi güne ertele
      for (const item of trade.followUps) {
        if (isDueForBike(item)) {
          item.originalReturnDay ??= item.returnDay;
          item.deferredCount = (item.deferredCount ?? 0) + 1;
          item.returnDay = day + 1;
        }
      }
    } else {
      const dueIndex = trade.followUps.findIndex(isDueForBike);
      if (dueIndex !== -1) {
        const follow = trade.followUps[dueIndex];
        const profile = follow.previousProfile ?? characterFor(follow.customerId);
        const returningMeeting = createBuyer(bike, day, 'followup', reputation, value, undefined, trade, {...context,followProfile:profile,referral:false});
        returningMeeting.profile = profile;
        returningMeeting.maxRounds = follow.maxRounds ?? profile.maxRounds ?? MAX_ROUNDS;
        returningMeeting.patience = profile.patience;
        const rawCap = Math.min(
          bike.ask > 0 ? bike.ask : Infinity,
          Number.isFinite(follow.previousLimit) ? follow.previousLimit : Infinity,
          Number.isFinite(follow.previousBudgetCap) ? follow.previousBudgetCap : Infinity,
        );
        const limitCap = Number.isFinite(rawCap) ? rawCap : returningMeeting.limit;
        const bumped = Math.min(bike.ask, limitCap, Math.max(follow.previousPrice, roundPrice(follow.previousPrice * 1.045)));
        returningMeeting.price = bumped;
        returningMeeting.limit = limitCap;
        returningMeeting.budgetCap = limitCap;
        returningMeeting.returningOffer = true;
        syncBuyerRequests(returningMeeting);
        returningMeeting.previousOffer = follow.previousPrice;
        returningMeeting.speech = `Daha önce ${follow.previousPrice.toLocaleString('tr-TR')} TL konuşmuştuk. Teklifimi ${returningMeeting.price.toLocaleString('tr-TR')} TL olarak yeniledim.`;
        returningMeeting.dialogue = {
          answers: (follow.previousAnswers ?? []).slice(),
          suspicion: 0,
          ...(returningMeeting.dialogue?.memoryTrust !== undefined ? { memoryTrust: returningMeeting.dialogue.memoryTrust } : {}),
        };
        returningMeeting.negotiationLog = [
          ...(follow.previousLog ?? []),
          { round: 0, actor: 'buyer', price: returningMeeting.price, text: returningMeeting.speech },
        ].slice(-16);
        prepare?.(returningMeeting);
        if (admitBuyer(bike, returningMeeting, trade, accept)) {
          trade.followUps.splice(dueIndex, 1);
          arrived += 1;
        }
      }
    }
  }

  if (day < bike.nextVisit) return arrived;
  const classDemand = (modelOf(bike)?.demand ?? .08) - .07;
  const demand = clamp(.76 + classDemand + (reputation - 50) * .006 + (bike.condition - 85) * .008
    - Math.max(0,bike.ask / value - 1) * .72 - Math.min(.24,bike.km / 250000),.10,1);
  const adjusted = clamp(demand*(bike.marketTerms?.demand ?? 1),.05,1);
  if (bike.marketTerms) bike.nextVisit = day+Math.max(1,Math.round(bike.marketTerms.days/3));
  const visits = (stableNumber(`${bike.id}:${day}:demand`) % 100) / 100 < adjusted ? 1 + Math.floor(reputation / 35) : 0;
  const count = Math.min(visits, 5 - bike.meetings.filter(isActive).length);
  for (let i=0;i<count;i+=1) {
    const meeting = createBuyer(bike,day,i,reputation,value,undefined,trade,context);
    prepare?.(meeting);
    arrived += Number(admitBuyer(bike,meeting,trade,accept));
  }
  return arrived;
}

function admitBuyer(bike,meeting,trade,accept) {
  if (accept && !accept(meeting)) return false;
  bike.meetings.push(meeting);
  if (meeting.profile.id && trade) {
    updateCustomerOnVisit(trade, meeting, bike, meeting.day);
  }
  return true;
}

export function advertisedArrival(bike,day,reputation,value,trade,channel,accept,prepare,context = null) {
  if (bike.meetings.filter(isActive).length>=5) return false;
  const meeting=createBuyer(bike,day,`ad-${channel}`,reputation,value,undefined,trade,{...(context ?? {}), channel});
  if (bike.meetings.some(other=>other.id===meeting.id || meeting.profile.id && other.profile.id===meeting.profile.id)) return false;
  prepare?.(meeting);
  return admitBuyer(bike,meeting,trade,accept);
}

function reactToEvidence(meeting,detect) {
  const {dialogue,profile} = meeting;
  if (detect) dialogue.discovered = true;
  if (dialogue.suspicion>=85 || (detect && profile.risk<25)) {
    meeting.status = 'left';
    meeting.speech = 'Anlattıklarınızla aracın durumu uyuşmuyor. Görüşmeyi bitiriyorum.';
    return;
  }
  meeting.price = Math.min(meeting.price,roundPrice(meeting.price*.92));
  meeting.limit = Math.min(meeting.limit,roundPrice(meeting.limit*.93));
  meeting.price = Math.min(meeting.price,meeting.limit);
  meeting.speech = detect ? 'Hasarı fark ettim. Bu koşullarda teklifimi düşürüyorum.' : 'Cevaplarınız beni düşündürdü. Teklifimi değiştirdim.';
}

export function observeBuyer(meeting,bike) {
  const {dialogue,profile} = meeting;
  if (meeting.status!=='open' || !dialogue || dialogue.disclosed || dialogue.discovered || !isRisky(bike.tradeStrategy)) return;
  if (!bike.faults.length && !bike.damageHistory?.length) return;
  const perception = (profile.knowledge+profile.mechanical+profile.experience*2)/600;
  const presentation = bike.cosmeticPresentation ? .75 : 1;
  if (chance(meeting.id,`observe:${meeting.round}`)<perception*presentation) reactToEvidence(meeting,true);
}

export function buyerQuestion(meeting) {
  if (!meeting.dialogue || !Object.prototype.hasOwnProperty.call(QUESTIONS,meeting.request) || !isActive(meeting)) return null;
  const topics = Object.keys(QUESTIONS);
  const position = topics.indexOf(meeting.request);
  const answered = new Set(meeting.dialogue.answers.map(answer=>answer.topic));
  return [...topics.slice(position),...topics.slice(0,position)].find(topic=>!answered.has(topic)) ?? null;
}

const reply = {
  history:['Geçmişini açıkça söylemeniz önemli.','Hasar kaydını bu açıklamayla daha iyi değerlendirebilirim.'],
  maintenance:['Yapılan bakımı bilmek işime yaradı.','Parçalarla ilgili söylediklerinizi not ettim.'],
  inspection:['Bu bilgiler ekspertiz riskini azaltıyor.','Servis geçmişi benim için önemliydi.'],
  price:['Fiyatın dayanağını anladım.','Emsallerle karşılaştırırken bunu dikkate alırım.'],
  document:['Belgeler söylediklerinizi destekliyor.','Yazılı kayıtlar daha rahat karar vermemi sağlıyor.'],
  missing:['Belgeyi görmeden bunu doğrulayamam.','Bahsettiğiniz kaydı göremedim.'],
  deny:['Söylediğiniz durumla hasar geçmişi uyuşmuyor.','Bu hasarı yok sayamam.'],
  clean:['Bu alanda belirgin bir sorun görmüyorum.','Bu konuyu ayrıca kontrol edeceğim.'],
  defer:['Bu soru cevapsızken temkinli olacağım.','Karar vermeden önce bu noktayı netleştirmek isterim.'],
  conflict:['Önceki yanıtınızla bu açıklama çelişiyor.','Az önceki açıklamanızı yeniden düşünmem gerekiyor.'],
  detect:['Hasarın izlerini fark ettim.','Araçtaki izler anlatılan tabloya uymuyor.'],
};

export function answerBuyer(meeting,bike,topic,choice) {
  if (topic!==buyerQuestion(meeting) || !topic || !Object.prototype.hasOwnProperty.call(ANSWERS,choice)) {
    throw new Error('Bu soru cevaplandı veya artık açık değil.');
  }
  const {dialogue,profile} = meeting;
  const evidence = Boolean(bike.faults.length || bike.damageHistory?.length || bike.damageRecords?.length);
  const documented = choice==='document' && hasDocuments(bike);
  const open = choice==='disclose' || documented;
  const conflict = evidence && open && dialogue.answers.some(answer=>answer.choice==='deny');
  const negative = conflict || choice==='defer' || (choice==='document' && !documented) || (choice==='deny' && evidence);
  const mechanical = profile.mechanical ?? 50;
  const skeptical = profile.skepticism ?? 50;
  const memory = dialogue.memoryTrust ?? (meeting.returning ? 12 : 0);
  const severity = Math.min(20,(bike.faults.length+(bike.damageHistory?.length ?? 0))*3);
  const reaction = conflict ? 'conflict' : documented ? 'document' : open ? topic
    : choice==='defer' ? 'defer' : choice==='document' ? 'missing' : evidence ? 'deny' : 'clean';

  dialogue.trust ??= clamp((profile.trust ?? 50)+memory,0,100);
  dialogue.patience ??= 70+Math.min(30,(profile.patience ?? 3)*5);
  const trustDelta = documented ? 16 : open ? 11 : 0;
  const penalty = conflict ? 28 : evidence && choice==='deny' ? 12+severity : negative ? 12 : 0;
  dialogue.trust = clamp(dialogue.trust+(negative ? -penalty : trustDelta),0,100);
  dialogue.suspicion = clamp(dialogue.suspicion+(negative ? penalty : open ? -10 : 0),0,100);
  dialogue.patience = clamp(dialogue.patience+(negative ? -penalty : open ? 5 : 0),0,100);
  dialogue.answers.push({topic,choice});
  if (open) dialogue.disclosed = true;

  const detect = !open && !dialogue.discovered && evidence && isRisky(bike.tradeStrategy)
    && chance(meeting.id,`detect:${topic}`) < (mechanical+skeptical+severity)/340;
  if (detect) dialogue.discovered = true;
  const roll = chance(meeting.id,`answer:${topic}:${choice}`);
  const lines = reply[detect ? 'detect' : reaction];
  const selected = Math.floor(roll*lines.length);
  const speech = lines[meeting.speech?.startsWith(lines[selected]) ? (selected+1)%lines.length : selected];
  if ((negative || detect) && (dialogue.patience===0 || dialogue.suspicion>=85 || (detect && profile.risk<25))) {
    meeting.status = 'left';
    meeting.speech = speech+' Bu yüzden görüşmeden çekiliyorum.';
  } else if (detect || (negative && roll<(dialogue.suspicion+skeptical*.35)/125)) {
    const reduction = .025+penalty/850+(detect ? .035 : 0);
    const floor = roundPrice(meeting.price*(1-reduction));
    meeting.price = Math.min(meeting.price,floor);
    meeting.limit = Math.max(meeting.price,Math.min(meeting.limit,roundPrice(meeting.limit*(1-reduction))));
    meeting.speech = speech+' Bu koşullarda teklifimi düşürüyorum.';
  } else if (open && !negative && roll<clamp((dialogue.trust-skeptical*.30+mechanical*.12+memory)/100,.08,.94)) {
    const cap = Math.min(meeting.anchor,meeting.limit,meeting.budgetCap ?? profile.budget ?? Infinity);
    const increased = roundPrice(meeting.price*(1+(documented ? .055 : .035)+mechanical*.00015));
    const price = Math.max(meeting.price,Math.min(cap,increased));
    meeting.speech = speech+(price>meeting.price ? ' Teklifimi artırabilirim.' : '');
    meeting.price = price;
  } else meeting.speech = speech;
  syncBuyerRequests(meeting);
  updateRequestClausesAfterRound(meeting);
  meeting.request = buyerQuestion(meeting);
  if (meeting.negotiationLog) {
    meeting.negotiationLog.push({ round: meeting.round, actor: 'buyer', price: meeting.price, text: meeting.speech });
  }
}

function logRound(meeting, actor, price, text) {
  if (!meeting.negotiationLog) return;
  meeting.negotiationLog.push({ round: meeting.round, actor, price, text });
  if (meeting.negotiationLog.length > 16) meeting.negotiationLog = meeting.negotiationLog.slice(-16);
}

export function syncBuyerRequests(meeting) {
  syncCreditRequest(meeting);
  syncDepositOffer(meeting);
}

function syncCreditRequest(meeting) {
  if (!meeting?.creditRequest || meeting.kind !== 'sale') return;
  const req = meeting.creditRequest;
  const bank = BANKS.find(b => b.id === req.bankId) ?? BANKS[0];
  const cashBudget = meeting.profile?.cashBudget ?? meeting.profile?.budget ?? 0;
  const tradeCredit = meeting.tradeIn?.status === 'agreed' ? (meeting.tradeIn.agreedValue ?? 0) : 0;
  const price = Math.max(0, (meeting.price ?? 0) - tradeCredit);
  if (price <= 0) {
    req.downPayment = 0;
    req.financedAmount = 0;
    req.shortfall = 0;
    return;
  }
  const minDown = roundPrice(price * bank.minDownRatio);
  const cashCap = roundPrice(cashBudget * 0.85);
  const targetDown = Math.max(minDown, Math.min(cashCap, roundPrice(price * 0.35)));
  const downPayment = price > 1000
    ? Math.min(price - 1000, targetDown)
    : Math.max(0, roundPrice(price * bank.minDownRatio));
  req.downPayment = downPayment;
  req.financedAmount = Math.max(0, Math.round((price - downPayment) * 100) / 100);
  req.shortfall = Math.max(0, Math.round(price - cashBudget));
}

function syncDepositOffer(meeting) {
  if (!meeting?.depositOffer || meeting.kind !== 'sale') return;
  const dep = meeting.depositOffer;
  const tradeCredit = meeting.tradeIn?.status === 'agreed' ? (meeting.tradeIn.agreedValue ?? 0) : 0;
  const netPrice = Math.max(0, (meeting.price ?? 0) - tradeCredit);
  dep.remainingBalance = Math.max(0, Math.round((netPrice - (dep.deposit ?? 0)) * 100) / 100);
}

function updateRequestClausesAfterRound(meeting) {
  if (meeting?.kind !== 'sale') return;
  const seed = stableNumber(`${meeting.id}:${meeting.round}`);
  const creditLine = formatCreditClause(meeting, seed);
  const depositLine = formatDepositClause(meeting, seed);
  if (meeting.status === 'open' || meeting.status === 'agreed') {
    const extra = [creditLine, depositLine].filter(Boolean).join(' ');
    if (extra && !meeting.speech?.includes(extra)) {
      meeting.speech = `${meeting.speech} ${extra}`.trim();
      if (meeting.negotiationLog?.length) {
        meeting.negotiationLog[meeting.negotiationLog.length - 1].text = meeting.speech;
      }
    }
  }
}

export function negotiate(meeting,offer) {
  const result = negotiateInner(meeting, offer);
  syncBuyerRequests(meeting);
  updateRequestClausesAfterRound(meeting);
  return result;
}

function negotiateInner(meeting,offer) {
  const maxRounds = meeting.maxRounds ?? MAX_ROUNDS;
  if (meeting.status !== 'open' || meeting.round >= maxRounds || meeting.patience <= 0) {
    throw new Error('Bu görüşmede pazarlık hakkı kalmadı.');
  }
  const buyer = meeting.kind === 'sale';
  if (offer !== undefined) {
    meeting.playerOffer = offer;
    if (buyer) logRound(meeting, 'player', offer, `Karşı teklif: ${Math.round(offer).toLocaleString('tr-TR')} TL`);
  }
  meeting.round += 1;
  meeting.patience -= 1;
  if (meeting.kind==='purchase' && meeting.fixedSeller===YUSUF_ID) {
    meeting.price = YUSUF_PRICE;
    meeting.speech = yusufReply(meeting);
    return;
  }
  // Satışta oyuncunun karşı teklifi alıcının mevcut teklifinden düşük veya eşitse anında kabul edilir
  if (buyer && offer !== undefined && offer <= meeting.price) {
    meeting.price = roundPrice(offer);
    meeting.status = 'agreed';
    meeting.speech = 'Bu fiyatı hemen kabul ediyorum. Satışı tamamlayabiliriz.';
    logRound(meeting, 'buyer', meeting.price, meeting.speech);
    return;
  }

  const effectiveLimit = buyer && meeting.anchor > 0 ? Math.min(meeting.anchor, meeting.limit) : meeting.limit;
  const gap = Math.abs(effectiveLimit - meeting.price);
  const roll = stableNumber(`${meeting.id}:${meeting.round}:automatic`) % 100;
  const urgencyResistance = buyer ? 0 : meeting.urgency==='urgent' ? -7 : meeting.urgency==='patient' ? 9 : 0;
  const intelligence = meeting.profile.id && Number.isFinite(meeting.profile.skepticism)
    ? (meeting.profile.skepticism-meeting.profile.trust)*.12+(meeting.dialogue?.suspicion ?? 0)*.3 : 0;
  const resistance = Math.max(0,meeting.profile.skill * 3 + (meeting.round - 1)*8 + urgencyResistance + intelligence);

  // Satışta aşırı yüksek karşı teklif (maksimum bütçenin %25 üzeri) müşteri sabrını hızla tüketir
  if (buyer && offer !== undefined && offer > meeting.limit * 1.25 && meeting.patience === 0) {
    meeting.status = 'left';
    meeting.speech = 'Bu fiyat bütçemin çok üzerinde. Görüşmeyi sonlandırıyorum.';
    logRound(meeting, 'buyer', meeting.price, meeting.speech);
    return;
  }

  const depResistance = buyer ? resistance + 12 : resistance;
  const depRollFloor = buyer ? 7 : 5;
  if ((roll < depResistance && meeting.patience === 0) || (meeting.round > 1 && roll < depRollFloor)) {
    meeting.status = 'left';
    meeting.speech = buyer ? 'Bütçeme uygun başka ilanlara bakacağım.' : 'Bu fiyata daha fazla bekleyemem. Görüşmeyi bitirelim.';
    logRound(meeting, 'buyer', meeting.price, meeting.speech);
    return;
  }
  if (!buyer && offer===meeting.price && roll>=resistance) {
    meeting.status = 'agreed';
    meeting.speech = 'Teklifinizi kabul ediyorum. Satın alımı onaylayabilirsiniz.';
    return;
  }
  // Satışta karşı teklif alıcının gizli limitinin içindeyse ve direnç geçilirse kabul edilebilir
  if (buyer && offer !== undefined && offer <= effectiveLimit) {
    const acceptChance = clamp(72 - meeting.profile.skill * 7 - ((offer - meeting.price) / Math.max(1, meeting.limit - meeting.price + 1)) * 28, 18, 92);
    if (roll < acceptChance) {
      meeting.price = offer;
      meeting.status = 'agreed';
      meeting.speech = 'Karşı teklifiniz bütçeme uyuyor, kabul ediyorum.';
      logRound(meeting, 'buyer', meeting.price, meeting.speech);
      return;
    }
  }
  if (buyer && !gap && offer === undefined && roll >= resistance) {
    meeting.status = 'agreed';
    meeting.speech = 'Bu fiyatta anlaşabiliriz, satışı tamamlayabiliriz.';
    logRound(meeting, 'buyer', meeting.price, meeting.speech);
    return;
  }
  if (!gap || roll < resistance) {
    meeting.speech = buyer ? 'Bu turda teklifimi artıramam. Önceki teklifim geçerli.' : 'Bu turda indirim yapamam. Önceki fiyatım geçerli.';
    logRound(meeting, 'buyer', meeting.price, meeting.speech);
    return;
  }
  const fraction = .18 + (6 - meeting.profile.skill) * .065 + (roll % 17) / 100 + meeting.round * .035;
  const step = Math.min(gap,roundPrice(gap * fraction));
  if (!buyer && offer !== undefined && offer>=Math.max(meeting.limit,meeting.price-step)) {
    meeting.price = offer;
    meeting.status = 'agreed';
    meeting.speech = 'Teklifinizi kabul ediyorum. Satın alımı onaylayabilirsiniz.';
    return;
  }
  if (buyer && offer !== undefined) {
    // Oyuncu karşı teklif verdiyse alıcı limitini ve ilan fiyatını aşmadan yeni bir orta fiyat sunar
    const target = Math.min(effectiveLimit, offer);
    const nextPrice = Math.max(meeting.price, Math.min(target, roundPrice(meeting.price + Math.max(step, (target - meeting.price) * 0.45))));
    meeting.price = Math.round(nextPrice * 100) / 100;
    meeting.speech = offer > effectiveLimit
      ? `İstediğiniz tutar bütçemi aşıyor, en fazla ${Math.round(meeting.price).toLocaleString('tr-TR')} TL verebilirim.`
      : `Orta yolu bulalım, yeni teklifim ${Math.round(meeting.price).toLocaleString('tr-TR')} TL.`;
    logRound(meeting, 'buyer', meeting.price, meeting.speech);
    return;
  }
  const rawNext = Math.round((meeting.price + (buyer ? step : -step)) * 100) / 100;
  meeting.price = buyer ? Math.min(effectiveLimit, rawNext) : rawNext;
  const condHint = buyer ? formatConditionFactor(meeting.bikeMeta, roll + meeting.round) : '';
  meeting.speech = buyer
    ? [
        `Bütçemi zorlayarak teklifimi ${tl(meeting.price)} TL seviyesine çıkarıyorum.${condHint ? ' ' + condHint : ''}`,
        `Bu fiyat benim için sınırda ama ${tl(meeting.price)} TL yapabilirim.`,
        `${meeting.profile?.job ? meeting.profile.job + ' bütçemle ' : ''}yeni teklifim ${tl(meeting.price)} TL, değerlendirin.`,
      ][roll % 3]
    : ['Sizin için fiyatı biraz düşürdüm.','Bu indirimle anlaşabiliriz.','Bundan biraz daha aşağı inebilirim.'][roll % 3];
  logRound(meeting, 'buyer', meeting.price, meeting.speech);
}

export function tradeSaleOutcome(bike,meeting,worker) {
  const satisfaction=evaluateSale(bike,meeting,{worker,
    honest:bike.disclosureMode!=='conceal'||meeting.dialogue?.disclosed===true,
    roll:stableNumber(meeting.id)%9-4});
  return {satisfaction,reputation:(satisfaction>=80?3:1)+(bike.tradeStrategy && !isRisky(bike.tradeStrategy)?1:0)};
}

export function finishTrade(state,meeting,bike,outcome,worker,branchId) {
  meeting.status = outcome;
  const sold = outcome === 'sold';
  const sale=sold?tradeSaleOutcome(bike,meeting,worker):null;
  const satisfaction=sale?.satisfaction??null;
  if(sale)setReputation(state,sale.reputation,'Motosiklet satışı');
  if (outcome==='left' && meeting.kind==='sale') {
    setReputation(state,-1,'Müşteri görüşmeden ayrıldı');
    // Şüphe seviyesi düşük uygun müşteriler deterministik %15-25 olasılıkla 2-5 gün sonra dönebilir
    const returnProb = clamp(0.15 + ((meeting.profile?.patience ?? 0) >= 4 ? 0.05 : 0) + ((bike.condition ?? 0) >= 90 ? 0.05 : 0), 0.15, 0.25);
    if (bike.tradeStrategy && meeting.profile?.id && !meeting.returningOffer
      && (meeting.dialogue?.suspicion ?? 0) < 55 && meeting.limit >= meeting.price
      && chance(meeting.id, 'followup-roll') < returnProb) {
      const followUps = state.trade.followUps ??= [];
      const alreadyQueued = followUps.some(item => item.customerId === meeting.profile.id && item.bikeId === bike.id);
      if (!alreadyQueued) {
        const delay = 2 + (stableNumber(`${meeting.id}:followup`) % 4); // 2-5 gün
        followUps.push({
          customerId: meeting.profile.id,
          bikeId: bike.id,
          branchId: branchId ?? null,
          returnDay: state.day + delay,
          previousPrice: meeting.price,
          previousLimit: meeting.limit,
          previousBudgetCap: meeting.budgetCap ?? meeting.limit,
          maxRounds: meeting.maxRounds ?? MAX_ROUNDS,
          previousProfile: meeting.profile,
          previousAnswers: (meeting.dialogue?.answers ?? []).slice(),
          previousLog: (meeting.negotiationLog ?? []).slice(-8),
        });
        if (followUps.length > 30) state.trade.followUps = followUps.slice(-30);
      }
    }
  }
  if (sold && state.trade.followUps?.length) {
    state.trade.followUps = state.trade.followUps.filter(item => item.bikeId !== bike.id);
  }
  state.trade.history.unshift({
    day:state.day, kind:meeting.kind, name:bike.name, person:meeting.profile.name, outcome,
    rounds:meeting.round, price:meeting.price, satisfaction,
  });
}

export function tradeSummary(trade, archiveSummary) {
  const buyers = trade.history.filter(row => row.kind === 'sale' && row.outcome !== 'expired');
  const sales = buyers.filter(row => row.outcome === 'sold');
  const totalBuyers = (archiveSummary?.tradeBuyers ?? 0) + buyers.length;
  const totalSales = (archiveSummary?.tradeSold ?? 0) + sales.length;
  const totalSat = (archiveSummary?.tradeSatisfactionSum ?? 0) + sales.reduce((total,row) => total + row.satisfaction,0);
  const average = totalSales ? Math.round(totalSat / totalSales) : null;
  return { success:totalBuyers ? Math.round(totalSales * 100 / totalBuyers) : null, average };
}
