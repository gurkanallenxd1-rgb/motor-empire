import {certificates,authorized,incident,verdict} from './manufacturer.mjs?v=0.27-444';
import {watchSprite} from './sprite-display.mjs?v=0.27-34';
import {PARTS} from './damage.mjs?v=0.27-34';

const tl=c=>(c/100).toLocaleString('tr-TR')+' TL';
const labels={pendingReview:'Üretici yanıtı bekleniyor',rejected:'Reddedildi',quoted:'Ücretli teklif',
  declined:'Müşteri reddetti',queued:'Usta veya lift bekliyor',working:'Onarım sürüyor',
  ready:'Teslime hazır',receivable:'Üreticiden alacak',paid:'Ödendi'};
function add(parent,tag,text,cls=''){
  const el=document.createElement(tag);
  el.textContent=text;el.className=cls;parent.append(el);
  return el;
}
export function renderManufacturer(root,b,day,run,expanded){
  const cards=certificates(b),jobs=b.oemJobs??[];
  const section=document.createElement('section');
  root.prepend(section);
  section.id='oem-service';
  add(section,'h3','Üretici garantisi');
  const incoming=cards.map(c=>({c,next:incident(b,c,day),past:jobs.filter(j=>j.vin===c.vin)}));
  const due=jobs.filter(j=>j.status==='receivable').reduce((a,j)=>a+j.quote.amount,0);
  const count=status=>jobs.filter(j=>j.status===status).length;
  add(section,'p',incoming.filter(x=>x.next).length+' başvuru · '+count('pendingReview')+' yanıt bekliyor · '+jobs.filter(j=>j.covered&&j.status==='queued').length+' onaylı sırada · '+count('working')+' onarım','spec');
  add(section,'strong','Üreticiden alacak · '+tl(due));
  add(section,'p','Geçici oyun koşullarıdır. Gerçek marka garantilerini temsil etmez. Servis işçiliği ve ikinci el satış garantileri ayrıdır.','spec');
  if(!cards.length)add(section,'p','Sıfır araç teslim edildiğinde garanti burada başlar.');
  for(const {c,next,past} of incoming.sort((a,b)=>Number(!!b.next)-Number(!!a.next))){
    const current=past.at(-1);
    const row=add(section,'details','');
    row.dataset.key='oem-'+c.vin;
    add(row,'summary',c.bike.name+' · '+(next?'Servis başvurusu':current?labels[current.status]:'Garanti kaydı'));
    const fill=()=>{
      if(!row.open||row.childElementCount>1)return;
      const canvas=add(row,'canvas','');
      canvas.style.cssText='display:block;width:100%;max-width:220px;margin:auto';
      canvas.setAttribute('aria-label',c.bike.name);
      watchSprite(c.bike,sprite=>{
        if(!sprite||!canvas.isConnected)return;
        const img=sprite.image;
        canvas.width=img.naturalWidth||img.width;canvas.height=img.naturalHeight||img.height;
        canvas.getContext('2d').drawImage(img,0,0);
      },()=>canvas.isConnected);
      add(row,'strong',c.customer+' · '+c.bike.year+' · '+c.brand);
      add(row,'p','Şasi '+c.vin+' · Teslimat ve başlangıç günü '+c.start+' · Son gün '+c.end+' · '+c.limit.toLocaleString('tr-TR')+' km');
      const action=(text,key,id)=>{
        const btn=add(row,'button',text);
        btn.type='button';btn.onclick=()=>run('oem-'+key,id,null,b.id);
      };
      if(next){
        add(row,'strong',PARTS[next.codes[0]].name+' · '+next.reason+' · '+next.km+' km');
        add(row,'p','Ön inceleme · '+(verdict(c,day,next.km,next.cause)==='Onaylandı'?'Kapsama uygun':verdict(c,day,next.km,next.cause)));
        if(authorized(b,c.brand))action('Üreticiye talep gönder','submit',next.id);
        else add(row,'p','Yeni garanti talebi için aktif bayilik gerekir. Mevcut haklar korunuyor.');
      }
      if(current){
        if(current.status==='rejected')action('Ücretli teklif hazırla','offer',current.id);
        if(current.status==='quoted')action('Müşteriye sun · '+tl(current.quote.amount),'send',current.id);
        if(current.status==='ready')action('Tahsil et ve teslim et · '+tl(current.quote.amount),'deliver',current.id);
        if(current.blocked)add(row,'p','Parça ve işçilik için yeterli nakit bekleniyor.');
      }
      add(row,'h4','Müşteri ve araç geçmişi');
      add(row,'p','Gün '+c.start+' · PDI tamamlandı ve sıfır teslim edildi.');
      for(const j of [...past].reverse()){
        add(row,'strong','Gün '+j.requestedDay+' · '+j.km+' km · '+j.reason+' · '+PARTS[j.codes[0]].name);
        add(row,'p',[j.decision,labels[j.status],j.assignment?.liftNo?'Lift '+j.assignment.liftNo:''].filter(Boolean).join(' · '));
        if(j.quote)add(row,'p','Parça '+tl(j.quote.cost)+' · İşçilik '+tl(j.labor)+' · '+j.quote.hours+' saat');
        if(j.covered)add(row,'p','Müşteri 0 TL · Üretici '+tl(j.quote.amount)+(j.dueDay?' · Ödeme günü '+j.dueDay:''));
        else if(j.status==='paid')add(row,'p','Müşteri tahsilatı '+tl(j.quote.amount));
      }
    };
    row.ontoggle=fill;
    row.open=expanded.has(row.dataset.key);
    fill();
  }
}
