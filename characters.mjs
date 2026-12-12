import { complaintReview,saleReview,starsFor } from './reviews.mjs?v=0.18.4';
import { catalog, modelOf } from './bikes.mjs?v=0.16.1';

export const clamp = (value,min,max)=>Math.max(min,Math.min(max,value));

export function stableNumber(key) {
  let result = 2166136261;
  for (let i=0;i<key.length;i+=1) result = Math.imul(result ^ key.charCodeAt(i),16777619);
  return result >>> 0;
}

export const chance = (id,salt)=>(stableNumber(`${salt}|${id}`)%10000)/10000;
const names = ['Deniz','Ece','Mert','Selin','Kerem','İpek','Bora','Derya','Emir','Aylin','Can','Elif','Ozan','Zeynep','Kaan','Melis'];
const surnames = ['Kaya','Demir','Aksoy','Şahin','Kurt','Aydın','Arslan','Yıldız','Koç','Çelik','Öztürk','Tan','Yılmaz','Kılıç'];

// Tek merkezli 10 Türkiye müşteri arketipi (dengelenebilir simülasyon parametreleri)
export const CUSTOMER_ARCHETYPES = Object.freeze([
  { id:'student', type:'Öğrenci', job:'Üniversite öğrencisi', category:'commuter', goal:'Kampüse gidip gelmek',
    personality:'Tutumlu', skill:4, patience:3, maxRounds:4, premium:.88, budgetMin:45000, budgetMax:155000, ccMax:250 },
  { id:'courier', type:'Kurye', job:'Moto kurye', category:'scooter', goal:'Günlük teslimat yapmak',
    personality:'Pratik', skill:4, patience:2, maxRounds:3, premium:.94, budgetMin:55000, budgetMax:175000, ccMax:250 },
  { id:'new_rider', type:'Yeni motosiklet kullanıcısı', job:'Mağaza çalışanı', category:'commuter', goal:'İlk motosikletini almak',
    personality:'Temkinli', skill:1, patience:4, maxRounds:4, premium:1.01, budgetMin:65000, budgetMax:225000, ccMax:300 },
  { id:'daily_commuter', type:'Günlük ulaşım kullanıcısı', job:'Muhasebe uzmanı', category:'commuter', goal:'İşe gidip gelmek',
    personality:'Sakin', skill:2, patience:4, maxRounds:4, premium:.99, budgetMin:75000, budgetMax:280000, ccMax:450 },
  { id:'performance', type:'Performans tutkunu', job:'Tasarımcı', category:'sport', goal:'Hafta sonu sürüşleri',
    personality:'Meraklı', skill:3, patience:3, maxRounds:4, premium:1.06, budgetMin:180000, budgetMax:920000, ccMin:250 },
  { id:'tourer', type:'Uzun yol sürücüsü', job:'Mühendis', category:'adventure', goal:'Şehirler arası turlar',
    personality:'Dayanıklı', skill:3, patience:4, maxRounds:5, premium:1.05, budgetMin:220000, budgetMax:1050000, ccMin:350 },
  { id:'collector', type:'Koleksiyoncu', job:'Mimar', category:'naked', goal:'Koleksiyonuna özel bir model eklemek',
    personality:'Seçici', skill:3, patience:5, maxRounds:5, premium:1.12, budgetMin:260000, budgetMax:1900000, minCondition:88 },
  { id:'investor', type:'Yatırımcı', job:'Finans danışmanı', category:'sport', goal:'Değer koruyacak temiz model almak',
    personality:'Analitik', skill:4, patience:3, maxRounds:4, premium:.97, budgetMin:190000, budgetMax:1550000 },
  { id:'trader', type:'İkinci el motosiklet tüccarı', job:'Motosiklet tüccarı', category:'naked', goal:'Kârlı yeniden satış',
    personality:'Hesapçı', skill:5, patience:2, maxRounds:3, premium:.87, budgetMin:85000, budgetMax:800000 },
  { id:'premium', type:'Premium motosiklet müşterisi', job:'Şirket yöneticisi', category:'touring', goal:'Üst segment konfor ve prestij',
    personality:'Talepkâr', skill:2, patience:3, maxRounds:3, premium:1.10, budgetMin:400000, budgetMax:2250000, ccMin:600 },
]);

