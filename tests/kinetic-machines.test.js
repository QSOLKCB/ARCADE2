import {test,expect} from "bun:test";
import {B,U,create,step,snapshot,load,digest} from "../kinetic/sim.js";
import {LEVELS} from "../kinetic/levels.js";
import {makeRecording,verifyReplay,verifyRun} from "../kinetic/records.js";

const idle={x:0,held:0,pressed:0};
const hit=key=>({x:0,held:key,pressed:key});
const device=(s,id)=>s.machines.find(m=>m.id===id);
const place=(a,x,y=232)=>Object.assign(a,{x:x*U,y:y*U-a.h,vx:0,vy:0});
function wait(s,n) { for (let i=0;i<n;i++) step(s,idle); }

test("the authored graph is closed over unique ids and single-phase sources",()=>{
  const s=create();
  for (let n=0;n<LEVELS.length;n++) {
    load(s,n);
    const all=[s.p,...s.solids,...s.crates,...s.cells,...s.machines,s.exit,s.blueprint];
    expect(new Set(all.map(a=>a.id)).size).toBe(all.length);
    for (const m of s.machines) {
      for (const id of m.links) expect(["plate","switch","socket"]).toContain(device(s,id).kind);
    }
    expect(s.p.grounded).toBe(true);
    expect([s.p.x,s.p.y,s.corrections]).toEqual([26*U,208*U,0]);
  }
});

test("switch inversion restores the latch and connected lamp projection only",async()=>{
  const s=create(), sw=device(s,"sun"), door=device(s,"iris");
  place(s.p,601,134);
  const before=await digest(s), lights=()=>[sw.on,door.on];
  const original=lights();
  for (let n=0;n<8;n++) {
    step(s,hit(B.use)); // repeated press reports during one physical hold
    expect(lights()).toEqual([true,true]);
    expect(s.events.includes("use")).toBe(n===0);
  }
  step(s,idle); step(s,hit(B.use));
  expect(lights()).toEqual(original);
  expect(await digest(s)).not.toBe(before);
});

test("pressure is sampled every tick. An occupied door defers closure",()=>{
  const s=create(), pad=device(s,"root"), door=device(s,"trellis");
  place(s.p,290);
  wait(s,9);
  expect([pad.weight,pad.on,door.on]).toEqual([2,true,true]);
  place(s.p,400); step(s,idle);
  expect([pad.weight,pad.on,door.on,door.blocked]).toEqual([0,false,true,true]);
  place(s.p,423); step(s,idle);
  expect([door.on,door.blocked]).toEqual([false,false]);
  place(s.crates[0],278); step(s,idle);
  expect([pad.weight,pad.on,door.on]).toEqual([3,true,true]);
});

test("release gate needs the travelling cell and never closes over a dropped token",()=>{
  const s=create(); load(s,4);
  const gate=device(s,"relayGate"), c=s.cells[0];
  place(s.p,814,128);
  c.owner="hand";
  step(s,hit(B.use)); wait(s,310);
  expect([c.owner,gate.on,gate.remaining]).toEqual(["south",false,0]);
  step(s,hit(B.use));
  expect([c.owner,gate.on,gate.remaining]).toEqual(["hand",true,300]);
  place(s.p,956);
  step(s,hit(B.drop));
  expect(c.owner).toBe("hand");
  wait(s,298);
  expect(gate.remaining).toBe(1);
  step(s,idle);
  expect([gate.remaining,gate.blocked,gate.on]).toEqual([0,true,true]);
  place(s.p,988); step(s,idle);
  expect(gate.on).toBe(false);
  step(s,hit(B.drop)); expect(c.owner).toBe("world");
});

test("pulse gate times out despite a held lever. A later flip retriggers it",()=>{
  const s=create(); load(s,5);
  place(s.p,1292,115);
  const gate=device(s,"escapement");
  for (let n=0;n<=242;n++) step(s,hit(B.use));
  expect([gate.on,gate.remaining,device(s,"pulse").on]).toEqual([false,0,true]);
  step(s,idle); step(s,hit(B.use));
  expect([gate.on,gate.remaining,device(s,"pulse").on]).toEqual([true,242,false]);
});

test("breakage persists through ordinary ticks. A station restores the recorded local arrangement",()=>{
  const s=create();
  load(s,2); place(s.p,836,106); step(s,idle);
  expect(s.checkpoints).toBe(1);
  const wall=()=>s.solids.find(b=>b.kind==="barrier");
  place(s.p,1155); s.p.vx=128;
  step(s,{x:1,held:B.run,pressed:B.run});
  expect(s.events).toContain("break");
  wait(s,12);
  expect(wall().broken).toBe(true);
  place(s.p,835,106); step(s,hit(B.use));
  expect([s.resets,s.localTick,s.tick,wall().broken]).toEqual([1,1,15,false]);
  step(s,hit(B.reset));
  expect([s.level,s.localTick,s.p.x,s.checkpoint,s.resets]).toEqual([2,0,26*U,null,2]);
});

test("practice restores manual checkpoint after hazard, campaign auto-saves and a race ends",()=>{
  for (const category of ["practice","campaign","any","100"]) {
    const s=create("operator",category);
    place(s.p,750);
    step(s,idle);
    expect(s.checkpoints).toBe(Number(category==="campaign"));
    step(s,hit(B.use));
    const competitive=category==="any" || category==="100";
    expect(s.checkpoints).toBe(Number(!competitive));
    place(s.p,1263,120); step(s,idle);
    expect(s.deaths).toBe(1);
    expect(s.ended).toBe(competitive?"lost":null);
    if (!competitive) expect(s.p.x).toBe(750*U);
    else expect(s.checkpoint).toBeNull();
  }
});

test("arc advertises the next hot phase, with a safe interval wide enough to walk through",()=>{
  const s=create(); load(s,1);
  const arc=device(s,"live1442");
  wait(s,63); expect(arc.on).toBe(true);
  step(s,idle); expect(arc.on).toBe(false);
  wait(s,77); expect(arc.warning).toBe(false);
  step(s,idle); expect([arc.warning,arc.on]).toEqual([true,false]);
  wait(s,38); expect([arc.warning,arc.on]).toEqual([false,true]);
});

test("Practice history is bounded, stage-local and reconstructed from commands",async()=>{
  const s=create("operator","practice"), inputs=[];
  function push(i) { inputs.push(i); step(s,i); }
  for (let n=0;n<210;n++) push(idle);
  const view=snapshot(s);
  expect(view.historyDepth).toBe(180);
  view.p.x=-1; view.machines[0].on=true; view.solids.length=0;
  expect([s.p.x,s.machines[0].on,s.solids.length>0]).toEqual([26*U,false,true]);
  for (let n=0;n<190;n++) push(hit(B.rewind));
  expect([s.tick,s.localTick,s.rewinds,s.history.length]).toEqual([400,30,180,0]);
  push(idle); push(hit(B.next)); push(hit(B.rewind));
  expect([s.level,s.history.length,s.localTick]).toEqual([1,0,0]);
  push(idle); push(hit(B.reset));
  const file=await makeRecording(s,inputs);
  const replay=await verifyReplay(file);
  expect(await digest(replay)).toBe(file.digest);
  await expect(verifyRun(file,"any")).rejects.toThrow();
  await expect(verifyReplay({...file,category:"any"})).rejects.toThrow();
});
