import {test,expect} from "bun:test";
import {B,U,create,load,step} from "../kinetic/sim.js";
import {build,LEVELS} from "../kinetic/levels.js";
import {advanceBodies} from "../kinetic/physics.js";

// These are mechanism fixtures, including constructed starts around machinery.
// They do not establish campaign reachability. Use a single seed to reproduce.
const movers = new Set(["bridge","lift","scale","piston"]);
const blocked = m => m.kind==="piston" || ((m.kind==="door" || m.kind==="gate") && !m.on);
const spans = (a,b) => Math.max(a.x,b.x)<Math.min(a.x+a.w,b.x+b.w);
const intersects = (a,b) => spans(a,b) && Math.max(a.y,b.y)<Math.min(a.y+a.h,b.y+b.h);
const solid = b => !b.oneWay && b.kind!=="ledge" && !b.broken;
const idle = {x:0,held:0,pressed:0};
const jump = {x:0,held:B.jump,pressed:B.jump};

test("an exact upward ledge crossing is a touch without a new jump entitlement",()=>{
  const s = create();
  const ledge = s.solids.find(b=>b.kind==="ledge");
  Object.assign(s.p,{x:ledge.x+10*U, y:ledge.y-s.p.h+213, vy:-224, grounded:false, support:null});
  step(s,idle);
  expect(s.p.y+s.p.h).toBe(ledge.y);
  expect(s.p.contacts).toContain(ledge.id);
  expect([s.p.grounded,s.p.support,s.p.vy]).toEqual([false,null,-213]);
  step(s,jump);
  expect(s.events).not.toContain("jump");
  expect(s.p.vy).toBe(-202);
});

test("a spring launch detaches immediately and a jump edge cannot consume the boost",()=>{
  const s = create();
  load(s,2);
  const coil = s.machines.find(m=>m.kind==="spring");
  Object.assign(s.p,{x:coil.x,y:coil.y+coil.h-s.p.h});
  step(s,idle);
  expect(s.events).toContain("launch");
  expect([s.p.grounded,s.p.support,s.p.coyote,s.p.vy]).toEqual([false,null,0,-352]);
  step(s,jump);
  expect(s.events).not.toContain("jump");
  expect(s.events).not.toContain("launch");
  expect(s.p.vy).toBe(-341);
});

// Walk one subunit at a time, without sweep or the game's AABB predicate.
// This oracle follows the declared X then Y path, including one-way crossings.
function walk(box, axis, travel, walls) {
  const sign = Math.sign(travel);
  for (let n=0;n<Math.abs(travel);n++) {
    box[axis]+=sign;
    if (walls.some(b=>intersects(box,b) && (!b.oneWay ||
        (axis==="y" && sign>0 && box.y+box.h===b.y+1)))) {
      box[axis]-=sign;
      break;
    }
  }
}

test("968 thin obstacle pairs agree with exhaustive subunit travel at the velocity limits",()=>{
  const gaps = [1,7,31,127,248,479,509,510,511,512,513];
  let cases = 0;
  for (const sx of [-1,1]) for (const sy of [-1,1]) for (const oneWay of [false,true]) {
    for (const x of gaps) for (const y of gaps) {
      const s = build(0);
      s.machines = [];
      s.events = [];
      const c = s.crates[0];
      Object.assign(c,{x:160*U,y:100*U,vx:sx*512,vy:sy*512});
      s.solids = [
        {id:"fin",kind:"wall",x:c.x+(sx>0 ? c.w+x : -x-1),y:c.y-600,w:1,h:c.h+1200},
        {id:"foil",kind:oneWay?"ledge":"wall",oneWay,x:c.x-600,y:c.y+(sy>0 ? c.h+y : -y-1),w:c.w+1200,h:1}
      ];
      const expected = {...c};
      walk(expected,"x",sx*510,s.solids); // two units of air drag
      walk(expected,"y",sy>0 ? 512 : -501,s.solids); // +11 gravity, clamped
      advanceBodies(s,{x:0,held:0,pressed:0},0);
      if (c.x!==expected.x || c.y!==expected.y) throw Error(JSON.stringify({x,y,sx,sy,oneWay,c,expected}));
      cases++;
    }
  }
  expect(cases).toBe(968);
});