const pick = (items,id,key)=>items[Math.floor(chance(id,key)*items.length)];

export function archetypeWeight(archetype, { province, season, regime, category, cc, channel } = {}) {
  let weight = 1;
  if (category && archetype.category === category) weight *= 1.55;
  if (cc) {
    if (archetype.ccMax && cc > archetype.ccMax) weight *= 0.28;
    if (archetype.ccMin && cc < archetype.ccMin) weight *= 0.35;
  }
  if (season === 'Kış') {
    if (archetype.id === 'courier' || archetype.id === 'daily_commuter') weight *= 1.45;
    if (archetype.id === 'performance' || archetype.id === 'tourer') weight *= 0.55;
  } else if (season === 'İlkbahar' || season === 'Yaz') {
    if (archetype.id === 'performance' || archetype.id === 'tourer' || archetype.id === 'new_rider') weight *= 1.35;
  }
  if (regime === 'Kriz' || regime === 'Durgunluk') {
    if (archetype.id === 'courier' || archetype.id === 'student' || archetype.id === 'trader') weight *= 1.35;
    if (archetype.id === 'investor') weight *= 1.18;
    if (archetype.id === 'premium' || archetype.id === 'collector') weight *= 0.62;
  } else if (regime === 'Büyüme') {
    if (archetype.id === 'premium' || archetype.id === 'performance' || archetype.id === 'collector') weight *= 1.32;
  }
  if (province && [6,7,16,26,34,35,41,42,48,59,77].includes(province)) {
    if (archetype.id === 'premium' || archetype.id === 'collector' || archetype.id === 'investor') weight *= 1.25;
  }
  if (channel === 'tiktok' && (archetype.id === 'student' || archetype.id === 'new_rider')) weight *= 1.4;
  if (channel === 'influencer' && (archetype.id === 'performance' || archetype.id === 'tourer')) weight *= 1.4;
  if (channel === 'facebook' && (archetype.id === 'courier' || archetype.id === 'daily_commuter')) weight *= 1.35;
  return weight;
}

export function characterFor(id, context = null) {
  let archetype;
  if (context) {
    const weighted = CUSTOMER_ARCHETYPES.map(item => ({ item, w: archetypeWeight(item, context) }));
    const total = weighted.reduce((sum, entry) => sum + entry.w, 0);
    let cursor = chance(id, 'occupation-weighted') * total;
    archetype = weighted.find(entry => (cursor -= entry.w) <= 0)?.item ?? CUSTOMER_ARCHETYPES[0];
  } else {
    archetype = pick(CUSTOMER_ARCHETYPES, id, 'occupation');
  }
  const preferred = pick(catalog,id,'model');
  const score = key=>Math.round(chance(id,key)*100);
  const wealth = score('wealth');
  const age = archetype.id==='student' ? 19+Math.floor(chance(id,'age')*8)
    : archetype.id==='premium' || archetype.id==='collector' ? 29+Math.floor(chance(id,'age')*34)
    : 21+Math.floor(chance(id,'age')*45);
  const experience = archetype.id==='new_rider' ? Math.min(2,age-18)
    : Math.round(chance(id,'experience')*(age-18));
  const skillJitter = Math.floor(chance(id,'skill-var')*3)-1; // -1, 0, +1
  const patienceJitter = Math.floor(chance(id,'patience-var')*3)-1;
  const skill = clamp(archetype.skill + skillJitter, 1, 5);
  const patience = clamp(archetype.patience + patienceJitter, 2, 5);
  const maxRounds = clamp(archetype.maxRounds + (patience >= 4 ? 1 : 0), 3, 5);
  const budgetSpan = archetype.budgetMax - archetype.budgetMin;
  const budget = Math.round(archetype.budgetMin + ((wealth / 100) ** 1.35) * budgetSpan);
  const mechanicalBase = archetype.id==='trader' || archetype.id==='tourer' ? 55 : archetype.id==='new_rider' ? 20 : 35;
  const mechanical = clamp(Math.round(mechanicalBase + score('mechanics') * 0.55), 5, 100);
  return {
    id,
    archetypeId: archetype.id,
    type: archetype.type,
    job: archetype.job,
    goal: archetype.goal,
    personality: archetype.personality,
    premium: archetype.premium,
    age,
    name: `${pick(names,id,'first')} ${pick(surnames,id,'last')}`,
    portrait: {type:'emoji'},
    knowledge: score('motorcycles'),
    mechanical,
    trust: score('trust'),
    skepticism: score('skepticism'),
    wealth,
    budget,
    risk: score('risk'),
    experience,
    skill,
    patience,
    maxRounds,
    urgency: pick(['normal','urgent','patient'],id,'urgency'),
    brand: preferred.brand,
    model: preferred.id,
    category: archetype.category ?? preferred.category,
  };
}

