import { catalog, paintOptions } from './bikes.mjs?v=0.16.1';
import { PARTS } from './damage.mjs?v=0.16.1';
import { damageLayouts, damageYearAliases, groupOnePilotKeys, groupTwoPilotKeys, groupThreePilotKeys, groupFourPilotKeys, groupFivePilotKeys, groupSixPilotKeys, groupSevenPilotKeys } from './damage-layouts.mjs?v=0.22-stage3-g7';
import { damageLayout, visualDamageTypes } from './visual-damage.mjs?v=0.22-stage3-g7';
import { renderSprite } from './sprite-display.mjs?v=0.22-stage3-g7';

const byId = id => document.getElementById(id);
function element(tag,text='') {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}
const model = byId('model');
const paint = byId('paint');
const zoom = byId('zoom');
const part = byId('repair-part');
const grid = byId('views');
const types = Object.entries(visualDamageTypes);
const repairKey = type => visualDamageTypes[type].fault ?? type;
const views = ['Sağlam','Hafif','Orta','Ağır','Tamir sonrası'].map(label=>{
  const figure = element('figure');
  const caption = element('figcaption',label);
  const frame = element('div');
  frame.className = 'damage-lab-frame';
  frame.setAttribute('role','region');
  frame.setAttribute('aria-label',label+' görseli');
  const canvas = element('canvas');
  canvas.setAttribute('role','img');
  const missing = element('p','Görsel yüklenemedi');
  canvas.hidden = missing.hidden = true;
  frame.append(canvas,missing);
  figure.append(caption,frame);
  grid.append(figure);
  return {canvas,missing,frame,label};
});
const pilots = Object.keys(damageLayouts);
const sharedYears = Object.keys(damageYearAliases);
const grouped = new Set([...groupOnePilotKeys,...groupTwoPilotKeys,...groupThreePilotKeys,...groupFourPilotKeys,...groupFivePilotKeys,...groupSixPilotKeys,...groupSevenPilotKeys]);
const previousPilots = pilots.filter(key=>!grouped.has(key));
const modelOptions = new Map();
for (const [label,keys] of [
  ['Grup 7',groupSevenPilotKeys],
  ['Grup 6',groupSixPilotKeys],
  ['Grup 5',groupFivePilotKeys],
  ['Grup 4',groupFourPilotKeys],
  ['Grup 3',groupThreePilotKeys],
  ['Grup 2',groupTwoPilotKeys],
  ['Grup 1',groupOnePilotKeys],
  ['Aşama 2.1',previousPilots],
  ['Aynı kasadaki diğer yıllar',sharedYears],
]) {
  const group = element('optgroup');
  group.label = label;
  for (const key of keys) {
    const [id,year] = key.split(':');
    const motorcycle = catalog.find(entry=>entry.id===id);
    group.append(new Option(`${motorcycle.name} · ${year}`,key));
    modelOptions.set(key,{motorcycle,year:Number(year)});
  }
  model.append(group);
}
byId('coverage').textContent = `${modelOptions.size} desteklenen model yılı`;
const toggles = types.map(([type,{label}])=>{
  const input = element('input');
  input.type = 'checkbox';
  const wrapper = element('label');
  wrapper.append(input,label);
  byId('layers').append(wrapper);
  return {type,input,wrapper};
});

let repaired = new Set();

function currentBike() {
  const {motorcycle,year} = modelOptions.get(model.value);
  const color = paintOptions(motorcycle,year)[paint.selectedIndex];
  return {name:motorcycle.name,year,color:color.hex,colorName:color.name};
}

function render() {
  const bike = currentBike();
  const enabled = toggles.filter(({input})=>input.checked && !input.disabled).map(({type})=>type);
  const pending = enabled.filter(type=>!repaired.has(repairKey(type)));
  for (const [index,view] of views.entries()) {
    const {canvas,missing,label} = view;
    const visible = index===4 ? pending : index===0 ? [] : enabled;
    const layers = visible.map(type=>({type,severity:index===4 ? 3 : index}));
    const key = JSON.stringify([bike,layers]);
    if (view.key===key && !canvas.hidden) continue;
    view.key = key;
    canvas.setAttribute('aria-label',[bike.name,label,...visible.map(type=>visualDamageTypes[type].label)].join(' · '));
    renderSprite(canvas,missing,bike,undefined,{layers});
  }
  const selected = part.value;
  part.replaceChildren(new Option('Tüm görünür hasarlar','all'));
  for (const key of new Set(pending.map(repairKey))) {
    part.add(new Option(PARTS[key]?.name ?? visualDamageTypes[key].label,key));
  }
  if (Array.from(part.options).some(option=>option.value===selected)) part.value = selected;
  byId('repair').disabled = !pending.length;
  byId('reset').disabled = !repaired.size;
  byId('repair-status').textContent = pending.length
    ? `Tamir sonrası kalan hasarlar: ${pending.map(type=>visualDamageTypes[type].label).join(', ')}.`
    : 'Tamir sonrası görünümde aktif hasar yok.';
}

function selectModel() {
  const {motorcycle,year} = modelOptions.get(model.value);
  paint.replaceChildren(...paintOptions(motorcycle,year).map(({name,hex})=>new Option(name,hex)));
  const layout = damageLayout(currentBike());
  repaired = new Set();
  for (const {type,input,wrapper} of toggles) {
    input.disabled = !layout[type];
    wrapper.hidden = input.disabled;
    input.checked = Boolean(layout[type]);
    if (input.checked) repaired.add(repairKey(type));
  }
  const note = byId('model-note');
  note.hidden = Boolean(layout.tankDent);
  note.textContent = 'Depo gövdenin altında kaldığı için bu çizimde depo hasarı görünmez.';
  render();
}

function updateZoom() {
  const value = Number(zoom.value);
  grid.style.setProperty('--image-zoom',value+'%');
  byId('zoom-value').value = '%'+value;
  for (const {frame,canvas} of views) {
    frame.tabIndex = value>100 ? 0 : -1;
    const center = ()=>frame.scrollTo((frame.scrollWidth-frame.clientWidth)/2,(frame.scrollHeight-frame.clientHeight)/2);
    if (!canvas.hidden) center();
  }
}

model.addEventListener('change',selectModel);
paint.addEventListener('change',render);
zoom.addEventListener('input',updateZoom);
byId('layers').addEventListener('change',render);
byId('repair').addEventListener('click',()=>{
  if (part.value==='all') {
    for (const {type,input} of toggles) if (input.checked && !input.disabled) repaired.add(repairKey(type));
  } else repaired.add(part.value);
  render();
});
byId('reset').addEventListener('click',()=>{
  repaired.clear();
  render();
});
selectModel();
