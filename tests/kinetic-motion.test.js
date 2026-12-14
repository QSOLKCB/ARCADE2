import {test, expect} from "bun:test";
import {create,step,load,U,B} from "../kinetic/sim.js";
import {rect} from "../kinetic/levels.js";
import {contacts,impact,repair} from "../kinetic/physics.js";

const idle={x:0,held:0,pressed:0}, jump={...idle,held:B.jump,pressed:B.jump};
const go={...idle,x:1};
function tick(s,n,i=idle) { for (let j=0;j<n;j++) step(s,i); }

function bench() {
  const s=create();
  s.solids=[rect("floor","wall",0,232,420,32)];
  s.crates=[]; s.machines=[]; s.cells=[];
  contacts(s);
  return s;
}
function deck(kind) {
  const s=bench();
  const m={...rect("car",kind,20,165,120,12),x0:20*U,y0:165*U,range:80*U,
    oneWay:kind!=="piston",speed:48,dir:1,links:[],on:true,dx:0,dy:0};
  s.machines=[m];
  s.p.x=42*U;
  s.p.y=m.y-s.p.h;
  contacts(s);
  return {s,m,p:s.p};
}

test("fixed walk, run, controlled reversal in flight and lower released apex",()=>{
  const walk=bench(), run=bench(), high=bench(), low=bench();
  tick(walk,12,go); tick(run,12,{...go,held:B.run});
  expect([walk.p.vx,run.p.vx]).toEqual([80,128]);
  step(high,jump); step(low,jump);
  tick(high,13,{...go,held:B.jump}); tick(low,13);
  expect(high.p.y+25*U).toBeLessThan(low.p.y);
  expect(high.p.vx).toBeGreaterThan(0);
  tick(high,10,{...idle,x:-1});
  expect(high.p.vx).toBeLessThan(0);
  expect(high.p.support).toBeNull();
});

test("coyote and buffer boundaries expire independently",()=>{
  for (const delay of [5,6]) {
    const s=bench(); s.solids[0].w=s.p.x+1;
    step(s,go); expect(s.p.grounded).toBe(false);
    tick(s,delay);
    step(s,jump);
    expect(s.events.includes("jump")).toBe(delay===5);
  }
  for (const fallTicks of [6,7]) {
    const s=bench();
    s.p.y-=11*fallTicks*(fallTicks+1)/2;
    step(s,jump);
    tick(s,fallTicks-1);
    expect(s.p.grounded).toBe(true);
    step(s,idle);
    expect(s.events.includes("jump")).toBe(fallTicks===6);
  }
});

test("same-time seam contacts are stable across array order and support changes",()=>{
  for (const reverse of [true,false]) {
    const s=bench();
    s.solids=[rect("west","wall",0,232,33,24),rect("east","wall",33,232,100,24)];
    if (reverse) s.solids.reverse();
    step(s,idle);
    expect(s.p.contacts).toEqual(["east","west"]);
    expect(s.p.support).toBe("east");
    s.p.support="west";
    step(s,idle); expect(s.p.support).toBe("west");
    tick(s,8,go); expect(s.p.support).toBe("east");
  }
});

for (const kind of ["bridge","lift","piston"]) test(kind+" carries the rider on both strokes and releases on jump",()=>{
  const {s,p,m}=deck(kind);
  let reversals=0;
  for (let n=0;n<170;n++) {
    const {x,y}=p, dir=m.dir;
    step(s,idle);
    if (dir!==m.dir) reversals++;
    if (p.x-x!==m.dx || p.y-y!==m.dy || p.vx || p.vy || p.support!==m.id)
      throw Error("support drift at tick "+s.tick);
  }
  expect(reversals).toBeGreaterThan(2);
  const {x,y}=p;
  step(s,jump);
  expect([p.vy,p.y-y,p.x-x,p.support]).toEqual([-213,m.dy-213,m.dx,null]);
  const left=p.x;
  step(s,{...idle,held:B.jump});
  expect(p.x).toBe(left);
  expect(p.vy).toBe(-202);
});