export const QUESTIONS = Object.freeze({
  history:'Kaza veya şasi hasarı geçmişi var mı?', maintenance:'Bakımlar nasıl, hangi parçalar işlem gördü?',
  inspection:'Ekspertiz veya servis belgesini görebilir miyim?', price:'Bu fiyatı neye göre belirlediniz?',
});
export const ANSWERS = Object.freeze({
  disclose:'Durumu açıkça anlat', document:'Belgeyi göster', deny:'Bir sorun olmadığını söyle', defer:'Yanıtı ertele',
});
export const STRATEGIES = Object.freeze({
  damaged:'Hasarlı haliyle açıkça sat', repaired:'Onarılmış aracı geçmişiyle sat',
  documented:'Belgeli satış', conceal:'Hasarı açıklamadan sat', cosmetic:'Görsel bakım yapıp riskli sat',
});
export const RESOLUTIONS = Object.freeze({
  repair:'Ücretsiz onarım', compensation:'Kısmi tazminat', refund:'Motosikleti geri al', dismiss:'Şikâyeti reddet',
});
export const isRisky = strategy=>strategy==='conceal' || strategy==='cosmetic';
export const hasDocuments = bike=>Boolean(bike.garageInspection || bike.lastRepair ||
  bike.inspections?.some(report=>report.package==='full' && report.result));
export const reputationTier = score=>score>=90 ? 'Prestijli galeri' : score>=70 ? 'Güvenilir galeri'
  : score>=40 ? 'Ortalama galeri' : score>=20 ? 'Şüpheli galeri' : 'Güvenilmez galeri';

export function setReputation(state,delta,reason) {
  const trade = state.trade;
  const history = trade.reputationHistory ??= [{day:state.day,score:trade.reputation,reason:'Başlangıç'}];
  trade.reputation = clamp(trade.reputation+delta,0,100);
  if (history.at(-1).score!==trade.reputation) history.push({day:state.day,score:trade.reputation,reason});
}

export function recordCustomerPurchase(trade,sale,meeting,satisfaction) {
  const profile=meeting.profile;
  if(!profile.id)return;
  const customers=trade.customers??={};
  const member=customers[profile.id]={...(customers[profile.id]??{id:profile.id,purchases:0,visits:0}),lastAnswers:(customers[profile.id]?.lastAnswers??[]).slice()};
  member.purchases++;
  member.lastModel=sale.name;
  member.lastAnswers=meeting.dialogue?.answers??[];
  member.lastDay=sale.day;
  member.satisfaction=satisfaction;
}

