// Top-left rectangles. Coordinates in this file are authored in pixels.
export const U=16, GROUND=222;
export const B=Object.freeze({fire:1,jump:2,crouch:4,dash:8,swap:16,boost:32,next:64});
export const box=(id,kind,x,y,w,h)=>({id,kind,x:x*U,y:y*U,w:w*U,h:h*U});
export const centre=a=>[a.x+a.w/2,a.y+a.h/2];

// Each stage has a low demolition lane and optional high routes. A motor
// powers the next tagged hazard bank. A bridge can collapse into the lane.
export const LEVELS=[
  {
    name:"Scrap Frontier",width:2610,boss:"crusher",title:"Rakejaw",hp:168,
    brief:"Free the crane yards. Break the motors to cut the arc fields.",
    cores:[[490,106],[1680,94]],
    decks:[[230,169,260],[420,116,200],[740,149,136],[1150,164,180],[1400,164,208],[1580,104,210],[1830,151,198]],
    machines:[["lift",880,200,104,96],["shuttle",1210,111,90,166]],
    objects:{crate:[178,553,1340,2020],glass:[348,1450],panel:[830],barricade:[1904],
      barrel:[253,308,630,686,734,1212,1550,1814],motor:[780,1620],bridge:[[622,116,118],[1740,164,92]]},
    hazards:[["arc",990,56,0],["arc",1730,56,1]],
    foes:{roller:[444,991,1654],sentry:[659,1378,1993],drone:[[526,119],[1100,145],[1800,94]],atlas:[1165]}
  },
  {
    name:"Armoured Highway",width:3020,boss:"convoy",title:"Blacktop Express",hp:208,
    brief:"Ride the freight skiffs past the live rails. Uncouple the train.",
    cores:[[684,89],[1970,115]],
    decks:[[240,161,160],[404,144,175],[601,99,180],[987,155,197],[1444,153,168],
      [1670,168,182],[1900,125,190],[2180,113,100],[2280,165,223]],
    machines:[["shuttle",100,140,96,124],["shuttle",792,118,118,176],["lift",1220,216,142,128],
      ["shuttle",1618,104,112,150],["shuttle",2300,115,95,142]],
    objects:{crate:[300,1434,2344],glass:[923,2120],panel:[372,846,1810,2424],barricade:[1318],
      barrel:[425,487,544,780,1044,1098,1154,1560,1920,1980,2160],motor:[620,[1520,106],2250],
      bridge:[[522,176,81],[1300,133,122],[2090,125,83]]},
    hazards:[["arc",493,90,-1],["press",954,40,0],["arc",1370,50,-1],["arc",1710,89,1],["press",2372,46,2]],
    foes:{roller:[460,711,1121,1493,2296],sentry:[885,1946],drone:[[409,96],[1175,106],[1800,78],[2194,132]],atlas:[1271,2448]}
  },
  {
    name:"The Foundry",width:3250,boss:"kiln",title:"Furnace Choir",hp:256,
    brief:"Vent the casting line. Barrel chains tear through metal.",
    cores:[[782,102],[2324,91]],
    decks:[[180,144,220],[480,166,254],[716,112,152],[1000,172,117],[1225,151,218],
      [1640,140,180],[2040,154,195],[2222,101,202],[2520,155,170]],
    machines:[["lift",406,213,86,90],["shuttle",1064,109,110,159],["lift",1880,217,126,121],["lift",2450,195,90,106]],
    objects:{crate:[312,1098,1823,2646],glass:[602,1498,2082],panel:[454,960,1144,2374],barricade:[822,1674,2474],
      barrel:[215,268,512,566,649,701,753,900,1292,1346,1400,1586,1740,1914,2188,2242,2296,2580],motor:[375,1444,[2126,107]],
      bridge:[[870,112,105],[1445,140,180],[2410,140,102]]},
    hazards:[["lava",488,112,0],["press",1010,65,-1],["lava",1521,120,1],["press",1980,64,-1],["lava",2213,121,2]],
    foes:{roller:[340,930,1369,1851,2265],sentry:[485,1012,1530,2319,2619],drone:[[731,72],[1625,112],[2070,122]],atlas:[1186,2012,2674]}
  },
  {
    name:"Storm Citadel",width:3060,boss:"dynamo",title:"Cloud Harvester",hp:286,
    brief:"Ascend the storm towers. Cut the relays below their lightning rods.",
    cores:[[580,83],[1910,72]],
    decks:[[205,170,128],[346,146,165],[510,93,184],[753,155,128],[1090,150,210],[1470,156,130],
      [1650,146,170],[1816,82,208],[2070,138,196],[2360,162,173]],
    machines:[["lift",390,216,91,126],["lift",944,217,100,155],["shuttle",1220,92,115,220],
      ["lift",1743,204,96,116],["shuttle",2130,89,115,201]],
    objects:{crate:[189,1320,2412],glass:[280,729,1160,1950,2290],panel:[454,891,2094],barricade:[1446,2486],
      barrel:[356,410,562,618,829,964,1246,1534,1594,1680,1868,2020,2220,2354],motor:[515,[1060,103],1740,[2150,91]],
      bridge:[[692,93,116],[1280,130,164],[1980,147,90]]},
    hazards:[["arc",660,60,0],["arc",946,60,-1],["arc",1224,72,1],["arc",1624,72,-1],["arc",1830,72,2],["arc",2310,70,3]],
    foes:{roller:[379,1070,1480,2377],sentry:[591,1293,1567,2043],drone:[[470,127],[811,95],[998,89],[1396,89],[1860,124],[2232,104],[2490,91]],atlas:[915,1633,2520]}
  },
  {
    name:"War Factory",width:3440,boss:"forge",title:"Mother Mill",hp:314,
    brief:"Jam the assembly presses. Distract the armoured sentinels from above.",
    cores:[[924,90],[2510,108]],
    decks:[[286,170,182],[576,149,252],[804,100,231],[1230,152,140],[1540,165,231],[1960,136,218],
      [2200,154,180],[2424,118,191],[2730,166,130]],
    machines:[["shuttle",352,120,98,230],["lift",1100,215,115,118],["lift",1800,193,140,121],["shuttle",2570,84,105,220]],
    objects:{crate:[222,974,1720,2233,2850],glass:[328,1182,2392],panel:[460,808,1042,1422,1822,2322,2670],barricade:[678,1566,2040,2756],
      barrel:[262,394,524,578,634,924,1106,1288,1342,1492,1654,1764,1922,1980,2124,2180,2494,2550,2604,2814],
      motor:[[858,102],1226,[1874,91],2438],bridge:[[1042,100,112],[1770,138,185],[2600,148,126]]},
    hazards:[["press",588,70,-1],["press",1004,52,0],["press",1360,60,1],["press",1764,52,-1],["press",2110,61,2],["press",2570,65,3]],
    foes:{roller:[285,607,1066,1446,1847,2411],sentry:[417,947,1311,1622,2206,2878],drone:[[694,91],[1118,140],[1910,96],[2370,110]],atlas:[347,1129,1515,2074,2694,2910]}
  },
  {
    name:"Steel Tempest",width:3740,boss:"tempest",title:"Eye of the Engine",hp:410,
    brief:"Break the weather engine. Its shell closes between phases.",
    cores:[[810,82],[2780,88]],
    decks:[[258,158,174],[462,135,160],[676,156,96],[712,92,197],[954,164,142],[1256,146,178],[1610,155,228],[2032,165,132],
      [2330,136,162],[2516,164,210],[2708,98,190],[3010,157,192]],
    machines:[["shuttle",510,84,122,190],["lift",1112,214,93,148],["shuttle",1720,98,109,196],
      ["lift",2180,218,145,126],["lift",2924,201,112,115]],
    objects:{crate:[154,1040,1678,2450,3160],glass:[366,744,1180,1528,2066,2722],panel:[318,678,902,1446,1878,2360,2840],
      barricade:[464,1250,1722,2210,3056],barrel:[201,259,412,531,588,844,956,1102,1312,1370,1628,1812,1940,1997,2120,2290,2516,2570,2630,2782,2930,2990,3110],
      motor:[[626,91],800,[1578,98],2160,[2676,117],3240],bridge:[[620,138,94],[1430,145,164],[1838,156,180],[2890,158,103]]},
    hazards:[["arc",264,55,-1],["lava",742,90,0],["press",970,61,1],["arc",1424,84,-1],["lava",1760,96,2],
      ["press",2068,56,-1],["arc",2268,76,3],["lava",2760,134,4],["press",3290,58,5]],
    foes:{roller:[291,560,1075,1393,2030,2263,2900],sentry:[773,998,1551,1913,2478,2810,3274],
      drone:[[340,89],[745,121],[1302,113],[1700,84],[2160,95],[2470,123],[3002,119]],atlas:[1133,1481,1765,2313,2403,3188]}
  }
];

