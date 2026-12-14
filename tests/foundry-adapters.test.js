import {test,expect} from "bun:test";
import {examples} from "../foundry/examples.js";
import {compile,blank,canonical,parseProject,validate} from "../foundry/schema.js";
import {start,advance,snapshot,view} from "../foundry/adapters.js";
import {record,verify,parseReplay,compare} from "../foundry/replay.js";
import {Transport} from "../foundry/transport.js";
import {route} from "../scripts/foundry-routes.js";
import * as sector from "../platform/sim.js";
import * as sectorPB from "../platform/speedrun.js";
import * as kineticPB from "../kinetic/records.js";

const idle={x:0,held:0,pressed:0};
function run(s,inputs) {
  for (const i of inputs) advance(s,i);
  return s;
}
const hold=(ticks,x=0,held=0)=>Array.from({length:ticks},()=>({x,held,pressed:0}));
const lengths=[[841,610,188],[759,362,280]];

for (const [n,p] of examples.entries()) {
  const pb=n===0?sectorPB:kineticPB;
  for (const [k,room] of p.levels.entries()) test(p.name+" / "+room.name+" from authored spawn by inputs only", async()=>{
    const copy=parseProject(canonical(p));
    const c=await compile(copy);
    expect(validate(copy)).toEqual([]);
    const inputs=route(p.id,k);
    const s=start(c,k);
    const initial=view(s);
    expect(initial.entities.map(e=>e.id).sort()).toEqual(room.entities.map(e=>e.id).sort());
    expect(initial.entities.find(e=>e.type==="player")).toMatchObject({...room.entities.find(e=>e.type==="spawn"),type:"player"});
    const v=view(run(s,inputs));
    expect([v.ended,v.tick,v.secrets]).toEqual(["won",lengths[n][k],Number(k===0)]);
    expect(pb.eligible(s,"any")).toBe(false);
    expect(pb.eligible(s,"100")).toBe(false);
    expect(()=>advance(s,idle)).toThrow();
    const r=await verify(c,parseReplay(canonical(await record(c,k,inputs))));
    expect(r.ended).toBe("won");
    let writes=0;
    await expect(pb.saveBest({setItem(){writes++;}},r,"any")).rejects.toThrow();
    expect(writes).toBe(0);
    // Deliver recordings with distinct numbers of simulation ticks per draw.
    for (const group of [1,7]) {
      const transport=new Transport(c,k,r);
      for (let i=0;i<=inputs.length+group;i+=group) transport.frame(i*1000/60);
      expect(transport.view()).toEqual(v);
      expect(transport.inputs).toEqual(inputs);
    }
  });
}

test("Sector A/B, detached frames and the official campaign coexist",async()=>{
  const p=blank("sector","s","Slice");
  const a=start(await compile(p));
  Object.assign(p.params,{speed:256,acceleration:32,jumpSpeed:320,gravity:16});
  const b=start(await compile(p));
  const s=sector.create();
  const before=view(a);
  expect(before.entities.map(e=>e.type).sort()).toEqual(["exit","player","solid"]);
  const i={x:1,held:1,pressed:1};
  advance(a,i); advance(b,i); sector.step(s,i);
  expect([a.p.vx,a.p.vy,b.p.vx,b.p.vy,s.p.vx,s.p.vy]).toEqual([128,-504,32,-304,128,-504]);
  run(a,hold(12,1,1)); run(b,hold(12,1,1));
  expect([a.p.vx,b.p.vx]).toEqual([512,256]);
  const copy=snapshot(b);
  copy.room.spawn[0]=123;
  before.entities[0].x=101;
  expect(b.room.spawn[0]).toBe(32);
  expect(view(a).entities[0].x).toBe(0);
  expect(sector.snapshot(s)).not.toHaveProperty("room");
  expect(()=>sector.create("foundry")).toThrow();
});

