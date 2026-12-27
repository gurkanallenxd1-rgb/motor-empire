import {mkdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
function rss(){
  const values=execFileSync('ps',['-e','-o','rss='],{encoding:'utf8'});
  return Math.round(values.trim().split(/\s+/).reduce((n,x)=>n+Number(x),0)/1024);
}
export async function compare(engine,url){
  await mkdir('comparison',{recursive:true});
  for(const version of ['before','after']){
    const browser=await engine.launch();
    try{
      const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
      await page.goto(url);
      const base=rss();
      const metrics=await page.evaluate(async version=>{
        if(version==='before'){
          const css=document.querySelector('link[href*="showroom.css"]');
          await new Promise(done=>{css.onload=done;css.href='./before.css';});
        }
        const {openShowroom}=await import(version==='before'?'./before-live.mjs':'./showroom-live.mjs');
        const {newGame,perform}=await import('./game.mjs?v=0.27-34');
        const {dealerCommand,getInvestmentQuote}=await import('./dealer-core.mjs?v=0.27-34');
        let state={...newGame(),cash:30000000};
        const branch=()=>state.branches[0];
        branch().tier=4;
        branch().workers=['manager','sales'].map((role,i)=>({role,id:'w'+i,name:role}));
        function act(action,fields){
          state=perform(state,'dealer',undefined,dealerCommand(branch(),action,fields)).state;
        }
        for(const key of ['showroom','warehouse'])for(let i=0;i<(key==='warehouse'?5:4);i++)act('invest',getInvestmentQuote(branch(),key));
        for(const brandId of ['KTM','Honda','Yamaha','Suzuki'])for(const action of ['apply','approve','activate'])act(action,{brandId});
        act('suspend',{brandId:'Honda'});
        branch().garage=Array.from({length:120},(_,slot)=>({id:'owned-'+slot,name:slot%2?'Yamaha MT-07':'Yamaha MT-25',year:slot%2?2022:2024,
          km:100,price:100000,value:150000,spent:100000,condition:95,slot,stage:'ready',faults:[],damageHistory:[]}));
        const frame=()=>new Promise(done=>requestAnimationFrame(done));
        const original=CanvasRenderingContext2D.prototype.drawImage;
        let count=0,frames=0;
        CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
          if(this.canvas.closest('#live-showroom')||this.canvas.width===1920){
            if(image.src?.includes('clean_bg_')){count=0;if(version==='before')frames++;}
            if(image instanceof HTMLCanvasElement){
              if(image.width===1920)frames++;
              else count++;
            }
          }
          return original.call(this,image,...args);
        };
        const start=performance.now();
        openShowroom(branch,'KTM',{state:()=>state,bike:id=>document.body.dataset.bike=id,navigate:page=>document.body.dataset.page=page});
        while(count<16 && performance.now()-start<8000)await frame();
        if(count!==16)throw Error('L5 bikes '+count);
        const ready=performance.now();
        frames=0;
        const screen=document.querySelector('#live-showroom canvas');
        let i=0;
        while(performance.now()-ready<1800){
          if(i++%8===0)screen.dispatchEvent(new WheelEvent('wheel',{deltaY:i%16===1?-100:100}));
          await frame();
        }
        const fps=frames*1000/(performance.now()-ready);
        screen.dispatchEvent(new WheelEvent('wheel',{deltaY:100}));
        CanvasRenderingContext2D.prototype.drawImage=original;
        return {fps:+fps.toFixed(1),openMs:Math.round(ready-start)};
      },version);
      console.log('MEASURE',engine.name(),version,JSON.stringify({...metrics,rssDeltaMiB:rss()-base}));
      await page.waitForTimeout(450);
      const shot=label=>page.screenshot({path:'comparison/'+engine.name()+'-'+version+'-'+label+'.png'});
      await shot('portrait');
      if(version==='after'){
        const full=page.locator('#live-showroom header button').last();
        await full.tap();
        await page.locator('#live-showroom.immersive').waitFor({timeout:4000});
        await page.waitForTimeout(350);
        await full.tap();
        await page.locator('#live-showroom:not(.immersive)').waitFor({timeout:4000});
      }
      await page.setViewportSize({width:844,height:390});
      await page.waitForTimeout(300);
      await shot('landscape');
      if(version==='after'){
        const box=await page.locator('#live-showroom canvas').boundingBox();
        const scale=Math.min(box.width/1840,box.height/1020);
        const tap=(x,y)=>page.touchscreen.tap(box.x+box.width/2+(x-960)*scale,box.y+box.height/2+(y-540)*scale);
        await tap(464,479);
        await page.getByText('KTM · Aktif',{exact:true}).filter({visible:true}).first().waitFor({timeout:4000});
        assert.equal(await page.locator('#live-showroom aside section').count(),3);
        await shot('dealer');
        await page.getByRole('button',{name:'Kapat',exact:true}).last().tap();
        await tap(713,390);
        await page.locator('#live-showroom aside').getByText(/Bayilik askıda./).waitFor({timeout:4000});
        await shot('suspended');
        await page.locator('#live-showroom aside button').first().tap();
        await tap(1345,375);
        await page.locator('#live-showroom aside').getByText('Depo yönetimi').waitFor({timeout:4000});
        await page.getByRole('button',{name:'Kapat',exact:true}).last().tap();
        await tap(955,565);
        assert.equal(await page.locator('body').getAttribute('data-bike'),'owned-0');
      }
    }finally{await browser.close();}
  }
}
