import { groupSixLayouts } from './damage-group-six.mjs?v=0.22-stage3-g6';
import { groupFiveLayouts } from './damage-group-five.mjs?v=0.22-stage3-g6';
import { groupFourLayouts } from './damage-group-four.mjs?v=0.22-stage3-g6';
import { groupThreeLayouts } from './damage-group-three.mjs?v=0.22-stage3-g6';
import { groupTwoLayouts } from './damage-group-two.mjs?v=0.22-stage3-g6';

// Each footprint is clipped to a traced panel or component in the 640 × 480 source.
const ktmTank = 'M247 149L267 115 287 111 321 130 360 145 310 152 320 178 281 193 258 186 274 177Z';
const r25Tank = 'M248 158L258 125 282 104 307 96 329 97 356 108 322 123 333 146 296 158 266 171Z';
const mtTank = 'M251 166L269 130 289 119 334 119 367 134 378 155 346 157 326 150 317 177 275 192Z';
const gsTank = 'M258 181L275 148 293 133 322 126 358 137 379 153 351 177 319 189 295 203 273 201Z';

const mt25Tank = 'M249 171L264 151 276 129 301 117 324 119 355 127 372 137 345 143 317 149 308 178 273 198 249 193Z';
const cbrTank = 'M247 169L252 149 266 122 296 101 331 94 364 98 385 108 353 123 326 144 319 160 294 166 272 171 254 182Z';
const z900Tank = 'M255 175L268 146 285 127 309 117 339 122 382 137 393 146 376 154 344 153 322 164 295 172 275 194Z';
const vstromTank = 'M261 207L273 179 292 158 318 147 346 145 369 153 348 170 352 192 333 204 310 207 283 224Z';

// [center x, center y, half-width, half-height, clockwise degrees, component path]
const previousDamageLayouts = {
  'ktm-super-duke1390:2024': {
    base:'generations/ktm-super-duke1390-2024.webp',
    character:[13,-1,.24],
    tankScratch:[268,162,23,15,-26,ktmTank],
    tankDent:[290,147,32,21,-18,ktmTank],
    mirror:[303,50,27,17,12,'M275 52Q279 31 308 31Q321 33 339 50L317 68Q290 71 275 52Z'],
    signal:[521,123,10,4,20,'M511 117L530 123 530 127 519 126 510 121Z'],
    lever:[330,121,13,4,-15,'M320 123Q322 118 341 113L344 116 329 123Q323 129 320 124Z'],
    fairingScratch:[379,210,26,12,29,'M344 187L390 198 416 223 421 254 374 228 347 208Z'],
    fairingCrack:[411,239,20,15,39,'M371 212L393 207 406 225 424 256 407 252 385 237Z'],
    headlight:[489,175,11,26,-12,'M479 151L493 154 503 172 503 196 491 205 484 185Z'],
    exhaust:[177,342,31,12,31,'M144 315Q161 316 185 330L226 371 211 378 167 359 145 340Z'],
  },
  'yamaha-r25:2024': {
    base:'2d-pilot/yamaha-r25-2019.webp',
    character:[41,1,-.28],
    tankScratch:[277,134,26,14,-31,r25Tank],
    tankDent:[299,125,32,19,17,r25Tank],
    mirror:[360,50,28,15,17,'M335 38Q353 27 380 42L392 54 381 68Q352 73 340 55Z'],
    signal:[51,159,12,6,-7,'M39 157Q50 149 60 155L63 160Q54 168 42 163Z'],
    lever:[347,130,14,4,-21,'M335 132L353 123 361 123 350 130 339 137 335 136Z'],
    fairingScratch:[309,246,39,20,-26,'M268 241Q306 198 360 181L426 189 390 217 357 254 355 281 323 260 286 251Z'],
    fairingCrack:[366,339,29,24,53,'M327 300L358 307 381 322 398 373 361 370 338 349Z'],
    headlight:[466,163,26,8,22,'M440 147L469 157 491 167 496 180 473 177 451 165Z'],
    exhaust:[169,315,39,12,30,'M128 290Q135 281 151 286L199 317Q210 331 209 344L196 350 153 330 135 309Z'],
  },
  'yamaha-mt07:2025': {
    base:'2d-pilot/yamaha-mt07-2025.webp',
    character:[67,-1,-.36],
    tankScratch:[283,153,25,15,-11,mtTank],
    tankDent:[306,144,39,23,6,mtTank],
    mirror:[301,50,28,16,10,'M275 48Q278 31 302 33L326 42 334 53 313 69 290 66Z'],
    signal:[505,123,10,4,16,'M494 117L514 123 516 127 503 126 495 122Z'],
    lever:[325,119,15,4,-10,'M310 121L322 116 338 113 341 117 325 120 312 126Z'],
    fairingScratch:[362,166,31,11,31,'M323 152L355 151 383 163 405 182 393 184 373 175 346 170 331 174Z'],
    fairingCrack:[372,200,21,12,32,'M338 179L353 181 370 191 390 212 370 207 348 196Z'],
    headlight:[478,176,12,15,-9,'M468 167L482 162 489 171 487 188 477 192 469 184Z'],
    exhaust:[230,363,31,12,13,'M195 342L238 354 261 358 276 373 273 382 231 378 198 368Z'],
  },
  'honda-pcx125:2025': {
    base:'2d-pilot/honda-pcx125-2025.webp',
    character:[91,1,.33],
    // The fuel tank is enclosed under the floorboard.
    mirror:[303,49,28,15,13,'M276 41Q285 28 309 34L331 43 337 53 319 67 292 65Z'],
    signal:[439,170,25,5,47,'M413 145L434 153 461 181 481 194 473 194 451 185 428 162Z'],
    lever:[331,117,13,4,-18,'M320 118L342 110 348 112 335 117 323 123 320 122Z'],
    fairingScratch:[188,206,41,14,29,'M112 166L153 173 192 187 232 212 274 253 284 266 255 260 214 242 170 213Z'],
    fairingCrack:[385,275,29,22,-40,'M344 278L369 249 404 228 443 229 459 235 435 243 411 274 391 291 371 292Z'],
    headlight:[492,216,24,7,17,'M469 200L495 207 516 213 518 224 499 226 477 218Z'],
    exhaust:[119,309,35,9,40,'M82 280Q90 276 100 285L143 317 161 341 153 347 130 332 100 308Z'],
  },
  'bmw-r1300gs:2024': {
    base:'2d-pilot/bmw-r1300gs-2024.webp',
    character:[127,-1,.4],
    tankScratch:[288,163,24,13,-30,gsTank],
    tankDent:[308,149,33,20,20,gsTank],
    mirror:[302,49,28,15,14,'M278 43Q283 30 306 34L325 42 339 54 317 66 291 62Z'],
    signal:[437,141,13,4,5,'M423 139Q434 135 447 138L451 144 442 147 426 144Z'],
    lever:[311,119,14,4,-12,'M298 122Q306 117 325 112L329 114 316 120 300 126Z'],
    fairingScratch:[466,188,38,11,16,'M408 163L447 174 487 177 516 188 535 203 515 207 469 199 430 186Z'],
    fairingCrack:[511,193,25,14,16,'M470 173L500 179 522 188 535 204 523 208 493 202 476 194Z'],
    headlight:[490,158,16,19,2,'M469 136L483 139 499 140 511 146 505 158 512 175 504 183 484 178 474 166Z'],
    exhaust:[195,342,34,12,22,'M165 318L198 326 222 340 237 353 229 362 210 362 179 351 161 337Z'],
  },
};

