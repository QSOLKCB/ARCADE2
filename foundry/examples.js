import {LABS,blank} from "./schema.js";
import {freeze} from "./data.js";

// These templates use exactly the editable project schema. Each row overrides
// only the entity defaults a designer could also change in the inspector.
function room(lab,id,name,width,rows) {
  const {height,types}=LABS[lab];
  const entities=rows.map(([type,id,x,y,props])=>{
    const {w,h,extra}=types[type];
    return {id,type,x,y,w,h,...extra,...props};
  });
  return {id,name,width,height,entities};
}

const afterlight=blank("sector","afterlight","Afterlight Dispatch");
afterlight.levels=[
  room("sector","skyline","Skyline Courier",1472,[
    ["solid","west-dock",0,352,{w:680,h:32}],
    ["solid","east-dock",944,352,{w:528,h:32}],
    ["spawn","courier",40,330],
    ["exit","hangar",1400,310],
    ["crate","supplies",104,336],
    ["ladder","service",152,232,{w:24,h:120}],
    ["solid","mezzanine",176,272,{w:168}],
    ["robot","scout",212,250,{range:80}],
    ["ladder","comms",344,160,{w:24,h:112}],
    ["solid","aerial",368,192,{w:200}],
    ["key","amber-pass",452,172],
    ["crate","relay-case",516,176],
    ["robot","watch",408,330,{range:144}],
    ["lift","ferry",680,352,{w:96,h:12,range:168}],
    ["solid","lookout",696,136,{w:104}],
    ["secret","dispatch",744,114],
    ["solid","gantry",896,192,{w:136}],
    ["turret","sentinel",980,170],
    ["crate","depot",1000,336],
    ["ladder","gantry-access",1072,176,{w:24,h:176}],
    ["solid","signal",1096,216,{w:184}],
    ["key","jade-pass",1152,196],
    ["robot","warden",1192,194,{range:56}],
    ["turret","guard",1304,330]
  ]),
  room("sector","ferry","Bridge Watch",720,[
    ["solid","launch",0,352,{w:176,h:32}],
    ["solid","return",544,352,{w:176,h:32}],
    ["spawn","courier",52,330],
    ["lift","shuttle",176,352,{w:112,range:256}],
    ["key","pass",582,334],
    ["exit","hangar",656,310]
  ]),
  room("sector","apex","Apex Limit",480,[
    ["solid","launch",0,352,{w:240,h:32}],
    ["solid","landing",240,292,{w:240,h:92}],
    ["spawn","courier",32,330],
    ["exit","hangar",416,250]
  ])
];

const relay=blank("kinetic","relay","High Tide Relay");
relay.levels=[
  room("kinetic","port","The Salt Exchange",1456,[
    ["solid","quay",0,232,{w:1088,h:38}],
    ["spawn","keeper",32,208],
    ["crate","ballast",104,210],
    ["plate","scale",216,227,{w:72,load:3}],
    ["solid","chock",288,220,{w:12,h:12}],
    ["ledge","gallery",344,176,{w:80}],
    ["switch","valve",374,152],
    ["door","floodgate",448,0,{h:232,links:["scale","valve"]}],
    ["cell","power",526,218],
    ["spring","booster",624,223,{w:64}],
    ["ledge","substation",704,136,{w:192}],
    ["socket","supply",824,112],
    ["door","lock",920,0,{h:232,links:["supply"]}],
    ["elevator","crane",976,232,{w:96,range:128,links:["supply"]}],
    ["solid","harbour",1088,144,{w:368,h:126}],
    ["barrier","breakwater",1152,48,{h:96}],
    ["rotor","impeller",1264,116],
    ["secret","blueprint",1270,70],
    ["exit","ship",1392,102]
  ]),
  room("kinetic","span","Drift Chamber",768,[
    ["solid","pier",0,232,{w:176,h:38}],
    ["solid","dock",560,232,{w:208,h:38}],
    ["spawn","keeper",32,208],
    ["cell","power",72,218],
    ["socket","supply",142,208],
    ["bridge","tug",176,232,{w:96,range:288,links:["supply"]}],
    ["door","lock",622,0,{h:232,links:["supply"]}],
    ["exit","ship",704,190]
  ]),
  room("kinetic","current","Twin Channel",768,[
    ["solid","pier",0,232,{w:416,h:38}],
    ["solid","basin",416,252,{w:152,h:18}],
    ["ice","floe",568,208,{w:200,h:62}],
    ["spawn","keeper",32,208],
    ["switch","valve",76,208],
    ["belt","feeder",112,226,{w:188,links:["valve"]}],
    ["crate","ballast",132,210],
    ["plate","scale",280,227,{w:68,load:3}],
    ["door","lock",376,0,{h:232,links:["scale"]}],
    ["water","pool",416,180,{w:152,h:72,links:[]}],
    ["fan","blower",514,148,{w:54,h:104,links:["scale"]}],
    ["exit","ship",704,166]
  ])
];

export const examples=freeze([afterlight,relay]);
