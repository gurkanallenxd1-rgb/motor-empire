// Positions in the original 640 × 480 drawing: x, y, half-width, half-height, clockwise degrees.
export const damageLayouts = {
  'ktm-super-duke1390:2024': {
    base: 'generations/ktm-super-duke1390-2024.webp',
    tankScratch:[277,165,21,9,-19], tankDent:[282,145,25,13,23],
    mirror:[305,50,26,14,10], signal:[520,123,6,3,16], lever:[322,123,12,3,-15],
    fairingScratch:[381,214,21,8,30], fairingCrack:[361,183,20,9,29],
    headlight:[490,179,8,23,-12], exhaust:[179,341,27,11,31],
  },
  'yamaha-r25:2024': {
    base: '2d-pilot/yamaha-r25-2019.webp',
    tankScratch:[280,131,16,7,-23], tankDent:[297,115,25,11,14],
    mirror:[362,50,26,13,16], signal:[51,158,9,5,-6], lever:[351,130,11,3,-18],
    fairingScratch:[301,238,24,12,-21], fairingCrack:[325,221,21,13,-34],
    headlight:[469,164,23,6,19], exhaust:[169,316,29,10,29],
  },
  'yamaha-mt07:2025': {
    base: '2d-pilot/yamaha-mt07-2025.webp',
    tankScratch:[282,150,20,9,-19], tankDent:[295,137,26,15,15],
    mirror:[300,50,24,13,12], signal:[502,122,8,3,16], lever:[317,120,14,3,-12],
    fairingScratch:[365,168,22,7,30], fairingCrack:[354,193,20,7,30],
    headlight:[478,179,8,10,-7], exhaust:[236,363,28,10,13],
  },
  'honda-pcx125:2025': {
    base: '2d-pilot/honda-pcx125-2025.webp',
    // The fuel tank is enclosed under the floorboard.
    mirror:[303,50,26,13,13], signal:[440,171,21,4,49], lever:[333,116,11,3,-15],
    fairingScratch:[181,200,28,10,25], fairingCrack:[408,259,24,13,-32],
    headlight:[492,216,21,6,17], exhaust:[119,310,24,8,40],
  },
  'bmw-r1300gs:2024': {
    base: '2d-pilot/bmw-r1300gs-2024.webp',
    tankScratch:[288,162,19,8,-26], tankDent:[307,145,27,13,13],
    mirror:[303,50,24,12,14], signal:[437,140,9,3,7], lever:[314,119,12,3,-13],
    fairingScratch:[472,186,26,7,15], fairingCrack:[364,218,19,10,53],
    headlight:[490,158,16,16,1], exhaust:[193,342,28,9,22],
  },
};
