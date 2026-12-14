// Author in whole pixels, convert once on room entry. Y values on props are
// foot heights. Wires identify input devices by id, never by array offset.
export const U = 32;
export const B = Object.freeze({jump:1,run:2,use:4,drop:8,reset:16,rewind:32,next:64});
export const rect = (id,kind,x,y,w,h) => ({id,kind,x:x*U,y:y*U,w:w*U,h:h*U});
function body(id,kind,x,base,size) {
  return {...rect(id,kind,x,base-size[1],...size),mass:kind==="crate"?3:2,
    vx:0,vy:0,ax:0,ay:0,forceX:0,forceY:0,impulseX:0,impulseY:0,friction:0,restitution:0,
    contacts:[],support:null,grounded:false,facing:1,coyote:0,buffer:0,cut:false,spring:null};
}

export function build(index,category) {
  const {width,exit,secret,layout} = rooms(category)[index];
  const machines=[], solids=[], crates=[], cells=[];
  function solid(x,y,w,h,kind="wall") {
    solids.push({...rect("tile"+solids.length,kind,x,y,w,h),oneWay:kind==="ledge",broken:false});
  }
  function machine(id,kind,x,y,w,h,links=[],props={}) {
    machines.push({...rect(id,kind,x,y,w,h),links,on:false,...props});
  }
  layout({
    ground:(x,end,y=232,kind)=>solid(x,y,end-x,270-y,kind),
    ledge:(x,y,w)=>solid(x,y,w,9,"ledge"),
    stop:(x,y=232)=>solid(x,y-12,12,12),
    breakwall:(x,base=232)=>solid(x,base-96,16,96,"barrier"),
    crate:(x,y=232,metal=false)=>crates.push({...body("cargo"+crates.length,"crate",x,y,[22,22]),metal}),
    cell:(x,y=232)=>cells.push({...rect("cell"+cells.length,"cell",x,y-14,14,14),owner:"world",charge:1}),
    pad:(id,x,y=232,w=58,load=2)=>machine(id,"plate",x,y-5,w,5,[],{load,weight:0}),
    lever:(id,x,y=232)=>machine(id,"switch",x,y-24,18,24),
    socket:(id,x,y=232)=>machine(id,"socket",x,y-24,20,24),
    station:(x,y=232)=>machine("relay","station",x,y-30,22,30),
    door:(id,x,links,duration=0,y=232,trigger="rise")=>machine(id,duration?"gate":"door",x,0,18,y,links,
      {duration,trigger,remaining:0,signal:false,blocked:false}),
    belt:(id,x,end,y,links=[],reverse=false,inhibit=null)=>machine(id,"belt",x,y-6,end-x,6,links,{speed:0,reverse,inhibit}),
    spring:(x,y=232,links=[])=>machine("coil"+x,"spring",x,y-9,48,9,links),
    field:(id,kind,x,y,w,h,links=[],invert=false)=>machine(id,kind,x,y,w,h,links,{invert}),
    rotor:(x,y=232)=>machine("gear"+x,"rotor",x,y-28,28,28),
    arc:(x,y=232)=>machine("live"+x,"arc",x,y-82,22,82,[],{warning:false}),
    motor:(id,kind,x,y,w,range,links=[],speed=40)=>machine(id,kind,x,y,w,12,links,
      {x0:x*U,y0:y*U,range:range*U,dir:1,speed,dx:0,dy:0,oneWay:kind!=="piston",blocked:false})
  });
  return {level:index,width:width*U,localTick:0,p:body("operator","player",26,232,[14,24]),
    crates,cells,solids,machines,exit:rect("exit","exit",exit[0],exit[1]-42,32,42),
    blueprint:{...rect("print","blueprint",secret[0],secret[1]-18,18,18),taken:false},
    momentum:null,pushing:null};
}

