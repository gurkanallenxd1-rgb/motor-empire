import { categoryLabel, modelOf } from './bikes.mjs?v=0.26-560';
import { chance } from './characters.mjs?v=0.26-560';
import { provinceEconomy } from './economy.mjs?v=0.26-560';
import { YUSUF_MODEL } from './easter-eggs.mjs?v=0.26-560';
import { provinceOf, shippingQuote } from './provinces.mjs?v=0.26-560';

export const CHANNELS = Object.freeze({
  instagram:{label:'Instagram',icon:'IG',minimum:300,reach:125,intent:.0044,audience:'Görsel odaklı sürücüler',categories:['naked','sport']},
  tiktok:{label:'TikTok',icon:'TT',minimum:250,reach:190,intent:.0025,audience:'Yeni ve genç sürücüler',categories:['scooter','commuter']},
  facebook:{label:'Facebook',icon:'FB',minimum:250,reach:110,intent:.0048,audience:'Günlük kullanım ve yerel topluluklar',categories:['commuter','scooter']},
  google:{label:'Google',icon:'G',minimum:450,reach:80,intent:.0075,audience:'Aktif model ve fiyat arayanlar',categories:[]},
  billboard:{label:'Yerel billboard',icon:'BB',minimum:700,reach:155,intent:.0032,audience:'Şube çevresindeki sürücüler',categories:[],local:true},
  classifieds:{label:'İlan öne çıkarma',icon:'İL',minimum:350,reach:65,intent:.009,audience:'Satın almaya yakın ilan ziyaretçileri',categories:[]},
  influencer:{label:'Influencer iş birliği',icon:'İŞ',minimum:900,reach:225,intent:.0039,audience:'Tutkunlar ve niş topluluklar',categories:['sport','adventure','naked']},
});

export const PROMOTIONS = Object.freeze({
  season:'Sezon sonu indirimi',weekend:'Hafta sonu fırsatı',model:'Motosiklete özel indirim',
  clearance:'Stok eritme',loyalty:'Sadık müşteri teklifi',
});
export const MAX_BUDGET = 50_000;
const whole = (value,min,max)=>Number.isSafeInteger(value) && value>=min && value<=max;
const clamp = (value,min,max)=>Math.max(min,Math.min(max,value));
const has = (object,key)=>Object.hasOwn(object,key);
const round = value=>Math.round(value*100)/100;
const statuses = ['active','paused','ended','completed','funds'];
const moneyMax = 100_000_000;

export function validCampaign(plan,branches) {
  if (!plan || typeof plan.name!=='string' || !plan.name.trim() || plan.name.trim().length>48
    || !branches.some(branch=>branch.id===plan.branchId) || !provinceOf(plan.city)
    || !whole(plan.days,1,90) || !whole(plan.minPrice,0,moneyMax) || !whole(plan.maxPrice,plan.minPrice,moneyMax)
    || !(plan.category==='' || has(categoryLabel,plan.category))) return false;
  if (plan.kind==='offer') return has(PROMOTIONS,plan.channel) && whole(plan.discount,1,25)
    && (plan.channel!=='model' || typeof plan.model==='string' && plan.model.length>0 && plan.model.length<=100);
  return plan.kind==='ad' && has(CHANNELS,plan.channel)
    && whole(plan.budget,CHANNELS[plan.channel].minimum,MAX_BUDGET)
    && (!CHANNELS[plan.channel].local || plan.city===(branches.find(branch=>branch.id===plan.branchId).province ?? 34));
}

export function validMarketing(book,branches,day) {
  if (book===undefined) return true;
  if (!book || !whole(book.sequence,0,Number.MAX_SAFE_INTEGER) || !Array.isArray(book.campaigns)) return false;
  const ids = new Set();
  for (const plan of book.campaigns) {
    if (!validCampaign(plan,branches) || !whole(plan.id,1,book.sequence) || ids.has(plan.id)
      || !whole(plan.start,1,day+1) || !whole(plan.remaining,0,plan.days) || !statuses.includes(plan.status)
      || !Array.isArray(plan.daily) || plan.daily.length>plan.days
      || !plan.daily.every((row,index,all)=>Array.isArray(row) && row.length===4
        && whole(row[0],plan.start,day) && row[0]>(all[index-1]?.[0] ?? 0) && row[1]===plan.budget
        && whole(row[2],0,100000) && whole(row[3],0,8))) return false;
    ids.add(plan.id);
  }
  return true;
}

export function matchesCampaign(plan,bike) {
  return bike.name!==YUSUF_MODEL && (plan.category==='' || modelOf(bike)?.category===plan.category)
    && bike.ask>=plan.minPrice && bike.ask<=plan.maxPrice;
}