function scene(seed, draw) {
  const s = create();
  load(s,(seed-1)%LEVELS.length);
  const group = Math.floor((seed-1)/LEVELS.length);
  if (group%5===0) return s;
  const p = s.p;
  const platform = s.machines.find(m=>movers.has(m.kind));
  if (platform && group%5===1) {
    for (const link of platform.links) {
      const device = s.machines.find(m=>m.id===link);
      if (device.kind==="socket") s.cells[0].owner = link;
      else if (device.kind==="plate") {
        const b = s.crates[0];
        Object.assign(b,{x:device.x+U,y:device.y+device.h-b.h,grounded:false,support:null});
      } else throw Error("unhandled power source "+link);
    }
    Object.assign(p,{x:platform.x+draw(platform.w-p.w),y:platform.y-p.h,
      grounded:true,support:platform.id});
    return s;
  }
  const targets = [...s.machines,...s.crates,...s.cells,...s.solids.filter(o=>o.kind==="barrier")];
  const target = targets[draw(targets.length)];
  const top = movers.has(target.kind) || s.crates.includes(target);
  const center = target.x+Math.floor((target.w-p.w)/2);
  const y = target.y+(top ? 0 : target.h)-p.h;
  const blocks = [...s.solids.filter(solid),...s.machines.filter(blocked),...s.crates];
  // Probe near the centre, just outside either rim and in free fall.
  for (const x of [center, target.x-p.w-1, target.x+target.w+1]) {
    if (x<0 || x+p.w>s.width) continue;
    const candidate = {...p,x,y:y-(group%3===0 ? 12*U : 0)};
    if (candidate.y<0 || blocks.some(b=>intersects(candidate,b))) continue;
    Object.assign(p,{x,y:candidate.y,grounded:false,support:null,vx:draw(257)-128,vy:draw(2)?512:0});
    break;
  }
  for (const crate of s.crates) {
    if (draw(3)===0) crate.vx = draw(2) ? 512 : -512;
  }
  return s;
}

function inspect(s, fail) {
  const bodies = [s.p,...s.crates];
  const obstacles = [...s.solids.filter(solid),...s.machines.filter(blocked),...bodies];
  for (const b of bodies) {
    if (![b.x,b.y,b.vx,b.vy,b.ax,b.ay,b.forceX,b.forceY,b.impulseX,b.impulseY].every(Number.isSafeInteger) ||
        Math.abs(b.vx)>512 || Math.abs(b.vy)>512 || b.x<0 || b.x+b.w>s.width) fail("bounds "+b.id);
    const collision = obstacles.find(o=>o!==b && intersects(b,o));
    if (collision) fail("penetration "+b.id+" / "+collision.id);
    if (b.grounded !== (b.support!==null)) fail("grounding "+b.id);
    if (b.support!==null) {
      const base = [...s.solids,...s.machines,...bodies].find(o=>o.id===b.support);
      if (!base || base===b || base.broken || b.y+b.h!==base.y || !spans(b,base) ||
          !b.contacts.includes(base.id)) {
        fail("support "+b.id+" / "+b.support);
      }
    }
  }
  const occupied = new Set();
  for (const cell of s.cells) {
    if (cell.charge!==1) fail("charge "+cell.id);
    if (cell.owner==="world") continue;
    if (occupied.has(cell.owner) || (cell.owner!=="hand" &&
        !s.machines.some(m=>m.id===cell.owner && m.kind==="socket" && m.on))) fail("custody "+cell.id);
    occupied.add(cell.owner);
  }
  if (s.events.filter(e=>e==="transfer").length>1) fail("multiple transfers");
}

function trial(seed, events) {
  let word = seed;
  const draw = n => ((word=(Math.imul(word,1664525)+1013904223)>>>0)>>>8)%n;
  const s = scene(seed,draw);
  const fail = detail => { throw Error("seed "+seed+" tick "+s.tick+" · "+detail); };
  let held=0, x=0, changeAt=0;
  for (let tick=0;tick<200 && !s.ended;tick++) {
    let pressed = 0;
    if (tick===changeAt) {
      x = tick<38 ? 1 : draw(3)-1;
      const next = tick===0 ? B.run|B.use : draw(16);
      pressed = (next & ~held) | [B.jump,B.use,B.drop,0][draw(4)];
      held = next;
      changeAt += 1+draw(24);
    } else if (draw(8)===0) pressed = held; // malformed repeat during a hold
    const previous = s.level, transfers = s.transfers;
    step(s,{x,held,pressed});
    if (s.tick!==tick+1) fail("clock");
    if (s.corrections!==0) fail("unexpected repair from clear start");
    if (s.level===previous && s.transfers-transfers!==Number(s.events.includes("transfer"))) {
      fail("transfer accounting");
    }
    inspect(s,fail);
    if (events) {
      for (const event of s.events) events.add(event);
      for (const m of s.machines) if ((m.dx || m.dy) && s.p.support===m.id) events.add(m.kind);
    }
  }
  return JSON.stringify(s);
}

test("1,024 repeated KINETIC seeds keep bodies separated, supported and in bounds",()=>{
  const events = new Set();
  for (let seed=1;seed<=1024;seed++) expect(trial(seed,events)).toBe(trial(seed));
  for (const kind of ["jump","push","launch","break","transfer","use",...movers]) expect(events).toContain(kind);
},60000);