const groupOneLayouts = {
  'yamaha-mt25:2024': {
    base:'2d-pilot/yamaha-mt25-2020.webp',
    character:[151,1,-.17],
    tankScratch:[277,170,24,14,-28,mt25Tank],
    tankDent:[309,144,31,20,14,mt25Tank],
    mirror:[299,51,27,16,12,'M273 50Q274 35 299 35L322 41 336 53 318 69 292 67Z'],
    signal:[405,145,12,5,4,'M393 142Q402 136 414 141L419 145 412 152 398 151Z'],
    lever:[331,120,16,4,-13,'M314 120L329 116 345 113 351 116 339 120 325 122 316 126Z'],
    fairingScratch:[358,182,23,11,32,'M327 153L357 151 388 173 408 214 408 225 375 211 346 189Z'],
    fairingCrack:[388,208,21,12,33,'M354 180L374 185 392 193 408 216 409 224 383 218 367 207Z'],
    headlight:[475,186,9,8,7,'M468 180L479 179 484 184 480 193 470 193Z'],
    exhaust:[183,334,32,13,34,'M147 306L157 305 175 316 202 337 245 367 226 369 204 357 178 347 151 330Z'],
  },
  'honda-cbr650r:2023': {
    base:'2d-pilot/honda-cbr650r-2021.webp',
    character:[173,-1,.34],
    tankScratch:[274,143,27,14,-39,cbrTank],
    tankDent:[307,127,31,19,-20,cbrTank],
    mirror:[425,62,22,16,22,'M405 54Q407 43 419 46L439 53 450 69 440 81 422 77 408 70Z'],
    signal:[440,214,14,6,5,'M426 212Q435 205 447 208L455 212 450 220 437 221 428 217Z'],
    lever:[389,130,17,4,-25,'M370 139L386 131 405 123 409 123 405 129 390 135 370 146Z'],
    fairingScratch:[403,221,35,15,-22,'M343 200L373 173 411 162 445 181 481 197 465 210 443 228 404 242 391 258 371 240 397 220Z'],
    fairingCrack:[386,368,24,18,30,'M335 335L358 328 374 345 397 364 404 371 401 391 383 395 352 385 338 374Z'],
    headlight:[514,172,24,9,29,'M485 147L515 163 539 180 527 185 508 180 497 169Z'],
    exhaust:[203,357,35,12,23,'M165 333L177 330 206 341 234 353 248 379 230 379 196 370 175 358Z'],
  },
  'kawasaki-z900:2025': {
    base:'2d-pilot/kawasaki-z900-2025.webp',
    character:[197,1,.43],
    tankScratch:[283,162,25,15,-27,z900Tank],
    tankDent:[325,142,32,19,17,z900Tank],
    mirror:[304,52,30,17,13,'M277 47Q278 36 296 34L315 38 338 54 318 69 295 73 278 62Z'],
    signal:[420,150,14,5,-3,'M403 147Q412 140 426 145L432 150 426 156 410 157Z'],
    lever:[344,120,14,4,-14,'M330 120L342 115 358 114 361 118 349 121 335 124 331 126Z'],
    fairingScratch:[365,182,33,13,26,'M326 147L359 147 397 162 419 181 416 197 399 198 394 239 370 220 351 199Z'],
    fairingCrack:[385,214,20,13,49,'M348 177L373 183 397 201 395 231 391 240 374 226 361 211Z'],
    headlight:[477,190,23,9,18,'M452 170L472 174 497 184 499 197 479 201 462 193Z'],
    exhaust:[133,303,30,15,48,'M104 252Q114 244 124 250L145 268 159 303 167 329 155 329 133 310 113 288 102 271Z'],
  },
  'yamaha-tmax560:2024': {
    base:'2d-pilot/yamaha-tmax560-2022.webp',
    character:[223,-1,.22],
    mirror:[389,84,22,15,14,'M366 74Q369 66 385 70L404 78 415 90 405 101 387 102 369 94Z'],
    signal:[456,238,9,5,39,'M449 232Q454 228 461 234L465 239 460 244 454 244 449 240Z'],
    lever:[329,127,15,4,-18,'M315 129L329 123 343 119 347 120 341 125 328 129 316 134Z'],
    fairingScratch:[155,208,36,15,30,'M69 148L102 158 139 181 188 212 218 233 187 255 150 246 123 225 89 201Z'],
    fairingCrack:[449,214,25,14,34,'M403 173L428 183 463 203 483 224 494 241 473 235 447 220 421 217Z'],
    headlight:[486,197,29,8,22,'M451 176L474 183 500 196 522 211 508 215 488 209 467 198Z'],
    exhaust:[109,316,32,13,44,'M63 242L74 239 87 249 116 278 144 309 158 334 154 347 138 347 114 329 93 304 69 275Z'],
  },
  'suzuki-vstrom650:2024': {
    base:'2d-pilot/suzuki-vstrom650-2017.webp',
    character:[251,1,-.28],
    tankScratch:[285,192,21,14,-38,vstromTank],
    tankDent:[313,174,31,18,17,vstromTank],
    mirror:[297,70,23,14,12,'M275 68Q277 56 293 54L310 57 322 71 312 83 296 85 277 77Z'],
    signal:[441,170,12,6,5,'M430 168Q438 160 448 164L453 170 448 178 438 178 432 175Z'],
    lever:[325,132,15,4,-11,'M309 134L326 129 342 125 344 128 335 131 319 137 311 138Z'],
    fairingScratch:[364,188,29,11,15,'M338 164L366 157 409 161 424 171 467 190 479 206 455 200 420 199 389 197 361 193 341 183Z'],
    fairingCrack:[363,245,23,15,32,'M329 219L349 211 377 214 391 219 383 234 378 252 378 265 359 254 339 240Z'],
    headlight:[492,150,13,24,-10,'M475 134Q488 121 499 135L509 159 508 178 500 192 490 185 485 166Z'],
    exhaust:[125,260,33,14,42,'M84 213L95 211 115 225 147 254 166 279 165 290 155 294 132 281 105 258 85 239Z'],
  },
};

