import {test,expect} from "bun:test";
import {create,step,U,B,LEVELS} from "../lancer/sim.js";
import {cx,cy,rect,contact,move,collect,hurt} from "../lancer/flight.js";
import {formation,march,regroup,guardian,advanceBoss,safeSpawn} from "../lancer/formation.js";
import {control,hit,settle} from "../lancer/combat.js";
import {projectile,reserve,schedule,threat} from "../lancer/patterns.js";

const idle={x:0,y:0,held:0,pressed:0};
function tick(s,held=0,pressed=held&~s.previous,x=0,y=0) {
  step(s,{x,y,held,pressed});
}
function shot(s,kind,power=6) {
  return projectile(s,"pilot","trigger",kind,false,130*U,120*U,6,4,144,0,power,58);
}
const part=(s,kind)=>s.enemies.find(a=>a.kind===kind);

test("relative sweep clips fast, opposing, stationary and exactly grazing segments",()=>{
  const a=rect("a","shot",120,80,4,4), b=rect("b","wall",111,84,1,2);
  a.vx=16*U; b.vx=-4*U;
  expect(contact(a,b)).toBe(7/20);
  expect(contact(b,a)).toBe(7/20);
  b.y++; expect(contact(a,b)).toBe(Infinity);
  b.y--; a.vx=b.vx; expect(contact(a,b)).toBe(Infinity);
  b.x=a.x-16; expect(contact(a,b)).toBe(0);
  b.vx=0; b.x=a.x-16; a.vx=0; b.vy=-22*U;
  expect(contact(a,b)).toBe(1);
  // A thin panel sits entirely between successive shot boxes.
  const s=create();
  const panel={...rect("thin","gate",137,119,1,8),terrain:true,hp:3};
  s.terrain.push(panel);
  const bolt=shot(s,"pulse");
  bolt.vx=16*U;
  settle(s);
  expect([s.destroyed,s.score,bolt.retired]).toEqual([1,40,true]);
  expect(hit(s,bolt,{id:"other",hp:12})).toBe(false);
});

test("all eight movement directions, equipment, sustained fire and explicit release coexist",()=>{
  for (const [x,y] of [[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]]) {
    const s=create();
    tick(s,B.fire|B.missile|B.charge,B.fire|B.missile|B.charge,x,y);
    expect([s.p.x,s.p.y]).toEqual([93*U+x*(x&&y?34:48),132*U+y*(x&&y?34:48)]);
    expect(s.bolts.map(a=>a.kind)).toEqual(["pulse","missile"]);
  }
  const s=create();
  for (let n=0;n<60;n++) tick(s,B.fire|B.charge|B.missile);
  expect([s.shots,s.p.ammo,s.p.charge]).toEqual([13,5,60]);
  tick(s,B.precision,B.release|B.swap|B.module|B.speed,1);
  expect([s.p.vx,s.p.speed,s.p.weapon,s.p.module.state]).toEqual([16,2,"fan","rear"]);
  expect(s.bolts.find(b=>b.kind==="lance").power).toBe(72);
  tick(s,B.fire);
  const volley=s.bolts.filter(b=>b.kind==="fan");
  expect(new Set(volley.map(a=>a.id)).size).toBe(3);
  expect(new Set(volley.map(a=>a.attack)).size).toBe(1);
  tick(s,B.fire,B.swap);
  expect([s.p.weapon,s.p.cooldown,s.p.ammo,s.shots]).toEqual(["rail",10,5,15]);
  for (let n=0;n<30;n++) tick(s,B.charge);
  tick(s);
  expect(s.p.charge).toBe(0);
  expect(s.events.some(e=>e.kind==="lance")).toBe(false);
});

test("an interrupted sortie retires the canonical bolt and membership before a fresh visit",()=>{
  const s=create(undefined,"practice");
  tick(s,B.fire);
  const b=s.bolts[0],id=s.formations[0].id;
  tick(s,0,B.next);
  tick(s);
  const enemy=s.enemies[0],hp=enemy.hp;
  expect(s.formations[0].id).not.toBe(id);
  expect([s.assists,s.stats.retiredFormations,s.stats.retired,b.retired]).toEqual([1,1,1,true]);
  expect(hit(s,b,enemy)).toBe(false);
  expect(enemy.hp).toBe(hp);
});

test("rail cadence is per target including guard contacts, ordinary lance spends once per target",()=>{
  const s=create(),a={...rect("A","gunship",0,0,12,12),hp:200},b={...a,id:"B"};
  const rail=shot(s,"rail",10),lance=shot(s,"lance",15),times=[];
  for (let t=1;t<=20;t++) {
    s.tick=t; a.guard=t===1;
    if (hit(s,rail,a)) times.push(t);
    hit(s,rail,a); hit(s,rail,b); hit(s,lance,b);
  }
  expect(times).toEqual([1,7,13,19]);
  expect([a.hp,b.hp,s.hits]).toEqual([170,145,8]);
  expect(s.events.filter(e=>e.type==="blocked")).toHaveLength(1);
});

test("module spends one intercept, rear re-dock cannot sweep through the pilot and power is recoverable",()=>{
  const s=create(),p=s.p,m=p.module;
  const launch=()=>projectile(s,"foe","attack","dart",true,128*U,135*U,6,6,-48,0,1,180);
  launch(); launch(); settle(s);
  expect([s.stats.blocks,m.cd,m.state,s.bolts.length]).toEqual([1,105,"broken",1]);
  for (let t=0;t<105;t++) move(s,idle,0);
  move(s,idle,B.module);
  expect([m.id,m.state,m.vx]).toEqual(["kite","rear",0]);
  p.power=2;
  hurt(s,s.bolts[0]); hurt(s,s.bolts[0]);
  expect([s.items.length,p.power,p.hp]).toEqual([1,1,9]);
  p.x=s.items[0].x;
  for (let i=0;i<12;i++) collect(s);
  expect(p.power).toBe(1);
  collect(s); collect(s);
  expect([s.items.length,p.power]).toEqual([0,2]);
});

