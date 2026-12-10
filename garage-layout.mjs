// Coordinates are in scene units. The artboard, camera and hit testing share this plan.
const plans = {
  2:{name:'Küçük atölye',area:80},
  4:{name:'Geniş atölye',area:150,rows:[2,2],serviceRows:1,material:'concrete',rooms:['inspection'],artwork:'workshop-4.webp',padTheme:'brick',
    platformAssets:{service:'platforms/lift-4.webp',gallery:'platforms/pad-4.webp'},
    floorPolygons:[[[195,565],[495,420],[620,485],[785,415],[1035,555],[615,775]]],
    visualBays:[
      {x:465,y:480,deckY:-22,groundY:24,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:176,padW:156,padH:58,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:760,y:495,deckY:-22,groundY:24,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:176,padW:156,padH:58,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:495,y:655,deckY:-5,groundY:12,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:176,padW:156,padH:58,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:740,y:670,deckY:-5,groundY:12,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:176,padW:156,padH:58,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
    ]},
  5:{name:'Geniş atölye',area:180,rows:[2,3],serviceRows:1,material:'concrete',rooms:['inspection','stock'],artwork:'workshop-5.webp',padTheme:'concrete',
    platformAssets:{service:'platforms/lift-5.webp',gallery:'platforms/pad-5.webp'},
    floorPolygons:[[[140,580],[695,310],[1280,560],[695,865]]],
    visualBays:[
      {x:515,y:425,deckY:-22,groundY:24,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:168,padW:150,padH:56,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:720,y:500,deckY:-22,groundY:24,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:168,padW:150,padH:56,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:885,y:665,deckY:-5,groundY:12,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:168,padW:150,padH:56,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:495,y:635,deckY:-5,groundY:12,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:168,padW:150,padH:56,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:685,y:745,deckY:-5,groundY:12,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:168,padW:150,padH:56,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
    ]},
  6:{name:'Servis ve galeri',area:220,rows:[3,3],serviceRows:1,material:'hybrid',rooms:['stock','reception'],artwork:'workshop-6.webp',padTheme:'epoxy',
    platformAssets:{service:'platforms/lift-6.webp',gallery:'platforms/pad-6.webp'},
    floorPolygons:[[[150,645],[625,470],[900,585],[1160,665],[680,880]]],
    visualBays:[
      {x:440,y:545,deckY:-22,groundY:24,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:164,padW:146,padH:56,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:645,y:535,deckY:-22,groundY:24,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:164,padW:146,padH:56,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:825,y:595,deckY:-22,groundY:24,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:164,padW:146,padH:56,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:430,y:725,deckY:-5,groundY:12,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:164,padW:146,padH:56,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:645,y:755,deckY:-5,groundY:12,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:164,padW:146,padH:56,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:860,y:765,deckY:-5,groundY:12,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:164,padW:146,padH:56,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
    ]},
  10:{name:'Servis ve galeri',area:350,rows:[3,3,4],serviceRows:1,material:'hybrid',rooms:['stock','reception'],artwork:'workshop-10.webp',padTheme:'corporate',
    platformAssets:{service:'platforms/lift-10.webp',gallery:'platforms/pad-10.webp'},
    floorPolygons:[
      [[340,550],[740,310],[1000,415],[600,660]],
      [[625,825],[1015,575],[1325,735],[1300,845],[935,1020]],
    ],
    visualBays:[
      {x:505,y:515,deckY:-19,groundY:21,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:142,padW:130,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:685,y:450,deckY:-19,groundY:21,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:142,padW:130,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:865,y:405,deckY:-19,groundY:21,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:142,padW:130,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1000,y:640,deckY:-7,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:142,padW:130,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1160,y:695,deckY:-7,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:142,padW:130,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:785,y:760,deckY:-7,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:142,padW:130,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:965,y:785,deckY:-7,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:142,padW:130,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1135,y:840,deckY:-7,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:142,padW:130,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:800,y:910,deckY:-7,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:142,padW:130,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:970,y:935,deckY:-7,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:142,padW:130,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
    ]},
  20:{name:'Premium galeri',area:700,rows:[4,4,4,4,4],serviceRows:2,material:'stone',rooms:['stock','office','reception'],
    artwork:'workshop-20.webp',padTheme:'stone',width:2400,height:1800,
    platformAssets:{service:'platforms/lift-20.webp',gallery:'platforms/pad-20.webp'},
    floorPolygons:[
      [[310,835],[970,515],[1380,710],[710,1045]],
      [[690,1150],[1435,795],[1675,935],[1655,1190],[1200,1445]],
    ],
    visualBays:[
      {x:475,y:810,deckY:-20,groundY:22,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:152,padW:138,padH:54,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:653,y:732,deckY:-20,groundY:22,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:152,padW:138,padH:54,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:831,y:654,deckY:-20,groundY:22,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:152,padW:138,padH:54,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1009,y:576,deckY:-20,groundY:22,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:152,padW:138,padH:54,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:620,y:962,deckY:-20,groundY:22,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:152,padW:138,padH:54,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:798,y:884,deckY:-20,groundY:22,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:152,padW:138,padH:54,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:976,y:806,deckY:-20,groundY:22,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:152,padW:138,padH:54,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1154,y:728,deckY:-20,groundY:22,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:152,padW:138,padH:54,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:845,y:1070,deckY:-5,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:152,padW:138,padH:54,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1027,y:984,deckY:-5,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:152,padW:138,padH:54,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1209,y:898,deckY:-5,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:152,padW:138,padH:54,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1391,y:812,deckY:-5,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:152,padW:138,padH:54,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:987,y:1220,deckY:-5,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:152,padW:138,padH:54,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1169,y:1134,deckY:-5,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:152,padW:138,padH:54,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1351,y:1048,deckY:-5,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:152,padW:138,padH:54,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1533,y:962,deckY:-5,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:152,padW:138,padH:54,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1129,y:1370,deckY:-5,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:152,padW:138,padH:54,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1311,y:1284,deckY:-5,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:152,padW:138,padH:54,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1493,y:1198,deckY:-5,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:152,padW:138,padH:54,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1675,y:1112,deckY:-5,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:152,padW:138,padH:54,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
    ]},
  40:{name:'Büyük satış merkezi',area:1400,rows:[6,6,6,6,6,6,4],serviceRows:3,material:'center',
    rooms:['loading','stock','office','office','reception'],
    artwork:'workshop-40.webp',padTheme:'center',width:3200,height:2400,
    platformAssets:{service:'platforms/lift-40.webp',gallery:'platforms/pad-40.webp'},
    floorPolygons:[
      [[480,1265],[1380,810],[1820,1035],[915,1520]],
      [[950,1595],[1845,1130],[2275,1375],[2185,1785],[1720,2095]],
    ],
    visualBays:[
      {x:490,y:1155,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:648,y:1077,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:806,y:999,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:964,y:921,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1122,y:843,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1280,y:765,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:638,y:1295,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:796,y:1217,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:954,y:1139,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1112,y:1061,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1270,y:983,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1428,y:905,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:786,y:1435,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:944,y:1357,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1102,y:1279,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1260,y:1201,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1418,y:1123,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1576,y:1045,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1120,y:1595,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1280,y:1515,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1440,y:1435,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1600,y:1355,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1760,y:1275,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1190,y:1736,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1348,y:1657,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1506,y:1578,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1664,y:1499,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1822,y:1420,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1980,y:1341,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1305,y:1878,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1463,y:1799,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1621,y:1720,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1779,y:1641,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1937,y:1562,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:2095,y:1483,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1620,y:1942,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1778,y:1863,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1936,y:1784,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:2094,y:1705,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:2252,y:1626,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
    ]},
};

const cellX = 214;
const cellY = 212;
const wallHeight = 150;
const projection = (u,v,z=0)=>[(u-v)*.866,(u+v)*.5-z];
const layouts = new Map();

export function garageLayout(capacity) {
  if (layouts.has(capacity)) return layouts.get(capacity);
  const spec = plans[capacity];
  if (!spec) throw new RangeError('Bilinmeyen garaj kapasitesi');
  if (capacity===2) {
    const bays = [
      {index:0,x:588,y:618,zone:'service'}, {index:1,x:1016,y:740,zone:'gallery'},
    ];
    const plan = {...spec,bays,width:1536,height:1024,bikeWidth:374,original:true};
    layouts.set(capacity,plan);
    return plan;
  }
  const columns = Math.max(...spec.rows);
  const rear = spec.material==='center' ? 285 : 235;
  const uSize = columns*cellX+175;
  const vSize = spec.rows.length*cellY+rear+92;
  const pad = 30;
  const shiftX = vSize*.866+pad;
  const shiftY = wallHeight+pad;
  const project = (u,v,z=0)=>{
    const [x,y] = projection(u,v,z);
    return [x+shiftX,y+shiftY];
  };
  const bays = [];
  for (const [row,count] of spec.rows.entries()) {
    for (let col=0;col<count;col++) {
      const u = 123+col*cellX+Math.floor((columns-count)/2)*cellX;
      const v = rear+68+row*cellY+(row>=spec.serviceRows ? 49 : 0);
      const [x,y] = project(u,v,4);
      bays.push({index:bays.length,u,v,x,y,zone:row<spec.serviceRows?'service':'gallery'});
    }
  }
  const roomWidth = (uSize-72)/spec.rooms.length;
  const depth = rear-50;
  const rooms = spec.rooms.map((type,index)=>({
    type,x:36+index*roomWidth,y:25,width:roomWidth,depth,
  }));
  const legacyBays = bays;
  const activeBays = spec.visualBays
    ? bays.map((bay,index)=>({...bay,...spec.visualBays[index]}))
    : bays;
  const plan = {...spec,rooms,bays:activeBays,legacyBays,uSize,vSize,project,wallHeight,rear,
    boundary:rear+20+spec.serviceRows*cellY,
    width:spec.width ?? Math.ceil((uSize+vSize)*.866+2*pad),
    height:spec.height ?? Math.ceil((uSize+vSize)*.5+wallHeight+2*pad+12),
    legacyWidth:Math.ceil((uSize+vSize)*.866+2*pad),
    legacyHeight:Math.ceil((uSize+vSize)*.5+wallHeight+2*pad+12),
    bikeWidth:spec.bikeWidth ?? 163,legacyBikeWidth:163};
  layouts.set(capacity,plan);
  return plan;
}

const service = new Set(['unchecked','inspected','repairing','claiming','internalInspection','internalRepair']);
const absent = new Set(['shipping','rented','riding']);
const bias = bike=>service.has(bike.stage) ? 'service' : bike.stage==='listed' ? 'gallery' : null;

export function garageStock(inventory,capacity) {
  const reserved=inventory.filter(bike=>absent.has(bike.stage));
  return {
    capacity,physical:inventory.length-reserved.length,
    shipping:reserved.filter(bike=>bike.stage==='shipping').length,
    reserved:reserved.length,free:Math.max(0,capacity-inventory.length),
    service:inventory.filter(bike=>service.has(bike.stage)).length,
    ready:inventory.filter(bike=>['ready','listed'].includes(bike.stage) && !bike.faults?.length).length,
  };
}

export function garageParking(plan,inventory) {
  const garage = inventory.filter(bike=>!absent.has(bike.stage)).sort((a,b)=>a.slot-b.slot);
  const free = new Set(plan.bays);
  const reserved = new Set(inventory.filter(bike=>absent.has(bike.stage)).map(bike=>bike.slot));
  for (const bay of plan.bays) if (reserved.has(bay.index)) free.delete(bay);
  const parked = [];
  const waiting = [];
  function assign(bike,bay) {
    free.delete(bay);
    parked.push({bike,bay,zone:bias(bike) ?? bay.zone});
  }
  for (const bike of garage) {
    const own = plan.bays[bike.slot];
    if (free.has(own) && bias(bike)===own.zone) assign(bike,own);
    else waiting.push(bike);
  }
  const flexible = [];
  for (const bike of waiting) {
    const zone = bias(bike);
    const match = zone && [...free].find(bay=>bay.zone===zone);
    if (match) assign(bike,match);
    else flexible.push(bike);
  }
  for (const bike of flexible) {
    const own = plan.bays[bike.slot];
    const bay = free.has(own) ? own : free.values().next().value;
    if (bay) assign(bike,bay);
  }
  return parked.sort((a,b)=>a.bay.y-b.bay.y);
}

export function fitGarage(plan,width,height) {
  return Math.min(width/plan.width,height/plan.height)*.99;
}

export function bikeBounds(plan,bay) {
  const bw = bay.bikeWidth ?? plan.bikeWidth;
  const bx = bay.x + (bay.bikeDx ?? 0);
  const by = bay.y + ((!plan.original && !plan.legacy) ? (bay.deckY ?? 0) + (bay.bikeDy ?? 0) : 0);
  return {left:bx-bw*.55,right:bx+bw*.55,
    top:by-bw*.86,bottom:by+bw*.12};
}

export function garageBikeAt(plan,parking,x,y) {
  for (let i=parking.length-1;i>=0;i--) {
    const {bike,bay} = parking[i];
    if (plan.original) {
      const dx = x-bay.x;
      const dy = y-bay.y;
      const localX = dx*Math.cos(.36)-dy*Math.sin(.36);
      const localY = dx*Math.sin(.36)+dy*Math.cos(.36);
      if (Math.abs(localX)<=plan.bikeWidth*.55 && localY>=-plan.bikeWidth*.82 && localY<=plan.bikeWidth*.12) return bike;
    } else {
      const box = bikeBounds(plan,bay);
      if (x>=box.left && x<=box.right && y>=box.top && y<=box.bottom) return bike;
    }
  }
  return null;
}
