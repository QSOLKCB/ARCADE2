import {expect, test} from "bun:test";
import {createHash} from "node:crypto";
import {FixedClock} from "../vendor/vanillajs/time.js";
import {recordKey as sector} from "../platform/speedrun.js";
import {recordKey as classic} from "../iron/records.js";
import {
  recordKey as resistance, verifyReplay as previous, browserStorage as resistanceStorage
} from "../resistance/records.js";
import {B} from "../brawler/actions.js";
import {create, step, snapshot, DT, RULES, LIMIT} from "../brawler/sim.js";
import {LEVELS} from "../brawler/levels.js";
import {
  PROFILES, CATEGORIES, eligible, makeRecording, verifyReplay, verifyRun,
  recordKey, loadBest, saveBest, browserStorage, ghostAt, MAX_RECORD_BYTES
} from "../brawler/records.js";
import {route} from "../scripts/brawler-route.js";

const idle = {x:0,y:0,held:0,pressed:0};
const opening = {x:1,y:-1,held:B.light,pressed:B.light|B.jump};

function memory() {
  const data = new Map();
  return {data, getItem:key => data.get(key) ?? null, setItem:(key,raw) => data.set(key,raw)};
}

test("the shared compact store retains exact Resistance A2R1 bytes and column order", () => {
  const local = memory(), storage = resistanceStorage(local), key = resistance("direct","any");
  const header = {schema:4,lab:"iron-front-resistance",rules:"a2-003a-v1",profile:"direct",category:"any"};
  const frame = {x:-127,ax:1,ay:-1,held:4,pressed:3,order:0};
  const digest = "0".repeat(64);
  const raw = JSON.stringify({...header,inputs:[frame,frame],digest});
  storage.setItem(key,raw);
  expect(local.getItem(key)).toBe("A2R1\n"+JSON.stringify({...header,digest,inputs:[[2,-127,1,-1,4,3,0]]}));
  expect(storage.getItem(key)).toBe(raw);
});

// Independently feed the previously selected controls from tick zero. Changing
// the draw cadence may never change a split, a combat decision or the receipt.
async function replay(profile, category, inputs, pattern=[1]) {
  const s = create(profile,category), splits = [];
  const clock = new FixedClock({step:DT, maxFrame:.1, maxSteps:6});
  let frame = 0, cursor = 0;
  while (cursor < inputs.length) {
    const duration = Math.min(inputs.length - cursor, pattern[frame++ % pattern.length]);
    clock.advance(duration * DT, () => {
      const level = s.level;
      step(s,inputs[cursor++]);
      if (level !== s.level || s.ended === "won") splits.push(s.tick);
    });
  }
  expect(clock.ticks).toBe(inputs.length);
  const recording = await makeRecording(s,inputs);
  const sha = createHash("sha256").update(JSON.stringify(snapshot(s))).digest("hex");
  expect(recording.digest).toBe(sha);
  return {s, splits, recording};
}

test("schema 5 rejects foreign games, altered identities, malformed samples and untrusted summaries", async () => {
  const s = create("raven","practice"), inputs = [{...opening}];
  step(s,inputs[0]);
  const pending = makeRecording(s,inputs);
  inputs[0].pressed = 0;
  inputs.push(idle);
  const r = await pending;
  expect(r).toEqual({lab:"street-reckoning",schema:5,rules:RULES,profile:"raven",
    category:"practice",inputs:[opening],digest:r.digest});
  expect(snapshot(await verifyReplay(JSON.parse(JSON.stringify(r))))).toEqual(snapshot(s));
  await expect(previous(r)).rejects.toThrow();
  await expect(makeRecording(s,[])).rejects.toThrow("input count");
  for (const patch of [
    {schema:4}, {lab:"iron-front-resistance"}, {rules:"a2-003a-v1"}, {profile:"titan"},
    {profile:["raven"]}, {category:"any"}, {category:"bosses"}, {category:["practice"]},
    {digest:"0".repeat(64)}, {digest:r.digest+"0"}, {score:1}, {secrets:12}, {splits:[]},
    {checkpoint:3}, {assists:true}, {inputs:[]}, {inputs:new Array(1)}, {inputs:new Array(LIMIT+1)}
  ]) await expect(verifyReplay({...r,...patch})).rejects.toThrow();
  for (const frame of [
    null, {x:0,held:0,pressed:0}, {...opening,order:0}, {...opening,x:1.5}, {...opening,y:-2},
    {...opening,x:"1"}, {...opening,pressed:256}, {...opening,held:2**32}, {...opening,held:-1}
  ]) await expect(verifyReplay({...r,inputs:[frame]})).rejects.toThrow("invalid replay");
  await expect(verifyReplay({...r,inputs:[idle]})).rejects.toThrow("digest mismatch");
});

test("noncompetitive modes can play back but cannot own, load or submit a PB", async () => {
  const storage = memory();
  for (const category of ["practice","survival","campaign"]) {
    const {s, recording} = await replay("juno",category,[opening,idle]);
    expect(snapshot(await verifyReplay(recording))).toEqual(snapshot(s));
    expect(() => recordKey("juno",category)).toThrow();
    await expect(saveBest(storage,recording,category)).rejects.toThrow();
    await expect(verifyRun(recording,"any")).rejects.toThrow();
    await expect(loadBest(storage,"juno",category)).rejects.toThrow();
  }
  expect(storage.data.size).toBe(0);
});

