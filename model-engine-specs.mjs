import { catalog } from './bikes.mjs?v=0.16.1';
import { generationFor } from './generations.mjs?v=0.16.1';

/**
 * Engine & exhaust architecture specifications for all 102 models (520 model-years).
 * Used for exhaust compatibility, procedural engine audio synthesis (Stage 5),
 * and 2D exhaust placement/side visibility (Stage 4/6).
 *
 * Note: Where manufacturer year-split alters emission class or exhaust mount
 * (e.g. Euro 3 -> Euro 4 -> Euro 5 -> Euro 5+), `yearOverrides` defines exact
 * generation/mount boundaries so incompatible model-years are rejected.
 */

const LAYOUT_DEFAULTS = {
  single: { cylinders: 1, firingInterval: '720deg' },
  parallel_twin_180: { cylinders: 2, engineLayout: 'parallel_twin', firingInterval: '180-540deg' },
  parallel_twin_270: { cylinders: 2, engineLayout: 'parallel_twin', firingInterval: '270-450deg' },
  parallel_twin_360: { cylinders: 2, engineLayout: 'parallel_twin', firingInterval: '360-360deg' },
  v_twin_45: { cylinders: 2, engineLayout: 'v_twin', firingInterval: '315-405deg' },
  v_twin_60: { cylinders: 2, engineLayout: 'v_twin', firingInterval: '300-420deg' },
  v_twin_75: { cylinders: 2, engineLayout: 'v_twin', firingInterval: '285-435deg' },
  v_twin_90: { cylinders: 2, engineLayout: 'v_twin', firingInterval: '270-450deg' },
  triple_240: { cylinders: 3, engineLayout: 'triple', firingInterval: '240-240-240deg' },
  inline_4_180: { cylinders: 4, engineLayout: 'inline_4', firingInterval: '180-180-180-180deg' },
  inline_4_cp4: { cylinders: 4, engineLayout: 'inline_4', firingInterval: '270-180-90-180deg' },
  v4_twin_pulse: { cylinders: 4, engineLayout: 'v4', firingInterval: '90-200-90-340deg' },
  boxer_360: { cylinders: 2, engineLayout: 'boxer', firingInterval: '360-360deg' },
};

const spec = (
  preset,
  idleRpm,
  maxRpm,
  mountCode,
  diameterMm,
  jointType,
  visibleExhaustSide = 'right',
  exhaustExitCount = 1,
  generationLabel = 'standard',
  emission = 'Euro 5',
  yearOverrides = null
) => ({
  ...LAYOUT_DEFAULTS[preset],
  engineLayout: LAYOUT_DEFAULTS[preset].engineLayout ?? preset,
  idleRpm,
  maxRpm,
  exhaustMount: {
    code: mountCode,
    diameterMm,
    jointType,
    catalystInHeader: true,
  },
  generation: generationLabel,
  emission,
  exhaustExitCount,
  visibleExhaustSide,
  yearOverrides,
});

