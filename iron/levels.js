// World coordinates in pixels. Catwalks support landings from above.
// Enemy tuples are [kind, x, feet, optional patrol distance to the right].
// Supply boxes sit on the floor and reveal their contents when broken.
export const GROUND = 228;
export const LEVELS = [
  {
    name: "Copper Quay", width: 2800, checkpoint: 1432, exit: 2740,
    // Crane rails over the loading bays, then a climb above the slag channels.
    platforms: [
      [260, 180, 120, 10], [451, 145, 80, 10],
      [624, 178, 141, 10], [756, 128, 156, 10], [944, 166, 102, 10],
      [1500, 183, 164, 10], [1672, 144, 87, 10],
      [1878, 182, 110, 10], [2010, 134, 201, 10], [2228, 173, 86, 10]
    ],
    hazards: [[510, 220, 54, 8], [1600, 220, 62, 8], [2110, 220, 75, 8]],
    crates: [[160,"prism"], [402,null], [923,"health"], [1090,"arc"],
      [1496,"prism"], [1816,null], [2010,"health"], [2370,"arc"]],
    secret: [865, 110],
    enemies: [
      ["walker", 222, 228, 57], ["drone", 322, 125, 87], ["sentry", 450, 228],
      ["walker", 613, 228, 90], ["sentry", 710, 178], ["walker", 788, 228, 70],
      ["drone", 930, 132, 72], ["sentry", 1034, 228], ["warden", 1310, 228],
      ["drone", 1542, 130, 121], ["sentry", 1710, 144], ["walker", 1707, 228, 84],
      ["sentry", 1910, 228], ["walker", 2046, 134, 85], ["drone", 2212, 117, 76],
      ["walker", 2236, 228, 80], ["warden", 2604, 188]
    ]
  },
  {
    name: "Frostline Relay", width: 3200, checkpoint: 1640, exit: 3140,
    // The low road winds under an occupied signal bridge. Vault up the
    // antenna after the checkpoint for the relay cache and an aerial duel.
    platforms: [
      [192, 179, 198, 10], [428, 132, 113, 10], [582, 166, 116, 10],
      [819, 183, 160, 10], [974, 139, 176, 10], [1126, 98, 128, 10],
      [1715, 180, 98, 10], [1821, 134, 117, 10], [1926, 88, 169, 10],
      [2126, 118, 132, 10], [2275, 170, 138, 10],
      [2510, 185, 135, 10], [2660, 141, 106, 10]
    ],
    hazards: [[250, 220, 79, 8], [650, 220, 72, 8], [1030, 220, 90, 8],
      [1880, 220, 84, 8], [2320, 220, 70, 8], [2570, 220, 62, 8]],
    crates: [[121,"arc"], [530,null], [749,"prism"], [1160,"health"],
      [1276,"arc"], [1680,"prism"], [2011,null], [2234,"health"], [2530,"arc"], [2790,"prism"]],
    secret: [2040, 70],
    enemies: [
      ["sentry", 347, 179], ["walker", 371, 228, 73], ["drone", 492, 93, 162],
      ["sentry", 606, 228], ["walker", 802, 228, 98], ["drone", 884, 127, 99],
      ["walker", 1015, 139, 95], ["sentry", 1132, 228], ["sentry", 1230, 98],
      ["drone", 1420, 130, 80], ["warden", 1510, 228],
      ["walker", 1755, 228, 107], ["drone", 1842, 97, 85], ["sentry", 1980, 228],
      ["walker", 2098, 228, 93], ["sentry", 2184, 118], ["drone", 2296, 103, 143],
      ["walker", 2410, 228, 93], ["walker", 2520, 185, 98], ["sentry", 2700, 228],
      ["drone", 2834, 140, 107], ["warden", 3010, 188]
    ]
  },
  {
    name: "Eclipse Foundry", width: 3600, checkpoint: 1808, exit: 3540,
    // Two parallel production lines. The upper path skips the furnace
    // mouths but puts the runner in range of the overhead escorts.
    platforms: [
      [183, 181, 106, 10], [299, 134, 105, 10], [430, 165, 125, 10],
      [740, 182, 110, 10], [864, 132, 107, 10], [980, 80, 126, 10],
      [1133, 125, 155, 10], [1278, 174, 115, 10],
      [1912, 179, 175, 10], [2148, 152, 155, 10], [2278, 104, 127, 10],
      [2483, 182, 112, 10], [2590, 134, 146, 10], [2780, 177, 121, 10],
      [3058, 179, 107, 10]
    ],
    hazards: [[218, 220, 60, 8], [484, 220, 78, 8], [899, 220, 71, 8],
      [1160, 220, 75, 8], [1322, 220, 76, 8], [1942, 220, 82, 8],
      [2234, 220, 70, 8], [2530, 220, 54, 8], [2700, 220, 67, 8],
      [2855, 220, 74, 8]],
    crates: [[126,"prism"], [448,null], [655,"arc"], [1114,"health"],
      [1252,null], [1440,"prism"], [1870,"arc"], [2102,null], [2372,"health"],
      [2610,"prism"], [2962,"health"], [3080,"arc"]],
    secret: [1060, 62],
    enemies: [
      ["walker", 231, 181, 32], ["drone", 284, 88, 90], ["sentry", 364, 228],
      ["walker", 602, 228, 32], ["sentry", 739, 228], ["sentry", 891, 132],
      ["drone", 917, 95, 48], ["walker", 1008, 228, 61], ["walker", 1190, 125, 76],
      ["sentry", 1295, 228], ["sentry", 1362, 174], ["drone", 1500, 120, 122],
      ["warden", 1670, 228], ["drone", 1914, 123, 150], ["sentry", 2039, 228],
      ["walker", 2160, 152, 100], ["sentry", 2191, 228], ["walker", 2320, 228, 26],
      ["drone", 2430, 128, 96], ["walker", 2460, 228, 39], ["sentry", 2659, 228],
      ["drone", 2744, 76, 135], ["sentry", 2806, 177], ["walker", 2998, 228, 57],
      ["drone", 3117, 98, 107], ["boss", 3390, 228]
    ]
  }
];

for (const stage of LEVELS) {
  for (const list of [stage.platforms, stage.hazards, stage.crates, stage.enemies]) {
    list.forEach(Object.freeze);
    Object.freeze(list);
  }
  Object.freeze(stage.secret);
  Object.freeze(stage);
}
Object.freeze(LEVELS);