test("Sector airborne spawn consumes the tuned jump buffer",async()=>{
  const p=blank("sector","s","Early Input");
  p.levels[0].entities.find(e=>e.type==="spawn").y-=4;
  for (const buffer of [0,6]) {
    p.params.buffer=buffer;
    const s=start(await compile(p));
    expect(s.p.grounded).toBe(false);
    run(s,[...hold(13),{x:0,held:1,pressed:1},...hold(6,0,1)]);
    expect(s.jumps).toBe(buffer?1:0);
    if (buffer) expect(s.lastJumpDelay).toBe(3);
  }
});

test("Apex Limit separates structural admission and jump reachability",async()=>{
  const p=structuredClone(examples[0]), index=2;
  // No intermediate surfaces, ladders, crates, lift or secondary impulses.
  // From the launch floor to the upper solid the feet must clear 60 px.
  // At impulse J=512 each positive upward term is J-i*g for i>=1.
  // Releasing early, later jumping from that same floor or steering sideways
  // cannot increase their sum. This arithmetic does not call either motor.
  const ceiling=g=>{
    const n=Math.floor(511/g);
    return (n*512-g*n*(n+1)/2)/256;
  };
  expect([ceiling(8),ceiling(16)]).toEqual([63,31]);
  const a=await compile(p);
  p.params.gravity=16;
  expect(validate(p)).toEqual([]);
  const b=await compile(p);
  expect(b.hash).not.toBe(a.hash);
  const inputs=route(p.id,index);
  const [win,blocked]=await compare(a,b,index,inputs);
  expect(win.ended).toBe("won");
  expect(blocked).toMatchObject({ended:null,x:228,y:330});
  for (const c of [a,b]) {
    const s=start(c,index);
    let rise=0;
    for (const i of inputs) {
      advance(s,i);
      rise=Math.max(rise,330-s.p.y/256);
    }
    expect(rise).toBe(ceiling(c.project.params.gravity));
  }
});

test("A missed pass leaves a working lock and an early dismount loses the crossing",async()=>{
  const ferry=start(await compile(examples[0]),1);
  run(ferry,route("afterlight",1).slice(0,417));
  run(ferry,[{x:1,held:1,pressed:1},...hold(349,1,1)]);
  expect(view(ferry)).toMatchObject({tick:767,keysLeft:1,ended:null});
  expect(ferry.p.x/256).toBe(644);
  const tug=start(await compile(examples[1]),1);
  run(tug,route("relay",1).slice(0,48));
  run(tug,hold(32,1));
  expect(view(tug)).toMatchObject({tick:80,ended:"lost",transfers:2});
});

test("Kinetic orders plate, switch, cell transfers, barrier and reward",async()=>{
  const c=await compile(examples[1]), s=start(c);
  const seen=[];
  const on=id=>s.machines.find(m=>m.id===id).on;
  for (const i of route("relay")) {
    advance(s,i);
    seen.push(...s.events);
    if (s.tick===151) expect([on("scale"),on("floodgate")]).toEqual([true,false]);
    if (s.tick===196) expect([on("valve"),on("floodgate")]).toEqual([true,true]);
    if (s.tick===257) expect(s.cells[0].owner).toBe("hand");
    if (s.tick===353) expect([s.cells[0].owner,on("lock"),on("crane")]).toEqual(["supply",true,true]);
  }
  expect(seen.filter(e=>e!=="jump")).toEqual(["push","use","power","transfer","launch","transfer","power","break","secret","clear"]);
  const frame=view(s);
  expect(frame.entities.some(e=>e.id==="breakwater")).toBe(false);
  frame.entities.find(e=>e.id==="floodgate").links.pop();
  expect(s.machines.find(m=>m.id==="floodgate").links).toEqual(["scale","valve"]);
  expect(start(c).cells[0].owner).toBe("world");
});

