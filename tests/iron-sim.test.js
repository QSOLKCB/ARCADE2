import {test,expect} from "bun:test";
import {FixedClock} from "../vendor/vanillajs/time.js";
import {B} from "../core/input.js";
import {create, step, snapshot, digest, validInput, DT, U, LIMIT, MAX_HP} from "../iron/sim.js";
import {LEVELS, GROUND} from "../iron/levels.js";
import {route} from "../scripts/iron-route.js";

const idle = {x:0, ax:0, ay:0, held:0, pressed:0};
const right = {...idle,x:127};
const fire = {...idle,held:B.fire};
function advance(s,n,i=idle) {
  for (let k=0; k<n; k++) step(s,i);
}

test("all octants keep forward momentum, even when firing behind the runner", () => {
  const baseline = create();
  step(baseline,right);
  for (const ax of [-1,0,1]) for (const ay of [-1,0,1]) {
    const s = create();
    step(s,{...fire,x:127,ax,ay});
    const b = s.bullets[0];
    expect([s.p.x,s.p.vx]).toEqual([baseline.p.x,baseline.p.vx]);
    expect([Math.sign(b.dx)||0,Math.sign(b.dy)||0]).toEqual([ax||(!ay?1:0),ay]);
    expect(Math.abs(Math.hypot(b.dx,b.dy)-6*U)).toBeLessThan(1);
  }
  const left = create();
  step(left,{...fire,x:-127});
  expect(left.bullets[0].dx).toBe(-6*U);
});

test("held pulse follows one 6-tick clock through crouch, launch, aim changes and landing", () => {
  const s = create(), ticks = [];
  for (let n=0; n<100; n++) {
    const held = B.fire | (n<12 ? B.crouch : B.jump);
    step(s,{...idle,held,pressed:n===12?B.jump:0,ax:n%2?-1:1,ay:n%3-1});
    if (s.tick === s.lastShot) ticks.push(s.tick);
    if (n===0) expect(s.p.h).toBe(14*U);
    if (n===43) expect(s.p.y).toBe((GROUND-26-62)*U);
  }
  expect(ticks).toEqual(Array.from({length:17},(_,k)=>1+6*k));
  expect(s.jumps).toBe(1);
  expect(s.p.grounded).toBe(true);
  const tap = create();
  step(tap,{...idle,pressed:B.jump|B.fire});
  advance(tap,30);
  expect([tap.jumps,tap.shots,tap.p.grounded]).toEqual([1,1,true]);
});

test("ducking clears a sentry's high double shot and keeps the feet planted", () => {
  // Isolate a sentry so a second enemy cannot mask the high-lane result.
  function duel(held) {
    const s = create(), turret = s.enemies.find(e=>e.type==="sentry");
    s.enemies = [turret];
    turret.x = 172*U;
    advance(s,120,{...idle,held});
    expect(turret.volleys).toBe(2);
    expect(s.p.y+s.p.h).toBe(GROUND*U);
    return s.hp;
  }
  expect(duel(0)).toBe(MAX_HP-1);
  expect(duel(B.crouch)).toBe(MAX_HP);
});

test("prism breaks out of a crate, fans out and completes its last cooldown before pulse", () => {
  const s = create();
  advance(s,30,fire);
  expect(s.crates[0].hp).toBe(0);
  expect(s.pickups.some(k=>k.type==="prism")).toBe(true);
  while (s.gun==="pulse" && s.tick<100) step(s,right);
  expect([s.gun,s.ammo]).toEqual(["prism",36]);
  const first = s.tick+1;
  const up = {...fire,ay:-1};
  step(s,up);
  expect(s.bullets.filter(b=>b.type==="prism").map(b=>Math.sign(b.dx)||0)).toEqual([-1,0,1]);
  const ticks = [s.tick];
  for (let n=0; n<36*9; n++) {
    step(s,up);
    if (s.lastShot===s.tick) ticks.push(s.tick);
  }
  expect(ticks).toEqual(Array.from({length:37},(_,k)=>first+k*9));
  expect(s.gun).toBe("pulse");
});

test("one arc pierces the crate and strikes an overlapping target only once", () => {
  const s = create(), sentry = s.enemies.find(e=>e.type==="sentry");
  s.enemies = [sentry];
  sentry.x = 198*U;
  s.pickups = [{...s.pickups[0], x:s.p.x, y:s.p.y, type:"arc"}];
  step(s,fire);
  advance(s,22);
  expect([s.gun,s.shots,s.hits,s.crates[0].hp,sentry.hp]).toEqual(["arc",1,2,0,sentry.maxHp-3]);
  advance(s,23,fire);
  expect(s.shots).toBe(4);
  expect(s.ammo).toBe(18);
});

test("an airborne runner cannot bypass a live mid-stage Warden", () => {
  const s = create();
  for (const i of route().slice(0,475)) step(s,i);
  advance(s,112,right);
  step(s,{...right,held:B.jump,pressed:B.jump});
  advance(s,32,{...right,held:B.jump});
  const gate = s.enemies.find(e=>e.gate);
  expect(gate.hp).toBeGreaterThan(0);
  expect(s.p.y+s.p.h).toBeLessThan(gate.y);
  expect(s.p.x+s.p.w).toBe(gate.x);
});

