import {test,expect} from "bun:test";
import {B,U,create,digest,load,snapshot,step} from "../breach/sim.js";
import {pressureProbe} from "../scripts/breach-experiments.js";

const neutral={x:0,y:0,ax:0,ay:0,held:0,pressed:0};
const tick=(s,frame={})=>step(s,{...neutral,...frame});
function wait(s,n,frame) {
  for (let t=0;t<n;t++) tick(s,frame);
}
function place(s,room,dx=0,dy=0) {
  const r=s.rooms.find(r=>r.id===room);
  s.p.x=r.x+192*U+dx;
  s.p.y=r.y+112*U+dy;
}

test("world visibility is half-open and a lockdown waits the complete warning interval",()=>{
  // A 1-subunit point at a room's centre must overlap the 320×180 box.
  for (const [dx,dy,inView] of [[-160*U,0,false],[-160*U+1,0,true],
    [160*U,0,true],[160*U+1,0,false],[0,-90*U,false],[0,90*U,true],[0,90*U+1,false]]) {
    const s=create();
    place(s,"A",dx,dy);
    tick(s);
    const e=s.encounters[0];
    expect(e.status).toBe(inView?"warning":"dormant");
    const doors=s.doors.filter(d=>d.a==="A"||d.b==="A");
    expect(doors.every(d=>d.open===!inView)).toBe(true);
    if (!inView) continue;
    expect([s.director.remaining,e.reserved.length]).toEqual([48,2]);
    wait(s,47);
    expect([s.enemies.length,s.director.remaining]).toEqual([0,1]);
    tick(s);
    expect(s.enemies.map(a=>a.born)).toEqual([49,49]);
    expect(s.director.state).toBe("engagement");
  }
});

test("pressure cliffs change only the advertised scheduling knobs",()=>{
  for (const hp of [45,46,79,80]) {
    expect(pressureProbe("authored",hp).slice(4)).toEqual([7,48,84]);
    expect(pressureProbe("adaptive",hp).slice(4)).toEqual(
      hp===45?[5,66,128]:hp===80?[8,48,84]:[7,48,84]);
  }
  const s=create("adaptive");
  s.p.hp=45;
  place(s,"A"); tick(s);
  const e=s.encounters[0];
  expect([e.warning,e.recovery,e.budget]).toEqual([66,128,3]);
  s.p.hp=100; wait(s,65);
  expect(s.enemies).toHaveLength(0);
  tick(s);
  expect(s.enemies.map(a=>[a.kind,a.hp])).toEqual([["stalker",18],["mite",9]]);
  expect([e.warning,e.recovery,e.budget]).toEqual([66,128,3]);
});

test("every deck permits both relay orders and both recordings without entering the vault",()=>{
  for (let n=0;n<6;n++) {
    const s=create();
    load(s,n);
    const seen=new Set([s.room]);
    for (const r of seen) for (const d of s.doors) {
      if (d.open && (d.a===r||d.b===r)) seen.add(d.a).add(d.b);
    }
    expect(seen.size).toBe(8);
    expect(seen.has(s.exit.room)).toBe(false);
    expect(s.items.filter(i=>i.kind==="log")).toHaveLength(2);
    expect(s.items.every(i=>seen.has(i.room)||i.label==="DAWN"||i.label==="DUSK")).toBe(true);
  }
});

test("movement, independent aim and dash preserve swept bounds and allow breaking cargo",()=>{
  const s=create();
  tick(s,{x:-1,y:1,ax:1,ay:-1,held:B.fire});
  expect([s.p.vx,s.p.vy,s.p.ax,s.p.ay]).toEqual([-34,34,1,-1]);
  expect(s.bolts[0].vx).toBeGreaterThan(0);
  expect(s.bolts[0].vy).toBeLessThan(0);
  place(s,"D",-179*U,0);
  tick(s,{x:-1,pressed:B.dash,held:B.dash});
  expect(s.p.x).toBe(12*U);
  wait(s,9,{x:-1});
  expect(s.p.x).toBe(12*U);
  const box=s.props.find(a=>a.kind==="cargo"&&a.y>=240*U&&a.y<480*U&&a.x<400*U);
  s.p.x=box.x-40*U; s.p.y=box.y;
  wait(s,30,{ax:1,held:B.fire});
  expect(s.props.some(a=>a.id===box.id)).toBe(false);
});

test("arc cycle advertises its leading edge and respects invulnerability and death rules",()=>{
  for (const category of ["campaign","any","100","practice"]) {
    const s=create("authored",category);
    const a=s.hazards[0];
    s.p.x=a.x; s.p.y=a.y;
    s.p.hp=9;
    s.localTick=180+143-a.phase;
    wait(s,36);
    expect([a.warning,a.active,s.p.hp]).toEqual([true,false,9]);
    tick(s);
    expect([a.active,a.warning,s.deaths]).toEqual([true,false,1]);
    wait(s,58);
    if (category==="practice"||category==="campaign") {
      expect([s.ended,s.p.hp,a.active]).toEqual([null,100,false]);
      expect(category==="practice"?s.assists:s.lives).toBe(1);
    } else expect(s.ended).toBe("lost");
  }
});

test("mutating a snapshot or draining a detached reservation cannot advance a tick",async()=>{
  const s=create();
  place(s,"A"); tick(s);
  const before=await digest(s);
  for (let n=0;n<60;n++) {
    const view=snapshot(s);
    view.encounters[0].reserved.splice(0);
    view.director.transitions.push("clear");
    view.p.hp=0;
    view.ledger.ammo.spent++;
    view.items[0].taken=true;
  }
  expect(s.tick).toBe(1);
  expect(await digest(s)).toBe(before);
});

test("baseline Spark needs exactly nine hits per nest with no bonus damage on release",()=>{
  const s=create();
  load(s,3);
  const nest=s.items.find(a=>a.label==="NEST");
  place(s,nest.room);
  wait(s,56,{held:B.fire});
  expect([nest.hp,nest.taken,s.score,s.shots]).toEqual([3,false,0,8]);
  tick(s,{held:B.fire});
  expect([nest.hp,nest.taken,s.score,s.shots]).toEqual([0,true,150,9]);
  wait(s,70,{held:B.fire});
  expect(s.score).toBe(150);
});

test("clearing the chamber cannot force an exit or reuse a held interaction",()=>{
  const s=create();
  s.p.card=true; s.relayCount=2;
  for (const e of s.encounters) {
    e.status="complete"; e.settled=1;
  }
  place(s,"F");
  wait(s,10,{held:B.use});
  expect(snapshot(s).prompt).toBe("Leave deck");
  tick(s,{held:B.use,pressed:B.use});
  expect(s.level).toBe(0);
  tick(s);
  tick(s,{pressed:B.use});
  expect([s.level,s.localTick,s.events]).toEqual([1,0,["exit"]]);
});
