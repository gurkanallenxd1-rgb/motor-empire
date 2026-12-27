import {newGame,perform} from './game.mjs?v=0.27-34';
import {dealerCommand,getInvestmentQuote} from './dealer-core.mjs?v=0.27-34';
import {liveSnapshot} from './showroom-live.mjs';
import {createShowroomStage} from './showroom-stage.mjs?v=0.27-41';
export async function check(){
  const canvas=document.createElement('canvas');
  canvas.style.cssText='width:360px;height:205px;touch-action:none';
  document.body.append(canvas);
  const stage=createShowroomStage({canvas});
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
    s=perform(s,'dealer',undefined,dealerCommand(branch(),action,fields)).state;
  }
  const verify=(ok,msg)=>{if(!ok)throw Error(msg);};
  try{
    branch().tier=4;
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
    for(let level=1;level<=5;level++){
      if(level>1)act('invest',getInvestmentQuote(branch(),'showroom'));
      seen.clear();
      await stage.loadLevel(liveSnapshot(branch()));
      await count([0,2,4,6,10,16][level]);
      verify(seen.has('showroom_l'+level+'_clean_bg_1920x1080.webp'),'L'+level);
    }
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
      verify(seen.has('suspended_badge.webp')===(action==='suspend'),'badge');
    }
    function pointer(type,pointerId,clientX){
      canvas.dispatchEvent(new PointerEvent('pointer'+type,{pointerType:'touch',pointerId,clientX,clientY:80}));
    }
    pointer('down',1,60);pointer('down',2,160);pointer('move',2,260);
    verify(stage.getCamera().targetZoom===2,'pinch');
    pointer('up',2,260);pointer('up',1,60);
    for(let i=0;i<24;i++)stage.renderFrame();
    pointer('down',1,150);pointer('move',1,90);pointer('up',1,90);
    verify(stage.getCamera().targetX>960,'drag');
    stage.resetCamera();
    verify(stage.getCamera().targetZoom===1 && stage.getCamera().targetX===960,'reset');
    return true;
  }finally{stage.dispose();canvas.remove();}
}
