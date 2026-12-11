import { drawBikeSprite, loadSprite } from '../sprite-display.mjs?v=0.24-stage4.4.4';
import { drawStudyVariant } from './r25-study-render.mjs?v=0.24-stage4.4.5';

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
const cards = [...document.querySelectorAll('[data-study]')];
const view = document.getElementById('study-view');
const status = document.getElementById('study-loading');
const grid = document.getElementById('study-grid');
const sprite = await loadSprite(bike);
if (!sprite || sprite.source.base!=='2d-pilot/yamaha-r25-2019.webp') {
  status.textContent = 'Karşılaştırma için R25 kaynak çizimi yüklenemedi.';
} else {
  const full = cards.map(card=>{
    const canvas = document.createElement('canvas');
    canvas.width=640;
    canvas.height=480;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const method=card.dataset.study;
    if(method==='current') drawBikeSprite(ctx,sprite,bike);
    else drawStudyVariant(ctx,sprite.image,method);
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