test("Kinetic plate load and carrier velocity use the chosen masses and speed",async()=>{
  const p=blank("kinetic","lab","Two Loads");
  p.levels[0].entities.push(
    {type:"plate",id:"feet",x:24,y:227,w:48,h:5,load:3},
    {type:"plate",id:"cargo",x:124,y:227,w:48,h:5,load:4},
    {type:"crate",id:"bin",x:130,y:210,w:22,h:22},
    {type:"bridge",id:"deck",x:256,y:184,w:64,h:12,range:80,links:["feet","cargo"]}
  );
  for (const [playerMass,crateMass,motorSpeed] of [[2,4,96],[3,3,96],[3,4,16],[5,8,96]]) {
    Object.assign(p.params,{playerMass,crateMass,motorSpeed});
    const s=start(await compile(p));
    advance(s,idle);
    const [feet,cargo,deck]=s.machines;
    expect([feet.weight,cargo.weight]).toEqual([playerMass,crateMass]);
    expect(deck.x-deck.x0).toBe(playerMass>=3&&crateMass>=4?motorSpeed:0);
  }
});

test("Control alphabets exclude each other's reserved bits and assistance",async()=>{
  for (const [p,bits] of [[examples[0],[4,8,64]],[examples[1],[16,32,64]]]) {
    const s=start(await compile(p));
    for (const b of bits) {
      expect(()=>advance(s,{...idle,pressed:b})).toThrow();
      expect(()=>advance(s,{...idle,held:b})).toThrow();
    }
    expect(s.tick).toBe(0);
  }
});

// Authored micro-rooms isolate one machine or rule at a time. No direct
// state injection. The completion witnesses above use the unmodified levels.
async function fixture(lab,...entities) {
  const p=blank(lab,"fixture","Fixture");
  p.levels[0].entities.push(...entities);
  return compile(p);
}
const use={...idle,pressed:4,held:4};
const lever={id:"lever",type:"switch",x:32,y:208,w:18,h:24};
const entity=(s,id)=>view(s).entities.find(e=>e.id===id);

test("A one-way ledge admits ascent and catches descent, a solid blocks ascent",async()=>{
  for (const type of ["ledge","solid"]) {
    const s=start(await fixture("kinetic",{id:"shelf",type,x:16,y:184,w:64,h:9}));
    const path=[];
    for (const i of [{x:0,held:1,pressed:1},...hold(44,0,1)]) {
      advance(s,i);
      path.push(s.p.y/32);
    }
    if (type==="ledge") {
      expect(Math.min(...path)).toBeLessThan(160);
      expect(entity(s,"spawn")).toMatchObject({y:160,grounded:true,support:"shelf"});
    } else {
      expect(Math.min(...path)).toBe(193);
      expect(entity(s,"spawn")).toMatchObject({y:208,grounded:true,support:"floor"});
    }
  }
});

test("Ice changes acceleration and retains motion longer than a plain floor",async()=>{
  const p=blank("kinetic","slide","Slip");
  const ordinary=start(await compile(p));
  p.levels[0].entities.find(e=>e.id==="floor").type="ice";
  const ice=start(await compile(p));
  for (const s of [ordinary,ice]) advance(s,{...idle,x:1});
  expect([ordinary.p.vx,ice.p.vx]).toEqual([22,5]);
  for (const s of [ordinary,ice]) {
    run(s,hold(15,1));
    expect(s.p.vx).toBe(80);
    run(s,hold(4));
  }
  expect([ordinary.p.vx,ice.p.vx]).toEqual([0,76]);
});

test("One switch controls a cargo belt, repeated held presses cannot retrigger it",async()=>{
  const s=start(await fixture("kinetic",lever,
    {id:"freight",type:"crate",x:104,y:210,w:22,h:22},
    {id:"conveyor",type:"belt",x:96,y:226,w:120,h:6,links:["lever"]}));
  run(s,hold(10));
  expect(entity(s,"freight").x).toBe(104);
  run(s,Array(10).fill(use));
  expect(entity(s,"freight").x).toBe(104+10*56/32);
  advance(s,idle); advance(s,use);
  expect(entity(s,"conveyor").on).toBe(false);
  const stopped=entity(s,"freight").x;
  run(s,hold(20));
  expect(entity(s,"freight").x).toBe(stopped);
});

