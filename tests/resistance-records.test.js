import {test, expect} from "bun:test";
import {createHash} from "node:crypto";
import {recordKey as sectorKey} from "../platform/speedrun.js";
import {recordKey as classicKey, verifyReplay as verifyClassic} from "../iron/records.js";
import {B} from "../resistance/actions.js";
import {LOCKERS} from "../resistance/combat.js";
import {route} from "../scripts/resistance-route.js";
import {create, step, snapshot, RULES, LIMIT} from "../resistance/sim.js";
import {
  CATEGORIES, PROFILES, MAX_RECORD_BYTES, ghostAt, makeRecording, verifyReplay, verifyRun,
  recordKey, loadBest, saveBest, browserStorage
} from "../resistance/records.js";

const idle = {x:0, ax:0, ay:0, held:0, pressed:0, order:0};
const first = {...idle, x:127, held:B.fire|B.secondary, pressed:B.fire|B.secondary|B.ccw};

test("browser PB compression is lossless, bounded and refuses malformed runs", async () => {
  const local = memory(), storage = browserStorage(local);
  const key = recordKey("direct","any");
  const {recording} = await capture("direct","any",route());
  const raw = JSON.stringify(recording);
  expect(storage.getItem(key)).toBeNull();
  storage.setItem(key,raw);
  const packed = local.getItem(key);
  expect(packed.length).toBeLessThan(raw.length/10);
  expect(storage.getItem(key)).toBe(raw);
  expect((await loadBest(storage,"direct","any")).ticks).toBe(recording.inputs.length);
  const [prefix,json] = packed.split("\n");
  for (const bad of [[],[0],[1,0,0,0,0,0],[1,0,0,0,0,0,0,0],[1,0,0,0,512,0,0],
      ...[-1,0,.5,LIMIT+1,1e20].map(n=>[n,0,0,0,0,0,0])]) {
    const copy = JSON.parse(json);
    copy.inputs[0] = bad;
    local.setItem(key,prefix+"\n"+JSON.stringify(copy));
    await expect(loadBest(storage,"direct","any")).rejects.toThrow();
  }
  local.setItem(key,prefix+"\n{");
  expect((await saveBest(storage,recording,"any")).improved).toBe(true);
  expect(storage.getItem(key)).toBe(raw);
});

function memory() {
  const data = new Map();
  return {data, getItem:k => data.get(k) ?? null, setItem:(k,v) => data.set(k,v)};
}

async function capture(profile, category, inputs) {
  const s = create(profile,category), splits = [];
  for (const input of inputs) {
    const level = s.level;
    step(s,input);
    if (level !== s.level || s.ended === "won") splits.push(s.tick);
  }
  const recording = await makeRecording(s,inputs);
  const sha = createHash("sha256").update(JSON.stringify(snapshot(s))).digest("hex");
  expect(recording.digest).toBe(sha);
  return {s, splits, recording};
}

test("schema 4 binds the Resistance rules, profile, category and exact input fields", async () => {
  const {s,recording:r} = await capture("rotary","practice",[first]);
  expect(r).toEqual({schema:4,lab:"iron-front-resistance",rules:RULES,profile:"rotary",
    category:"practice",inputs:[first],digest:r.digest});
  expect(snapshot(await verifyReplay(JSON.parse(JSON.stringify(r))))).toEqual(snapshot(s));
  await expect(verifyClassic(r)).rejects.toThrow();
  await expect(saveBest(memory(),r,"practice")).rejects.toThrow();
  await expect(makeRecording(s,[])).rejects.toThrow("input count");
  for (const patch of [
    {schema:3}, {lab:"iron-front"}, {rules:"a2-003-v1"}, {profile:"flow"},
    {profile:["rotary"]}, {profile:"direct"}, {category:"rescue"}, {category:["practice"]},
    {digest:"0".repeat(64)}, {digest:r.digest+"0"}, {keys:10}, {rescues:7}, {splits:[1]},
    {inputs:[]}, {inputs:new Array(1)}, {inputs:new Array(LIMIT+1)}
  ]) await expect(verifyReplay({...r,...patch})).rejects.toThrow();
  const {order, ...withoutOrder} = first;
  for (const frame of [
    null, withoutOrder, {...first, keys:10}, {...first, pressed:512}, {...first, held:2**32},
    {...first, ax:2}, {...first, ay:0.5}, {...first, x:-128}, {...first, order:1},
    {...idle, order:"1"}, {...idle, order:-2}, {...idle, order:1.5}, {...idle, order:LOCKERS.length+1}
  ]) await expect(verifyReplay({...r,inputs:[frame]})).rejects.toThrow("invalid replay");
  // An order alone has a valid shape but cannot be played in the field.
  for (const order of [-1,1]) {
    await expect(verifyReplay({...r,inputs:[{...idle,order}]})).rejects.toThrow("invalid Resistance input");
  }
});

test("a maximum-length practice recording fits the file bound and replays every tick", async () => {
  const {recording} = await capture("direct","practice",Array(LIMIT).fill(idle));
  const json = JSON.stringify(recording);
  expect(new TextEncoder().encode(json).length).toBeLessThanOrEqual(MAX_RECORD_BYTES);
  const replayed = await verifyReplay(JSON.parse(json));
  expect([replayed.tick,replayed.ended]).toEqual([LIMIT,"limit"]);
});