const materials={
  crate:[26,29,12],glass:[12,62,6],panel:[22,50,24],barrel:[21,31,6],
  motor:[32,47,36],barricade:[32,68,42],bridge:[0,10,12]
};
export function obstacle(id,kind,x,y,width) {
  const [w,h,hp]=materials[kind];
  return {...box(id,kind,x,y??GROUND-h,width??w,h),hp,maxHp:hp,broken:false,flash:0};
}

const chassis={roller:[25,24,12],sentry:[25,40,22],drone:[32,22,12],atlas:[45,59,58]};
export function enemy(id,kind,x,y,hp) {
  const boss=!chassis[kind];
  const [w,h,health]=chassis[kind]??[kind==="convoy"?125:98,kind==="tempest"?133:99,hp];
  const a=box(id,kind,x,y??GROUND-h,w,h);
  return {...a,boss,hp:health,maxHp:health,homeX:a.x,homeY:a.y,active:false,
    phase:1,cycle:0,age:0,windup:0,ax:-1,ay:0,tx:-U,ty:0,flash:0,face:-1,guard:false,vx:0,vy:0,rest:28};
}

export function layout(n,visit,survival) {
  const spec=LEVELS[n], width=survival?480:spec.width;
  const prefix="v"+visit+"-", objects=[], enemies=[], items=[], hazards=[], machines=[];
  const solids=[box(prefix+"ground","floor",0,GROUND,width,270-GROUND)];
  const gate={...box(prefix+"gate","gate",width-39,144,36,78),open:false};
  const bossId=prefix+spec.boss;
  if (survival) {
    solids.push(box(prefix+"loft","deck",130,146,167,11));
    items.push({...box(prefix+"cell","fuel",210,125,18,18),taken:false});
  } else {
    for (const [kind,rows] of Object.entries(spec.objects)) for (const entry of rows) {
      objects.push(obstacle(prefix+kind+objects.length,kind,...(Array.isArray(entry)?entry:[entry])));
    }
    for (const [x,y,w] of spec.decks) solids.push(box(prefix+"deck"+solids.length,"deck",x,y,w,11));
    for (const [kind,x,y,w,travel] of spec.machines) {
      machines.push({...box(prefix+"lift"+machines.length,kind,x,y,w,10),homeX:x*U,homeY:y*U,travel:travel*U,vx:0,vy:0});
    }
    const motors=objects.filter(o=>o.kind==="motor");
    for (const [kind,x,w,i] of spec.hazards) {
      const h=kind==="press"?80:kind==="arc"?38:14;
      hazards.push({...box(prefix+"field"+hazards.length,kind,x,GROUND-h,w,h),motor:motors[i]?.id??null,
        active:false,warning:false,offset:hazards.length*43,disabled:false});
    }
    for (const [kind,rows] of Object.entries(spec.foes)) for (const entry of rows) {
      enemies.push(enemy(prefix+kind+enemies.length,kind,...(Array.isArray(entry)?entry:[entry])));
    }
    for (const [x,y] of spec.cores) items.push({...box(prefix+"core"+items.length,"core",x-9,y-8,18,18),taken:false});
    enemies.push(enemy(bossId,spec.boss,width-193,null,spec.hp));
  }
  return {solids,objects,items,machines,hazards,enemies,width:width*U,height:270*U,gate,bossId};
}
