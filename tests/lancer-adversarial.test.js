import {test,expect} from "bun:test";
import {create,step,PROFILES} from "../lancer/sim.js";
import {LEVELS} from "../lancer/levels.js";
import {formation,march} from "../lancer/formation.js";
import {FixedClock} from "../vendor/vanillajs/time.js";

// Independent of the runtime table and its reservation, collision and targeting
// helpers. All lengths below are in logical pixels or 1/16 pixel subunits.
const budgets={arcade:[3,43,72],expert:[5,34,56],master:[7,26,43]};
const hostileCount={dart:1,fan:3,ring:8,spiral:8,lane:5,wave:1,beam:1,field:1};
const life={pulse:58,fan:72,rail:80,seeker:95,prism:74,lance:53,missile:92};
const U=16, x=a=>a.x+a.w/2,y=a=>a.y+a.h/2;
const modes=["campaign","survival","rush","any","100","rush","survival",
  "practice","practice","practice","practice","practice","practice","practice","practice","practice"];

function history(seed) {
  let word=Math.imul(seed,0x9e3779b9);
  function draw(n) {
    word^=word<<13; word^=word>>>17; word^=word<<5;
    return Math.floor((word>>>0)*n/2**32);
  }
  const category=modes[seed%modes.length];
  const profile=["lancer","wraith","bastion"][seed%3]+"-"+
    Object.keys(budgets)[Math.floor(seed/3)%3]+"-meridian";
  const skip=category==="practice"?Math.floor(seed/16)%6:0;
  const inputs=[];
  let previous=0,dx=0,dy=0,held=0;
  const duration=seed%29===0?690:192+draw(48);
  for (let i=0;i<duration;i++) {
    if (!i || !draw(14)) {
      dx=draw(3)-1; dy=draw(3)-1;
      held=(draw(3)?1:0)|(draw(2)?2:0)|(draw(3)?0:4)|(draw(4)?0:32);
    }
    // Include sticky rightward movement through the launch exclusion disk,
    // coexisting holds and presses, repeated edge requests, and sub-tick taps.
    const right=seed%5===0 && i<130;
    const taps=(draw(29)?0:8)|(draw(47)?0:16)|(draw(21)?0:64)|
      (draw(11)?0:4)|(draw(12)?0:1)|(draw(19)?0:2);
    const next=i<2*skip && i%2===0 || i===163 && seed%7===0;
    const buttons=seed%13===0?0:held;
    // A charge ending in source cancellation has no release edge.
    const release=!(seed%2) && (previous&2) && !(buttons&2);
    inputs.push(Object.freeze({x:right?1:dx,y:dy,held:buttons,
      pressed:(buttons&~previous)|taps|(next?128:0)|(release?256:0)}));
    previous=buttons;
  }
  return {profile,category,inputs};
}

// Compare actual decisions each tick, even if a later purge removes every
// actor. The second transport uses one to six updates per draw.
function decision(s) {
  return JSON.stringify([s.events,s.reservations,s.enemies.map(a=>
    [a.id,a.x,a.y,a.hp,a.state,a.reason,a.rest,a.guard,a.cycle])]);
}