test("PB lookup isolates all six slots and rejects misplaced, oversized or corrupt records", async () => {
  const slots = PROFILES.flatMap(profile => CATEGORIES.map(c => recordKey(profile,c)));
  expect(new Set(slots).size).toBe(6);
  expect(() => recordKey("flow","any")).toThrow();
  expect(() => recordKey("rotary","practice")).toThrow();
  const storage = memory();
  const key = recordKey("direct","any");
  expect(key).toBe(`arcade2:iron-front-resistance:pb:1:${RULES}:direct:any`);
  const {recording} = await capture("rotary","any",[first]);
  storage.setItem(key,JSON.stringify(recording));
  await expect(loadBest(storage,"direct","any")).rejects.toThrow("profile mismatch");
  storage.setItem(key," ".repeat(MAX_RECORD_BYTES + 1));
  await expect(loadBest(storage,"direct","any")).rejects.toThrow("too large");
  storage.setItem(key,"{");
  await expect(loadBest(storage,"direct","any")).rejects.toThrow();
  await expect(saveBest(storage,recording,"any")).rejects.toThrow("category not completed");
});

for (const category of CATEGORIES) {
  for (const profile of PROFILES) {
    test(profile + " " + category + " PB reconstructs seven stages and a stage-local ghost", async () => {
      const inputs = route(category,profile);
      const {s, recording, splits} = await capture(profile,category,inputs);
      expect([s.ended,s.deaths,splits.length,splits.at(-1)]).toEqual(["won",0,7,inputs.length]);
      expect(s.keysFound - s.keysSpent).toBe(s.keys);
      expect(inputs.filter(i => i.order === -1)).toHaveLength(6);

      const storage = memory(), key = recordKey(profile,category);
      storage.setItem(classicKey("flow","any"),"classic");
      storage.setItem(sectorKey("flow","any"),"sector");
      const saved = await saveBest(storage,recording,category);
      expect([saved.improved,saved.saved]).toEqual([true,true]);
      expect(storage.data.size).toBe(3);
      expect(storage.getItem(classicKey("flow","any"))).toBe("classic");
      expect(storage.getItem(sectorKey("flow","any"))).toBe("sector");
      expect(storage.getItem(key)).toBe(JSON.stringify(recording));

      const verified = await loadBest(storage,profile,category);
      expect(verified.splits).toEqual(splits);
      expect([verified.rescues,verified.secrets]).toEqual([s.rescues,s.secrets]);
      if (category !== "any") expect(verified.rescues).toBe(7);
      if (category === "100") expect(verified.secrets).toBe(7);
      expect(ghostAt(verified.trace,splits[0],0)).toBeNull();
      expect(ghostAt(verified.trace,splits[0],1)).not.toBeNull();
      expect(ghostAt(verified.trace,s.tick,6)).toEqual({x:s.p.x,y:s.p.y});
      expect(ghostAt(verified.trace,s.tick+1,6)).toBeNull();
      for (const p of PROFILES) for (const c of CATEGORIES) {
        if (p !== profile || c !== category) expect(await loadBest(storage,p,c)).toBeNull();
      }
    });
  }
}

test("valid completions missing the selected objectives can play but cannot qualify", async () => {
  for (const [chosen,ran] of [["rescue","any"],["100","rescue"]]) {
    const {recording} = await capture("direct",chosen,route(ran,"direct"));
    expect((await verifyReplay(recording)).ended).toBe("won");
    await expect(verifyRun(recording,chosen)).rejects.toThrow("category not completed");
    await expect(verifyRun(recording,ran)).rejects.toThrow("category mismatch");
  }
});

test("gameplay in a shop, trailing input and altered order evidence are rejected", async () => {
  const inputs = route("100","direct");
  const {recording} = await capture("direct","100",inputs);
  const exit = inputs.findIndex(i => i.order === -1);
  expect(exit).toBeGreaterThan(0);
  const patch = (n,frame) => ({...recording,inputs:inputs.with(n,frame)});
  await expect(verifyReplay(patch(exit,first))).rejects.toThrow("invalid Resistance input");
  await expect(verifyReplay({...recording,inputs:[...inputs,idle]})).rejects.toThrow("input after terminal");
  const buy = inputs.findIndex(i => i.order > 0);
  expect(buy).toBeGreaterThan(0);
  // Stop on the first purchase so a mismatch cannot be explained by later combat.
  const purchase = await capture("direct","100",inputs.slice(0,buy+1));
  expect(purchase.s.keysSpent).toBeGreaterThan(purchase.s.rescues);
  const omit = purchase.recording.inputs.with(buy,idle);
  await expect(verifyReplay({...purchase.recording,inputs:omit})).rejects.toThrow("digest mismatch");
});

test("time in the armoury counts, and slower PB evidence cannot displace a faster run", async () => {
  const inputs = route("any","direct");
  const {recording} = await capture("direct","any",inputs);
  const delayed = inputs.slice();
  delayed.splice(inputs.findIndex(i => i.order === -1),0,idle);
  const slower = await capture("direct","any",delayed);
  const storage = memory();
  const {best} = await saveBest(storage,recording,"any");
  expect(slower.splits).toEqual(best.splits.map(t => t+1));
  const result = await saveBest(storage,slower.recording,"any");
  expect(result.improved).toBe(false);
  expect(result.best.recording.digest).toBe(recording.digest);
});
