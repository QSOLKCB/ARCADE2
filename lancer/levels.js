// Logical canvas pixels in the score below. Simulation rectangles use U subunits per pixel.
export const W=480,H=270,U=16;
export const B=Object.freeze({fire:1,charge:2,missile:4,module:8,speed:16,precision:32,swap:64,next:128,release:256});
export const SHIPS={
  lancer:{name:"Lancer",hp:10,speed:48,power:6},
  wraith:{name:"Wraith",hp:8,speed:60,power:5},
  bastion:{name:"Bastion",hp:13,speed:39,power:8}
};
export const DIFFICULTIES={
  arcade:{name:"Arcade",budget:3,warning:43,recovery:72,speed:32},
  expert:{name:"Expert",budget:5,warning:34,recovery:56,speed:40},
  master:{name:"Master",budget:7,warning:26,recovery:43,speed:48}
};
export const PROFILES=Object.keys(SHIPS).flatMap(ship=>
  Object.keys(DIFFICULTIES).map(d=>ship+"-"+d+"-meridian"));

// Waves specify entry tick, manoeuvre, centre line and member score.
// F fighter, I interceptor, D drone, T turret, G gunship, A ambush,
// S shield, M swarm, C carrier, H guardian. Terrain uses top edges.
// Cores and supplies scroll like terrain. No random drop is mandatory.
export const LEVELS=[
  {
    name:"Outer Perimeter",length:1450,boss:"iris",title:"Aperture Six",
    brief:"Cut through the pickets. Break the bright relay below the eye.",
    attacks:["fan","lane","ring","beam","spiral","dart"],
    waves:[
      [1,"line",96,"FFFF"],[139,"wedge",167,"IFI"],[305,"sine",85,"FFF"],
      [460,"dive",164,"II"],[595,"escort",116,"FCF"],[792,"line",190,"TT"],
      [893,"split",112,"FFFF"],[1085,"wedge",147,"IGI"]
    ],
    terrain:[[74,"gate",16,46],[74,"gate",188,66],[464,"gate",109,52],
      [662,"wall",16,63],[834,"wall",178,76],[950,"gate",106,48]],
    items:[[20,"power",132],[166,"core",84],[358,"ammo",174],[548,"shield",101],
      [760,"core",190],[979,"repair",124]]
  },{
    name:"Asteroid Graveyard",length:1550,boss:"cairn",title:"Basalt Crown",
    brief:"Open a seam in the drifting basalt. Watch for buried skiffs.",
    attacks:["wave","dart","lane","field","ring","beam"],
    waves:[
      [1,"pincer",122,"AFA"],[182,"line",76,"TT"],[278,"dive",177,"IAI"],
      [431,"wedge",94,"FGF"],[584,"split",158,"FAAF"],[730,"sine",98,"II"],
      [866,"pincer",125,"DD"],[988,"line",150,"GT"],[1185,"dive",130,"IGI"]
    ],
    terrain:[[1,"rock",70,42],[61,"rock",134,54],[130,"wall",16,93],
      [204,"rock",183,43],[268,"rock",122,44],[402,"wall",151,103],
      [457,"rock",37,36],[551,"rock",89,72],[598,"rock",190,37],
      [699,"wall",16,84],[802,"rock",154,63],[892,"rock",79,36],
      [935,"rock",146,40],[1056,"wall",171,83]],
    items:[[66,"ammo",117],[228,"core",182],[407,"power",85],[629,"repair",139],
      [856,"core",67],[1022,"shield",186]]
  },{
    name:"Biomechanical Hive",length:1620,boss:"orchid",title:"Bloom Engine",
    brief:"Trace the larvae through the hive. Rotating cells break ranks.",
    attacks:["ring","wave","spiral","fan","field","ring"],
    waves:[
      [1,"circle",130,"MMMMMM"],[145,"sine",180,"DMD"],[290,"pincer",125,"AA"],
      [407,"dive",98,"MMIM"],[522,"circle",151,"MMSMM"],[715,"split",116,"MDDM"],
      [834,"escort",155,"MCM"],[964,"circle",100,"MMMMMM"],[1118,"sine",158,"SDD"],
      [1272,"dive",132,"MIIM"]
    ],
    terrain:[[59,"spore",112,48],[189,"spore",58,44],[189,"spore",186,32],
      [335,"wall",16,58],[449,"spore",146,49],[570,"spore",76,76],[631,"wall",192,62],
      [760,"spore",135,58],[881,"spore",48,32],[997,"spore",107,52],[1114,"wall",16,80]],
    items:[[75,"power",173],[201,"core",128],[417,"shield",66],[652,"ammo",129],
      [951,"core",201],[1131,"repair",150]]
  },{
    name:"Industrial Armada",length:1710,boss:"anvil",title:"Shipwright",
    brief:"Punch through the carrier screen. Sever the broadside emitters.",
    attacks:["beam","lane","fan","field","beam","spiral"],
    waves:[
      [1,"escort",136,"SCS"],[134,"line",82,"TTT"],[294,"split",161,"FIIF"],
      [419,"escort",102,"GCG"],[569,"line",172,"HS"],[703,"pincer",127,"II"],
      [810,"wedge",130,"SGS"],[948,"escort",147,"FCF"],[1081,"dive",110,"AFI"],
      [1221,"line",158,"TG"],[1340,"pincer",131,"IH"]
    ],
    terrain:[[7,"press",16,75],[179,"wall",167,87],[274,"gate",61,95],
      [402,"press",173,81],[566,"wall",16,97],[641,"gate",132,56],
      [766,"wall",184,70],[848,"press",16,72],[981,"press",184,70],
      [1090,"gate",63,83],[1190,"gate",150,52]],
    items:[[94,"repair",160],[259,"core",202],[434,"power",107],[657,"shield",153],
      [841,"ammo",95],[1042,"core",61],[1213,"repair",134]]
  },{
    name:"Gravity Well",length:1790,boss:"gyre",title:"Tidal Oracle",
    brief:"Ride alternating gravity tides. Precision thrust counters the drift.",
    attacks:["spiral","field","wave","ring","lane","beam"],
    waves:[
      [1,"sine",112,"DID"],[153,"circle",168,"MFMF"],[299,"pincer",136,"AAI"],
      [414,"split",91,"FSSF"],[565,"circle",135,"MMMMMM"],[698,"dive",155,"DII"],
      [835,"sine",117,"GD"],[941,"pincer",141,"SA"],[1080,"circle",137,"SMMS"],
      [1208,"escort",124,"ICI"],[1401,"split",157,"IHHI"]
    ],
    terrain:[[15,"crystal",146,68],[148,"crystal",61,45],[257,"crystal",119,43],
      [376,"wall",16,91],[450,"crystal",165,59],[574,"crystal",90,64],
      [686,"wall",149,105],[798,"crystal",49,57],[970,"crystal",152,45],
      [1058,"wall",16,85],[1191,"crystal",132,46],[1300,"crystal",77,55]],
    items:[[88,"shield",109],[296,"core",71],[437,"power",187],[669,"repair",83],
      [908,"ammo",180],[1112,"core",178],[1274,"repair",137]]
  },{
    name:"Void Core",length:1960,boss:"spire",title:"Null Cathedral",
    brief:"Break the final seal. The Cathedral sings in three movements.",
    attacks:["field","fan","beam","wave","spiral","lane"],
    waves:[
      [1,"wedge",161,"ISH"],[109,"pincer",138,"AI"],[240,"line",92,"THT"],
      [360,"circle",143,"DMMD"],[484,"escort",116,"GCG"],[612,"split",133,"IHHI"],
      [749,"dive",165,"IIA"],[843,"sine",92,"SSD"],[959,"escort",133,"SCS"],
      [1090,"circle",156,"MMMMMM"],[1194,"pincer",120,"GH"],[1327,"line",154,"GTG"],
      [1462,"dive",90,"IAI"],[1605,"split",141,"SHHS"]
    ],
    terrain:[[18,"gate",91,62],[132,"wall",16,74],[182,"press",178,76],
      [317,"gate",141,70],[425,"spore",64,45],[518,"rock",155,53],
      [642,"wall",16,95],[789,"crystal",124,53],[854,"wall",172,82],
      [966,"press",16,88],[1031,"press",154,100],[1121,"gate",51,77],
      [1221,"wall",181,73],[1297,"crystal",60,39],[1409,"gate",68,131]],
    items:[[55,"power",124],[208,"shield",182],[334,"core",79],[538,"ammo",133],
      [690,"repair",177],[861,"power",124],[1091,"shield",80],[1235,"core",190],
      [1451,"repair",131]]
  }
];
