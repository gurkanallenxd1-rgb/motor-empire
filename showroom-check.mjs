import {newGame,perform} from './game.mjs?v=0.27-43';
import {testDealerCommand,getInvestmentQuote} from './dealer-core.mjs?v=0.27-43';
import {liveSnapshot} from './showroom-live.mjs';
import {createShowroomStage} from './showroom-stage.mjs?v=0.27-43';
export async function check(){
  const canvas=document.createElement('canvas');
  canvas.style.cssText='width:360px;height:205px;touch-action:none';
  document.body.append(canvas);
  const hits=[];
  const stage=createShowroomStage({canvas,onSelectZone:z=>hits.push(z.brandId||z.zoneId),onSelectSlot:s=>hits.push(s.vehicleId)});
  const context=canvas.getContext('2d');
  const draw=context.drawImage.bind(context);
  const seen=new Set();
  let bikes=0;
  context.drawImage=(image,...args)=>{
    if(image instanceof HTMLCanvasElement)bikes++;
    seen.add(image.src?.split('/').pop());draw(image,...args);};
  let s={...newGame(),cash:30000000};
  const branch=()=>s.branches[0];
  function act(action,fields){
    s=perform(s,'dealer',undefined,testDealerCommand(branch(),action,fields)).state;
  }
  const verify=(ok,msg)=>{if(!ok)throw Error(msg);};
  try{
    branch().tier=4;
        branch().workers=['manager','sales'].map((role,i)=>({role,id:'w'+i,name:role}));
    for(let i=0;i<5;i++)act('invest',getInvestmentQuote(branch(),'warehouse'));
    branch().garage=Array.from({length:120},(_,slot)=>({id:'owned-'+slot,name:'Yamaha MT-07',year:2022,
      km:100,price:100000,value:150000,spent:100000,condition:95,slot,stage:'ready',faults:[],damageHistory:[]}));
    async function count(expected){
      for(let i=0;i<100;i++){
        bikes=0;
        stage.renderFrame();
        verify(bikes<=18,'display limit');
        if(bikes===expected)return;
        await new Promise(done=>setTimeout(done,30));
      }
      throw Error('Expected '+expected+' bikes, drew '+bikes);
    }
    const tap=(x,y)=>{
      const r=canvas.getBoundingClientRect();
      const scale=Math.max(canvas.width/1920,canvas.height/1080);
      const clientX=r.left+r.width*(.5+(x-960)*scale/canvas.width);
      const clientY=r.top+r.height*(.5+(y-540)*scale/canvas.height);
      for(const type of ['pointerdown','pointerup'])canvas.dispatchEvent(new PointerEvent(type,{clientX,clientY,pointerId:12,pointerType:'touch'}));
    };
    for(let level=1;level<=5;level++){
      if(level>1)act('invest',getInvestmentQuote(branch(),'showroom'));
      const empty={...branch(),garage:[]};
      await stage.loadLevel(liveSnapshot(empty));
      await count(0);
      seen.clear();
      await stage.loadLevel(liveSnapshot(branch()));
      await count([0,2,4,6,10,16][level]);
      verify(seen.has('showroom_l'+level+'_clean_bg_1920x1080.webp'),'L'+level);
    }
    verify(seen.has('showroom-people.webp'),'isometric people');
    tap(1345,375);tap(1445,410);tap(889,810);tap(955,565);
    verify(hits.join()==='depot,service,staff,owned-0','targets '+hits);
    const full=liveSnapshot(branch());
    verify(full.occupiedStock===120,'stock');
    await stage.loadLevel({...full,deliverySlots:['owned-16','owned-17']});
    await count(18);
    for(const action of ['apply','approve','activate','suspend','expire']){
      act(action,{brandId:'Honda'});
      seen.clear();
      await stage.loadLevel(liveSnapshot(branch(),'Honda'));
      stage.renderFrame();
      verify(seen.has('brand_honda.webp')===['activate','suspend'].includes(action),action);
      hits.length=0;
      tap(464,479);
      verify(hits.includes('Honda')===['activate','suspend'].includes(action),'sign '+action);
      verify(seen.has('suspended_badge.webp')===(action==='suspend'),'badge');
    }
    function pointer(type,pointerId,clientX){
      canvas.dispatchEvent(new PointerEvent('pointer'+type,{pointerType:'touch',pointerId,clientX,clientY:80}));
    }
    hits.length=0;
    pointer('down',1,60);pointer('down',2,160);pointer('move',2,260);
    verify(stage.getCamera().targetZoom===2,'pinch');
    pointer('up',2,260);pointer('up',1,60);
    for(let i=0;i<24;i++)stage.renderFrame();
    pointer('down',1,150);pointer('move',1,90);pointer('up',1,90);
    verify(stage.getCamera().targetX>960,'drag');
    pointer('down',1,90);pointer('cancel',1,90);
    verify(!hits.length,'gesture leaked tap');
    stage.resetCamera();
    verify(stage.getCamera().targetZoom===1 && stage.getCamera().targetX===960,'reset');
    return true;
  }finally{stage.dispose();canvas.remove();}
}