// Both company types use the same auction, inventory fit and capacity curves.
export function adEstimate(plan,{stock,province,reputation=50,staff=0,pressure=0,already=0}) {
  const channel = CHANNELS[plan.channel];
  if (!channel || plan.kind!=='ad') return {cost:0,reach:0,potential:0};
  const eligible = stock.filter(bike=>matchesCampaign(plan,bike));
  const local = provinceEconomy(plan.city);
  const market = clamp((local.people/1000)**.21,.42,1.8);
  const distance = shippingQuote(plan.city,province).days;
  const saturation = 1+pressure/(1800+2400*market);
  const reach = Math.round(channel.reach*Math.log1p(plan.budget/(300+already))*market/saturation);
  const variety = new Set(eligible.map(bike=>bike.name)).size;
  const relevance = eligible.reduce((sum,bike)=>{
    const value = Math.max(1,bike.marketValue ?? bike.ask);
    const category = modelOf(bike)?.category;
    const fit = channel.categories.length ? (channel.categories.includes(category)?1.2:.78) : 1;
    return sum+fit*clamp(value/Math.max(1,bike.ask),.28,1.18)*clamp(bike.marketTerms?.demand ?? 1,.45,1.45);
  },0)/Math.max(1,eligible.length);
  const capacity = Math.min(8,1+staff*2,eligible.length);
  const potential = Math.min(capacity,reach*channel.intent*relevance*(.55+reputation*.009)
    *(.52+.12*Math.min(variety,4))/(1+distance*.27));
  return {cost:plan.budget,reach,potential};
}

export function adCount(plan,day,estimate,owner) {
  const floor = Math.floor(estimate.potential);
  return floor+Number(chance(`${owner}:${plan.id}:${day}`,'marketing')<estimate.potential-floor);
}

export function chargeCampaign(plan,day,spend,context) {
  if (plan.status!=='active' || day<plan.start || plan.remaining<=0 || (plan.daily.at(-1)?.[0] ?? 0)>=day) return null;
  if (!spend(plan.budget)) {plan.status='funds';return null;}
  const estimate=adEstimate(plan,context);
  const row=[day,plan.budget,estimate.reach,0];
  plan.daily.push(row);
  if (!--plan.remaining) plan.status='completed';
  return {row,estimate};
}

export function promotionFor(plans,bike,day,meeting,city) {
  return plans.filter(plan=>plan.kind==='offer' && plan.status==='active' && day>=plan.start && plan.city===city
    && matchesCampaign(plan,bike)
    && (plan.channel!=='weekend' || [6,0].includes(day%7))
    && (plan.channel!=='season' || (day-1)%90>=83)
    && (plan.channel!=='clearance' || day-(bike.stockDay ?? bike.listedDay ?? day)>=14)
    && (plan.channel!=='model' || bike.id===plan.model)
    && (plan.channel!=='loyalty' || meeting.returning))
    .sort((a,b)=>b.discount-a.discount || a.id-b.id)[0];
}

export function applyPromotion(meeting,bike,offer) {
  if (!offer) return;
  const cap = Math.max(1,round(bike.ask*(1-offer.discount/100)));
  meeting.anchor = Math.min(meeting.anchor,cap);
  meeting.limit = Math.min(meeting.limit,cap);
  meeting.price = Math.min(meeting.price,cap,Math.max(1,round(meeting.price*(1-offer.discount/100))));
  meeting.promotion = {id:offer.id,name:offer.name,discount:offer.discount};
}

export function campaignStats(plan,sales,from=0) {
  const daily=plan.daily.filter(row=>row[0]>=from);
  const sum=index=>daily.reduce((value,row)=>value+row[index],0);
  const attributed=sales.filter(sale=>sale.campaignId===plan.id && sale.day>=from && sale.returnedDay===undefined);
  const spend=sum(1), reach=sum(2), customers=sum(3), sold=attributed.length;
  const revenue=round(attributed.reduce((total,sale)=>total+sale.price,0));
  const gross=round(attributed.reduce((total,sale)=>total+sale.price-sale.spent,0));
  return {spend,reach,customers,sold,revenue,gross,net:round(gross-spend),
    acquisition:customers ? spend/customers : null,conversion:customers ? sold/customers : null,
    roi:spend ? (gross-spend)/spend : null};
}

export function campaignStock(plan,stock,day,estimate,owner,used=new Set()) {
  const eligible=stock.filter(bike=>!used.has(bike.id) && matchesCampaign(plan,bike));
  if (!eligible.length) return [];
  const offset=(day+plan.id)%eligible.length;
  return eligible.slice(offset).concat(eligible.slice(0,offset)).slice(0,adCount(plan,day,estimate,owner));
}

export function marketingPressure(player,rivals,day) {
  const map=new Map();
  const enter=(city,amount)=>map.set(city,(map.get(city) ?? 0)+amount);
  for (const plan of player ?? []) {
    if ((plan.daily.at(-1)?.[0] ?? 0)>=day) enter(plan.city,plan.daily.at(-1)[1]);
  }
  for (const [city,amount] of Object.entries(rivals ?? {})) enter(Number(city),amount);
  return map;
}
