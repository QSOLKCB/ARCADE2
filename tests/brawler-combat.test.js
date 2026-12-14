import {test,expect} from "bun:test";
import {B,U,PROFILES} from "../brawler/actions.js";
import {create,step,snapshot,LIMIT} from "../brawler/sim.js";
import {active,canChain,MOVES,specification} from "../brawler/moves.js";
import {begin,settle} from "../brawler/combat.js";
import {place,equip,drop,load,encounter,FOES} from "../brawler/world.js";
import {LEVELS} from "../brawler/levels.js";

// Constructed fixtures isolate contacts and frame boundaries. Reachability
// lives separately in brawler-records.test.js and starts at the real spawn.
const input=(pressed=0,x=0,y=0,held=pressed)=>({x,y,held,pressed});
const idle=input();
function fixture(profile="juno",dx=28,dy=0) {
  const s=create(profile);
  s.items=[]; s.zones=[];
  s.enemies.length=1;
  const e=s.enemies[0];
  Object.assign(e,{x:s.p.x+dx*U,y:s.p.y+dy*U,hp:999,maxHp:999,stun:999});
  return s;
}
function advance(s,n,i=idle) {
  for (let j=0;j<n;j++) step(s,i);
}
function until(s,check,i=idle) {
  for (let n=0;n<240;n++) {
    if (check()) return;
    step(s,i);
  }
  throw Error("condition timed out at "+s.tick+" after "+s.stats.last);
}
const finish=s=>until(s,()=>!s.p.attack && !s.hitstop);
function startEnemy(s,key,eta=1) {
  const e=s.enemies[0];
  e.stun=0;
  begin(s,e,key);
  e.attack.age=e.attack.startup-eta;
  return e;
}

test("every move has a bounded startup, active interval, recovery and explicit cancel policy",()=>{
  for (const kind of [...PROFILES,...Object.keys(FOES)]) for (const key in MOVES) {
    const m=specification(kind,key);
    const complete=["startup","active","recovery","damage","reach","depth","knock","stun","cadence"]
      .every(field=>Number.isInteger(m[field]) && m[field]>=0);
    expect(complete && m.active>0 && m.recovery>0 && typeof m.interruptible==="boolean").toBe(true);
    expect([m.startup-1,m.startup,m.startup+m.active-1,m.startup+m.active].map(age=>active({...m,age})))
      .toEqual([false,true,true,false]);
    expect(m.cancel!==null).toBe(m.follow.length>0);
  }
});

test("all declared player links execute at the first and last legal ages, never one tick outside",()=>{
  const presses={light:B.light,second:B.light,heavy:B.heavy,kick:B.kick,launcher:B.heavy,juggle:B.light,throw:B.grab};
  for (const kind of PROFILES) for (const [key,move] of Object.entries(MOVES)) {
    for (const next of move.follow) for (const end of [0,1]) {
      const s=fixture(kind);
      if (key==="knee") step(s,input(B.grab));
      begin(s,s.p,key);
      const m=s.p.attack, [first,last]=m.cancel;
      expect([first-1,first,last,last+1].map(age=>canChain(m,next,age))).toEqual([false,true,true,false]);
      expect(canChain(m,"special",first)).toBe(false);
      m.age=m.cancel[end]-1;
      step(s,input(presses[next],0,next==="launcher" ? -1 : 0));
      expect([s.p.attack.key,s.p.attack.id,s.p.attack.age]).toEqual([next,m.id+1,0]);
    }
  }
});

test("short taps during startup and hitstop produce both jab finishers on every fighter",()=>{
  for (const kind of PROFILES) for (const button of [B.heavy,B.kick]) {
    const s=fixture(kind);
    step(s,input(B.light));
    step(s,input(B.light));
    expect(s.buffer.key).toBe("second");
    const due=s.buffer.due;
    until(s,()=>s.p.attack?.key==="second");
    expect(s.time).toBe(due);
    until(s,()=>s.hitstop>0);
    const t=s.time,freeze=s.hitstop,age=s.p.attack.age;
    step(s,input(button));
    advance(s,freeze-1);
    expect([s.time,s.p.attack.age,s.hitstop]).toEqual([t,age,0]);
    expect(s.buffer.key).toBe(button===B.heavy ? "heavy" : "kick");
    finish(s);
    expect([s.stats.hits,s.stats.accepted,s.stats.executed,s.stats.expired]).toEqual([3,3,3,0]);
  }
});

