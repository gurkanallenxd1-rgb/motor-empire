import { completeRepair } from './damage.mjs?v=0.16.1';
import { ktmDamageDescription } from './ktm-damage.mjs?v=0.22-prototype';
import { renderSprite } from './sprite-display.mjs?v=0.22-prototype';

const byId = id => document.getElementById(id);
const original = {name:'KTM 1390 Super Duke R',year:2024,condition:85,value:1_000_000,
  faults:['grenaj','depo','ayna']};
let bike = structuredClone(original);

function render() {
  const damage = ktmDamageDescription(bike);
  byId('status').textContent = damage ? 'Hasarlı' : 'Tamir sonrası';
  byId('damage-summary').textContent = damage || 'Aktif görsel hasar giderildi.';
  byId('repair').disabled = !damage;
  byId('reset').disabled = Boolean(damage);
  const sample = byId('sample');
  sample.setAttribute('aria-label',damage || 'Tamir edilmiş KTM 1390');
  renderSprite(sample,byId('sample-missing'),bike,undefined,{damage:true});
}

byId('repair').addEventListener('click',()=>{
  completeRepair(bike,1);
  render();
});
byId('reset').addEventListener('click',()=>{
  bike = structuredClone(original);
  render();
});
renderSprite(byId('clean'),byId('clean-missing'),{...original,faults:[]});
render();