test("full-length practice stays within the file cap, including respawns", async () => {
  const {s,recording} = await replay("juno","practice",Array(LIMIT).fill(idle),[6]);
  expect([s.ended,s.tick]).toEqual(["limit",LIMIT]);
  expect(s.deaths).toBeGreaterThan(0);
  const raw = JSON.stringify(recording);
  expect(new TextEncoder().encode(raw).length).toBeLessThanOrEqual(MAX_RECORD_BYTES);
  expect(snapshot(await verifyReplay(JSON.parse(raw)))).toEqual(snapshot(s));
},15000);

test("PB slots isolate game, rules, fighter and category. Corrupt compressed input stays invalid", async () => {
  expect(CATEGORIES).toEqual(["any","100"]);
  const slots = PROFILES.flatMap(p => CATEGORIES.map(c => recordKey(p,c)));
  expect(new Set(slots).size).toBe(6);
  expect(() => recordKey("direct","any")).toThrow();
  const local = memory(), storage = browserStorage(local), key = recordKey("juno","any");
  expect(key).toBe(`arcade2:street-reckoning:pb:1:${RULES}:juno:any`);
  const {recording} = await replay("juno","any",[opening,idle,idle]);
  storage.setItem(key,JSON.stringify(recording));
  const packed = local.getItem(key);
  expect(packed.startsWith("A2B1\n")).toBe(true);
  expect(storage.getItem(key)).toBe(JSON.stringify(recording));
  await expect(loadBest(storage,"juno","any")).rejects.toThrow("category not completed");
  local.setItem(recordKey("raven","any"),packed);
  await expect(loadBest(storage,"raven","any")).rejects.toThrow("profile mismatch");
  const [prefix,json] = packed.split("\n");
  for (const bad of [[1], [1,0,0,0,0,0], [1,0,2,0,0], [1,0,0,256,0], [1,0,0,0,-1],
    ...[0,-1,.5,LIMIT,LIMIT+1,1e20].map(n => [n,0,0,0,0])]) {
    const copy = JSON.parse(json);
    copy.inputs[0] = bad;
    local.setItem(key,prefix+"\n"+JSON.stringify(copy));
    await expect(loadBest(storage,"juno","any")).rejects.toThrow();
  }
  local.setItem(key," ".repeat(MAX_RECORD_BYTES+1));
  await expect(loadBest(storage,"juno","any")).rejects.toThrow("too large");
});

for (const profile of PROFILES) {
  test(profile + " clears Campaign from input alone without recording a competitive time", async () => {
    const inputs = route("campaign",profile);
    const {s,recording} = await replay(profile,"campaign",inputs,[2,1,4,6]);
    expect(s.ended).toBe("won");
    expect((await verifyReplay(recording)).ended).toBe("won");
    await expect(saveBest(memory(),recording,"any")).rejects.toThrow();
  });
  for (const category of CATEGORIES) {
    test(profile+" "+category+" reconstructs from input alone with cumulative splits and stage-local ghost", async () => {
      const inputs = route(category,profile);
      const {s,recording,splits} = await replay(profile,category,inputs,[6,1,3,2,5]);
      const single = await replay(profile,category,inputs);
      expect(single.splits).toEqual(splits);
      expect(single.recording.digest).toBe(recording.digest);
      expect([s.ended,s.deaths,splits.length,splits.at(-1)]).toEqual(["won",0,LEVELS.length,inputs.length]);
      expect(s.tick).toBeGreaterThan(s.time);
      expect(eligible(s,category)).toBe(true);
      expect(eligible({...s,deaths:1},category)).toBe(false);
      if (category === "100") expect(s.secrets).toBe(12);

      const local = memory(), storage = browserStorage(local);
      const old = [sector("flow","any"),classic("flow","any"),resistance("direct","any")];
      for (const key of old) local.setItem(key,"historical");
      const key = recordKey(profile,category);
      local.setItem(key,"corrupt");
      const result = await saveBest(storage,recording,category);
      expect([result.saved,result.improved]).toEqual([true,true]);
      expect(local.data.size).toBe(4);
      for (const k of old) expect(local.getItem(k)).toBe("historical");
      expect(local.getItem(key).length).toBeLessThan(JSON.stringify(recording).length);
      expect(storage.getItem(key)).toBe(JSON.stringify(recording));
      const best = await loadBest(storage,profile,category);
      expect(best.splits).toEqual(splits);
      expect(best.secrets).toBe(s.secrets);
      expect(ghostAt(best.trace,splits[0],0)).toBeNull();
      expect(ghostAt(best.trace,splits[0],1)).not.toBeNull();
      expect(ghostAt(best.trace,s.tick,s.level)).toEqual({x:s.p.x,y:s.p.y});
      expect(ghostAt(best.trace,s.tick+1,s.level)).toBeNull();
      for (const p of PROFILES) for (const c of CATEGORIES) {
        if (p !== profile || c !== category) expect(await loadBest(storage,p,c)).toBeNull();
      }
      await expect(verifyReplay({...recording,inputs:[...inputs,idle]})).rejects.toThrow("input after terminal");
    },15000);
  }
}

test("an Any% route cannot claim the missing objectives. A tied run retains prior evidence", async () => {
  const inputs = route("any","juno");
  const {s,recording} = await replay("juno","100",inputs);
  expect(s.ended).toBe("won");
  expect(s.secrets).toBeLessThan(12);
  expect((await verifyReplay(recording)).ended).toBe("won");
  await expect(verifyRun(recording,"100")).rejects.toThrow("category not completed");
  const storage = memory();
  const any = await replay("juno","any",inputs);
  expect((await saveBest(storage,any.recording,"any")).improved).toBe(true);
  expect((await saveBest(storage,any.recording,"any")).improved).toBe(false);
});