test("blocked jab opens a counter and runner and launcher have usable follow-ups",()=>{
  const s=fixture();
  const e=startEnemy(s,"jab");
  step(s,input(B.guard));
  expect([s.stats.blocks,s.p.hp]).toEqual([1,s.p.maxHp]);
  step(s,input(B.light));
  until(s,()=>s.p.attack?.key==="counter");
  until(s,()=>s.stats.hits===1);
  expect(e.hp).toBeLessThan(999);
  const run=fixture("juno",105);
  advance(run,20,input(0,1));
  step(run,input(B.light,1));
  expect(run.p.attack.key).toBe("run");
  step(run,input(B.kick));
  finish(run);
  expect(run.stats.hits).toBe(2);
  for (const profile of PROFILES) {
    const air=fixture(profile);
    step(air,input(B.heavy,0,-1));
    step(air,input(B.light));
    until(air,()=>air.stats.hits===2);
    expect(air.p.attack.key).toBe("juggle");
    expect(air.enemies[0].z>0 && air.p.z>0).toBe(true);
  }
});

test("interruption, busy buffer, closed cancel, stage change and time cap resolve explicitly",()=>{
  const s=fixture();
  startEnemy(s,"jab",2);
  step(s,input(B.light));
  step(s,input(B.light));
  expect([s.stats.accepted,s.stats.executed,s.stats.expired,s.buffer]).toEqual([2,1,1,null]);
  expect(s.stats.expiry).toContain("interrupted");
  const b=fixture();
  step(b,input(B.light));
  step(b,input(B.special));
  expect(b.stats.rejected).toBe(1);
  step(b,input(B.kick));
  step(b,input(B.heavy));
  expect([b.buffer.key,b.stats.rejected]).toEqual(["kick",2]);
  b.tick=LIMIT-1;
  step(b,idle);
  expect([b.ended,b.stats.expired,b.buffer]).toEqual(["limit",1,null]);
  const end=fixture();
  end.enemies=[]; end.wave=LEVELS[0].waves.length;
  end.gate=end.exit;
  end.p.x=end.exit-2*U;
  step(end,input(B.light));
  step(end,input(B.heavy,1));
  step(end,input(0,1));
  expect([end.level,end.buffer,end.stats.expired]).toEqual([1,null,1]);
});

test("ordinary active frames settle once per target and simultaneous strikes trade",()=>{
  const s=fixture();
  startEnemy(s,"jab",4);
  step(s,input(B.light));
  advance(s,2);
  expect(s.stats.hits).toBe(0);
  step(s,idle);
  expect(s.contacts.map(h=>[h.target,h.damage])).toEqual([[s.enemies[0].id,10],[1,7]]);
  expect(s.stats.interruptions).toBe(2);
  expect(s.reservation).toBe(0);
  const one=fixture();
  one.enemies.push({...one.enemies[0],id:one.next++});
  step(one,input(B.light));
  finish(one);
  expect(one.enemies.map(e=>e.hp)).toEqual([989,989]);
  const multi=fixture();
  const times=[];
  step(multi,input(B.special));
  while (multi.p.attack) {
    step(multi,idle);
    if (multi.contacts.length) times.push(multi.time);
  }
  expect(times).toEqual([4,10,16]);
  expect(multi.enemies[0].down).toBeGreaterThan(0);
});

test("depth, reach and facing edges, rear kick, jump elevation and directional dodge",()=>{
  for (const [dx,dy,hits] of [[43,15,1],[43,16,0],[44,0,0],[-20,0,0]]) {
    const s=fixture("juno",dx,dy);
    step(s,input(B.light));
    finish(s);
    expect(s.stats.hits).toBe(hits);
  }
  const rear=fixture("juno",-31);
  step(rear,input(B.kick,0,0,B.guard|B.kick));
  expect([rear.p.face,rear.p.attack.face,rear.p.attack.key]).toEqual([1,-1,"rear"]);
  finish(rear);
  expect(rear.stats.hits).toBe(1);
  const s=fixture();
  startEnemy(s,"sweep",13);
  step(s,input(B.jump));
  advance(s,13);
  expect(s.p.z).toBeGreaterThan(30*U);
  expect(s.p.grounded).toBe(false);
  step(s,input(B.kick));
  expect(s.p.attack.key).toBe("air");
  until(s,()=>s.p.grounded);
  expect([s.stats.received,s.stats.hits,s.p.z]).toEqual([0,1,0]);
  const dodge=fixture();
  startEnemy(dodge,"jab");
  step(dodge,input(B.dodge,-1,1));
  expect(dodge.p.vx<0 && dodge.p.vy>0 && dodge.p.inv>0).toBe(true);
  advance(dodge,40,input(0,0,0,B.dodge));
  expect([dodge.p.dodge,dodge.p.evade,dodge.stats.received]).toEqual([0,0,0]);
});

