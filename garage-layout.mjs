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
      {x:480,y:815,deckY:-20,groundY:22,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:656,y:737,deckY:-20,groundY:22,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:832,y:659,deckY:-20,groundY:22,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1008,y:581,deckY:-20,groundY:22,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:625,y:957,deckY:-20,groundY:22,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:801,y:879,deckY:-20,groundY:22,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:977,y:801,deckY:-20,groundY:22,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1153,y:723,deckY:-20,groundY:22,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:860,y:1065,deckY:-6,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1040,y:979,deckY:-6,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1220,y:893,deckY:-6,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1400,y:807,deckY:-6,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1005,y:1205,deckY:-6,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1185,y:1119,deckY:-6,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1365,y:1033,deckY:-6,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1545,y:947,deckY:-6,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1150,y:1345,deckY:-6,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1330,y:1259,deckY:-6,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1510,y:1173,deckY:-6,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1690,y:1087,deckY:-6,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:140,padW:128,padH:50,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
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
      {x:525,y:1180,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:669,y:1108,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:813,y:1036,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:957,y:964,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1101,y:892,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1245,y:820,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:667,y:1304,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:811,y:1232,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:955,y:1160,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1099,y:1088,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1243,y:1016,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1387,y:944,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:809,y:1428,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:953,y:1356,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1097,y:1284,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1241,y:1212,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1385,y:1140,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1529,y:1068,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1120,y:1595,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1264,y:1521,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1408,y:1447,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1552,y:1373,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1696,y:1299,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1215,y:1720,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1359,y:1646,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1503,y:1572,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1647,y:1498,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1791,y:1424,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1340,y:1845,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1482,y:1772,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1624,y:1699,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1766,y:1626,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1908,y:1553,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:2050,y:1480,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1500,y:1970,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1642,y:1897,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1784,y:1824,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1926,y:1751,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:2068,y:1678,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:2210,y:1605,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:120,padW:112,padH:44,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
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