export const LEVELS = [
  {
    name:"Mechanical Garden",width:1440,exit:[1370,120],secret:[435,84],
    layout({ground,crate,pad,stop,door,ledge,lever,station,cell,socket,motor,rotor}) {
      ground(0,1180); ground(1180,1440,120);
      crate(148); pad("root",276); stop(334); door("trellis",398,["root"]);
      ledge(460,184,82); ledge(555,134,104); lever("sun",601,134);
      ledge(420,84,88); door("iris",696,["sun"]);
      station(747); cell(825); ledge(923,182,98); socket("seed",961,182);
      motor("vine","lift",1053,232,86,116,["seed"]); rotor(1260,120);
    },
    hint:({on,x,hand})=> !on("root")?"Push the crate onto the brass plate. Jump over it.":
      !on("sun")?"Climb the terraces and throw the sun lever.":
      !on("seed")?hand?"Slot the cell into the high socket to start the lift.":"Take the cell beyond the second door.":
      x<1170?"Ride the lift up and jump right.":"Jump over the turning gear to reach the arch."
  },
  {
    name:"Conveyor Complex",width:1590,exit:[1510,232],secret:[192,74],
    layout({ground,stop,lever,belt,crate,pad,door,ledge,station,cell,socket,field,breakwall,arc}) {
      ground(0,1180); ground(1180,1410,232,"ice"); ground(1410,1590);
      lever("reverse",97); stop(153); crate(250); belt("haul",165,422,232,["reverse"],true);
      pad("freight",418,232,68,3); stop(486); door("depot",542,["freight"]);
      ledge(372,180,80); ledge(284,126,74); ledge(174,74,74);
      station(580); cell(644); socket("grid",764);
      field("vent","fan",805,84,74,148,["grid"]);
      ledge(666,106,108); lever("dispatch",688,106);
      ledge(893,141,135); crate(904,141); belt("upper",893,1028,141,["dispatch"]);
      belt("lower",960,1060,232,["grid"]); pad("dock",1050,232,68,3); stop(1118);
      door("customs",1160,["grid","dock"]); breakwall(1364); arc(1442);
    },
    hint:({on,hand,broken,x})=>!on("freight")?"Reverse the lower belt to deliver the first crate.":
      !on("grid")?hand?"Plug into the fan circuit.":"Take the depot cell to the fan socket.":
      !on("dispatch")?"Float up the fan. Steer left to start the overhead belt.":
      !on("dock")?"Let cargo fall onto the return belt. Keep the dock clear.":
      !broken?"Hold Run across the ice to smash the cracked wall.":
      x<1470?"Wait for the current to fade, then cross.":"Leave by the freight arch."
  },
  {
    name:"Gravity Works",width:1560,exit:[1488,116],secret:[445,44],
    layout({ground,ledge,crate,spring,lever,belt,pad,stop,motor,station,door,rotor,breakwall}) {
      ground(0,735); ground(735,970,106); ground(970,1320); ground(1320,1560,116);
      spring(139); ledge(248,96,118); lever("release",282,96);
      ledge(402,44,80); ledge(404,152,136); crate(424,152);
      belt("drop",404,540,152,["release"]); pad("weight",527,232,74,3); stop(601);
      motor("balance","scale",638,232,80,130,["weight"]);
      door("clutch",767,["weight"],0,106); station(835,106);
      rotor(1020); breakwall(1170); spring(1214); rotor(1387,116);
    },
    hint:({on,x,broken})=>!on("release")?"Step on the coil. Steer right to the release lever.":
      !on("weight")?"Stand clear of the falling counterweight.":
      x<757?"Jump onto the rising scale to reach the high clutch.":
      !broken?"Jump past the gear. Build speed to break the wall.":
      "Launch from the far coil. Clear the last gear."
  },
  {
    name:"Flooded Archive",width:1540,exit:[1472,108],secret:[184,48],
    layout({ground,ledge,field,lever,door,station,crate,pad,stop,motor,cell,socket}) {
      ground(0,1230); ground(1230,1540,108);
      field("basin","water",108,126,300,106);
      ledge(164,48,83); ledge(396,95,100); lever("sluice",438,95);
      door("vault",510,["sluice"]); station(551);
      field("tank","water",668,118,352,114,["pump"],true);
      crate(746); ledge(892,88,95); lever("pump",925,88);
      pad("ballast",902,232,76,3); stop(978); door("seal",1032,["ballast"]);
      cell(1079); socket("pump2",1153); motor("float","lift",1112,232,86,130,["pump2"]);
      ledge(1326,61,74); lever("index",1350,61); door("stacks",1420,["index"],0,108);
    },
    hint:({on,hand})=> !on("sluice")?"Bob up through the pool. Jump from water to the sluice.":
      !on("pump")?"Swim above the floating crate and drain the tank from the upper valve.":
      !on("ballast")?"Push the sunken crate right onto the ballast plate.":
      !on("pump2")?hand?"Power the archive lift.":"Find the lift cell just beyond the ballast door.":
      !on("index")?"Ride up and flip the index lever above the stacks.":"Cross the stacks."
  },
  {
    name:"Magnetic Labyrinth",width:1700,exit:[1620,232],secret:[767,64],
    layout({ground,ledge,cell,socket,crate,pad,stop,field,door,station,lever,rotor,arc}) {
      ground(0,1700);
      cell(96); socket("north",221); stop(290); crate(352,232,true);
      field("pull","magnet",302,180,266,52,["north"]);
      pad("iron",484,232,76,3); stop(560); door("lock",605,["iron"]);
      ledge(645,179,94); ledge(770,128,108); ledge(696,64,106);
      socket("south",813,128); door("relayGate",955,["south"],300,232,"release");
      station(1006); rotor(1100); socket("east",1210); cell(1282);
      ledge(1312,180,94); ledge(1200,130,91); lever("key",1233,130);
      socket("west",1398); door("array",1468,["east","key","west"]); arc(1542);
    },
    hint:({on,hand,x})=>!on("iron")?"Power the magnet with the loose cell. Let the metal box dock.":
      x<973?on("south")?"Retrieve the high cell to open the timed gate.":
      on("relayGate")?"Carry the cell through the gate before it closes.":
      hand?"Insert the cell in the high socket to charge the gate.":
      on("north")?"Retrieve the magnet cell. The box stays put.":"Recover the loose cell for the high socket.":
      !on("key")?"Jump the gear. Climb back left to switch on the array.":
      !on("array")?"Power both sockets with the travelling cell and the spare.":"Wait for the arc to go dark."
  },
  {
    name:"Clockwork Core",width:1960,exit:[1887,110],secret:[1193,53],
    layout({ground,lever,crate,pad,stop,belt,motor,door,cell,socket,ledge,station,spring,arc,rotor,breakwall}) {
      ground(0,556); ground(912,1126); ground(1202,1708); ground(1708,1960,110);
      ledge(70,179,98); lever("drive",111,179); crate(188);
      belt("feed",166,336,232,["drive"]); pad("brake",328,232,65,3); stop(393);
      cell(470); motor("span","bridge",552,218,93,263,["brake"],56);
      socket("main",955); door("turbine",1018,["main"]); station(1060);
      motor("ram","piston",1126,232,76,94,[],48);
      ledge(1162,53,76); ledge(1250,115,99); lever("pulse",1290,115);
      door("escapement",1422,["pulse"],242,232,"edge"); rotor(1490); breakwall(1594); spring(1625);
      arc(1788,110);
    },
    hint:({on,x,hand,broken})=>!on("brake")?"Throw the high drive lever. The crate releases the bridge.":
      !on("main")?hand?"Ride the shuttle across the shaft with the cell and power the turbine.":
      "Carry the cell from the near bank to the far socket.":
      x<1440?!on("escapement")?"Ride the piston and throw the pulse lever to start the gate timer.":
      "Drop right and sprint through the timed gate.":
      !broken?"Leap over the gear. Run through the brittle wall.":
      "Launch up to the core. Wait for the electrical gap."
  }
];

