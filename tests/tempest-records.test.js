import {test,expect} from "bun:test";
import {createHash} from "node:crypto";
import {FixedClock} from "../vendor/vanillajs/time.js";
import {recordKey as sector} from "../platform/speedrun.js";
import {recordKey as classic} from "../iron/records.js";
import {recordKey as resistance} from "../resistance/records.js";
import {recordKey as street} from "../brawler/records.js";
import {recordKey as kinetic} from "../kinetic/records.js";
import {recordKey as breach,verifyReplay as verifyBreach} from "../breach/records.js";
import {B,LEVELS} from "../tempest/levels.js";
import {create,step,snapshot,DT,LIMIT,RULES} from "../tempest/sim.js";
import {
  eligible,CATEGORIES,recordKey,makeRecording,verifyReplay,verifyRun,ghostAt,
  loadBest,saveBest,browserStorage,MAX_RECORD_BYTES
} from "../tempest/records.js";
import {createObserver} from "../tempest/observer.js";
import {route} from "../scripts/tempest-route.js";

const idle = {x:0,ax:0,ay:0,held:0,pressed:0};
const tap = pressed => ({...idle,pressed});
function memory() {
  const data = new Map();
  return {data,getItem:key=>data.get(key) ?? null,setItem:(key,value)=>data.set(key,value)};
}

async function play(category,inputs,pattern=[1],options=null) {
  const s = create("flow",category), splits = [];
  const clock = new FixedClock({step:DT,maxFrame:.1,maxSteps:6});
  const observer = options && createObserver();
  observer?.reset(snapshot(s),options);
  let cursor = 0, draw = 0;
  while (cursor<inputs.length) {
    const n = Math.min(inputs.length-cursor,pattern[draw++ % pattern.length]);
    clock.advance(n*DT,()=>{
      const level = s.level;
      step(s,inputs[cursor++]);
      observer?.tick(snapshot(s),options);
      if (s.level!==level || s.ended==="won") splits.push(s.tick);
    });
  }
  expect(clock.ticks).toBe(inputs.length);
  const file = await makeRecording(s,inputs);
  expect(file.digest).toBe(createHash("sha256").update(JSON.stringify(s)).digest("hex"));
  return {s,file,splits,observer};
}

test("schema 8 requires closed input, rule and category domains independently of visual options",async()=>{
  const s = create(), inputs = [tap(B.boost)];
  step(s,inputs[0]);
  const pending = makeRecording(s,inputs);
  inputs[0].pressed = B.fire;
  inputs.push(idle);
  const file = await pending;
  expect(file).toEqual({schema:8,lab:"tempest",rules:RULES,profile:"flow",
    category:"campaign",inputs:[tap(B.boost)],digest:file.digest});
  expect(await verifyReplay(file)).toEqual(s);
  await expect(verifyBreach(file)).rejects.toThrow();
  await expect(makeRecording(s,[])).rejects.toThrow("input count");
  await expect(verifyReplay({...file,inputs:[idle]})).rejects.toThrow("digest mismatch");
  for (const patch of [
    {schema:7},{lab:"breach"},{profile:"authored"},{category:"challenge"},{rules:"a2-006-v1"},
    {category:"any"},{profile:"classic"},{digest:"0".repeat(64)},{splits:[]},{secrets:12},
    {impact:"enhanced"},{inputs:new Array(1)},{inputs:new Array(LIMIT+1)}
  ]) await expect(verifyReplay({...file,...patch})).rejects.toThrow();
  for (const frame of [
    null,{},{...idle,x:"0"},{...idle,ax:2},{...idle,ay:-2},{...idle,held:.5},
    {...idle,held:128},{...idle,pressed:-1},{...idle,pressed:Infinity},{...idle,shake:false}
  ]) await expect(verifyReplay({...file,inputs:[frame]})).rejects.toThrow("invalid replay");
});

test("Practice and Survival permit playback only",async()=>{
  for (const category of ["practice","survival"]) {
    const {s,file} = await play(category,[tap(B.next),...Array(180).fill(idle)],[4,6,1]);
    expect(s.level).toBe(category==="practice"?1:0);
    expect(await verifyReplay(JSON.parse(JSON.stringify(file)))).toEqual(s);
    expect(()=>recordKey("flow",category)).toThrow();
    await expect(verifyRun(file,category)).rejects.toThrow();
    await expect(saveBest(memory(),file,"any")).rejects.toThrow();
  }
});

test("Tempest local packing preserves every action bit and bounds expansion",async()=>{
  const local = memory(), storage = browserStorage(local), key = recordKey("flow","100");
  const {file} = await play("100",[{x:1,ax:-1,ay:1,held:101,pressed:87},idle,idle]);
  storage.setItem(key,JSON.stringify(file));
  const [prefix,json] = local.getItem(key).split("\n");
  expect(prefix).toBe("A2T1");
  const packed = JSON.parse(json);
  expect(packed.inputs).toEqual([[1,1,-1,1,101,87],[2,0,0,0,0,0]]);
  expect(storage.getItem(key)).toBe(JSON.stringify(file));
  for (const row of [[1,0],[1,0,0,2,0,0],[1,0,0,0,0,128],
    ...[0,-1,.2,LIMIT,LIMIT+1].map(n=>[n,0,0,0,0,0])]) {
    packed.inputs[0] = row;
    const invalid = prefix+"\n"+JSON.stringify(packed);
    local.setItem(key,invalid);
    expect(storage.getItem(key)).toBe(invalid);
    await expect(loadBest(storage,"flow","100")).rejects.toThrow();
  }
  const widest = {x:-1,ax:-1,ay:-1,held:127,pressed:127};
  const bytes = new TextEncoder().encode(JSON.stringify({...file,inputs:Array(LIMIT).fill(widest)}));
  expect(bytes.length).toBeLessThanOrEqual(MAX_RECORD_BYTES);
  local.setItem(key," ".repeat(MAX_RECORD_BYTES+1));
  await expect(loadBest(storage,"flow","100")).rejects.toThrow("too large");
});

