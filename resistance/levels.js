// Retain the original three streets as the lower routes. Each gains a
// second skyline, new defence positions and an eastern extension.
import {LEVELS as streets, GROUND as oldFloor} from "../iron/levels.js";
export const GROUND = 420;
const dy = GROUND-oldFloor;
function street(n) {
  const source = streets[n];
  return {
    platforms: source.platforms.map(([x,y,w,h])=>[x,y+dy,w,h]),
    // Clear a safe foothold at the two new ladder bases.
    hazards: source.hazards.map(([x,y,w,h])=>[x===650?586:x===2530?2486:x,y+dy,w,h]),
    enemies: source.enemies.map(([kind,x,y,d=0])=>[kind,x,y+dy,d,Number(n===0 && x===222)]),
    checkpoint: source.checkpoint
  };
}

// [machine, left, feet, patrol, key carrier]. Vertical coordinates are
// in pixels. A service lift starts at floor level and travels to the
// named deck. The opposing ladder provides an independent route back.
function stage({name,theme,width,streetIndex,checkpoint,cells,bridges,heat=[],enemies,crates,barricades,exitY=GROUND}) {
  const l = streetIndex === undefined
    ? {platforms:[],hazards:[],enemies:[],checkpoint} : street(streetIndex);
  Object.assign(l,{name,theme,width,height:462,exit:width-60,exitY,crates,barricades,lifts:[],ladders:[]});
  for (const [x,y,w] of bridges) l.platforms.push([x,y,w,10]);
  for (const [x,w] of heat) l.hazards.push([x,GROUND-8,w,8]);
  l.enemies.push(...enemies);
  // Authored route junctions. Some are approached from the east, requiring
  // a retreat along the upper deck. Both approaches can be reversed.
  for (const [target,x,y,side] of cells) {
    l.ladders.push([x-10,y,20,GROUND-y]);
    const left = side > 0 ? x-26 : x-204;
    l.platforms.push([left,y,230,10]);
    l.lifts.push([side > 0 ? x+218 : x-280, GROUND, 62, 10, GROUND-y]);
    const w = target==="prisoner" ? 28 : 14;
    l[target] = [x+94*side-w/2,y-(target==="prisoner" ? 32 : 18)];
  }
  if (exitY < GROUND) {
    const x = l.exit-250;
    l.ladders.push([x-10,exitY,20,GROUND-exitY]);
    l.platforms.push([x-28,exitY,330,10]);
    l.lifts.push([x-108,GROUND,66,10,GROUND-exitY]);
    l.platforms.push([x+74,exitY+110,122,10]);
  }
  l.enemies.sort((a,b)=>a[1]-b[1]);
  for (const a of Object.values(l)) if (Array.isArray(a)) {
    a.forEach(v=>{ if (Array.isArray(v)) Object.freeze(v); });
    Object.freeze(a);
  }
  return Object.freeze(l);
}