// A separate pair of short, resettable experiments. Reuse the Garden and
// Complex palettes. No challenge changes the competitive stage list.
export function rooms(category) {
  return category==="challenge" ? CHALLENGES : LEVELS;
}

export const CHALLENGES = [
  {
    name:"Split Current", width:836,exit:[760,232],secret:[315,48],
    layout({ground,cell,socket,motor,lever,ledge,door}) {
      ground(0,836);
      cell(77); socket("rise",169);
      motor("hoist","lift",228,232,90,136,["rise"]);
      ledge(384,104,98); lever("memory",423,104);
      ledge(278,48,75); socket("drain",575);
      door("interlock",676,["memory","drain"]);
    },
    hint:({on,hand})=>!on("memory")?
      (on("rise")?"Ride the hoist to store a signal above the floor.":"One cell, two loads. Which circuit needs power first?"):
      on("drain")?"Both inputs are live. Head through the interlock.":
      hand?"Carry the charge to the far socket.":"The latch remembers. Reclaim the hoist cell."
  },
  {
    name:"Double Freight",width:1100,exit:[1030,232],secret:[304,68],
    layout({ground,stop,crate,lever,belt,ledge,pad,door}) {
      ground(0,1100);
      lever("route",82); stop(133); crate(207);
      belt("eastbound",145,396,232,["route"],true);
      pad("first",390,232,66,3); stop(456);
      ledge(216,177,72); ledge(312,124,78); ledge(242,68,94);
      door("divide",509,["first"]);
      ledge(566,138,210); crate(594,138);
      belt("return",566,776,138,["first","route"],false,"route");
      pad("second",762,232,70,3); stop(832);
      door("both",918,["first","second"]);
    },
    hint:({on})=>!on("first")?"Throw the selector. Wait for the crate to roll fully off its belt.":
      on("route")?"Flip the same selector back to send power to the upper line.":
      !on("second")?"Keep the first plate loaded while the second crate falls.":"Both plates are loaded. The freight arch is open."
  }
];
