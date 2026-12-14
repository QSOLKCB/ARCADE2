import {test,expect} from "bun:test";
import {FixedClock} from "../vendor/vanillajs/time.js";
import {B} from "../resistance/actions.js";
import {LEVELS,GROUND} from "../resistance/levels.js";
import {create,step,snapshot,digest,previewVolley,U,MAX_HP,DT} from "../resistance/sim.js";
import {route} from "../scripts/resistance-route.js";

const idle = {x:0,ax:0,ay:0,held:0,pressed:0,order:0};
const east = {...idle,x:127,held:B.fire};
const feet = s => (s.p.y+s.p.h)/U;
function advance(s,ticks,i=idle) {
  for (let n=0;n<ticks;n++) step(s,i);
}

test("seven authored stages have clear deployment points, objective decks and four elevated exits",()=>{
  expect(new Set(LEVELS.map(l=>l.name)).size).toBe(7);
  expect(LEVELS.filter(l=>l.exitY<GROUND).length).toBe(4);
  for (const l of LEVELS) {
    const bounds = ([x,y,w,h])=>x>=0 && y>=0 && x+w<=l.width && y+h<=l.height;
    expect([...l.platforms,...l.hazards,...l.ladders,...l.lifts].every(bounds)).toBe(true);
    expect(l.ladders.every(([x,y,w,h])=>y+h===GROUND &&
      l.platforms.some(([a,b,c])=>b===y && a<=x && a+c>=x+w))).toBe(true);
    for (const x of [68,l.checkpoint]) {
      const clear = ([left,,w])=>x+14<=left || x>=left+w;
      expect([...l.hazards,...l.crates.map(([a])=>[a,0,20]),...l.barricades.map(a=>[a,0,28])].every(clear)).toBe(true);
    }
  }
});

test("rotary turns on edges, keeps the last octant while moving, and accepts direct override",()=>{
  const s=create("rotary");
  const directions = [[1,-1],[0,-1],[-1,-1],[-1,0],[-1,1],[0,1],[1,1],[1,0]];
  const turn = {...east,held:B.fire|B.ccw,pressed:B.ccw};
  for (const expected of directions) {
    step(s,turn);
    advance(s,2,{...turn,pressed:0});
    step(s,east);
    expect([s.p.ax,s.p.ay]).toEqual(expected);
  }
  step(s,{...turn,pressed:B.cw|B.ccw});
  expect([s.p.ax,s.p.ay]).toEqual([1,0]);
  step(s,{...east,ax:-1,ay:-1,pressed:B.cw});
  advance(s,2,east);
  expect([s.p.ax,s.p.ay,s.p.vx,s.shots]).toEqual([-1,-1,2*U,6]);
  const direct=create();
  step(direct,{...east,ax:-1,ay:-1});
  step(direct,turn);
  expect([direct.p.ax,direct.p.ay]).toEqual([1,0]);
});

test("ladder traversal supports pausing on a rung, jumping away and downward return",()=>{
  const s=create();
  advance(s,107,east);
  const climb={...idle,held:B.up|B.fire};
  advance(s,40,climb);
  advance(s,18);
  expect([feet(s),s.p.climbing]).toEqual([340,true]);
  step(s,{...climb,pressed:B.jump,held:climb.held|B.jump});
  expect(s.p.climbing).toBe(false);
  expect(s.p.vy).toBeLessThan(0);
  expect(s.jumps).toBe(1);
  advance(s,110,climb);
  expect([feet(s),s.p.grounded]).toEqual([220,true]);
  advance(s,100,{...idle,held:B.down});
  expect([feet(s),s.p.grounded]).toEqual([GROUND,true]);
});

test("one held Pulse cadence survives a climb, leap, fall, crawl and rotary turns",()=>{
  const s=create("rotary"),shots=[],poses=new Set();
  for (let t=1;t<=285;t++) {
    let held=B.fire;
    if (t>107 && t<150) held|=B.up;
    if (t>=150 && t<182) held|=B.jump;
    if (t>=245) held|=B.crouch;
    const turn=t%31===0?B.ccw:0;
    step(s,{...east,x:t>107&&t<150?0:127,held:held|turn,pressed:turn|(t===150?B.jump:0)});
    if (s.lastShot!==t) continue;
    shots.push(t);
    const p=s.p;
    poses.add(p.climbing?"climb":p.crouch&&p.vx?"crawl":p.grounded?"run":p.vy<0?"rise":"fall");
  }
  expect(poses).toEqual(new Set(["run","climb","rise","fall","crawl"]));
  expect(shots).toEqual(Array.from({length:48},(_,n)=>1+6*n));
});

