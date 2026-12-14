// A wave starts on crossing its marker after the previous group falls.
// Each entry gives an offset from that marker and a foot depth. Negative
// offsets are pursuers. The checkpoint is always on the player's side.
export const LEVELS = [
  {
    name:"Neon District", boss:"SIREN", exit:1650, weakness:"counter",
    patterns:[["rush","sweep"], ["spin","rush","flurry"]],
    waves:[
      [96, ["punk",149,198], ["punk",235,166]],
      [425, ["runner",181,234], ["punk",-125,185], ["punk",245,160]],
      [856, ["carrier",193,162], ["runner",-166,234], ["guard",117,198]],
      [1320, ["boss",198,197]]
    ],
    items:[
      ["sign",53,156], ["bottle",169,231], ["barrel",330,227,"food"],
      ["tape",384,153], ["bench",565,199,"club"], ["crate",755,175],
      ["shield",827,239], ["sign",998,152,"bottle"], ["tape",1124,238],
      ["food",1252,172], ["barrel",1425,229,"pipe"]
    ],
    // Center, width, depth, cycle length, phase offset. Belts carry a direction.
    zones:[["spark",495,161,112,25,158,76],["spark",975,222,96,33,139,21]]
  },
  {
    name:"The Underground", boss:"SWITCH", exit:1920, weakness:"launcher",
    patterns:[["sweep","charge"], ["charge","dive","sweep"]],
    waves:[
      [96, ["runner",173,152], ["carrier",241,228], ["punk",116,201]],
      [445, ["grappler",-125,169], ["guard",142,220]],
      [763, ["runner",-195,233], ["runner",165,157], ["acrobat",220,202]],
      [1180, ["brute",172,192], ["punk",-151,209], ["guard",101,163]],
      [1600, ["boss",225,152], ["runner",-149,217]]
    ],
    items:[
      ["pipe",151,157], ["bench",291,198,"food"], ["tape",425,239],
      ["sign",585,156,"shield"], ["bottle",786,218], ["bench",962,235,"club"],
      ["crate",1102,179], ["tape",1310,152], ["food",1507,236], ["bench",1695,216,"bottle"]
    ],
    zones:[["rail",405,235,235,20,188,36],["rail",845,235,355,20,188,98],
      ["rail",1298,235,358,20,188,160],["rail",1718,235,318,20,188,20]]
  },
  {
    name:"Dockside Syndicate", boss:"KEEL", exit:2090, weakness:"air",
    patterns:[["slam","clinch"], ["quake","charge","clinch"]],
    waves:[
      [96, ["brute",176,184], ["grappler",237,228]],
      [488, ["carrier",-177,191], ["punk",112,228], ["carrier",160,155]],
      [910, ["grappler",-124,233], ["brute",137,206], ["runner",-172,159]],
      [1278, ["acrobat",211,196], ["punk",-120,173], ["brute",169,239], ["runner",120,164]],
      [1750, ["boss",180,204], ["carrier",-200,164]]
    ],
    items:[
      ["crate",152,206], ["crate",222,236], ["barrel",391,169,"shield"],
      ["tape",628,155], ["crate",727,217], ["barrel",865,181,"food"],
      ["club",1066,230], ["crate",1164,178], ["barrel",1294,240,"pipe"],
      ["tape",1475,239], ["food",1554,176], ["crate",1762,151], ["crate",1921,236]
    ],
    zones:[["hook",366,196,92,53,139,40],["hook",689,177,81,54,151,68],
      ["hook",1100,218,123,50,175,132],["hook",1482,222,84,48,149,91],
      ["hook",1846,165,133,32,141,110]]
  },
  {
    name:"The Night Market", boss:"SILK", exit:1960, weakness:"juggle",
    patterns:[["vault","flurry"], ["dive","spin","vault"]],
    waves:[
      [96, ["guard",107,199], ["acrobat",202,151], ["runner",255,236]],
      [415, ["runner",153,219], ["runner",-188,167], ["acrobat",-122,226]],
      [800, ["elite",123,155], ["elite",176,214], ["grappler",-122,198]],
      [1128, ["guard",-172,229], ["carrier",192,227], ["acrobat",120,165], ["punk",-119,167]],
      [1620, ["boss",175,156], ["acrobat",-149,237]]
    ],
    items:[
      ["bottle",175,234], ["stall",311,177,"food"], ["stall",450,232,"club"],
      ["tape",534,238], ["stall",654,165,"bottle"], ["sign",718,227,"shield"],
      ["crate",885,222], ["stall",991,180,"food"], ["stall",1126,236,"pipe"],
      ["stall",1274,193,"bottle"], ["tape",1369,155], ["food",1488,216],
      ["stall",1660,227,"club"], ["stall",1842,161,"shield"]
    ],
    zones:[["steam",506,217,82,46,129,59],["steam",791,167,69,42,114,44],
      ["steam",1180,194,116,42,168,65],["steam",1732,212,72,51,131,11]]
  },
  {
    name:"Industrial Inferno", boss:"CASTER", exit:2230, weakness:"throw",
    patterns:[["quake","slash"], ["charge","quake","spin"]],
    waves:[
      [96, ["carrier",131,234], ["grappler",181,161], ["brute",244,202]],
      [460, ["brute",-175,173], ["guard",120,229], ["runner",224,150]],
      [811, ["elite",177,195], ["acrobat",-122,236], ["carrier",119,156]],
      [1194, ["grappler",-189,179], ["guard",-129,221], ["brute",148,165], ["carrier",188,227]],
      [1517, ["elite",154,189], ["elite",-157,227], ["acrobat",205,239]],
      [1885, ["boss",196,208], ["guard",-156,156]]
    ],
    items:[
      ["club",184,161], ["barrel",306,225,"food"], ["crate",501,180], ["tape",643,153],
      ["pipe",732,218], ["barrel",922,158,"shield"], ["food",1105,237], ["crate",1240,162],
      ["barrel",1422,205,"club"], ["tape",1699,237], ["food",1796,155], ["crate",1995,233]
    ],
    zones:[["belt",405,218,398,41,-1],["fire",572,175,90,43,140,87],
      ["belt",965,165,489,32,1],["fire",1115,164,80,36,153,50],
      ["belt",1487,218,381,42,-1],["fire",1654,192,90,44,129,26],
      ["fire",1932,227,119,34,160,0],["fire",2055,171,119,40,160,80]]
  },
  {
    name:"The Citadel", boss:"REGENT", exit:2340, weakness:"rear",
    patterns:[["flurry","dive","slam"], ["spin","charge","quake","flurry"]],
    waves:[
      [96, ["elite",136,177], ["elite",202,226], ["guard",246,200]],
      [405, ["guard",-136,160], ["grappler",105,231], ["acrobat",213,187], ["runner",-181,211]],
      [813, ["brute",141,197], ["elite",-165,156], ["carrier",237,225]],
      [1202, ["elite",122,158], ["acrobat",180,238], ["elite",-118,229], ["guard",-181,162]],
      [1594, ["grappler",145,164], ["brute",-178,193], ["carrier",122,224], ["acrobat",-124,235]],
      [1994, ["boss",183,191], ["elite",-160,158], ["elite",126,232]]
    ],
    items:[
      ["pipe",168,227], ["bench",316,161,"shield"], ["tape",514,237], ["sign",574,194,"club"],
      ["food",737,165], ["bench",992,222,"bottle"], ["crate",1132,188], ["sign",1300,159,"food"],
      ["tape",1488,153], ["bench",1683,217,"shield"], ["food",1881,223], ["crate",2106,160]
    ],
    zones:[["laser",536,218,62,52,144,62],["laser",603,171,62,48,144,10],
      ["laser",979,193,79,88,166,22],["laser",1394,169,128,45,138,57],
      ["laser",1734,214,106,48,161,35],["laser",2137,195,65,85,147,83]]
  }
];