test("rising support collects an airborne body within the stroke",()=>{
  const {s,p,m}=deck("lift");
  p.y-=23; p.vy=512;
  step(s,idle);
  expect([p.y+p.h,p.vy,p.support]).toEqual([m.y,0,m.id]);
});

test("ceiling and side wall veto a motor stroke before penetration",()=>{
  for (const kind of ["lift","bridge","piston"]) {
    const {s,p,m}=deck(kind), side=kind==="bridge";
    s.solids.push(side?rect("stop","wall",57,90,11,75):rect("stop","wall",12,120,200,20));
    const old=[p.x,p.y,m.x,m.y];
    step(s,idle);
    expect(m.blocked).toBe(true);
    expect([p.x,p.y,m.x,m.y]).toEqual(old);
    expect([m.dx,m.dy,s.corrections,p.support]).toEqual([0,0,0,m.id]);
  }
});

test("a crate stack rides an elevator. The top rider can block the whole stack",()=>{
  const {s,m,p}=deck("lift");
  const lower={...create().crates[0],x:41*U,y:m.y-22*U};
  const upper={...lower,id:"top",y:lower.y-lower.h};
  s.crates=[upper,lower]; p.y=upper.y-p.h;
  s.solids.push(rect("stop","wall",38,80,30,14));
  tick(s,3);
  expect([p.support,upper.support,lower.support]).toEqual([upper.id,lower.id,m.id]);
  expect([m.blocked,p.y,s.corrections]).toEqual([true,94*U,0]);
  tick(s,80);
  expect([p.y+p.h,upper.y+upper.h,lower.y+lower.h]).toEqual([upper.y,lower.y,m.y]);
});

test("correction is bounded and impossible starts take the recovery path",()=>{
  const s=bench();
  s.p.y+=4*U;
  expect(repair(s)).toBe(true);
  expect([s.p.y,s.corrections]).toEqual([208*U,1]);
  s.p.y+=4*U+1;
  expect(repair(s)).toBe(false);
  step(s,idle);
  expect([s.deaths,s.p.y,s.corrections]).toEqual([1,208*U,1]);
});

test("pushing admits a closing impact once. No velocity accumulates against a stop",()=>{
  const s=create();
  let pushes=0;
  for (let n=0;n<380;n++) {
    step(s,go);
    if (s.events.includes("push")) pushes++;
  }
  const c=s.crates[0];
  expect(pushes).toBe(1);
  expect(s.momentum).toEqual(impact(2,80,3,0));
  expect([c.x+c.w,c.vx,s.p.vx,s.p.x+s.p.w]).toEqual([334*U,0,0,c.x]);
  tick(s,10,{...idle,x:-1}); tick(s,30,go);
  expect(s.p.contacts).toContain(c.id);
  expect(s.corrections).toBe(0);
});

test("conveyor transport is relative to the deck, and ice retains more free velocity",()=>{
  const {s,p,m}=deck("bridge");
  s.machines.push({...rect("belt","belt",10,159,200,6),links:[],on:true});
  const x=p.x;
  step(s,idle);
  expect(p.x-x).toBe(m.dx+56);
  expect(p.vx).toBe(0);
  const normal=bench(), ice=bench();
  ice.solids[0].kind="ice";
  normal.p.vx=ice.p.vx=80;
  tick(normal,4); tick(ice,4);
  expect([normal.p.vx,ice.p.vx]).toEqual([0,76]);
});

test("switched fields apply only where enabled, drains end buoyancy and metal binds to magnet",()=>{
  const s=create();
  load(s,3); const box=s.crates[0];
  tick(s,5);
  expect(box.vy).toBeLessThan(0);
  s.machines.find(m=>m.id==="pump").on=true;
  tick(s,25);
  expect([box.forceY,box.support]).toEqual([0,"tile0"]);
  load(s,4); const c=s.crates[0];
  s.cells[0].owner="north"; c.metal=false; step(s,idle);
  expect(c.forceX).toBe(0);
  c.metal=true; step(s,idle);
  expect(c.forceX).toBeGreaterThan(0);
  tick(s,100); expect(s.machines.find(m=>m.id==="iron").on).toBe(true);
});