test("practice death preserves the rescue, locker history and partially spent inventory",()=>{
  const s=create("rotary","practice");
  for (const i of route("rescue","rotary")) {
    if (i.order) break;
    step(s,i);
  }
  expect([s.armoury,s.hp,s.rescues,s.keys]).toEqual([true,10,1,5]);
  for (const order of [10,1,3,-1]) step(s,{...idle,order}); // Repair at full HP, Core, Arc, deploy
  const inventory=()=>[s.rescues,s.keys,s.keysSpent,s.upgrade,s.gun,s.ammo,s.charges,s.stores[0].filter(Boolean).length];
  advance(s,30,{...east,ax:-1,held:B.fire|B.secondary});
  expect(inventory()).toEqual([1,0,6,1,"arc",19,5,2]);
  advance(s,210,{...idle,x:127});
  for (let n=0;n<1800&&!s.deaths;n++) step(s,idle);
  expect([s.level,s.deaths,s.hp,s.p.x/U]).toEqual([1,1,MAX_HP,68]);
  expect(inventory()).toEqual([1,0,6,1,"arc",19,5,2]);
});

test("ride the moving harbour lift to free the first operator without touching a ladder",()=>{
  const s=create();
  let carried=0;
  for (let t=1;t<=595;t++) {
    const jump=t>=298&&t<332 || t>=529&&t<563;
    step(s,{...east,ax:1,x:t<=231?127:t>=529?-127:0,
      held:B.fire|(jump?B.jump:0),pressed:t===298||t===529?B.jump:0});
    if (s.p.grounded && s.p.y+s.p.h===s.lifts[0].y) carried++;
    if (t===528) expect(feet(s)).toBe(220);
  }
  expect(carried).toBeGreaterThan(170);
  expect(s.inReach).toBe(true);
  const keys=s.keys;
  const use={...idle,held:B.use,pressed:B.use};
  step(s,use);
  step(s,idle);
  step(s,use);
  expect([s.keys,s.rescues,s.prisoner.freed]).toEqual([keys-1,1,true]);
});

test("vault the supplies and approach the same cell without a key",()=>{
  const s=create();
  for (let t=1;t<=240;t++) {
    const ladder=t>107&&t<=207;
    step(s,{...idle,x:ladder?0:127,held:ladder?B.up:t>=32&&t<66?B.jump:0,pressed:t===32?B.jump:0});
  }
  expect([s.inReach,s.keys]).toEqual([true,0]);
  step(s,{...idle,pressed:B.use});
  expect([s.keysSpent,s.rescues,s.prisoner.freed]).toEqual([0,0,false]);
});

test("practice preserves completed encounters on death and a competitive attempt stops",()=>{
  for (const category of ["practice","any"]) {
    const s=create("direct",category);
    for (const i of route().slice(0,813)) step(s,i);
    expect(s.checkpoint).toBe(category==="practice");
    const keys=s.keys;
    while (!s.deaths && s.tick<2500) step(s,{...idle,x:127});
    expect([s.deaths,s.keys,s.enemies.find(e=>e.gate).hp]).toEqual([1,keys,0]);
    if (category==="practice") {
      expect([s.p.x/U,s.hp,s.ended,s.bullets.length,s.incoming.length]).toEqual([LEVELS[0].checkpoint,MAX_HP,null,0,0]);
      expect(s.p.inv).toBeGreaterThan(0);
    } else {
      expect([s.ended,s.hp]).toEqual(["lost",0]);
      const before=snapshot(s);
      advance(s,4,east);
      expect(snapshot(s)).toEqual(before);
    }
  }
});