export function rememberSale(state,sale,meeting,bike,worker) {
  const profile=meeting.profile;
  const satisfaction=state.trade.history[0].satisfaction;
  recordCustomerPurchase(state.trade,sale,meeting,satisfaction);
  const text=saleReview(bike,meeting,sale,satisfaction,worker,stableNumber(sale.id));
  (state.trade.reviews??=[]).unshift({saleId:sale.id,...(profile.id?{customerId:profile.id}:{}),person:profile.name,
    day:sale.day,branchId:sale.branchId,stars:starsFor(satisfaction),text});
}

export function complaintCost(sale,choice,repairQuote) {
  if (choice==='refund') return sale.price;
  if (choice==='repair') return Math.max(650,repairQuote(sale.openComplaint.item).cost,Math.round(sale.price*.045));
  if (choice==='compensation') return Math.max(500,Math.round(sale.price*.085));
  return 0;
}

export function reviewComplaint(state,sale,choice,day = state.day) {
  const reviews = state.trade.reviews;
  const idx = reviews?.findIndex(item=>item.saleId===sale.id) ?? -1;
  if (idx === -1) return;
  const review = reviews[idx] = {...reviews[idx]};
  [review.stars,review.text] = complaintReview(choice,stableNumber(`${sale.id}:${choice}`));
  review.day = day;
  const existingCustomer = state.trade.customers?.[review.customerId];
  if (existingCustomer) {
    const newSat = review.stars * 20;
    const updated = {
      ...existingCustomer,
      satisfaction: newSat,
      lastExperience: choice === 'dismiss' ? 'complaint_open' : 'complaint_resolved',
    };
    const purchases = updated.purchases ?? 0;
    const returningVisits = updated.returningVisits ?? 0;
    const referrals = updated.referralsCount ?? 0;
    const loyalty = clamp(Math.round(Math.min(50, purchases * 15) + Math.min(15, returningVisits * 5) + Math.min(15, referrals * 6) + clamp(Math.round((newSat - 50) * 0.6), -25, 30)), 0, 100);
    updated.loyaltyScore = loyalty;
    updated.tier = (purchases >= 3 && loyalty >= 80) || ((updated.totalSpent ?? 0) >= 1_000_000 && loyalty >= 75) ? 'vip'
      : (purchases >= 2 || loyalty >= 60) ? 'regular' : 'new';
    state.trade.customers[review.customerId] = updated;
  }
  state.trade.reviews.sort((a,b)=>b.day-a.day);
}

export function recallCustomer(trade,bike,day,index) {
  const key = `${bike.id}:${day}:${index}`;
  if (!trade) return null;
  const peers = Object.values(trade.customers ?? {}).filter(item=>item.purchases && item.satisfaction>=60
    && item.lastDay<day && !(bike.meetings ?? []).some(meeting=>meeting.profile.id===item.id));
  if (!peers.length) return null;
  const hasVip = peers.some(item=>item.tier==='vip');
  const hasRegular = peers.some(item=>item.tier==='regular');
  const loyaltyBonus = hasVip ? 0.14 : hasRegular ? 0.07 : 0;
  if (chance(key,'returning') >= .08+trade.reputation*.004+loyaltyBonus) return null;
  const model = modelOf(bike);
  const branchId = String(bike.branch ?? 1);
  const interests = peers.filter(item=>{
    const profile = characterFor(item.id);
    const brandMatch = profile.brand===model?.brand || (item.brandPrefs ?? []).includes(model?.brand);
    const branchMatch = (item.branchScores?.[branchId]?.purchases ?? 0) > 0;
    return brandMatch || branchMatch || profile.category===model?.category || item.lastModel===bike.name;
  });
  const pool = interests.length ? interests : peers;
  const vipPool = pool.filter(item=>item.tier==='vip' || item.tier==='regular');
  return pick(vipPool.length && chance(key,'vip-recall') < 0.65 ? vipPool : pool, key, 'returning-person') ?? null;
}