function audit(seed,total) {
  const {category,profile,inputs}=history(seed);
  const s=create(profile,category),trace=[];
  const [budget,warning,recovery]=budgets[s.difficulty];
  const seen=new Set(),hits=new Map(),settled=new Set(),cool=new Map();
  let groups=new Set(),members=new Map(),attacks=new Map(),bolts=new Map();
  let launches=0,cancelled=0,created=0,minWarning=Infinity;
  function check(ok,why,key="") {
    if (!ok) throw Error("seed "+seed+" tick "+s.tick+" "+profile+" "+category+" "+why+" "+key);
  }
  function born(id) {
    check(!!id && !seen.has(id),"recycled identity",id);
    seen.add(id);
  }
  for (const input of inputs) {
    if (s.ended) break;
    step(s,input);
    total.ticks++;
    trace.push(decision(s));
    const px=x(s.p),py=y(s.p);
    const actors=new Map(),formations=new Set(),assigned=new Set();
    for (const a of s.enemies) {
      const previous=members.get(a.id);
      check(!actors.has(a.id) && a.hp>0,"member duplicated or dead",a.id);
      actors.set(a.id,{formation:a.formation,slot:a.slot,kind:a.kind});
      if (!previous) {
        born(a.id);
        total.spawns++;
        // Distance to the rectangle via axis gaps, independent of clamp().
        const dx=Math.max(0,Math.abs(x(a)-px)-a.w/2);
        const dy=Math.max(0,Math.abs(y(a)-py)-a.h/2);
        check(Math.hypot(dx,dy)>=80*U,"spawn exclusion",a.id);
      } else {
        check(previous.slot===a.slot && previous.formation===a.formation &&
          previous.kind===a.kind,"member changed identity",a.id);
        const limit=(a.boss?2:12)*U;
        check(Math.abs(a.vx)<=limit && Math.abs(a.vy)<=limit,"actor teleport",a.id);
      }
    }
    for (const f of s.formations) {
      if (!groups.has(f.id)) born(f.id);
      check(!formations.has(f.id) && f.members.length>0,"duplicate or empty formation",f.id);
      formations.add(f.id);
      const slots=new Set();
      for (const id of f.members) {
        const a=s.enemies.find(t=>t.id===id);
        check(a && a.formation===f.id && a.x===a.ox+f.x && a.y===a.oy+f.y,"offset",id);
        check(!assigned.has(id) && !slots.has(a.slot),"duplicate membership",id);
        slots.add(a.slot); assigned.add(id);
      }
    }
    for (const a of s.enemies) check(a.boss || assigned.has(a.id),"orphan member",a.id);
    groups=formations; members=actors;

    // The journal holds issue coordinates and promised deadlines, separate
    // from mutable reservation objects. Only a matching launch can spend it.
    const live=new Map(),locked=new Set(),fired=new Map();
    let sum=0;
    for (const r of s.reservations) {
      const old=attacks.get(r.id),a=s.enemies.find(t=>t.id===r.owner);
      const area=r.kind==="field" || r.kind==="beam";
      const cost=r.kind==="dart" || r.kind==="wave"?1:2;
      const geometry=JSON.stringify([r.owner,r.kind,r.x,r.y,r.tx,r.ty,r.vectors,r.areas]);
      check(!live.has(r.id) && cost===r.cost && hostileCount[r.kind],"invalid reservation",r.id);
      sum+=cost;
      if (!old) {
        born(r.id);
        check(a && !a.guard && r.x===x(a) && r.y===y(a) && r.tx===px && r.ty===py,
          "aim reference",r.id);
        check(r.x>=50*U && r.x<=452*U && Math.hypot(px-r.x,py-r.y)>=72*U,"firing window",r.id);
        check(s.tick>(cool.get(a.id)??0),"early rearm",a.id);
        check(r.born===s.tick && r.left===warning+(area?22:0),"incorrect warning",r.id);
        total.warnings++;
      } else check(old.geometry===geometry && r.born===old.born,"retarget during telegraph",r.id);
      const due=r.born+warning+(area?22:0);
      check(r.left===Math.max(0,due-s.tick),"deadline drift",r.id);
      if (r.left) {
        check(a && !a.guard && !locked.has(r.owner),"ineligible warning",r.id);
        locked.add(r.owner);
        check(!s.bolts.some(b=>b.attack===r.id),"unwarned projectile",r.id);
      } else {
        const shots=s.bolts.filter(b=>b.attack===r.id);
        check(shots.length>0,"spent reservation retaining budget",r.id);
        if (s.tick===due) {
          check(a && !a.guard && old && old.left===1,"release by absent or protected owner",r.id);
          check(shots.length===hostileCount[r.kind],"incomplete launch",r.id);
          if (!area) check(Math.hypot(px-r.x,py-r.y)>=56*U,"unsafe launch",r.id);
          for (const [j,b] of shots.entries()) {
            check(!b.age && b.hostile && b.owner===r.owner && b.kind===r.kind,"launch identity",r.id);
            if (area) {
              const q=r.areas[j];
              check(b.x===q.x && b.y===q.y && b.w===q.w && b.h===q.h,"wrong area",r.id);
            } else {
              check(x(b)===r.x && y(b)===r.y && b.vx===r.vectors[j][0] &&
                b.vy===r.vectors[j][1],"unannounced vector",r.id);
            }
          }
          const wait=recovery+(a.boss?0:15);
          check(a.rest===wait,"recovery clock",r.id);
          cool.set(r.owner,s.tick+wait);
          fired.set(r.id,r.kind);
          launches++;
          minWarning=Math.min(minWarning,s.tick-r.born);
          total.launches++;
          total.patterns.add(r.kind);
        }
      }
      live.set(r.id,{geometry,left:r.left,born:r.born,owner:r.owner,kind:r.kind,x:r.x,y:r.y});
    }
    check(s.budget===budget && sum<=budget,"over budget");
    total.maxCost=Math.max(total.maxCost,sum);
    for (const [id,r] of attacks) if (r.left && !live.has(id)) {
      cancelled++; total.cancelled++;
      const a=s.enemies.find(t=>t.id===r.owner);
      if (!a || a.guard) continue;
      // A surviving eligible owner can lose its reservation on the release
      // tick when a non-area launch would be too close or exceed capacity.
      const blocked=!(r.kind==="beam" || r.kind==="field") && Math.hypot(px-r.x,py-r.y)<56*U;
      const full=s.bolts.filter(b=>b.hostile).length+hostileCount[r.kind]>72;
      check(r.left===1 && a.rest===recovery && (blocked||full),"unexplained cancellation",r.owner);
      cool.set(r.owner,s.tick+recovery);
      total.refusals++;
    }
    check(s.stats.cancelled===cancelled && s.stats.fired===launches,"reservation accounting");
    check(s.stats.minWarning===(launches?minWarning:0),"warning ledger");
    attacks=live;

    const current=new Map(),activations=new Set();
    let hostile=0;
    for (const b of s.bolts) {
      check(!current.has(b.id) && !b.retired && b.life>0,"invalid live projectile",b.id);
      const old=bolts.get(b.id);
      if (b.hostile) {
        hostile++;
        check(live.get(b.attack)?.left===0,"unfunded projectile",b.id);
      }
      if (!old) {
        born(b.id);
        check(b.age===0,"projectile already moving",b.id);
        if (b.hostile) check(fired.has(b.attack),"late projectile",b.attack);
        else activations.add(b.attack);
        total.created++; created++;
      } else check(old.attack===b.attack && old.kind===b.kind && old.age+1===b.age &&
        old.x+b.vx===b.x && old.y+b.vy===b.y,"lost trajectory or attack",b.id);
      const ttl=b.hostile?(["beam","field"].includes(b.kind)?24:184):life[b.kind];
      check(b.life+b.age===ttl,"lifetime",b.id);
      current.set(b.id,{attack:b.attack,kind:b.kind,age:b.age,x:b.x,y:b.y});
    }
    check(hostile<=72 && current.size-hostile<=64,"projectile pool bound");
    check(s.stats.created===created && created-s.stats.retired===current.size,"retirement accounting");
    total.peak=Math.max(total.peak,hostile);
    for (const e of s.events) {
      if (e.type==="enemy") check(fired.get(e.source)===e.kind && fired.delete(e.source),"launch event",e.source);
      if (e.type==="fire") {
        born(e.source);
        check(activations.delete(e.source),"lost activation",e.source);
        total.weapons.add(e.kind);
        if (e.kind==="lance") check(input.pressed&256,"launch on cancelled charge");
      }
      if (e.type==="destroy" || e.type==="phase" || e.type==="clear") {
        const key=e.type+":"+(e.target||e.source)+":"+ (e.type==="phase"?e.amount:"");
        check(!settled.has(key),"duplicate settlement",key);
        settled.add(key);
      }
      if (["hit","blocked","fracture","hurt"].includes(e.type) && e.source.startsWith("bolt")) {
        const prior=bolts.get(e.source);
        check(prior,"same-tick or retired projectile effect",e.source);
        const key=e.source+"/"+e.target;
        if (hits.has(key)) {
          check(prior.kind==="rail" && s.tick-hits.get(key)>=6,"cadence",key);
          total.repeats++;
        }
        hits.set(key,s.tick);
      }
    }
    check(!fired.size && !activations.size,"unreported activation");
    bolts=current;
  }

  const replay=create(profile,category),clock=new FixedClock({step:1/60,maxFrame:.1,maxSteps:6});
  let at=0;
  while (at<trace.length) {
    const n=Math.min(1+(seed+at*5)%6,trace.length-at);
    clock.advance(n/60,()=>{
      step(replay,inputs[at]);
      check(decision(replay)===trace[at],"diverging decisions",at+1);
      at++;
    });
  }
  check(clock.ticks===trace.length && Bun.deepEquals(s,replay,true),"terminal state mismatch");
}

