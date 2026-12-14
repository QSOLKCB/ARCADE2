import {expect, test} from "bun:test";
import {createHash} from "node:crypto";
import {FixedClock} from "../vendor/vanillajs/time.js";
import {recordKey as sector} from "../platform/speedrun.js";
import {recordKey as classic} from "../iron/records.js";
import {recordKey as resistance} from "../resistance/records.js";
import {recordKey as street, verifyReplay as verifyStreet} from "../brawler/records.js";
import {B, create, step, snapshot, DT, RULES, LIMIT} from "../kinetic/sim.js";
import {LEVELS} from "../kinetic/levels.js";
import {
  CATEGORIES, eligible, makeRecording, verifyReplay, verifyRun, recordKey,
  loadBest, saveBest, browserStorage, ghostAt, MAX_RECORD_BYTES
} from "../kinetic/records.js";
import {route} from "../scripts/kinetic-route.js";

const idle = {x:0,held:0,pressed:0};
const tap = bit => ({...idle,pressed:bit});
function memory() {
  const data = new Map();
  return {data, getItem:key=>data.get(key) ?? null, setItem:(key,value)=>data.set(key,value)};
}

// Derive exit ticks without using the shared timing observer. Never read the
// pilot's final state. Independently hash the entire reconstructed world.
async function play(category,inputs,pattern=[1]) {
  const s = create("operator",category), splits = [];
  const clock = new FixedClock({step:DT,maxFrame:.1,maxSteps:6});
  let frame = 0, cursor = 0;
  while (cursor<inputs.length) {
    const n = Math.min(inputs.length-cursor,pattern[frame++ % pattern.length]);
    clock.advance(n*DT, () => {
      const stage = s.level;
      step(s,inputs[cursor++]);
      if (s.level!==stage || s.ended==="won") splits.push(s.tick);
    });
  }
  expect(clock.ticks).toBe(inputs.length);
  const file = await makeRecording(s,inputs);
  expect(file.digest).toBe(createHash("sha256").update(JSON.stringify(s)).digest("hex"));
  return {s,file,splits};
}

test("schema 6 seals ignored commands and validates the entire input envelope", async () => {
  const s = create(), inputs = [tap(B.use)];
  step(s,inputs[0]); // no device at spawn
  const pending = makeRecording(s,inputs);
  inputs[0].pressed = B.drop;
  inputs.push(idle);
  const file = await pending;
  expect(file).toEqual({schema:6,lab:"kinetic",rules:RULES,profile:"operator",
    category:"campaign",inputs:[tap(B.use)],digest:file.digest});
  expect(await verifyReplay(file)).toEqual(s);
  await expect(verifyStreet(file)).rejects.toThrow();
  await expect(makeRecording(s,[])).rejects.toThrow("input count");
  const neutral = create();
  step(neutral,idle);
  expect(snapshot(neutral)).toEqual(snapshot(s));
  await expect(verifyReplay({...file,inputs:[idle]})).rejects.toThrow("digest mismatch");
  for (const patch of [
    {schema:5}, {lab:"street-reckoning"}, {rules:"a2-004-v1"}, {profile:"juno"},
    {category:"any"}, {category:["campaign"]}, {digest:"0".repeat(64)}, {splits:[]},
    {rewinds:0}, {secrets:6}, {inputs:new Array(1)}, {inputs:new Array(LIMIT+1)}
  ]) await expect(verifyReplay({...file,...patch})).rejects.toThrow();
  for (const frame of [
    {}, null, {...idle,x:"0"}, {...idle,x:.5}, {...idle,x:2}, {...idle,held:128},
    {...idle,pressed:-1}, {...idle,pressed:Infinity}, {...idle,y:0}
  ]) await expect(verifyReplay({...file,inputs:[frame]})).rejects.toThrow("invalid replay");
});

test("Practice rewind and stage changes replay with their own history and never own a PB", async () => {
  const inputs = [tap(B.next),idle,tap(B.reset),...Array(200).fill(idle),
    tap(B.rewind),idle,tap(B.rewind)];
  const {s,file} = await play("practice",inputs,[5,2,4]);
  expect([s.level,s.resets,s.rewinds,s.history.length]).toEqual([1,1,2,179]);
  expect(await verifyReplay(JSON.parse(JSON.stringify(file)))).toEqual(s);
  for (const category of ["campaign","practice"]) {
    expect(()=>recordKey("operator",category)).toThrow();
    await expect(loadBest(memory(),"operator",category)).rejects.toThrow();
  }
  await expect(saveBest(memory(),file,"any")).rejects.toThrow();
});

test("a tape at the tick limit fits the file bound and verifies at its terminal tick", async () => {
  const inputs = Array(LIMIT).fill({x:-1,held:127,pressed:127});
  const {s,file} = await play("any",inputs,[6]);
  expect(s.ended).toBe("limit");
  const raw = JSON.stringify(file);
  expect(new TextEncoder().encode(raw).length).toBeLessThanOrEqual(MAX_RECORD_BYTES);
  expect((await verifyReplay(JSON.parse(raw))).tick).toBe(LIMIT);
  await expect(verifyRun(file,"any")).rejects.toThrow();
},20000);

