import { activeIssues } from '../damage.mjs?v=0.16.1';

// Current saved faults drive graphics. Historical repair records do not restore a visual fault.
export function visualDamage(bike) {
  const faults=new Set(activeIssues(bike));
  return {
    scratch:faults.has('grenaj') || faults.has('depo'),
    mirror:faults.has('ayna'),
    signal:faults.has('sinyal'),
    lever:faults.has('manet'),
    headlight:faults.has('far'),
  };
}

export function applyVisualDamage(model,bike) {
  const damage=visualDamage(bike);
  for (const mesh of model.children) {
    if (mesh.name==='scratch-1') mesh.visible=damage.scratch;
    else if (mesh.name==='scratch--1') mesh.visible=false;
    else if (mesh.name==='mirror-1') mesh.visible=!damage.mirror;
    else if (mesh.name==='signal-1') mesh.visible=!damage.signal;
    else if (mesh.name==='lever-1') mesh.visible=!damage.lever;
    else if (mesh.name==='headlight') mesh.visible=!damage.headlight;
  }
  return Object.entries(damage).filter(([,visible])=>visible).map(([key])=>key).join(',');
}
