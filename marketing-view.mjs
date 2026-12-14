import {visibleListing} from './risk.mjs?v=0.26-560';
import { categoryLabel } from './bikes.mjs?v=0.26-560';
import { availableStaff, branchProvince } from './business.mjs?v=0.26-560';
import { roadValue } from './damage.mjs?v=0.26-560';
import { CHANNELS, MAX_BUDGET, PROMOTIONS, adEstimate, campaignStats, marketingPressure, validCampaign } from './marketing.mjs?v=0.26-560';
import { PROVINCES, provinceName } from './provinces.mjs?v=0.26-560';

const format = new Intl.NumberFormat('tr-TR');
const percent = new Intl.NumberFormat('tr-TR',{style:'percent',maximumFractionDigits:1});
const statusLabels = {active:'Aktif',paused:'Duraklatıldı',funds:'Nakit yetersiz',ended:'Sonlandırıldı',completed:'Tamamlandı'};

export function createMarketingView({byId,element,getState,money,dispatch}) {
  const form=byId('marketing-form');
  const fields=form.elements;
  const preview=byId('marketing-estimate');
  const period=byId('marketing-period');
  const list=byId('marketing-campaigns');
  let show=12;
  let pending=false;
  const option=(value,label)=>new Option(label,value);
  fields.city.replaceChildren(...PROVINCES.map(city=>option(city.id,city.name)));
  fields.category.append(...Object.entries(categoryLabel).map(([key,label])=>option(key,label)));
  function productChoices() {
    const state=getState();
    const branch=state?.branches.find(item=>item.id===Number(fields.branch.value));
    const previous=fields.model.value;
    const inventory=branch?.garage ?? [];
    if (inventory.map(bike=>bike.id).join('|')===Array.from(fields.model.options,row=>row.value).join('|')) return;
    fields.model.replaceChildren(...inventory.map(bike=>option(bike.id,`${bike.name} · Bölme ${bike.slot+1}`)));
    if (inventory.some(bike=>bike.id===previous)) fields.model.value=previous;
  }
  function changeKind() {
    const isAd=fields.kind.value==='ad';
    const choices=isAd ? CHANNELS : PROMOTIONS;
    fields.channel.replaceChildren(...Object.entries(choices).map(([key,value])=>option(key,value.label ?? value)));
    updateEstimate();
  }
  function planFromForm() {
    const value=name=>fields[name].value;
    const number=name=>fields[name].valueAsNumber;
    return {name:value('campaignName'),kind:value('kind'),channel:value('channel'),branchId:Number(value('branch')),
      city:Number(value('city')),category:value('category'),days:number('days'),budget:number('budget'),
      minPrice:number('minPrice'),maxPrice:number('maxPrice'),discount:number('discount'),model:value('model')};
  }
  function updateEstimate() {
    const plan=planFromForm(), state=getState();
    byId('marketing-budget-field').hidden=plan.kind!=='ad';
    byId('marketing-discount-field').hidden=plan.kind!=='offer';
    byId('marketing-model-field').hidden=plan.kind!=='offer' || plan.channel!=='model';
    fields.budget.disabled=plan.kind!=='ad';
    fields.discount.disabled=plan.kind!=='offer';
    fields.model.disabled=byId('marketing-model-field').hidden;
    if (!state) return;
    const branch=state.branches.find(item=>item.id===plan.branchId);
    if (plan.kind==='offer') {
      preview.textContent='İndirim yalnızca kampanya koşulunu karşılayan yeni görüşmelerde uygulanır. Açık teklifler korunur.';
      return;
    }
    const channel=CHANNELS[plan.channel];
    fields.budget.min=channel.minimum;
    fields.budget.max=MAX_BUDGET;
    const valid=validCampaign({...plan,name:plan.name || 'Önizleme'},state.branches);
    if (!valid || !branch) {
      preview.textContent=`${channel.audience} · Asgari günlük bütçe ${money(channel.minimum)}${channel.local?' · Billboard için hedef il şubeyle aynı olmalı':''}.`;
      return;
    }
    const stock=branch.garage.filter(bike=>bike.stage==='listed').map(bike=>({...bike,marketValue:roadValue(visibleListing(bike))}));
    const pressure=marketingPressure(state.marketing?.campaigns,state.competition?.adPressure,state.day);
    const result=adEstimate(plan,{stock,province:branchProvince(branch),reputation:state.trade.reputation,
      staff:availableStaff(branch).filter(worker=>worker.role==='sales').length,pressure:pressure.get(plan.city)});
    preview.textContent=`${channel.audience} · Toplam bütçe ${money(plan.budget*plan.days)} · Tahmini erişim ${format.format(result.reach)}/gün · Müşteri potansiyeli ${new Intl.NumberFormat('tr-TR',{maximumFractionDigits:1}).format(result.potential)}/gün. Satış garantisi yok.`;
  }
  function values(rows) {
    const output=element('dl','','analysis-measures marketing-values');
    for (const [label,value] of rows) output.append(element('dt',label),element('dd',value));
    return output;
  }
  function campaignCard(plan,state) {
    const isAd=plan.kind==='ad';
    const type=isAd ? CHANNELS[plan.channel] : {icon:'%',label:PROMOTIONS[plan.channel]};
    const stats=campaignStats(plan,state.sales);
    const box=element('article','','card marketing-card');
    const header=element('header','','marketing-card-head');
    const heading=element('div');
    heading.append(element('h3',plan.name),element('p',type.label,'spec'));
    header.append(element('span',type.icon,'marketing-channel'),heading,element('span',statusLabels[plan.status],'marketing-status'));
    box.append(header,element('p',`${state.branches.find(branch=>branch.id===plan.branchId)?.name} · ${provinceName(plan.city)} · ${categoryLabel[plan.category] ?? 'Tüm kategoriler'}`,'spec'),
      element('p',isAd ? `${money(plan.budget)}/gün · ${money(plan.days*plan.budget)} toplam bütçe` : `% ${plan.discount} indirim`,'spec'));
    const progress=element('progress');
    progress.max=plan.days;
    progress.value=plan.days-plan.remaining;
    progress.setAttribute('aria-label',`${progress.value} / ${plan.days} oyun günü`);
    box.append(progress);
    if (isAd) box.append(values([
      ['Harcama',money(stats.spend)],['Erişim',format.format(stats.reach)],['Kazanılan müşteri',format.format(stats.customers)],
      ['Satış',format.format(stats.sold)],['Satış geliri',money(stats.revenue)],['Brüt kâr',money(stats.gross)],
      ['Net katkı',money(stats.net)],['Müşteri edinme maliyeti',stats.acquisition===null?'—':money(stats.acquisition)],
      ['Dönüşüm',stats.conversion===null?'—':percent.format(stats.conversion)],['Yatırım getirisi',stats.roi===null?'—':percent.format(stats.roi)],
    ]));
    else box.append(element('p',`${state.sales.filter(sale=>sale.promotion?.id===plan.id && sale.returnedDay===undefined).length} indirimli satış`,'spec'));
    if (['active','paused','funds'].includes(plan.status)) {
      const actions=element('div','','quick-actions');
      for (const [target,label] of [[plan.status==='active'?'paused':'active',plan.status==='active'?'Duraklat':'Sürdür'],['ended','Sonlandır']]) {
        const button=element('button',label);
        button.type='button';
        button.dataset.marketingPlan=plan.id;
        button.dataset.marketingStatus=target;
        actions.append(button);
      }
      box.append(actions);
    }
    return box;
  }

  function graph(state,plans) {
    const span=Number(period.value);
    const start=Math.max(1,state.day-span+1);
    const points=Array.from({length:state.day-start+1},(_,i)=>({day:start+i,spend:0,gross:0}));
    const ids=new Set(plans.map(plan=>plan.id));
    for (const plan of plans) for (const [day,spend] of plan.daily) if (day>=start && day<=state.day) points[day-start].spend+=spend;
    for (const sale of state.sales) if (ids.has(sale.campaignId) && sale.returnedDay===undefined && sale.day>=start) {
      points[sale.day-start].gross+=sale.price-sale.spent;
    }
    const root=byId('marketing-chart');
    const totals=points.reduce((sum,p)=>[sum[0]+p.spend,sum[1]+p.gross],[0,0]);
    const summary=values([['Reklam gideri',money(totals[0])],['Net katkı',money(totals[1]-totals[0])]]);
    const legend=element('p','Turuncu · Reklam gideri   /   Yeşil · Net katkı','spec');
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 360 120');
    svg.setAttribute('role','img');
    svg.setAttribute('aria-label',`Son ${span} gün reklam gideri ve net katkı grafiği`);
    const max=Math.max(1,...points.map(row=>Math.max(row.spend,row.gross-row.spend)));
    const min=Math.min(0,...points.map(row=>row.gross-row.spend));
    const y=value=>108-(value-min)/(max-min)*96;
    for (const [color,getValue] of [['#fdab73',row=>row.spend],['#a0d4a1',row=>row.gross-row.spend]]) {
      const line=document.createElementNS(ns,'polyline');
      line.setAttribute('points',points.map((p,i)=>`${12+(points.length===1?0:i*336/(points.length-1))},${y(getValue(p))}`).join(' '));
      line.setAttribute('fill','none');
      line.setAttribute('stroke',color);
      line.setAttribute('stroke-width','3');
      svg.append(line);
    }
    root.replaceChildren(summary,legend,svg,element('p',`Gün ${start}–${state.day} · ${money(min)} ile ${money(max)}`,'spec'));
  }

  function render() {
    const state=getState();
    const selected=fields.branch.value;
    if (fields.branch.options.length!==state.branches.length) {
      fields.branch.replaceChildren(...state.branches.map(branch=>option(branch.id,branch.name)));
      if (selected) fields.branch.value=selected;
      else fields.city.value=branchProvince(state.branches[0]);
    }
    productChoices();
    const plans=state.marketing?.campaigns ?? [];
    const ads=plans.filter(plan=>plan.kind==='ad');
    const stats=campaignStats({id:null,daily:ads.flatMap(plan=>plan.daily)},[]);
    const active=plans.filter(plan=>plan.status==='active');
    const attributed=state.sales.filter(sale=>sale.campaignId && sale.returnedDay===undefined);
    const gross=attributed.reduce((sum,sale)=>sum+sale.price-sale.spent,0);
    byId('marketing-summary').replaceChildren(values([
      ['Aktif kampanya',format.format(active.length)],['Kalan reklam bütçesi',money(active.reduce((sum,p)=>sum+(p.budget ?? 0)*p.remaining,0))],
      ['Reklam gideri',money(stats.spend)],['Kazanılan müşteri',format.format(stats.customers)],
      ['Gerçekleşen satış',format.format(attributed.length)],['Net reklam katkısı',money(gross-stats.spend)],
    ]));
    graph(state,ads);
    const cards=plans.slice().reverse().slice(0,show).map(plan=>campaignCard(plan,state));
    list.replaceChildren(...(cards.length ? cards : [element('p','Henüz kampanya yok.','spec')]));
    byId('marketing-more').hidden=plans.length<=show;
    updateEstimate();
  }
  fields.kind.addEventListener('change',changeKind);
  fields.branch.addEventListener('change',()=>{
    const branch=getState()?.branches.find(item=>item.id===Number(fields.branch.value));
    if (branch) fields.city.value=branchProvince(branch);
    productChoices();
  });
  form.addEventListener('input',updateEstimate);
  form.addEventListener('change',updateEstimate);
  period.addEventListener('change',render);
  byId('marketing-more').addEventListener('click',()=>{show+=12;render();});
  list.addEventListener('click',event=>{
    const button=event.target.closest('[data-marketing-plan]');
    if (button) dispatch('marketing-status',Number(button.dataset.marketingPlan),button.dataset.marketingStatus);
  });
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if (pending) return;
    pending=true;
    try {
      if (await dispatch('marketing-create',undefined,planFromForm())) fields.campaignName.value='';
    } finally {pending=false;}
  });
  changeKind();
  return {render};
}
