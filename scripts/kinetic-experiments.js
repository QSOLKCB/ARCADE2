// Controlled fixtures. These observations supply no campaign or record evidence.
import {B, DT, RULES, U, create, step} from "../kinetic/sim.js";
import {rect} from "../kinetic/levels.js";
import {contacts, impact} from "../kinetic/physics.js";

const idle = {x:0, held:0, pressed:0};
function bench(...machines) {
  const s = create();
  s.solids = [rect("floor","wall",0,232,400,32)];
  s.crates = [];
  s.cells = [];
  s.machines = machines;
  contacts(s);
  return s;
}

function ride(condition) {
  const deck = {...rect("deck","bridge",20,165,120,12),x0:20*U,y0:165*U,range:80*U,
    oneWay:true,speed:48,dir:1,links:[],on:true};
  const s = bench(deck);
  if (condition==="belt") s.machines.push({...rect("belt","belt",10,159,200,6),links:[]});
  s.p.y = deck.y-s.p.h;
  contacts(s);
  const {x,y,support} = s.p;
  step(s,condition==="jump" ? {x:0,held:B.jump,pressed:B.jump} : idle);
  const dx = s.p.x-x, dy = s.p.y-y;
  return {condition, supportBefore:support, supportAfter:s.p.support,
    deckXY:[deck.dx,deck.dy], riderXY:[dx,dy], relativeXY:[dx-deck.dx,dy-deck.dy]};
}

// Isolate one axis before any subsequent motor or friction work. A unit mass
// strikes three stationary units, so ideal shares are exact binary fractions.
function collide(speed) {
  const result = impact(1,speed,3,0);
  const energy = v => 4*v*v/2;
  return {incomingVelocity:speed, initialEnergy:speed*speed/2,
    ideal:{velocity:speed/4,momentum:speed,energy:energy(speed/4)},
    settled:{...result,energy:energy(result.velocity)}};
}

function circuit() {
  const plate = {...rect("pad","plate",20,227,31,5),load:2,on:false};
  const lever = {...rect("lever","switch",26,208,18,24),on:false};
  const door = {...rect("door","door",110,0,18,232),links:["pad","lever"],on:false};
  const s = bench(plate,lever,door);
  const admitted = [], pressureEdges = [];
  let loadedTicks = 0;
  function sample(input) {
    const was = plate.on;
    step(s,input);
    if (plate.on) loadedTicks++;
    if (plate.on!==was) pressureEdges.push({tick:s.tick,on:plate.on});
    if (s.events.includes("use")) admitted.push(s.tick);
  }
  const observation = () => ({tick:s.tick,lever:lever.on,door:door.on});
  const before = observation();
  const press = {x:0,held:B.use,pressed:B.use};
  // Repeat the same asserted edge while still held, then release and rearm.
  for (let i=0;i<3;i++) sample(press);
  const held = observation();
  sample(idle);
  sample(press);
  const afterSecondPress = observation();
  for (let i=0;i<16;i++) sample({...idle,x:1});
  return {before,held,afterSecondPress,admittedUseTicks:admitted,
    pressure:{threshold:plate.load,observedTicks:s.tick,loadedTicks,edges:pressureEdges}};
}

console.log(JSON.stringify({
  rules:RULES, scope:"constructed fixtures", ticksPerSecond:1/DT, unitsPerPixel:U,
  oneTickDisplacements:["idle","belt","jump"].map(ride),
  isolatedInelastic:{masses:[1,3],targetVelocity:0,trials:[8,9,-9].map(collide)},
  circuit:circuit()
},null,2));