test("rigid offsets survive losing a member and replacement uses a fresh generation",()=>{
  const s=create(),f=formation(s,"escort",128,"FCF");
  const [left,mother,right]=s.enemies, original=[cx(right)-cx(mother),cy(right)-cy(mother)];
  for (let t=1;t<=146;t++) {
    if (t===80) { s.enemies.shift(); regroup(s); }
    march(s);
    if (cx(right)-cx(mother)!==original[0] || cy(right)-cy(mother)!==original[1])
      throw Error("lost rigid offset at "+t);
  }
  expect(f.members).not.toContain(left.id);
  expect(f.members).toHaveLength(3);
  expect(s.enemies.find(a=>a.slot===0).id).toBe(left.id+"r");
  s.enemies=[]; regroup(s);
  expect([s.formations.length,s.stats.retiredFormations]).toEqual([0,1]);
});

test("rotation changes offsets, split deliberately separates and reassembles",()=>{
  for (const kind of ["circle","split","line","wedge"]) {
    const s=create(),f=formation(s,kind,132,"FFFF");
    const delta=()=>[s.enemies[1].x-s.enemies[0].x,s.enemies[1].y-s.enemies[0].y];
    const original=delta();
    for (let t=1;t<=140;t++) march(s);
    if (["split","circle"].includes(kind)) expect(delta()).not.toEqual(original);
    else expect(delta()).toEqual(original);
    for (let t=141;t<=224;t++) march(s);
    expect(delta()).toEqual(original);
    expect(f.members).toHaveLength(4);
  }
});

test("safe spawn and actual firing window are separately enforced with exact warning and recovery",()=>{
  const s=create(),a=rect("target","drone",176,131,10,10);
  expect(safeSpawn(s,a)).toBe(true);
  a.x--; expect(safeSpawn(s,a)).toBe(false);
  formation(s,"line",135,"FF");
  const [u,v]=s.enemies;
  u.rest=v.rest=0;
  expect(reserve(s,u)).toBe(false);
  u.x=v.x=310*U;
  expect(reserve(s,u,"ring")).toBe(true);
  expect(reserve(s,v,"fan")).toBe(false);
  v.rest=999;
  expect(threat(s)).toBe(2);
  for (s.tick=1;s.tick<=42;s.tick++) schedule(s);
  expect(s.bolts).toHaveLength(0);
  schedule(s);
  expect([s.bolts.length,u.rest,s.stats.minWarning,threat(s)]).toEqual([8,87,43,2]);
  s.enemies=[v]; schedule(s);
  expect(threat(s)).toBe(2);
  for (let n=0;n<184;n++) { settle(s); schedule(s); }
  expect([s.bolts.length,threat(s)]).toEqual([0,0]);
});

test("emitter destroyed during warning cannot launch, phase transitions cannot double settle",()=>{
  for (let level=0;level<LEVELS.length;level++) {
    const s=create();
    s.level=level;
    guardian(s);
    for (let i=0;i<100;i++) advanceBoss(s);
    const wing=part(s,"wing"),core=part(s,"core"),relay=part(s,"relay");
    wing.rest=0;
    expect(reserve(s,wing,"beam")).toBe(true);
    const strike=t=>hit(s,shot(s,"lance",999),t);
    strike(wing); strike(wing); strike(core);
    expect(core.hp).toBe(core.maxHp);
    s.enemies=s.enemies.filter(a=>a.hp);
    schedule(s);
    expect([s.reservations.length,s.items.length,s.kills]).toEqual([0,1,1]);
    strike(relay);
    s.enemies=s.enemies.filter(a=>a.hp);
    core.rest=56;
    for (let phase=2;phase<=3;phase++) {
      strike(core); strike(core);
      expect([s.boss.phase,s.boss.guard,core.rest]).toEqual([phase,true,56]);
      for (let n=0;n<38;n++) advanceBoss(s);
      expect(core.guard).toBe(false);
    }
    strike(core); strike(core);
    expect(s.terrain).toHaveLength(2);
    expect(s.events.filter(e=>e.type==="phase").map(e=>e.amount)).toEqual([2,3]);
    expect([s.stats.clears,s.kills,s.score]).toEqual([1,3,4100]);
  }
});

test("prism reflection, seeker steering, alternate lanes and spiral curvature have distinct paths",()=>{
  const s=create();
  formation(s,"line",180,"T");
  const a=s.enemies[0];
  a.x=365*U; a.rest=0;
  s.p.weapon="prism";
  control(s,{...idle,held:1},1);
  const b=s.bolts[0];
  b.y=17*U;
  expect(b.vy).toBeLessThan(0);
  const seeker=shot(s,"seeker");
  const spiral=projectile(s,"enemy","turn","spiral",true,280*U,70*U,6,6,-32,0,1,184);
  settle(s);
  expect([b.vy>0,seeker.vy>0]).toEqual([true,true]);
  for (let k=0;k<16;k++) settle(s);
  expect(spiral.vy).toBeLessThan(0);
  reserve(s,a,"lane");
  const first=s.reservations[0].vectors;
  for (let i=0;i<43;i++) { s.tick++; schedule(s); }
  s.reservations=[]; a.rest=0;
  reserve(s,a,"lane");
  expect(s.reservations[0].vectors).not.toEqual(first);
});