test("crouch-jump drops through a catwalk once, never through the ground", () => {
  const s = create();
  for (const i of route("100").slice(0,318)) step(s,i);
  const prior = s.jumps;
  expect(s.p.y+s.p.h).toBe(178*U);
  const drop = {...idle,held:B.crouch|B.jump,pressed:B.jump};
  step(s,drop);
  expect(s.p.grounded).toBe(false);
  advance(s,60,{...drop,pressed:0});
  expect(s.p.y+s.p.h).toBe(GROUND*U);
  expect(s.jumps).toBe(prior);
  step(s,idle);
  step(s,drop);
  expect(s.jumps).toBe(prior+1);
  expect(s.p.vy).toBeLessThan(0);
});

test("practice checkpoints persist through death, competitive deaths are final", () => {
  for (const category of ["practice","any","100"]) {
    const s = create("flow",category);
    for (const i of route().slice(0,700)) step(s,i);
    expect(s.p.x).toBeGreaterThan(LEVELS[0].checkpoint*U);
    expect(s.checkpoint).toBe(category==="practice");
    while (!s.deaths && s.tick<2000) step(s,right);
    expect(s.deaths).toBe(1);
    if (category==="practice") {
      expect([s.hp,s.ended,s.p.x,s.incoming.length]).toEqual([MAX_HP,null,LEVELS[0].checkpoint*U,0]);
      expect(s.enemies.find(e=>e.gate).hp).toBe(0);
      expect(s.crates[0].hp).toBe(0);
    } else {
      expect(s.ended).toBe("lost");
      const end = snapshot(s);
      advance(s,3,fire);
      expect(snapshot(s)).toEqual(end);
    }
  }
});

test("invalid axes, foreign action bits and oversized masks are refused before mutation", () => {
  const s = create();
  for (const patch of [{x:128},{x:NaN},{ax:2},{ay:-2},{ax:0.5},{held:2**32+2},
    {pressed:2**32+1},{held:B.dash},{pressed:B.up},{held:-1},{pressed:"1"}]) {
    const i = {...idle,...patch};
    expect(validInput(i)).toBe(false);
    expect(()=>step(s,i)).toThrow("input");
  }
  expect(s.tick).toBe(0);
  expect(()=>create("classic")).toThrow();
  expect(()=>create("flow","any%")).toThrow();
  s.tick = LIMIT-1;
  advance(s,2);
  expect([s.tick,s.ended]).toEqual([LIMIT,"limit"]);
});

test("presentation changes to the detached snapshot cannot change state or cooldown", async () => {
  const s = create();
  step(s,fire);
  const before = await digest(s);
  const view = snapshot(s);
  view.p.x = 0;
  view.enemies[0].hp = 0;
  view.bullets[0].struck.push(1);
  view.timer.cooldown = 0;
  expect(await digest(s)).toBe(before);
  step(s,fire);
  expect(s.shots).toBe(1);
});

const campaigns = {
  any:{splits:[1440,3101,5212], secrets:0, score:14050,
    sha:"e0a38afb712fbbfe1e4e36ab48468fef2081c0745f4df7ed890f9e6714a295a2"},
  100:{splits:[1535,3197,5401], secrets:3, score:15700,
    sha:"023d444512d2565120a83a687efb4ece16c29e956d9bb0a49e175501c10b2e4a"}
};

test("each Sky Warden stops flat fire but remains beatable with pulse from the barrier", () => {
  const firstStage = route().slice(0,campaigns.any.splits[0]);
  for (const level of [0,1]) for (const tactic of ["flat","aim","jump"]) {
    const s = create("flow","any");
    if (level) for (const i of firstStage) step(s,i);
    const gate = s.enemies.at(-1);
    expect(gate.hover).toBe(true);
    const forward = {...right,held:B.fire};
    let atBarrier = 0;
    while (!s.ended && s.level===level && s.localTick<3000) {
      let input = forward;
      // Burn through every upgrade before even attempting to attack high.
      if (s.p.x+s.p.w===gate.x && s.gun==="pulse") {
        const phase = atBarrier++ % 68;
        if (tactic==="aim") input = {...forward,ax:1,ay:-1};
        if (tactic==="jump" && phase<34) {
          input = {...forward,held:B.fire|B.jump,pressed:phase===0?B.jump:0};
        }
      }
      step(s,input);
    }
    expect(atBarrier).toBeGreaterThan(0);
    if (tactic==="flat") {
      expect(s.ended).toBe("lost");
      expect(gate.hp).toBeGreaterThan(0);
    } else {
      expect(gate.hp).toBe(0);
      expect(s.level).toBe(level+1);
    }
  }
});

for (const [category,expected] of Object.entries(campaigns)) {
  test("input-only "+category+" completion, every boss phase and stable frame-partition receipt", async () => {
    const inputs = route(category);
    for (const group of [1,4]) {
      const s = create("flow",category), clock = new FixedClock({step:DT});
      const phases = new Set(), splits = [];
      let at = 0;
      function tick() {
        const level = s.level;
        step(s,inputs[at++]);
        if (s.level!==level || s.ended) splits.push(s.tick);
        if (s.level===2) {
          const boss = s.enemies.at(-1);
          if (boss.active) phases.add(boss.phase);
        }
      }
      for (let n=0; n<inputs.length; n+=group) {
        clock.advance(DT*Math.min(group,inputs.length-n),tick);
      }
      expect(splits).toEqual(expected.splits);
      expect([...phases]).toEqual([1,2,3]);
      expect([s.tick,s.ended,s.deaths,s.secrets,s.score]).toEqual([inputs.length,"won",0,expected.secrets,expected.score]);
      expect(await digest(s)).toBe(expected.sha);
    }
  });
}