export const damageLayouts = {...previousDamageLayouts,...groupOneLayouts,...groupTwoLayouts,...groupThreeLayouts,...groupFourLayouts,...groupFiveLayouts,...groupSixLayouts};
export const groupOnePilotKeys = Object.keys(groupOneLayouts);
export const groupTwoPilotKeys = Object.keys(groupTwoLayouts);
export const groupThreePilotKeys = Object.keys(groupThreeLayouts);
export const groupFourPilotKeys = Object.keys(groupFourLayouts);
export const groupFivePilotKeys = Object.keys(groupFiveLayouts);
export const groupSixPilotKeys = Object.keys(groupSixLayouts);

// Only documented same-generation years with the exact pilot sprite are enabled.
export const damageYearAliases = Object.fromEntries([
  ['yamaha-mt25',2020,2023,2024],
  ['honda-cbr650r',2021,2022,2023],
  ['yamaha-tmax560',2022,2023,2024],
  ['suzuki-vstrom650',2017,2023,2024],
  ['yamaha-mt09',2025,2025,2024],
  ['yamaha-r1',2020,2023,2024],
  ['honda-cbr250r',2015,2016,2014],
  ['honda-forza250',2024,2025,2023],
  ['honda-cb650r',2021,2022,2023],
  ['kawasaki-ninja-h2',2019,2023,2024],
  ['bmw-s1000rr',2023,2023,2024],
  ['ktm-duke250',2022,2022,2023],
  ['bajaj-pulsar-ns200',2025,2025,2024],
  ['cfmoto-450sr',2025,2025,2024],
  ['ktm-duke125',2018,2023,2017],
  ['ktm-duke790',2019,2020,2018],
  ['ktm-duke890',2022,2023,2021],
  ['ktm-duke990',2025,2025,2024],
  ['ktm-super-duke1290',2021,2023,2020],
  ['kawasaki-ninja650',2021,2024,2020],
  ['kawasaki-z650',2021,2024,2020],
  ['cfmoto-250nk',2023,2025,2022],
  ['cfmoto-800nk',2024,2025,2023],
  ['suzuki-hayabusa',2021,2023,2024],
  ['honda-cb125r',2025,2025,2024],
  ['honda-cb250r',2023,2024,2022],
  ['honda-cbr600rr',2025,2025,2024],
  ['honda-cbr1000rr-r',2021,2021,2022],
  ['honda-cbr1000rr-r',2023,2023,2022],
  ['yamaha-r125',2024,2025,2023],
  ['yamaha-r3',2020,2024,2019],
  ['yamaha-mt10',2023,2025,2022],
  ['suzuki-gsxr1000',2020,2022,2019],
  ['bmw-s1000r',2022,2024,2021],
  ['bmw-g310gs',2022,2024,2021],
  ['bmw-g310r',2022,2024,2021],
  ['ducati-multistrada',2021,2023,2024],
  ['royal-enfield-himalayan450',2025,2025,2024],
  ['kawasaki-z1000',2015,2020,2014],
  ['kawasaki-zx10r',2022,2024,2021],
  ['suzuki-gsxs750',2018,2021,2017],
  ['cfmoto-450nk',2023,2023,2024],
  ['cfmoto-450nk',2025,2025,2024],
  ['cfmoto-650nk',2022,2023,2021],
  ['yamaha-r6',2017,2019,2020],
  ['yamaha-r7',2022,2024,2025],
  ['kawasaki-ninja400',2018,2022,2023],
  ['kawasaki-zx6r',2024,2024,2025],
  ['bmw-m1000rr',2023,2023,2024],
  ['ducati-panigale-v2',2020,2023,2024],
  ['ducati-panigale-v4',2022,2023,2024],
  ['aprilia-rs660',2021,2023,2024],
  ['suzuki-gsxr600',2011,2016,2017],
  ['suzuki-gsxr750',2011,2016,2017],
  ['yamaha-mt125',2020,2024,2025],
  ['kawasaki-z125',2019,2023,2024],
  ['kawasaki-z400',2019,2022,2023],
  ['bmw-f900r',2020,2023,2024],
  ['ducati-monster',2021,2023,2024],
  ['ducati-streetfighter-v4',2020,2021,2022],
  ['ktm-duke200',2020,2023,2024],
  ['aprilia-tuono660',2021,2023,2024],
  ['triumph-trident660',2021,2023,2024],
  ['triumph-street-triple765',2023,2024,2025],
  ['yamaha-tracer9',2021,2023,2024],
  ['honda-africa-twin',2020,2022,2023],
  ['honda-nc750x',2021,2023,2024],
  ['honda-adv350',2022,2023,2024],
  ['yamaha-xmax250',2018,2021,2022],
  ['rks-freccia150',2022,2024,2025],
  ['kuba-bluebird125',2022,2024,2025],
  ['ktm-rc390',2022,2023,2024],
  ['aprilia-rs125',2021,2023,2024],
  ['benelli-tnt125',2018,2023,2024],
].flatMap(([model,first,last,pilot])=>Array.from({length:last-first+1},(_,offset)=>
  [`${model}:${first+offset}`,`${model}:${pilot}`])));
