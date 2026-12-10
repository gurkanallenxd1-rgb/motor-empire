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
    floorPolygons:[[[330, 835], [1020, 490], [1360, 685], [665, 1030]], [[680, 1110], [1440, 745], [1695, 905], [1695, 1160], [1200, 1430]]],
    forbiddenPolygons:[[[310, 670], [820, 420], [880, 470], [370, 720]], [[665, 1030], [1365, 685], [1395, 705], [695, 1050]], [[1530, 745], [1880, 955], [1760, 1150], [1705, 910]]],
    visualBays:[
      {x:570,y:816,deckY:-20,groundY:22,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:118,padW:110,padH:42,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:726,y:737,deckY:-20,groundY:22,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:118,padW:110,padH:42,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:882,y:658,deckY:-20,groundY:22,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:118,padW:110,padH:42,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1038,y:579,deckY:-20,groundY:22,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:118,padW:110,padH:42,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:692,y:936,deckY:-20,groundY:22,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:118,padW:110,padH:42,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:848,y:857,deckY:-20,groundY:22,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:118,padW:110,padH:42,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1004,y:778,deckY:-20,groundY:22,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:118,padW:110,padH:42,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1160,y:699,deckY:-20,groundY:22,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:118,padW:110,padH:42,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:910,y:1112,deckY:-5,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:108,padW:104,padH:40,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1042,y:1044,deckY:-5,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:108,padW:104,padH:40,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1174,y:976,deckY:-5,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:108,padW:104,padH:40,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1306,y:908,deckY:-5,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:108,padW:104,padH:40,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1040,y:1222,deckY:-5,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:108,padW:104,padH:40,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1172,y:1154,deckY:-5,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:108,padW:104,padH:40,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1304,y:1086,deckY:-5,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:108,padW:104,padH:40,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1436,y:1018,deckY:-5,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:108,padW:104,padH:40,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1170,y:1332,deckY:-5,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:108,padW:104,padH:40,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1302,y:1264,deckY:-5,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:108,padW:104,padH:40,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1434,y:1196,deckY:-5,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:108,padW:104,padH:40,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1566,y:1128,deckY:-5,groundY:13,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:108,padW:104,padH:40,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
    ]},
  40:{name:'Büyük satış merkezi',area:1400,rows:[6,6,6,6,6,6,4],serviceRows:3,material:'center',
    rooms:['loading','stock','office','office','reception'],
    artwork:'workshop-40.webp',padTheme:'center',width:3200,height:2400,
    platformAssets:{service:'platforms/lift-40.webp',gallery:'platforms/pad-40.webp'},
    floorPolygons:[[[485, 1260], [1415, 795], [1830, 1020], [915, 1510]], [[970, 1570], [1845, 1130], [2360, 1410], [2295, 1785], [1740, 2065]]],
    forbiddenPolygons:[[[420, 1115], [1260, 695], [1330, 745], [490, 1165]], [[915, 1510], [1825, 1030], [1855, 1055], [945, 1535]], [[1890, 1100], [2380, 1100], [2380, 1470], [2020, 1470]], [[150, 1420], [955, 1560], [1740, 2080], [1400, 2350]], [[860, 1300], [1055, 1300], [1055, 1520], [860, 1520]]],
    visualBays:[
      {x:680,y:1205,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:88,padW:84,padH:34,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:804,y:1141,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:88,padW:84,padH:34,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:928,y:1077,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:88,padW:84,padH:34,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1052,y:1013,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:88,padW:84,padH:34,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1176,y:949,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:88,padW:84,padH:34,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1300,y:885,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:88,padW:84,padH:34,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:780,y:1295,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:88,padW:84,padH:34,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:904,y:1231,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:88,padW:84,padH:34,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1028,y:1167,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:88,padW:84,padH:34,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1152,y:1103,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:88,padW:84,padH:34,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1276,y:1039,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:88,padW:84,padH:34,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1400,y:975,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:88,padW:84,padH:34,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1524,y:911,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:88,padW:84,padH:34,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1135,y:1280,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:88,padW:84,padH:34,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1259,y:1216,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:88,padW:84,padH:34,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1383,y:1152,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:88,padW:84,padH:34,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1507,y:1088,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:88,padW:84,padH:34,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1631,y:1024,deckY:-18,groundY:20,bikeDx:2,bikeDy:-2,angle:-0.23,bikeWidth:88,padW:84,padH:34,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1155,y:1595,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:96,padW:90,padH:36,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1264,y:1539,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:96,padW:90,padH:36,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1373,y:1483,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:96,padW:90,padH:36,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1482,y:1427,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:96,padW:90,padH:36,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1305,y:1698,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:96,padW:90,padH:36,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1414,y:1642,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:96,padW:90,padH:36,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1523,y:1586,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:96,padW:90,padH:36,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1632,y:1530,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:96,padW:90,padH:36,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1741,y:1474,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:96,padW:90,padH:36,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1850,y:1418,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:96,padW:90,padH:36,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1465,y:1805,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:96,padW:90,padH:36,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1574,y:1749,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:96,padW:90,padH:36,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1683,y:1693,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:96,padW:90,padH:36,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1792,y:1637,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:96,padW:90,padH:36,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1901,y:1581,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:96,padW:90,padH:36,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1615,y:1905,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:96,padW:90,padH:36,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1724,y:1849,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:96,padW:90,padH:36,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1833,y:1793,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:96,padW:90,padH:36,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:1942,y:1737,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:96,padW:90,padH:36,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:2051,y:1681,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:96,padW:90,padH:36,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:2160,y:1625,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:96,padW:90,padH:36,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
      {x:2269,y:1569,deckY:-5,groundY:11,bikeDx:0,bikeDy:-2,angle:-0.23,bikeWidth:96,padW:90,padH:36,padAngle:-0.26,wheelRear:[-0.25,0.014],wheelFront:[0.26,0.020]},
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


export function platformPolygon(bay) {
  const hw = (bay.padW ?? 144) * 0.5;
  const hh = (bay.padH ?? 56) * 0.5;
  const angle = bay.padAngle ?? -0.26;
  const cy = bay.y + (bay.groundY ?? (bay.zone === 'service' ? 20 : 11));
  const uMin = -hw * (bay.zone === 'service' ? 1.40 : 1.06);
  const uMax = hw * 1.06;
  const vMin = -hh * 1.05;
  const vMax = hh * 1.05;
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const pt = (u, v) => [bay.x + u * ca - v * sa, cy + u * sa + v * ca];
  return [pt(uMin, vMin), pt(uMax, vMin), pt(uMax, vMax), pt(uMin, vMax)];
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