test("Water and fan apply different switched forces, a spring launches once",async()=>{
  for (const [type,force,velocity] of [["fan",-24,-104],["water",-22,-68]]) {
    const s=start(await fixture("kinetic",lever,
      {id:"field",type,x:24,y:144,w:64,h:88,links:["lever"]}));
    advance(s,idle);
    expect(s.p.forceY).toBe(0);
    advance(s,use);
    expect([s.p.forceY,s.p.vy]).toEqual([force,force+11]);
    run(s,hold(7));
    expect(s.p.vy).toBe(velocity);
  }
  const s=start(await fixture("kinetic",lever,
    {id:"coil",type:"spring",x:24,y:223,w:56,h:9,links:["lever"]}));
  advance(s,idle);
  expect(s.p.vy).toBe(0);
  advance(s,use);
  expect(s.events).toEqual(["use","launch"]);
  expect(s.p.vy).toBe(-352);
  advance(s,idle);
  expect(s.events).toEqual([]);
  expect(s.p.vy).toBe(-341);
});

test("Rotor overlap ends the room while an early jump clears it",async()=>{
  const c=await fixture("kinetic",{id:"gear",type:"rotor",x:64,y:204,w:28,h:28});
  const walk=start(c);
  for (let i=0;i<20&&!walk.ended;i++) advance(walk,{...idle,x:1});
  expect(walk.ended).toBe("lost");
  expect(walk.events).toEqual(["death"]);
  const jump=run(start(c),[{x:1,held:1,pressed:1},...hold(54,1,1)]);
  expect(jump.ended).toBeNull();
  expect(jump.p.x/32).toBeGreaterThan(92);
});

test("A Kinetic barrier resists walking but breaks under a run",async()=>{
  const c=await fixture("kinetic",{id:"panel",type:"barrier",x:96,y:152,w:16,h:80});
  const walk=run(start(c),hold(36,1));
  expect(walk.p.x/32).toBe(82);
  expect(entity(walk,"panel")).toBeDefined();
  const dash=run(start(c),hold(36,1,2));
  expect(dash.p.x/32).toBeGreaterThan(112);
  expect(entity(dash,"panel")).toBeUndefined();
});

test("Cell release and retrieval have one owner and count transfers once",async()=>{
  const s=start(await fixture("kinetic",{id:"pack",type:"cell",x:48,y:218,w:14,h:14}));
  advance(s,use);
  expect(entity(s,"pack").owner).toBe("hand");
  run(s,hold(14,1)); run(s,hold(6));
  const drop={x:0,held:8,pressed:8};
  advance(s,drop); advance(s,drop);
  expect(entity(s,"pack")).toMatchObject({owner:"world",x:s.p.x/32,y:218});
  expect(s.transfers).toBe(2);
  advance(s,use);
  expect([s.transfers,entity(s,"pack").owner]).toEqual([3,"hand"]);
});

test("A Sector ladder admits climb only in its own rectangle",async()=>{
  const c=await fixture("sector",{id:"rungs",type:"ladder",x:24,y:224,w:24,h:128});
  const s=run(start(c),hold(16,0,16));
  expect(entity(s,"spawn").y).toBe(306);
  run(s,hold(16,0,32));
  expect(entity(s,"spawn").y).toBe(330);
  run(s,hold(20,1));
  run(s,hold(16,0,16));
  expect(entity(s,"spawn").y).toBe(330);
});