export const MODEL_ENGINE_SPECS = {
  // Commuters & 125-250 singles
  'honda-cb125f': spec('single', 1350, 9500, 'honda-cb125f-e5', 32, 'welded_header', 'right', 1, 'eSP', 'Euro 5', [
    { firstYear: 2016, lastYear: 2020, generation: 'Gen1', emission: 'Euro 4', exhaustMount: { code: 'honda-cb125f-e4', diameterMm: 32, jointType: 'welded_header', catalystInHeader: true } },
  ]),
  'bajaj-pulsar-ns200': spec('single', 1400, 10500, 'bajaj-ns200-underbelly', 38, 'underbelly_flange', 'underbelly', 1, 'BS6/E5', 'Euro 5'),
  'yamaha-ybr125': spec('single', 1300, 9500, 'yamaha-ybr125-e3', 32, 'welded_header', 'right', 1, 'Gen1', 'Euro 3'),
  'suzuki-gn125': spec('single', 1300, 10000, 'suzuki-gn125-e3', 32, 'welded_header', 'right', 1, 'Classic', 'Euro 3'),
  'tvs-apache-rtr160': spec('single', 1350, 9800, 'tvs-rtr160-e4', 35, 'slip_on_clamp', 'right', 1, 'RTR160', 'Euro 4'),
  'mondial-drift-l': spec('single', 1400, 9500, 'mondial-125-commuter', 32, 'welded_header', 'right', 1, '125L', 'Euro 4'),
  'honda-cbr125r': spec('single', 1400, 11500, 'honda-jc50-cbr125', 35, 'slip_on_clamp', 'right', 1, 'JC50', 'Euro 3'),
  'yamaha-delight125': spec('single', 1550, 8500, 'yamaha-delight125-scooter', 30, 'scooter_flange', 'right', 1, 'BlueCore', 'Euro 5'),

  // Pilot 1 & 2: Yamaha MT-25 & YZF-R25
  'yamaha-mt25': spec('parallel_twin_180', 1350, 14000, 'yamaha-250-twin-e5', 38, 'slip_on_midpipe', 'right', 1, '2020-2024 E5', 'Euro 5', [
    { firstYear: 2016, lastYear: 2019, generation: '2016-2019 Gen1', emission: 'Euro 4', exhaustMount: { code: 'yamaha-250-twin-e4', diameterMm: 38, jointType: 'slip_on_midpipe', catalystInHeader: true } },
    { firstYear: 2025, lastYear: 2025, generation: '2025 E5+', emission: 'Euro 5+', exhaustMount: { code: 'yamaha-250-twin-e5plus', diameterMm: 38, jointType: 'slip_on_midpipe', catalystInHeader: true } },
  ]),
  'yamaha-r25': spec('parallel_twin_180', 1350, 14000, 'yamaha-250-twin-e5', 38, 'slip_on_midpipe', 'right', 1, '2019-2024 E5', 'Euro 5', [
    { firstYear: 2015, lastYear: 2018, generation: '2015-2018 Gen1', emission: 'Euro 3', exhaustMount: { code: 'yamaha-250-twin-e3', diameterMm: 38, jointType: 'slip_on_midpipe', catalystInHeader: true } },
    { firstYear: 2025, lastYear: 2025, generation: '2025 E5+', emission: 'Euro 5+', exhaustMount: { code: 'yamaha-250-twin-e5plus', diameterMm: 38, jointType: 'slip_on_midpipe', catalystInHeader: true } },
  ]),

  // Yamaha mid/big bikes
  'yamaha-mt07': spec('parallel_twin_270', 1250, 10500, 'yamaha-cp2-e5', 45, 'welded_underbelly', 'right', 1, '2021-2024 CP2', 'Euro 5', [
    { firstYear: 2014, lastYear: 2020, generation: '2014-2020 CP2', emission: 'Euro 4', exhaustMount: { code: 'yamaha-cp2-e4', diameterMm: 45, jointType: 'welded_underbelly', catalystInHeader: true } },
    { firstYear: 2025, lastYear: 2025, generation: '2025 CP2 E5+', emission: 'Euro 5+', exhaustMount: { code: 'yamaha-cp2-e5plus', diameterMm: 45, jointType: 'welded_underbelly', catalystInHeader: true } },
  ]),
  'yamaha-mt09': spec('triple_240', 1250, 11500, 'yamaha-cp3-e5', 48, 'welded_underbelly', 'underbelly', 1, '2021-2023 Gen3', 'Euro 5', [
    { firstYear: 2024, lastYear: 2025, generation: '2024-2025 Gen4', emission: 'Euro 5+', exhaustMount: { code: 'yamaha-cp3-gen4', diameterMm: 48, jointType: 'welded_underbelly', catalystInHeader: true } },
  ]),
  'honda-cb250r': spec('single', 1400, 10500, 'honda-mc52-250', 42, 'slip_on_clamp', 'right', 1, 'Neo Sports Cafe', 'Euro 5'),
  // Pilot 5: Honda CBR250R 2014
  'honda-cbr250r': spec('single', 1400, 10500, 'honda-mc41-250', 42, 'slip_on_clamp', 'right', 1, 'MC41 (2011-2016)', 'Euro 3'),
  'honda-pcx125': spec('single', 1700, 9000, 'honda-pcx125-e5', 32, 'scooter_flange', 'right', 1, '2021-2024 eSP+', 'Euro 5', [
    { firstYear: 2025, lastYear: 2025, generation: '2025 Facelift', emission: 'Euro 5+', exhaustMount: { code: 'honda-pcx125-e5plus', diameterMm: 32, jointType: 'scooter_flange', catalystInHeader: true } },
  ]),
  'honda-forza250': spec('single', 1500, 8800, 'honda-forza250-e5', 38, 'scooter_flange', 'right', 1, 'NSS250', 'Euro 5'),
  'ktm-duke250': spec('single', 1500, 10500, 'ktm-250-e4', 42, 'slip_on_midpipe', 'right', 1, '2017-2023', 'Euro 4', [
    { firstYear: 2020, lastYear: 2023, generation: '2020-2023 E5', emission: 'Euro 5', exhaustMount: { code: 'ktm-250-e5', diameterMm: 42, jointType: 'slip_on_midpipe', catalystInHeader: true } },
  ]),
  'ktm-duke390': spec('single', 1500, 10500, 'ktm-390-e4', 45, 'slip_on_midpipe', 'right', 1, '2017-2023', 'Euro 4', [
    { firstYear: 2021, lastYear: 2023, generation: '2021-2023 E5', emission: 'Euro 5', exhaustMount: { code: 'ktm-390-e5', diameterMm: 45, jointType: 'slip_on_midpipe', catalystInHeader: true } },
  ]),
  'bajaj-dominar400': spec('single', 1450, 9500, 'bajaj-dominar400-e5', 45, 'slip_on_clamp', 'right', 1, 'UG', 'Euro 5'),
  'kawasaki-ninja400': spec('parallel_twin_180', 1300, 12500, 'kawasaki-400-twin', 45, 'slip_on_clamp', 'right', 1, 'EX400', 'Euro 5'),
  // Pilot 4: Kawasaki Z900 2024 (strictly separated from 2017-2019 E4 and 2025 E5+)
  'kawasaki-z900': spec('inline_4_180', 1100, 11500, 'kawasaki-z900-e5', 51, 'slip_on_breadbox', 'right', 1, '2020-2024 Sugomi E5', 'Euro 5', [
    { firstYear: 2017, lastYear: 2019, generation: '2017-2019 ZR900B E4', emission: 'Euro 4', exhaustMount: { code: 'kawasaki-z900-e4', diameterMm: 51, jointType: 'slip_on_breadbox', catalystInHeader: true } },
    { firstYear: 2025, lastYear: 2025, generation: '2025 ZR900S E5+', emission: 'Euro 5+', exhaustMount: { code: 'kawasaki-z900-e5plus', diameterMm: 51, jointType: 'slip_on_breadbox', catalystInHeader: true } },
  ]),
  'rks-arome125': spec('single', 1600, 8500, 'rks-125-scooter', 30, 'scooter_flange', 'right', 1, 'Arome', 'Euro 5'),

  // Catalog additions (Yamaha)
  'yamaha-mt125': spec('single', 1400, 11000, 'yamaha-125-vva', 35, 'welded_header', 'right', 1, 'VVA E5', 'Euro 5'),
  'yamaha-mt03': spec('parallel_twin_180', 1350, 12500, 'yamaha-321-twin-e5', 38, 'slip_on_midpipe', 'right', 1, '2020-2025 E5', 'Euro 5'),
  'yamaha-mt10': spec('inline_4_cp4', 1200, 12000, 'yamaha-cp4-e5', 54, 'slip_on_titanium_link', 'right', 1, '2022-2025 CP4', 'Euro 5'),
  'yamaha-r125': spec('single', 1400, 11000, 'yamaha-125-vva', 35, 'welded_header', 'right', 1, 'Gen4 E5', 'Euro 5'),
  'yamaha-r3': spec('parallel_twin_180', 1350, 12500, 'yamaha-321-twin-e5', 38, 'slip_on_midpipe', 'right', 1, '2019-2024', 'Euro 5'),
  'yamaha-r6': spec('inline_4_180', 1300, 16000, 'yamaha-rj27-r6', 50, 'slip_on_midpipe', 'right', 1, 'RJ27', 'Euro 4'),
  'yamaha-r7': spec('parallel_twin_270', 1250, 10500, 'yamaha-cp2-e5', 45, 'welded_underbelly', 'right', 1, 'RM39 CP2', 'Euro 5'),
  'yamaha-r1': spec('inline_4_cp4', 1200, 14500, 'yamaha-rn65-r1', 54, 'slip_on_titanium_link', 'right', 1, 'RN65 CP4', 'Euro 5'),
  'yamaha-xmax250': spec('single', 1500, 8800, 'yamaha-xmax250-e4', 38, 'scooter_flange', 'right', 1, 'CZD250', 'Euro 4'),
  'yamaha-tmax560': spec('parallel_twin_360', 1200, 8500, 'yamaha-tmax560-e5', 45, 'welded_header', 'right', 1, 'XP560', 'Euro 5'),
  'yamaha-tracer9': spec('triple_240', 1250, 11500, 'yamaha-cp3-e5', 48, 'welded_underbelly', 'underbelly', 1, 'RN70 CP3', 'Euro 5'),
  'yamaha-tenere700': spec('parallel_twin_270', 1250, 10500, 'yamaha-t7-cp2', 45, 'slip_on_high', 'right', 1, 'DM07/DM11', 'Euro 5'),

  // Catalog additions (Honda)
  'honda-cb125r': spec('single', 1400, 11000, 'honda-jc91-125', 35, 'welded_header', 'right', 1, 'JC91', 'Euro 5'),
  'honda-cb650r': spec('inline_4_180', 1200, 12500, 'honda-rh02-650', 48, 'welded_4into1', 'underbelly', 1, 'RH02', 'Euro 5'),
  'honda-cbr650r': spec('inline_4_180', 1200, 12500, 'honda-rh01-650', 48, 'welded_4into1', 'underbelly', 1, 'RH01', 'Euro 5'),
  'honda-cbr600rr': spec('inline_4_180', 1300, 15000, 'honda-pc69-600rr', 50, 'undertail_slip_on', 'right', 1, 'PC69 2024', 'Euro 5+'),
  'honda-cbr1000rr-r': spec('inline_4_180', 1250, 14500, 'honda-sc82-1000', 54, 'slip_on_titanium_link', 'right', 1, 'SC82', 'Euro 5'),
  'honda-adv350': spec('single', 1500, 8800, 'honda-adv350-e5', 40, 'scooter_flange', 'right', 1, 'NF11', 'Euro 5'),
  'honda-africa-twin': spec('parallel_twin_270', 1200, 8500, 'honda-sd08-1100', 48, 'slip_on_high', 'right', 1, 'CRF1100L', 'Euro 5'),
  'honda-nc750x': spec('parallel_twin_270', 1200, 7500, 'honda-rh09-750', 45, 'slip_on_clamp', 'right', 1, 'RH09', 'Euro 5'),

  // Catalog additions (Kawasaki)
  'kawasaki-z125': spec('single', 1400, 11000, 'kawasaki-br125', 35, 'slip_on_clamp', 'right', 1, 'BR125H', 'Euro 5'),
  'kawasaki-z400': spec('parallel_twin_180', 1300, 12500, 'kawasaki-400-twin', 45, 'slip_on_clamp', 'right', 1, 'ER400', 'Euro 5'),
  'kawasaki-z650': spec('parallel_twin_180', 1300, 10000, 'kawasaki-650-twin', 45, 'welded_underbelly', 'underbelly', 1, 'ER650K', 'Euro 5'),
  'kawasaki-z1000': spec('inline_4_180', 1100, 11500, 'kawasaki-zrt00f', 48, 'dual_slip_on', 'both', 2, 'ZRT00F', 'Euro 4'),
  'kawasaki-ninja250': spec('parallel_twin_180', 1300, 13000, 'kawasaki-ex250l', 38, 'slip_on_clamp', 'right', 1, 'EX250L', 'Euro 3'),
  'kawasaki-ninja650': spec('parallel_twin_180', 1300, 10000, 'kawasaki-650-twin', 45, 'welded_underbelly', 'underbelly', 1, 'EX650M', 'Euro 5'),
  'kawasaki-zx6r': spec('inline_4_180', 1300, 15000, 'kawasaki-zx636j', 50, 'slip_on_midpipe', 'right', 1, 'ZX636J 2024', 'Euro 5'),
  'kawasaki-zx10r': spec('inline_4_180', 1200, 14500, 'kawasaki-zxt02l', 54, 'slip_on_breadbox', 'right', 1, 'ZXT02L', 'Euro 5'),
  'kawasaki-ninja-h2': spec('inline_4_180', 1200, 14000, 'kawasaki-zxt02j-h2', 56, 'slip_on_flange', 'right', 1, 'ZXT02J', 'Euro 5'),

  // Catalog additions (BMW)
  'bmw-g310r': spec('single', 1500, 10500, 'bmw-k03-310', 40, 'welded_header', 'right', 1, 'K03', 'Euro 5'),
  'bmw-g310gs': spec('single', 1500, 10500, 'bmw-k02-310', 40, 'welded_header', 'right', 1, 'K02', 'Euro 5'),
  'bmw-f900r': spec('parallel_twin_270', 1250, 9500, 'bmw-k83-900', 48, 'slip_on_midpipe', 'right', 1, 'K83', 'Euro 5'),
  'bmw-s1000r': spec('inline_4_180', 1200, 12500, 'bmw-k63-1000', 54, 'slip_on_breadbox', 'right', 1, 'K63', 'Euro 5'),
  'bmw-s1000rr': spec('inline_4_180', 1250, 14600, 'bmw-k67-1000rr', 54, 'slip_on_breadbox', 'right', 1, 'K67', 'Euro 5'),
  'bmw-m1000rr': spec('inline_4_180', 1250, 15100, 'bmw-k66-m1000rr', 56, 'slip_on_titanium_link', 'right', 1, 'K66', 'Euro 5'),
  'bmw-r1300gs': spec('boxer_360', 1150, 9000, 'bmw-ka1-1300gs', 54, 'slip_on_boxer', 'right', 1, 'KA1', 'Euro 5+'),

  // Catalog additions (Ducati)
  'ducati-monster': spec('v_twin_90', 1350, 10500, 'ducati-937-monster', 50, 'dual_slip_on_high', 'right', 2, '937', 'Euro 5'),
  'ducati-panigale-v2': spec('v_twin_90', 1400, 11500, 'ducati-955-v2', 52, 'underbelly_twin', 'underbelly', 2, '955', 'Euro 5'),
  'ducati-panigale-v4': spec('v4_twin_pulse', 1450, 14500, 'ducati-v4-underbelly', 56, 'underbelly_quad', 'underbelly', 2, '1103 V4', 'Euro 5'),
  'ducati-streetfighter-v4': spec('v4_twin_pulse', 1450, 14000, 'ducati-v4-underbelly', 56, 'underbelly_quad', 'underbelly', 2, '1103 SFV4', 'Euro 5'),
  'ducati-diavel': spec('v4_twin_pulse', 1350, 11500, 'ducati-diavel-v4-quad', 54, 'quad_side_exit', 'right', 4, 'Granturismo V4', 'Euro 5'),
  'ducati-multistrada': spec('v4_twin_pulse', 1300, 11500, 'ducati-multi-v4', 52, 'slip_on_midpipe', 'right', 1, 'Granturismo V4', 'Euro 5'),

  // Catalog additions (KTM)
  'ktm-duke125': spec('single', 1500, 10500, 'ktm-125-e4', 35, 'slip_on_midpipe', 'right', 1, '2017-2023', 'Euro 5'),
  'ktm-duke200': spec('single', 1500, 10500, 'ktm-200-e5', 38, 'underbelly_flange', 'underbelly', 1, '2020-2024', 'Euro 5'),
  'ktm-duke790': spec('parallel_twin_270', 1300, 10500, 'ktm-lc8c-790', 50, 'slip_on_high', 'right', 1, 'LC8c 790', 'Euro 4'),
  'ktm-duke890': spec('parallel_twin_270', 1300, 10500, 'ktm-lc8c-890', 50, 'slip_on_high', 'right', 1, 'LC8c 890', 'Euro 5'),
  'ktm-duke990': spec('parallel_twin_270', 1300, 10500, 'ktm-lc8c-990', 52, 'slip_on_midpipe', 'right', 1, '2024 LC8c 990', 'Euro 5+'),
  'ktm-super-duke1290': spec('v_twin_75', 1350, 10500, 'ktm-lc8-1290-e5', 60, 'slip_on_flange', 'right', 1, 'Gen3 2020-2023', 'Euro 5'),
  // Pilot 3: KTM 1390 Super Duke R 2024
  'ktm-super-duke1390': spec('v_twin_75', 1350, 10500, 'ktm-lc8-1390-e5', 60, 'slip_on_flange', 'right', 1, '2024 LC8 1350', 'Euro 5+'),
  'ktm-rc125': spec('single', 1500, 10500, 'ktm-125-e4', 35, 'slip_on_midpipe', 'right', 1, '2017-2021', 'Euro 4'),
  'ktm-rc390': spec('single', 1500, 10500, 'ktm-rc390-e5', 45, 'slip_on_midpipe', 'right', 1, '2022-2024', 'Euro 5'),

  // Catalog additions (Suzuki)
  'suzuki-gsxr125': spec('single', 1450, 11500, 'suzuki-dl32-125', 35, 'welded_header', 'right', 1, 'DL32', 'Euro 4'),
  'suzuki-gsxr600': spec('inline_4_180', 1250, 15500, 'suzuki-l1-600', 50, 'slip_on_clamp', 'right', 1, 'L1-L7', 'Euro 3'),
  'suzuki-gsxr750': spec('inline_4_180', 1250, 14500, 'suzuki-l1-750', 50, 'slip_on_clamp', 'right', 1, 'L1-L7', 'Euro 3'),
  'suzuki-gsxr1000': spec('inline_4_180', 1200, 14500, 'suzuki-dm11-1000', 54, 'slip_on_clamp', 'right', 1, 'L7-M2', 'Euro 5'),
  'suzuki-gsxs750': spec('inline_4_180', 1200, 12500, 'suzuki-wc50-750', 48, 'slip_on_clamp', 'right', 1, 'WC50', 'Euro 4'),
  'suzuki-hayabusa': spec('inline_4_180', 1100, 11500, 'suzuki-ej11-1340', 52, 'dual_slip_on', 'both', 2, 'Gen3 EJ11', 'Euro 5'),
  'suzuki-vstrom650': spec('v_twin_90', 1250, 10000, 'suzuki-c7-650', 45, 'welded_header', 'right', 1, 'WC70', 'Euro 5'),

  // Catalog additions (CFMoto)
  'cfmoto-250nk': spec('single', 1450, 10500, 'cfmoto-250-underbelly', 40, 'underbelly_flange', 'underbelly', 1, '250NK', 'Euro 5'),
  'cfmoto-250sr': spec('single', 1450, 10500, 'cfmoto-250-underbelly', 40, 'underbelly_flange', 'underbelly', 1, '250SR', 'Euro 5'),
  'cfmoto-450nk': spec('parallel_twin_270', 1350, 11500, 'cfmoto-450-twin', 45, 'slip_on_midpipe', 'right', 1, '450NK', 'Euro 5'),
  'cfmoto-450sr': spec('parallel_twin_270', 1350, 11500, 'cfmoto-450-twin', 45, 'slip_on_midpipe', 'right', 1, '450SR', 'Euro 5'),
  'cfmoto-650nk': spec('parallel_twin_180', 1300, 10000, 'cfmoto-650-underbelly', 45, 'welded_underbelly', 'underbelly', 1, '650NK', 'Euro 5'),
  'cfmoto-675srr': spec('triple_240', 1300, 12500, 'cfmoto-675-triple', 48, 'welded_underbelly', 'underbelly', 1, '675SR-R 2025', 'Euro 5+'),
  'cfmoto-800nk': spec('parallel_twin_270', 1300, 10500, 'cfmoto-800-twin', 50, 'slip_on_high', 'right', 1, '800NK', 'Euro 5'),

  // Catalog additions (Aprilia, Triumph, Harley-Davidson, Others)
  'aprilia-rs125': spec('single', 1450, 11500, 'aprilia-125-e5', 35, 'underbelly_flange', 'underbelly', 1, 'GP Replica E5', 'Euro 5'),
  'aprilia-rs660': spec('parallel_twin_270', 1350, 11500, 'aprilia-660-underbelly', 48, 'welded_underbelly', 'underbelly', 1, 'KS 660', 'Euro 5'),
  'aprilia-tuono660': spec('parallel_twin_270', 1350, 11500, 'aprilia-660-underbelly', 48, 'welded_underbelly', 'underbelly', 1, 'KV 660', 'Euro 5'),
  'triumph-trident660': spec('triple_240', 1200, 10500, 'triumph-660-underbelly', 48, 'welded_underbelly', 'underbelly', 1, 'L101', 'Euro 5'),
  'triumph-street-triple765': spec('triple_240', 1250, 12500, 'triumph-765-rs', 50, 'welded_underbelly', 'right', 1, '2023+ 765', 'Euro 5'),
  'harley-iron883': spec('v_twin_45', 1000, 6000, 'harley-xl883-staggered', 45, 'dual_slip_on', 'right', 2, 'XL883N', 'Euro 4'),
  'harley-sportster-s': spec('v_twin_60', 1150, 9500, 'harley-rh1250s-high', 52, 'dual_slip_on_high', 'right', 2, 'RH1250S', 'Euro 5'),
  'rks-freccia150': spec('single', 1600, 8800, 'rks-150-scooter', 32, 'scooter_flange', 'right', 1, 'Freccia', 'Euro 5'),
  'rks-rz125': spec('single', 1450, 10500, 'zontes-zt125u-e5', 38, 'welded_header', 'right', 1, 'ZT125U E5', 'Euro 5'),
  'mondial-uag125': spec('single', 1400, 9000, 'mondial-125-commuter', 32, 'welded_header', 'right', 1, 'UAG', 'Euro 4'),
  'kuba-bluebird125': spec('single', 1600, 8500, 'kuba-125-scooter', 30, 'scooter_flange', 'right', 1, 'Bluebird', 'Euro 5'),
  'benelli-tnt125': spec('single', 1450, 9500, 'benelli-tnt125-dual', 35, 'dual_slip_on_high', 'right', 2, 'TNT125', 'Euro 5'),
  'royal-enfield-classic350': spec('single', 1100, 6500, 're-j350-peashooter', 38, 'slip_on_clamp', 'right', 1, 'J-Series', 'Euro 5'),
  'royal-enfield-himalayan450': spec('single', 1350, 8500, 're-sherpa450', 42, 'slip_on_high', 'right', 1, 'Sherpa 450', 'Euro 5'),
  'vespa-primavera125': spec('single', 1650, 8500, 'vespa-iget125-e5', 32, 'scooter_flange', 'right', 1, 'i-get E5', 'Euro 5'),
};

export function modelEngineSpec(modelIdOrName, year) {
  const model = catalog.find(item => item.id === modelIdOrName || item.name === modelIdOrName);
  if (!model) return null;
  const base = MODEL_ENGINE_SPECS[model.id];
  if (!base) return null;
  const resolvedYear = Number.isInteger(year) ? year : model.lastYear;
  const override = base.yearOverrides?.find(
    item => resolvedYear >= item.firstYear && resolvedYear <= item.lastYear
  );
  const visualGeneration = generationFor(model.id, resolvedYear);
  return {
    modelId: model.id,
    modelName: model.name,
    brand: model.brand,
    category: model.category,
    year: resolvedYear,
    cc: model.cc,
    cylinders: base.cylinders,
    engineLayout: base.engineLayout,
    firingInterval: base.firingInterval,
    idleRpm: base.idleRpm,
    maxRpm: base.maxRpm,
    exhaustMount: override?.exhaustMount ?? base.exhaustMount,
    generation: override?.generation ?? base.generation,
    emission: override?.emission ?? base.emission,
    exhaustExitCount: base.exhaustExitCount,
    visibleExhaustSide: base.visibleExhaustSide,
    visualGenerationLabel: visualGeneration?.label ?? null,
  };
}