test("a dodge tap retains its direction through hitstop and jumps resolve before simultaneous strikes",()=>{
  for (const button of [B.dodge,B.jump|B.light]) {
    const s=create();
    until(s,()=>s.hitstop>0,input(0,0,0,B.guard));
    step(s,input(button,0,-1));
    advance(s,s.hitstop+1);
    if (button===B.dodge) expect([s.p.dx,s.p.dy,s.p.dodge]).toEqual([0,-1,14]);
    else expect([s.p.attack.key,s.p.grounded]).toEqual(["air",false]);
  }
});

test("movement coexists with held attacks while edge actions require a fresh press",()=>{
  const s=fixture("juno",250);
  const start=s.p.x;
  const times=[];
  for(let n=0;n<68;n++) {
    step(s,input(n ? 0 : B.light,1,-1,B.light|B.special|B.grab|B.jump|B.dodge));
    if (!s.p.attack.age) times.push([s.time,s.p.attack.key]);
  }
  expect(times).toEqual([[1,"light"],[7,"second"],[26,"light"],[32,"second"],[51,"light"],[57,"second"]]);
  expect(s.p.x>start && s.p.y<198*U && s.p.grounded && !s.p.grab && !s.p.dodge).toBe(true);
});

test("grabs have reciprocal ownership, one knee, throw, body collision and recovery",()=>{
  const s=fixture();
  const e=s.enemies[0];
  s.enemies.push({...e,id:s.next++,x:e.x+53*U});
  step(s,input(B.grab));
  expect([s.p.grab,e.heldBy]).toEqual([e.id,1]);
  step(s,input(B.light));
  step(s,input(B.grab));
  until(s,()=>e.down>0);
  expect([e.heldBy,s.p.grab,s.stats.hits]).toEqual([0,0,2]);
  until(s,()=>!e.down);
  expect(s.stats.hits).toBe(3);
  expect(e.inv).toBeGreaterThan(0);
  advance(s,10);
  expect([e.inv,e.grounded]).toEqual([0,true]);
  const hostile=fixture();
  const foe=startEnemy(hostile,"clinch");
  step(hostile,input(B.guard));
  expect([foe.grab,hostile.p.heldBy]).toEqual([1,foe.id]);
  advance(hostile,17);
  expect([foe.grab,hostile.p.heldBy,hostile.stats.received]).toEqual([0,0,16]);
  expect(hostile.p.down).toBeGreaterThan(0);
});

test("item transfers, enemy disarm, final durability and thrown impacts conserve each object",()=>{
  for (const kind of ["pipe","club","bottle","crate"]) {
    const s=fixture();
    const o=place(s,kind,s.p.x,s.p.y);
    step(s,input(B.grab));
    expect([s.p.weapon,o.owner]).toEqual([o.id,1]);
    expect(equip(s.enemies[0],o)).toBe(false);
    drop(s,s.p);
    expect([s.p.weapon,o.owner]).toEqual([0,0]);
    step(s,input(B.grab));
    step(s,input(B.grab));
    until(s,()=>o.flying);
    expect([s.p.weapon,o.owner,s.items.length]).toEqual([0,0,1]);
    expect(equip(s.p,o)).toBe(false);
    finish(s);
    expect([s.stats.hits,s.items.length]).toEqual([1,0]);
  }
  const s=fixture(),e=s.enemies[0];
  e.kind="carrier";
  const o=place(s,"pipe",e.x,e.y);
  equip(e,o);
  step(s,input(B.light));
  finish(s);
  expect([e.weapon,o.owner,o.x]).toEqual([0,0,124*U]);
  const b=fixture();
  const bottle=place(b,"bottle",b.p.x,b.p.y);
  step(b,input(B.grab));
  step(b,input(B.light));
  finish(b);
  expect([b.p.weapon,bottle.uses,b.items.length,b.stats.hits]).toEqual([0,0,0,1]);
  step(b,input(B.light));
  expect(b.p.attack.key).toBe("light");
});

test("stage props, food, protection and hazard pulses use the shared settlement path",()=>{
  const s=fixture();
  const o=place(s,"barrel",s.p.x+18*U,s.p.y,"food");
  step(s,input(B.heavy));
  until(s,()=>!o.hp);
  expect(s.contacts.some(c=>c.target===o.id && c.damage===15)).toBe(true);
  expect(s.items.map(i=>i.kind)).toEqual(["food"]);
  s.p.hp=40;
  place(s,"shield",s.p.x,s.p.y);
  advance(s,6);
  expect([s.p.hp,s.p.shield,s.items.length]).toEqual([80,540,0]);
  const z={x:s.p.x,y:s.p.y,w:200*U,h:80*U,dir:0,period:150,offset:0};
  s.zones.push(z);
  s.local=149;
  step(s,idle);
  expect(s.contacts.find(c=>c.target===1).damage).toBe(7);
  advance(s,17);
  expect(s.stats.received).toBe(7);
});