export const LEVELS = Object.freeze([
  stage({
    name:"Copper Quay", theme:0, width:3420, streetIndex:0,
    // The harbour crane leads to the first cell. Lower rails bypass
    // the dock office, while an elevated truss crosses the container yard.
    cells:[["prisoner",286,220,1],["secret",1970,172,1]],
    bridges:[[490,274,188],[692,221,114],[831,170,190],[963,264,126],
      [1594,282,210],[1690,223,133],[1828,172,156],[2250,210,164],
      [2746,366,202],[2972,323,162],[3128,275,106]],
    enemies:[["sentry",594,274],["walker",837,170,116,1],["hopper",1164,420,72],
      ["drone",1830,205,89],["walker",2210,420,36,1],["kite",2784,290,70],
      ["walker",2950,420,82,1],["sentry",3108,323],["hopper",3208,420,50]],
    heat:[[2898,52]],
    barricades:[742,1673,3110],
    crates:[[160,"key"],[402,"ammo"],[923,"health"],[1090,"key"],[1496,"key"],
      [1816,"ammo"],[2010,"health"],[2370,"health"],[2700,"shield"],[3070,"ammo"]]
  }),
  stage({
    name:"Breakwater Nine", theme:0, width:3680, checkpoint:1744, exitY:142,
    cells:[["secret",924,156,-1],["prisoner",2104,232,1]],
    bridges:[[206,373,196],[360,322,138],[536,264,147],[542,203,150],
      [956,205,196],[1080,254,178],[1202,309,162],[1315,363,84],
      [1820,368,126],[1905,316,108],[1980,264,106],[2120,348,131],
      [2390,188,173],[2566,240,214],[2723,292,106],[2801,350,104],
      [3150,372,175],[3174,310,110]],
    heat:[[410,62],[645,82],[1030,67],[1340,91],[1860,55],[2210,86],[2703,88],[3120,63]],
    enemies:[["sentry",242,420],["walker",308,373,54],["kite",476,286,94],
      ["walker",560,420,54,1],["sentry",615,203],["drone",766,274,132],
      ["hopper",782,420,102],["sentry",992,420],["walker",1096,254,120,1],
      ["kite",1260,270,114],["crusher",1610,420],["sentry",1896,368],
      ["walker",2004,420,46,1],["drone",2246,178,108],["hopper",2292,420,68],
      ["sentry",2488,420],["walker",2588,240,128],["kite",2728,202,62],
      ["warden",2984,380],["hopper",3188,420,58],["drone",3272,292,54],
      ["sentry",3504,252],["walker",3474,142,74,1],["sentry",3576,142]],
    barricades:[1136,2390,3386],
    crates:[[142,"key"],[365,"ammo"],[746,"health"],[963,"ammo"],[1306,"health"],
      [1824,"boost"],[2134,"boost"],[2520,"health"],[2810,"shield"],[3090,"ammo"],[3430,"health"]]
  }),
  stage({
    name:"Frostline Relay", theme:1, width:3920, streetIndex:1,
    cells:[["prisoner",702,144,-1],["secret",2288,106,-1]],
    bridges:[[152,257,198],[334,198,154],[740,190,94],[836,233,205],
      [983,190,105],[1206,240,135],[1720,229,155],[1866,176,143],
      [1972,128,104],[2310,206,126],[2452,250,190],[3200,355,212],[3390,301,155]],
    heat:[[3284,62]],
    enemies:[["hopper",200,420,30,1],["walker",342,198,84],["drone",954,152,134],
      ["sentry",1854,229],["kite",2396,161,80],["walker",2544,250,70,1],
      ["sentry",3258,355],["hopper",3360,420,42],["oracle",3680,378]],
    barricades:[924,2638,3490],
    crates:[[121,"key"],[530,"health"],[749,"ammo"],[1160,"health"],
      [1276,"boost"],[1680,"key"],[2011,"ammo"],[2234,"health"],[2530,"ammo"],
      [2790,"shield"],[3196,"health"],[3434,"boost"]]
  }),
  stage({
    name:"Glass Summit", theme:1, width:3980, checkpoint:1990, exitY:94,
    cells:[["secret",556,94,1],["prisoner",2710,160,-1]],
    bridges:[[154,368,136],[256,312,170],[372,254,164],[312,196,136],
      [448,146,136],[844,137,194],[983,190,172],[1134,242,142],
      [1230,299,134],[1350,351,153],[2100,363,158],[2170,318,86],
      [2254,262,186],[2372,212,111],[2824,210,118],[2920,264,115],
      [3048,319,116],[3280,365,90],[3360,315,230],[3416,255,126]],
    heat:[[314,52],[572,61],[840,82],[1047,81],[1394,94],[2130,76],
      [2448,59],[2590,66],[2880,73],[3140,68],[3500,70]],
    enemies:[["walker",210,420,88],["drone",306,238,118],["hopper",466,420,74,1],
      ["sentry",694,420],["walker",866,137,56],["kite",964,254,126],
      ["sentry",1107,190],["walker",1180,420,56],["sentry",1276,299],
      ["hopper",1476,420,42],["warden",1800,380],["sentry",2080,420],
      ["drone",2252,199,137],["walker",2356,420,56,1],["sentry",2420,212],
      ["hopper",2530,420,55],["kite",2796,186,42],["sentry",2972,420],
      ["oracle",3356,378],["drone",3614,302,82],["sentry",3796,204],
      ["kite",3826,106,55],["sentry",3880,94]],
    barricades:[660,1542,2808],
    crates:[[146,"key"],[384,"ammo"],[756,"health"],[1152,"ammo"],[1320,"health"],
      [1582,"shield"],[2032,"key"],[2306,"health"],[2754,"ammo"],[3020,"health"],
      [3220,"boost"],[3460,"health"]]
  }),
  stage({
    name:"Eclipse Foundry", theme:2, width:4300, streetIndex:2,
    cells:[["prisoner",745,162,1],["secret",2584,121,1]],
    bridges:[[383,259,174],[504,209,128],[966,215,179],[1102,155,86],
      [1150,97,188],[1290,213,130],[1970,264,192],[2116,210,136],
      [2230,176,232],[2402,122,176],[2888,176,186],[3000,231,186],
      [3580,365,112],[3726,314,172],[3922,360,110]],
    heat:[[3652,72],[3910,74]],
    enemies:[["walker",532,209,60,1],["kite",1036,142,140],["sentry",1332,213],
      ["walker",2214,420,42,1],["sentry",2362,176],["kite",2852,213,95],
      ["hopper",3764,420,54],["sentry",3874,314],["crusher",4096,420]],
    barricades:[790,1544,2426,3842],
    crates:[[126,"key"],[448,"ammo"],[655,"health"],[1114,"shield"],
      [1252,"key"],[1440,"health"],[1870,"boost"],[2102,"health"],[2372,"ammo"],
      [2610,"health"],[2962,"health"],[3080,"boost"],[3522,"shield"],[3998,"health"]]
  }),
  stage({
    name:"Furnace Spine", theme:2, width:4140, checkpoint:2046, exitY:128,
    cells:[["secret",1090,184,-1],["prisoner",2296,86,1]],
    bridges:[[190,366,193],[356,314,120],[448,250,123],[582,202,180],
      [743,150,156],[1166,233,212],[1270,290,162],[1460,342,202],
      [1880,361,172],[2054,303,130],[2140,248,127],[2022,195,112],
      [2164,141,120],[2606,142,147],[2709,197,236],[2886,258,178],
      [3054,306,146],[3176,364,187],[3562,367,238],[3610,311,134]],
    heat:[[214,50],[535,86],[810,74],[1020,54],[1230,64],[1512,85],
      [1928,61],[2160,69],[2470,72],[2852,80],[3160,55],[3542,90]],
    enemies:[["hopper",275,420,66],["sentry",420,314],["walker",516,420,72,1],
      ["kite",674,222,74],["sentry",934,420],["sentry",1222,233],
      ["drone",1288,292,100],["walker",1384,420,68,1],["crusher",1760,420],
      ["walker",1980,420,32],["drone",2042,165,76],["sentry",2236,141],
      ["sentry",2306,420],["hopper",2608,420,70],["walker",2786,197,64,1],
      ["warden",2864,380],["sentry",3008,420],["kite",3054,222,72],
      ["crusher",3408,420],["drone",3726,284,66],["sentry",3960,238],
      ["hopper",3978,128,58]],
    barricades:[627,1332,2436,3060],
    crates:[[138,"key"],[365,"ammo"],[722,"health"],[1148,"ammo"],[1476,"health"],
      [1606,"boost"],[1898,"shield"],[2082,"key"],[2356,"health"],[2702,"boost"],
      [2980,"health"],[3238,"shield"],[3652,"health"]]
  }),
  stage({
    name:"Crown of Ash", theme:2, width:4520, checkpoint:2220, exitY:84,
    cells:[["prisoner",438,116,1],["secret",3072,88,-1]],
    bridges:[[156,365,136],[218,314,202],[282,260,104],[218,206,142],
      [322,164,108],[768,170,168],[912,218,102],[1004,274,198],
      [1178,324,106],[1660,359,164],[1760,300,170],[1902,248,92],
      [2032,200,182],[2254,164,134],[2344,222,138],[2420,276,136],
      [2570,326,184],[2646,142,136],[3206,145,169],[3302,196,168],
      [3414,253,146],[3542,308,110],[3644,366,142],[3892,364,98],
      [3980,312,122],[4144,254,91]],
    heat:[[290,55],[573,64],[754,80],[1060,92],[1236,67],[1694,52],
      [1930,76],[2298,81],[2470,81],[2700,52],[2894,80],[3210,75],
      [3430,67],[3650,61],[4026,69]],
    enemies:[["walker",190,420,72],["kite",322,266,91],["sentry",350,314],
      ["hopper",502,420,68,1],["sentry",784,170],["walker",880,420,90],
      ["drone",1006,187,129],["sentry",1192,420],["crusher",1478,420],
      ["sentry",1700,359],["kite",1910,202,98],["walker",2032,420,59,1],
      ["hopper",2252,420,30],["sentry",2326,164],["drone",2500,226,106],
      ["sentry",2602,420],["oracle",2756,378],["walker",2936,420,54],
      ["sentry",3260,145],["kite",3360,252,114],["drone",3570,172,82],
      ["boss",3860,420],["sentry",4022,312],["drone",4180,294,90],
      ["sentry",4330,194],["walker",4328,84,58,1]],
    barricades:[840,1614,2557,3370],
    crates:[[136,"key"],[460,"health"],[710,"ammo"],[1032,"ammo"],[1330,"health"],
      [1570,"boost"],[1838,"health"],[2150,"key"],[2438,"health"],[2674,"shield"],
      [3010,"health"],[3340,"ammo"],[3538,"health"],[3726,"boost"],[3970,"health"]]
  })
]);