test("the low path cannot settle a summit exit and the armoury accepts no field inputs",()=>{
  const s=create("direct","any"),inputs=route();
  const leave=inputs.findIndex(i=>i.order===-1);
  for (const i of inputs.slice(0,leave)) step(s,i);
  expect(s.armoury).toBe(true);
  const before=snapshot(s);
  expect(()=>step(s,east)).toThrow("invalid Resistance input");
  expect(snapshot(s)).toEqual(before);
  advance(s,20);
  expect(s.localTick).toBe(before.localTick);
  expect(s.tick).toBe(before.tick+20);
  for (const i of inputs.slice(leave)) {
    if (i.held&B.up) break;
    step(s,i);
  }
  expect(s.level).toBe(1);
  advance(s,200,east);
  expect(s.p.x/U).toBeGreaterThan(LEVELS[1].exit);
  expect([s.armoury,s.level,feet(s)]).toEqual([false,1,GROUND]);
});

test("a machine telegraphs an invulnerable wind-up, then opens for a counterattack",()=>{
  const s=create("direct","any"),inputs=route();
  let tracker;
  for (const i of inputs) {
    step(s,i);
    const e=s.enemies.find(e=>e.type==="crusher"&&e.active);
    if (e?.cooldown===18) {tracker=e; break;}
  }
  expect(tracker.shielded).toBe(true);
  const before=snapshot(s), hp=tracker.hp;
  const warning=previewVolley(s,tracker);
  expect(warning).toHaveLength(1);
  expect(snapshot(s)).toEqual(before);
  advance(s,17,east);
  expect([tracker.shielded,tracker.hp]).toEqual([true,hp]);
  step(s,east);
  expect(tracker.shielded).toBe(false);
  expect(tracker.cooldown).toBeGreaterThanOrEqual(60);
  advance(s,40,east);
  expect(tracker.hp).toBeLessThan(hp);
});

const receipts = {
  any:{splits:[1763,3836,6002,8376,10638,13003,16032],score:36375,
    direct:"14942c715909843395094aecb5d2589278a0c8573bc75e47b26ecfe26ab342b9",
    rotary:"c9e08616e3d63571ec011a8626c5d4ddff55966f8a2a6502a65e0a5e6b8cf515"},
  rescue:{splits:[2039,4376,6890,9593,12186,14995,18396],score:44075,
    direct:"f0445f3ccc93361b85ea32b736de4670b380700daa829c2b3660414981babd23",
    rotary:"e767f65b436c832da6b499997a0383fc2ae969fee5fb1158901203ca8a0915f0"},
  100:{splits:[2382,4949,7714,10687,13500,16483,19814],score:49175,
    direct:"cc7b4ca03c180e86035509a7d9780bb5bc40c4c6cfa79c29b16e48eba13e18cc",
    rotary:"10ad0ebce6cbcfb370255e8d4430f4c1f4a7f6506115feba8d31365c6ad1db89"}
};
for (const [category,expected] of Object.entries(receipts)) {
  test(category+" fixed keyboard streams complete all stages in both profiles",async()=>{
    for (const profile of ["direct","rotary"]) {
      const s=create(profile,category),inputs=route(category,profile),splits=[];
      const clock=new FixedClock({step:DT,maxSteps:6}),phases=new Set();
      let at=0,peak=0;
      const group=profile==="direct"?1:6;
      function tick() {
        const level=s.level;
        step(s,inputs[at++]);
        if (s.level!==level || s.ended) splits.push(s.tick);
        peak=Math.max(peak,s.incoming.length);
        for (const e of s.enemies) if (e.active && e.gate) phases.add(e.type+e.phase);
      }
      for (let n=0;n<inputs.length;n+=group) clock.advance(DT*Math.min(group,inputs.length-n),tick);
      expect(peak).toBeLessThanOrEqual(12);
      expect(splits).toEqual(expected.splits);
      expect([s.ended,s.deaths,s.score,s.tick]).toEqual(["won",0,expected.score,inputs.length]);
      expect([s.rescues,s.secrets]).toEqual([category==="any"?0:7,category==="100"?7:0]);
      expect([s.gun,s.special,s.secondaryShots]).toEqual(["pulse",null,0]);
      expect([s.upgrade,s.keysSpent]).toEqual(category==="100"?[1,15]:[0,s.rescues]);
      expect(inputs.some(i=>i.order>0)).toBe(category==="100");
      expect(inputs.some(i=>i.pressed&B.ccw)).toBe(profile==="rotary");
      for (const phase of ["crusher2","oracle3","boss3"]) expect(phases.has(phase)).toBe(true);
      expect(await digest(s)).toBe(expected[profile]);
    }
  });
}
