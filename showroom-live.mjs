import {getShowroomSnapshot,statusNames} from './dealer-core.mjs?v=0.27-34';
import {createShowroomStage} from './showroom-stage.mjs?v=0.27-41';

// A3.4 reserves anonymous wall spaces. Prioritize the selected dealer without
// persisting visual assignments or moving vehicles between business slots.
export function liveSnapshot(branch, preferred){
  const snapshot=getShowroomSnapshot(branch);
  const brands=snapshot.contracts.filter(c=>['active','suspended'].includes(c.status))
    .sort((a,b)=>Number(b.brandId===preferred)-Number(a.brandId===preferred));
  return {...snapshot,brandZones:snapshot.brandZones.map((z,i)=>({...z,brandId:brands[i]?.brandId??null}))};
}

export function openShowroom(readBranch,preferred){
  if(document.getElementById('live-showroom') || !readBranch())return;
  const dialog=document.createElement('dialog');
  dialog.id='live-showroom';
  dialog.setAttribute('aria-label','Showroom');
  dialog.style.cssText='width:min(94vw,1050px);max-width:96vw;padding:12px;max-height:94dvh;overflow:auto';
  const add=(tag,text='')=>{
    const node=document.createElement(tag);
    node.textContent=text;
    dialog.append(node);
    return node;
  };
  const title=add('strong');
  const canvas=add('canvas');
  canvas.style.cssText='display:block;width:100%;height:min(56dvh,54vw);touch-action:none;margin:10px 0;border-radius:12px';
  canvas.setAttribute('aria-label','Showroom görünümü');
  const detail=add('p','Sürükle veya iki parmakla yakınlaştır. Motosiklete dokunarak ayrıntıları gör.');
  const stage=createShowroomStage({canvas,onSelectSlot:({bike,slotId})=>{
    detail.textContent=slotId+' · '+(bike?bike.name+' · '+bike.year:'Boş alan');
  }});
  for(const [label,action] of [['−',()=>stage.zoomBy(-.25)],['+',()=>stage.zoomBy(.25)],
    ['Ortala',()=>stage.resetCamera()],['Kapat',()=>dialog.close()]]){
    const button=add('button',label);
    button.type='button';
    button.style.cssText='min-width:44px;min-height:44px;margin:2px;padding:6px';
    button.onclick=action;
  }
  const dealers=add('p');
  let frame,last,loading=false,nextCheck=0;
  async function update(){
    const branch=readBranch();
    if(!branch){dialog.close();return;}
    const data=liveSnapshot(branch,preferred);
    const key=JSON.stringify(data);
    if(key===last)return;
    loading=true;
    title.textContent=branch.name+' · L'+data.showroomLevel+' · Stok '+data.occupiedStock+'/'+data.totalStockCapacity;
    dealers.textContent=data.contracts.filter(c=>c.contractId).map(c=>c.brandId+' · '+statusNames[c.status]).join(' • ');
    try{
      await stage.loadLevel(data);
      last=key;
    }catch{
      detail.textContent='Showroom yüklenemedi. Bağlantını kontrol et.';
    }finally{loading=false;}
  }
  function draw(time){
    if(!dialog.open)return;
    if(!loading && time>=nextCheck){nextCheck=time+1000;void update();}
    stage.renderFrame(time);
    frame=requestAnimationFrame(draw);
  }
  dialog.onclose=()=>{cancelAnimationFrame(frame);stage.dispose();dialog.remove();};
  document.body.append(dialog);
  dialog.showModal();
  frame=requestAnimationFrame(draw);
}