test("1,024 paired adversarial schedules preserve warning, formation and projectile journals",()=>{
  const total={ticks:0,spawns:0,warnings:0,launches:0,cancelled:0,created:0,peak:0,
    repeats:0,maxCost:0,refusals:0,patterns:new Set(),weapons:new Set()};
  for (let seed=1;seed<=1024;seed++) audit(seed,total);
  if (Bun.env.LANCER_STATS==="1") console.log({...total,patterns:[...total.patterns].sort(),
    weapons:[...total.weapons].sort()});
  expect(total.ticks).toBeGreaterThan(190000);
  expect(total.launches).toBeGreaterThan(1024);
  expect(total.cancelled).toBeGreaterThan(0);
  expect(total.refusals).toBeGreaterThan(0);
  expect([...total.patterns].sort()).toEqual(Object.keys(hostileCount).sort());
  expect([...total.weapons].sort()).toEqual(Object.keys(life).sort());
  expect(total.repeats).toBeGreaterThan(0);
  expect(total.maxCost).toBe(7);
  expect(total.peak).toBeGreaterThanOrEqual(8);
},45000);

test("fatal collisions also retire spent attack reservations across every ship and difficulty",()=>{
  for (const profile of PROFILES) for (const mode of ["survival","rush","any"]) {
    const state=create(profile,mode);
    const idle={x:0,y:0,held:0,pressed:0};
    while (!state.ended && state.tick<10000) step(state,idle);
    expect(state.ended).toBe("lost");
    for (const r of state.reservations) {
      const funded=r.left?state.enemies.some(a=>a.id===r.owner && !a.guard):
        state.bolts.some(b=>b.attack===r.id);
      if (!funded) throw Error([profile,mode,state.tick,r.id,"orphan"].join(" "));
    }
    expect(state.stats.created-state.stats.retired).toBe(state.bolts.length);
  }
});

test("authored pursuit exits and dive crossings cannot teleport a surviving member",()=>{
  // Isolated geometry only. Hold a target fixed through every authored wave.
  for (const level of LEVELS) for (const [,kind,y,score] of level.waves) {
    const s={serial:0,p:{x:100*U,y:127*U,w:6*U,h:6*U},enemies:[],formations:[],
      stats:{spawns:0,denied:0,retiredFormations:0}};
    const f=formation(s,kind,y,score);
    for (let n=1;n<=611 && s.formations.length;n++) {
      march(s);
      for (const a of s.enemies) {
        if (Math.abs(a.vx)>12*U || Math.abs(a.vy)>12*U)
          throw Error([level.name,f.kind,score,n,a.slot,a.kind,a.vx/U,a.vy/U].join(" "));
      }
    }
    expect(s.stats.retiredFormations).toBe(1);
    expect(s.enemies).toHaveLength(0);
  }
});