test("all authored spawns stand clear, each boss changes patterns and has a punishable recovery",()=>{
  const s=create();
  for (const [level,l] of LEVELS.entries()) {
    load(s,level);
    expect(s.items.filter(o=>o.kind==="tape")).toHaveLength(2);
    for (let n=0;n<l.waves.length;n++) {
      if (n) {
        s.enemies=[];
        s.p.x=l.waves[n][0]*U;
        encounter(s);
      }
      for (const e of s.enemies) expect(Math.abs(e.x-s.p.x)).toBeGreaterThan(90*U);
    }
    const boss=s.enemies.find(e=>e.boss);
    expect(boss.name).toBe(l.boss);
    expect(l.patterns[0]).not.toEqual(l.patterns[1]);
    for (const key of l.patterns.flat()) {
      expect(MOVES[key].startup).toBeGreaterThanOrEqual(15);
      expect(MOVES[key].recovery).toBeGreaterThanOrEqual(20);
    }
    boss.x=s.p.x+28*U; boss.y=s.p.y; boss.hp=Math.floor(boss.maxHp/2)+1;
    begin(s,s.p,"heavy");
    s.p.attack.age=s.p.attack.startup;
    settle(s);
    expect(boss.phase).toBe(2);
  }
});

test("enemy reservation lasts through the threat and never overlaps a second windup",()=>{
  const s=create("juno","practice");
  let peaks=0,old=0;
  for (let n=0;n<1500;n++) {
    step(s,input(0,0,0,B.guard));
    const threatening=s.enemies.filter(e=>e.attack && e.attack.age<e.attack.startup+e.attack.active);
    if (threatening.length && s.reservation!==old) peaks++;
    old=s.reservation;
    if (threatening.length>1 || threatening.some(e=>e.id!==s.reservation)) throw Error("reservation violated");
  }
  expect(peaks).toBeGreaterThan(10);
});

test("survival cycles encounters in the same arena and isolated practice deaths respawn",()=>{
  const s=create("titan","survival");
  for (let n=0;n<12;n++) { s.enemies=[]; advance(s,65); }
  expect([s.level,s.wave,s.exit]).toEqual([0,13,440*U]);
  const practice=create("raven","practice");
  until(practice,()=>practice.enemies.some(e=>e.attack));
  const before=snapshot(practice);
  before.p.hp=0;
  expect(practice.p.hp).toBeGreaterThan(0);
  advance(practice,3000);
  expect(practice.deaths).toBeGreaterThan(0);
  expect(practice.ended).toBeNull();
});

test("lives, defeat and frozen terminal ticks follow each mode from spawn",()=>{
  for (const [mode,lives] of [["campaign",3],["survival",1],["any",1],["100",1]]) {
    const s=create("juno",mode);
    advance(s,5000);
    expect([s.deaths,s.ended,s.p.hp]).toEqual([lives,"lost",0]);
    const end=snapshot(s);
    step(s,input(B.special,1));
    expect(s).toEqual(end);
  }
});

test("gripping cannot trigger a throw on hold and the final opportunity honors the grip",()=>{
  const s=fixture();
  step(s,input(B.grab));
  advance(s,79,input(0,0,0,B.grab));
  expect(s.stats.hits).toBe(0);
  expect(s.p.grip).toBe(1);
  advance(s,1);
  expect([s.p.grab,s.enemies[0].heldBy]).toEqual([0,0]);
  step(s,input(B.grab));
  advance(s,78);
  step(s,input(B.heavy));
  finish(s);
  expect(s.stats.hits).toBe(1);
});

test("weapon durability counts a successful swing once across targets and a miss costs nothing",()=>{
  const s=fixture("juno",170);
  const pipe=place(s,"pipe",s.p.x,s.p.y);
  equip(s.p,pipe);
  step(s,input(B.light));
  finish(s);
  expect(pipe.uses).toBe(6);
  s.enemies[0].x=s.p.x+28*U;
  s.enemies.push({...s.enemies[0],id:s.next++,x:s.p.x+62*U});
  step(s,input(B.light));
  finish(s);
  expect([s.stats.hits,pipe.uses]).toEqual([2,5]);
});
