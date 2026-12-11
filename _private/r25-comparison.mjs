import { drawBikeSprite, loadSprite } from '../sprite-display.mjs?v=0.24-stage4.4.4';
import { drawStockRemoval, exhaustFitments } from '../exhaust-fitments.mjs?v=0.24-stage4.4.4';

const fit = exhaustFitments['yamaha-r25:2024'];
const removal = {...fit,stock:'M106 291Q113 278 132 281Q158 288 178 303L203 324Q216 338 215 349L239 355 255 361 247 365Q223 365 204 354Q174 343 148 336L118 323Q106 314 104 304Z'};
const keepRearset = new Path2D('M184 259Q195 252 210 261Q218 270 220 283L215 289L218 294L230 285L234 287L233 292L212 302L211 308L227 315L235 316L235 322L228 324L209 315L204 310L194 308L191 315L185 314L188 307L189 300L202 296L206 291Q194 288 189 279Z');
const keepFairing = new Path2D('M235 324Q260 335 284 326L330 302L330 365Q286 365 262 362L248 359Q239 348 235 324Z');
const frontOpening = new Path2D(fit.pipeMask);
function composite(ctx,image,alphaLayer) {
  ctx.drawImage(image,0,0);
  ctx.save();
  const visible = new Path2D();
  visible.rect(0,0,640,480);
  visible.addPath(keepRearset);
  visible.addPath(keepFairing);
  ctx.clip(visible,'evenodd');
  drawStockRemoval(ctx,image,removal);

  // Contact shadow affects the motorcycle only, retaining the scene silhouette.
  ctx.save();
  ctx.globalCompositeOperation='source-atop';
  ctx.filter='brightness(0) blur(2px)';
  ctx.globalAlpha=.28;
  ctx.drawImage(alphaLayer,0,2,640,480);
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.rect(0,0,329,480);
  ctx.clip();
  ctx.drawImage(alphaLayer,0,0,640,480);
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.rect(349,0,91,480);
  ctx.clip();
  ctx.clip(frontOpening);
  ctx.fillStyle='#26211f';
  ctx.fillRect(349,270,90,80);
  ctx.drawImage(alphaLayer,0,0,640,480);
  ctx.restore();
  ctx.restore();
}

const bike = {
  name:'Yamaha R25', modelId:'yamaha-r25', year:2024,
  mods:{exhaust:{partId:'akrapovic-s-y3r3-apc',systemType:'full_system',material:'carbon'}},
};
const views = {
  whole:[0,0,640,480],
  exhaust:[83,250,335,139],
  outlet:[86,266,160,102],
  header:[235,259,181,126],
};
export async function showR25Comparison(layerUrls) {
  const layers = Object.fromEntries(Object.entries(layerUrls).map(([key,url])=>{
    const image = new Image();
    image.src = url;
    return [key,image];
  }));
  const cards = [...document.querySelectorAll('[data-study]')];
  const view = document.getElementById('study-view');
  const status = document.getElementById('study-loading');
  const grid = document.getElementById('study-grid');
  const [sprite, rendered] = await Promise.all([loadSprite(bike),Promise.all(Object.values(layers).map(image=>image.decode())).then(()=>true,()=>false)]);
  if (!rendered || !sprite || sprite.source.base!=='2d-pilot/yamaha-r25-2019.webp') {
    status.textContent = 'Karşılaştırma için R25 kaynak çizimi yüklenemedi.';
  } else {
    const full = cards.map(card=>{
      const canvas = document.createElement('canvas');
      canvas.width=640;
      canvas.height=480;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      const method=card.dataset.study;
      if(method==='current') drawBikeSprite(ctx,sprite,bike);
      else composite(ctx,sprite.image,layers[method]);
      return ctx;
    });
    function update() {
      const [x,y,width,height]=views[view.value];
      cards.forEach((canvas,i)=>{
        canvas.width=width;
        canvas.height=height;
        canvas.getContext('2d').putImageData(full[i].getImageData(x,y,width,height),0,0);
      });
    }
    update();
    view.addEventListener('change',update);
    view.disabled=false;
    grid.hidden=false;
    status.hidden=true;
  }
}
