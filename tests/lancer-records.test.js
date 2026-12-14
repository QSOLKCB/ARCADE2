import {expect,test} from "bun:test";
import {createHash} from "node:crypto";
import {FixedClock} from "../vendor/vanillajs/time.js";
import {recordKey as sector} from "../platform/speedrun.js";
import {recordKey as classic} from "../iron/records.js";
import {recordKey as resistance} from "../resistance/records.js";
import {recordKey as street} from "../brawler/records.js";
import {recordKey as kinetic} from "../kinetic/records.js";
import {recordKey as breach} from "../breach/records.js";
import {recordKey as tempest,verifyReplay as verifyTempest} from "../tempest/records.js";
import {B,LEVELS,PROFILES} from "../lancer/levels.js";
import {create,step,snapshot,DT,LIMIT,RULES} from "../lancer/sim.js";
import {
  eligible,CATEGORIES,recordKey,makeRecording,verifyReplay,verifyRun,ghostAt,
  loadBest,saveBest,browserStorage,MAX_RECORD_BYTES
} from "../lancer/records.js";
import {createObserver} from "../lancer/observer.js";
import {route} from "../scripts/lancer-route.js";

const idle={x:0,y:0,held:0,pressed:0}, first=PROFILES[0];
function memory() {
  const data=new Map();
  return {data,getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
}

// Drive the real fixed clock at variable render partitions. Split ticks are
// measured here independently of the observer used by the replay verifier.
async function fly(profile,category,inputs,pattern=[1],options=null) {
  const s=create(profile,category), splits=[];
  const clock=new FixedClock({step:DT,maxFrame:.1,maxSteps:6});
  const observer=options && createObserver();
  observer?.reset(snapshot(s),options);
  let cursor=0, batches=0;
  while (cursor<inputs.length) {
    const n=Math.min(inputs.length-cursor,pattern[batches++%pattern.length]);
    clock.advance(n*DT,()=>{
      const level=s.level;
      step(s,inputs[cursor++]);
      observer?.tick(snapshot(s),options);
      if (s.level!==level || s.ended==="won") splits.push(s.tick);
    });
  }
  expect(clock.ticks).toBe(inputs.length);
  const file=await makeRecording(s,inputs);
  expect(file.digest).toBe(createHash("sha256").update(JSON.stringify(s)).digest("hex"));
  return {s,file,splits,observer};
}

test("schema 9 binds craft, difficulty, route and ordered input before asynchronous hashing",async()=>{
  const s=create(first,"campaign"), inputs=[{...idle,pressed:B.speed}];
  step(s,inputs[0]);
  const started=makeRecording(s,inputs);
  inputs[0].pressed=B.next;
  inputs.push(idle);
  const file=await started;
  expect(file).toEqual({schema:9,lab:"lancer",rules:RULES,profile:first,
    category:"campaign",inputs:[{...idle,pressed:B.speed}],digest:file.digest});
  expect(await verifyReplay(file)).toEqual(s);
  await expect(verifyTempest(file)).rejects.toThrow();
  await expect(makeRecording(s,[])).rejects.toThrow("input count");
  for (const patch of [
    {schema:8},{lab:"tempest"},{rules:"a2-007-v1"},{profile:"lancer-arcade-coast"},
    {profile:"wraith-arcade-meridian"},{profile:"lancer-master-meridian"},
    {category:"any"},{category:"100"},{category:"rush"},{profile:"enhanced"},
    {digest:"0".repeat(64)},{splits:[]},{assists:0},{secrets:12},{hitboxes:true},
    {inputs:[idle]},{inputs:new Array(1)},{inputs:new Array(LIMIT+1)}
  ]) await expect(verifyReplay({...file,...patch})).rejects.toThrow();
  for (const sample of [null,{},{...idle,x:2},{...idle,y:-2},{...idle,y:.5},{...idle,held:"1"},
    {...idle,held:256},{...idle,pressed:512},{...idle,pressed:-1},{...idle,held:Infinity},{...idle,shake:false}])
    await expect(verifyReplay({...file,inputs:[sample]})).rejects.toThrow("invalid replay");
});

test("all eighteen PB keys are disjoint and playback-only categories have none",async()=>{
  const prior=[sector("flow","any"),classic("flow","any"),resistance("direct","any"),
    street("juno","any"),kinetic("operator","any"),breach("authored","any"),tempest("flow","any")];
  const keys=new Set(prior);
  expect(CATEGORIES).toEqual(["any","100"]);
  expect(PROFILES.length).toBe(9);
  for (const profile of PROFILES) {
    for (const category of CATEGORIES) {
      const key=recordKey(profile,category);
      expect(key).toBe("arcade2:lancer:pb:1:"+RULES+":"+profile+":"+category);
      keys.add(key);
    }
    for (const category of ["practice","campaign","survival","rush"])
      expect(()=>recordKey(profile,category)).toThrow();
  }
  expect(keys.size).toBe(prior.length+18);
  for (const category of ["practice","survival"]) {
    const {s,file}=await fly(first,category,[{...idle,pressed:B.next},...Array(40).fill(idle)],[1,3,6]);
    expect(s.level).toBe(category==="practice"?1:0);
    expect(await verifyReplay(JSON.parse(JSON.stringify(file)))).toEqual(s);
    await expect(saveBest(memory(),file,"any")).rejects.toThrow();
  }
});

test("Lancer local storage bounds expansion and preserves the explicit charge release",async()=>{
  const local=memory(), storage=browserStorage(local), key=recordKey(first,"100");
  const {file}=await fly(first,"100",[{x:1,y:-1,held:255,pressed:239},{...idle,pressed:B.release},idle,idle]);
  storage.setItem(key,JSON.stringify(file));
  const [prefix,json]=local.getItem(key).split("\n"), packed=JSON.parse(json);
  expect(prefix).toBe("A2L1");
  expect(packed.inputs).toEqual([[1,1,-1,255,239],[1,0,0,0,256],[2,0,0,0,0]]);
  expect(storage.getItem(key)).toBe(JSON.stringify(file));
  for (const row of [[1,0],[1,0,2,0,0],[1,0,0,0,512],
    ...[0,-1,.2,LIMIT,LIMIT+1].map(n=>[n,0,0,0,0])]) {
    packed.inputs[0]=row;
    const invalid=prefix+"\n"+JSON.stringify(packed);
    local.setItem(key,invalid);
    expect(storage.getItem(key)).toBe(invalid);
    await expect(loadBest(storage,first,"100")).rejects.toThrow();
  }
  const widest={x:-1,y:-1,held:255,pressed:511};
  const bytes=new TextEncoder().encode(JSON.stringify({...file,inputs:Array(LIMIT).fill(widest)}));
  expect(bytes.length).toBeLessThanOrEqual(MAX_RECORD_BYTES);
  local.setItem(key," ".repeat(MAX_RECORD_BYTES+1));
  await expect(loadBest(storage,first,"100")).rejects.toThrow("too large");
});

for (const profile of PROFILES) {
  test("Lancer "+profile+" clears campaign, Boss Rush and both races from tick zero under different frame partitions",async()=>{
    const local=memory(), storage=browserStorage(local);
    const prior=tempest("flow","any");
    local.setItem(prior,"preserved");
    for (const category of ["campaign","rush",...CATEGORIES]) {
      const inputs=route(category,profile);
      const {s,file,splits}=await fly(profile,category,inputs,[6,1,4,3,5,2]);
      const single=await fly(profile,category,inputs);
      expect(single.file.digest).toBe(file.digest);
      expect(single.splits).toEqual(splits);
      expect([s.ended,s.deaths,s.assists,splits.length,splits.at(-1)])
        .toEqual(["won",0,0,LEVELS.length,inputs.length]);
      expect(file.profile).toBe(s.ship+"-"+s.difficulty+"-meridian");
      if (category==="campaign" || category==="rush") {
        expect(eligible(s,category)).toBe(false);
        expect(await verifyReplay(file)).toEqual(s);
        await expect(saveBest(storage,file,"any")).rejects.toThrow();
        continue;
      }
      expect(eligible(s,category)).toBe(true);
      if (category==="100") expect(s.secrets).toBe(2*LEVELS.length);
      for (const field of ["assists","deaths"]) expect(eligible({...s,[field]:1},category)).toBe(false);
      const result=await saveBest(storage,file,category);
      expect(result.improved).toBe(true);
      expect(result.best.splits).toEqual(splits);
      expect(ghostAt(result.best.trace,splits[0],0)).toBeNull();
      expect(ghostAt(result.best.trace,splits[0],1)).not.toBeNull();
      expect(ghostAt(result.best.trace,s.tick,s.level)).toEqual({x:s.p.x,y:s.p.y});
      expect(ghostAt(result.best.trace,s.tick+1,s.level)).toBeNull();
      expect((await loadBest(storage,profile,category)).recording.digest).toBe(file.digest);
      expect(local.getItem(prior)).toBe("preserved");
      if (profile===first) {
        await expect(verifyReplay({...file,inputs:[...inputs,idle]})).rejects.toThrow("input after terminal");
        expect((await saveBest(storage,file,category)).improved).toBe(false);
        const forged=recordKey(PROFILES[1],category);
        local.setItem(forged,local.getItem(recordKey(profile,category)));
        await expect(loadBest(storage,PROFILES[1],category)).rejects.toThrow("profile mismatch");
        local.data.delete(forged);
      }
    }
    expect(local.data.size).toBe(3);
  },60000);
}

test("a finished flight with a Practice request or missing objectives cannot set a record",async()=>{
  const inputs=route("any",first), storage=memory();
  for (const category of CATEGORIES) {
    const history=inputs.slice();
    if (category==="any") history[0]={...inputs[0],pressed:inputs[0].pressed|B.next};
    const {s,file}=await fly(first,category,history);
    expect(s.ended).toBe("won");
    if (category==="any") expect(s.assists).toBe(1);
    else expect(s.secrets).toBeLessThan(2*LEVELS.length);
    await expect(saveBest(storage,file,category)).rejects.toThrow();
  }
  expect(storage.data.size).toBe(0);
},30000);

test("an entire race retains identical receipts with observers, exhausted particles and muted output",async()=>{
  const inputs=route("any",first);
  const base=await fly(first,"any",inputs);
  for (const opts of [
    {profile:"classic",motion:0,shake:false,flashes:false},
    {profile:"spectacle",motion:1,shake:true,flashes:true,capacity:0}
  ]) {
    const {observer,s,file,splits}=await fly(first,"any",inputs,[6,6,3,1],opts);
    expect(file.digest).toBe(base.file.digest);
    expect(splits).toEqual(base.splits);
    expect(s.omitted).toBe(0);
    for (const stats of Object.values(observer.delivery.stats))
      expect(stats).toEqual({accepted:s.eventCount,suppressed:0,last:s.eventCount});
    if (opts.capacity===0) {
      const pool=observer.visual.pool;
      expect(pool.peak).toBe(0);
      expect(pool.dropped).toBeGreaterThan(0);
    }
  }
},60000);