test("compact storage preserves the KINETIC column order and rejects invalid expansions", async () => {
  const local = memory(), storage = browserStorage(local), key = recordKey("operator","any");
  const opening = {x:1,held:B.run,pressed:B.run|B.jump};
  const {file} = await play("any",[opening,idle,idle]);
  storage.setItem(key,JSON.stringify(file));
  const [prefix,json] = local.getItem(key).split("\n");
  const packed = JSON.parse(json);
  expect(prefix).toBe("A2K1");
  expect(packed.inputs).toEqual([[1,1,2,3],[2,0,0,0]]);
  expect(storage.getItem(key)).toBe(JSON.stringify(file));
  for (const row of [[1,0], [1,0,0,0,0], [1,2,0,0], [1,0,128,0], [1,0,0,-1],
    ...[0,-1,.5,LIMIT,LIMIT+1].map(n=>[n,0,0,0])]) {
    packed.inputs[0] = row;
    const invalid = prefix+"\n"+JSON.stringify(packed);
    local.setItem(key,invalid);
    expect(storage.getItem(key)).toBe(invalid);
    await expect(loadBest(storage,"operator","any")).rejects.toThrow();
  }
  local.setItem(key," ".repeat(MAX_RECORD_BYTES+1));
  await expect(loadBest(storage,"operator","any")).rejects.toThrow("too large");
});

for (const category of ["campaign",...CATEGORIES]) {
  test(category+" clears from input alone with equal state and splits across frame partitions", async () => {
    const inputs = route(category);
    const {s,file,splits} = await play(category,inputs,[6,1,3,2,5]);
    const single = await play(category,inputs);
    expect(single.splits).toEqual(splits);
    expect(single.file.digest).toBe(file.digest);
    expect([s.ended,s.deaths,splits.length,splits.at(-1)]).toEqual(["won",0,LEVELS.length,inputs.length]);
    expect(s.secrets).toBe(category==="100"?LEVELS.length:0);
    expect(await verifyReplay(file)).toEqual(s);
    await expect(verifyReplay({...file,inputs:[...inputs,idle]})).rejects.toThrow("input after terminal");
    if (category==="campaign") {
      expect(eligible(s,category)).toBe(false);
      await expect(saveBest(memory(),file,"any")).rejects.toThrow();
      return;
    }
    expect(eligible(s,category)).toBe(true);
    for (const field of ["assists","resets","rewinds","checkpoints","deaths"])
      expect(eligible({...s,[field]:1},category)).toBe(false);

    const local = memory(), storage = browserStorage(local);
    const other = category==="any" ? "100" : "any";
    const history = [sector("flow","any"),classic("flow","any"),resistance("direct","any"),street("juno","any")];
    for (const k of history) local.setItem(k,"historical");
    const key = recordKey("operator",category);
    expect(key).toBe(`arcade2:kinetic:pb:1:${RULES}:operator:${category}`);
    local.setItem(key,"corrupt");
    expect((await saveBest(storage,file,category)).improved).toBe(true);
    expect((await saveBest(storage,file,category)).improved).toBe(false);
    expect(local.data.size).toBe(5);
    for (const k of history) expect(local.getItem(k)).toBe("historical");
    const best = await loadBest(storage,"operator",category);
    expect(best.splits).toEqual(splits);
    expect(best.recording).toEqual(file);
    expect(ghostAt(best.trace,splits[0],0)).toBeNull();
    expect(ghostAt(best.trace,splits[0],1)).not.toBeNull();
    expect(ghostAt(best.trace,s.tick,s.level)).toEqual({x:s.p.x,y:s.p.y});
    expect(ghostAt(best.trace,s.tick+1,s.level)).toBeNull();
    expect(await loadBest(storage,"operator",other)).toBeNull();
    local.setItem(recordKey("operator",other),local.getItem(key));
    await expect(loadBest(storage,"operator",other)).rejects.toThrow("category mismatch");
  },15000);
}

test("a completed route with a single assist request or missing prints cannot qualify", async () => {
  const storage = memory(), inputs = route("any");
  for (const bit of [B.rewind,B.next,B.reset,0]) {
    const category = bit ? "any" : "100";
    const history = inputs.slice();
    history[0] = {...inputs[0],pressed:inputs[0].pressed|bit};
    const {s,file} = await play(category,history);
    expect(s.ended).toBe("won");
    expect(s.assists).toBe(Number(!!bit));
    expect((await verifyReplay(file)).ended).toBe("won");
    await expect(saveBest(storage,file,category)).rejects.toThrow("category not completed");
  }
  expect(storage.data.size).toBe(0);
},15000);

test("both challenge rooms replay from spawn, with an inverted branch and two bonus prints",async()=>{
  const inputs=route("challenge");
  const {s,file,splits}=await play("challenge",inputs,[2,5,3]);
  expect([splits.length,s.secrets,s.deaths,s.ended]).toEqual([2,2,0,"won"]);
  expect(s.machines.filter(m=>m.kind==="plate" && m.on).length).toBe(2);
  expect(s.machines.find(m=>m.id==="route").on).toBe(false);
  expect(await verifyReplay(file)).toEqual(s);
  await expect(saveBest(memory(),file,"any")).rejects.toThrow();
  await expect(verifyReplay({...file,category:"campaign"})).rejects.toThrow();
});
