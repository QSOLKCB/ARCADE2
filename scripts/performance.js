// CLI measurements only. Simulation running time excludes pilot decisions,
// state censuses and replay verification. No writes to game or score storage.
import assert from "node:assert/strict";
import os from "node:os";
import {distribution} from "./performance-stats.js";
import {flowRoute,sectorRoute} from "./archive-routes.js";
import {choose} from "./brawler-route.js";
import {command} from "./lancer-route.js";
import {route as roomRoute} from "./foundry-routes.js";
import {examples} from "../foundry/examples.js";
import {canonical,compile,parseProject} from "../foundry/schema.js";
import {record,verify} from "../foundry/replay.js";

const log=row=>console.log(JSON.stringify(row));
const profiles={
  core:"flow", platform:"flow", iron:"flow", resistance:"direct", brawler:"juno",
  kinetic:"operator", breach:"authored", tempest:"flow", lancer:"lancer-master-meridian"
};
const survival={brawler:"titan",breach:"adaptive",tempest:"flow",lancer:"bastion-arcade-meridian"};

function survivalRoute(lab,sim,profile) {
  const s=sim.create(profile,"survival"), {B,U}=sim, inputs=[];
  let prior=0,frame;
  while (!s.ended && inputs.length<sim.LIMIT) {
    const p=s.p,t=s.tick;
    if (lab==="brawler") {
      if (t%4===0) {
        const [x,y,held]=choose(sim.snapshot(s),prior);
        frame={x,y,held};
      }
    } else if (lab==="breach") {
      const [x,y]=[[1,0],[0,1],[-1,0],[0,-1]][Math.floor((t+20)/40)%4];
      frame={x,y,ax:0,ay:0,held:B.fire|(p.dashCD?0:B.dash)};
    } else if (lab==="tempest") {
      const target=s.enemies.find(a=>a.kind==="roller") ?? s.enemies.find(a=>a.kind!=="drone") ?? s.enemies[0];
      const drone=target?.kind==="drone";
      const ax=target?Math.sign(target.x-p.x):1;
      const dx=(drone?target.x/U-84*ax:140)-p.x/U;
      const evade=s.bolts.some(b=>b.hostile && Math.abs(b.x+b.w/2-p.x-p.w/2)<22*U &&
        Math.abs(b.y+b.h/2-p.y-p.h/2)<22*U);
      const held=B.fire|(evade&&!p.dashCD&&!p.inv?B.dash:0)|(t===0?B.swap:0);
      frame={x:Math.abs(dx)>5?Math.sign(dx):0,ax,ay:drone?-1:0,held};
    } else {
      assert.equal(lab,"lancer");
      frame=command(s,false);
    }
    frame={...frame,pressed:frame.held&~prior};
    prior=frame.held;
    inputs.push(frame);
    sim.step(s,frame);
  }
  assert(s.ended);
  return inputs;
}

function census(s,peak) {
  let active=0;
  for (const key of ["enemies","crates","objects","props","machines","cells","items","pickups","terrain"]) {
    if (!s[key]) continue;
    let count=0;
    for (const o of s[key]) if (o.active!==false && !o.broken && (o.hp??1)>0) count++;
    peak[key]=Math.max(peak[key]??0,count);
    active+=count;
  }
  peak.active=Math.max(peak.active,active);
  peak.projectiles=Math.max(peak.projectiles,(s.bolts?.length??0)+(s.bullets?.length??0)+(s.incoming?.length??0));
}

async function measure(lab,profile,category) {
  const sim=await import("../"+lab+"/sim.js");
  const legacy=lab==="core" || lab==="platform";
  const records=legacy?null:await import("../"+lab+"/records.js");
  const inputs=category==="survival" ? survivalRoute(lab,sim,profile)
    : lab==="core" ? flowRoute(profile)
    : lab==="platform" ? sectorRoute(profile,category)
    : (await import("./"+lab+"-route.js")).route(category,profile);
  let expected;
  for (const round of [1,2]) {
    const s=legacy ? sim.create(profile) : sim.create(profile,category);
    const samples=[],peak={active:0,projectiles:0};
    for (const input of inputs) {
      const start=performance.now();
      sim.step(s,input);
      samples.push(performance.now()-start);
      census(s,peak);
    }
    assert.equal(s.tick,inputs.length);
    if (category!=="survival") assert(lab==="core"?s.clear:s.ended==="won");
    const tape=legacy
      ? {schema:lab==="core"?1:2,rules:sim.RULES,profile,inputs,digest:await sim.digest(s)}
      : await records.makeRecording(s,inputs);
    expected??=tape.digest;
    assert.equal(tape.digest,expected);
    const begin=performance.now();
    const checked=legacy?sim.replay(tape):await records.verifyReplay(tape);
    if (legacy) assert.equal(await sim.digest(checked),expected);
    const replayMs=performance.now()-begin;
    assert.equal(checked.tick,s.tick);
    log({work:"simulation",lab,profile,category,round,ticks:s.tick,ended:s.ended,receipt:expected,
      wave:s.wave??s.director?.wave,kills:s.kills??s.stats?.kills,peak,replayMs,ms:distribution(samples),samples});
  }
}

async function editor(project) {
  const input=parseProject(canonical(project));
  let expected;
  for (const round of [1,2]) {
    const samples=[];
    let compiled;
    for (let n=0;n<100;n++) {
      const begin=performance.now();
      compiled=await compile(input);
      samples.push(performance.now()-begin);
      expected??=compiled.hash;
      assert.equal(compiled.hash,expected);
    }
    const rooms=[];
    for (const [index,level] of compiled.levels.entries()) {
      const replay=await record(compiled,index,roomRoute(project.id,index));
      const begin=performance.now();
      const checked=await verify(compiled,replay);
      const replayMs=performance.now()-begin;
      assert.equal(checked.ended,"won");
      rooms.push({id:level.id,ticks:checked.tick,hash:checked.hash,replayMs});
    }
    log({work:"compile",lab:"foundry",id:project.id,round,receipt:expected,rooms,ms:distribution(samples),samples});
  }
}

log({work:"host",bun:Bun.version,kernel:os.release(),platform:os.platform(),arch:os.arch(),cpu:os.cpus()[0].model,
  logical:os.cpus().length,physicalMemoryBytes:os.totalmem()});
for (const [lab,profile] of Object.entries(profiles)) await measure(lab,profile,lab==="core"?"clear":"100");
for (const [lab,profile] of Object.entries(survival)) await measure(lab,profile,"survival");
for (const project of examples) await editor(project);
log({work:"process",peakRSSKiB:process.resourceUsage().maxRSS,endRSSBytes:process.memoryUsage().rss});
