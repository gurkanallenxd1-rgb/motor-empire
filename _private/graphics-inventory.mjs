import {catalog} from './bikes.mjs?v=0.16.1';
import {generationFor} from './generations.mjs?v=0.16.1';
import {ktmEvidenceFor} from './ktm-group18.mjs?v=0.21.1-tr-25';
import {isRepresentativePilotYear} from './sprite-pilot.mjs?v=0.21.1-tr-25';
import {displaySpriteSources} from './sprite-display.mjs?v=0.21.1-tr-25';

export const sourceLabels = {
  pilot:'Yeni pilot', original:'Özgün KTM', verified:'Onaylı çizim',
  generation:'Eski kasa atlası', atlas:'Eski atlas', legacy:'Eski bağımsız çizim',
};

export function inventory(csv) {
  const evidence = new Map(csv.trim().split(/\r?\n/).slice(1).map(line=>{
    const fields = [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)]
      .map(([,quoted,plain])=>quoted?.replaceAll('""','"') ?? plain);
    return [`${fields[0]}:${fields[2]}`,fields];
  }));
  return catalog.flatMap(model=>Array.from(
    {length:model.lastYear-model.firstYear+1},(_,index)=>{
      const year = model.firstYear+index;
      const key = `${model.id}:${year}`;
      const bike = {name:model.name,year};
      const [source] = displaySpriteSources(bike);
      const fields = evidence.get(key);
      const baseline = fields?.[4]===source.base ? fields : null;
      const note = baseline?.[14] ?? '';
      const old = ['atlas','generation','legacy'].includes(source.kind);
      const suspect = note.startsWith('Kasa şüphesi');
      const representative = isRepresentativePilotYear(model.id,year);
      const perspective = note.toLocaleLowerCase('tr').includes('ön teker solda');
      const maskReview = note.includes('boya kanalında');
      const group18 = note.startsWith('Grup 18') ? ktmEvidenceFor(model.id,year) : null;
      const group19 = note.startsWith('Grup 19 ·');
      const group20 = note.startsWith('Grup 20 ·');
      const group21 = note.startsWith('Grup 21 ·');
      const group22 = note.startsWith('Grup 22 ·');
      const group23 = note.startsWith('Grup 23 ·');
      const group24 = note.startsWith('Grup 24 ·');
      const group25 = note.startsWith('Grup 25 ·');
      const group26 = note.startsWith('Grup 26 ·');
      const status = representative ? 'Temsili eşleşme' : group18 || group19 || group20 || group21 || group22 || group23 || group24 || group25 || group26 ? 'Kasa belgelendi' : 'Kanıt eksik';
      const priority = suspect ? 'Yüksek' : old || perspective || maskReview ? 'Orta' : '';
      const quality = perspective ? 'Perspektif farkı' : maskReview ? 'Maske kapsamı incelemesi' : old ? 'Eski çizim' :
        representative ? 'Görsel onay bekliyor' : source.kind==='original' ? 'Kalite referansı' : group18 || group19 || group20 || group21 || group22 ? 'Fiziksel iPhone’da onaylandı' : group23 || group24 || group25 || group26 ? 'Görsel onaylandı' : 'İnceleme bekliyor';
      return {key,model,year,bike,source,old,representative,note,priority,status,quality,suspect,
        dimensions:baseline ? [Number(baseline[9]),Number(baseline[10])] : source.rect?.slice(2),
        sourceYear:baseline?.[7] || source.firstYear,
        generation:generationFor(model.id,year),evidence:group18?.evidence};
    },
  ));
}