for (const category of ["campaign",...CATEGORIES]) {
  test("Tempest "+category+" completes from tick zero with stable splits and independent frame partitions",async()=>{
    const inputs = route(category);
    const {s,file,splits} = await play(category,inputs,[6,1,4,3,5,2]);
    const single = await play(category,inputs);
    expect(single.file.digest).toBe(file.digest);
    expect(single.splits).toEqual(splits);
    expect([s.ended,s.deaths,s.assists,splits.length,splits.at(-1)]).toEqual(["won",0,0,LEVELS.length,inputs.length]);
    expect(await verifyReplay(file)).toEqual(s);
    await expect(verifyReplay({...file,inputs:[...inputs,idle]})).rejects.toThrow("input after terminal");
    if (category === "campaign") {
      expect(eligible(s,category)).toBe(false);
      await expect(saveBest(memory(),file,"any")).rejects.toThrow();
      return;
    }
    expect(eligible(s,category)).toBe(true);
    if (category === "100") expect(s.secrets).toBe(2*LEVELS.length);
    for (const field of ["assists","deaths"]) expect(eligible({...s,[field]:1},category)).toBe(false);

    const history = [sector("flow","any"),classic("flow","any"),resistance("direct","any"),
      street("juno","any"),kinetic("operator","any"),breach("authored","any")];
    const local = memory(), storage = browserStorage(local);
    for (const old of history) local.setItem(old,"retained");
    const key = recordKey("flow",category);
    expect(key).toBe("arcade2:tempest:pb:1:"+RULES+":flow:"+category);
    local.setItem(key,"corrupt");
    expect((await saveBest(storage,file,category)).improved).toBe(true);
    expect((await saveBest(storage,file,category)).improved).toBe(false);
    const best = await loadBest(storage,"flow",category);
    expect(best.recording).toEqual(file);
    expect(best.splits).toEqual(splits);
    expect(ghostAt(best.trace,splits[0],0)).toBeNull();
    expect(ghostAt(best.trace,splits[0],1)).not.toBeNull();
    expect(ghostAt(best.trace,s.tick,s.level)).toEqual({x:s.p.x,y:s.p.y});
    expect(ghostAt(best.trace,s.tick+1,s.level)).toBeNull();
    expect(local.data.size).toBe(history.length+1);
    for (const old of history) expect(local.getItem(old)).toBe("retained");
    const other = category==="any" ? "100" : "any";
    expect(await loadBest(storage,"flow",other)).toBeNull();
    local.setItem(recordKey("flow",other),local.getItem(key));
    await expect(loadBest(storage,"flow",other)).rejects.toThrow("category mismatch");
    for (const profile of ["classic","enhanced","spectacle"]) expect(()=>recordKey(profile,category)).toThrow();
  },30000);
}

test("a completed route with a Practice command or missing cores cannot enter the record store",async()=>{
  const inputs = route("any"), storage = memory();
  for (const category of CATEGORIES) {
    const history = inputs.slice();
    if (category === "any") history[0] = {...inputs[0],pressed:inputs[0].pressed|B.next};
    const {s,file} = await play(category,history);
    expect(s.ended).toBe("won");
    if (category === "any") expect(s.assists).toBe(1);
    else expect(s.secrets).toBeLessThan(2*LEVELS.length);
    await expect(saveBest(storage,file,category)).rejects.toThrow();
  }
  expect(storage.data.size).toBe(0);
},20000);

test("a live observer on every tick, disabled particles and repeat probes preserve a whole race",async()=>{
  const inputs = route("any");
  const base = await play("any",inputs);
  const variants = [
    {profile:"classic",motion:0,shake:false,speed:.5,flashes:false},
    {profile:"enhanced",motion:.5,shake:true,speed:1,flashes:false},
    {profile:"spectacle",motion:1,shake:true,speed:2,flashes:true},
    {profile:"spectacle",motion:1,shake:true,speed:2,flashes:true,capacity:0}
  ];
  const peaks = [];
  for (const options of variants) {
    const {observer,s,file,splits} = await play("any",inputs,[6,6,3,1],options);
    expect(file.digest).toBe(base.file.digest);
    expect(splits).toEqual(base.splits);
    expect(s.omitted).toBe(0);
    const n = observer.lastBatch.length;
    expect(n).toBeGreaterThan(0);
    const audio = observer.audio(), visual = structuredClone(observer.visual);
    expect(audio.skipped).toBe(s.eventCount);
    expect(observer.repeat()).toBe(0);
    expect(observer.repeat()).toBe(0);
    expect(observer.audio()).toEqual(audio);
    expect(observer.visual).toEqual(visual);
    for (const row of Object.values(observer.delivery.stats)) {
      expect(row).toEqual({accepted:s.eventCount,suppressed:2*n,last:s.eventCount});
    }
    const pool = observer.visual.pool;
    if (options.capacity===0) {
      expect(pool.peak).toBe(0);
      expect(pool.dropped).toBeGreaterThan(0);
    } else {
      expect(pool.peak).toBeGreaterThan(0);
      expect(pool.peak).toBeLessThanOrEqual(pool.capacity);
      peaks.push(pool.peak);
    }
    observer.reset(snapshot(create()),options);
    expect(observer.lastBatch).toEqual([]);
    expect(observer.audio().skipped).toBe(0);
    for (const row of Object.values(observer.delivery.stats))
      expect(row).toEqual({accepted:0,suppressed:0,last:0});
  }
  expect(new Set(peaks).size).toBe(3);
},60000);