test("Robot patrol endpoints, turret firing interval and damage remain distinct",async()=>{
  const s=start(await fixture("sector",
    {id:"tower",type:"turret",x:128,y:330,w:16,h:22},
    {id:"patrol",type:"robot",x:176,y:330,w:16,h:22,range:4}));
  run(s,hold(8));
  expect(entity(s,"patrol")).toMatchObject({x:180,facing:-1});
  run(s,hold(8));
  expect(entity(s,"patrol")).toMatchObject({x:176,facing:1});
  run(s,hold(88));
  expect(s.incoming).toHaveLength(0);
  advance(s,idle);
  expect(entity(s,"tower")).toMatchObject({x:128,hp:3});
  const incoming=view(s).entities.find(e=>e.hostile);
  expect(incoming).toMatchObject({type:"bullet",x:133,y:340});
  advance(s,idle);
  expect(entity(s,incoming.id).x).toBe(130);
  run(s,hold(34));
  expect(s.hp).toBe(5);
  run(s,hold(80,0,2));
  expect(entity(s,"patrol")).toBeUndefined();
  expect(entity(s,"tower")).toBeUndefined();
  expect([s.hits,s.score]).toEqual([5,200]);
});

test("Destructible Sector crates drop one ammunition pickup with no hidden health",async()=>{
  const s=start(await fixture("sector",{id:"box",type:"crate",x:96,y:336,w:16,h:16}));
  expect(s.pickups).toEqual([]);
  run(s,hold(20,0,2));
  expect([s.hits,s.score]).toEqual([2,100]);
  expect(entity(s,"box")).toBeUndefined();
  expect(view(s).entities.filter(e=>e.type==="ammo")).toHaveLength(1);
  const before=s.ammo;
  run(s,hold(48,1));
  expect(s.ammo).toBe(before+24);
  run(s,hold(48,-1));
  expect(s.ammo).toBe(before+24);
  expect(view(s).entities.some(e=>e.type==="ammo")).toBe(false);
});

test("Both adapters permit multiple optional secrets, each collectible only once",async()=>{
  for (const lab of ["sector","kinetic"]) {
    const size=lab==="sector"?12:18, y=lab==="sector"?336:210;
    const c=await fixture(lab,...[80,160].map((x,i)=>({id:"bonus"+i,type:"secret",x,y,w:size,h:size})));
    const collect=run(start(c),hold(90,1));
    run(collect,hold(90,-1));
    expect([collect.secrets,collect.score]).toEqual([2,1000]);
    expect(view(collect).entities.some(e=>e.type==="secret")).toBe(false);
    const skip=run(start(c),[{x:1,held:1,pressed:1},...hold(32,1,1)]);
    expect(skip.secrets).toBe(0);
    const p=structuredClone(c.project);
    for (const a of p.levels[0].entities) if (a.type==="secret") a.y=8;
    const ignore=start(await compile(p));
    for (let i=0;i<500&&!ignore.ended;i++) advance(ignore,{...idle,x:1});
    expect([ignore.ended,ignore.secrets,ignore.score]).toEqual(["won",0,1000]);
  }
});

test("Authored moving supports carry the player and reverse at the exact travel limit",async()=>{
  for (const type of ["elevator","bridge","lift"]) {
    const sectorRoom=type==="lift";
    const p=blank(sectorRoom?"sector":"kinetic","carry","Rail Test");
    const y=sectorRoom?240:152;
    const spawn=p.levels[0].entities.find(e=>e.type==="spawn");
    spawn.y=y-spawn.h;
    p.levels[0].entities.push({type,id:"rail",x:16,y,w:64,h:12,range:20,...(sectorRoom?{}:{links:[]})});
    const s=start(await compile(p));
    const period=sectorRoom?40:16;
    const vertical=type==="elevator";
    run(s,hold(period));
    const dx=vertical?0:20, dy=vertical?-20:0;
    expect(entity(s,"rail")).toMatchObject({x:16+dx,y:y+dy});
    expect(entity(s,"spawn")).toMatchObject({x:spawn.x+dx,y:spawn.y+dy,grounded:true});
    run(s,hold(period));
    expect(entity(s,"rail")).toMatchObject({x:16,y});
    expect(entity(s,"spawn")).toMatchObject({x:spawn.x,y:spawn.y,grounded:true});
  }
});
